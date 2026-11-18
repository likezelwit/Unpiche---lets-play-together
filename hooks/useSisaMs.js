'use client';
import { useEffect, useState } from 'react';

// Hitung mundur lokal dari `sisaMs` yang dikirim server (bebas dari selisih jam perangkat).
// `versi` = penanda state baru (gameState._n) supaya timer dimulai ulang tiap pesan masuk.
export function useSisaMs(sisaMs, versi) {
  const [sisa, setSisa] = useState(sisaMs ?? 0);
  useEffect(() => {
    if (sisaMs == null) return;
    const akhir = performance.now() + sisaMs;
    setSisa(sisaMs);
    const t = setInterval(() => setSisa(Math.max(0, akhir - performance.now())), 100);
    return () => clearInterval(t);
  }, [sisaMs, versi]);
  return sisa;
}
