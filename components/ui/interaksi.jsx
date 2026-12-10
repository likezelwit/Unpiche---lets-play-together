'use client';
// components/ui/interaksi.jsx — Kontrol sentuh modern khas UnpicHe: tahan layar, kartu geser, stepper, saklar mode.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronUp, Eye, Lock, Minus, Plus, Smartphone, Volume2, Globe } from 'lucide-react';
import { INK } from '@/components/ui';
import { usePengaturan } from '@/hooks/useIzin';
import { bacakanTeks, getar, putarSuara } from '@/lib/efek';

/* ───────────── Tahan layar N ms ───────────── */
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
          <div className="relative mx-auto max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white/95 text-center text-slate-900 shadow-lg backdrop-blur-md">
            <div className="absolute inset-y-0 left-0 bg-emerald-400/80 transition-[width]" style={{ width: `${p * 100}%` }} />
            <p className="relative px-4 py-3 text-base font-extrabold">👆 {label}</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────── Kartu rahasia yang digeser ke atas ───────────── */
export function KartuGeser({ tinggi = 320, judul = 'KARTU RAHASIA', petunjuk = 'Geser kartu ke atas untuk mengintip', warna = '#2563EB', children }) {
  const [dy, setDy] = useState(0);
  const [seret, setSeret] = useState(false);
  const awal = useRef(0);
  const intipRef = useRef(false);
  const bg = warna === '#5B2EFF' ? '#2563EB' : warna;
  const turun = (e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} awal.current = e.clientY + dy; intipRef.current = false; setSeret(true); };
  const gerak = (e) => {
    if (!seret) return;
    const baru = Math.max(0, Math.min(tinggi * 0.78, awal.current - e.clientY));
    setDy(baru);
    if (baru >= tinggi * 0.3 && !intipRef.current) { intipRef.current = true; putarSuara('flickUp', { volume: 0.7 }); }
  };
  const lepas = () => { if (seret && dy > 15) putarSuara('paper', { volume: 0.55 }); setSeret(false); setDy(0); };
  return (
    <div style={{ height: tinggi }} className="relative w-full overflow-hidden rounded-3xl border border-slate-200 bg-white text-slate-900 shadow-lg">
      <div className="absolute inset-x-0 bottom-0 grid h-[55%] place-items-center px-4 text-center">{children}</div>
      <div onPointerDown={turun} onPointerMove={gerak} onPointerUp={lepas} onPointerCancel={lepas}
        style={{ background: `linear-gradient(145deg, ${bg}, #1D4ED8)`, transform: `translateY(${-dy}px)`, transition: seret ? 'none' : 'transform .28s cubic-bezier(.2,1.2,.4,1)', touchAction: 'none' }}
        className="absolute inset-0 flex cursor-grab flex-col items-center justify-center gap-2 rounded-b-3xl px-4 text-center text-white shadow-xl">
        <span className="text-5xl">🃏</span>
        <p className="font-display text-2xl font-extrabold">{judul}</p>
        <p className="text-sm font-semibold opacity-90">{petunjuk}</p>
        <ChevronUp className="anim-goyang mt-1 h-7 w-7 opacity-90" aria-hidden />
      </div>
    </div>
  );
}

/* Isi di belakang kartu layar penuh */
export function IsiKataBesar({ kata, mrWhite, nama, modePeran = 'klasik', peran }) {
  if (modePeran === 'atur_peran') {
    const impostor = peran === 'penyusup' || peran === 'impostor';
    return (
      <>
        <div className="text-8xl">{impostor ? '🕵️' : '👤'}</div>
        <p className="text-sm font-extrabold uppercase tracking-wider text-slate-500">{nama ? `PERAN ${nama}` : 'PERANMU'}</p>
        <p className="font-display break-words text-5xl font-extrabold leading-tight text-slate-900 sm:text-6xl">{impostor ? 'IMPOSTOR' : 'WARGA'}</p>
        <p className="text-base font-semibold text-slate-500">Lepas jarimu → kartu menutup lagi</p>
      </>
    );
  }
  return mrWhite
    ? <><div className="text-8xl">🤫</div><p className="font-display text-4xl font-extrabold leading-tight text-slate-900 sm:text-5xl">Kamu Mr. White</p><p className="max-w-xs text-base font-semibold text-slate-600">Tidak punya kata. Pura-pura tahu & tebak kata warga!</p></>
    : <><p className="text-sm font-extrabold uppercase tracking-wider text-slate-500">{nama ? `KATA ${nama}` : 'KATAMU'}</p><p className="font-display break-words text-5xl font-extrabold leading-tight text-slate-900 sm:text-6xl">{kata}</p><p className="text-base font-semibold text-slate-500">Lepas jarimu → kartu menutup lagi</p></>;
}

