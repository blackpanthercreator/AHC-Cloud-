import React, { useState, useEffect } from 'react';
import {
  Download,
  WifiOff,
  RefreshCw,
  CheckCircle2,
  Smartphone,
  Monitor,
  X,
  HardDriveDownload,
} from 'lucide-react';
import { usePWAInstall, OfflineCacheCheckResult } from '../../hooks/usePWAInstall';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { store } from '../../services/store';

interface PWAInstallButtonProps {
  variant?: 'light' | 'dark' | 'outline';
  alwaysVisible?: boolean;
  label?: string;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'light',
  alwaysVisible = false,
  label = 'Download Offline App',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install, syncOfflineCache } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const [showOfflineModal, setShowOfflineModal] = useState(false);
  const [isSyncingCache, setIsSyncingCache] = useState(false);
  const [cacheInfo, setCacheInfo] = useState<OfflineCacheCheckResult | null>(null);

  const handleOpenOfflineInstaller = async () => {
    // If browser native install prompt is available, launch it directly!
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        store.addToast(
          'Offline App Installed',
          'AHC Cloud has been installed to your device for permanent offline access.',
          'success'
        );
        return;
      }
    }

    // Otherwise verify & warm offline cache and show permanent offline guide modal
    setIsSyncingCache(true);
    setShowOfflineModal(true);
    const result = await syncOfflineCache();
    setCacheInfo(result);
    setIsSyncingCache(false);
  };

  const handleSyncCacheNow = async () => {
    setIsSyncingCache(true);
    const result = await syncOfflineCache();
    setCacheInfo(result);
    setIsSyncingCache(false);
    store.addToast(
      'Offline Version Verified',
      result.cachedFilesCount > 0
        ? `${result.cachedFilesCount} app resources cached locally for offline mode.`
        : 'Offline bundle check complete.',
      'success'
    );
  };

  if (!alwaysVisible) {
    if (isInstalled) return null;
    if (!isInstallable && !isIOS) return null;
  }

  const buttonClasses =
    variant === 'outline'
      ? `inline-flex items-center justify-center gap-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/50 hover:bg-teal-100 dark:hover:bg-teal-900/60 px-4 py-2.5 text-xs font-bold text-teal-800 dark:text-teal-200 transition-all cursor-pointer active:scale-[0.99] ${className}`
      : variant === 'dark'
      ? `flex items-center gap-1.5 rounded-xl border border-teal-500/40 bg-teal-500/15 text-teal-200 hover:bg-teal-500/25 px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${className}`
      : `flex items-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition-all cursor-pointer active:scale-95 ${className}`;

  const displayLabel = isInstalled ? 'Offline App Ready' : label;

  return (
    <>
      <button
        type="button"
        onClick={handleOpenOfflineInstaller}
        className={buttonClasses}
        title={
          isInstalled
            ? 'AHC Cloud is installed offline — click to verify offline cache'
            : 'Download & install AHC Cloud for permanent offline access'
        }
      >
        {isInstalled ? (
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Download className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{displayLabel}</span>
      </button>

      {showOfflineModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-2xl text-slate-800 dark:text-slate-100 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                  <HardDriveDownload className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-tight">
                    Download Offline Version
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Al-Shaafi Healthcare (AHC Cloud) · Standalone PWA
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowOfflineModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close offline download dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Live Offline Cache Status */}
            <div className="rounded-xl border border-teal-200 dark:border-teal-800/70 bg-teal-50/70 dark:bg-teal-950/40 p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-teal-900 dark:text-teal-200 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  Offline Bundle Status
                </span>
                <span className="font-mono text-[11px] font-bold text-teal-700 dark:text-teal-300">
                  {isSyncingCache
                    ? 'Checking...'
                    : cacheInfo?.cachedFilesCount
                    ? `${cacheInfo.cachedFilesCount} files cached`
                    : cacheInfo?.serviceWorkerActive
                    ? 'Service Worker Active'
                    : isOnline
                    ? 'Local Storage Ready'
                    : 'Offline Ready'}
                </span>
              </div>
              <p className="text-[11px] text-teal-800/90 dark:text-teal-300 leading-relaxed">
                All 6 role portals, local hospital records, portal logout controls, and the Offline AI Hospital Directory are included in this offline package.
              </p>
            </div>

            {/* Install Instructions per Platform */}
            {isInstalled ? (
              <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3.5 text-xs text-emerald-900 dark:text-emerald-200">
                <strong>Installed!</strong> You are currently running the standalone offline version of AHC Cloud on your device.
              </div>
            ) : isIOS ? (
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3.5 space-y-1.5 text-xs">
                <p className="font-bold flex items-center gap-1.5 text-slate-900 dark:text-white">
                  <Smartphone className="w-4 h-4 text-teal-600" />
                  Install on iPhone / iPad (Safari)
                </p>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.
                  <br />
                  2. Scroll down and tap <strong>Add to Home Screen</strong> to save AHC Cloud permanently for offline use.
                </p>
              </div>
            ) : (
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-3.5 space-y-1.5 text-xs">
                <p className="font-bold flex items-center gap-1.5 text-slate-900 dark:text-white">
                  <Monitor className="w-4 h-4 text-teal-600" />
                  Save Permanently to Desktop or Mobile
                </p>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  1. In Chrome or Edge, click the <strong>Install App</strong> icon in the address bar (or open browser menu <strong>⋮ → Cast, save, and share / Apps → Install AHC Cloud</strong>).
                  <br />
                  2. On Android Chrome, tap <strong>⋮ → Install app</strong> or <strong>Add to Home screen</strong>.
                </p>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              {isInstallable && !isInstalled && (
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await install();
                    if (ok) setShowOfflineModal(false);
                  }}
                  className="flex-1 rounded-xl bg-teal-700 hover:bg-teal-600 py-2.5 px-4 text-xs font-bold text-white transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Install Now</span>
                </button>
              )}
              <button
                type="button"
                disabled={isSyncingCache}
                onClick={handleSyncCacheNow}
                className={`flex-1 rounded-xl disabled:opacity-60 py-2.5 px-4 text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                  isInstallable && !isInstalled
                    ? 'bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800'
                    : 'bg-teal-700 hover:bg-teal-600 text-white'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingCache ? 'animate-spin' : ''}`} />
                <span>{isSyncingCache ? 'Syncing...' : 'Sync Offline Cache'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowOfflineModal(false)}
                className="rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 py-2.5 px-4 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [pendingCount, setPendingCount] = useState(() => store.getPendingOfflineSyncCount());

  useEffect(() => {
    const refreshCount = () => setPendingCount(store.getPendingOfflineSyncCount());
    refreshCount();
    const unsub = store.subscribe(refreshCount);
    return () => unsub();
  }, [isOnline]);

  if (isOnline && pendingCount === 0) return null;

  if (!isOnline) {
    return (
      <div className="fixed bottom-20 left-3 sm:left-4 z-40 max-w-[calc(100vw-88px)] flex items-center gap-2 rounded-xl bg-amber-600/95 backdrop-blur-md border border-amber-400/50 px-3 py-2 text-[11px] sm:text-xs font-bold text-white shadow-xl">
        <WifiOff className="w-3.5 h-3.5 shrink-0 animate-pulse" />
        <span className="truncate sm:whitespace-normal">
          Offline Mode — Saved locally{pendingCount > 0 ? ` (${pendingCount})` : ''}
        </span>
      </div>
    );
  }

  return (
    <div className="fixed bottom-20 left-3 sm:left-4 z-40 max-w-[calc(100vw-88px)] flex items-center gap-2 rounded-xl bg-teal-700/95 backdrop-blur-md border border-teal-400/40 px-3 py-2 text-[11px] sm:text-xs font-bold text-white shadow-xl">
      <RefreshCw className="w-3.5 h-3.5 shrink-0 animate-spin" />
      <span className="truncate">Syncing {pendingCount} offline update{pendingCount > 1 ? 's' : ''}...</span>
    </div>
  );
};
