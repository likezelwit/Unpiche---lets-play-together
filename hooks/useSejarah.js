'use client';
// hooks/useSejarah.js — Layar aplikasi terhubung ke riwayat browser: tombol back di HP
// kembali ke MENU (layar awal), bukan keluar dari aplikasi/web.
// Cara kerja: tiap pindah layar mendorong 1 entri riwayat; popstate (back) selalu menampilkan layar awal,
// dan sisa entri riwayat otomatis dibersihkan supaya back berikutnya benar-benar keluar.
import { useCallback, useEffect, useRef, useState } from 'react';

export function useSejarah(awal) {
  const [layar, setLayarState] = useState(awal);
  const kedalaman = useRef(0); // jumlah entri riwayat yang kami dorong di atas entri awal

  const ke = useCallback((l) => {
    kedalaman.current += 1;
    try { history.pushState({ unpiche: kedalaman.current }, ''); } catch {}
    setLayarState(l);
  }, []);

  // Kembali ke layar awal lewat tombol di aplikasi (bukan tombol back HP)
  const pulang = useCallback(() => {
    const d = kedalaman.current;
    kedalaman.current = 0;
    if (d > 0) { try { history.go(-d); return; } catch {} }
    setLayarState(awal);
  }, [awal]);

  useEffect(() => {
    const saatPop = () => {
      if (kedalaman.current > 0) {
        kedalaman.current -= 1;
        setLayarState(awal); // back dari dalam game/atur → selalu ke menu
        if (kedalaman.current > 0) {
          // bersihkan sisa entri riwayat agar back berikutnya keluar aplikasi, bukan bolak-balik
          const sisa = kedalaman.current;
          kedalaman.current = 0;
          try { history.go(-sisa); } catch {}
        }
      }
    };
    window.addEventListener('popstate', saatPop);
    return () => window.removeEventListener('popstate', saatPop);
  }, [awal]);

  return { layar, ke, pulang };
}
