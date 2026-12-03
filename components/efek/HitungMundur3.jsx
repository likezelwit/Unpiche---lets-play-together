'use client';
// Hitung mundur 3 · 2 · 1 · GAS! layar penuh modern dengan suara & getar.
import { useEffect, useState } from 'react';
import VisualGame from '@/components/ui/VisualGame';
import { putarSuara, getar } from '@/lib/efek';

export default function HitungMundur3({ warna = '#2563EB', judul, gambar, gameId, onSelesai, detik = 3 }) {
  const [n, setN] = useState(detik);
  const bg = warna === '#5B2EFF' ? '#2563EB' : warna;
  useEffect(() => {
    if (n > 0) {
      const k = n >= 3 ? 'tick' : n === 2 ? 'tick2' : 'tick3';
      putarSuara(k, { volume: 0.75 });
      getar(25);
    } else {
      putarSuara('introJingle', { volume: 0.85 });
      getar([60, 40, 90]);
    }
    const t = setTimeout(() => (n > 0 ? setN(n - 1) : onSelesai?.()), n > 0 ? 900 : 650);
    return () => clearTimeout(t);
  }, [n]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      className="fixed inset-0 z-40 grid place-items-center text-white"
      style={{ background: `linear-gradient(155deg, ${bg} 0%, #1E293B 100%)` }}
      aria-live="assertive"
    >
      <div className="absolute inset-0 opacity-25" style={{ background: 'radial-gradient(circle at center, #fff 0, transparent 65%)' }} />
      <div className="relative flex flex-col items-center gap-4 text-center">
        {(gambar || gameId) && (
          <div className="aspect-[4/3] w-40 overflow-hidden rounded-3xl border-4 border-white/80 bg-white shadow-2xl">
            <VisualGame id={gameId} gambar={gambar} nama={judul || 'Game'} eager />
          </div>
        )}
        {judul && <p className="font-display px-6 text-2xl font-extrabold drop-shadow">{judul}</p>}
        <div key={n} className="font-display anim-pop text-[9rem] font-extrabold leading-none drop-shadow-lg sm:text-[11rem]">
          {n > 0 ? n : 'GAS!'}
        </div>
        <div className="flex gap-2.5" aria-hidden>
          {Array.from({ length: detik }, (_, i) => (
            <span key={i} className={`h-3 w-10 rounded-full transition-colors ${i >= n ? 'bg-amber-400 shadow-md' : 'bg-white/30'}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
