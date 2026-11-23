'use client';
// Hitung mundur 3 · 2 · 1 · GAS! layar penuh dengan suara & getar. Dipakai di awal setiap permainan 1 HP.
import { useEffect, useState } from 'react';
import VisualGame from '@/components/ui/VisualGame';
import { putarSuara, getar } from '@/lib/efek';

export default function HitungMundur3({ warna = '#5B2EFF', judul, gambar, gameId, onSelesai, detik = 3 }) {
  const [n, setN] = useState(detik);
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
    <div className="fixed inset-0 z-40 grid place-items-center text-white" style={{ background: warna }} aria-live="assertive">
      <div className="absolute inset-0 opacity-20" style={{ background: 'radial-gradient(circle at center, #fff 0, transparent 60%)' }} />
      <div className="relative flex flex-col items-center gap-4 text-center">
        {(gambar || gameId) && (
          <div className="aspect-[4/3] w-40 overflow-hidden rounded-2xl border-4 border-[#1A1033] bg-white shadow-[5px_5px_0_#1A1033]">
            <VisualGame id={gameId} gambar={gambar} nama={judul || 'Game'} eager />
          </div>
        )}
        {judul && <p className="px-6 text-2xl font-black [text-shadow:0_3px_0_#1A1033]">{judul}</p>}
        <div key={n} className="anim-pop text-[11rem] font-black leading-none [text-shadow:0_8px_0_#1A1033]">{n > 0 ? n : 'GAS!'}</div>
        <div className="flex gap-3" aria-hidden>{Array.from({ length: detik }, (_, i) => <span key={i} className={`h-4 w-10 rounded-full border-4 border-[#1A1033] ${i >= n ? 'bg-[#FFE14D]' : 'bg-white/30'}`} />)}</div>
      </div>
    </div>
  );
}
