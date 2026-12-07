'use client';
// components/ui/index.jsx — Komponen UI dasar modern bergaya aplikasi game: bersih, elevated, taktil, responsif.
import { createContext, useEffect, useState } from 'react';
import { useSisaMs } from '@/hooks/useSisaMs';
import { usePengaturan } from '@/hooks/useIzin';
import { WARNA_TEMA } from '@/lib/pengaturan.js';
import { useMuat } from './Muat';
import VisualGame from './VisualGame';
import { getar, getarDetikTerakhir, putarSuara } from '@/lib/efek';

export const INK = '#0F172A';

export function Layar({ warna = '#F4F7FC', lebar = 'game', arena = false, children, className = '' }) {
  const p = usePengaturan();
  const tema = WARNA_TEMA[p.tema] || WARNA_TEMA.ungu;
  const pakaiTema = !warna || warna === '#FFF8E7' || warna === '#F4F7FC';
  const bg = pakaiTema ? tema.latar : warna;
  const fg = pakaiTema ? tema.teks : INK;
  const maxWidthClass = lebar === 'dashboard' ? 'max-w-5xl' : 'max-w-lg';
  const outerH = arena ? 'h-[calc(100dvh-var(--bar,0px))] overflow-hidden' : 'min-h-[calc(100dvh-var(--bar,0px))]';
  const mainClass = arena
    ? `mx-auto flex h-full w-full ${maxWidthClass} flex-col gap-2.5 overflow-hidden px-3.5 py-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-5 ${className}`
    : `mx-auto flex min-h-[calc(100dvh-var(--bar,0px))] w-full ${maxWidthClass} flex-col gap-4 px-4 py-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 ${className}`;
  return (
    <div style={{ background: bg, color: fg }} className={`${outerH} w-full transition-colors duration-200`}>
      <main className={mainClass}>
        {children}
      </main>
    </div>
  );
}

/* Tombol utama bergaya game-app modern dengan respons suara, haptik, dan cooldown universal 0,5 detik. */
export function Tombol({ warna = '#2563EB', terang = true, kecil = false, cepat = false, tanpaSuara = false, muat, className = '', style, onClick, children, ...props }) {
  const { jalankan, otomatis, cooldown } = useMuat();
  const pakai = !cepat && (muat ?? otomatis) && typeof onClick === 'function';
  const warnaPakai = warna === '#5B2EFF' ? '#2563EB' : warna;
  const saatKlik = (e) => {
    getar(12, 'impactLight');
    if (!tanpaSuara) putarSuara('button', { volume: 0.55 });
    return onClick?.(e);
  };
  const dibungkus = cooldown(typeof onClick === 'function' ? saatKlik : () => { getar(12, 'impactLight'); if (!tanpaSuara) putarSuara('button', { volume: 0.55 }); });
  const klik = pakai ? (e) => jalankan(() => { getar(12, 'impactLight'); if (!tanpaSuara) putarSuara('button', { volume: 0.55 }); return onClick(e); }) : dibungkus;
  const isPutih = warnaPakai === '#FFFFFF' || warnaPakai === '#ffffff';
  return (
    <button
      {...props}
      onClick={klik}
      style={{ background: warnaPakai, color: terang ? '#FFFFFF' : INK, ...style }}
      className={`inline-flex items-center justify-center gap-2 rounded-2xl font-extrabold transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#2563EB]/35 disabled:opacity-45 disabled:shadow-none ${
        isPutih ? 'border border-slate-200 shadow-sm hover:bg-slate-50' : 'shadow-[0_6px_16px_-4px_rgba(15,23,42,0.22)] hover:brightness-105'
      } ${kecil ? 'min-h-[44px] px-4 py-2 text-sm sm:text-base' : 'min-h-[52px] px-5 py-3 text-base sm:min-h-[56px] sm:text-lg'} ${className}`}
    >
      {children}
    </button>
  );
}

export function Kartu({ className = '', children, style }) {
  return (
    <div
      style={style}
      className={`rounded-3xl border border-slate-200/80 bg-white p-4 text-slate-900 shadow-[0_8px_24px_-8px_rgba(15,23,42,0.08)] ${className}`}
    >
      {children}
    </div>
  );
}

/* Bar waktu: bar horizontal ramping & angka detik. Getar singkat tiap detik pada 3 detik terakhir. */
export function BarWaktu({ sisaMs, totalMs, versi }) {
  const s = useSisaMs(sisaMs, versi);
  const persen = totalMs ? Math.min(100, (s / totalMs) * 100) : 0;
  const detik = Math.ceil(s / 1000);
  useEffect(() => {
    if (detik > 0 && detik <= 3 && totalMs) getarDetikTerakhir(s);
  }, [detik]); // eslint-disable-line react-hooks/exhaustive-deps
  const mepet = detik <= 3 && totalMs;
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

export function Detik({ sisaMs, versi, className = '' }) {
  const s = useSisaMs(sisaMs, versi);
  return <span className={`tabular-nums ${className}`}>{Math.ceil(s / 1000)}</span>;
}

// Layar tunggu / pesan tengah
export function Pesan({ emoji, judul, isi, anim = true }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
      {emoji && <div className={`text-7xl ${anim ? 'anim-pop' : ''}`}>{emoji}</div>}
      <h2 className="font-display text-3xl font-extrabold leading-tight">{judul}</h2>
      {isi && <p className="text-base font-medium opacity-80 sm:text-lg">{isi}</p>}
    </div>
  );
}

