// Reading this as: Mobile Bottom Navigation Bar for Sakshi Clothing, with deep plum accenting, safe-area inset protection, animated indicator, haptic feedback, and guaranteed 48px tap ergonomics. Dials: VARIANCE [8] / MOTION [6] / DENSITY [4].

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sparkles, Grid, ShoppingBag, User, Heart } from 'lucide-react';
import { motion } from 'motion/react';
import { useCart } from '../context/CartContext';

const triggerNativeHaptic = () => {
  try {
    const bridge = (window as any).SakshiNativeApp || (window as any).Android;
    if (bridge && typeof bridge.vibrateTouch === 'function') {
      bridge.vibrateTouch();
    }
  } catch {}
};

export const BottomNav: React.FC = () => {
  const location = useLocation();
  const { cart, setIsCartOpen } = useCart();
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  const navItems = [
    { icon: Sparkles, label: 'Home', path: '/' },
    { icon: Grid, label: 'Shop', path: '/shop' },
    { icon: ShoppingBag, label: 'Bag', isCartTrigger: true, badge: cartCount },
    { icon: Heart, label: 'Saved', path: '/wishlist' },
    { icon: User, label: 'Account', path: '/profile' },
  ];

  const shouldHideBottomNav =
    location.pathname === '/checkout' ||
    location.pathname === '/cart' ||
    location.pathname === '/order-success' ||
    location.pathname === '/payment-retry' ||
    location.pathname.startsWith('/product/');

  if (shouldHideBottomNav) return null;

  const isPathActive = (itemPath?: string) => {
    if (!itemPath) return false;
    if (itemPath === '/') return location.pathname === '/';
    if (itemPath === '/shop') {
      return location.pathname.startsWith('/shop') || location.pathname.startsWith('/category');
    }
    return location.pathname.startsWith(itemPath);
  };

  return (
    <nav
      aria-label="Mobile Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-[50] bg-[#FAF8F5] border-t border-[#E8E5DF] px-3 shadow-lg transition-all"
      style={{
        paddingBottom: 'max(0.5rem, var(--safe-bottom, env(safe-area-inset-bottom, 0px)))',
        height: 'calc(var(--bottom-nav-h, 60px) + var(--safe-bottom, env(safe-area-inset-bottom, 0px)))'
      }}
    >
      <div className="flex justify-around items-center max-w-lg mx-auto h-full">
        {navItems.map((item) => {
          const isActive = isPathActive(item.path);
          const Icon = item.icon;

          if (item.isCartTrigger) {
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  triggerNativeHaptic();
                  setIsCartOpen(true);
                }}
                className="relative flex flex-col items-center justify-center gap-1 min-w-[54px] min-h-[48px] py-1 px-2 focus:outline-none active:scale-95 transition-transform"
                aria-label="Open Shopping Bag"
              >
                <div className="relative text-[#6B7280] hover:text-[#7B1E2B] transition-colors">
                  <Icon size={20} strokeWidth={2} />
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute -top-1 -right-2 bg-[#7B1E2B] text-white text-[9px] font-sans font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[9px] font-sans font-semibold uppercase tracking-wider text-[#6B7280]">
                  {item.label}
                </span>
              </button>
            );
          }

          return (
            <Link
              key={item.label}
              to={item.path || '/'}
              onClick={triggerNativeHaptic}
              className="relative flex flex-col items-center justify-center gap-1 min-w-[54px] min-h-[48px] py-1 px-2 focus:outline-none active:scale-95 transition-transform"
              aria-current={isActive ? 'page' : undefined}
            >
              <div
                className={`relative transition-colors duration-200 ${
                  isActive ? 'text-[#7B1E2B]' : 'text-[#6B7280] hover:text-[#1A1A1A]'
                }`}
              >
                <Icon size={20} strokeWidth={isActive ? 2.4 : 1.8} />
              </div>
              <span
                className={`text-[9px] font-sans font-semibold uppercase tracking-wider transition-colors duration-200 ${
                  isActive ? 'text-[#7B1E2B] font-bold' : 'text-[#6B7280]'
                }`}
              >
                {item.label}
              </span>
              {isActive && (
                <motion.div
                  layoutId="bottomNavIndicator"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="w-1.5 h-1.5 rounded-full bg-[#7B1E2B] absolute -bottom-0.5"
                />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
