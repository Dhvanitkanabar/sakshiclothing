import React, { useEffect, useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

export interface AddedToCartDetail {
  name?: string;
  image?: string;
}

export function triggerAddedToCartAnimation(detail: AddedToCartDetail = {}) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sakshi:added-to-cart', { detail }));
  }
}

export const AddToCartOverlay: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const [detail, setDetail] = useState<AddedToCartDetail>({});
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const handler = (e: Event) => {
      const custom = e as CustomEvent<AddedToCartDetail>;
      setDetail(custom.detail || {});
      setVisible(true);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => setVisible(false), 1400);
    };
    window.addEventListener('sakshi:added-to-cart', handler);
    return () => {
      window.removeEventListener('sakshi:added-to-cart', handler);
      if (timer) clearTimeout(timer);
    };
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.25, ease: [0.22, 0.61, 0.36, 1] }}
          className="fixed inset-0 z-[110] pointer-events-none flex items-center justify-center bg-[#FCEFE5]/35 backdrop-blur-[4px]"
          aria-live="polite"
        >
          <div className="bg-white rounded-2xl border border-[#EBD9CC] shadow-[0_10px_32px_rgba(94,24,36,0.16)] px-7 py-5 flex flex-col items-center gap-2.5 text-center">
            <div className="w-12 h-12 rounded-full bg-[#6E1C2A] text-[#FFF8F3] flex items-center justify-center relative">
              <Check size={24} strokeWidth={2.5} />
              <Sparkles size={14} className="text-[#B98A52] absolute -top-1 -right-1" />
            </div>
            <p className="font-serif text-[20px] font-medium text-[#3A1D1D]">Added to Cart!</p>
            {detail.name && (
              <p className="text-[12.5px] text-[#6F5650] max-w-[220px] truncate">{detail.name}</p>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AddToCartOverlay;
