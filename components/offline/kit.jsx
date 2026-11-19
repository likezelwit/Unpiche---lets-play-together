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

/** Tukar pemain pada indeks giliran `gi` di antrean dengan pemain lain (geser kanan = berikutnya, kiri = sebelumnya). */
export function tukarGiliranAntrean(antrean, gi, pemain, arah = 1) {
  if (!antrean.length || !pemain.length) return antrean;
  const salinan = [...antrean];
  const sekarangId = salinan[gi];
  const indeksLain = [];
  for (let k = gi + 1; k < salinan.length; k++) {
    if (salinan[k] !== sekarangId) indeksLain.push(k);
  }
  if (indeksLain.length > 0) {
    const targetIdx = arah >= 0 ? indeksLain[0] : indeksLain[indeksLain.length - 1];
    [salinan[gi], salinan[targetIdx]] = [salinan[targetIdx], salinan[gi]];
    return salinan;
  }
  // Jika sudah di giliran terakhir, ganti langsung ke pemain lain di daftar.
  if (pemain.length > 1) {
    const pos = pemain.findIndex((p) => p.id === sekarangId);
    const nextPos = (pos + (arah >= 0 ? 1 : -1) + pemain.length) % pemain.length;
    salinan[gi] = pemain[nextPos].id;
  }
  return salinan;
}

/** Layar "Oper HP ke …": hanya yang bersangkutan yang boleh menekan tombol. Bisa digeser kiri/kanan untuk ganti pemain. */
export function OperHP({ pemain, warna, judul = 'Oper HP ke', isi, tombol, onSiap, onGantiPemain, kecilNomor, tengah }) {
  const [dx, setDx] = useState(0);
  const awalX = useRef(null);
  const sentuhMulai = (e) => {
    if (!onGantiPemain) return;
    awalX.current = e.clientX ?? e.touches?.[0]?.clientX ?? null;
  };
  const sentuhGerak = (e) => {
    if (!onGantiPemain || awalX.current === null) return;
    const x = e.clientX ?? e.touches?.[0]?.clientX ?? awalX.current;
    setDx(Math.max(-120, Math.min(120, x - awalX.current)));
  };
  const sentuhSelesai = () => {
    if (!onGantiPemain || awalX.current === null) return;
    if (Math.abs(dx) >= 48) onGantiPemain(dx > 0 ? 1 : -1);
    awalX.current = null;
    setDx(0);
  };

  return (
    <Layar warna={warna}>
      {kecilNomor && <p className="font-bold">{kecilNomor}</p>}
      <div
        onPointerDown={sentuhMulai}
        onPointerMove={sentuhGerak}
        onPointerUp={sentuhSelesai}
        onPointerCancel={sentuhSelesai}
        style={{ transform: dx ? `translateX(${dx * 0.35}px)` : undefined, touchAction: 'pan-y' }}
        className="flex flex-1 select-none flex-col items-center justify-center gap-3 text-center transition-transform duration-150"
      >
        <p className="text-xl font-black">{judul}</p>
        <div className="flex w-full items-center justify-center gap-4">
          {onGantiPemain && (
            <button
              type="button"
              onClick={() => onGantiPemain(-1)}
              aria-label="Pemain sebelumnya"
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-4 border-[#1A1033] bg-white text-2xl font-black shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]"
            >‹</button>
          )}
          <div className="anim-pop text-8xl">{pemain.avatar}</div>
          {onGantiPemain && (
            <button
              type="button"
              onClick={() => onGantiPemain(1)}
              aria-label="Pemain berikutnya"
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-4 border-[#1A1033] bg-white text-2xl font-black shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]"
            >›</button>
          )}
        </div>
        <p className="break-words text-5xl font-black leading-tight">{pemain.nama}</p>
        {onGantiPemain && (
          <p className="rounded-xl border-2 border-[#1A1033] bg-white/85 px-3 py-1 text-xs font-black">
            ↔ Geser layar ke kanan/kiri untuk ganti pemain
          </p>
        )}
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
