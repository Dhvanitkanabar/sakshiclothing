// Reading this as: Storefront Home Page for Sakshi Clothing (Surat, India; Everyday Indian Fashion & Imitation Jewellery), targeting modern shoppers with an airy, bold, editorial luxury aesthetic. Dials: VARIANCE [8] / MOTION [6] / DENSITY [4].

import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useTransform, useReducedMotion, useInView } from 'motion/react';
import {
  ArrowRight,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  Truck,
  RotateCcw,
  Star,
  Banknote,
  ChevronRight,
  ChevronLeft,
  Check,
  ShoppingBag,
  Heart,
  ChevronDown,
  MapPin
} from 'lucide-react';
import { Product } from '../types';
import ProductCard from '../components/ProductCard';
import TrustStrip from '../components/TrustStrip';
import SectionTitle from '../components/SectionTitle';
import { ProductGridSkeleton } from '../components/Skeletons';
import { fetchHomepageData, fetchProducts, getCachedProducts, HomepageData } from '../lib/api';
import { Button } from '../components/ui/Button';
import { BUSINESS_CONFIG } from '../config/business';
import SEOHead, { getOrganizationSchema } from '../components/SEOHead';
import { useCart } from '../context/CartContext';
import { toast } from 'sonner';
import {
  Reveal,
  StaggerGroup,
  StaggerItem,
  SectionTransition,
  CurtainSection,
  MOTION_CONFIG
} from '../lib/motion';
import ShopByOccasion from '../components/home/ShopByOccasion';
import ColourStory from '../components/home/ColourStory';
import RecentlyViewedRail from '../components/home/RecentlyViewedRail';
import RewardsTeaser from '../components/home/RewardsTeaser';
import OfferCountdown from '../components/home/OfferCountdown';

