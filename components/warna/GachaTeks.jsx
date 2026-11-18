'use client';
// components/warna/GachaTeks.jsx — Gacha untuk target berbentuk teks (mis. Cari Barangnya!):
// layar berganti-ganti teks makin lama makin lambat, lalu berhenti di target sungguhan. Baru setelah itu timer jalan.
import { useEffect, useState } from 'react';
import { nada, getar } from '@/lib/efek';

export default function GachaTeks({ kandidat, target, onSelesai }) {
  const [teks, setTeks] = useState('🎰 Mengocok target…');
  const [akhir, setAkhir] = useState(false);
  useEffect(() => {
    let langkah = 0, tt;
    const jalan = () => {
      if (langkah >= 16) {
        setAkhir(true); setTeks(target);
        nada(784, 260, 'triangle', 0.25); getar([60, 40, 100]);
        tt = setTimeout(() => onSelesai?.(), 900);
        return;
      }
      setTeks(kandidat[Math.floor(Math.random() * kandidat.length)] ?? '…');
      nada(300 + langkah * 20, 55, 'square', 0.06);
      tt = setTimeout(jalan, 80 + langkah * langkah * 0.55);
      langkah++;
    };
    jalan();
    return () => clearTimeout(tt);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
      <div className={`w-full rounded-3xl border-4 border-[#1A1033] bg-white p-8 shadow-[5px_5px_0_#1A1033] ${akhir ? 'anim-pop' : ''}`}>
        <p className="break-words text-4xl font-black leading-tight">{teks}</p>
      </div>
      <p className="font-black">{akhir ? '🎯 Target terpilih! Siap-siap…' : '🎰 Mengocok target…'}</p>
    </div>
  );
}
