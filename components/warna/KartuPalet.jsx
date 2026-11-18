'use client';
// components/warna/KartuPalet.jsx — Pilihan palet untuk Cocokkan Warna: LATAR kartu menampilkan
// warna-warna paletnya (klasik → warna klasik, gelato → warna gelato, dst) sesuai revisi.
import { warnaPalet, LABEL_PALET } from '@/engine/warna.js';

export default function KartuPalet({ kunci, aktif, onPilih }) {
  const warna = warnaPalet(kunci).slice(0, 5);
  return (
    <button onClick={onPilih} aria-pressed={aktif}
      className={`overflow-hidden rounded-xl border-4 border-[#1A1033] bg-white text-left shadow-[3px_3px_0_#1A1033] transition active:translate-x-[2px] active:translate-y-[2px] ${aktif ? 'ring-4 ring-[#1A1033]' : 'opacity-80'}`}>
      <div className="flex h-9">
        {warna.map((c) => <div key={c.hex} style={{ background: c.hex }} className="flex-1" aria-hidden />)}
      </div>
      <p className="px-2 py-1 text-sm font-black">{LABEL_PALET[kunci] ?? kunci}</p>
    </button>
  );
}
