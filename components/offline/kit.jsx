'use client';
// components/offline/kit.jsx — Bahan bersama game mode 1 HP rame-rame.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Layar, Tombol, Kartu } from '@/components/ui';

export { acak } from '@/engine/util.js';

/** Timer hitung mundur lokal. mulai(ms, saatHabis) · jeda() → sisa ms · henti() */
export function useTimer() {
  const [sisa, setSisa] = useState(0);
  const akhir = useRef(0), id = useRef(null), cb = useRef(null);
  const henti = useCallback(() => { clearInterval(id.current); id.current = null; }, []);
  const mulai = useCallback((ms, saatHabis) => {
    henti(); akhir.current = Date.now() + ms; cb.current = saatHabis; setSisa(ms);
    id.current = setInterval(() => {
      const s = Math.max(0, akhir.current - Date.now());
      setSisa(s);
      if (s <= 0) { henti(); cb.current?.(); }
    }, 100);
  }, [henti]);
  const jeda = useCallback(() => { henti(); return Math.max(0, akhir.current - Date.now()); }, [henti]);
  useEffect(() => henti, [henti]);
  return { sisa, mulai, jeda, henti };
}

export function BarSisa({ sisa, total }) {
  const persen = total ? Math.min(100, (sisa / total) * 100) : 0;
  return (
    <div className="flex items-center gap-3" role="timer" aria-label={`${Math.ceil(sisa / 1000)} detik tersisa`}>
      <div className="h-5 flex-1 overflow-hidden rounded-full border-4 border-[#1A1033] bg-white">
        <div className="h-full bg-[#1A1033] transition-[width] duration-100 ease-linear" style={{ width: `${persen}%` }} />
      </div>
      <span className="w-10 text-right text-2xl font-black tabular-nums">{Math.ceil(sisa / 1000)}</span>
    </div>
  );
}

/** Layar "Oper HP ke …": hanya yang bersangkutan yang boleh menekan tombol.
 *  Tambahan: bila `onGanti` diberikan (game berbasis giliran), pengguna bisa SWIPE ke kiri/kanan untuk
 *  berganti ke pemain sebelum/sesudah dalam antrean — tanpa harus memulai dulu.
 *  Misal "Giliran menebak: xxx" tapi xxx tak mau duluan → geser ke kanan untuk ganti ke bbb. */
export function OperHP({ pemain, warna, judul = 'Oper HP ke', isi, tombol, onSiap, kecilNomor, tengah, onGantiKiri, onGantiKanan, adaSebelum, adaSesudah }) {
  const awal = useRef(null);
  const turun = (e) => { awal.current = { x: e.clientX, y: e.clientY }; };
  const lepas = (e) => {
    if (!awal.current || !onGantiKiri && !onGantiKanan) return;
    const dx = (e.clientX ?? 0) - awal.current.x, dy = (e.clientY ?? 0) - awal.current.y;
    awal.current = null;
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx)) return; // bukan swipe horizontal
    if (dx > 0 && adaSesudah) onGantiKanan?.();
    else if (dx < 0 && adaSebelum) onGantiKiri?.();
  };
  return (
    <Layar warna={warna}>
      {kecilNomor && <p className="font-bold">{kecilNomor}</p>}
      <div onPointerDown={turun} onPointerUp={lepas} className="flex flex-1 flex-col items-center justify-center gap-3 text-center" style={{ touchAction: 'pan-y' }}>
        {/* Petunjuk swipe bila ada opsi ganti */}
        {(adaSebelum || adaSesudah) && (
          <div className="mb-1 flex items-center justify-center gap-3 text-sm font-black opacity-70">
            {adaSebelum && <span>← swipe</span>}
            <span className="opacity-60">geser ganti pemain</span>
            {adaSesudah && <span>swipe →</span>}
          </div>
        )}
        <p className="text-xl font-black">{judul}</p>
        <div className="anim-pop text-8xl">{pemain.avatar}</div>
        <p className="break-words text-5xl font-black leading-tight">{pemain.nama}</p>
        {isi && <p className="text-lg font-medium">{isi}</p>}
        {tengah}
      </div>
      <Tombol warna="#1A1033" onClick={onSiap}>{tombol}</Tombol>
    </Layar>
  );
}

/** Pilih satu pemain dari daftar (dipakai untuk "siapa yang menang / memegang / menebak"). */
export function PilihPemain({ daftar, onPilih, pilihan, kolom = 2 }) {
  return (
    <div className={`grid gap-3 ${kolom === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
      {daftar.map((p) => (
        <Tombol cepat key={p.id} warna={pilihan === p.id ? '#1A1033' : '#FFFFFF'} terang={pilihan === p.id} className="!px-2 !py-3 !text-lg" onClick={() => onPilih(p.id)}>
          {p.avatar} {p.nama}
        </Tombol>
      ))}
    </div>
  );
}

/** Antrean giliran: tiap pemain `ronde` kali, urutan awal diacak. */
export function buatAntrean(pemain, ronde, acak) {
  const dasar = acak(pemain.map((p) => p.id));
  return Array.from({ length: ronde }, () => dasar).flat();
}

export const Judul2 = ({ children }) => <h2 className="text-3xl font-black leading-tight">{children}</h2>;
export { Layar, Tombol, Kartu };
