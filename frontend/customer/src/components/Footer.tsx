import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Phone, Mail, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { API_URL, safeJson } from '../lib/api';
import { BUSINESS_CONFIG } from '../config/business';

export const Footer: React.FC = () => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/subscribers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Valued Patron', email: email.trim() }),
      });
      const data = await safeJson(res);
      if (res.ok) {
        setSubscribed(true);
        toast.success(data.message || 'Subscribed successfully!');
      } else {
        toast.error(data.message || 'Subscription failed. Please try again.');
      }
    } catch {
      toast.error('Unable to subscribe right now. Please try again shortly.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <footer
      className="bg-[#5E1824] text-[#FFF8F3] pt-12 border-t border-[#4F1420] text-[13px] select-none overflow-hidden"
      style={{
        paddingLeft: 'calc(clamp(16px, 4vw, 24px) + var(--safe-left, 0px))',
        paddingRight: 'calc(clamp(16px, 4vw, 24px) + var(--safe-right, 0px))',
        paddingBottom: 'calc(var(--bottom-nav-h, 60px) + var(--safe-bottom, 0px) + 24px)',
      }}
    >
      <div className="sakshi-container">
        {/* 4-Column Clean Editorial Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-[#FFF8F3]/15">
          {/* Col 1: Brand */}
          <div className="space-y-3">
            <div className="leading-none">
              <span className="font-serif text-[26px] tracking-[0.04em] text-[#FFF8F3] block">SAKSHI</span>
              <span className="font-serif text-[11px] tracking-[0.22em] text-[#D9B98A]">CLOTHING</span>
            </div>
            <p className="text-[12px] tracking-[0.18em] uppercase text-[#D9B98A]">
              Fashion • Tradition • You
            </p>
            <div className="space-y-1.5 pt-2 text-[12.5px] text-[#FFF8F3]/80">
              <p className="flex items-start gap-2">
                <MapPin size={14} className="text-[#D9B98A] shrink-0 mt-0.5" />
                <span>{BUSINESS_CONFIG.address.city}, {BUSINESS_CONFIG.address.state}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone size={14} className="text-[#D9B98A] shrink-0" />
                <span>{BUSINESS_CONFIG.supportPhone}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail size={14} className="text-[#D9B98A] shrink-0" />
                <span>{BUSINESS_CONFIG.supportEmail}</span>
              </p>
            </div>
          </div>

          {/* Col 2: Shop */}
          <div>
            <h3 className="font-serif text-[17px] text-[#D9B98A] mb-3">Shop</h3>
            <ul className="space-y-2 text-[#FFF8F3]/85">
              <li><Link to="/women" className="hover:text-[#D9B98A] transition-colors">Women's Ethnic</Link></li>
              <li><Link to="/men" className="hover:text-[#D9B98A] transition-colors">Men's Ethnic</Link></li>
              <li><Link to="/shop?category=jewellery" className="hover:text-[#D9B98A] transition-colors">Imitation Jewellery</Link></li>
              <li><Link to="/shop?sort=newest" className="hover:text-[#D9B98A] transition-colors">New Arrivals</Link></li>
              <li><Link to="/shop?sort=discount" className="hover:text-[#D9B98A] transition-colors">Offers &amp; Sale</Link></li>
            </ul>
          </div>

          {/* Col 3: Help */}
          <div>
            <h3 className="font-serif text-[17px] text-[#D9B98A] mb-3">Help</h3>
            <ul className="space-y-2 text-[#FFF8F3]/85">
              <li><Link to="/track-order" className="hover:text-[#D9B98A] transition-colors">Track Order</Link></li>
              <li><Link to="/shipping-policy" className="hover:text-[#D9B98A] transition-colors">Shipping Policy</Link></li>
              <li><Link to="/refund-policy" className="hover:text-[#D9B98A] transition-colors">48h Damage Claim</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-[#D9B98A] transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-[#D9B98A] transition-colors">Terms &amp; Conditions</Link></li>
              <li><Link to="/contact" className="hover:text-[#D9B98A] transition-colors">Contact Support</Link></li>
            </ul>
          </div>

          {/* Col 4: Newsletter */}
          <div>
            <h3 className="font-serif text-[17px] text-[#D9B98A] mb-2">Join the Sakshi Family</h3>
            <p className="text-[12.5px] text-[#FFF8F3]/80 mb-3">
              Private festive previews &amp; new collection alerts.
            </p>
            {subscribed ? (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#DDF1E1] text-[#2E7D4F] text-[12.5px] font-medium">
                <Check size={14} />
                <span>Subscribed!</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex flex-col gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="h-10 px-3.5 rounded-[10px] bg-[#4F1420] border border-[#FFF8F3]/20 text-[#FFF8F3] placeholder:text-[#FFF8F3]/50 text-[13px] focus:outline-none focus:border-[#D9B98A]"
                />
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-10 px-5 rounded-full bg-[#D9B98A] hover:bg-[#B98A52] text-[#4F1420] font-medium text-[13px] inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
                >
                  <span>{isSubmitting ? 'Subscribing…' : 'Subscribe'}</span>
                  <ArrowRight size={14} />
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Bottom Bar + Subtle Wordmark */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#FFF8F3]/75">
          <p>© {new Date().getFullYear()} {BUSINESS_CONFIG.storeName}. All rights reserved.</p>
          <span className="px-3 py-1 rounded-full border border-[#FFF8F3]/25 text-[11px] tracking-wide uppercase">
            UPI / QR Payments Only
          </span>
        </div>

        <div className="pt-4 text-center pointer-events-none select-none" aria-hidden="true">
          <span className="font-serif text-[48px] sm:text-[72px] tracking-[0.22em] text-[#FFF8F3]/18 leading-none">
            SAKSHI
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
