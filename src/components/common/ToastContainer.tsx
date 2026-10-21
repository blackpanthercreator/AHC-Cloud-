import React, { useEffect, useState } from 'react';
import { store } from '../../services/store';
import { ToastNotification } from '../../types';
import { Bell, CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  useEffect(() => {
    const syncToasts = () => {
      setToasts(store.getToasts());
    };
    syncToasts();
    const unsubscribe = store.subscribe(syncToasts);
    return () => unsubscribe();
  }, []);

  if (toasts.length === 0) return null;

  // Display top 3 active toasts
  const activeToasts = toasts.slice(0, 3);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {activeToasts.map((toast, idx) => {
        const isSuccess = toast.type === 'success';
        const isWarning = toast.type === 'warning';

        return (
          <div
            key={`${toast.id}-${idx}`}
            className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl shadow-xl border backdrop-blur-md transition-all duration-300 animate-slide-up ${
              isSuccess
                ? 'bg-emerald-900/95 border-emerald-700 text-emerald-50'
                : isWarning
                ? 'bg-amber-900/95 border-amber-700 text-amber-50'
                : 'bg-slate-900/95 border-slate-700 text-slate-100'
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {isSuccess ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              ) : isWarning ? (
                <AlertTriangle className="w-5 h-5 text-amber-400" />
              ) : (
                <Bell className="w-5 h-5 text-cyan-400" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  {toast.title}
                </h4>
                <span className="text-[10px] opacity-75 font-mono">{toast.timestamp}</span>
              </div>
              <p className="text-xs mt-1 text-slate-300 leading-snug">{toast.message}</p>
              {toast.department && (
                <span className="inline-block mt-1.5 text-[9px] px-2 py-0.5 rounded font-semibold bg-white/10 text-white">
                  Dept: {toast.department}
                </span>
              )}
            </div>
            <button
              onClick={() => store.removeToast(toast.id)}
              className="text-slate-400 hover:text-white transition-colors shrink-0"
              title="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
