'use client';
import { useEffect, useState } from 'react';
/** Angka yang menghitung naik dari `dari` ke `ke`. */
export default function AngkaNaik({ dari = 0, ke, ms = 900, tunda = 0 }) {
  const [n, setN] = useState(dari);
  useEffect(() => {
    let raf, mulai;
    const t = setTimeout(() => {
      const langkah = (ts) => { mulai = mulai ?? ts; const p = Math.min(1, (ts - mulai) / ms); setN(Math.round(dari + (ke - dari) * (1 - (1 - p) ** 3))); if (p < 1) raf = requestAnimationFrame(langkah); };
      raf = requestAnimationFrame(langkah);
    }, tunda);
    return () => { clearTimeout(t); cancelAnimationFrame(raf); };
  }, [dari, ke, ms, tunda]);
  return <span className="tabular-nums">{n}</span>;
}
