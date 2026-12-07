'use client';
// Layar "sistem mengecek": hasil tidak diberikan dulu, semua pemain menunggu pemindaian selesai.
import { useEffect } from 'react';
import { ScanLine } from 'lucide-react';
import { putarSuara } from '@/lib/efek';

const TEKS = ['Mengumpulkan foto…', 'Membaca piksel target…', 'Menghitung selisih…', 'Menyusun podium…'];

export default function Mengecek({ hex }) {
  useEffect(() => {
    putarSuara('inhale', { volume: 0.75 });
    const t = setInterval(() => putarSuara('spitOut3', { volume: 0.4 }), 650);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
      <div
        className="relative h-56 w-56 overflow-hidden rounded-3xl border-2 border-white/30 shadow-[0_24px_60px_-10px_rgba(0,0,0,0.55)] sm:h-64 sm:w-64"
        style={{ background: hex || '#3B82F6' }}
      >
        <div
          className="absolute inset-x-0 h-2 bg-white shadow-[0_0_18px_6px_rgba(255,255,255,0.95)]"
          style={{ animation: 'pindai 1s ease-in-out infinite alternate' }}
        />
        <div className="absolute inset-0 grid place-items-center bg-black/10">
          <ScanLine className="h-14 w-14 text-white/85 drop-shadow" />
        </div>
      </div>
      <div className="space-y-1.5">
        <p className="font-display text-3xl font-extrabold text-white sm:text-4xl">Memindai Semua Foto…</p>
        <p className="text-base font-semibold text-white/80">Hasil muncul serentak setelah analisis selesai</p>
      </div>
      <div className="flex gap-2.5" aria-hidden>
        {TEKS.map((_, i) => (
          <span
            key={i}
            className="anim-denyut h-3 w-3 rounded-full bg-sky-300"
            style={{ animationDelay: `${i * 150}ms` }}
          />
        ))}
      </div>
    </div>
  );
}
