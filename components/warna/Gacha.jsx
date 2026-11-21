'use client';
// "Gacha" warna: layar berganti warna dari palet makin lama makin lambat, lalu berhenti di warna target.
import { useEffect, useState } from 'react';
import { putarSuara, getar } from '@/lib/efek';
import { warnaTeks } from '@/engine/warna.js';

export default function Gacha({ palet, target, onSelesai }) {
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
        tt = setTimeout(() => onSelesai?.(), 700);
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
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-3xl border-4 border-[#1A1033] text-center transition-colors duration-75" style={{ background: c.hex, color: warnaTeks(c.hex) }}>
      <p className="text-xl font-black">{akhir ? '✨ Warna terpilih!' : '🎰 Mengacak warna…'}</p>
      <div key={akhir ? 'a' : 'b'} className={`px-4 text-5xl font-black leading-tight ${akhir ? 'anim-pop' : ''}`}>{c.nama}</div>
      <p className="font-black opacity-80">{akhir ? c.hex : ' '}</p>
    </div>
  );
}
