import React from 'react';
import { Link } from 'react-router-dom';
import { Award, ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const RewardsTeaser: React.FC = () => {
  const { user, isSignedIn } = useAuth();

  // Real user points only (no fabricated defaults)
  const points = Number((user as any)?.loyaltyPoints ?? (user as any)?.rewardPoints ?? 0);
  const target = 500;
  const percentage = isSignedIn ? Math.min(Math.round((points / target) * 100), 100) : 0;

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <section className="w-full py-12 sm:py-16 bg-[#FAF8F5] border-y border-[#E8E5DF] select-none">
      <div className="max-w-5xl mx-auto px-4 sm:px-8">
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E8E5DF] shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 80 80">
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  className="stroke-[#E8E5DF]"
                  strokeWidth="6"
                  fill="transparent"
                />
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  className="stroke-[#7B1E2B] transition-all duration-1000 ease-out"
                  strokeWidth="6"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center text-center">
                <Award size={18} className="text-[#C6A15B]" />
                {isSignedIn && (
                  <span className="text-[10px] font-bold text-[#111111]">{percentage}%</span>
                )}
              </div>
            </div>

            <div className="space-y-1 text-center sm:text-left">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FAF8F5] text-[#7B1E2B] text-[10px] font-bold uppercase tracking-wider border border-[#E8E5DF]">
                <Sparkles size={10} className="text-[#C6A15B]" />
                <span>Sakshi Privilege Club</span>
              </span>
              <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#111111]">
                {isSignedIn
                  ? `${points.toLocaleString('en-IN')} / ${target} Privilege Points`
                  : 'Collect Privilege Points on Every Order'}
              </h3>
              <p className="text-xs text-[#5C5855] max-w-md">
                Earn 1 privilege point for every ₹100 spent on Surat couture & imitation jewellery, redeemable directly in your patron account.
              </p>
            </div>
          </div>

          <Link
            to={isSignedIn ? '/profile' : '/login'}
            className="px-5 py-3 rounded-2xl bg-[#7B1E2B] hover:bg-[#621721] text-white text-xs font-bold uppercase tracking-wider transition-all shrink-0 flex items-center gap-2 min-h-[44px]"
          >
            <span>{isSignedIn ? 'View Rewards' : 'Sign In & Earn'}</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default RewardsTeaser;
