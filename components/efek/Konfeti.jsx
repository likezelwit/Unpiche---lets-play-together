'use client';
// Hujan konfeti (CSS saja). Dirender sekali saat muncul.
import { useMemo } from 'react';
const WARNA = ['#FFE14D', '#FF5CA8', '#2EE6A6', '#5B2EFF', '#FF8A3D', '#4FC3F7'];
export default function Konfeti({ jumlah = 46 }) {
  const potong = useMemo(() => Array.from({ length: jumlah }, (_, i) => ({
    kiri: Math.random() * 100, dx: (Math.random() - 0.5) * 160, d: 2.6 + Math.random() * 2.4, t: Math.random() * 1.2,
    w: 8 + Math.random() * 8, warna: WARNA[i % WARNA.length], bulat: i % 3 === 0,
  })), [jumlah]);
  return (
    <div aria-hidden>
      {potong.map((p, i) => (
        <span key={i} className="konfeti" style={{ left: `${p.kiri}%`, width: p.w, height: p.w * (p.bulat ? 1 : 1.6), background: p.warna, borderRadius: p.bulat ? '50%' : 2, border: '2px solid #1A1033', '--dx': `${p.dx}px`, '--d': `${p.d}s`, '--t': `${p.t}s` }} />
      ))}
    </div>
  );
}
