'use client';
// "Gacha" warna: layar berganti warna dari palet makin lama makin lambat, lalu berhenti di warna target.
// Fix bug: animasi dijalankan ulang tiap `target` berubah (sebelumnya deps [] → tak re-run saat ronde baru).
import { useEffect, useRef, useState } from 'react';
import { nada, getar } from '@/lib/efek';
import { warnaTeks } from '@/engine/warna.js';

export default function Gacha({ palet, target, onSelesai }) {
  const [i, setI] = useState(0);
  const [akhir, setAkhir] = useState(false);
  const selesaiRef = useRef(onSelesai); selesaiRef.current = onSelesai;
  // Kunci unik per target supaya animasi reset tiap ronde baru.
  const kunci = target?.nama + (target?.hex ?? '');
  useEffect(() => {
    let langkah = 0, tt;
    setAkhir(false);
    const jalan = () => {
      if (langkah >= 24) {
        setAkhir(true); nada(784, 260, 'triangle', 0.25); setTimeout(() => nada(1047, 380, 'triangle', 0.25), 140); getar([60, 40, 100]);
        tt = setTimeout(() => selesaiRef.current?.(), 700);
        return;
      }
      setI(Math.floor(Math.random() * palet.length)); nada(300 + langkah * 18, 60, 'square', 0.06);
      tt = setTimeout(jalan, 70 + langkah * langkah * 0.35); langkah++;
    };
    jalan();
    return () => clearTimeout(tt);
  }, [kunci]); // eslint-disable-line react-hooks/exhaustive-deps
  const c = akhir ? target : (palet[i] ?? target);
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-3xl border-4 border-[#1A1033] text-center transition-colors duration-75" style={{ background: c?.hex ?? '#5B2EFF', color: warnaTeks(c?.hex ?? '#5B2EFF') }}>
      <p className="text-xl font-black">{akhir ? '✨ Warna terpilih!' : '🎰 Mengacak warna…'}</p>
      <div key={akhir ? 'a' : kunci + i} className={`px-4 text-5xl font-black leading-tight ${akhir ? 'anim-pop' : ''}`}>{c?.nama ?? ' '}</div>
      <p className="font-black opacity-80">{akhir ? (c?.hex ?? '') : ' '}</p>
    </div>
  );
}
