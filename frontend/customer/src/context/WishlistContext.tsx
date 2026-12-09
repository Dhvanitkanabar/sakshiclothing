import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth as useClerkAuth } from '@clerk/clerk-react';
import { Product } from '../types';
import { toast } from 'sonner';
import { API_URL, authedFetch, safeJson } from '../lib/api';

interface WishlistContextType {
  wishlist: Product[];
  toggleWishlist: (product: Product) => void;
  isInWishlist: (productId: string) => boolean;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export const WishlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const { getToken } = useClerkAuth();

  const fetchWishlist = useCallback(async () => {
    try {
      let token: string | null = null;
      try { token = await getToken(); } catch {}
      if (!token) {
        setWishlist([]);
        return;
      }
      const res = await authedFetch(`${API_URL}/wishlist`, {}, token);
      if (!res.ok) {
        setWishlist([]);
        return;
      }
      const data = await safeJson(res);
      if (data.success && data.data && data.data.products) {
        const frontendProducts = data.data.products.map((p: any) => ({
          id: p._id || p.id,
          name: p.name || 'Product',
          price: p.pricing?.basePrice || 0,
          category: p.category?.name || 'Women',
          subCategory: '',
          sizes: p.variants?.map((v: any) => v.size) || ['S', 'M', 'L'],
          variants: p.variants || [],
          image: p.thumbnail?.url || p.images?.[0]?.url || '/placeholder-product.svg',
          description: p.description || ''
        }));
        setWishlist(frontendProducts);
      } else {
        setWishlist([]);
      }
    } catch {
      setWishlist([]);
    }
  }, [getToken]);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  const toggleWishlist = async (product: Product) => {
    const exists = wishlist.find((p) => p.id === product.id);

    try {
      let token: string | null = null;
      try { token = await getToken(); } catch {}
      if (exists) {
        const res = await authedFetch(`${API_URL}/wishlist/remove`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productId: product.id })
        }, token);
        const data = await safeJson(res);
        if (res.ok && data.success) {
          toast.info(`Removed ${product.name} from wishlist`);
          fetchWishlist();
        } else {
          toast.error(data.message || 'Could not update wishlist');
        }
      } else {
        const res = await authedFetch(`${API_URL}/wishlist/add`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productId: product.id })
        }, token);
        const data = await safeJson(res);
        if (res.ok && data.success) {
          toast.success(`Added ${product.name} to wishlist`);
          fetchWishlist();
        } else {
          toast.error(data.message || 'Could not update wishlist');
        }
      }
    } catch {
      toast.error('Failed to update wishlist');
    }
  };

  const isInWishlist = (productId: string) => wishlist.some((p) => p.id === productId);

  return (
    <WishlistContext.Provider value={{ wishlist, toggleWishlist, isInWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (context === undefined) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
};
