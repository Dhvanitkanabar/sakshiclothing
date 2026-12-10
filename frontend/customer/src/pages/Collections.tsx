import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import SectionTitle from '../components/SectionTitle';
import SEOHead from '../components/SEOHead';

const COLLECTIONS = [
  {
    title: 'Festive Edit',
    subtitle: 'Handcrafted silk drapes & embroidered ensembles',
    image: '/images/home/hero-festive.jpg',
    to: '/shop?search=Festive',
  },
  {
    title: 'Wedding Season',
    subtitle: 'Bridal lehengas, zari sarees & statement sets',
    image: '/images/home/cat-lehenga.jpg',
    to: '/shop?search=Bridal',
  },
  {
    title: 'Daily Wear',
    subtitle: 'Breathable cotton kurtis & effortless silhouettes',
    image: '/images/home/cat-kurti.jpg',
    to: '/shop?search=Daily',
  },
  {
    title: 'Co-ord Sets',
    subtitle: 'Modern matched sets tailored in Surat',
    image: '/images/auth/signup-hero-700.webp',
    to: '/shop?search=Co-ord',
  },
  {
    title: 'Imitation Jewellery',
    subtitle: 'Kundan, polki & antique gold-finish accents',
    image: '/images/home/hero-jewellery.jpg',
    to: '/category/imitation-jewellery',
  },
  {
    title: 'Signature Maroon',
    subtitle: 'Timeless deep-maroon heritage classics',
    image: '/images/auth/signin-hero-700.webp',
    to: '/shop?search=Maroon',
  },
];

export const Collections: React.FC = () => {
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
              key={col.title}
              to={col.to}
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
