'use client';
// components/ui/interaksi.jsx — Kontrol sentuh khas UnpicHe: tahan layar, kartu geser, stepper, saklar mode.
import { useCallback, useEffect, useRef, useState } from 'react';
import { INK } from '@/components/ui';
import { bacakanTeks, getar, putarSuara } from '@/lib/efek';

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
      getar(45, 'impactMedium');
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
          <div className="relative mx-auto max-w-md overflow-hidden rounded-2xl border-4 border-[#1A1033] bg-white text-center text-[#1A1033] shadow-[5px_5px_0_#1A1033]">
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
  const intipRef = useRef(false);
  const turun = (e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} awal.current = e.clientY + dy; intipRef.current = false; setSeret(true); };
  const gerak = (e) => {
    if (!seret) return;
    const baru = Math.max(0, Math.min(tinggi * 0.78, awal.current - e.clientY));
    setDy(baru);
    if (baru >= tinggi * 0.3 && !intipRef.current) { intipRef.current = true; putarSuara('flickUp', { volume: 0.7 }); }
  };
  const lepas = () => { if (seret && dy > 15) putarSuara('paper', { volume: 0.55 }); setSeret(false); setDy(0); };
  return (
    <div style={{ height: tinggi }} className="relative w-full overflow-hidden rounded-2xl border-4 border-[#1A1033] bg-[#FFF8E7] text-[#1A1033] shadow-[5px_5px_0_#1A1033]">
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

/* Isi di belakang kartu layar penuh: kata, peran (mode atur_peran), atau pesan Mr. White. */
export function IsiKataBesar({ kata, mrWhite, nama, modePeran = 'klasik', peran }) {
  if (modePeran === 'atur_peran') {
    const impostor = peran === 'penyusup' || peran === 'impostor';
    return (
      <>
        <div className="text-8xl">{impostor ? '🕵️' : '👤'}</div>
        <p className="text-xl font-black opacity-60">{nama ? `PERAN ${nama.toUpperCase()}` : 'PERANMU'}</p>
        <p className="break-words text-6xl font-black leading-tight">{impostor ? 'IMPOSTOR' : 'WARGA'}</p>
        <p className="text-lg font-bold opacity-70">Lepas jarimu → kartu menutup lagi</p>
      </>
    );
  }
  return mrWhite
    ? <><div className="text-8xl">🤫</div><p className="text-5xl font-black leading-tight">Kamu Mr. White</p><p className="text-xl font-bold">Tidak punya kata. Pura-pura tahu & tebak kata warga!</p></>
    : <><p className="text-xl font-black opacity-60">{nama ? `KATA ${nama.toUpperCase()}` : 'KATAMU'}</p><p className="break-words text-6xl font-black leading-tight sm:text-7xl">{kata}</p><p className="text-lg font-bold opacity-70">Lepas jarimu → kartu menutup lagi</p></>;
}

/* Cek kata kapan saja: LAYAR PENUH. Tarik kartu ke atas untuk melihat kata, tombol besar untuk menutup. */
export function LembarKata({ kata, mrWhite = false, nama, modePeran = 'klasik', peran, teksBacakan, onTutup }) {
  return (
    <KartuLayarPenuh
      selaluTampilBawah
      teksBacakan={teksBacakan}
      atas={<IsiKataBesar kata={kata} mrWhite={mrWhite} nama={nama} modePeran={modePeran} peran={peran} />}
      bawah={<button onClick={onTutup} className="min-h-[64px] rounded-2xl border-4 border-[#1A1033] bg-[#1A1033] px-6 py-4 text-2xl font-black text-white shadow-[5px_5px_0_#FF5CA8] active:translate-y-[3px]">✕ Tutup</button>} />
  );
}

/* Cek kata kapan saja: tombol kecil membuka lembar layar penuh berisi kartu geser. */
export function CekKata({ kata, mrWhite = false, nama, modePeran = 'klasik', peran, teksBacakan, label = '🔒 Cek kataku' }) {
  const [buka, setBuka] = useState(false);
  return (
    <>
      <button onClick={() => { putarSuara('paper', { volume: 0.65 }); setBuka(true); }} className="min-h-[56px] w-full rounded-2xl border-4 border-[#1A1033] bg-[#1A1033] px-4 py-3 text-xl font-black text-white active:scale-[0.98]">{label}</button>
      {buka && <LembarKata kata={kata} mrWhite={mrWhite} nama={nama} modePeran={modePeran} peran={peran} teksBacakan={teksBacakan} onTutup={() => { putarSuara('paper', { volume: 0.6 }); setBuka(false); }} />}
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
   Klik angka `xx` untuk langsung mengetik angka tanpa tekan + berkali-kali. */
export function Stepper({ nilai, min = 0, maks = 9, langkah = 1, onUbah, disabled, label }) {
  const [edit, setEdit] = useState(false);
  const [teks, setTeks] = useState(String(nilai));
  useEffect(() => { if (!edit) setTeks(String(nilai)); }, [nilai, edit]);

  const konfirmasi = () => {
    setEdit(false);
    const parsed = parseInt(teks, 10);
    if (Number.isNaN(parsed)) { setTeks(String(nilai)); return; }
    const clamped = Math.max(min, Math.min(maks, parsed));
    onUbah(clamped);
    setTeks(String(clamped));
  };

  const besar = maks >= 1000;
  const btn = 'h-12 w-12 shrink-0 rounded-xl border-4 border-[#1A1033] bg-white text-2xl font-black leading-none text-[#1A1033] disabled:opacity-40 active:translate-y-[2px]';
  return (
    <div className="flex items-center gap-2" role="group" aria-label={label}>
      <button type="button" className={btn} disabled={disabled || nilai <= min} onClick={() => { getar(10, 'impactLight'); putarSuara('minus', { volume: 0.7 }); onUbah(Math.max(min, nilai - langkah)); }} aria-label="Kurangi">−</button>
      {edit && !disabled ? (
        <input
          type="number"
          inputMode="numeric"
          min={min}
          max={maks}
          value={teks}
          autoFocus
          onFocus={(e) => e.target.select()}
          onChange={(e) => setTeks(e.target.value)}
          onBlur={konfirmasi}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); konfirmasi(); } if (e.key === 'Escape') { setEdit(false); setTeks(String(nilai)); } }}
          aria-label={`Isi angka ${label || ''}`}
          className={`h-12 ${besar ? 'w-32 text-xl' : 'w-16 text-2xl'} rounded-xl border-4 border-[#5B2EFF] bg-white text-center font-black tabular-nums text-[#1A1033] outline-none`}
        />
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => { if (!disabled) { getar(10, 'impactLight'); putarSuara('panelTap1', { volume: 0.5 }); setTeks(String(nilai)); setEdit(true); } }}
          title={disabled ? undefined : 'Ketuk untuk langsung isi angka'}
          className={`${besar ? 'min-w-[6rem] text-xl' : 'min-w-[3.25rem] text-2xl'} h-12 rounded-xl border-2 border-dashed border-[#1A1033]/50 bg-white/80 px-2.5 text-center font-black tabular-nums text-[#1A1033] hover:border-[#5B2EFF] disabled:border-transparent disabled:bg-transparent`}
        >
          {besar ? Number(nilai).toLocaleString('id-ID') : nilai}
        </button>
      )}
      <button type="button" className={btn} disabled={disabled || nilai >= maks} onClick={() => { getar(10, 'impactLight'); putarSuara('plus', { volume: 0.7 }); onUbah(Math.min(maks, nilai + langkah)); }} aria-label="Tambah">+</button>
    </div>
  );
}

