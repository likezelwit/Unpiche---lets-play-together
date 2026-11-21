'use client';
// Layar "sistem mengecek": hasil tidak diberikan dulu, semua pemain menunggu pemindaian selesai.
import { useEffect } from 'react';
import { putarSuara } from '@/lib/efek';
const TEKS = ['Mengumpulkan foto…', 'Membaca warna benda…', 'Membandingkan dengan target…', 'Menghitung persen…'];
export default function Mengecek({ hex }) {
  useEffect(() => {
    putarSuara('inhale', { volume: 0.75 });
    const t = setInterval(() => putarSuara('spitOut3', { volume: 0.4 }), 650);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
      <div className="relative h-44 w-44 overflow-hidden rounded-3xl border-4 border-[#1A1033]" style={{ background: hex || '#fff' }}>
        <div className="absolute inset-x-0 h-1.5 bg-white shadow-[0_0_14px_6px_#fff]" style={{ animation: 'pindai 1s ease-in-out infinite alternate' }} />
      </div>
      <p className="text-3xl font-black">🔍 Sistem sedang mengecek…</p>
      <p className="text-lg font-bold">Hasil muncul setelah semua foto diperiksa</p>
      <div className="flex gap-2" aria-hidden>{TEKS.map((_, i) => <span key={i} className="anim-denyut h-3 w-3 rounded-full bg-[#1A1033]" style={{ animationDelay: `${i * 150}ms` }} />)}</div>
    </div>
  );
}