/* Cek kata kapan saja: LAYAR PENUH */
export function LembarKata({ kata, mrWhite = false, nama, modePeran = 'klasik', peran, teksBacakan, onTutup }) {
  return (
    <KartuLayarPenuh
      selaluTampilBawah
      teksBacakan={teksBacakan}
      atas={<IsiKataBesar kata={kata} mrWhite={mrWhite} nama={nama} modePeran={modePeran} peran={peran} />}
      bawah={<button onClick={onTutup} className="min-h-[56px] rounded-2xl bg-slate-900 px-6 py-3.5 text-lg font-extrabold text-white shadow-lg active:scale-[0.98]">✕ Tutup</button>} />
  );
}

/* Cek kata kapan saja: tombol kecil membuka lembar layar penuh */
export function CekKata({ kata, mrWhite = false, nama, modePeran = 'klasik', peran, teksBacakan, label = 'Cek kataku' }) {
  const [buka, setBuka] = useState(false);
  return (
    <>
      <button
        onClick={() => { putarSuara('paper', { volume: 0.65 }); setBuka(true); }}
        className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-base font-extrabold text-white shadow-md transition active:scale-[0.98]"
      >
        <Lock className="h-4 w-4" />
        <span>{label}</span>
      </button>
      {buka && <LembarKata kata={kata} mrWhite={mrWhite} nama={nama} modePeran={modePeran} peran={peran} teksBacakan={teksBacakan} onTutup={() => { putarSuara('paper', { volume: 0.6 }); setBuka(false); }} />}
    </>
  );
}

export function IsiKata({ kata, mrWhite, tinggi = 320 }) {
  return (
    <KartuGeser tinggi={tinggi}>
      {mrWhite
        ? <div><div className="text-5xl">🤫</div><p className="text-2xl font-extrabold leading-tight">Kamu Mr. White</p><p className="text-sm font-semibold text-slate-600">Tidak punya kata. Pura-pura tahu!</p></div>
        : <div><p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">KATAMU</p><p className="font-display break-words text-4xl font-extrabold leading-tight text-slate-900">{kata}</p></div>}
    </KartuGeser>
  );
}

/* ───────────── Stepper angka (− xx +) ───────────── */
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
  const btn = 'grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-800 shadow-sm transition hover:bg-slate-50 active:scale-90 disabled:opacity-35';
  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={label}>
      <button type="button" className={btn} disabled={disabled || nilai <= min} onClick={() => { getar(10, 'impactLight'); putarSuara('minus', { volume: 0.7 }); onUbah(Math.max(min, nilai - langkah)); }} aria-label="Kurangi">
        <Minus className="h-4 w-4" />
      </button>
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
          className={`h-10 ${besar ? 'w-28 text-base' : 'w-14 text-lg'} rounded-xl border-2 border-[#2563EB] bg-white text-center font-extrabold tabular-nums text-slate-900 outline-none`}
        />
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => { if (!disabled) { getar(10, 'impactLight'); putarSuara('panelTap1', { volume: 0.5 }); setTeks(String(nilai)); setEdit(true); } }}
          title={disabled ? undefined : 'Ketuk untuk langsung isi angka'}
          className={`${besar ? 'min-w-[5rem] text-base' : 'min-w-[2.75rem] text-lg'} h-10 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-2 text-center font-extrabold tabular-nums text-slate-900 hover:border-[#2563EB] disabled:border-transparent disabled:bg-transparent`}
        >
          {besar ? Number(nilai).toLocaleString('id-ID') : nilai}
        </button>
      )}
      <button type="button" className={btn} disabled={disabled || nilai >= maks} onClick={() => { getar(10, 'impactLight'); putarSuara('plus', { volume: 0.7 }); onUbah(Math.min(maks, nilai + langkah)); }} aria-label="Tambah">
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}

