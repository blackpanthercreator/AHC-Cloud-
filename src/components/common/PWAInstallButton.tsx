import React, { useState, useEffect } from 'react';
import { Download, WifiOff, RefreshCw } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { store } from '../../services/store';

export const PWAInstallButton: React.FC<{ variant?: 'light' | 'dark' }> = ({ variant = 'light' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition-all cursor-pointer active:scale-95"
        title="Install AHC Cloud for offline desktop & mobile access"
      >
        <Download className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
            variant === 'dark'
              ? 'border-teal-500/40 bg-teal-500/15 text-teal-200 hover:bg-teal-500/25'
              : 'border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100'
          }`}
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Install App</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-6 shadow-2xl text-slate-800 dark:text-slate-100">
              <h3 className="text-base font-black">Install AHC Cloud on iPhone / iPad</h3>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                1. Tap the <strong>Share</strong> button in the Safari toolbar.<br />
                2. Scroll down and tap <strong>Add to Home Screen</strong> to enable offline access.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-xl bg-teal-600 hover:bg-teal-500 py-2.5 text-xs font-bold text-white transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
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