/* ───────────── Saklar mode: 1 HP (kanan) ⇄ Online (kiri) ─────────────
   • Offline → Online : geser kenop ke kiri lalu TAHAN 2 detik (agar tidak kepencet).
   • Online → Offline : cukup geser ke kanan. */
const TAHAN_ONLINE_MS = 2000;
export function GeserMode({ mode, onUbah, isOnline = true, onTolakOffline }) {
  const jalur = useRef(null);
  const [pos, setPos] = useState(mode === 'offline' ? 1 : 0);
  const [seret, setSeret] = useState(false);
  const [tahan, setTahan] = useState(0);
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
        if (!isOnline) {
          getar(40, 'impactMedium');
          putarSuara('fart', { volume: 0.55 });
          batalTahan();
          setSeret(false);
          setPos(1);
          onTolakOffline?.();
          return;
        }
        mulaiTahan.current = performance.now(); raf.current = requestAnimationFrame(hitung);
        timer.current = setTimeout(() => { getar(60, 'impactHeavy'); putarSuara('switchOn', { volume: 0.85 }); batalTahan(); setSeret(false); onUbah('online'); }, TAHAN_ONLINE_MS);
      } else if (p > 0.04 && mulaiTahan.current) batalTahan();
    }
  };
  const lepas = () => {
    if (!seret) return;
    setSeret(false);
    const p = posRef.current;
    if (mode === 'online' && p >= 0.9) { getar(40, 'impactMedium'); putarSuara('switchOff', { volume: 0.85 }); onUbah('offline'); return; }
    batalTahan();
    setPos(mode === 'offline' ? 1 : 0);
  };

  const kiri = `calc(4px + ${pos} * (100% - 64px))`;
  return (
    <div className="w-full select-none">
      <div ref={jalur} className="relative h-16 overflow-hidden rounded-full border-4 border-[#1A1033] bg-white text-[#1A1033] shadow-[4px_4px_0_#1A1033]">
        <div className="absolute inset-y-0 left-0 bg-[#2EE6A6]" style={{ width: `${tahan * 100}%` }} />
        <span className={`pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm font-black transition-opacity sm:text-base ${mode === 'offline' ? (isOnline ? 'opacity-100' : 'opacity-45') : 'opacity-0'}`}>
          {isOnline ? '🌐 Online' : '📡 Online (Butuh Internet)'}
        </span>
        <span className={`pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm font-black transition-opacity sm:text-base ${mode === 'online' ? 'opacity-100' : 'opacity-0'}`}>1 HP 📱</span>
        <div onPointerDown={turun} onPointerMove={gerak} onPointerUp={lepas} onPointerCancel={lepas} role="switch" aria-checked={mode === 'online'} aria-label="Mode permainan"
          style={{ left: kiri, transition: seret ? 'none' : 'left .25s cubic-bezier(.2,1.2,.4,1)', touchAction: 'none', background: mode === 'offline' ? '#FFE14D' : '#5B2EFF', color: mode === 'offline' ? INK : '#fff' }}
          className="absolute top-1 grid h-12 w-14 cursor-grab place-items-center rounded-full border-4 border-[#1A1033] text-2xl shadow-[2px_2px_0_#1A1033]">
          {mode === 'offline' ? '📱' : '🌐'}
        </div>
      </div>
      <p className="mt-1.5 px-1 text-center text-xs font-bold leading-snug opacity-80 sm:text-sm">
        {mode === 'offline'
          ? (!isOnline
            ? 'Offline: Online / Mabar butuh internet — tetap bisa main 1 HP!'
            : (tahan > 0 ? `Tahan terus… ${Math.max(0, Math.ceil((1 - tahan) * 2))} detik lagi` : '← Geser kiri & tahan 2 detik untuk online'))
          : 'Geser ke kanan untuk kembali ke 1 HP →'}
      </p>
    </div>
  );
}

