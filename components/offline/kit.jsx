'use client';
// components/offline/kit.jsx — Bahan bersama game mode 1 HP rame-rame.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Layar, Tombol, Kartu } from '@/components/ui';
import { putarSuara } from '@/lib/efek';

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
  const detik = Math.ceil(sisa / 1000);
  const mepet = detik <= 3 && total;
  return (
    <div className={`flex items-center gap-3 ${mepet ? 'anim-denyut' : ''}`} role="timer" aria-label={`${detik} detik tersisa`}>
      <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-slate-900/10 p-0.5 ring-1 ring-slate-900/10 backdrop-blur-sm">
        <div
          className="h-full rounded-full transition-[width] duration-100 ease-linear"
          style={{ width: `${persen}%`, background: mepet ? '#EF4444' : '#2563EB' }}
        />
      </div>
      <span className={`w-10 text-right text-xl font-extrabold tabular-nums ${mepet ? 'text-red-600' : ''}`}>{detik}</span>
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

/** Layar "Oper HP ke …": hanya yang bersangkutan yang boleh menekan tombol. Geser layar kiri/kanan untuk ganti pemain. */
export function OperHP({ pemain, warna, judul = 'Oper HP ke', isi, tombol, onSiap, onGantiPemain, kecilNomor, tengah }) {
  const [dx, setDx] = useState(0);
  const awalX = useRef(null);
  const dxRef = useRef(0);

  const sentuhMulai = (e) => {
    if (!onGantiPemain) return;
    try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch {}
    awalX.current = e.clientX ?? e.touches?.[0]?.clientX ?? null;
    dxRef.current = 0;
  };
  const sentuhGerak = (e) => {
    if (!onGantiPemain || awalX.current === null) return;
    const x = e.clientX ?? e.touches?.[0]?.clientX ?? awalX.current;
    const delta = Math.max(-120, Math.min(120, x - awalX.current));
    dxRef.current = delta;
    setDx(delta);
  };
  const sentuhSelesai = () => {
    if (!onGantiPemain || awalX.current === null) return;
    const akhir = dxRef.current;
    awalX.current = null;
    dxRef.current = 0;
    setDx(0);
    if (Math.abs(akhir) >= 40) {
      putarSuara('whoosh', { volume: 0.65 });
      onGantiPemain(akhir > 0 ? 1 : -1);
    }
  };

  return (
    <Layar arena warna={warna}>
      <div className="flex shrink-0 items-center justify-between gap-2 pl-14">
        {kecilNomor ? (
          <span className="inline-flex min-h-[38px] items-center rounded-full bg-slate-900/10 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-800 backdrop-blur-sm sm:text-sm">
            {kecilNomor}
          </span>
        ) : <span />}
        {onGantiPemain && (
          <span className="inline-flex min-h-[38px] items-center rounded-full bg-white/85 px-3.5 py-1.5 text-xs font-extrabold text-slate-700 shadow-sm">
            ↔ Geser untuk ganti pemain
          </span>
        )}
      </div>

      <div
        onPointerDown={sentuhMulai}
        onPointerMove={sentuhGerak}
        onPointerUp={sentuhSelesai}
        onPointerCancel={sentuhSelesai}
        style={{ transform: dx ? `translateX(${dx * 0.4}px)` : undefined, touchAction: 'pan-y' }}
        className={`flex min-h-0 flex-1 select-none flex-col items-center justify-center gap-3 text-center transition-transform duration-150 ${onGantiPemain ? 'cursor-grab active:cursor-grabbing' : ''}`}
      >
        <div className="w-full rounded-3xl border border-white/60 bg-white/90 px-5 py-6 text-slate-900 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.18)] backdrop-blur-md">
          <p className="text-xs font-extrabold uppercase tracking-widest text-slate-500">{judul}</p>
          <div className="mx-auto my-3 grid h-24 w-24 place-items-center rounded-full bg-slate-900/5 shadow-inner sm:h-28 sm:w-28">
            <span className="anim-pop text-6xl sm:text-7xl">{pemain.avatar}</span>
          </div>
          <p className="max-w-full break-words font-display text-3xl font-extrabold leading-tight text-slate-900 sm:text-4xl">
            {pemain.nama}
          </p>
          {isi && <p className="mt-1.5 text-sm font-semibold text-slate-600 sm:text-base">{isi}</p>}
          {tengah && <div className="mt-4">{tengah}</div>}
        </div>
      </div>

      <Tombol className="shrink-0" warna="#0F172A" onClick={onSiap}>{tombol}</Tombol>
    </Layar>
  );
}

/** Pilih satu pemain dari daftar (dipakai untuk "siapa yang menang / memegang / menebak"). */
export function PilihPemain({ daftar, onPilih, pilihan, kolom = 2 }) {
  return (
    <div className={`grid gap-2.5 ${kolom === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
      {daftar.map((p) => {
        const terpilih = pilihan === p.id;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => { putarSuara('selectBlobby', { volume: 0.7 }); onPilih(p.id); }}
            className={`flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-sm font-extrabold transition active:scale-[0.97] sm:text-base ${
              terpilih
                ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-[0_8px_18px_-4px_rgba(37,99,235,0.45)]'
                : 'border-slate-200/90 bg-white text-slate-900 shadow-sm hover:bg-slate-50'
            }`}
          >
            <span className="text-xl leading-none">{p.avatar}</span>
            <span className="truncate">{p.nama}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Antrean giliran: tiap pemain `ronde` kali, urutan awal diacak. */
export function buatAntrean(pemain, ronde, acak) {
  const dasar = acak(pemain.map((p) => p.id));
  return Array.from({ length: ronde }, () => dasar).flat();
}

export const Judul2 = ({ children }) => <h2 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">{children}</h2>;
export { Layar, Tombol, Kartu };
