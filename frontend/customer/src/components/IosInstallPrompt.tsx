import React, { useState, useEffect } from 'react';
import { Share, PlusSquare, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const IosInstallPrompt: React.FC = () => {
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    // Only run in browser
    if (typeof window === 'undefined') return;

    // Detect iOS (iPhone/iPad/iPod)
    const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent) && !(window as any).MSStream;
    // Detect if already installed (standalone display mode)
    const isStandalone = (window.navigator as any).standalone || window.matchMedia('(display-mode: standalone)').matches;
    // Check if dismissed previously
    const dismissed = localStorage.getItem('sakshi_ios_install_dismissed');

    if (isIos && !isStandalone && !dismissed) {
      // Delay prompt appearance by 3 seconds so the user experiences the page first
      const timer = setTimeout(() => {
        setShowPrompt(true);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleDismiss = () => {
    setShowPrompt(false);
    try {
      localStorage.setItem('sakshi_ios_install_dismissed', 'true');
    } catch {}
  };

  if (!showPrompt) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 50, scale: 0.95 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="fixed inset-x-4 max-w-md mx-auto z-[70] bg-[#1A1A1A] text-white p-4 rounded-2xl shadow-2xl border border-white/10 backdrop-blur-md"
        style={{ bottom: 'calc(var(--bottom-nav-h, 0px) + var(--safe-bottom, env(safe-area-inset-bottom, 0px)) + 16px)' }}
        data-blocks-fab="true"
        role="dialog"
        aria-label="Install Sakshi Clothing App on iPhone"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#7B1E2B] flex items-center justify-center shrink-0 border border-amber-400/30">
              <span className="font-serif text-lg font-bold text-amber-200">S</span>
            </div>
            <div>
              <h4 className="font-serif text-sm font-semibold tracking-wide text-amber-100">
                Install Sakshi App
              </h4>
              <p className="text-[11px] text-neutral-300 leading-snug">
                Enjoy full-screen shopping, instant tracking, and fast checkout.
              </p>
            </div>
          </div>
          <button
            onClick={handleDismiss}
            aria-label="Dismiss installation prompt"
            className="text-neutral-400 hover:text-white p-1 rounded-lg transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        <div className="mt-3.5 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-neutral-300">
          <div className="flex items-center gap-1.5 text-[11px]">
            <span>1. Tap</span>
            <span className="inline-flex items-center justify-center w-5 h-5 rounded bg-white/10 text-white">
              <Share size={12} />
            </span>
            <span>in Safari</span>
          </div>
          <span className="text-neutral-500">•</span>
          <div className="flex items-center gap-1.5 text-[11px]">
            <span>2. Select</span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/10 text-white font-medium">
              <PlusSquare size={12} /> Add to Home Screen
            </span>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
