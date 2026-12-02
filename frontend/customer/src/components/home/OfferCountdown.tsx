import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight } from 'lucide-react';

export interface ActiveOfferProps {
  offer?: {
    title?: string;
    subtitle?: string;
    couponCode?: string;
    endDate?: string;
    ctaLink?: string;
  } | null;
}

export const OfferCountdown: React.FC<ActiveOfferProps> = ({ offer }) => {
  const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; minutes: number; seconds: number } | null>(null);

  useEffect(() => {
    if (!offer?.endDate) {
      setTimeLeft(null);
      return;
    }

    const endMs = new Date(offer.endDate).getTime();
    if (Number.isNaN(endMs) || endMs <= Date.now()) {
      setTimeLeft(null);
      return;
    }

    const computeRemaining = () => {
      const diff = endMs - Date.now();
      if (diff <= 0) {
        setTimeLeft(null);
        return false;
      }
      const totalSeconds = Math.floor(diff / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;
      setTimeLeft({ days, hours, minutes, seconds });
      return true;
    };

    computeRemaining();
    const timer = setInterval(() => {
      if (!computeRemaining()) {
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [offer?.endDate]);

  // Real data only: hide completely if no active admin-set campaign endDate
  if (!offer || !timeLeft) return null;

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
              {offer.title || 'Seasonal Atelier Offer'}
            </span>
            <p className="text-xs sm:text-sm font-medium text-white">
              {offer.subtitle}
              {offer.couponCode ? (
                <>
                  {' '}· Code <strong>{offer.couponCode}</strong>
                </>
              ) : null}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 font-mono text-xs font-bold text-[#FAF8F5]">
            {timeLeft.days > 0 && (
              <>
                <span className="px-2 py-1 bg-black/40 rounded-lg border border-white/10">{timeLeft.days}d</span>
                <span className="text-[#C6A15B]">:</span>
              </>
            )}
            <span className="px-2 py-1 bg-black/40 rounded-lg border border-white/10">{pad(timeLeft.hours)}h</span>
            <span className="text-[#C6A15B]">:</span>
            <span className="px-2 py-1 bg-black/40 rounded-lg border border-white/10">{pad(timeLeft.minutes)}m</span>
            <span className="text-[#C6A15B]">:</span>
            <span className="px-2 py-1 bg-black/40 rounded-lg border border-white/10 text-[#C6A15B]">{pad(timeLeft.seconds)}s</span>
          </div>

          <Link
            to={offer.ctaLink || '/shop'}
            className="ml-2 px-3.5 py-1.5 rounded-full bg-[#C6A15B] hover:bg-[#B38F48] text-[#1A1A1A] text-[11px] font-bold uppercase tracking-wider transition-all shrink-0 flex items-center gap-1 min-h-[38px]"
          >
            <span>Explore</span>
            <ArrowRight size={12} />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default OfferCountdown;
