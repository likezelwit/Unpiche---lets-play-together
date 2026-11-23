'use client';
// components/ui/index.jsx — Komponen dasar bergaya neo-brutalis: border tebal, bayangan keras, tombol besar.
import { createContext, useEffect, useState } from 'react';
import { useSisaMs } from '@/hooks/useSisaMs';
import { usePengaturan } from '@/hooks/useIzin';
import { WARNA_TEMA } from '@/lib/pengaturan.js';
import { useMuat } from './Muat';
import VisualGame from './VisualGame';
import { getar, getarDetikTerakhir, putarSuara } from '@/lib/efek';

export const INK = '#1A1033';

export function Layar({ warna = '#FFF8E7', children, className = '' }) {
  const p = usePengaturan();
  const tema = WARNA_TEMA[p.tema] || WARNA_TEMA.ungu;
  const pakaiTema = !warna || warna === '#FFF8E7';
  const bg = pakaiTema ? tema.latar : warna;
  const fg = pakaiTema ? tema.teks : INK;
  return (
    <div style={{ background: bg, color: fg }} className="min-h-[calc(100dvh-var(--bar,0px))] w-full">
      <main className={`mx-auto flex min-h-[calc(100dvh-var(--bar,0px))] w-full max-w-md flex-col gap-4 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] ${className}`}>
        {children}
      </main>
    </div>
  );
}

/* Tombol utama. Bila `muat` aktif, setiap ketukan menampilkan loading (durasi menyesuaikan kecepatan HP/koneksi) sebelum
   tindakan dijalankan. Mode 1 HP: aktif otomatis. Tambahkan `cepat` untuk tombol yang butuh respons instan (mis. Benar/Lewati).
   SEMUA tombol juga kena cooldown universal 0,5 detik (anti ketuk ganda) lewat useMuat().cooldown. */
export function Tombol({ warna = '#5B2EFF', terang = true, kecil = false, cepat = false, tanpaSuara = false, muat, className = '', style, onClick, children, ...props }) {
  const { jalankan, otomatis, cooldown } = useMuat();
  const pakai = !cepat && (muat ?? otomatis) && typeof onClick === 'function';
  const saatKlik = (e) => {
    getar(12, 'impactLight');
    if (!tanpaSuara) putarSuara('button', { volume: 0.55 });
    return onClick?.(e);
  };
  const dibungkus = cooldown(typeof onClick === 'function' ? saatKlik : () => { getar(12, 'impactLight'); if (!tanpaSuara) putarSuara('button', { volume: 0.55 }); });
  const klik = pakai ? (e) => jalankan(() => { getar(12, 'impactLight'); if (!tanpaSuara) putarSuara('button', { volume: 0.55 }); return onClick(e); }) : dibungkus;
  return (
    <button
      {...props}
      onClick={klik}
      style={{ background: warna, color: terang ? '#fff' : INK, ...style }}
      className={`rounded-2xl border-4 border-[#1A1033] font-black shadow-[5px_5px_0_#1A1033] transition active:translate-x-[3px] active:translate-y-[3px] active:shadow-[2px_2px_0_#1A1033] disabled:opacity-40 disabled:shadow-none ${kecil ? 'min-h-[52px] px-5 py-3 text-lg' : 'min-h-[64px] px-6 py-4 text-2xl'} ${className}`}
    >
      {children}
    </button>
  );
}

export function Kartu({ className = '', children, style }) {
  return <div style={style} className={`rounded-2xl border-4 border-[#1A1033] bg-white p-4 text-[#1A1033] shadow-[5px_5px_0_#1A1033] ${className}`}>{children}</div>;
}

/* Bar waktu: bar horizontal + angka detik. Getar singkat tiap detik pada 3 detik terakhir. */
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
      <div className="h-5 flex-1 overflow-hidden rounded-full border-4 border-[#1A1033] bg-white">
        <div className="h-full transition-[width] duration-100 ease-linear" style={{ width: `${persen}%`, background: mepet ? '#FF3B3B' : '#1A1033' }} />
      </div>
      <span className="w-10 text-right text-2xl font-black tabular-nums">{detik}</span>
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
      <h2 className="text-3xl font-black leading-tight">{judul}</h2>
      {isi && <p className="text-lg font-medium">{isi}</p>}
    </div>
  );
}

export function Judul({ children, kecil }) {
  return <h1 className={`${kecil ? 'text-2xl' : 'text-4xl'} font-black leading-tight`}>{children}</h1>;
}

