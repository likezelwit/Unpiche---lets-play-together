'use client';
// Banner hitung mundur: angka besar di atas warna target yang perlahan turun ke bawah seiring waktu habis.
import { Detik } from '@/components/ui';

export default function TangkiWarna({ target, sisaMs, totalMs, versi, tinggi = 120, angka }) {
  const persen = Math.max(0, Math.min(100, (sisaMs / totalMs) * 100));
  const mepet = persen < 20;
  return (
    <div className="relative w-full overflow-hidden rounded-2xl border-4 border-[#1A1033] bg-[repeating-conic-gradient(#EDE7D6_0_25%,#FFF8E7_0_50%)] bg-[length:20px_20px]" style={{ height: tinggi }} role="timer">
      <div className="absolute inset-x-0 bottom-0 transition-[height] duration-200 ease-linear" style={{ height: `${persen}%`, background: target.hex }} />
      <div className={`absolute inset-0 flex flex-col items-center justify-center ${mepet ? 'anim-denyut' : ''}`}>
        <span className="text-6xl font-black leading-none text-white [-webkit-text-stroke:3px_#1A1033] [paint-order:stroke_fill] [text-shadow:0_4px_0_#1A1033]">{angka ?? <Detik sisaMs={sisaMs} versi={versi} />}</span>
        <span className="mt-1 rounded-lg border-2 border-[#1A1033] bg-white px-2 text-sm font-black">cari: {target.nama}</span>
      </div>
    </div>
  );
}
