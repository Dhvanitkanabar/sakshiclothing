import React, { useState, useEffect } from 'react';
import { Sparkles, Clock } from 'lucide-react';
import { Product } from '../../types';
import ProductCard from '../ProductCard';

export const RecentlyViewedRail: React.FC = () => {
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('sakshi_recently_viewed');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setRecentProducts(parsed.slice(0, 8));
        }
      }
    } catch (e) {
      // Safe fallback
    }
  }, []);

  if (recentProducts.length === 0) return null;

  return (
    <section className="w-full py-12 sm:py-16 bg-[#FFFFFF] border-b border-[#E8E5DF] select-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        
        <div className="flex items-center justify-between gap-4 mb-6 sm:mb-8">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#FAF8F5] border border-[#E8E5DF] flex items-center justify-center text-[#7B1E2B]">
              <Clock size={16} />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-serif font-bold text-[#111111] tracking-tight">
                Recently Viewed
              </h2>
              <p className="text-[11px] text-[#5C5855]">
                Saved locally on your device for quick revisit
              </p>
            </div>
          </div>
        </div>

        <div className="flex gap-4 sm:gap-6 overflow-x-auto no-scrollbar pb-3 snap-x snap-mandatory touch-pan-x overscroll-x-contain touch-rail">
          {recentProducts.map((product) => (
            <div key={product.id || (product as any)._id} className="w-[240px] sm:w-[260px] shrink-0 snap-start">
              <ProductCard product={product} />
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};

export default RecentlyViewedRail;
