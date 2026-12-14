import React, { useState, useEffect } from 'react';
import buildInfo from '../build-info.json';

export const DebugOverlay: React.FC = () => {
  if (import.meta.env.PROD) return null;
  const [isVisible, setIsVisible] = useState(false);
  const [metrics, setMetrics] = useState<Record<string, any>>({});
  const [isMinimized, setIsMinimized] = useState(false);
  const [backendHealth, setBackendHealth] = useState<string>('Checking...');

  useEffect(() => {
    if (!isVisible) return;
    // Probe backend health only when debug overlay is active
    const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
    fetch(`${apiBase}/health`)
      .then(async r => ((r.headers.get('content-type') || '').includes('application/json') ? r.json() : null))
      .then(d => {
        if (!d) throw new Error('Invalid health payload');
        setBackendHealth(`${d.version || 'unknown'} (${d.status || 'ok'}) • minApp: ${d.minAppVersion || '1.0.0'}`);
      })
      .catch(() => setBackendHealth('Unreachable / Offline'));
  }, [isVisible]);

  useEffect(() => {
    // Check URL parameter or localStorage
    const params = new URLSearchParams(window.location.search);
    const debugParam = params.get('debug') === '1' || params.get('debug') === 'true';
    const localDebug = localStorage.getItem('sakshi_debug_overlay') === 'true';

    if (debugParam || localDebug) {
      setIsVisible(true);
      if (debugParam) {
        localStorage.setItem('sakshi_debug_overlay', 'true');
      }
    }

    // Hidden gesture listener: custom event triggered by 5 taps
    const handleGesture = () => {
      setIsVisible(prev => {
        const next = !prev;
        localStorage.setItem('sakshi_debug_overlay', String(next));
        return next;
      });
    };
    window.addEventListener('sakshi-toggle-debug-overlay', handleGesture);

    return () => {
      window.removeEventListener('sakshi-toggle-debug-overlay', handleGesture);
    };
  }, []);

  const updateMetrics = () => {
    const docEl = document.documentElement;
    const computed = window.getComputedStyle(docEl);

    // Measure env() values using temporary probe
    const probe = document.createElement('div');
    probe.style.position = 'fixed';
    probe.style.top = '0';
    probe.style.left = '0';
    probe.style.visibility = 'hidden';
    probe.style.paddingTop = 'env(safe-area-inset-top, 0px)';
    probe.style.paddingBottom = 'env(safe-area-inset-bottom, 0px)';
    probe.style.paddingLeft = 'env(safe-area-inset-left, 0px)';
    probe.style.paddingRight = 'env(safe-area-inset-right, 0px)';
    document.body.appendChild(probe);
    const probeStyle = window.getComputedStyle(probe);
    const envTop = probeStyle.paddingTop;
    const envBottom = probeStyle.paddingBottom;
    const envLeft = probeStyle.paddingLeft;
    const envRight = probeStyle.paddingRight;
    probe.remove();

    const isCapacitor = !!(window as any).Capacitor?.isNativePlatform?.();
    const isSakshiNative = !!((window as any).SakshiNativeApp || (window as any).Android);

    setMetrics({
      windowSize: `${window.innerWidth} x ${window.innerHeight} (dpr: ${window.devicePixelRatio})`,
      viewport: window.visualViewport 
        ? `${Math.round(window.visualViewport.width)} x ${Math.round(window.visualViewport.height)} (scale: ${window.visualViewport.scale})` 
        : 'N/A',
      scrollSize: `${docEl.scrollWidth} x ${docEl.scrollHeight}`,
      hasPageOverflow: docEl.scrollWidth > docEl.clientWidth ? 'YES (OVERFLOW!)' : 'No (Clean)',
      cssSafeTop: computed.getPropertyValue('--safe-top') || 'unset',
      cssSafeBottom: computed.getPropertyValue('--safe-bottom') || 'unset',
      cssSafeLeft: computed.getPropertyValue('--safe-left') || 'unset',
      cssSafeRight: computed.getPropertyValue('--safe-right') || 'unset',
      envTop,
      envBottom,
      envLeft,
      envRight,
      nativeShell: isSakshiNative ? 'Sakshi Native Bridge' : (isCapacitor ? 'Capacitor Native' : 'Browser Web'),
      userAgent: navigator.userAgent
    });
  };

  useEffect(() => {
    if (!isVisible) return;
    updateMetrics();
    const timer = setInterval(updateMetrics, 1000);
    window.addEventListener('resize', updateMetrics);
    window.addEventListener('orientationchange', updateMetrics);
    return () => {
      clearInterval(timer);
      window.removeEventListener('resize', updateMetrics);
      window.removeEventListener('orientationchange', updateMetrics);
    };
  }, [isVisible]);

  if (!isVisible) return null;

  if (isMinimized) {
    return (
      <button
        onClick={() => setIsMinimized(false)}
        className="fixed top-14 right-2 z-[99999] bg-black/85 text-emerald-400 font-mono text-[10px] px-2.5 py-1.5 rounded-full border border-emerald-500/40 shadow-xl backdrop-blur-md"
        aria-label="Expand Debug Overlay"
      >
        DEBUG ON ({window.innerWidth}x{window.innerHeight})
      </button>
    );
  }

  return (
    <div 
      className="fixed top-12 right-2 max-w-[320px] w-full z-[99999] bg-[#0A0D0B]/95 text-emerald-400 font-mono text-[10px] p-3.5 rounded-2xl border border-emerald-500/30 shadow-2xl backdrop-blur-lg space-y-2 pointer-events-auto"
      role="region"
      aria-label="Sakshi Mobile Diagnostic Overlay"
    >
      <div className="flex items-center justify-between border-b border-emerald-500/20 pb-1.5 text-white">
        <span className="font-bold flex items-center gap-1.5 text-[11px] text-emerald-300">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
          SAKSHI DIAGNOSTICS
        </span>
        <div className="flex items-center gap-1">
          <button 
            onClick={() => setIsMinimized(true)}
            className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white text-[9px]"
          >
            Min
          </button>
          <button 
            onClick={() => {
              setIsVisible(false);
              localStorage.removeItem('sakshi_debug_overlay');
            }}
            className="px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 hover:bg-red-500/40 text-[9px]"
          >
            Close
          </button>
        </div>
      </div>

      <div className="space-y-1 max-h-[60vh] overflow-y-auto pr-1">
        <div className="border-t border-emerald-500/20 pt-1 text-[9px]">
          <strong className="text-cyan-300">Web Build Info:</strong>
          <div className="pl-2">
            <div>v{buildInfo.version} (code {buildInfo.versionCode}) • {buildInfo.commitHash}</div>
            <div className="text-[8px] text-emerald-400/80">Built: {new Date(buildInfo.buildTime).toLocaleString()}</div>
            <div className="text-[8px] text-cyan-400/80 font-mono">Hash: {buildInfo.bundleHash}</div>
            <div className="text-[8px] text-yellow-300 font-mono">Backend: {backendHealth}</div>
          </div>
        </div>
        <div><strong className="text-white">Window:</strong> {metrics.windowSize}</div>
        <div><strong className="text-white">VisualViewport:</strong> {metrics.viewport}</div>
        <div><strong className="text-white">Scroll Size:</strong> {metrics.scrollSize}</div>
        <div>
          <strong className="text-white">Page X-Overflow:</strong>{' '}
          <span className={metrics.hasPageOverflow?.includes('YES') ? 'text-rose-400 font-bold' : 'text-emerald-400'}>
            {metrics.hasPageOverflow}
          </span>
        </div>
        <div className="border-t border-emerald-500/20 pt-1">
          <strong className="text-amber-300">CSS Insets (--safe-*):</strong>
          <div className="pl-2">
            <div>top: {metrics.cssSafeTop} | bottom: {metrics.cssSafeBottom}</div>
            <div>left: {metrics.cssSafeLeft} | right: {metrics.cssSafeRight}</div>
          </div>
        </div>
        <div className="border-t border-emerald-500/20 pt-1">
          <strong className="text-amber-300">WebKit env(safe-area-*):</strong>
          <div className="pl-2">
            <div>top: {metrics.envTop} | bottom: {metrics.envBottom}</div>
            <div>left: {metrics.envLeft} | right: {metrics.envRight}</div>
          </div>
        </div>
        <div className="border-t border-emerald-500/20 pt-1">
          <strong className="text-white">Shell:</strong> {metrics.nativeShell}
        </div>
        <div className="border-t border-emerald-500/20 pt-1 break-all text-[8.5px] opacity-80">
          <strong className="text-white">UA:</strong> {metrics.userAgent}
        </div>
      </div>
    </div>
  );
};

export default DebugOverlay;
