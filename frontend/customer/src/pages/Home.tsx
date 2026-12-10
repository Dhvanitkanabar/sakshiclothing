import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ArrowLeft, Shirt } from 'lucide-react';
import { Product } from '../types';
import ProductCard from '../components/ProductCard';
import TrustStrip from '../components/TrustStrip';
import SectionTitle from '../components/SectionTitle';
import { ProductGridSkeleton } from '../components/Skeletons';
import { fetchHomepageData, fetchProducts, getCachedProducts, HomepageData } from '../lib/api';
import SEOHead from '../components/SEOHead';
import ShopByOccasion from '../components/home/ShopByOccasion';
import ColourStory from '../components/home/ColourStory';
import RecentlyViewedRail from '../components/home/RecentlyViewedRail';
import RewardsTeaser from '../components/home/RewardsTeaser';
import OfferCountdown from '../components/home/OfferCountdown';

const WOMEN_CATEGORIES = [
  { name: 'Kurtis & Suits', slug: 'kurtis-suits' },
  { name: 'Dresses', slug: 'dresses' },
  { name: 'Lehengas', slug: 'lehengas' },
  { name: 'Sarees', slug: 'sarees' },
  { name: 'Co-ord Sets', slug: 'co-ord-sets' },
  { name: 'Ethnic Sets', slug: 'ethnic-sets' },
  { name: 'Western Wear', slug: 'western-wear' },
];

const MEN_CATEGORIES = [
  { name: 'Kurtas', slug: 'kurtas' },
  { name: 'Sherwanis', slug: 'sherwanis' },
  { name: 'Shirts', slug: 'shirts' },
  { name: 'T-Shirts', slug: 't-shirts' },
  { name: 'Ethnic Wear', slug: 'ethnic-wear' },
];

