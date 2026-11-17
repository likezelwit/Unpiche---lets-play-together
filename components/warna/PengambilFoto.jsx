'use client';
// Bidik benda → jepret → lihat kemiripan warna dengan target → kirim. Dipakai mode online & 1 HP.
import { useEffect, useRef, useState } from 'react';
import { useKamera } from '@/hooks/useKamera';
import { kemiripan, SKALA_FOTO, warnaTeks } from '@/engine/warna.js';
import { Tombol } from '@/components/ui';

export function Kotak({ hex, label, kecil }) {
  return (
    <div className="flex flex-1 flex-col items-center gap-1">
      <div style={{ background: hex, color: warnaTeks(hex) }} className={`grid w-full place-items-center rounded-xl border-4 border-[#1A1033] font-black ${kecil ? 'h-14 text-sm' : 'h-20 text-base'}`}>{hex}</div>
      <span className="text-sm font-black">{label}</span>
    </div>
  );
}

export default function PengambilFoto({ target, onKirim, kirimLabel = 'Kirim ✅', batas }) {
  const kamera = useKamera();
  const [hasil, setHasil] = useState(null); // { hex, foto }
  const inputFile = useRef(null);

  useEffect(() => { kamera.mulai(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const jepret = () => { const h = kamera.jepret(); if (h) { navigator.vibrate?.(30); setHasil(h); } };
  const dariFile = async (e) => { const f = e.target.files?.[0]; if (!f) return; const h = await kamera.dariFile(f); if (h) setHasil(h); e.target.value = ''; };

  const chipTarget = (
    <div style={{ background: target.hex, color: target.teks }} className="flex items-center justify-between rounded-2xl border-4 border-[#1A1033] px-4 py-2">
      <span className="text-lg font-black">Cari benda berwarna <span className="text-2xl">{target.nama.toUpperCase()}</span></span>
    </div>
  );

  if (hasil) {
    const pct = kemiripan(hasil.hex, target.hex, SKALA_FOTO);
    return (
      <div className="flex flex-1 flex-col gap-3">
        {chipTarget}
        <div className="relative overflow-hidden rounded-2xl border-4 border-[#1A1033] bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={hasil.foto} alt="Hasil foto" className="mx-auto max-h-[34dvh] w-full object-contain" />
          <div className="absolute left-1/2 top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 border-4 border-white shadow-[0_0_0_2px_#1A1033]" aria-hidden />
        </div>
        <div className="flex items-end gap-3">
          <Kotak hex={target.hex} label="Target" kecil />
          <Kotak hex={hasil.hex} label="Warna bendamu" kecil />
          <div className="flex flex-1 flex-col items-center"><p className="text-5xl font-black tabular-nums">{pct}%</p><p className="text-sm font-black">cocok</p></div>
        </div>
        <div className="mt-auto grid grid-cols-2 gap-3">
          <Tombol warna="#FFFFFF" terang={false} className="!py-4 !text-xl" onClick={() => setHasil(null)}>🔄 Ulangi</Tombol>
          <Tombol warna="#1A1033" className="!py-4 !text-xl" onClick={() => onKirim(hasil)}>{kirimLabel}</Tombol>
        </div>
        {batas}
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-3">
      {chipTarget}
      <div className="relative flex min-h-[40dvh] flex-1 items-center justify-center overflow-hidden rounded-2xl border-4 border-[#1A1033] bg-black">
        <video ref={kamera.pasangVideo} playsInline muted autoPlay className={`h-full w-full object-cover ${kamera.status === 'siap' ? '' : 'hidden'}`} />
        {kamera.status === 'siap' && (
          <>
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-md border-4 border-white shadow-[0_0_0_2px_#1A1033]" aria-hidden />
            <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-sm font-black text-white [text-shadow:0_1px_3px_#000]">Arahkan kotak putih ke bendanya</p>
          </>
        )}
        {kamera.status === 'minta' && <p className="p-6 text-center font-bold text-white">Meminta izin kamera…</p>}
        {kamera.status === 'galat' && (
          <div className="flex flex-col items-center gap-3 p-6 text-center text-white">
            <p className="font-bold">Kamera tidak bisa dibuka (butuh izin & HTTPS). Pakai kamera bawaan HP saja:</p>
            <Tombol warna="#FFE14D" terang={false} kecil onClick={() => inputFile.current?.click()}>📷 Buka kamera HP</Tombol>
            <Tombol warna="#FFFFFF" terang={false} kecil onClick={kamera.mulai}>Coba lagi</Tombol>
          </div>
        )}
      </div>
      <input ref={inputFile} type="file" accept="image/*" capture="environment" className="hidden" onChange={dariFile} />
      <Tombol warna="#1A1033" className="!py-5 !text-3xl" disabled={kamera.status !== 'siap'} onClick={jepret}>📸 Jepret!</Tombol>
      {batas}
    </div>
  );
}
