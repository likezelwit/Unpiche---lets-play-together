'use client';
// components/ui/index.jsx — Komponen dasar bergaya neo-brutalis: border tebal, bayangan keras, tombol besar.
import { useSisaMs } from '@/hooks/useSisaMs';
import { useCooldown } from '@/hooks/useCooldown';
import { useMuat } from './Muat';

export const INK = '#1A1033';

export function Layar({ warna = '#FFF8E7', children, className = '' }) {
  return (
    <div style={{ background: warna }} className="min-h-[calc(100dvh-var(--bar,0px))] w-full text-[#1A1033]">
      <main className={`mx-auto flex min-h-[calc(100dvh-var(--bar,0px))] w-full max-w-md flex-col gap-4 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] ${className}`}>
        {children}
      </main>
    </div>
  );
}

/* Tombol utama. SETIAP tombol punya cooldown 0,5 detik anti ketuk ganda.
   Tambahkan `muat` hanya untuk tindakan penting (mis. buat room) → tampil loading layar penuh 0,5 dtk.
   `cepat` tetap ada untuk aksi yang harus instan (skor juri), tapi cooldown tetap jalan. */
export function Tombol({ warna = '#5B2EFF', terang = true, kecil = false, cepat = false, muat, className = '', style, onClick, children, ...props }) {
  const { jalankan } = useMuat();
  const { dingin, bungkus } = useCooldown();
  const pakaiMuat = muat === true && typeof onClick === 'function'; // loading layar penuh hanya bila diminta eksplisit
  const klik = typeof onClick !== 'function' ? undefined
    : pakaiMuat ? (e) => bungkus(() => jalankan(() => onClick(e))) : bungkus(onClick);
  return (
    <button
      {...props}
      onClick={klik}
      disabled={props.disabled || dingin}
      style={{ background: warna, color: terang ? '#fff' : INK, ...style }}
      className={`rounded-2xl border-4 border-[#1A1033] font-black shadow-[5px_5px_0_#1A1033] transition active:translate-x-[3px] active:translate-y-[3px] active:shadow-[2px_2px_0_#1A1033] disabled:opacity-40 disabled:shadow-none ${kecil ? 'min-h-[52px] px-5 py-3 text-lg' : 'min-h-[64px] px-6 py-4 text-2xl'} ${className}`}
    >
      {children}
    </button>
  );
}

export function Kartu({ className = '', children, style }) {
  return <div style={style} className={`rounded-2xl border-4 border-[#1A1033] bg-white p-4 shadow-[5px_5px_0_#1A1033] ${className}`}>{children}</div>;
}

export function BarWaktu({ sisaMs, totalMs, versi }) {
  const s = useSisaMs(sisaMs, versi);
  const persen = totalMs ? Math.min(100, (s / totalMs) * 100) : 0;
  return (
    <div className="flex items-center gap-3" role="timer" aria-label={`${Math.ceil(s / 1000)} detik tersisa`}>
      <div className="h-5 flex-1 overflow-hidden rounded-full border-4 border-[#1A1033] bg-white">
        <div className="h-full bg-[#1A1033] transition-[width] duration-100 ease-linear" style={{ width: `${persen}%` }} />
      </div>
      <span className="w-10 text-right text-2xl font-black tabular-nums">{Math.ceil(s / 1000)}</span>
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
  const { dingin, bungkus } = useCooldown();
  return (
    <button {...props} onClick={onClick ? bungkus(onClick) : undefined} disabled={props.disabled || dingin} aria-pressed={aktif}
      className={`min-h-[44px] rounded-full border-4 border-[#1A1033] px-4 py-2 text-base font-black transition ${aktif ? 'bg-[#1A1033] text-white' : 'bg-white'} disabled:opacity-60`}>
      {children}
    </button>
  );
}

// Tombol juri: Sah / Tidak sah
export function TombolJuri({ suaraSaya, onNilai }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Tombol warna="#2EE6A6" terang={false} onClick={() => onNilai(true)} disabled={suaraSaya !== null && suaraSaya !== undefined} className={suaraSaya === true ? 'ring-4 ring-[#1A1033]' : ''}>👍 Sah</Tombol>
      <Tombol warna="#FF5CA8" terang={false} onClick={() => onNilai(false)} disabled={suaraSaya !== null && suaraSaya !== undefined} className={suaraSaya === false ? 'ring-4 ring-[#1A1033]' : ''}>👎 Tidak</Tombol>
    </div>
  );
}
