import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface AppShellProps {
  children: React.ReactNode;
  theme?: 'light' | 'dark';
}

export const AppShell: React.FC<AppShellProps> = ({ children, theme = 'light' }) => {
  const location = useLocation();

  const isAuthRoute = 
    location.pathname.startsWith('/login') || 
    location.pathname.startsWith('/signup') || 
    location.pathname.startsWith('/auth');

  const isDarkRoute = 
    theme === 'dark' || 
    location.pathname.startsWith('/lookbook');

  const themeColor = isDarkRoute ? '#120F13' : isAuthRoute ? '#FBEBDD' : '#FAF8F5';

  // Dynamic Theme Color & Status Bar meta tag synchronization per route
  useEffect(() => {
    // 1. Meta tag
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', themeColor);

    // 2. Synchronize html & body background to eliminate light strips or overscroll gaps
    document.documentElement.style.backgroundColor = themeColor;
    document.body.style.backgroundColor = themeColor;

    // 3. Communicate with native Android WebView bridge (SakshiNativeApp / Android)
    const nativeBridge = (window as any).SakshiNativeApp || (window as any).Android || (window as any).AndroidBridge;
    if (nativeBridge && typeof nativeBridge.setSystemBarTheme === 'function') {
      try {
        nativeBridge.setSystemBarTheme(isDarkRoute ? 'dark' : 'light', themeColor);
      } catch (e) {
        // Safe ignore
      }
    }
  }, [location.pathname, theme, isDarkRoute, themeColor]);

  return (
    <div 
      className={`min-h-screen flex flex-col relative selection:bg-[#5E1220] selection:text-white antialiased ${
        isDarkRoute ? 'bg-[#120F13] text-[#FAF8F5]' : isAuthRoute ? 'bg-[#FBEBDD] text-[#4A0E17]' : 'bg-[#FAF8F5] text-[#1A1A1A]'
      }`}
    >
      <main className="flex-1 w-full flex flex-col">
        {children}
      </main>
      {/* Body-level unclipped portal mount (z-index managed by individual overlays) */}
      <div id="app-portal-root" />
    </div>
  );
};

export default AppShell;