/* ───────────── Kartu rahasia LAYAR PENUH ─────────────
   Seluruh layar tertutup kartu. Tarik ke atas untuk melihat kata di belakangnya;
   lepas = kartu SELALU turun menutup kembali (tidak pernah nyangkut di atas).
   Batas maksimal tarikan = 72% tinggi layar agar pegangan kartu selalu terlihat. */
export function KartuLayarPenuh({ atas, bawah, judul = 'KARTU RAHASIA', petunjuk = 'Tarik kartu ke atas untuk melihat katamu', warna = '#5B2EFF', teksBacakan, selaluTampilBawah = false }) {
  const [dy, setDy] = useState(0);
  const [seret, setSeret] = useState(false);
  const [tinggi, setTinggi] = useState(700);
  const [sudahIntip, setSudahIntip] = useState(false);
  const awal = useRef(0);
  const intipSaatSeret = useRef(false);

  useEffect(() => {
    const h = () => setTinggi(window.innerHeight);
    h();
    window.addEventListener('resize', h);
    return () => window.removeEventListener('resize', h);
  }, []);

  const MAKS_TARIK = Math.round(tinggi * 0.72);
  const AMBANG_INTIP = Math.round(tinggi * 0.28);

  const turun = (e) => {
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
    awal.current = e.clientY + dy;
    intipSaatSeret.current = false;
    setSeret(true);
  };
  const gerak = (e) => {
    if (!seret) return;
    const baru = Math.max(0, Math.min(MAKS_TARIK, awal.current - e.clientY));
    setDy(baru);
    if (baru >= AMBANG_INTIP) {
      setSudahIntip(true);
      if (!intipSaatSeret.current) {
        intipSaatSeret.current = true;
        getar(15, 'impactLight');
        putarSuara('flickUp', { volume: 0.75 });
      }
    }
  };
  const lepas = () => {
    if (seret && dy > 20) putarSuara('paper', { volume: 0.6 });
    setSeret(false);
    // Selalu kembali turun menutup kartu saat dilepas!
    setDy(0);
  };

  const buka = Math.min(1, dy / Math.max(1, AMBANG_INTIP));
  const tampilBawah = Boolean(bawah) && (selaluTampilBawah || sudahIntip);

  return (
    <div className="fixed inset-0 z-40 overflow-hidden bg-[#FFF8E7] text-[#1A1033]">
      {/* Isi di belakang kartu */}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 pb-28 pt-[26dvh] text-center">
        {atas}
      </div>

      {/* Kartu penutup yang bisa ditarik ke atas, lalu selalu turun kembali saat dilepas */}
      <div onPointerDown={turun} onPointerMove={gerak} onPointerUp={lepas} onPointerCancel={lepas}
        style={{ background: warna, transform: `translateY(${-dy}px)`, transition: seret ? 'none' : 'transform .32s cubic-bezier(.2,1.15,.4,1)', touchAction: 'none' }}
        className="absolute inset-0 z-10 flex cursor-grab flex-col items-center justify-center gap-3 rounded-b-[2.5rem] border-b-8 border-[#1A1033] px-6 text-center text-white shadow-[0_10px_0_rgba(26,16,51,.25)]">
        <span className="text-8xl" style={{ opacity: 1 - buka * 0.6 }}>🂠</span>
        <p className="text-4xl font-black">{judul}</p>
        <p className="max-w-xs text-xl font-bold opacity-90">{petunjuk}</p>
        <span className="anim-goyang mt-3 text-6xl" aria-hidden>⬆️</span>
        <div className="mt-2 h-2 w-24 rounded-full bg-white/60" aria-hidden />
      </div>

      {/* Tombol Bacakan (TTS) di kanan tengah — membantu pemain yang tidak bisa membaca */}
      {teksBacakan && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => bacakanTeks(teksBacakan)}
          aria-label="Bacakan kata"
          className="fixed right-4 top-1/2 z-30 flex min-h-[52px] -translate-y-1/2 items-center gap-2 rounded-2xl border-4 border-[#1A1033] bg-[#FFE14D] px-4 py-2 text-base font-black text-[#1A1033] shadow-[4px_4px_0_#1A1033] active:translate-y-[calc(-50%+2px)]"
        >
          🔊 Bacakan
        </button>
      )}

      {/* Bagian bawah layar: tombol lanjut muncul setelah mengintip, atau petunjuk */}
      {tampilBawah ? (
        <div className="fixed inset-x-0 bottom-0 z-20 mx-auto flex max-w-md flex-col gap-2 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {bawah}
        </div>
      ) : (
        !seret && (
          <div className="pointer-events-none fixed inset-x-0 bottom-6 z-20 mx-auto max-w-md px-5 text-center">
            <p className="anim-denyut rounded-full border-4 border-[#1A1033] bg-[#FFE14D] px-4 py-2 text-base font-black text-[#1A1033]">↑ Tarik kartu ke atas dulu untuk lihat</p>
          </div>
        )
      )}
    </div>
  );
}