/* ───────────── Saklar mode: 1 HP (kanan) ⇄ Online (kiri) ───────────── */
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

  const hitungPos = (x) => { const r = jalur.current.getBoundingClientRect(); const lebarKenop = 52; return Math.max(0, Math.min(1, (x - r.left - lebarKenop / 2) / (r.width - lebarKenop))); };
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

  const kiri = `calc(4px + ${pos} * (100% - 60px))`;
  return (
    <div className="w-full select-none">
      <div ref={jalur} className="relative h-14 overflow-hidden rounded-full border border-slate-200 bg-slate-100 text-slate-900 shadow-inner">
        <div className="absolute inset-y-0 left-0 bg-emerald-400/75" style={{ width: `${tahan * 100}%` }} />
        <span className={`pointer-events-none absolute left-4 top-1/2 flex -translate-y-1/2 items-center gap-1.5 text-xs font-extrabold transition-opacity sm:text-sm ${mode === 'offline' ? (isOnline ? 'text-slate-700 opacity-100' : 'opacity-45') : 'opacity-0'}`}>
          <Globe className="h-4 w-4 text-[#2563EB]" />
          <span>{isOnline ? 'Mode Online (Mabar)' : 'Online (Butuh Internet)'}</span>
        </span>
        <span className={`pointer-events-none absolute right-4 top-1/2 flex -translate-y-1/2 items-center gap-1.5 text-xs font-extrabold text-slate-700 transition-opacity sm:text-sm ${mode === 'online' ? 'opacity-100' : 'opacity-0'}`}>
          <span>Mode 1 HP</span>
          <Smartphone className="h-4 w-4 text-[#2563EB]" />
        </span>
        <div onPointerDown={turun} onPointerMove={gerak} onPointerUp={lepas} onPointerCancel={lepas} role="switch" aria-checked={mode === 'online'} aria-label="Mode permainan"
          style={{ left: kiri, transition: seret ? 'none' : 'left .25s cubic-bezier(.2,1.2,.4,1)', touchAction: 'none', background: mode === 'offline' ? '#FFFFFF' : '#2563EB', color: mode === 'offline' ? INK : '#FFFFFF' }}
          className="absolute top-1 grid h-12 w-[52px] cursor-grab place-items-center rounded-full border border-slate-200/80 shadow-md">
          {mode === 'offline' ? <Smartphone className="h-5 w-5 text-[#2563EB]" /> : <Globe className="h-5 w-5 text-white" />}
        </div>
      </div>
      <p className="mt-1.5 px-1 text-center text-xs font-semibold text-slate-500">
        {mode === 'offline'
          ? (!isOnline
            ? 'Sedang offline: Mode 1 HP tetap jalan penuh!'
            : (tahan > 0 ? `Tahan terus… ${Math.max(0, Math.ceil((1 - tahan) * 2))} detik lagi` : '← Geser kiri & tahan 2 detik untuk masuk Mode Online'))
          : 'Geser ke kanan untuk kembali ke Mode 1 HP →'}
      </p>
    </div>
  );
}

/* ───────────── Kartu rahasia LAYAR PENUH ───────────── */
export function KartuLayarPenuh({ atas, bawah, judul = 'KARTU RAHASIA', petunjuk = 'Tarik kartu ke atas untuk melihat katamu', warna = '#2563EB', teksBacakan, selaluTampilBawah = false }) {
  const pengaturan = usePengaturan();
  const [dy, setDy] = useState(0);
  const [seret, setSeret] = useState(false);
  const [tinggi, setTinggi] = useState(700);
  const [sudahIntip, setSudahIntip] = useState(false);
  const awal = useRef(0);
  const intipSaatSeret = useRef(false);
  const bg = warna === '#5B2EFF' ? '#2563EB' : warna;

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
    setDy(0);
  };

  const buka = Math.min(1, dy / Math.max(1, AMBANG_INTIP));
  const tampilBawah = Boolean(bawah) && (selaluTampilBawah || sudahIntip);

  return (
    <div className="fixed inset-0 z-40 overflow-hidden bg-[#F4F7FC] text-slate-900">
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 pb-28 pt-[26dvh] text-center">
        {atas}
      </div>

      <div onPointerDown={turun} onPointerMove={gerak} onPointerUp={lepas} onPointerCancel={lepas}
        style={{ background: `linear-gradient(160deg, ${bg}, #1D4ED8)`, transform: `translateY(${-dy}px)`, transition: seret ? 'none' : 'transform .32s cubic-bezier(.2,1.15,.4,1)', touchAction: 'none' }}
        className="absolute inset-0 z-10 flex cursor-grab flex-col items-center justify-center gap-3 rounded-b-[2.5rem] px-6 text-center text-white shadow-2xl">
        <div className="grid h-24 w-24 place-items-center rounded-3xl bg-white/15 backdrop-blur-sm" style={{ opacity: 1 - buka * 0.6 }}>
          <Eye className="h-12 w-12" />
        </div>
        <p className="font-display text-3xl font-extrabold sm:text-4xl">{judul}</p>
        <p className="max-w-xs text-base font-semibold text-white/90 sm:text-lg">{petunjuk}</p>
        <ChevronUp className="anim-goyang mt-3 h-12 w-12" aria-hidden />
        <div className="mt-2 h-1.5 w-20 rounded-full bg-white/50" aria-hidden />
      </div>

      {teksBacakan && pengaturan.bacakanPertanyaan !== false && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => bacakanTeks(teksBacakan)}
          aria-label="Bacakan kata"
          className="fixed right-4 top-1/2 z-30 flex min-h-[48px] -translate-y-1/2 items-center gap-1.5 rounded-2xl bg-amber-400 px-4 py-2 text-sm font-extrabold text-slate-950 shadow-lg active:translate-y-[calc(-50%+2px)]"
        >
          <Volume2 className="h-4 w-4" />
          <span>Bacakan</span>
        </button>
      )}

      {tampilBawah ? (
        <div className="fixed inset-x-0 bottom-0 z-20 mx-auto flex max-w-md flex-col gap-2 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {bawah}
        </div>
      ) : (
        !seret && (
          <div className="pointer-events-none fixed inset-x-0 bottom-6 z-20 mx-auto max-w-md px-5 text-center">
            <p className="anim-denyut inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow-lg">
              ↑ Tarik kartu ke atas dulu untuk lihat
            </p>
          </div>
        )
      )}
    </div>
  );
}
