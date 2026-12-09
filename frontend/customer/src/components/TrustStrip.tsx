import React from 'react';
import { Truck, ShieldCheck, Headset, Gift, IndianRupee } from 'lucide-react';
import { BUSINESS_CONFIG } from '../config/business';

export const TrustStrip: React.FC = () => {
  const items = [
    {
      icon: Truck,
      title: 'Free Shipping',
      caption: `On ₹${BUSINESS_CONFIG.policies.freeShippingThreshold}+`,
    },
    {
      icon: ShieldCheck,
      title: 'Secure Payments',
      caption: '100% Safe',
    },
    {
      icon: Headset,
      title: '24/7 Support',
      caption: 'Always Here',
    },
    {
      icon: Gift,
      title: 'Special Offers',
      caption: 'Just for You',
    },
    {
      icon: IndianRupee,
      title: 'Pay via UPI',
      caption: 'Fast & Secure',
    },
  ];

  return (
    <section className="sakshi-container relative z-10 -mt-5 sm:-mt-6 mb-8 sm:mb-12">
      <div className="bg-white rounded-2xl border border-[#EBD9CC] shadow-[0_6px_24px_rgba(94,24,36,0.08)] overflow-hidden">
        <div className="sakshi-rail lg:grid lg:grid-cols-5 lg:divide-x divide-[#EBD9CC]">
          {items.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="snap-start shrink-0 min-w-[165px] lg:min-w-0 flex items-center justify-center gap-3 px-4 py-3.5 border-r border-[#EBD9CC] last:border-r-0 lg:border-r-0"
              >
                <Icon size={26} strokeWidth={1.5} className="text-[#6E1C2A] shrink-0" />
                <div className="leading-tight">
                  <p className="font-serif text-[15px] font-medium text-[#3A1D1D] whitespace-nowrap">
                    {item.title}
                  </p>
                  <p className="text-[12px] text-[#9A857F] whitespace-nowrap">{item.caption}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default TrustStrip;