export function Judul({ children, kecil }) {
  return <h1 className={`font-display ${kecil ? 'text-2xl' : 'text-3xl sm:text-4xl'} font-extrabold leading-tight tracking-tight`}>{children}</h1>;
}

export function Chip({ aktif, children, onClick, className = '', ...props }) {
  return (
    <button
      {...props}
      aria-pressed={aktif}
      onClick={(e) => { getar(10, 'impactLight'); putarSuara('panelTap1', { volume: 0.6 }); onClick?.(e); }}
      className={`min-h-[40px] rounded-xl border px-3.5 py-1.5 text-sm font-bold transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#2563EB]/35 ${
        aktif
          ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-sm shadow-blue-500/25'
          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
      } disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}

// Tombol juri: Sah / Tidak sah
export function TombolJuri({ suaraSaya, onNilai }) {
  const { cooldown } = useMuat();
  return (
    <div className="grid grid-cols-2 gap-3">
      <Tombol
        tanpaSuara
        warna="#10B981"
        terang
        onClick={cooldown(() => { getar([20, 25, 35], 'impactMedium'); putarSuara('ding', { volume: 0.8 }); onNilai(true); })}
        disabled={suaraSaya !== null && suaraSaya !== undefined}
        className={suaraSaya === true ? 'ring-4 ring-emerald-300' : ''}
      >
        👍 Sah
      </Tombol>
      <Tombol
        tanpaSuara
        warna="#EF4444"
        terang
        onClick={cooldown(() => { getar([45, 30, 45], 'impactMedium'); putarSuara('fart', { volume: 0.75 }); onNilai(false); })}
        disabled={suaraSaya !== null && suaraSaya !== undefined}
        className={suaraSaya === false ? 'ring-4 ring-rose-300' : ''}
      >
        👎 Tidak
      </Tombol>
    </div>
  );
}

/* ───────────── PopUp custom (pengganti alert/confirm native) ───────────── */
const PopUiContext = createContext(null);
let _setPopUp = null;

export function PopUpProvider({ children }) {
  const [data, setData] = useState(null);
  useEffect(() => {
    _setPopUp = (v) => {
      if (v) putarSuara('panelTap', { volume: 0.6 });
      setData(v);
    };
    return () => { _setPopUp = null; };
  }, []);
  const tutup = (hasil) => { putarSuara('panelTap1', { volume: 0.55 }); data?.selesai?.(hasil); setData(null); };
  return (
    <PopUiContext.Provider value={true}>
      {children}
      {data && (
        <div className="fixed inset-0 z-[120] grid place-items-center bg-slate-950/60 p-5 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={data.judul}>
          <div className="anim-pop w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 text-center text-slate-900 shadow-2xl">
            {(data.gambar || data.gameId) ? (
              <div className="mx-auto mb-3 aspect-[4/3] w-40 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm">
                <VisualGame id={data.gameId} gambar={data.gambar} nama={data.judul} eager paksaAnimasi klikUntukLihat />
              </div>
            ) : data.emoji ? <div className="mb-2 text-5xl">{data.emoji}</div> : null}
            <h2 className="font-display text-2xl font-extrabold leading-tight text-slate-900">{data.judul}</h2>
            {data.isi && <p className="mt-2 whitespace-pre-line text-sm font-medium leading-relaxed text-slate-600">{data.isi}</p>}
            <div className="mt-5 flex flex-col gap-2.5">
              {(data.tombol ?? [{ label: 'Oke', warna: '#2563EB' }]).map((t, i) => {
                const bg = t.warna === '#5B2EFF' ? '#2563EB' : (t.warna ?? '#2563EB');
                const isPutih = bg === '#FFFFFF' || bg === '#ffffff';
                return (
                  <button
                    key={i}
                    onClick={() => tutup(t.nilai ?? (i === 0))}
                    style={{ background: bg, color: isPutih ? '#0F172A' : '#FFFFFF' }}
                    className={`min-h-[50px] rounded-2xl px-6 py-3 text-base font-extrabold transition active:scale-[0.98] ${
                      isPutih ? 'border border-slate-200 bg-slate-50 hover:bg-slate-100' : 'shadow-md hover:brightness-105'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </PopUiContext.Provider>
  );
}

export const usePopUp = () => ({
  tanya: ({ judul, isi, emoji, gambar, gameId, tombol, labelYa, labelTidak }) => new Promise((selesai) => {
    _setPopUp?.({
      judul,
      isi,
      emoji,
      gambar,
      gameId,
      tombol: tombol ?? [
        { label: labelTidak || 'Tidak', warna: '#FFFFFF', nilai: false },
        { label: labelYa || 'Ya', warna: '#EF4444', nilai: true },
      ],
      selesai: (v) => selesai(Boolean(v)),
    });
  }),
  beritahu: ({ judul, isi, emoji, gambar, gameId, tombol }) => new Promise((selesai) => {
    _setPopUp?.({ judul, isi, emoji, gambar, gameId, tombol: tombol ?? [{ label: 'Mengerti', warna: '#2563EB' }], selesai: () => selesai() });
  }),
});
