'use client';
// components/ui/interaksi.jsx — Kontrol sentuh khas UnpicHe: tahan layar, kartu geser, stepper, saklar mode.
import { useCallback, useEffect, useRef, useState } from 'react';
import { INK } from '@/components/ui';

/* ───────────── Tahan layar N ms ─────────────
   Seluruh area jadi tombol: tahan sampai bar penuh, baru `onSelesai` dipanggil. Lepas sebelum penuh = batal. */
export function TahanLayar({ ms = 1000, onSelesai, disabled = false, label = 'Tahan layar 1 detik', className = '', style, children }) {
  const [p, setP] = useState(0);
  const mulai = useRef(0), raf = useRef(0);
  const cb = useRef(onSelesai); cb.current = onSelesai;

  const berhenti = useCallback(() => { cancelAnimationFrame(raf.current); mulai.current = 0; setP(0); }, []);
  const langkah = useCallback(() => {
    if (!mulai.current) return;
    const pr = Math.min(1, (performance.now() - mulai.current) / ms);
    setP(pr);
    if (pr >= 1) {
      mulai.current = 0;
      navigator.vibrate?.(45);
      cb.current?.();
      setTimeout(() => setP(0), 120);
      return;
    }
    raf.current = requestAnimationFrame(langkah);
  }, [ms]);
  const turun = (e) => {
    if (disabled) return;
    try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch {}
    mulai.current = performance.now();
    raf.current = requestAnimationFrame(langkah);
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  useEffect(() => { if (disabled) berhenti(); }, [disabled, berhenti]);

  return (
    <div onPointerDown={turun} onPointerUp={berhenti} onPointerCancel={berhenti} onContextMenu={(e) => e.preventDefault()}
      style={{ touchAction: 'none', WebkitTouchCallout: 'none', ...style }} className={`relative select-none ${className}`}>
      {children}
      {!disabled && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 px-5 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="relative mx-auto max-w-md overflow-hidden rounded-2xl border-4 border-[#1A1033] bg-white text-center shadow-[5px_5px_0_#1A1033]">
            <div className="absolute inset-y-0 left-0 bg-[#2EE6A6]" style={{ width: `${p * 100}%` }} />
            <p className="relative px-4 py-3 text-lg font-black">👆 {label}</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────── Kartu rahasia yang digeser ke atas ─────────────
   Kata ada di belakang kartu. Geser kartu ke atas untuk mengintip; lepas = kartu turun menutup lagi. */
export function KartuGeser({ tinggi = 320, judul = 'KARTU RAHASIA', petunjuk = 'Geser kartu ke atas untuk mengintip', warna = '#5B2EFF', children }) {
  const [dy, setDy] = useState(0);
  const [seret, setSeret] = useState(false);
  const awal = useRef(0);
  const turun = (e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} awal.current = e.clientY + dy; setSeret(true); };
  const gerak = (e) => { if (seret) setDy(Math.max(0, Math.min(tinggi * 0.94, awal.current - e.clientY))); };
  const lepas = () => { setSeret(false); setDy(0); };
  return (
    <div style={{ height: tinggi }} className="relative w-full overflow-hidden rounded-2xl border-4 border-[#1A1033] bg-[#FFF8E7] shadow-[5px_5px_0_#1A1033]">
      {/* belakang kartu: separuh bawah, terlihat saat kartu naik */}
      <div className="absolute inset-x-0 bottom-0 grid h-[55%] place-items-center px-4 text-center">{children}</div>
      <div onPointerDown={turun} onPointerMove={gerak} onPointerUp={lepas} onPointerCancel={lepas}
        style={{ background: warna, transform: `translateY(${-dy}px)`, transition: seret ? 'none' : 'transform .28s cubic-bezier(.2,1.2,.4,1)', touchAction: 'none' }}
        className="absolute inset-0 flex cursor-grab flex-col items-center justify-center gap-2 rounded-b-3xl border-b-4 border-[#1A1033] px-4 text-center text-white">
        <span className="text-6xl">🂠</span>
        <p className="text-2xl font-black">{judul}</p>
        <p className="text-base font-bold opacity-90">{petunjuk}</p>
        <span className="anim-goyang mt-1 text-3xl" aria-hidden>⬆️</span>
      </div>
    </div>
  );
}

/* Isi di belakang kartu layar penuh: kata (atau pesan Mr. White) dalam ukuran besar. */
export function IsiKataBesar({ kata, mrWhite, nama }) {
  return mrWhite
    ? <><div className="text-8xl">🤫</div><p className="text-5xl font-black leading-tight">Kamu Mr. White</p><p className="text-xl font-bold">Tidak punya kata. Pura-pura tahu & tebak kata warga!</p></>
    : <><p className="text-xl font-black opacity-60">{nama ? `KATA ${nama.toUpperCase()}` : 'KATAMU'}</p><p className="break-words text-7xl font-black leading-tight">{kata}</p><p className="text-lg font-bold opacity-70">Lepas jarimu → kartu menutup lagi</p></>;
}

/* Cek kata kapan saja: LAYAR PENUH. Tarik kartu ke atas untuk melihat kata, tombol besar untuk menutup. */
export function LembarKata({ kata, mrWhite = false, nama, onTutup }) {
  return (
    <KartuLayarPenuh atas={<IsiKataBesar kata={kata} mrWhite={mrWhite} nama={nama} />}
      bawah={<button onClick={onTutup} className="min-h-[64px] rounded-2xl border-4 border-[#1A1033] bg-[#1A1033] px-6 py-4 text-2xl font-black text-white shadow-[5px_5px_0_#FF5CA8] active:translate-y-[3px]">✕ Tutup</button>} />
  );
}

/* Cek kata kapan saja: tombol kecil membuka lembar setengah layar berisi kartu geser. */
export function CekKata({ kata, mrWhite = false, nama, label = '🔒 Cek kataku' }) {
  const [buka, setBuka] = useState(false);
  return (
    <>
      <button onClick={() => setBuka(true)} className="min-h-[56px] w-full rounded-2xl border-4 border-[#1A1033] bg-[#1A1033] px-4 py-3 text-xl font-black text-white active:scale-[0.98]">{label}</button>
      {buka && <LembarKata kata={kata} mrWhite={mrWhite} nama={nama} onTutup={() => setBuka(false)} />}
    </>
  );
}

export function IsiKata({ kata, mrWhite, tinggi = 320 }) {
  return (
    <KartuGeser tinggi={tinggi}>
      {mrWhite
        ? <div><div className="text-5xl">🤫</div><p className="text-2xl font-black leading-tight">Kamu Mr. White</p><p className="font-bold">Tidak punya kata. Pura-pura tahu!</p></div>
        : <div><p className="text-sm font-black opacity-60">KATAMU</p><p className="break-words text-5xl font-black leading-tight">{kata}</p></div>}
    </KartuGeser>
  );
}

/* ───────────── Stepper angka (− xx +) ─────────────
   xx bisa DIKLIK untuk edit langsung (input angka), jadi tak perlu tekan + berkali-kali.
   Bug lama: tombol + tak bisa dipakai sampai maks (fixed: clamp saat ubah). */
export function Stepper({ nilai, min = 0, maks = 9, onUbah, disabled, label, langkah = 1 }) {
  const [edit, setEdit] = useState(false);
  const btn = 'h-12 w-12 rounded-xl border-4 border-[#1A1033] bg-white text-2xl font-black leading-none disabled:opacity-40 active:translate-y-[2px]';
  const jepit = (v) => Math.max(min, Math.min(maks, Math.round(Number(v) || min)));
  const terapkan = (v) => { setEdit(false); const n = jepit(v); if (n !== nilai) onUbah?.(n); };
  return (
    <div className="flex items-center gap-2" role="group" aria-label={label}>
      <button className={btn} disabled={disabled || nilai <= min} onClick={() => onUbah?.(jepit(nilai - langkah))} aria-label="Kurangi">−</button>
      {edit
        ? <input type="number" inputMode="numeric" value={nilai} autoFocus
            onBlur={(e) => terapkan(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') terapkan(e.target.value); if (e.key === 'Escape') setEdit(false); }}
            min={min} max={maks}
            className="w-16 rounded-lg border-4 border-[#1A1033] bg-white px-2 py-1 text-center text-2xl font-black tabular-nums outline-none focus-visible:ring-4 focus-visible:ring-[#5B2EFF]" />
        : <button onClick={() => !disabled && setEdit(true)} className="min-h-[44px] min-w-[3rem] rounded-lg border-2 border-[#1A1033] bg-white px-2 text-2xl font-black tabular-nums active:translate-y-[2px]" aria-label={`Ubah ${label} (klik untuk edit)`} title="Klik untuk ketik angka langsung">{nilai}</button>}
      <button className={btn} disabled={disabled || nilai >= maks} onClick={() => onUbah?.(jepit(nilai + langkah))} aria-label="Tambah">+</button>
    </div>
  );
}

/* ───────────── Swipe horizontal: ganti item ─────────────
   Dipakai untuk "geser ke kanan/kiri ganti pemain" di layar Giliran menebak.
   `onKiri` & `onKanan` dipanggil saat swipe cukup jauh. Anak-anak tetap bisa scroll vertikal. */
export function SwipeGanti({ onKiri, onKanan, children, className = '' }) {
  const awal = useRef(null);
  const turun = (e) => { awal.current = { x: e.clientX, y: e.clientY, t: performance.now() }; };
  const lepas = (e) => {
    if (!awal.current) return;
    const dx = e.clientX - awal.current.x, dy = e.clientY - awal.current.y, dt = performance.now() - awal.current.t;
    awal.current = null;
    // Hanya swipe horizontal cepat & jauh, dan bukan scroll vertikal.
    if (dt > 700) return;
    if (Math.abs(dx) < 60) return;
    if (Math.abs(dy) > Math.abs(dx)) return;
    if (dx > 0) onKanan?.(); else onKiri?.();
  };
  return (
    <div onPointerDown={turun} onPointerUp={lepas} className={className} style={{ touchAction: 'pan-y' }}>
      {children}
    </div>
  );
}

/* ───────────── Saklar mode: 1 HP (kanan) ⇄ Online (kiri) ─────────────
   • Offline → Online : geser kenop ke kiri lalu TAHAN 2 detik (agar tidak kepencet).
   • Online → Offline : cukup geser ke kanan. */
const TAHAN_ONLINE_MS = 2000;
export function GeserMode({ mode, onUbah }) {
  const jalur = useRef(null);
  const [pos, setPos] = useState(mode === 'offline' ? 1 : 0); // 0 = kiri (online), 1 = kanan (offline)
  const [seret, setSeret] = useState(false);
  const [tahan, setTahan] = useState(0); // 0..1
  const timer = useRef(null), mulaiTahan = useRef(0), raf = useRef(0), posRef = useRef(pos);
  useEffect(() => { setPos(mode === 'offline' ? 1 : 0); posRef.current = mode === 'offline' ? 1 : 0; }, [mode]);

  const batalTahan = () => { clearTimeout(timer.current); cancelAnimationFrame(raf.current); mulaiTahan.current = 0; setTahan(0); };
  const hitung = () => {
    if (!mulaiTahan.current) return;
    setTahan(Math.min(1, (performance.now() - mulaiTahan.current) / TAHAN_ONLINE_MS));
    raf.current = requestAnimationFrame(hitung);
  };
  useEffect(() => () => batalTahan(), []);

  const hitungPos = (x) => { const r = jalur.current.getBoundingClientRect(); const lebarKenop = 56; return Math.max(0, Math.min(1, (x - r.left - lebarKenop / 2) / (r.width - lebarKenop))); };
  const turun = (e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} setSeret(true); };
  const gerak = (e) => {
    if (!seret) return;
    const p = hitungPos(e.clientX); posRef.current = p; setPos(p);
    if (mode === 'offline') {
      if (p <= 0.04 && !mulaiTahan.current) {
        mulaiTahan.current = performance.now(); raf.current = requestAnimationFrame(hitung);
        timer.current = setTimeout(() => { navigator.vibrate?.(60); batalTahan(); setSeret(false); onUbah('online'); }, TAHAN_ONLINE_MS);
      } else if (p > 0.04 && mulaiTahan.current) batalTahan();
    }
  };
  const lepas = () => {
    if (!seret) return;
    setSeret(false);
    const p = posRef.current;
    if (mode === 'online' && p >= 0.9) { navigator.vibrate?.(40); onUbah('offline'); return; }
    batalTahan();
    setPos(mode === 'offline' ? 1 : 0);
  };

  const kiri = `calc(${pos} * (100% - 56px))`;
  return (
    <div className="w-full select-none">
      <div ref={jalur} className="relative h-16 overflow-hidden rounded-full border-4 border-[#1A1033] bg-white shadow-[4px_4px_0_#1A1033]">
        <div className="absolute inset-y-0 left-0 bg-[#2EE6A6]" style={{ width: `${tahan * 100}%` }} />
        <span className={`absolute left-5 top-1/2 -translate-y-1/2 text-base font-black transition-opacity ${mode === 'offline' ? 'opacity-100' : 'opacity-0'}`}>🌐 Online</span>
        <span className={`absolute right-5 top-1/2 -translate-y-1/2 text-base font-black transition-opacity ${mode === 'online' ? 'opacity-100' : 'opacity-0'}`}>1 HP 📱</span>
        <div onPointerDown={turun} onPointerMove={gerak} onPointerUp={lepas} onPointerCancel={lepas} role="switch" aria-checked={mode === 'online'} aria-label="Mode permainan"
          style={{ left: kiri, transition: seret ? 'none' : 'left .25s cubic-bezier(.2,1.2,.4,1)', touchAction: 'none', background: mode === 'offline' ? '#FFE14D' : '#5B2EFF', color: mode === 'offline' ? INK : '#fff' }}
          className="absolute top-1 grid h-12 w-14 cursor-grab place-items-center rounded-full border-4 border-[#1A1033] text-2xl shadow-[2px_2px_0_#1A1033]">
          {mode === 'offline' ? '📱' : '🌐'}
        </div>
      </div>
      <p className="mt-2 text-center text-sm font-bold">
        {mode === 'offline'
          ? (tahan > 0 ? `Tahan terus… ${Math.max(0, Math.ceil((1 - tahan) * 2))} detik lagi` : '← Geser ke kiri & tahan 2 detik untuk main online')
          : 'Geser ke kanan untuk kembali ke 1 HP rame-rame →'}
      </p>
    </div>
  );
}

/* ───────────── Kartu rahasia LAYAR PENUH ─────────────
   Seluruh layar tertutup kartu. Tarik ke atas untuk melihat kata di belakangnya; lepas = kartu turun menutup lagi.
   `atas` = isi di belakang kartu (kata), `bawah` = tombol tetap di dasar layar (mis. "Sudah hafal").
   Tombol `bawah` hanya muncul SETELAH kartu ditarik paling atas (snap), dan menghilang saat kartu diturunkan.
   Tombol menempel pada bagian bawah kartu (bukan di luar kartu) — ikut naik saat kartu ditarik.
   PERBAIKAN: saat kartu sudah mentok di atas (nempel), ketuk sekali untuk TURUNKAN kembali (toggle snap). */
export function KartuLayarPenuh({ atas, bawah, judul = 'KARTU RAHASIA', petunjuk = 'Tarik kartu ke atas untuk melihat katamu', warna = '#5B2EFF' }) {
  const [dy, setDy] = useState(0), [seret, setSeret] = useState(false), [tinggi, setTinggi] = useState(700);
  const [nempel, setNempel] = useState(false); // true saat kartu sudah ditarik penuh (snap ke atas)
  const awal = useRef(0);
  useEffect(() => { const h = () => setTinggi(window.innerHeight); h(); window.addEventListener('resize', h); return () => window.removeEventListener('resize', h); }, []);
  const SNAP = tinggi * 0.5; // ambang "kartu penuh terbuka"
  const turun = (e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} awal.current = e.clientY + dy; setSeret(true); };
  const gerak = (e) => {
    if (!seret) return;
    const baru = Math.max(0, Math.min(tinggi, awal.current - e.clientY));
    setDy(baru);
    setNempel(baru >= SNAP);
  };
  const lepas = () => {
    setSeret(false);
    // Snap: bila ditarik ≥ ambang, kunci penuh ke atas (nempel). Bila tidak, turunkan kembali ke 0.
    if (dy >= SNAP) { setDy(tinggi); setNempel(true); }
    else { setDy(0); setNempel(false); }
  };
  // Toggle: ketuk kartu (bukan saat sedang seret) untuk buka/tutup.
  const ketuk = () => {
    if (seret) return;
    if (nempel) { setDy(0); setNempel(false); }
    else { setDy(tinggi); setNempel(true); }
  };
  const buka = Math.min(1, dy / SNAP);
  return (
    <div className="fixed inset-0 z-40 overflow-hidden bg-[#FFF8E7]">
      <div className="absolute inset-0 flex flex-col items-center justify-start gap-3 px-6 pt-[46dvh] text-center">{atas}</div>
      <div onPointerDown={turun} onPointerMove={gerak} onPointerUp={lepas} onPointerCancel={lepas} onClick={ketuk}
        style={{ background: warna, transform: `translateY(${-dy}px)`, transition: seret ? 'none' : 'transform .32s cubic-bezier(.2,1.15,.4,1)', touchAction: 'none' }}
        className="absolute inset-0 flex cursor-grab flex-col items-center justify-center gap-3 rounded-b-[2.5rem] border-b-8 border-[#1A1033] px-6 text-center text-white shadow-[0_10px_0_rgba(26,16,51,.25)]">
        <span className="text-8xl" style={{ opacity: 1 - buka * 0.6 }}>🂠</span>
        <p className="text-4xl font-black">{judul}</p>
        <p className="max-w-xs text-xl font-bold opacity-90">{petunjuk}</p>
        <span className="anim-goyang mt-3 text-6xl" aria-hidden>⬆️</span>
        <div className="mt-2 h-2 w-24 rounded-full bg-white/60" aria-hidden />
        {/* Tombol bawah menempel di dasar kartu; hanya muncul saat kartu nempel penuh di atas */}
        {bawah && nempel && (
          <div className="absolute inset-x-0 bottom-0 z-10 mx-auto flex max-w-md flex-col gap-2 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{bawah}</div>
        )}
      </div>
      {/* Petunjuk kecil saat kartu belum dibuka: katakan untuk tarik ke atas */}
      {!nempel && !seret && (
        <div className="pointer-events-none absolute inset-x-0 bottom-6 z-10 mx-auto max-w-md px-5 text-center">
          <p className="anim-denyut rounded-full border-4 border-[#1A1033] bg-[#FFE14D] px-4 py-2 text-base font-black text-[#1A1033]">↑ Tarik kartu ke atas dulu untuk lihat kata</p>
        </div>
      )}
      {/* Petunjuk saat sudah nempel: ketuk untuk tutup */}
      {nempel && !seret && (
        <div className="pointer-events-none absolute inset-x-0 top-6 z-10 mx-auto max-w-md px-5 text-center">
          <p className="rounded-full border-4 border-[#1A1033] bg-[#FFE14D] px-4 py-2 text-base font-black text-[#1A1033]">↓ Ketuk kartu untuk tutup kembali</p>
        </div>
      )}
    </div>
  );
}
