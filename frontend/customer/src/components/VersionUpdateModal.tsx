import React, { useState, useEffect } from 'react';
import { App } from '@capacitor/app';
import { Sparkles, Download, AlertCircle, RefreshCw } from 'lucide-react';
import { nativeApp } from '../services/nativeService';
import buildInfo from '../build-info.json';
import { safeJson } from '../lib/api';

interface AppVersionData {
  minVersion: string;
  latestVersion: string;
  updateRequired?: boolean;
  updateRecommended?: boolean;
  forceUpdate?: boolean;
  serviceUpdating?: boolean;
  featureFlags?: Record<string, boolean>;
  title: string;
  message: string;
  releaseNotes?: string;
  playStoreUrl: string;
  appStoreUrl: string;
}

const compareVersions = (v1: string, v2: string): number => {
  const parts1 = v1.replace(/^v/, '').split('.').map(p => parseInt(p, 10) || 0);
  const parts2 = v2.replace(/^v/, '').split('.').map(p => parseInt(p, 10) || 0);
  const len = Math.max(parts1.length, parts2.length);

  for (let i = 0; i < len; i++) {
    const num1 = parts1[i] || 0;
    const num2 = parts2[i] || 0;
    if (num1 > num2) return 1;
    if (num1 < num2) return -1;
  }
  return 0;
};

export const VersionUpdateModal: React.FC = () => {
  const [versionData, setVersionData] = useState<AppVersionData | null>(null);
  const [isMandatory, setIsMandatory] = useState<boolean>(false);
  const [isServiceUpdating, setIsServiceUpdating] = useState<boolean>(false);
  const [showModal, setShowModal] = useState<boolean>(false);

  useEffect(() => {
    const checkVersion = async () => {
      let installedVer = buildInfo.version || '1.0.3';

      // Prefer authoritative version from native WebView bridge when available
      const nativeBridge = (window as any).SakshiNativeApp || (window as any).Android;
      if (nativeBridge && typeof nativeBridge.getAppVersion === 'function') {
        try {
          const bridgeVer = nativeBridge.getAppVersion();
          if (bridgeVer) installedVer = bridgeVer;
        } catch {}
      } else if (nativeApp.isNative()) {
        try {
          const appInfo = await App.getInfo();
          if (appInfo?.version) installedVer = appInfo.version;
        } catch (e) {
          console.warn('[VersionCheck] Failed to get app info:', e);
        }
      }

      try {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
        const res = await fetch(`${apiUrl}/app-version?clientVersion=${encodeURIComponent(installedVer)}`);

        // Only trigger explicit Service Updating UI on 503 Maintenance; 404 simply means version endpoint isn't deployed yet
        if (res.status === 503) {
          setIsServiceUpdating(true);
          setIsMandatory(false);
          setShowModal(true);
          return;
        }
        if (!res.ok) return;

        const result = await safeJson(res);
        const data: AppVersionData = result.data;
        if (!data) return;

        setVersionData(data);

        if (data.serviceUpdating || data.featureFlags?.ordersInitiate === false) {
          setIsServiceUpdating(true);
          setIsMandatory(false);
          setShowModal(true);
          return;
        }

        if (data.updateRequired || data.forceUpdate || compareVersions(installedVer, data.minVersion) < 0) {
          setIsMandatory(true);
          setShowModal(true);
        } else if (data.updateRecommended || compareVersions(installedVer, data.latestVersion) < 0) {
          const dismissedVersion = sessionStorage.getItem('dismissedUpdateVersion');
          if (dismissedVersion !== data.latestVersion) {
            setIsMandatory(false);
            setShowModal(true);
          }
        }
      } catch {
        // Offline handled by OfflineBanner
      }
    };

    checkVersion();
  }, []);

  if (!showModal) return null;

  if (isServiceUpdating) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        data-blocks-fab="true"
        aria-labelledby="service-updating-title"
        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      >
        <div className="bg-[#FAF8F5] border border-[#E8E5DF] rounded-2xl max-w-sm w-full p-6 text-center shadow-2xl space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#C6A15B]/15 text-[#7B1E2B] flex items-center justify-center border border-[#C6A15B]/30">
            <RefreshCw size={26} className="animate-spin" />
          </div>
          <h3 id="service-updating-title" className="font-serif text-xl font-bold text-[#1A1A1A]">
            Service Updating
          </h3>
          <p className="text-xs sm:text-sm text-[#6B7280] leading-relaxed">
            Our atelier servers are finishing a brief upgrade. Browsing remains available, and checkout will be ready momentarily.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full py-3 px-4 bg-[#7B1E2B] hover:bg-[#621721] text-white font-semibold text-xs uppercase tracking-wider rounded-xl shadow-sm transition-all min-h-[44px]"
          >
            Refresh Now
          </button>
          <button
            type="button"
            onClick={() => setShowModal(false)}
            className="w-full py-2 text-xs text-[#6B7280] hover:text-[#1A1A1A] font-semibold uppercase tracking-wider"
          >
            Continue Browsing
          </button>
        </div>
      </div>
    );
  }

  if (!versionData) return null;

  const storeUrl = nativeApp.getPlatform() === 'ios'
    ? versionData.appStoreUrl
    : versionData.playStoreUrl;

  const handleUpdate = () => {
    window.open(storeUrl, '_system');
  };

  const handleDismiss = () => {
    if (isMandatory) return;
    sessionStorage.setItem('dismissedUpdateVersion', versionData.latestVersion);
    setShowModal(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      data-blocks-fab="true"
      aria-labelledby="app-update-title"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
    >
      <div className="bg-[#FAF8F5] border border-[#E8E5DF] rounded-2xl max-w-sm w-full p-6 text-center shadow-2xl relative overflow-hidden">
        <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-[#7E1D2D]/10 text-[#7E1D2D] flex items-center justify-center border border-[#7E1D2D]/20">
          {isMandatory ? (
            <AlertCircle size={28} className="text-[#7E1D2D]" />
          ) : (
            <Sparkles size={28} className="text-[#D4AF37]" />
          )}
        </div>

        <h3 id="app-update-title" className="font-serif text-xl font-bold text-[#1A1A1A] tracking-tight mb-2">
          {isMandatory ? 'Update Needed' : versionData.title}
        </h3>

        <p className="text-sm text-[#6B7280] leading-relaxed mb-4">
          {isMandatory
            ? 'Please update Sakshi Clothing to continue using checkout and account features safely.'
            : versionData.message}
        </p>

        {versionData.releaseNotes && (
          <div className="bg-white/80 border border-[#E8E5DF] rounded-xl p-3 text-xs text-left text-[#4A4A4A] mb-5">
            <span className="font-semibold text-[#1A1A1A] block mb-1">What's New in v{versionData.latestVersion}:</span>
            {versionData.releaseNotes}
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleUpdate}
            className="w-full py-3 px-4 bg-[#7E1D2D] hover:bg-[#681724] text-white font-medium text-sm rounded-xl shadow-md flex items-center justify-center gap-2 tracking-wide transition-all active:scale-[0.98] min-h-[44px]"
          >
            <Download size={16} />
            Update on {nativeApp.getPlatform() === 'ios' ? 'App Store' : 'Google Play'}
          </button>

          {!isMandatory && (
            <button
              type="button"
              onClick={handleDismiss}
              className="w-full py-2.5 text-xs text-[#6B7280] hover:text-[#1A1A1A] tracking-wider uppercase font-semibold transition-colors min-h-[44px]"
            >
              Remind Me Later
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default VersionUpdateModal;