export function Chip({ aktif, children, onClick, ...props }) {
  return (
    <button {...props} aria-pressed={aktif}
      onClick={(e) => { getar(10, 'impactLight'); putarSuara('panelTap1', { volume: 0.6 }); onClick?.(e); }}
      className={`min-h-[44px] rounded-full border-4 border-[#1A1033] px-4 py-2 text-base font-black transition ${aktif ? 'bg-[#1A1033] text-white' : 'bg-white'} disabled:opacity-60`}>
      {children}
    </button>
  );
}

// Tombol juri: Sah / Tidak sah (cepat = tanpa overlay loading, tapi tetap kena cooldown universal)
export function TombolJuri({ suaraSaya, onNilai }) {
  const { cooldown } = useMuat();
  return (
    <div className="grid grid-cols-2 gap-3">
      <Tombol tanpaSuara warna="#2EE6A6" terang={false} onClick={cooldown(() => { getar([20, 25, 35], 'impactMedium'); putarSuara('ding', { volume: 0.8 }); onNilai(true); })} disabled={suaraSaya !== null && suaraSaya !== undefined} className={suaraSaya === true ? 'ring-4 ring-[#1A1033]' : ''}>👍 Sah</Tombol>
      <Tombol tanpaSuara warna="#FF5CA8" terang={false} onClick={cooldown(() => { getar([45, 30, 45], 'impactMedium'); putarSuara('fart', { volume: 0.75 }); onNilai(false); })} disabled={suaraSaya !== null && suaraSaya !== undefined} className={suaraSaya === false ? 'ring-4 ring-[#1A1033]' : ''}>👎 Tidak</Tombol>
    </div>
  );
}

/* ───────────── PopUp custom (pengganti alert/confirm native) ─────────────
   Pakai: const { tanya, beritahu } = usePopUp();
   tanya({ judul, isi, emoji, tombol }) → Promise<boolean>  (default tombol: Ya/Tidak)
   beritahu({ judul, isi, emoji }) → Promise<void>
   Cara: bungkus seluruh app di <PopUpProvider>. */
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
        <div className="fixed inset-0 z-[120] grid place-items-center bg-[#1A1033]/75 p-5 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label={data.judul}>
          <div className="anim-pop w-full max-w-sm rounded-3xl border-4 border-[#1A1033] bg-[#FFF8E7] p-6 text-center shadow-[6px_6px_0_#1A1033]">
            {(data.gambar || data.gameId) ? (
              <div className="mx-auto mb-3 aspect-[4/3] w-36 overflow-hidden rounded-2xl border-4 border-[#1A1033] bg-white shadow-[3px_3px_0_#1A1033]">
                <VisualGame id={data.gameId} gambar={data.gambar} nama={data.judul} eager paksaAnimasi klikUntukLihat />
              </div>
            ) : data.emoji ? <div className="mb-2 text-6xl">{data.emoji}</div> : null}
            <h2 className="text-2xl font-black leading-tight">{data.judul}</h2>
            {data.isi && <p className="mt-2 whitespace-pre-line text-base font-medium">{data.isi}</p>}
            <div className="mt-5 flex flex-col gap-3">
              {(data.tombol ?? [{ label: 'Oke', warna: '#5B2EFF' }]).map((t, i) => (
                <button key={i} onClick={() => tutup(t.nilai ?? (i === 0))} style={{ background: t.warna ?? '#5B2EFF', color: t.warna === '#FFFFFF' ? '#1A1033' : '#fff' }}
                  className="min-h-[56px] rounded-2xl border-4 border-[#1A1033] px-6 py-3 text-xl font-black shadow-[4px_4px_0_#1A1033] active:translate-y-[2px]">
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </PopUiContext.Provider>
  );
}
export const usePopUp = () => ({
  tanya: ({ judul, isi, emoji, gambar, gameId, tombol }) => new Promise((selesai) => {
    _setPopUp?.({ judul, isi, emoji, gambar, gameId, tombol: tombol ?? [{ label: 'Tidak', warna: '#FFFFFF' }, { label: 'Ya', warna: '#FF5CA8' }], selesai: (v) => selesai(Boolean(v)) });
  }),
  beritahu: ({ judul, isi, emoji, gambar, gameId, tombol }) => new Promise((selesai) => {
    _setPopUp?.({ judul, isi, emoji, gambar, gameId, tombol: tombol ?? [{ label: 'Oke', warna: '#5B2EFF' }], selesai: () => selesai() });
  }),
});
