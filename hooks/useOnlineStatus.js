'use client';
// hooks/useOnlineStatus.js — Deteksi koneksi internet, kesiapan cache offline Service Worker, & lingkungan APK Median.
import { useEffect, useState } from 'react';

export function cekOnline() {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

export function cekMedianApp() {
  if (typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.()) return true;
  if (typeof navigator === 'undefined') return false;
  return /gonative|median/i.test(navigator.userAgent || '');
}

export function useOnlineStatus() {
  // Mulai true saat SSR untuk menghindari hydration mismatch, lalu sinkronkan di client
  const [isOnline, setIsOnline] = useState(true);
  const [swSiap, setSwSiap] = useState(false);
  const [isMedianApp, setIsMedianApp] = useState(false);

  useEffect(() => {
    const segarkan = () => setIsOnline(cekOnline());
    segarkan();
    setIsMedianApp(cekMedianApp());

    const cekCacheSW = async () => {
      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg?.active || navigator.serviceWorker.controller) {
            setSwSiap(true);
            return;
          }
        }
        if (typeof caches !== 'undefined') {
          const keys = await caches.keys();
          if (keys.length > 0) setSwSiap(true);
        }
      } catch {}
    };
    cekCacheSW();

    const onFocus = () => {
      segarkan();
      cekCacheSW();
    };
    const onVis = () => {
      if (document.visibilityState === 'visible') onFocus();
    };
    const onCtrlChange = () => setSwSiap(true);

    window.addEventListener('online', segarkan);
    window.addEventListener('offline', segarkan);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVis);
    navigator.serviceWorker?.addEventListener?.('controllerchange', onCtrlChange);

    return () => {
      window.removeEventListener('online', segarkan);
      window.removeEventListener('offline', segarkan);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
      navigator.serviceWorker?.removeEventListener?.('controllerchange', onCtrlChange);
    };
  }, []);

  return { isOnline, swSiap, isMedianApp };
}
