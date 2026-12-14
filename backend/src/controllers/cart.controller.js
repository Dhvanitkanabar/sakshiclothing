import crypto from 'crypto';
import cartService from '../services/cart.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const getUserIdAndGuestId = (req, res) => {
  const userId = req.user ? req.user._id : null;
  let guestId = req.cookies?.guestId || req.headers['x-guest-id'];

  if (!userId && !guestId) {
    guestId = crypto.randomUUID();
    res.cookie('guestId', guestId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
    });
  }
  return { userId, guestId };
};

class CartController {
  getCart = asyncHandler(async (req, res) => {
    const { userId, guestId } = getUserIdAndGuestId(req, res);
    const cart = await cartService.getCart(userId, guestId);
    res.status(200).json({ success: true, data: cart });
  });

  addToCart = asyncHandler(async (req, res) => {
    const { userId, guestId } = getUserIdAndGuestId(req, res);
    const { productId, variantId, quantity } = req.body;
    
    if (!productId || !variantId || !quantity) {
      return res.status(400).json({ success: false, message: 'productId, variantId, and quantity are required' });
    }

    const parsedQty = parseInt(quantity, 10);
    if (isNaN(parsedQty) || parsedQty <= 0) {
      return res.status(400).json({ success: false, message: 'Quantity must be a positive integer' });
    }

    const cart = await cartService.addToCart(userId, guestId, productId, variantId, parsedQty);
    res.status(200).json({ success: true, data: cart, message: 'Item added to cart' });
  });

  updateQuantity = asyncHandler(async (req, res) => {
    const { userId, guestId } = getUserIdAndGuestId(req, res);
    const { productId, variantId, quantity } = req.body;

    if (!productId || !variantId || quantity === undefined) {
      return res.status(400).json({ success: false, message: 'productId, variantId, and quantity are required' });
    }

    const parsedQty = parseInt(quantity, 10);
    if (isNaN(parsedQty) || parsedQty <= 0) {
      return res.status(400).json({ success: false, message: 'Quantity must be a positive integer' });
    }

    const cart = await cartService.updateItemQuantity(userId, guestId, productId, variantId, parsedQty);
    res.status(200).json({ success: true, data: cart, message: 'Cart updated' });
  });

  removeItem = asyncHandler(async (req, res) => {
    const { userId, guestId } = getUserIdAndGuestId(req, res);
    const { productId, variantId } = req.body;

    const cart = await cartService.removeItem(userId, guestId, productId, variantId);
    res.status(200).json({ success: true, data: cart, message: 'Item removed from cart' });
  });

  buyNow = asyncHandler(async (req, res) => {
    // Buy Now typically bypasses the cart or creates a temporary cart session.
    // For simplicity, we can just add to cart and return it.
    const { userId, guestId } = getUserIdAndGuestId(req, res);
    const { productId, variantId, quantity } = req.body;

    const parsedQty = parseInt(quantity || 1, 10);
    if (isNaN(parsedQty) || parsedQty <= 0) {
      return res.status(400).json({ success: false, message: 'Quantity must be a positive integer' });
    }

    await cartService.clearCart(userId, guestId);
    const cart = await cartService.addToCart(userId, guestId, productId, variantId, parsedQty);
    
    res.status(200).json({ success: true, data: cart, message: 'Proceeding to checkout' });
  });

  clearCart = asyncHandler(async (req, res) => {
    const { userId, guestId } = getUserIdAndGuestId(req, res);
    await cartService.clearCart(userId, guestId);
    res.status(200).json({ success: true, message: 'Cart cleared' });
  });

  getCartQuote = asyncHandler(async (req, res) => {
    const { userId, guestId } = getUserIdAndGuestId(req, res);
    const { items, couponCode, paymentMethod = 'razorpay' } = req.body || {};
    const quote = await cartService.getCartQuote(userId, guestId, { items, couponCode, paymentMethod });
    res.status(200).json({ success: true, data: quote, message: 'Cart quote generated successfully' });
  });

  getAllCarts = asyncHandler(async (req, res) => {
    const carts = await cartService.getAllCarts();
    res.status(200).json({ success: true, data: carts });
  });
}

export default new CartController();
