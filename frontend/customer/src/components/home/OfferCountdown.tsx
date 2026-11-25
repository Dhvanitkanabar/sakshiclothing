import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, Clock } from 'lucide-react';
import { BUSINESS_CONFIG } from '../../config/business';

export const OfferCountdown: React.FC = () => {
  // End of current festival week
  const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number }>({
    hours: 14,
    minutes: 32,
    seconds: 45
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { ...prev, minutes: 59, seconds: 59 };
        } else if (prev.hours > 0) {
          return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
        }
        return { hours: 24, minutes: 0, seconds: 0 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <div className="w-full bg-gradient-to-r from-[#261C28] via-[#37142E] to-[#261C28] text-white py-4 px-4 sm:px-8 border-y border-[#C6A15B]/30 select-none">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
        
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#C6A15B]/20 border border-[#C6A15B]/40 flex items-center justify-center text-[#C6A15B] shrink-0">
            <Sparkles size={15} />
          </div>
          <div>
            <span className="text-[10px] font-bold tracking-widest uppercase text-[#C6A15B] block">
              Festive Seasonal Offer
            </span>
            <p className="text-xs sm:text-sm font-medium text-white">
              Free Express Delivery on orders above ₹{BUSINESS_CONFIG.policies.freeShippingThreshold} + Flat ₹100 Off on code <strong>FESTIVE100</strong>
            </p>
          </div>
        </div>

        {/* Live Digits Box */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 font-mono text-xs font-bold text-[#FAF8F5]">
            <span className="px-2 py-1 bg-black/40 rounded-lg border border-white/10">{pad(timeLeft.hours)}h</span>
            <span className="text-[#C6A15B]">:</span>
            <span className="px-2 py-1 bg-black/40 rounded-lg border border-white/10">{pad(timeLeft.minutes)}m</span>
            <span className="text-[#C6A15B]">:</span>
            <span className="px-2 py-1 bg-black/40 rounded-lg border border-white/10 text-[#C6A15B]">{pad(timeLeft.seconds)}s</span>
          </div>

          <Link
            to="/shop"
            className="ml-2 px-3.5 py-1.5 rounded-full bg-[#C6A15B] hover:bg-[#B38F48] text-[#1A1A1A] text-[11px] font-bold uppercase tracking-wider transition-all shrink-0 flex items-center gap-1 min-h-[38px]"
          >
            <span>Shop Sale</span>
            <ArrowRight size={12} />
          </Link>
        </div>

      </div>
    </div>
  );
};

export default OfferCountdown;
