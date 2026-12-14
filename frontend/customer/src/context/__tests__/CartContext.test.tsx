import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, act, waitFor } from '@testing-library/react';
import { CartProvider, useCart } from '../CartContext';

let mockSignedIn = false;
const mockGetToken = vi.fn(async () => (mockSignedIn ? 'clerk_test_token' : null));

vi.mock('@clerk/clerk-react', () => ({
  useAuth: () => ({
    isSignedIn: mockSignedIn,
    getToken: mockGetToken,
  }),
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

vi.mock('../../components/AddToCartOverlay', () => ({
  triggerAddedToCartAnimation: vi.fn(),
}));

const sampleProduct: any = {
  id: 'prod_1',
  name: 'Silk Kurti',
  price: 1999,
  images: ['/img.jpg'],
  variants: [{ _id: 'var_s', size: 'S', stock: 5 }],
};

describe('CartContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    localStorage.clear();
    mockSignedIn = false;
    Object.defineProperty(window, 'location', {
      value: { pathname: '/product/prod_1', search: '', href: 'http://localhost:3001/product/prod_1' },
      writable: true,
    });
    globalThis.fetch = vi.fn(async () =>
      new Response(JSON.stringify({ success: true, data: { items: [] } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    ) as any;
  });

  it('redirects signed-out user to /login and stores pendingCartItem without calling /cart/add', async () => {
    let ctx: any;
    const Probe = () => {
      ctx = useCart();
      return null;
    };
    render(
      <CartProvider>
        <Probe />
      </CartProvider>
    );

    let added = true;
    await act(async () => {
      added = await ctx.addToCart(sampleProduct, 'S', 1);
    });

    expect(added).toBe(false);
    expect(sessionStorage.getItem('pendingCartItem')).toContain('prod_1');
    expect(window.location.href).toBe('/login');
    const addCalls = (globalThis.fetch as any).mock.calls.filter((c: any[]) => String(c[0]).includes('/cart/add'));
    expect(addCalls.length).toBe(0);
  });

  it('adds item for signed-in user and updates cart from server response', async () => {
    mockSignedIn = true;
    globalThis.fetch = vi.fn(async (url: string) => {
      if (url.includes('/cart/add')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              items: [
                {
                  product: { _id: 'prod_1', name: 'Silk Kurti', variants: [{ _id: 'var_s', size: 'S' }] },
                  variantId: 'var_s',
                  price: 1999,
                  quantity: 1,
                },
              ],
            },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
      return new Response(JSON.stringify({ success: true, data: { items: [] } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }) as any;

    let ctx: any;
    const Probe = () => {
      ctx = useCart();
      return null;
    };
    render(
      <CartProvider>
        <Probe />
      </CartProvider>
    );

    await waitFor(() => expect(ctx).toBeDefined());

    let added = false;
    await act(async () => {
      added = await ctx.addToCart(sampleProduct, 'S', 1);
    });

    expect(added).toBe(true);
    expect(ctx.cart.length).toBe(1);
    expect(ctx.cart[0].id).toBe('prod_1');
  });

  it('never overwrites non-empty cart when fetchCart gets 503', async () => {
    mockSignedIn = true;
    let callCount = 0;
    globalThis.fetch = vi.fn(async (url: string) => {
      if (url.includes('/cart/add')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              items: [
                {
                  product: { _id: 'prod_1', name: 'Silk Kurti', variants: [{ _id: 'var_s', size: 'S' }] },
                  variantId: 'var_s',
                  price: 1999,
                  quantity: 1,
                },
              ],
            },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        );
      }
      callCount++;
      if (callCount > 1 && url.endsWith('/cart')) {
        return new Response('Service Unavailable', { status: 503 });
      }
      return new Response(JSON.stringify({ success: true, data: { items: [] } }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }) as any;

    let ctx: any;
    const Probe = () => {
      ctx = useCart();
      return null;
    };
    render(
      <CartProvider>
        <Probe />
      </CartProvider>
    );

    await waitFor(() => expect(ctx).toBeDefined());
    await act(async () => {
      await ctx.addToCart(sampleProduct, 'S', 1);
    });
    expect(ctx.cart.length).toBe(1);
  });
});