const AnimatedCounter: React.FC<{ value: number; prefix?: string; suffix?: string; colorClass?: string }> = ({
  value,
  prefix = '',
  suffix = '',
  colorClass = 'text-[#7B1E2B]'
}) => {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLParagraphElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-40px' });
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!isInView) return;
    if (prefersReduced) {
      setCount(value);
      return;
    }
    let startTime: number | null = null;
    const duration = 1200;
    const step = (now: number) => {
      if (!startTime) startTime = now;
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setCount(Math.floor(ease * value));
      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };
    requestAnimationFrame(step);
  }, [isInView, value, prefersReduced]);

  return (
    <p ref={ref} className={`font-serif text-2xl sm:text-3xl font-bold ${colorClass}`}>
      {prefix}{count.toLocaleString('en-IN')}{suffix}
    </p>
  );
};

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const prefersReducedMotion = useReducedMotion();

  // Instant initial render from cached products; background sync from API
  const location = useLocation();
  const isMen = location.pathname === '/men';
  useEffect(() => {
    try {
      localStorage.setItem('sakshi_gender_pref', isMen ? 'men' : 'women');
    } catch { /* ignore */ }
  }, [isMen]);

  const [products, setProducts] = useState<Product[]>(getCachedProducts);
  const [homepageData, setHomepageData] = useState<HomepageData | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'clothing' | 'jewellery'>('all');
  const [loading, setLoading] = useState(false);

  // Hero carousel state
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isSlidePaused, setIsSlidePaused] = useState(false);

  // Shop the look interactive state
  const [selectedLookIndex, setSelectedLookIndex] = useState(0);
  const [activeHotspot, setActiveHotspot] = useState<'clothing' | 'jewellery' | null>(null);

  // Newsletter state
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

  // Parallax ref for hero & brand story
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: pageScrollProgress } = useScroll();
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start']
  });
  const heroParallaxY = useTransform(
    heroScrollProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [0, 50]
  );

  // Trending rail ref for drag / arrow scroll
  const trendingRailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;
    const loadStoreData = async () => {
      setLoading(true);
      try {
        const [cmsData, allProducts] = await Promise.all([
          fetchHomepageData(),
          fetchProducts()
        ]);
        if (!isMounted) return;
        if (cmsData) {
          setHomepageData(cmsData);
        }
        if (Array.isArray(allProducts) && allProducts.length > 0) {
          setProducts(allProducts);
        }
      } catch (err) {
        console.warn('Background sync fallback:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadStoreData();
    return () => { isMounted = false; };
  }, []);

  // Campaign Banners with separate mobile portrait and desktop wide crop
  const defaultHeroBanners = [
    {
      id: 'banner-1',
      title: 'The Festive Drapes of Surat',
      subtitle: 'Art silk sarees, jacquard lehengas, and daily kurti sets crafted for celebrations.',
      ctaText: 'Explore Women’s Collection',
      ctaLink: '/shop?category=Women',
      tag: 'New Festive Drop',
      desktopImage: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1800&q=80',
      mobileImage: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'banner-2',
      title: 'Skin-Friendly Imitation Jewels',
      subtitle: 'Brass & copper alloy choker suites, jhumkas, and bangles with lustrous gold plating.',
      ctaText: 'Discover Jewellery',
      ctaLink: '/shop?category=Jewellery',
      tag: 'Festive Jewellery',
      desktopImage: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=1800&q=80',
      mobileImage: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'banner-3',
      title: 'Family Celebrations Edit',
      subtitle: 'Festive kurta sets for men and joyful ethnic ensembles for kids.',
      ctaText: 'Shop All Festive Pieces',
      ctaLink: '/shop',
      tag: 'Family Occasions',
      desktopImage: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=1800&q=80',
      mobileImage: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=800&q=80'
    }
  ];

  const heroBanners = (homepageData?.heroBanners && homepageData.heroBanners.length > 0)
    ? homepageData.heroBanners.map((b: any, i: number) => ({
      id: b._id || `banner-${i}`,
      title: b.title || defaultHeroBanners[i % defaultHeroBanners.length].title,
      subtitle: b.subtitle || defaultHeroBanners[i % defaultHeroBanners.length].subtitle,
      ctaText: b.buttonText || defaultHeroBanners[i % defaultHeroBanners.length].ctaText,
      ctaLink: b.linkUrl || defaultHeroBanners[i % defaultHeroBanners.length].ctaLink,
      tag: b.tag || 'Surat Direct',
      desktopImage: b.image?.url || defaultHeroBanners[i % defaultHeroBanners.length].desktopImage,
      mobileImage: b.mobileImage?.url || b.image?.url || defaultHeroBanners[i % defaultHeroBanners.length].mobileImage,
    }))
    : defaultHeroBanners;

  const reviews = homepageData?.reviews || [];

  const jewelleryProducts = homepageData?.jewelleryProducts?.length
    ? homepageData.jewelleryProducts
    : products.filter(p => {
      const c = (p.category || '').toLowerCase();
      const s = (p.subCategory || '').toLowerCase();
      return c.includes('jewel') || s.includes('jewel') || s.includes('necklace') || s.includes('earring') || s.includes('bangle');
    });

  const clothingProducts = products.filter(p => {
    const c = (p.category || '').toLowerCase();
    return !c.includes('jewel');
  });

  // Carousel slide timer for hero
  useEffect(() => {
    if (heroBanners.length <= 1 || isSlidePaused) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroBanners.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [heroBanners.length, isSlidePaused]);

  // Filter products by tab
  const getTabProducts = () => {
    switch (activeTab) {
      case 'clothing':
        return clothingProducts;
      case 'jewellery':
        return jewelleryProducts;
      case 'all':
      default:
        return products;
    }
  };

  const displayedProducts = getTabProducts();

  // Scroll controls for trending rail
  const scrollTrending = (direction: 'left' | 'right') => {
    if (trendingRailRef.current) {
      const offset = direction === 'left' ? -340 : 340;
      trendingRailRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  // Curated Looks for "Shop The Look"
  const curatedLooks = [
    {
      title: "Festive Silk & Kundan Grace",
      subtitle: "Surat Art Silk Saree paired with Gold-Plated Kundan Choker",
      drape: clothingProducts[0] || products[0] || null,
      jewel: jewelleryProducts[0] || products[1] || null,
      image: clothingProducts[0]?.image || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1000&q=80",
      clothingHotspot: { top: "48%", left: "48%" },
      jewelHotspot: { top: "28%", left: "50%" }
    },
    {
      title: "Contemporary Casual & Chandbalis",
      subtitle: "Breathable Cotton Kurti Set paired with Floral Enamel Earrings",
      drape: clothingProducts[1] || products[2] || null,
      jewel: jewelleryProducts[1] || products[3] || null,
      image: clothingProducts[1]?.image || "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=1000&q=80",
      clothingHotspot: { top: "52%", left: "52%" },
      jewelHotspot: { top: "24%", left: "46%" }
    },
    {
      title: "Celebration Jacquard & Rani Haar",
      subtitle: "Flared Jacquard Lehenga paired with Traditional Temple Necklace",
      drape: clothingProducts[2] || products[4] || null,
      jewel: jewelleryProducts[2] || products[5] || null,
      image: clothingProducts[2]?.image || "https://images.unsplash.com/photo-1594552072238-b8a33785b261?auto=format&fit=crop&w=1000&q=80",
      clothingHotspot: { top: "60%", left: "50%" },
      jewelHotspot: { top: "32%", left: "49%" }
    }
  ];

  const currentLook = curatedLooks[selectedLookIndex] || curatedLooks[0];

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail || !newsletterEmail.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }
    setNewsletterSubscribed(true);
    toast.success('Thank you! You are now subscribed to Sakshi Clothing previews.');
    setNewsletterEmail('');
  };

  const activeBanner = heroBanners[currentSlide] || heroBanners[0];

  return (
    <div className="bg-[#FAF8F5] text-[#111111] min-h-screen selection:bg-[#7B1E2B] selection:text-white overflow-x-hidden font-sans">
      <SEOHead
        title="Sakshi Clothing | Everyday Indian Fashion & Imitation Jewellery | Surat"
        description={`Everyday sarees, kurti sets, and imitation jewellery dispatched directly from Surat. Free shipping above ₹${BUSINESS_CONFIG.policies.freeShippingThreshold} with instant UPI checkout.`}
        jsonLd={getOrganizationSchema()}
      />

      {/* ─── 1. FULL-WIDTH CAMPAIGN HERO SLIDER ─────────── */}
      <section
        ref={heroRef}
        id="hero-banner"
        onMouseEnter={() => setIsSlidePaused(true)}
        onMouseLeave={() => setIsSlidePaused(false)}
        className="relative w-full h-[240px] sm:h-[290px] md:h-[340px] bg-[#F4DCC8] flex items-end overflow-hidden border-b border-[#F4DCC8]"
      >
        {/* Parallax Background Canvas with Art-Directed Pictures */}
        <motion.div
          style={{ y: heroParallaxY }}
          className="absolute inset-0 w-full h-full"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={activeBanner.id}
              initial={{ opacity: 0, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full h-full"
            >
              <picture className="w-full h-full block">
                {/* Mobile Portrait Crop (max-width: 767px) */}
                <source media="(max-width: 767px)" srcSet={activeBanner.mobileImage} />
                {/* Desktop Cinematic Wide Crop */}
                <img
                  src={activeBanner.desktopImage}
                  alt={activeBanner.title}
                  fetchPriority="high"
                  className="w-full h-full object-cover object-top sm:object-[50%_15%]"
                />
              </picture>

              {/* Enhanced Soft Gradient Scrim: guarantees contrast > 4.5:1 on every slide */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none" />
              <div className="absolute inset-0 bg-radial-at-c from-transparent via-black/15 to-black/40 pointer-events-none" />
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {/* Ambient Top Subtle Badge */}
        <div className="absolute top-4 sm:top-6 left-4 sm:left-8 z-20">
          <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-white/90 backdrop-blur-md border border-[#E8E5DF] text-[#7B1E2B] text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-[#C6A15B]" />
            <span>Surat Direct Fashion · Pan-India Dispatch</span>
          </div>
        </div>

        {/* Carousel Arrow Controls */}
        {heroBanners.length > 1 && (
          <div className="hidden sm:flex absolute right-8 top-1/2 -translate-y-1/2 z-20 flex-col gap-2">
            <button
              onClick={() => setCurrentSlide((prev) => (prev - 1 + heroBanners.length) % heroBanners.length)}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/90 backdrop-blur-md text-[#111111] hover:bg-[#7B1E2B] hover:text-white flex items-center justify-center transition-all shadow-md focus:outline-none"
              aria-label="Previous Campaign Banner"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              onClick={() => setCurrentSlide((prev) => (prev + 1) % heroBanners.length)}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/90 backdrop-blur-md text-[#111111] hover:bg-[#7B1E2B] hover:text-white flex items-center justify-center transition-all shadow-md focus:outline-none"
              aria-label="Next Campaign Banner"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}

        {/* Minimal Hero Bottom Overlay & Clear Call to Action */}
        <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-8 w-full pb-6 sm:pb-10 md:pb-12">
          {/* Soft Scrim container: guarantees > 4.5:1 text contrast on any bright image */}
          <div className="max-w-2xl p-4 sm:p-6 rounded-3xl bg-black/35 sm:bg-black/25 backdrop-blur-xs border border-white/10 shadow-2xl space-y-3 sm:space-y-4">

            <AnimatePresence mode="wait">
              <motion.div
                key={activeBanner.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-1.5 sm:space-y-2.5"
              >
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#C6A15B] text-white text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider shadow-xs">
                  {activeBanner.tag}
                </span>

                <h1 className="font-serif text-2xl sm:text-4xl lg:text-5xl text-white font-medium tracking-tight leading-[1.15] drop-shadow-sm">
                  {activeBanner.title}
                </h1>

                <p className="text-white/95 text-xs sm:text-sm font-normal max-w-xl leading-relaxed drop-shadow-xs line-clamp-2">
                  {activeBanner.subtitle}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Single Clear Primary CTA Button */}
            <div className="pt-1 flex items-center gap-4">
              <Link to={activeBanner.ctaLink}>
                <Button
                  variant="primary"
                  size="md"
                  className="font-semibold shadow-xl bg-[#7B1E2B] hover:bg-[#621721] text-white min-h-[44px] px-6 sm:px-8 text-xs sm:text-sm"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  {activeBanner.ctaText}
                </Button>
              </Link>
            </div>

            {/* Slide Indicators */}
            {heroBanners.length > 1 && (
              <div className="flex items-center gap-1.5 pt-1">
                {heroBanners.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentSlide(idx)}
                    className={`h-1.5 rounded-full transition-all duration-300 min-h-[30px] flex items-center px-1 ${currentSlide === idx ? 'w-7 sm:w-8 bg-[#C6A15B]' : 'w-2 bg-white/50'
                      }`}
                    aria-label={`Go to slide ${idx + 1}`}
                  />
                ))}
              </div>
            )}

          </div>
        </div>

        {/* Scroll-Down Cue */}
        <div className="absolute bottom-4 right-24 hidden lg:flex items-center gap-1.5 text-[10px] text-white/80 uppercase tracking-widest pointer-events-none opacity-80">
          <span>Scroll to explore</span>
          <ChevronDown size={14} className="text-[#C6A15B] animate-bounce" />
        </div>
      </section>

      {/* ─── 2. SECTION 2: 5-COLUMN TRUST STRIP ─────────────────────────── */}
      <section className="sakshi-container mt-4 sm:mt-5 mb-2">
        <div className="bg-[#FFF9F3] rounded-xl border border-[#F4DCC8] shadow-[0_6px_20px_rgba(74,14,23,0.08)] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#F4DCC8]">
          <div className="flex items-center justify-center sm:justify-start gap-3 px-4 py-3">
            <Truck size={24} strokeWidth={1.5} className="text-[#6B1423] shrink-0" />
            <div className="leading-tight">
              <p className="font-serif text-[15px] font-semibold text-[#4A0E17]">Free Shipping</p>
              <p className="text-[11.5px] text-[#6B5A55]">On ₹{BUSINESS_CONFIG.policies.freeShippingThreshold}+</p>
            </div>
          </div>
          <div className="flex items-center justify-center sm:justify-start gap-3 px-4 py-3">
            <ShieldCheck size={24} strokeWidth={1.5} className="text-[#6B1423] shrink-0" />
            <div className="leading-tight">
              <p className="font-serif text-[15px] font-semibold text-[#4A0E17]">Secure Payments</p>
              <p className="text-[11.5px] text-[#6B5A55]">100% Safe</p>
            </div>
          </div>
          <div className="flex items-center justify-center sm:justify-start gap-3 px-4 py-3">
            <RotateCcw size={24} strokeWidth={1.5} className="text-[#6B1423] shrink-0" />
            <div className="leading-tight">
              <p className="font-serif text-[15px] font-semibold text-[#4A0E17]">Transit Protection</p>
              <p className="text-[11.5px] text-[#6B5A55]">48h damage claims</p>
            </div>
          </div>
          <div className="flex items-center justify-center sm:justify-start gap-3 px-4 py-3">
            <Sparkles size={24} strokeWidth={1.5} className="text-[#6B1423] shrink-0" />
            <div className="leading-tight">
              <p className="font-serif text-[15px] font-semibold text-[#4A0E17]">24/7 Support</p>
              <p className="text-[11.5px] text-[#6B5A55]">Always Here</p>
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 flex items-center justify-center sm:justify-start gap-3 px-4 py-3">
            <Heart size={24} strokeWidth={1.5} className="text-[#6B1423] shrink-0" />
            <div className="leading-tight">
              <p className="font-serif text-[15px] font-semibold text-[#4A0E17]">Special Offers</p>
              <p className="text-[11.5px] text-[#6B5A55]">Just for You</p>
            </div>
          </div>
        </div>
      </section>

      {/* Seasonal Festive Countdown Bar (rendered only if admin sets an active campaign endDate) */}
      <OfferCountdown offer={(homepageData as any)?.activeOffer || null} />

      {/* Transition: Self-drawing thin gold line */}
      <SectionTransition type="goldLine" />

      {/* ─── 3. SECTION 3 (ODD): CATEGORY TILES (CONTENT FROM LEFT, CARDS FROM RIGHT) */}
      <section className="py-14 sm:py-24 max-w-7xl mx-auto px-5 sm:px-8 overflow-x-clip">
        {/* Header from Left */}
        <Reveal variant="fromLeft">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between mb-8 sm:mb-12 gap-4">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7B1E2B] block mb-1.5">
                Curated Collections
              </span>
              <h2 className="sakshi-section-heading">
                <span className="sakshi-section-heading__line sakshi-section-heading__line--left" aria-hidden="true" />
                <span>Shop by Category</span>
                <span className="sakshi-section-heading__line sakshi-section-heading__line--right" aria-hidden="true" />
              </h2>
              <p className="text-xs sm:text-sm text-[#5C5855] mt-1 max-w-xl">
                From everyday sarees and office kurtis to celebration imitation jewellery suites.
              </p>
            </div>
            <Link to="/shop" className="text-xs font-bold text-[#7B1E2B] hover:underline flex items-center gap-1 shrink-0">
              <span>View All Categories</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </Reveal>

        {/* Responsive Category Cards Staggered from Right */}
        <StaggerGroup stagger={0.08} className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 overflow-x-auto sm:overflow-visible no-scrollbar pb-4 sm:pb-0 snap-x snap-mandatory touch-pan-x overscroll-x-contain touch-rail">
          {[
            {
              name: 'Women',
              desc: 'Sarees, Kurti Sets & Lehengas',
              image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80',
              link: '/shop?category=Women',
              tag: 'Best Sellers'
            },
            {
              name: 'Imitation Jewellery',
              desc: 'Necklaces, Earrings, Bangles & Sets',
              image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=600&q=80',
              link: '/shop?category=Jewellery',
              tag: 'Brass & Kundan'
            },
            {
              name: 'Men',
              desc: 'Kurtas, Nehru Jackets & Daily Sets',
              image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=600&q=80',
              link: '/shop?category=Men',
              tag: 'Ethnic Edit'
            },
            {
              name: 'Kids',
              desc: 'Festive Kurta Dhoti & Lehenga Sets',
              image: 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=600&q=80',
              link: '/shop?category=Kids',
              tag: 'Comfort First'
            }
          ].map((cat) => (
            <StaggerItem key={cat.name} variant="fromRight" className="w-[240px] sm:w-auto shrink-0 snap-start">
              <Link
                to={cat.link}
                className="group flex flex-col bg-white rounded-3xl border border-[#E8E5DF] overflow-hidden p-3.5 transition-all duration-300 hover:border-[#7B1E2B]/40 hover:shadow-lg"
              >
                {/* Arched Image Container */}
                <div className="relative aspect-[3/4] w-full rounded-t-[3.5rem] rounded-b-2xl overflow-hidden bg-[#FAF8F5] mb-3">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase text-[#7B1E2B] border border-[#E8E5DF] shadow-xs">
                    {cat.tag}
                  </div>
                </div>

                <div className="px-1 py-1">
                  <h3 className="font-serif text-base sm:text-lg font-semibold text-[#111111] group-hover:text-[#7B1E2B] transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-[#5C5855] line-clamp-1 mt-0.5">
                    {cat.desc}
                  </p>
                </div>
              </Link>
            </StaggerItem>
          ))}
        </StaggerGroup>
      </section>

      {/* Shop By Occasion Snap Carousel & Grid */}
      <ShopByOccasion />

      {/* Transition: Gentle curve */}
      <SectionTransition type="curve" fillFrom="#FAF8F5" fillTo="#FFFFFF" />

      {/* ─── 3.5 THREE PROMO BANNERS (50% OFF · NEW ARRIVALS · FESTIVE) ─── */}
      <section className="sakshi-container py-6 sm:py-8">
        <div className="flex lg:grid lg:grid-cols-3 gap-3 sm:gap-4 overflow-x-auto lg:overflow-visible snap-x snap-mandatory pb-2 lg:pb-0 scrollbar-hide">
          {/* Banner 1: Deep Maroon 50% OFF */}
          <Link
            to="/shop?sort=discount"
            className="snap-start shrink-0 w-[85vw] sm:w-[420px] lg:w-auto h-[135px] rounded-[10px] bg-gradient-to-r from-[#5E1B22] via-[#6B1423] to-[#4A0E17] text-[#FFF9F3] p-5 flex flex-col justify-center relative overflow-hidden shadow-[0_6px_20px_rgba(74,14,23,0.12)] hover:-translate-y-0.5 transition-transform"
          >
            <span className="font-serif text-[15px] text-[#F4DCC8]">Get Up to</span>
            <span className="font-serif text-[32px] font-semibold leading-none tracking-tight my-0.5">50% OFF</span>
            <span className="text-[12px] text-[#F4DCC8]/90 mb-2.5">On Your First Order</span>
            <span className="inline-flex items-center gap-1.5 w-fit px-3.5 py-1 rounded-full border border-[#FFF9F3]/70 text-[12px] font-medium text-[#FFF9F3]">
              Shop Now <ArrowRight size={12} />
            </span>
          </Link>

          {/* Banner 2: Cream-Peach New Arrivals */}
          <Link
            to="/shop?sort=newest"
            className="snap-start shrink-0 w-[85vw] sm:w-[420px] lg:w-auto h-[135px] rounded-[10px] bg-gradient-to-r from-[#F7E3D0] to-[#F1D3BC] text-[#4A0E17] p-5 flex flex-col justify-center items-center text-center relative overflow-hidden shadow-[0_6px_20px_rgba(74,14,23,0.08)] hover:-translate-y-0.5 transition-transform"
          >
            <span className="font-serif text-[26px] font-semibold leading-tight">New Arrivals</span>
            <span className="text-[12.5px] text-[#6B5A55] mb-3">Fresh Styles. New Vibes.</span>
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#E8BFA2] text-[#4A0E17] text-[12px] font-semibold">
              Explore Now <ArrowRight size={12} />
            </span>
          </Link>

          {/* Banner 3: Deep Maroon Festive Collection */}
          <Link
            to="/shop?category=festive"
            className="snap-start shrink-0 w-[85vw] sm:w-[420px] lg:w-auto h-[135px] rounded-[10px] bg-gradient-to-r from-[#5E1B22] to-[#4A0E17] text-[#FFF9F3] p-5 flex flex-col justify-center relative overflow-hidden shadow-[0_6px_20px_rgba(74,14,23,0.12)] hover:-translate-y-0.5 transition-transform"
          >
            <span className="font-serif text-[24px] font-semibold leading-tight">Festive Collection</span>
            <span className="text-[12.5px] text-[#F4DCC8]/90 mb-3">Celebrate in Style</span>
            <span className="inline-flex items-center gap-1.5 w-fit px-3.5 py-1 rounded-full border border-[#FFF9F3]/70 text-[12px] font-medium text-[#FFF9F3]">
              Shop the Festive Edit <ArrowRight size={12} />
            </span>
          </Link>
        </div>
      </section>

      {/* ─── 4. SECTION 4 (EVEN): OUR BEST SELLERS ──────────────────────── */}
      <section className="py-10 sm:py-16 bg-[#FCEFE4] overflow-x-clip">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">

          {/* Header from Right */}
          <Reveal variant="fromRight">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between mb-8 sm:mb-12 gap-4">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7B1E2B] block mb-1.5">
                  Popular in Surat
                </span>
                <h2 className="sakshi-section-heading !justify-start">
                  <span className="sakshi-section-heading__line sakshi-section-heading__line--left" aria-hidden="true" />
                  <span>Our Best Sellers</span>
                  <span className="sakshi-section-heading__line sakshi-section-heading__line--right" aria-hidden="true" />
                </h2>
                <p className="text-xs sm:text-sm text-[#5C5855] mt-1">
                  Frequently purchased daily wear clothing and artificial jewellery accents.
                </p>
              </div>

              {/* Filter Tabs & Scroll Controls */}
              <div className="flex items-center gap-3 self-start md:self-auto">
                <div className="flex items-center gap-1.5 p-1 bg-[#FAF8F5] rounded-full border border-[#E8E5DF]">
                  <button
                    onClick={() => setActiveTab('all')}
                    className={`px-4 py-2 min-h-[40px] text-xs font-semibold rounded-full transition-all ${activeTab === 'all'
                      ? 'bg-[#7B1E2B] text-white shadow-xs'
                      : 'text-[#5C5855] hover:text-[#111111]'
                      }`}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setActiveTab('clothing')}
                    className={`px-4 py-2 min-h-[40px] text-xs font-semibold rounded-full transition-all ${activeTab === 'clothing'
                      ? 'bg-[#7B1E2B] text-white shadow-xs'
                      : 'text-[#5C5855] hover:text-[#111111]'
                      }`}
                  >
                    Clothing
                  </button>
                  <button
                    onClick={() => setActiveTab('jewellery')}
                    className={`px-4 py-2 min-h-[40px] text-xs font-semibold rounded-full transition-all flex items-center gap-1 ${activeTab === 'jewellery'
                      ? 'bg-[#C6A15B] text-white shadow-xs'
                      : 'text-[#5C5855] hover:text-[#111111]'
                      }`}
                  >
                    <Sparkles size={12} />
                    <span>Imitation Jewellery</span>
                  </button>
                </div>

                {/* Arrow controls */}
                <div className="hidden sm:flex items-center gap-1">
                  <button
                    onClick={() => scrollTrending('left')}
                    className="w-9 h-9 rounded-full border border-[#E8E5DF] hover:bg-[#FAF8F5] flex items-center justify-center text-[#111111] transition-colors"
                    aria-label="Scroll left"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    onClick={() => scrollTrending('right')}
                    className="w-9 h-9 rounded-full border border-[#E8E5DF] hover:bg-[#FAF8F5] flex items-center justify-center text-[#111111] transition-colors"
                    aria-label="Scroll right"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Swipeable Product Rail: items staggered from Left */}
          {displayedProducts.length > 0 ? (
            <StaggerGroup stagger={0.06} className="w-full">
              <div
                ref={trendingRailRef}
                className="flex gap-4 sm:gap-6 overflow-x-auto no-scrollbar pb-4 snap-x snap-mandatory touch-pan-x overscroll-x-contain touch-rail w-full"
              >
                {displayedProducts.slice(0, 10).map((product, idx) => (
                  <StaggerItem
                    key={product.id || idx}
                    variant="fromLeft"
                    className="w-[220px] sm:w-[270px] shrink-0 snap-start"
                  >
                    <ProductCard product={product} />
                  </StaggerItem>
                ))}
              </div>
            </StaggerGroup>
          ) : (
            <div className="py-16 text-center bg-[#FAF8F5] rounded-3xl border border-[#E8E5DF] max-w-md mx-auto">
              <p className="text-xs text-[#5C5855] mb-4">No pieces found in this category.</p>
              <Link to="/shop">
                <Button variant="outline" size="sm">Browse Full Store</Button>
              </Link>
            </div>
          )}

          <Reveal variant="fromBottom" delay={0.15}>
            <div className="mt-8 text-center">
              <Link to="/shop">
                <Button
                  variant="secondary"
                  size="lg"
                  className="font-semibold text-xs uppercase tracking-wider min-h-[46px]"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Browse All {displayedProducts.length} Pieces
                </Button>
              </Link>
            </div>
          </Reveal>

        </div>
      </section>

      {/* Dynamic Colour Story Palette & Filtering */}
      <ColourStory products={products} />

      {/* Transition: Self-drawing thin gold line */}
      <SectionTransition type="goldLine" />

      {/* ─── 5. SECTION 5 (ODD): SHOP THE LOOK (CONTENT FROM LEFT, CANVAS FROM RIGHT) */}
      <section id="shop-the-look" className="py-14 sm:py-24 max-w-7xl mx-auto px-5 sm:px-8 overflow-x-clip">
        {/* Header from Left */}
        <Reveal variant="fromLeft">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C6A15B] block mb-1.5">
              Complete The Ensemble
            </span>
            <h2 className="font-serif text-2xl sm:text-4xl text-[#111111] font-medium leading-tight">
              Shop The Look
            </h2>
            <p className="text-xs sm:text-sm text-[#5C5855] mt-1.5 leading-relaxed">
              Pair Surat ethnic clothing with perfectly matched imitation jewellery accents. Tap the interactive pins to view pieces.
            </p>

            {/* Look Selector Tabs */}
            <div className="flex items-center justify-center gap-2 mt-6">
              {curatedLooks.map((look, idx) => (
                <button
                  key={look.title}
                  onClick={() => {
                    setSelectedLookIndex(idx);
                    setActiveHotspot(null);
                  }}
                  className={`px-4 py-2 rounded-full text-xs font-semibold transition-all min-h-[40px] ${selectedLookIndex === idx
                    ? 'bg-[#7B1E2B] text-white shadow-xs'
                    : 'bg-white text-[#5C5855] border border-[#E8E5DF] hover:text-[#111111]'
                    }`}
                >
                  Look {idx + 1}
                </button>
              ))}
            </div>
          </div>
        </Reveal>

        {/* Pinned Showcase Container */}
        <div className="bg-white rounded-3xl sm:rounded-[2.5rem] border border-[#E8E5DF] p-6 sm:p-12 shadow-sm">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">

            {/* Visual Canvas with Hotspots from Right */}
            <Reveal variant="maskReveal" className="lg:col-span-7 relative">
              <div className="relative aspect-[4/5] rounded-3xl overflow-hidden bg-[#FAF8F5] border border-[#E8E5DF] shadow-md">
                <img
                  src={currentLook.image}
                  alt={currentLook.title}
                  className="w-full h-full object-cover transition-all duration-700"
                />

                {/* Hotspot 1: Clothing Pin */}
                <div
                  style={{ top: currentLook.clothingHotspot.top, left: currentLook.clothingHotspot.left }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
                >
                  <button
                    onClick={() => setActiveHotspot(activeHotspot === 'clothing' ? null : 'clothing')}
                    className="relative group p-2 focus:outline-none"
                    aria-label="View Drape Details"
                  >
                    <span className="absolute inset-0 rounded-full bg-[#7B1E2B]/40 animate-ping" />
                    <span className="relative w-8 h-8 rounded-full bg-[#7B1E2B] text-white flex items-center justify-center font-bold text-xs shadow-lg border-2 border-white">
                      1
                    </span>
                  </button>
                </div>

                {/* Hotspot 2: Jewellery Pin */}
                <div
                  style={{ top: currentLook.jewelHotspot.top, left: currentLook.jewelHotspot.left }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
                >
                  <button
                    onClick={() => setActiveHotspot(activeHotspot === 'jewellery' ? null : 'jewellery')}
                    className="relative group p-2 focus:outline-none"
                    aria-label="View Jewellery Details"
                  >
                    <span className="absolute inset-0 rounded-full bg-[#C6A15B]/40 animate-ping" />
                    <span className="relative w-8 h-8 rounded-full bg-[#C6A15B] text-white flex items-center justify-center font-bold text-xs shadow-lg border-2 border-white">
                      2
                    </span>
                  </button>
                </div>
              </div>
            </Reveal>

            {/* Look Details & Paired Products from Left */}
            <Reveal variant="fromLeft" delay={0.1} className="lg:col-span-5 space-y-6">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#7B1E2B] bg-[#FDF4F5] px-3 py-1 rounded-full">
                  Curated Ensemble #{selectedLookIndex + 1}
                </span>
                <h3 className="font-serif text-2xl sm:text-3xl font-medium text-[#111111] mt-2">
                  {currentLook.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#5C5855] mt-1 leading-relaxed">
                  {currentLook.subtitle}
                </p>
              </div>

              {/* Item 1: Clothing Card */}
              {currentLook.drape && (
                <div className={`p-4 rounded-2xl border transition-all ${activeHotspot === 'clothing'
                  ? 'border-[#7B1E2B] bg-[#FDF4F5]/40 shadow-sm'
                  : 'border-[#E8E5DF] bg-[#FAF8F5]'
                  }`}>
                  <div className="flex items-center gap-3.5">
                    <div className="w-16 h-20 rounded-xl overflow-hidden bg-white shrink-0 border border-[#E8E5DF]">
                      <img
                        src={currentLook.drape.image}
                        alt={currentLook.drape.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-bold text-[#7B1E2B] uppercase tracking-wider block">
                        Step 1 · The Drape
                      </span>
                      <h4 className="font-serif text-xs sm:text-sm font-semibold text-[#111111] truncate mt-0.5">
                        {currentLook.drape.name}
                      </h4>
                      <p className="text-xs font-bold text-[#111111] mt-1">
                        ₹{currentLook.drape.price.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <Link to={`/product/${currentLook.drape.id}`}>
                      <Button variant="outline" size="sm" className="shrink-0 text-xs">
                        View
                      </Button>
                    </Link>
                  </div>
                </div>
              )}

              {/* Item 2: Jewellery Card */}
              {currentLook.jewel && (
                <div className={`p-4 rounded-2xl border transition-all ${activeHotspot === 'jewellery'
                  ? 'border-[#C6A15B] bg-[#F4EEDF]/30 shadow-sm'
                  : 'border-[#E8E5DF] bg-[#FAF8F5]'
                  }`}>
                  <div className="flex items-center gap-3.5">
                    <div className="w-16 h-20 rounded-xl overflow-hidden bg-white shrink-0 border border-[#E8E5DF]">
                      <img
                        src={currentLook.jewel.image}
                        alt={currentLook.jewel.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-bold text-[#C6A15B] uppercase tracking-wider block">
                        Step 2 · Imitation Accent
                      </span>
                      <h4 className="font-serif text-xs sm:text-sm font-semibold text-[#111111] truncate mt-0.5">
                        {currentLook.jewel.name}
                      </h4>
                      <p className="text-xs font-bold text-[#111111] mt-1">
                        ₹{currentLook.jewel.price.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <Link to={`/product/${currentLook.jewel.id}`}>
                      <Button variant="champagne" size="sm" className="shrink-0 text-xs text-white">
                        View
                      </Button>
                    </Link>
                  </div>
                </div>
              )}

              <div className="pt-2">
                <Link to="/shop">
                  <Button
                    variant="primary"
                    size="md"
                    fullWidth
                    className="font-semibold text-xs uppercase tracking-wider min-h-[46px]"
                    rightIcon={<ArrowRight size={14} />}
                  >
                    Explore More Coordinated Looks
                  </Button>
                </Link>
              </div>

            </Reveal>

          </div>
        </div>
      </section>

      {/* ─── 6. SECTION 6 (EVEN): JEWELLERY SPOTLIGHT (CURTAIN EFFECT OVER SECTION 5) */}
      <CurtainSection id="jewellery-spotlight">
        <section className="py-16 sm:py-28 bg-[#7B1E2B] text-white relative overflow-hidden">
          {/* Subtle Ambient Light */}
          <div className="absolute top-0 right-0 w-[450px] h-[450px] bg-[#C6A15B]/15 rounded-full blur-3xl pointer-events-none" />

          <div className="max-w-7xl mx-auto px-5 sm:px-8 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">

              {/* Copy & Assurance from Right */}
              <Reveal variant="fromRight" className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#C6A15B]/20 text-[#E0C78F] border border-[#C6A15B]/40 text-xs font-semibold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5 text-[#C6A15B]" />
                  <span>The Imitation Jewellery Collection</span>
                </div>

                <h2 className="font-serif text-3xl sm:text-5xl font-medium leading-tight text-white">
                  Regal Radiance, <br />
                  <span className="text-[#C6A15B] italic font-normal">Everyday Comfort.</span>
                </h2>

                <p className="text-[#E5E0D8] text-xs sm:text-sm md:text-base font-light leading-relaxed max-w-xl">
                  Elevate celebratory dressing with our lightweight artificial jewellery suites. Crafted using brass alloy bases, synthetic Kundan/glass stones, and durable micro-gold finishes that look resplendent without skin sensitivity.
                </p>

                {/* Honest Fact Boxes */}
                <div className="grid grid-cols-2 gap-3.5 pt-2">
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/10 backdrop-blur-xs">
                    <p className="text-xs font-bold text-[#C6A15B] uppercase tracking-wider">Brass Alloy Base</p>
                    <p className="text-[11px] text-white/70 mt-0.5">Comfortable weight & skin-friendly finish</p>
                  </div>
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/10 backdrop-blur-xs">
                    <p className="text-xs font-bold text-[#C6A15B] uppercase tracking-wider">Electroplated Polish</p>
                    <p className="text-[11px] text-white/70 mt-0.5">High-shine micro gold and antique plating</p>
                  </div>
                </div>

                <div className="pt-2">
                  <Link to="/shop?category=Jewellery">
                    <Button
                      variant="champagne"
                      size="lg"
                      className="font-semibold text-white shadow-lg bg-[#C6A15B] hover:bg-[#B38F48] min-h-[48px]"
                      rightIcon={<ArrowRight className="w-4 h-4" />}
                    >
                      Shop Imitation Jewellery
                    </Button>
                  </Link>
                </div>
              </Reveal>

              {/* Macro Showcase Frame with Real Product Data */}
              <Reveal variant="maskReveal" delay={0.1} className="lg:col-span-6">
                <div className="relative mx-auto max-w-md lg:max-w-none">
                  <div className="relative aspect-[4/5] rounded-t-[5rem] rounded-b-3xl overflow-hidden border-2 border-[#C6A15B]/40 shadow-2xl bg-[#621721]">
                    <img
                      src={jewelleryProducts[0]?.image || 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=80'}
                      alt={jewelleryProducts[0]?.name || 'Imitation Jewellery Macro Detail'}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />

                    {jewelleryProducts[0] && (
                      <Link
                        to={`/product/${jewelleryProducts[0].id}`}
                        className="absolute bottom-5 left-5 right-5 bg-black/65 backdrop-blur-md rounded-2xl p-4 border border-white/15 text-white flex items-center justify-between gap-3 hover:bg-black/80 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#C6A15B]">Featured Accent</p>
                          <p className="font-serif text-sm font-semibold truncate">{jewelleryProducts[0].name}</p>
                        </div>
                        <span className="text-xs font-bold text-white bg-[#C6A15B] px-3 py-1 rounded-full shrink-0">
                          ₹{Number(jewelleryProducts[0].price).toLocaleString('en-IN')}
                        </span>
                      </Link>
                    )}
                  </div>
                </div>
              </Reveal>

            </div>
          </div>
        </section>
      </CurtainSection>

      {/* Transition: Scalloped edge returning to Ivory */}
      <SectionTransition type="scallop" fillFrom="#7B1E2B" fillTo="#FAF8F5" />

      {/* ─── 7. SECTION 7 (ODD): BRAND STORY & SURAT TEXTILE HUB ───────── */}
      <section className="py-14 sm:py-24 max-w-7xl mx-auto px-5 sm:px-8 overflow-x-clip">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">

          {/* Visual Card from Left */}
          <Reveal variant="fromLeft" className="lg:col-span-6 relative">
            <div className="relative aspect-[4/5] rounded-3xl overflow-hidden bg-[#FAF8F5] border border-[#E8E5DF] shadow-md">
              <img
                src="https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=900&q=80"
                alt="Surat Textile Heritage"
                className="w-full h-full object-cover"
              />
              <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-semibold text-[#7B1E2B] border border-[#E8E5DF]">
                📍 Surat, Gujarat
              </div>
            </div>
          </Reveal>

          {/* Narrative & Stats from Right */}
          <Reveal variant="fromRight" delay={0.1} className="lg:col-span-6 space-y-6">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7B1E2B] block mb-1">
              The Surat Connection
            </span>
            <h2 className="font-serif text-2xl sm:text-4xl text-[#111111] font-medium leading-tight">
              Honest Everyday Fashion, Dispatched Directly from India’s Textile Hub.
            </h2>
            <p className="text-xs sm:text-sm text-[#5C5855] leading-relaxed">
              Surat is world-renowned for textile production, weaving, and rapid fashion iteration. At Sakshi Clothing, we curate everyday ethnic apparel and fashionable imitation jewellery directly from local manufacturing units. By packaging and dispatching from our Surat headquarters, we eliminate multi-tier distributor markups and deliver dependable quality straight to your door.
            </p>

            {/* Real Verifiable Numbers with Motion CountUp */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#E8E5DF]">
              <div>
                <AnimatedCounter value={19000} suffix="+" colorClass="text-[#7B1E2B]" />
                <p className="text-[11px] text-[#5C5855] font-medium mt-0.5">PIN Codes Served</p>
              </div>
              <div>
                <AnimatedCounter value={48} suffix="h" colorClass="text-[#7B1E2B]" />
                <p className="text-[11px] text-[#5C5855] font-medium mt-0.5">Damage Claim Window</p>
              </div>
              <div>
                <p className="font-serif text-2xl sm:text-3xl font-bold text-[#C6A15B]">18% GST</p>
                <p className="text-[11px] text-[#5C5855] font-medium mt-0.5">All-Inclusive Tax</p>
              </div>
              <div>
                <AnimatedCounter value={BUSINESS_CONFIG.policies.freeShippingThreshold} prefix="₹" colorClass="text-[#7B1E2B]" />
                <p className="text-[11px] text-[#5C5855] font-medium mt-0.5">Free Shipping Cap</p>
              </div>
            </div>
          </Reveal>

        </div>
      </section>

      {/* Transition: Animated Marquee Strip Divider */}
      <SectionTransition
        type="marqueeRibbon"
        marqueeText="SURAT WEAVING HERITAGE · ART SILK & COTTON KURTIS · IMITATION JEWELLERY"
      />

      {/* ─── 8. SECTION 8 (EVEN): REVIEWS MARQUEE ───────────────────────── */}
      {reviews.length > 0 && (
        <section className="py-14 sm:py-24 bg-white border-b border-[#E8E5DF] overflow-x-clip">
          <Reveal variant="fromRight">
            <div className="max-w-7xl mx-auto px-5 sm:px-8 mb-8 text-center">
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#C6A15B] block mb-1">
                Patron Reflections
              </span>
              <h2 className="font-serif text-2xl sm:text-4xl text-[#111111] font-medium">
                Loved Across India
              </h2>
            </div>
          </Reveal>

          {/* Testimonial rail from Left */}
          <Reveal variant="fromLeft" delay={0.1}>
            <div className="flex gap-4 sm:gap-6 overflow-x-auto no-scrollbar pb-4 px-5 sm:px-8 snap-x snap-mandatory touch-pan-x overscroll-x-contain touch-rail">
              {reviews.map((r: any, idx: number) => (
                <div
                  key={r._id || idx}
                  className="w-[280px] sm:w-[350px] shrink-0 snap-start bg-[#FAF8F5] rounded-3xl p-6 border border-[#E8E5DF] flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-1 text-[#C6A15B]">
                      {Array.from({ length: r.rating || 5 }).map((_, i) => (
                        <Star key={i} size={14} fill="currentColor" />
                      ))}
                    </div>
                    <p className="text-xs sm:text-sm text-[#5C5855] italic leading-relaxed">
                      "{r.comment}"
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E8E5DF]/60">
                    <p className="font-semibold text-xs text-[#111111]">{r.customer?.fullName || 'Verified Customer'}</p>
                    <p className="text-[10px] text-[#5C5855]">Verified Purchase</p>
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </section>
      )}

      {/* Rewards Progress Ring Teaser */}
      <RewardsTeaser />

      {/* Transition: Diagonal SVG divider */}
      <SectionTransition type="diagonal" fillFrom="#FFFFFF" fillTo="#FAF8F5" />

      {/* ─── 9. SECTION 9 (ODD): LOOKBOOK / EDITORIAL BENTO GRID ────────── */}
      <section className="py-14 sm:py-24 max-w-7xl mx-auto px-5 sm:px-8 overflow-x-clip">
        {/* Header from Left */}
        <Reveal variant="fromLeft">
          <div className="text-center max-w-xl mx-auto mb-10 sm:mb-14">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7B1E2B] block mb-1.5">
              Visual Diary
            </span>
            <h2 className="font-serif text-2xl sm:text-4xl text-[#111111] font-medium leading-tight">
              The Sakshi Lookbook
            </h2>
            <p className="text-xs sm:text-sm text-[#5C5855] mt-1.5">
              Real styling inspirations from daily office elegance to family celebratory functions.
            </p>
          </div>
        </Reveal>

        {/* Asymmetric Bento Grid Staggered with scaleIn */}
        <StaggerGroup stagger={0.08} className="grid grid-cols-2 md:grid-cols-4 grid-flow-dense gap-3 sm:gap-5 lg:gap-6 auto-rows-[165px] min-[375px]:auto-rows-[195px] sm:auto-rows-[240px] lg:auto-rows-[280px]">

          <StaggerItem variant="scaleIn" className="col-span-2 row-span-2 relative rounded-3xl overflow-hidden group border border-[#E8E5DF] bg-[#FAF8F5]">
            <img
              src="https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1000&q=80"
              alt="Saree styling"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-6 flex flex-col justify-end text-white">
              <span className="text-xs uppercase font-bold text-[#C6A15B]">Ethnic Wear</span>
              <p className="font-serif text-lg font-semibold">Festive Art Silk Drapes</p>
            </div>
          </StaggerItem>

          <StaggerItem variant="scaleIn" className="col-span-1 row-span-1 relative rounded-3xl overflow-hidden group border border-[#E8E5DF] bg-[#FAF8F5]">
            <img
              src="https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=600&q=80"
              alt="Kundan necklace"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-4 flex flex-col justify-end text-white">
              <p className="font-serif text-xs font-semibold">Choker Suites</p>
            </div>
          </StaggerItem>

          <StaggerItem variant="scaleIn" className="col-span-1 row-span-2 relative rounded-3xl overflow-hidden group border border-[#E8E5DF] bg-[#FAF8F5]">
            <img
              src="https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=600&q=80"
              alt="Cotton kurti"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-4 flex flex-col justify-end text-white">
              <span className="text-[10px] uppercase font-bold text-[#C6A15B]">Daily Comfort</span>
              <p className="font-serif text-sm font-semibold">Straight Cotton Sets</p>
            </div>
          </StaggerItem>

          <StaggerItem variant="scaleIn" className="col-span-1 row-span-1 relative rounded-3xl overflow-hidden group border border-[#E8E5DF] bg-[#FAF8F5]">
            <img
              src="https://images.unsplash.com/photo-1630019852942-f89202989a59?auto=format&fit=crop&w=600&q=80"
              alt="Chandbali earrings"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-4 flex flex-col justify-end text-white">
              <p className="font-serif text-xs font-semibold">Floral Chandbalis</p>
            </div>
          </StaggerItem>

        </StaggerGroup>
      </section>

      {/* Recently Viewed Items (LocalStorage Stored) */}
      <RecentlyViewedRail />

      {/* Transition: Self-drawing thin gold line */}
      <SectionTransition type="goldLine" />

      {/* ─── 10. SECTION 10 (EVEN): SURAT ASSURANCE BADGES (FROM RIGHT) ──── */}
      <Reveal variant="fromRight" className="max-w-7xl mx-auto px-5 sm:px-8 py-6 overflow-x-clip">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6 rounded-3xl bg-white border border-[#E8E5DF] shadow-xs text-center">
          <div className="flex flex-col items-center gap-1.5 p-2">
            <Truck size={22} className="text-[#7B1E2B]" />
            <p className="font-semibold text-xs text-[#111111]">Pan-India Delivery</p>
            <p className="text-[11px] text-[#5C5855]">Free above ₹{BUSINESS_CONFIG.policies.freeShippingThreshold}</p>
          </div>
          <div className="flex flex-col items-center gap-1.5 p-2">
            <ShieldCheck size={22} className="text-[#C6A15B]" />
            <p className="font-semibold text-xs text-[#111111]">Instant UPI</p>
            <p className="text-[11px] text-[#5C5855]">Fast & secure checkout</p>
          </div>
          <div className="flex flex-col items-center gap-1.5 p-2">
            <RotateCcw size={22} className="text-[#7B1E2B]" />
            <p className="font-semibold text-xs text-[#111111]">48h Transit Guarantee</p>
            <p className="text-[11px] text-[#5C5855]">Prompt defect replacement</p>
          </div>
          <div className="flex flex-col items-center gap-1.5 p-2">
            <ShieldCheck size={22} className="text-[#C6A15B]" />
            <p className="font-semibold text-xs text-[#111111]">18% GST Inclusive</p>
            <p className="text-[11px] text-[#5C5855]">Direct factory pricing</p>
          </div>
        </div>
      </Reveal>

      {/* ─── 11. SECTION 11 (ODD): NEWSLETTER CALLOUT (HEADER LEFT, FORM RIGHT) */}
      <section className="py-14 sm:py-20 bg-[#FAF8F5] border-t border-[#E8E5DF] overflow-x-clip">
        <div className="max-w-2xl mx-auto px-5 sm:px-8 text-center space-y-4">
          <Reveal variant="fromLeft">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7B1E2B] block">
              Direct from Surat
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#111111] mt-1">
              Stay in Touch with Festive Launches
            </h2>
            <p className="text-xs sm:text-sm text-[#5C5855] mt-1">
              Receive early previews of new fabric arrivals and imitation jewellery sets. No spam, ever.
            </p>
          </Reveal>

          <Reveal variant="fromRight" delay={0.1}>
            <form onSubmit={handleNewsletterSubmit} className="pt-2 flex flex-col sm:flex-row gap-2.5 max-w-md mx-auto">
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                className="flex-1 px-4 py-3 bg-white border border-[#E8E5DF] rounded-full text-xs text-[#111111] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#7B1E2B] transition-colors"
                required
              />
              <Button
                type="submit"
                variant="primary"
                size="md"
                className="rounded-full text-xs font-bold uppercase tracking-wider min-h-[44px]"
              >
                Subscribe
              </Button>
            </form>
          </Reveal>
        </div>
      </section>

    </div>
  );
};

export default Home;
