import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import SectionTitle from '../components/SectionTitle';
import ProductCard from '../components/ProductCard';
import { ProductGridSkeleton } from '../components/Skeletons';
import SEOHead from '../components/SEOHead';
import { fetchProducts, getCachedProducts } from '../lib/api';
import { Product } from '../types';

const COLLECTIONS = [
  {
    slug: 'festive-edit',
    title: 'Festive Edit',
    subtitle: 'Handcrafted silk drapes & embroidered ensembles',
    image: '/images/home/hero-festive.jpg',
    keywords: ['festive', 'banarasi', 'silk', 'anarkali', 'kurta'],
  },
  {
    slug: 'wedding-season',
    title: 'Wedding Season',
    subtitle: 'Bridal lehengas, zari sarees & statement sets',
    image: '/images/home/cat-lehenga.jpg',
    keywords: ['bridal', 'lehenga', 'wedding', 'sharara', 'sherwani'],
  },
  {
    slug: 'daily-wear',
    title: 'Daily Wear',
    subtitle: 'Breathable cotton kurtis & effortless silhouettes',
    image: '/images/home/cat-kurti.jpg',
    keywords: ['daily', 'cotton', 'casual', 'rayon', 'kurti'],
  },
  {
    slug: 'co-ord-sets',
    title: 'Co-ord Sets',
    subtitle: 'Modern matched sets tailored in Surat',
    image: '/images/auth/signup-hero-700.webp',
    keywords: ['co-ord', 'coord', 'palazzo', 'set'],
  },
  {
    slug: 'imitation-jewellery',
    title: 'Imitation Jewellery',
    subtitle: 'Kundan, polki & antique gold-finish accents',
    image: '/images/home/hero-jewellery.jpg',
    keywords: ['jewellery', 'kundan', 'jhumka', 'polki', 'bangle', 'ring', 'mala'],
  },
  {
    slug: 'signature-maroon',
    title: 'Signature Maroon',
    subtitle: 'Timeless deep-maroon heritage classics',
    image: '/images/auth/signin-hero-700.webp',
    keywords: ['maroon', 'wine', 'crimson', 'velvet'],
  },
];

export const Collections: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const activeCollection = slug ? COLLECTIONS.find((c) => c.slug === slug) : undefined;

  const [products, setProducts] = useState<Product[]>(getCachedProducts);
  const [loading, setLoading] = useState(Boolean(slug) && products.length === 0);

  useEffect(() => {
    if (!slug) return;
    let mounted = true;
    setLoading(products.length === 0);
    fetchProducts({ limit: 60 })
      .then((res) => {
        if (mounted && Array.isArray(res)) setProducts(res);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [slug]);

  if (activeCollection) {
    const matched = products.filter((p) => {
      const hay = `${p.name} ${p.category} ${p.subCategory || ''} ${p.description || ''}`.toLowerCase();
      return activeCollection.keywords.some((kw) => hay.includes(kw));
    });

    return (
      <div className="min-h-[100dvh] bg-[#FFF8F3] text-[#3A1D1D] py-8 sm:py-12">
        <SEOHead
          title={`${activeCollection.title} | Collections | Sakshi Clothing`}
          description={activeCollection.subtitle}
        />

        <div className="sakshi-container">
          <Link
            to="/collections"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6E1C2A] hover:underline mb-5"
          >
            <ArrowLeft size={14} />
            <span>All Collections</span>
          </Link>

          <SectionTitle title={activeCollection.title} />
          <p className="text-center text-[14px] sm:text-[15px] text-[#6F5650] max-w-xl mx-auto -mt-4 mb-8">
            {activeCollection.subtitle}
          </p>

          {loading ? (
            <ProductGridSkeleton count={6} />
          ) : matched.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#EBD9CC] p-10 text-center">
              <p className="font-serif text-[20px] text-[#3A1D1D] mb-2">
                No pieces in {activeCollection.title} yet
              </p>
              <Link
                to="/collections"
                className="inline-flex items-center gap-2 h-10 px-6 rounded-full bg-[#6E1C2A] text-[#FFF8F3] text-[14px] font-medium mt-3"
              >
                Browse All Collections <ArrowRight size={15} />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {matched.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#FFF8F3] text-[#3A1D1D] py-10 sm:py-14">
      <SEOHead
        title="Collections | Sakshi Clothing"
        description="Explore curated Indian ethnic wear and imitation jewellery collections from Sakshi Clothing."
      />

      <div className="sakshi-container">
        <SectionTitle title="Curated Collections" />
        <p className="text-center text-[14px] sm:text-[15px] text-[#6F5650] max-w-xl mx-auto -mt-4 mb-10">
          Explore our signature edits crafted for festivals, weddings, and everyday grace.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {COLLECTIONS.map((col) => (
            <Link
              key={col.slug}
              to={`/collections/${col.slug}`}
              className="group relative aspect-[4/5] rounded-2xl overflow-hidden bg-[#F4DCCB] shadow-[0_6px_24px_rgba(94,24,36,0.08)] hover:shadow-[0_10px_32px_rgba(94,24,36,0.16)] transition-all"
            >
              <img
                src={col.image}
                alt={col.title}
                className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#4F1420]/90 via-[#4F1420]/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-[#FFF8F3]">
                <h2 className="font-serif text-[26px] leading-tight">{col.title}</h2>
                <p className="text-[13px] text-[#F4DCCB]/90 mt-1 mb-4">{col.subtitle}</p>
                <span className="inline-flex items-center gap-1.5 h-9 px-5 rounded-full bg-[#FFF8F3] text-[#6E1C2A] text-[13px] font-medium group-hover:bg-[#FCEFE5] transition-colors">
                  <span>Explore</span>
                  <ArrowRight size={14} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Collections;
