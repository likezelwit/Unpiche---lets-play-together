'use client';
// components/warna/GachaTeks.jsx — Gacha untuk target berbentuk teks (mis. Cari Barangnya!):
// layar berganti-ganti teks makin lama makin lambat, lalu berhenti di target sungguhan. Baru setelah itu timer jalan.
import { useEffect, useState } from 'react';
import { putarSuara, getar } from '@/lib/efek';

export default function GachaTeks({ kandidat, target, onSelesai }) {
  const [teks, setTeks] = useState('Mengocok target…');
  const [akhir, setAkhir] = useState(false);

  useEffect(() => {
    const loopSpin = putarSuara('spinningSlots', { volume: 0.65, loop: true });
    let langkah = 0, tt;
    const jalan = () => {
      if (langkah === 13) { putarSuara('inhale', { volume: 0.55 }); }
      if (langkah >= 16) {
        loopSpin.stop();
        setAkhir(true);
        setTeks(target);
        putarSuara('ding', { volume: 0.85 });
        getar([60, 40, 100]);
        tt = setTimeout(() => onSelesai?.(), 900);
        return;
      }
      setTeks(kandidat[Math.floor(Math.random() * kandidat.length)] ?? '…');
      tt = setTimeout(jalan, 80 + langkah * langkah * 0.55);
      langkah++;
    };
    jalan();
    return () => { loopSpin.stop(); clearTimeout(tt); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
      <div
        className={`relative w-full overflow-hidden rounded-3xl border px-6 py-9 shadow-[0_20px_50px_-14px_rgba(0,0,0,0.45)] transition ${
          akhir
            ? 'anim-pop border-emerald-300/60 bg-gradient-to-b from-white to-emerald-50 text-slate-900'
            : 'border-white/20 bg-white/10 text-white backdrop-blur-md'
        }`}
      >
        <span
          className={`mb-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider ${
            akhir ? 'bg-emerald-500 text-white' : 'bg-white/15 text-emerald-200'
          }`}
        >
          {akhir ? '🎯 Target Terpilih' : '📡 Radar Mengacak Target'}
        </span>
        <p className="break-words font-display text-3xl font-extrabold leading-tight sm:text-4xl">{teks}</p>
      </div>
      <p className="text-sm font-extrabold text-white/85">
        {akhir ? 'Cepat cari bendanya sekarang!' : 'Siapkan kamera & matamu…'}
      </p>
    </div>
  );
}