export const Home: React.FC = () => {
  const location = useLocation();
  const isMen = location.pathname === '/men';

  useEffect(() => {
    try {
      localStorage.setItem('sakshi_gender_pref', isMen ? 'men' : 'women');
    } catch { /* ignore */ }
  }, [isMen]);

  const [products, setProducts] = useState<Product[]>(getCachedProducts);
  const [homepageData, setHomepageData] = useState<HomepageData | null>(null);
  const [loading, setLoading] = useState(products.length === 0);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isSlidePaused, setIsSlidePaused] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const [hp, prods] = await Promise.all([
          fetchHomepageData().catch(() => null),
          fetchProducts({ limit: 12 }).catch(() => []),
        ]);
        if (!mounted) return;
        if (hp) setHomepageData(hp);
        if (Array.isArray(prods) && prods.length > 0) {
          setProducts(prods);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const defaultSlides = [
    {
      id: 0,
      eyebrow: 'Elegance in Every Thread',
      titleLine1: 'SAKSHI',
      titleLine2: 'CLOTHING',
      subtitle: 'Timeless Fashion. Your Style.',
      ctaText: 'Explore Collection',
      ctaLink: '/shop',
      image: '/images/auth/signin-hero-1200.webp',
    },
    {
      id: 1,
      eyebrow: 'Elegance in Every Thread',
      titleLine1: 'FESTIVE',
      titleLine2: 'EDIT',
      subtitle: 'Handcrafted Ethnic Elegance.',
      ctaText: 'Explore Collection',
      ctaLink: '/shop?category=festive',
      image: '/images/home/hero-festive.jpg',
    },
    {
      id: 2,
      eyebrow: 'Elegance in Every Thread',
      titleLine1: 'NEW',
      titleLine2: 'ARRIVALS',
      subtitle: 'Fresh Styles. New Vibes.',
      ctaText: 'Explore Collection',
      ctaLink: '/shop?sort=newest',
      image: '/images/auth/signup-hero-1200.webp',
    },
    {
      id: 3,
      eyebrow: 'Elegance in Every Thread',
      titleLine1: 'JEWELLERY',
      titleLine2: 'ACCENTS',
      subtitle: 'Complete Your Festive Look.',
      ctaText: 'Explore Collection',
      ctaLink: '/shop?category=jewellery',
      image: '/images/home/hero-jewellery.jpg',
    },
  ];

  const apiSlides =
    homepageData?.heroBanners && homepageData.heroBanners.length > 0
      ? homepageData.heroBanners.slice(0, 4).map((b: any, i: number) => ({
          id: b._id || i,
          eyebrow: 'Elegance in Every Thread',
          titleLine1: 'SAKSHI',
          titleLine2: 'CLOTHING',
          subtitle: b.subtitle || 'Timeless Fashion. Your Style.',
          ctaText: b.buttonText || 'Explore Collection',
          ctaLink: b.linkUrl || '/shop',
          image: b.image?.url || defaultSlides[i % defaultSlides.length].image,
        }))
      : [];

  const slides =
    apiSlides.length >= 4
      ? apiSlides
      : [...apiSlides, ...defaultSlides.slice(apiSlides.length)];

  useEffect(() => {
    if (slides.length <= 1 || isSlidePaused) return;
    const t = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => clearInterval(t);
  }, [slides.length, isSlidePaused]);

  const activeSlide = slides[currentSlide] || slides[0];
  const categories = isMen ? MEN_CATEGORIES : WOMEN_CATEGORIES;
  const filteredByGender = products.filter((p) => {
    const cat = (p.category || '').toLowerCase();
    const isMenProduct =
      (p as any).gender === 'Men' ||
      cat.includes('kurta') && !cat.includes('kurti') ||
      cat.includes('sherwani') ||
      cat.includes('shirt') ||
      cat.includes('men');
    return isMen ? isMenProduct : !isMenProduct;
  });
  const bestSellers = filteredByGender.slice(0, 6);

  return (
    <div className="min-h-[100dvh] bg-[#FFF8F3] text-[#3A1D1D]">
      <SEOHead
        title="Sakshi Clothing — Timeless Indian Elegance"
        description="Shop curated Indian ethnic wear, kurtis, sarees, lehengas, and imitation jewellery from Sakshi Clothing."
      />

      {/* ─── 1. HERO SLIDER (full-bleed banner with left cream fade) ────── */}
      <section
        id="hero-banner"
        onMouseEnter={() => setIsSlidePaused(true)}
        onMouseLeave={() => setIsSlidePaused(false)}
        className="relative w-full min-h-[330px] sm:min-h-[375px] lg:h-[375px] bg-[#FCEFE5] overflow-hidden border-b border-[#EBD9CC] pb-10 sm:pb-12"
      >
        {/* Full-bleed Hero Background Image */}
        {activeSlide.image && (
          <img
            src={activeSlide.image}
            alt={`${activeSlide.titleLine1} ${activeSlide.titleLine2}`}
            className="hidden sm:block absolute inset-0 w-full h-full object-cover object-[70%_20%]"
            loading="eager"
          />
        )}
        {/* Soft Left-to-Right Cream Fade for Text Legibility */}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#FCEFE5] via-[#FCEFE5]/85 to-transparent pointer-events-none"
          aria-hidden="true"
        />

        <div className="sakshi-container h-full relative flex flex-col lg:flex-row items-center justify-between py-8 lg:py-0">
          {/* Left Text Block */}
          <div className="w-full lg:w-[54%] flex flex-col items-center text-center z-10 py-2 lg:py-6">
            <div className="flex items-center gap-3 text-[#6E1C2A] mb-1.5">
              <span className="w-8 sm:w-12 h-[1px] bg-[#B98A52]" />
              <span className="font-serif text-[15px] sm:text-[19px] tracking-wide">
                {activeSlide.eyebrow}
              </span>
              <span className="w-8 sm:w-12 h-[1px] bg-[#B98A52]" />
            </div>

            <h1 className="font-serif text-[46px] sm:text-[68px] lg:text-[82px] leading-[0.94] uppercase text-[#6E1C2A] font-normal tracking-tight">
              <span className="block">{activeSlide.titleLine1}</span>
              <span className="block">{activeSlide.titleLine2}</span>
            </h1>

            <p className="font-serif text-[17px] sm:text-[22px] text-[#6E1C2A] mt-2 mb-4">
              {activeSlide.subtitle}
            </p>

            <Link
              to={activeSlide.ctaLink}
              className="inline-flex items-center gap-2 h-10 px-6 rounded-full bg-[#6E1C2A] hover:bg-[#8A2535] text-[#FFF8F3] font-serif text-[15px] transition-colors shadow-[0_6px_20px_rgba(94,24,36,0.18)]"
            >
              <span>{activeSlide.ctaText}</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          {/* Right Script Tagline */}
          <div className="hidden lg:flex w-[46%] h-full items-start justify-end relative pointer-events-none select-none">
            <div className="mt-10 mr-4 -rotate-6 text-right">
              <span className="font-script text-[44px] leading-[1.05] text-[#4F1420] block">
                Tradition
              </span>
              <span className="font-script text-[44px] leading-[1.05] text-[#4F1420] block">
                Meets Trend
              </span>
            </div>
          </div>

          {/* Bottom-left: ← 1/4 → */}
          <div className="hidden sm:flex items-center gap-2.5 absolute left-6 bottom-5 z-10 text-[#6E1C2A] text-[12px] font-medium">
            <button
              type="button"
              onClick={() => setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length)}
              className="w-7 h-7 rounded-full bg-[#FFF8F3] border border-[#EBD9CC] flex items-center justify-center hover:bg-[#FCEFE5]"
              aria-label="Previous slide"
            >
              <ArrowLeft size={13} />
            </button>
            <span>
              {currentSlide + 1}/{slides.length}
            </span>
            <button
              type="button"
              onClick={() => setCurrentSlide((prev) => (prev + 1) % slides.length)}
              className="w-7 h-7 rounded-full bg-[#FFF8F3] border border-[#EBD9CC] flex items-center justify-center hover:bg-[#FCEFE5]"
              aria-label="Next slide"
            >
              <ArrowRight size={13} />
            </button>
          </div>

          {/* Bottom-right: 4 Dots */}
          <div className="flex items-center gap-2 sm:absolute sm:right-6 sm:bottom-6 mt-4 sm:mt-0 z-10">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setCurrentSlide(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`w-2.5 h-2.5 rounded-full border border-[#6E1C2A] transition-colors ${idx === currentSlide ? 'bg-[#6E1C2A]' : 'bg-transparent'
                  }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ─── 2. TRUST STRIP (5-col floating white card) ─────────────────── */}
      <TrustStrip />

      {/* ─── 3. SHOP BY CATEGORY ────────────────────────────────────────── */}
      <section className="sakshi-container py-4 sm:py-6">
        <SectionTitle title="Shop by Category" />

        <div className="sakshi-rail lg:grid lg:grid-cols-8 gap-4 sm:gap-6 items-start justify-items-center pb-2">
          {categories.map((cat, idx) => {
            const matchedProduct = products.find((p) =>
              (p.category || '').toLowerCase().includes(cat.name.split(' ')[0].toLowerCase())
            );
            const fallbackPool = [
              '/images/home/cat-kurti.jpg',
              '/images/auth/signup-hero-700.webp',
              '/images/home/cat-lehenga.jpg',
              '/images/home/hero-festive.jpg',
              '/images/auth/signin-hero-700.webp',
              '/images/home/hero-jewellery.jpg',
              '/images/home/cat-kurti.jpg',
            ];
            const catImg =
              matchedProduct?.images?.[0] ||
              fallbackPool[idx % fallbackPool.length];
            return (
              <Link
                key={cat.slug}
                to={`/shop?category=${cat.slug}`}
                className="snap-start shrink-0 flex flex-col items-center gap-2.5 group w-[96px] lg:w-auto"
              >
                <div className="w-[88px] h-[88px] lg:w-[120px] lg:h-[120px] rounded-full bg-[#F4DCCB] border border-white shadow-[0_6px_20px_rgba(94,24,36,0.08)] overflow-hidden flex items-center justify-center group-hover:scale-105 group-hover:ring-2 group-hover:ring-[#B98A52] transition-all">
                  <img
                    src={catImg}
                    alt={cat.name}
                    className="w-full h-full object-cover object-top"
                    loading="lazy"
                  />
                </div>
                <span className="font-serif text-[14px] lg:text-[15px] text-[#3A1D1D] text-center leading-tight">
                  {cat.name}
                </span>
              </Link>
            );
          })}

          {/* "More →" Peach Circle */}
          <Link
            to="/shop"
            className="snap-start shrink-0 flex flex-col items-center gap-2.5 group w-[96px] lg:w-auto"
          >
            <div className="w-[88px] h-[88px] lg:w-[120px] lg:h-[120px] rounded-full bg-[#F4DCCB] border border-[#EBD9CC] shadow-[0_6px_20px_rgba(94,24,36,0.08)] flex flex-col items-center justify-center gap-1 text-[#6E1C2A] group-hover:scale-105 transition-transform">
              <Shirt size={24} strokeWidth={1.5} />
              <span className="font-serif text-[13px] font-medium">More →</span>
            </div>
          </Link>
        </div>
      </section>

      {/* ─── 4. THREE PROMO BANNERS ─────────────────────────────────────── */}
      <section className="sakshi-container py-6 sm:py-8">
        <div className="sakshi-rail lg:grid lg:grid-cols-3 gap-3 sm:gap-4 pb-2">
          {/* Banner 1: Deep Maroon 50% OFF (Admin-editable via promoBanners[0]) */}
          <Link
            to={(homepageData as any)?.promoBanners?.[0]?.linkUrl || '/shop?sort=discount'}
            className="snap-start shrink-0 w-[84vw] sm:w-[400px] lg:w-auto h-[134px] rounded-[8px] bg-gradient-to-r from-[#4F1420] via-[#5E1824] to-[#6E1C2A] text-[#FFF8F3] p-5 flex flex-col justify-center relative overflow-hidden shadow-[0_6px_24px_rgba(94,24,36,0.08)] hover:-translate-y-0.5 transition-transform"
          >
            <img
              src={(homepageData as any)?.promoBanners?.[0]?.image?.url || '/images/auth/signin-hero-700.webp'}
              alt={(homepageData as any)?.promoBanners?.[0]?.title || '50% Off First Order'}
              className="absolute right-0 top-0 h-full w-1/2 object-cover object-top opacity-75 pointer-events-none"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#4F1420] via-[#5E1824]/90 to-transparent pointer-events-none" />
            <div className="relative z-10 flex flex-col justify-center">
              <span className="font-serif text-[14px] text-[#F4DCCB]">Get Up to</span>
              <span className="font-serif text-[32px] leading-none my-0.5">
                {(homepageData as any)?.promoBanners?.[0]?.title || '50% OFF'}
              </span>
              <span className="text-[12px] text-[#F4DCCB]/90 mb-2.5">
                {(homepageData as any)?.promoBanners?.[0]?.subtitle || 'On Your First Order'}
              </span>
              <span className="inline-flex items-center gap-1.5 w-fit px-3.5 py-1 rounded-full border border-[#FFF8F3]/75 text-[12px]">
                {(homepageData as any)?.promoBanners?.[0]?.buttonText || 'Shop Now'} <ArrowRight size={12} />
              </span>
            </div>
          </Link>

          {/* Banner 2: Cream-Peach New Arrivals (Admin-editable via promoBanners[1]) */}
          <Link
            to={(homepageData as any)?.promoBanners?.[1]?.linkUrl || '/shop?sort=newest'}
            className="snap-start shrink-0 w-[84vw] sm:w-[400px] lg:w-auto h-[134px] rounded-[8px] bg-gradient-to-r from-[#FCEFE5] to-[#F4DCCB] text-[#3A1D1D] p-5 flex flex-col justify-center items-end text-right relative overflow-hidden shadow-[0_6px_24px_rgba(94,24,36,0.08)] hover:-translate-y-0.5 transition-transform"
          >
            <img
              src={(homepageData as any)?.promoBanners?.[1]?.image?.url || '/images/auth/signup-hero-700.webp'}
              alt={(homepageData as any)?.promoBanners?.[1]?.title || 'New Arrivals'}
              className="absolute left-0 top-0 h-full w-1/2 object-cover object-top pointer-events-none"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-l from-[#F4DCCB] via-[#FCEFE5]/85 to-transparent pointer-events-none" />
            <div className="relative z-10 flex flex-col items-center text-center">
              <span className="font-serif text-[26px] text-[#6E1C2A] leading-tight">
                {(homepageData as any)?.promoBanners?.[1]?.title || 'New Arrivals'}
              </span>
              <span className="text-[12px] text-[#6F5650] mb-3">
                {(homepageData as any)?.promoBanners?.[1]?.subtitle || 'Fresh Styles. New Vibes.'}
              </span>
              <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-[#D9B98A]/60 text-[#4F1420] text-[12px] font-medium">
                {(homepageData as any)?.promoBanners?.[1]?.buttonText || 'Explore Now'} <ArrowRight size={12} />
              </span>
            </div>
          </Link>

          {/* Banner 3: Deep Maroon Festive Collection (Admin-editable via promoBanners[2]) */}
          <Link
            to={(homepageData as any)?.promoBanners?.[2]?.linkUrl || '/shop?category=festive'}
            className="snap-start shrink-0 w-[84vw] sm:w-[400px] lg:w-auto h-[134px] rounded-[8px] bg-gradient-to-r from-[#5E1824] to-[#4F1420] text-[#FFF8F3] p-5 flex flex-col justify-center relative overflow-hidden shadow-[0_6px_24px_rgba(94,24,36,0.08)] hover:-translate-y-0.5 transition-transform"
          >
            <img
              src={(homepageData as any)?.promoBanners?.[2]?.image?.url || '/images/auth/signin-hero-700.webp'}
              alt={(homepageData as any)?.promoBanners?.[2]?.title || 'Festive Collection'}
              className="absolute right-0 top-0 h-full w-1/2 object-cover object-center opacity-70 pointer-events-none"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#5E1824] via-[#5E1824]/90 to-transparent pointer-events-none" />
            <div className="relative z-10 flex flex-col justify-center">
              <span className="font-serif text-[24px] leading-tight">
                {(homepageData as any)?.promoBanners?.[2]?.title || 'Festive Collection'}
              </span>
              <span className="text-[12px] text-[#F4DCCB]/90 mb-3">
                {(homepageData as any)?.promoBanners?.[2]?.subtitle || 'Celebrate in Style'}
              </span>
              <span className="inline-flex items-center gap-1.5 w-fit px-3.5 py-1 rounded-full border border-[#FFF8F3]/75 text-[12px]">
                {(homepageData as any)?.promoBanners?.[2]?.buttonText || 'Shop the Festive Edit'} <ArrowRight size={12} />
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* ─── 5. OUR BEST SELLERS ────────────────────────────────────────── */}
      <section className="sakshi-container py-6 sm:py-10 pb-16">
        <SectionTitle title="Our Best Sellers" viewAllTo="/shop" viewAllLabel="View All" />

        {loading ? (
          <ProductGridSkeleton count={6} />
        ) : bestSellers.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#EBD9CC] p-10 text-center">
            <p className="font-serif text-[20px] text-[#3A1D1D] mb-2">Loading fresh styles…</p>
            <p className="text-[14px] text-[#6F5650] mb-4">
              Explore our full collection in the shop.
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 h-10 px-6 rounded-full bg-[#6E1C2A] text-[#FFF8F3] text-[14px] font-medium"
            >
              Explore Shop <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* ─── 6. SURAT ATELIER EDITORIAL LOOKBOOK SECTION ───────────────── */}
      <section className="sakshi-container py-10 sm:py-14">
        <SectionTitle title="The Surat Atelier" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-[#FCEFE5] rounded-2xl border border-[#EBD9CC] p-6 sm:p-10 shadow-[0_6px_24px_rgba(94,24,36,0.08)]">
          <div className="lg:col-span-5 aspect-[4/3] rounded-xl overflow-hidden bg-[#F4DCCB]">
            <img
              src="/images/home/hero-festive.jpg"
              alt="Sakshi Clothing Surat Atelier"
              className="w-full h-full object-cover object-top"
              loading="lazy"
            />
          </div>
          <div className="lg:col-span-7 space-y-4 text-center lg:text-left">
            <span className="text-[11px] uppercase tracking-[0.22em] text-[#B98A52] font-semibold block">
              Handcrafted in Surat
            </span>
            <h3 className="font-serif text-[28px] sm:text-[36px] text-[#4F1420] leading-tight">
              Timeless Drapes, Everyday Grace.
            </h3>
            <p className="text-[14px] sm:text-[15px] text-[#6F5650] max-w-xl mx-auto lg:mx-0">
              Every silhouette is curated directly from our Surat textile studio—pairing breathable fabrics, intricate zari accents, and effortless comfort for festive celebrations and daily wear.
            </p>
            <div className="pt-2">
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 h-11 px-7 rounded-full bg-[#6E1C2A] hover:bg-[#8A2535] text-[#FFF8F3] font-serif text-[15px] transition-colors"
              >
                <span>Explore the Atelier</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ─── 7. RESTORED HOMEPAGE SECTIONS (RESTYLED IN DESIGN LANGUAGE) ─── */}
      <OfferCountdown offer={(homepageData as any)?.activeOffer || null} />
      <ShopByOccasion />
      <ColourStory products={products} />
      <RecentlyViewedRail />
      <RewardsTeaser />
    </div>
  );
};

export default Home;
