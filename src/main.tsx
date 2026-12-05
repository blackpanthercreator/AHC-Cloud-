import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

let lastSwCheck = 0;

const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    void updateSW(true);
    window.dispatchEvent(new CustomEvent('ahc_pwa_updated'));
  },
  onOfflineReady() {
    window.dispatchEvent(new CustomEvent('ahc_pwa_offline_ready'));
  },
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;

    const checkForUpdates = () => {
      const now = Date.now();
      if (now - lastSwCheck < 15000) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      lastSwCheck = now;
      registration.update().catch(() => {
        // Ignore transient offline update check errors
      });
    };

    window.addEventListener('online', checkForUpdates);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        checkForUpdates();
      }
    });
    window.setInterval(checkForUpdates, 60 * 60 * 1000);
  },
  onRegisterError(error) {
    console.warn('[PWA] Service Worker registration notice:', error);
  },
});

if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    window.dispatchEvent(new CustomEvent('ahc_pwa_updated'));
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
