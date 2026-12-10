import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Reveal } from '../../lib/motion';
import { Product } from '../../types';
import ProductCard from '../ProductCard';

interface ColourSwatch {
  id: string;
  name: string;
  hex: string;
  bgTint: string;
  tag: string;
}

const SWATCHES: ColourSwatch[] = [
  { id: 'all', name: 'All Tones', hex: '#7B1E2B', bgTint: '#FAF8F5', tag: 'Curated' },
  { id: 'maroon', name: 'Royal Maroon', hex: '#7B1E2B', bgTint: '#FAF2F4', tag: 'Bridal' },
  { id: 'pink', name: 'Rani Pink', hex: '#D81B60', bgTint: '#FDF2F7', tag: 'Festive' },
  { id: 'green', name: 'Peacock Green', hex: '#004D40', bgTint: '#F0F7F6', tag: 'Heirloom' },
  { id: 'blue', name: 'Royal Navy', hex: '#1A237E', bgTint: '#F1F3FA', tag: 'Classic' },
  { id: 'gold', name: 'Haldi Gold', hex: '#D4AF37', bgTint: '#FCF9F0', tag: 'Shine' },
];

interface ColourStoryProps {
  products: Product[];
}

export const ColourStory: React.FC<ColourStoryProps> = ({ products }) => {
  const [activeSwatch, setActiveSwatch] = useState<ColourSwatch>(SWATCHES[0]);

  // Filter products by tag or name matching color
  const filteredProducts = activeSwatch.id === 'all'
    ? products.slice(0, 8)
    : products.filter(p => 
        p.name.toLowerCase().includes(activeSwatch.name.toLowerCase().split(' ')[1] || '') ||
        p.category?.toLowerCase().includes('jewel') ||
        (p as any).tags?.some((t: string) => t.toLowerCase().includes(activeSwatch.id))
      ).slice(0, 8);

  const displayList = filteredProducts.length > 0 ? filteredProducts : products.slice(0, 8);

  return (
    <section 
      className="w-full py-16 sm:py-24 border-y border-[#E8E5DF] transition-colors duration-700 ease-out select-none"
      style={{ backgroundColor: activeSwatch.bgTint }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 sm:mb-12">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-[#7B1E2B] text-[10px] font-bold tracking-widest uppercase border border-[#E8E5DF] mb-2 shadow-2xs">
              <Sparkles size={11} className="text-[#C6A15B]" />
              <span>Palette Edit</span>
            </span>
            <h2 className="text-2xl sm:text-4xl font-serif font-bold text-[#111111] tracking-tight">
              The Colour Story
            </h2>
            <p className="text-xs sm:text-sm text-[#5C5855] mt-1 max-w-lg">
              Explore hues inspired by royal Indian courtyards, dyed in the authentic textile workshops of Surat.
            </p>
          </div>

          {/* Interactive Swatches Bar */}
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 sm:gap-2.5">
            {SWATCHES.map((swatch) => {
              const isSelected = activeSwatch.id === swatch.id;
              return (
                <button
                  key={swatch.id}
                  onClick={() => setActiveSwatch(swatch)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-semibold transition-all shrink-0 min-h-[44px] ${
                    isSelected
                      ? 'bg-white border-[#7B1E2B] text-[#7B1E2B] shadow-sm scale-105'
                      : 'bg-white/80 border-[#E8E5DF] text-[#5C5855] hover:bg-white'
                  }`}
                  aria-label={`Filter by ${swatch.name}`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0"
                    style={{ backgroundColor: swatch.hex }}
                  />
                  <span>{swatch.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Grid / Rail */}
        <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 overflow-x-auto sm:overflow-visible no-scrollbar pb-4 sm:pb-0 snap-x snap-mandatory touch-pan-x overscroll-x-contain touch-rail">
          {displayList.map((product) => (
            <div key={product.id || (product as any)._id} className="w-[235px] min-[375px]:w-[260px] sm:w-auto shrink-0 snap-start">
              <ProductCard product={product} />
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};

export default ColourStory;
