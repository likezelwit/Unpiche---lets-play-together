'use client';
import { useEffect, useRef, useState } from 'react';
import { getar } from '@/lib/efek';

// Hitung mundur lokal dari `sisaMs` yang dikirim server (bebas dari selisih jam perangkat).
// `versi` = penanda state baru (gameState._n) supaya timer dimulai ulang tiap pesan masuk.
// BARU: perangkat bergetar di detik-detik terakhir (5…1) dan saat waktu habis.
export function useSisaMs(sisaMs, versi) {
  const [sisa, setSisa] = useState(sisaMs ?? 0);
  const detikTerakhir = useRef(null);
  useEffect(() => {
    if (sisaMs == null) return;
    const akhir = performance.now() + sisaMs;
    detikTerakhir.current = Math.ceil(sisaMs / 1000);
    setSisa(sisaMs);
    const t = setInterval(() => {
      const kini = Math.max(0, akhir - performance.now());
      const d = Math.ceil(kini / 1000);
      if (d !== detikTerakhir.current) {
        detikTerakhir.current = d;
        if (d > 0 && d <= 5) getar(d === 1 ? 120 : 45);
        if (kini <= 0) getar([150, 60, 150]);
      }
      setSisa(kini);
    }, 100);
    return () => clearInterval(t);
  }, [sisaMs, versi]);
  return sisa;
}
