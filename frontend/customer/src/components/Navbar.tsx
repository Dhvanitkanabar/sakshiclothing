import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Truck,
  Sparkles,
  Headphones,
  Search,
  User,
  Heart,
  ShoppingBag,
  ChevronDown,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { BUSINESS_CONFIG } from '../config/business';
import Portal from './Portal';

export const Navbar: React.FC = () => {
  const { isSignedIn } = useAuth();
  const { cart, setIsCartOpen } = useCart();
  const cartCount = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
  const { wishlist } = useWishlist();
  const navigate = useNavigate();
  const location = useLocation();

  const [scrolled, setScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<'shop' | 'collections' | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setOpenDropdown(null);
  }, [location.pathname, location.search]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    navigate(`/shop?search=${encodeURIComponent(q)}`);
    setMobileSearchOpen(false);
  };

  const isHome = location.pathname === '/' || location.pathname === '/women' || location.pathname === '/men';
  const isShop = location.pathname.startsWith('/shop') || location.pathname.startsWith('/category');
  const isContact = location.pathname === '/contact';

  return (
    <>
      {/* ─── ANNOUNCEMENT BAR (32px, #5E1824) ───────────────────────────── */}
      <div
        className="w-full bg-[#5E1824] text-[#FFF8F3] text-[12.5px] leading-none select-none"
        style={{ paddingTop: 'var(--safe-top, 0px)' }}
      >
        <div className="sakshi-container h-8 flex items-center justify-center lg:justify-between">
          <div className="hidden lg:flex items-center gap-2">
            <Truck size={14} strokeWidth={1.5} className="text-[#D9B98A]" />
            <span>Free Shipping on orders above ₹{BUSINESS_CONFIG.policies.freeShippingThreshold}</span>
          </div>

          <div className="flex items-center gap-2.5 truncate">
            <Sparkles size={13} strokeWidth={1.5} className="text-[#D9B98A] shrink-0" />
            <span>Shop the Latest Trends</span>
            <span className="opacity-40">|</span>
            <span className="font-medium">Up to 50% OFF</span>
          </div>

          <div className="hidden lg:flex items-center gap-3">
            <Link to="/track-order" className="hover:text-[#D9B98A] transition-colors">
              Track Order
            </Link>
            <span className="opacity-40">|</span>
            <Link to="/contact" className="flex items-center gap-1.5 hover:text-[#D9B98A] transition-colors">
              <Headphones size={13} strokeWidth={1.5} />
              <span>Support</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ─── STICKY HEADER (64px, #FCEFE5) ──────────────────────────────── */}
      <header
        className={`sticky top-0 z-40 w-full bg-[#FCEFE5]/95 border-b border-[#EBD9CC] transition-shadow ${scrolled ? 'backdrop-blur-md shadow-[0_4px_20px_rgba(94,24,36,0.08)]' : ''
          }`}
      >
        <div className="sakshi-container h-16 flex items-center justify-between gap-4">
          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden w-11 h-11 -ml-2 flex items-center justify-center text-[#3A1D1D]"
            aria-label="Open menu"
          >
            <Menu size={22} strokeWidth={1.5} />
          </button>

          {/* Left: Stacked Wordmark */}
          <Link to="/" className="flex flex-col items-center lg:items-start leading-none shrink-0">
            <span className="font-serif text-[26px] sm:text-[28px] tracking-[0.04em] text-[#6E1C2A] font-normal">
              SAKSHI
            </span>
            <span className="font-serif text-[12px] sm:text-[13px] tracking-[0.22em] text-[#6E1C2A] mt-0.5">
              CLOTHING
            </span>
          </Link>

          {/* Center Nav (Desktop) */}
          <nav className="hidden lg:flex items-center gap-8 text-[15px] font-medium text-[#3A1D1D]">
            <Link
              to="/"
              className={`py-5 border-b-2 transition-colors ${isHome ? 'text-[#6E1C2A] border-[#6E1C2A]' : 'border-transparent hover:text-[#8A2535]'
                }`}
            >
              Home
            </Link>

            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown('shop')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className={`py-5 border-b-2 flex items-center gap-1 transition-colors ${isShop ? 'text-[#6E1C2A] border-[#6E1C2A]' : 'border-transparent hover:text-[#8A2535]'
                  }`}
              >
                <span>Shop</span>
                <ChevronDown size={14} strokeWidth={1.75} />
              </button>
              {openDropdown === 'shop' && (
                <div className="absolute left-0 top-full w-52 bg-[#FFF8F3] border border-[#EBD9CC] rounded-xl shadow-[0_10px_32px_rgba(94,24,36,0.14)] py-2 z-50">
                  <Link to="/category/women" onClick={() => setOpenDropdown(null)} className="block px-4 py-2 text-[14px] hover:bg-[#FCEFE5] text-[#3A1D1D]">Women</Link>
                  <Link to="/category/men" onClick={() => setOpenDropdown(null)} className="block px-4 py-2 text-[14px] hover:bg-[#FCEFE5] text-[#3A1D1D]">Men</Link>
                  <Link to="/category/imitation-jewellery" onClick={() => setOpenDropdown(null)} className="block px-4 py-2 text-[14px] hover:bg-[#FCEFE5] text-[#3A1D1D]">Imitation Jewellery</Link>
                  <Link to="/shop?sort=newest" onClick={() => setOpenDropdown(null)} className="block px-4 py-2 text-[14px] hover:bg-[#FCEFE5] text-[#3A1D1D]">New Arrivals</Link>
                  <Link to="/shop" onClick={() => setOpenDropdown(null)} className="block px-4 py-2 text-[14px] hover:bg-[#FCEFE5] text-[#6E1C2A] font-semibold">All Outfits</Link>
                </div>
              )}
            </div>

            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown('collections')}
              onMouseLeave={() => setOpenDropdown(null)}
            >
              <button
                type="button"
                onClick={() => setOpenDropdown((v) => (v === 'collections' ? null : 'collections'))}
                className="py-5 border-b-2 border-transparent hover:text-[#8A2535] flex items-center gap-1 transition-colors"
              >
                <span>Collections</span>
                <ChevronDown size={14} strokeWidth={1.75} />
              </button>
              {openDropdown === 'collections' && (
                <div className="absolute left-0 top-full w-52 bg-[#FFF8F3] border border-[#EBD9CC] rounded-xl shadow-[0_10px_32px_rgba(94,24,36,0.14)] py-2 z-50">
                  <Link to="/shop?search=Festive" onClick={() => setOpenDropdown(null)} className="block px-4 py-2 text-[14px] hover:bg-[#FCEFE5] text-[#3A1D1D]">Festive Edit</Link>
                  <Link to="/shop?search=Bridal" onClick={() => setOpenDropdown(null)} className="block px-4 py-2 text-[14px] hover:bg-[#FCEFE5] text-[#3A1D1D]">Wedding Season</Link>
                  <Link to="/shop?search=Daily" onClick={() => setOpenDropdown(null)} className="block px-4 py-2 text-[14px] hover:bg-[#FCEFE5] text-[#3A1D1D]">Daily Wear</Link>
                  <Link to="/shop?search=Co-ord" onClick={() => setOpenDropdown(null)} className="block px-4 py-2 text-[14px] hover:bg-[#FCEFE5] text-[#3A1D1D]">Co-ord Sets</Link>
                </div>
              )}
            </div>

            <Link
              to="/shipping-policy"
              className="py-5 border-b-2 border-transparent hover:text-[#8A2535] transition-colors"
            >
              About
            </Link>

            <Link
              to="/contact"
              className={`py-5 border-b-2 transition-colors ${isContact ? 'text-[#6E1C2A] border-[#6E1C2A]' : 'border-transparent hover:text-[#8A2535]'
                }`}
            >
              Contact
            </Link>
          </nav>

          {/* Right: Search Pill + User + Heart + Bag */}
          <div className="flex items-center gap-2 sm:gap-4">
            <form onSubmit={handleSearchSubmit} className="hidden lg:flex items-center relative">
              <Search size={15} strokeWidth={1.5} className="absolute left-3.5 text-[#6F5650] pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for outfits..."
                className="w-[210px] focus:w-[260px] h-9 pl-9 pr-4 rounded-full bg-[#FFF8F3] border border-[#EBD9CC] text-[13px] text-[#3A1D1D] placeholder:text-[#9A857F] focus:outline-none focus:border-[#6E1C2A] transition-all"
              />
            </form>

            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              className="lg:hidden w-10 h-10 flex items-center justify-center text-[#3A1D1D]"
              aria-label="Search"
            >
              <Search size={21} strokeWidth={1.5} />
            </button>

            <Link
              to={isSignedIn ? '/profile' : '/login'}
              className="hidden sm:flex w-10 h-10 items-center justify-center text-[#3A1D1D] hover:text-[#6E1C2A] transition-colors"
              aria-label={isSignedIn ? 'My Account' : 'Sign In'}
            >
              <User size={22} strokeWidth={1.5} />
            </Link>

            <Link
              to="/wishlist"
              className="hidden sm:flex w-10 h-10 items-center justify-center text-[#3A1D1D] hover:text-[#6E1C2A] transition-colors relative"
              aria-label="Wishlist"
            >
              <Heart size={22} strokeWidth={1.5} />
              {wishlist.length > 0 && (
                <span className="absolute top-1.5 right-1 w-2 h-2 rounded-full bg-[#6E1C2A]" />
              )}
            </Link>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="w-10 h-10 flex items-center justify-center text-[#3A1D1D] hover:text-[#6E1C2A] transition-colors relative"
              aria-label="Shopping Bag"
            >
              <ShoppingBag size={22} strokeWidth={1.5} />
              {cartCount > 0 && (
                <span
                  aria-live="polite"
                  className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#6E1C2A] text-[#FFF8F3] text-[11px] font-semibold flex items-center justify-center leading-none"
                >
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        {mobileSearchOpen && (
          <div className="lg:hidden px-4 pb-3 border-t border-[#EBD9CC] bg-[#FCEFE5]">
            <form onSubmit={handleSearchSubmit} className="relative mt-2.5">
              <Search size={16} strokeWidth={1.5} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6F5650]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for outfits..."
                autoFocus
                className="w-full h-11 pl-10 pr-4 rounded-full bg-[#FFF8F3] border border-[#EBD9CC] text-[16px] text-[#3A1D1D] placeholder:text-[#9A857F] focus:outline-none focus:border-[#6E1C2A]"
              />
            </form>
          </div>
        )}
      </header>

      {/* ─── MOBILE LEFT DRAWER ─────────────────────────────────────────── */}
      {mobileMenuOpen && (
        <Portal>
          <div className="fixed inset-0 z-[80] flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/40"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <aside
              className="relative w-[290px] max-w-[85vw] h-full bg-[#FFF8F3] shadow-2xl flex flex-col z-10 overflow-y-auto"
              style={{
                paddingTop: 'calc(var(--safe-top, 0px) + 16px)',
                paddingBottom: 'calc(var(--safe-bottom, 0px) + 24px)',
              }}
            >
              <div className="px-5 pb-4 border-b border-[#EBD9CC] flex items-center justify-between">
                <div className="leading-none">
                  <span className="font-serif text-[22px] tracking-[0.04em] text-[#6E1C2A] block">SAKSHI</span>
                  <span className="font-serif text-[10px] tracking-[0.22em] text-[#6E1C2A]">CLOTHING</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-10 h-10 flex items-center justify-center text-[#3A1D1D]"
                  aria-label="Close menu"
                >
                  <X size={20} />
                </button>
              </div>

              <nav className="flex-1 px-4 py-4 space-y-1 text-[15px] font-medium text-[#3A1D1D]">
                <Link to="/women" className="block px-3 py-2.5 rounded-lg hover:bg-[#FCEFE5]">Women's Home</Link>
                <Link to="/men" className="block px-3 py-2.5 rounded-lg hover:bg-[#FCEFE5]">Men's Home</Link>
                <Link to="/shop" className="block px-3 py-2.5 rounded-lg hover:bg-[#FCEFE5]">Shop All</Link>
                <Link to="/shop?category=jewellery" className="block px-3 py-2.5 rounded-lg hover:bg-[#FCEFE5]">Imitation Jewellery</Link>
                <Link to="/wishlist" className="block px-3 py-2.5 rounded-lg hover:bg-[#FCEFE5]">Wishlist</Link>
                <Link to="/track-order" className="block px-3 py-2.5 rounded-lg hover:bg-[#FCEFE5]">Track Order</Link>
                <Link to="/contact" className="block px-3 py-2.5 rounded-lg hover:bg-[#FCEFE5]">Support & Contact</Link>
              </nav>

              <div className="px-5 pt-4 border-t border-[#EBD9CC]">
                <Link
                  to={isSignedIn ? '/profile' : '/login'}
                  className="w-full h-11 rounded-full bg-[#6E1C2A] text-[#FFF8F3] font-medium text-[15px] flex items-center justify-center"
                >
                  {isSignedIn ? 'My Account' : 'Sign In / Register'}
                </Link>
              </div>
            </aside>
          </div>
        </Portal>
      )}
    </>
  );
};

export default Navbar;
