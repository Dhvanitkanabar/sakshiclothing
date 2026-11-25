import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface AppShellProps {
  children: React.ReactNode;
  theme?: 'light' | 'dark';
}

export const AppShell: React.FC<AppShellProps> = ({ children, theme = 'light' }) => {
  const location = useLocation();

  // Dynamic Theme Color & Status Bar meta tag synchronization per route
  useEffect(() => {
    const isDarkRoute = theme === 'dark' || location.pathname.startsWith('/lookbook');
    const themeColor = isDarkRoute ? '#111111' : '#FAF8F5';

    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', themeColor);

    // Communicate with native Android WebView bridge if exposed
    if (window && (window as any).AndroidBridge && typeof (window as any).AndroidBridge.setSystemBarTheme === 'function') {
      try {
        (window as any).AndroidBridge.setSystemBarTheme(isDarkRoute ? 'dark' : 'light', themeColor);
      } catch (e) {
        // Safe ignore
      }
    }
  }, [location.pathname, theme]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#1A1A1A] relative selection:bg-[#7B1E2B] selection:text-white antialiased">
      <main className="flex-1 w-full flex flex-col">
        {children}
      </main>
      {/* Universal Body-Level Portal Target for Modals, Drawers & Overlays */}
      <div id="app-portal-root" className="relative z-[70]" />
    </div>
  );
};

export default AppShell;
