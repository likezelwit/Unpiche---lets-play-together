'use client';
// Tangki warna penuh layar (atau banner): warna target memenuhi layar dan perlahan turun ke bawah mengikuti timer.
import { Detik } from '@/components/ui';
import { useSisaMs } from '@/hooks/useSisaMs';
import { warnaTeks } from '@/engine/warna.js';

export default function TangkiWarna({
  target,
  sisaMs,
  totalMs,
  versi,
  tinggi = 104,
  angka,
  fullScreen = false,
  sub,
  children,
}) {
  const sisaLive = useSisaMs(sisaMs, versi);
  const sisaDipakai = versi !== undefined ? sisaLive : sisaMs;
  const persen = totalMs ? Math.max(0, Math.min(100, (sisaDipakai / totalMs) * 100)) : 0;
  const detik = Math.max(0, Math.ceil((sisaDipakai || 0) / 1000));
  const mepet = persen < 20;
  const teksKontras = warnaTeks(target.hex);

  if (fullScreen) {
    return (
      <div
        className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-slate-950 text-white"
        role="timer"
        aria-label={`${detik} detik tersisa untuk berburu warna ${target.nama}`}
      >
        {/* Cairan warna penuh layar yang terus turun mengikuti timer */}
        <div
          className="absolute inset-x-0 bottom-0 transition-[height] duration-150 ease-linear"
          style={{ height: `${persen}%`, background: target.hex }}
        >
          <div className="h-1.5 w-full bg-white/45 shadow-[0_0_20px_rgba(255,255,255,0.65)]" />
        </div>

        {/* Vignette lembut agar teks tengah selalu kontras */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: 'radial-gradient(circle at 50% 48%, rgba(15,23,42,0.28), rgba(15,23,42,0.52) 85%)' }}
        />

        {/* Baris atas: badge ronde di kanan agar tombol < kiri atas lega */}
        <div className="relative z-10 flex shrink-0 items-center justify-end gap-2 pl-16 pr-4 pt-[max(0.65rem,env(safe-area-inset-top))]">
          {sub && (
            <span className="rounded-2xl border border-white/20 bg-slate-950/60 px-4 py-2 text-sm font-extrabold text-white backdrop-blur-md">
              {sub}
            </span>
          )}
        </div>

        {/* Tengah layar: Timer hitung mundur besar + nama warna target */}
        <div className={`relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center gap-4 px-5 text-center ${mepet ? 'anim-denyut' : ''}`}>
          <div className="flex flex-col items-center gap-2 rounded-[2rem] border border-white/25 bg-slate-950/55 px-8 py-6 shadow-2xl backdrop-blur-md">
            <span className="rounded-full bg-white/15 px-4 py-1 text-xs font-extrabold uppercase tracking-widest text-white/90">
              Berburu Warna
            </span>
            <div className="font-display text-[5.5rem] font-black leading-none tabular-nums text-white drop-shadow-md sm:text-[7rem]">
              {angka ?? detik}
            </div>
            <p className="font-display text-2xl font-extrabold leading-tight text-white sm:text-3xl">
              {target.nama.toUpperCase()}
            </p>
            <div className="mt-1 inline-flex items-center gap-2 rounded-xl bg-black/35 px-3 py-1.5">
              <span className="h-5 w-5 rounded-md border border-white/40" style={{ background: target.hex }} />
              <span className="font-mono text-sm font-extrabold text-white/90">{target.hex}</span>
            </div>
          </div>
        </div>

        {/* Area bawah: tombol Lanjut Foto muncul setelah 10 detik */}
        <div className="relative z-10 shrink-0 px-4 pb-[max(1.2rem,env(safe-area-inset-bottom))] pt-2">
          <div className="mx-auto w-full max-w-lg">{children}</div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative w-full overflow-hidden rounded-3xl border border-white/25 bg-slate-950/60 shadow-[0_12px_28px_-8px_rgba(0,0,0,0.45)] backdrop-blur-md"
      style={{ height: tinggi }}
      role="timer"
    >
      <div
        className="absolute inset-x-0 bottom-0 transition-[height] duration-200 ease-linear"
        style={{ height: `${persen}%`, background: target.hex }}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/15 via-transparent to-black/25" />
      <div className={`relative z-10 flex h-full items-center justify-between px-4 ${mepet ? 'anim-denyut' : ''}`}>
        <div className="min-w-0 text-left">
          <span className="inline-block rounded-full bg-slate-950/60 px-3 py-0.5 text-xs font-extrabold uppercase tracking-wider text-white/90 backdrop-blur-sm">
            Target Warna
          </span>
          <p
            className="mt-0.5 truncate font-display text-2xl font-extrabold leading-tight drop-shadow-sm sm:text-3xl"
            style={{ color: persen > 48 ? teksKontras : '#FFFFFF' }}
          >
            {target.nama}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end">
          <span className="rounded-2xl bg-slate-950/75 px-4 py-2 font-display text-3xl font-black leading-none text-white shadow-inner backdrop-blur-sm sm:text-4xl">
            {angka ?? <Detik sisaMs={sisaMs} versi={versi} />}
          </span>
        </div>
      </div>
    </div>
  );
}
