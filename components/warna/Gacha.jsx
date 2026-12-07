'use client';
// "Gacha" warna layar penuh: seluruh layar berganti warna dari palet makin lama makin lambat, lalu berhenti di warna target.
import { useEffect, useState } from 'react';
import { putarSuara, getar } from '@/lib/efek';
import { warnaTeks } from '@/engine/warna.js';

export default function Gacha({ palet, target, sub, onSelesai }) {
  const [i, setI] = useState(0);
  const [akhir, setAkhir] = useState(false);

  useEffect(() => {
    const loopSpin = putarSuara('spinningSlots', { volume: 0.65, loop: true });
    let langkah = 0, tt;
    const jalan = () => {
      if (langkah === 21) { putarSuara('inhale', { volume: 0.55 }); }
      if (langkah >= 24) {
        loopSpin.stop();
        setAkhir(true);
        putarSuara('ding', { volume: 0.85 });
        getar([60, 40, 100]);
        tt = setTimeout(() => onSelesai?.(), 950);
        return;
      }
      setI(Math.floor(Math.random() * palet.length));
      tt = setTimeout(jalan, 70 + langkah * langkah * 0.35);
      langkah++;
    };
    jalan();
    return () => { loopSpin.stop(); clearTimeout(tt); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const c = akhir ? target : palet[i] ?? target;
  const fg = warnaTeks(c.hex);

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-between overflow-hidden px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] text-center transition-colors duration-75"
      style={{ background: c.hex, color: fg }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{ background: 'radial-gradient(circle at 50% 35%, #ffffff, transparent 68%)' }}
      />

      <div className="relative z-10 flex w-full items-center justify-end pl-14">
        {sub && (
          <span className="rounded-2xl bg-black/25 px-4 py-2 text-sm font-extrabold text-white backdrop-blur-md">
            {sub}
          </span>
        )}
      </div>

      <div className="relative z-10 flex flex-col items-center gap-4">
        <span className="rounded-full bg-black/25 px-5 py-2 text-sm font-extrabold uppercase tracking-widest text-white backdrop-blur-md">
          {akhir ? '✨ Warna Target Terkunci!' : '🎰 Mengacak Warna…'}
        </span>
        <div
          key={akhir ? 'a' : 'b'}
          className={`px-4 font-display text-5xl font-black leading-tight tracking-tight drop-shadow-sm sm:text-6xl ${akhir ? 'anim-pop' : ''}`}
        >
          {c.nama}
        </div>
        <span className="rounded-2xl bg-black/20 px-4 py-1.5 font-mono text-base font-black tracking-wider text-white backdrop-blur-sm">
          {akhir ? c.hex : '••••••'}
        </span>
      </div>

      <div className="relative z-10 pb-2">
        <p className="rounded-2xl bg-black/20 px-4 py-2 text-sm font-bold text-white backdrop-blur-sm">
          {akhir ? '⏳ Bersiap berburu, timer segera turun!' : 'Siap-siap berlari mencari warna ini…'}
        </p>
      </div>
    </div>
  );
}
