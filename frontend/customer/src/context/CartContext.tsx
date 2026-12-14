import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { CartItem, Product } from '../types';
import { toast } from 'sonner';
import { useAuth as useClerkAuth } from '@clerk/clerk-react';
import { fetchCartQuote, CartQuote } from '../lib/api';
import { triggerAddedToCartAnimation } from '../components/AddToCartOverlay';

interface CartContextType {
  cart: CartItem[];
  cartQuote: CartQuote | null;
  loading: boolean;
  addToCart: (product: Product, size: string, quantity: number) => Promise<boolean>;
  removeFromCart: (productId: string, size: string) => void;
  updateQuantity: (productId: string, size: string, quantity: number) => void;
  clearCart: () => void;
  totalPrice: number;
  refreshCartQuote: (couponCode?: string, paymentMethod?: string) => Promise<CartQuote | null>;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
const GUEST_ID_KEY = 'sakshi_guest_id';
const GUEST_CART_KEY = 'sakshi_guest_cart';

const getOrCreateGuestId = (): string => {
  try {
    let id = localStorage.getItem(GUEST_ID_KEY);
    if (!id) {
      id = typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `guest_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(GUEST_ID_KEY, id);
    }
    return id;
  } catch {
    return 'guest_fallback';
  }
};

const readGuestCart = (): CartItem[] => {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const writeGuestCart = (items: CartItem[]) => {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch { /* ignore storage quota errors */ }
};

const mapServerCartItems = (items: any[]): CartItem[] =>
  items.map((item: any) => ({
    id: item.product?._id || item.product,
    name: item.product?.name || 'Product',
    price: item.price,
    category: item.product?.category?.name || 'Women',
    subCategory: '',
    sizes: [],
    image: item.product?.thumbnail?.url || item.product?.images?.[0]?.url || '/placeholder-product.svg',
    description: '',
    quantity: item.quantity,
    selectedSize: item.product?.variants?.find((v: any) => v._id?.toString() === item.variantId?.toString())?.size || 'S',
    variantId: item.variantId,
  }));

/**
 * Build fetch options with Clerk Bearer token (if signed in) and x-guest-id header.
 */
const buildOptions = (clerkToken: string | null, extra: RequestInit = {}): RequestInit => {
  const headers: Record<string, string> = {
    'x-guest-id': getOrCreateGuestId(),
    ...(extra.headers as Record<string, string> || {}),
  };
  if (clerkToken) {
    headers['Authorization'] = `Bearer ${clerkToken}`;
  }
  return { ...extra, credentials: 'include', headers };
};

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { getToken, isSignedIn } = useClerkAuth();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartQuote, setCartQuote] = useState<CartQuote | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const getClerkToken = useCallback(async (): Promise<string | null> => {
    try { return await getToken(); } catch { return null; }
  }, [getToken]);

  const refreshCartQuote = useCallback(async (couponCode?: string, paymentMethod: string = 'razorpay'): Promise<CartQuote | null> => {
    try {
      const token = await getClerkToken();
      const quoteRes = await fetchCartQuote(undefined, couponCode, paymentMethod, token);
      if (quoteRes.success && quoteRes.data) {
        setCartQuote(quoteRes.data);
        if (quoteRes.data.warnings && quoteRes.data.warnings.length > 0) {
          quoteRes.data.warnings.forEach(w => toast.info(w));
        }
        return quoteRes.data;
      }
    } catch (e) {
      console.error('Error refreshing cart quote:', e);
    }
    return null;
  }, [getClerkToken]);

  const fetchCart = useCallback(async () => {
    try {
      setLoading(true);
      const token = await getClerkToken();
      const res = await fetch(`${API_URL}/cart`, buildOptions(token));
      if (res.status === 401 || res.status === 503 || !res.ok) {
        // Never wipe an existing cart on transient 401/503/network errors.
        if (!token) {
          const guestItems = readGuestCart();
          if (guestItems.length > 0) setCart(guestItems);
        }
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (data.success && data.data && Array.isArray(data.data.items)) {
        const frontendCartItems = mapServerCartItems(data.data.items);
        setCart(frontendCartItems);
        if (!token) writeGuestCart(frontendCartItems);
        fetchCartQuote(undefined, undefined, 'razorpay', token).then(qRes => {
          if (qRes.success && qRes.data) {
            setCartQuote(qRes.data);
            if (qRes.data.warnings && qRes.data.warnings.length > 0) {
              qRes.data.warnings.forEach(w => toast.info(w));
            }
          }
        }).catch(() => {});
      }
    } catch {
      // Preserve local/guest cart if backend is unreachable
      const guestItems = readGuestCart();
      if (guestItems.length > 0) setCart(prev => (prev.length > 0 ? prev : guestItems));
    } finally {
      setLoading(false);
    }
  }, [getClerkToken]);

  // Refresh quote whenever cart drawer opens
  useEffect(() => {
    if (isCartOpen) {
      refreshCartQuote();
    }
  }, [isCartOpen, refreshCartQuote]);

  // Fetch cart when auth state changes & merge guest cart after login
  useEffect(() => {
    const syncAndMerge = async () => {
      if (isSignedIn) {
        const guestItems = readGuestCart();
        if (guestItems.length > 0) {
          const token = await getClerkToken();
          if (token) {
            for (const item of guestItems) {
              if ((item as any).variantId) {
                await fetch(`${API_URL}/cart/add`, buildOptions(token, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    productId: item.id,
                    variantId: (item as any).variantId,
                    quantity: item.quantity,
                  }),
                })).catch(() => {});
              }
            }
            writeGuestCart([]);
          }
        }
      }
      await fetchCart();

      const pendingItemStr = sessionStorage.getItem('pendingCartItem');
      if (isSignedIn && pendingItemStr) {
        try {
          const { product, size, quantity } = JSON.parse(pendingItemStr);
          sessionStorage.removeItem('pendingCartItem');
          setTimeout(() => {
            addToCart(product, size, quantity);
          }, 300);
        } catch {
          sessionStorage.removeItem('pendingCartItem');
        }
      }
    };

    syncAndMerge();
  }, [isSignedIn, fetchCart, getClerkToken]);

  const addToCart = async (product: Product, size: string, quantity: number): Promise<boolean> => {
    if (!isSignedIn) {
      toast.info('Please sign in to add pieces to your shopping bag', {
        description: 'Sign in to access your bag & secure checkout.'
      });
      sessionStorage.setItem('authRedirectUrl', window.location.pathname + window.location.search);
      sessionStorage.setItem('pendingCartItem', JSON.stringify({ product, size, quantity }));
      window.location.href = '/login';
      return false;
    }

    let targetVariant = product.variants?.find(v => v.size === size);
    if (!targetVariant && product.variants && product.variants.length > 0) {
      targetVariant = product.variants[0];
    }
    const availableStock = targetVariant?.stock !== undefined ? targetVariant.stock : (product as any).stock;
    if (availableStock !== undefined && availableStock <= 0) {
      toast.error(`"${product.name}" (${size || 'Standard'}) is currently out of stock.`);
      return false;
    }

    let variantId = targetVariant?._id;
    // Fallback to product ID if no explicit sub-variants exist
    if (!variantId) {
      variantId = product.id;
    }

    try {
      const token = await getClerkToken();
      const res = await fetch(`${API_URL}/cart/add`, buildOptions(token, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId: product.id, variantId, quantity })
      }));
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        triggerAddedToCartAnimation({ name: product.name, image: product.images?.[0] });
        toast.success(`Added ${product.name} to your shopping bag`);
        setCart(prev => {
          const existingIdx = prev.findIndex(i => i.id === product.id && i.selectedSize === (size || 'S'));
          if (existingIdx >= 0) {
            const next = [...prev];
            next[existingIdx] = { ...next[existingIdx], quantity: next[existingIdx].quantity + quantity };
            return next;
          }
          return [...prev, { ...product, quantity, selectedSize: size || 'S', variantId }];
        });
        setIsCartOpen(true);
        await fetchCart();
        return true;
      } else {
        toast.error(data.message || 'Unable to add item to bag.');
        return false;
      }
    } catch (err) {
      console.error(err);
      toast.error('Unable to reach the store right now. Please make sure the server is running.');
      return false;
    }
  };

  const removeFromCart = async (productId: string, size: string) => {
    const item = cart.find(i => i.id === productId && i.selectedSize === size);
    if (!item) return;

    try {
      const token = await getClerkToken();
      const res = await fetch(`${API_URL}/cart/remove`, buildOptions(token, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, variantId: (item as any).variantId })
      }));
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        toast.info('Item removed from cart');
        await fetchCart();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const updateQuantity = async (productId: string, size: string, quantity: number) => {
    if (quantity <= 0) { removeFromCart(productId, size); return; }

    const item = cart.find(i => i.id === productId && i.selectedSize === size);
    if (!item) return;

    try {
      const token = await getClerkToken();
      const res = await fetch(`${API_URL}/cart/update`, buildOptions(token, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, variantId: (item as any).variantId, quantity })
      }));
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        await fetchCart();
      } else {
        toast.error(data.message || 'Error updating quantity');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const clearCart = async () => {
    try {
      const token = await getClerkToken();
      await fetch(`${API_URL}/cart/clear`, buildOptions(token, { method: 'DELETE' }));
    } catch { /* silent */ }
    setCart([]);
  };

  const totalPrice = cartQuote ? cartQuote.totals.itemsTotal : cart.reduce((total, item) => total + item.price * item.quantity, 0);

  return (
    <CartContext.Provider value={{ cart, cartQuote, loading, addToCart, removeFromCart, updateQuantity, clearCart, totalPrice, refreshCartQuote, isCartOpen, setIsCartOpen }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
