import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Reveal } from '../../lib/motion';

export interface OccasionItem {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  image: string;
  link: string;
}

const OCCASIONS: OccasionItem[] = [
  {
    id: 'festive',
    title: 'Festive Celebrations',
    subtitle: 'Navratri, Diwali & Puja drapes',
    tag: 'Trending',
    image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
    link: '/shop?tag=Festive',
  },
  {
    id: 'wedding',
    title: 'Wedding & Sangeet',
    subtitle: 'Bridal Lehengas & Sherwanis',
    tag: 'Couture',
    image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80',
    link: '/shop?category=Women&sub=Bridal%20Lehengas',
  },
  {
    id: 'everyday',
    title: 'Everyday Grace',
    subtitle: 'Breathable Cotton & Georgette Kurtis',
    tag: 'Daily Wear',
    image: 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=800&q=80',
    link: '/shop?category=Women&sub=Artisanal%20Sets',
  },
  {
    id: 'cocktail',
    title: 'Evening & Soirée',
    subtitle: 'Modern fusion silhouettes & jewels',
    tag: 'Statement',
    image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=800&q=80',
    link: '/shop?category=Jewellery',
  },
];

export const ShopByOccasion: React.FC = () => {
  return (
    <section className="w-full py-16 sm:py-24 bg-[#FAF8F5] border-y border-[#E8E5DF] select-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        
        {/* Header */}
        <Reveal variant="fromLeft" className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-12">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#7B1E2B]/10 text-[#7B1E2B] text-[10px] font-bold tracking-widest uppercase mb-2">
              <Sparkles size={11} className="text-[#C6A15B]" />
              <span>Curated Edits</span>
            </span>
            <h2 className="text-2xl sm:text-4xl font-serif font-bold text-[#111111] tracking-tight">
              Shop by Occasion
            </h2>
            <p className="text-xs sm:text-sm text-[#5C5855] mt-1 max-w-lg">
              Tailored ensembles curated for India's rich calendar of festivals, weddings, and daily celebrations.
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#7B1E2B] hover:text-[#621721] transition-colors shrink-0 min-h-[44px]"
          >
            <span>Explore All Edits</span>
            <ArrowRight size={14} />
          </Link>
        </Reveal>

        {/* Horizontal Snap Rail on Mobile, 2x2 Tablet Grid, 4-Column Desktop Grid */}
        <div className="flex md:grid md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 overflow-x-auto md:overflow-visible no-scrollbar pb-4 md:pb-0 snap-x snap-mandatory touch-pan-x overscroll-x-contain touch-rail">
          {OCCASIONS.map((occ) => (
            <Link
              key={occ.id}
              to={occ.link}
              className="group relative w-[240px] min-[375px]:w-[260px] md:w-auto shrink-0 snap-start rounded-3xl overflow-hidden border border-[#E8E5DF] bg-white shadow-xs hover:shadow-xl transition-all duration-500"
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#E8E5DF]">
                <img
                  src={occ.image}
                  alt={occ.title}
                  loading="lazy"
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                
                <div className="absolute top-3.5 left-3.5 bg-white/95 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-[#7B1E2B] border border-[#E8E5DF] shadow-xs">
                  {occ.tag}
                </div>

                <div className="absolute bottom-4 left-4 right-4 text-white space-y-1">
                  <h3 className="font-serif text-lg sm:text-xl font-bold leading-tight group-hover:text-[#C6A15B] transition-colors">
                    {occ.title}
                  </h3>
                  <p className="text-[11px] text-white/80 line-clamp-1 font-sans">
                    {occ.subtitle}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>

      </div>
    </section>
  );
};

export default ShopByOccasion;
