import React, { useState, useEffect } from 'react';
import { store } from '../../services/store';
import { ToastNotification } from '../../types';
import { Bell, AlertTriangle, CheckCircle2, Info, X, Trash2, Radio } from 'lucide-react';

export const NotificationDrawer: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [lastSeenId, setLastSeenId] = useState<string>('');

  useEffect(() => {
    const sync = () => {
      const items = store.getToasts();
      setToasts(items);
      // Count items newer than lastSeenId
      if (items.length > 0) {
        if (!lastSeenId) {
          setUnreadCount(items.length);
        } else {
          const idx = items.findIndex((i) => i.id === lastSeenId);
          setUnreadCount(idx === -1 ? items.length : idx);
        }
      } else {
        setUnreadCount(0);
      }
    };

    sync();
    const unsubscribe = store.subscribe(sync);
    return () => unsubscribe();
  }, [lastSeenId]);

  const handleOpen = () => {
    setIsOpen(true);
    if (toasts.length > 0) {
      setLastSeenId(toasts[0].id);
      setUnreadCount(0);
    }
  };

  const handleClearAll = () => {
    toasts.forEach((t) => store.removeToast(t.id));
    setToasts([]);
    setUnreadCount(0);
  };

  return (
    <>
      {/* Header Bell Button */}
      <button
        onClick={handleOpen}
        className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all border border-transparent hover:border-slate-200"
        title="Real-Time Firestore Live Notifications"
      >
        <Bell className="w-5 h-5 text-slate-700" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-rose-600 text-white font-extrabold text-[10px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-md animate-bounce">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Slide-over Drawer / Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex justify-end transition-opacity">
          <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col border-l border-slate-200 animate-slide-left">
            {/* Drawer Header */}
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-teal-500/20 text-teal-400 border border-teal-500/30">
                  <Radio className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-white">Live Real-Time Alerts</h3>
                  <p className="text-[11px] text-teal-300 font-mono">Firestore Cloud Broadcast System</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Sub-bar */}
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>{toasts.length} Total Alerts Logged</span>
              {toasts.length > 0 && (
                <button
                  onClick={handleClearAll}
                  className="text-rose-600 hover:text-rose-800 flex items-center gap-1 text-[11px] font-bold"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear All
                </button>
              )}
            </div>

            {/* Notification List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {toasts.length === 0 ? (
                <div className="text-center py-16 text-slate-400 space-y-3">
                  <Bell className="w-12 h-12 mx-auto text-slate-300" />
                  <p className="text-xs font-medium">No active real-time notifications.</p>
                  <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                    When doctors prescribe medicines, lab techs release reports, or staff issue urgent medical notes, live alerts will appear here across all connected devices.
                  </p>
                </div>
              ) : (
                toasts.map((toast, idx) => {
                  const isSuccess = toast.type === 'success';
                  const isWarning = toast.type === 'warning';

                  return (
                    <div
                      key={`${toast.id}-${idx}`}
                      className={`p-3.5 rounded-2xl border shadow-xs transition-all relative ${
                        isSuccess
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                          : isWarning
                          ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                          : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {isSuccess ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          ) : isWarning ? (
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                          ) : (
                            <Info className="w-4 h-4 text-teal-600 shrink-0" />
                          )}
                          <h4 className="text-xs font-bold uppercase tracking-wider">{toast.title}</h4>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono shrink-0">{toast.timestamp}</span>
                      </div>

                      <p className="text-xs mt-1.5 text-slate-700 leading-relaxed font-medium">{toast.message}</p>

                      <div className="mt-2.5 flex items-center justify-between border-t border-slate-200/60 pt-2">
                        {toast.department ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200/80 text-slate-700">
                            Dept: {toast.department}
                          </span>
                        ) : (
                          <span />
                        )}

                        <button
                          onClick={() => store.removeToast(toast.id)}
                          className="text-[10px] text-slate-400 hover:text-rose-600 font-bold transition-colors"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Drawer Footer */}
            <div className="p-3 bg-slate-100 border-t border-slate-200 text-center text-[10px] text-slate-500 font-mono">
              ⚡ Powered by Firestore Real-Time Cloud Sync
            </div>
          </div>
        </div>
      )}
    </>
  );
};
