'use client';
// Bidik benda → jepret → kirim. Kemiripan TIDAK ditampilkan di sini: hasil baru muncul setelah semua pemain selesai dan sistem mengecek.
// Revisi: jendela foto dibuat KOTAK (tidak memanjang), kotak putih bidik lebih besar, dan saat kotak putih diarahkan
// ke benda, warna live dari bidikan dikirim ke induk → latar/border seluruh layar ikut berubah warna.
import { useEffect, useRef, useState } from 'react';
import { useKamera } from '@/hooks/useKamera';
import { Tombol } from '@/components/ui';
import { nada, getar } from '@/lib/efek';

export default function PengambilFoto({ onKirim, kirimLabel = 'Kirim foto ✅', batas, onWarnaLive }) {
  const kamera = useKamera();
  const [hasil, setHasil] = useState(null); // { hex, foto }
  const [kilat, setKilat] = useState(false);
  const [live, setLive] = useState(null); // warna di bidikan saat ini (tanpa memotret)
  const inputFile = useRef(null);

  useEffect(() => { kamera.mulai(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Pantau warna bidikan secara live (kotak putih diarahkan ke mana → layar ikut warnanya)
  useEffect(() => {
    if (kamera.status !== 'siap' || hasil) return;
    const id = setInterval(() => {
      const hex = kamera.sampel();
      if (hex) { setLive(hex); onWarnaLive?.(hex); }
    }, 200);
    return () => clearInterval(id);
  }, [kamera.status, hasil]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => onWarnaLive?.(null), []); // eslint-disable-line react-hooks/exhaustive-deps

  const efekJepret = () => { setKilat(true); nada(1200, 60, 'square', 0.12); getar(35); setTimeout(() => setKilat(false), 180); };
  const jepret = () => { const h = kamera.jepret(); if (h) { efekJepret(); setHasil(h); } };
  const dariFile = async (e) => { const f = e.target.files?.[0]; if (!f) return; const h = await kamera.dariFile(f); if (h) { efekJepret(); setHasil(h); } e.target.value = ''; };

  if (hasil) {
    return (
      <div className="flex flex-1 flex-col gap-3">
        {/* Jendela hasil: kotak, bukan memanjang */}
        <div className="relative mx-auto aspect-square w-full max-w-[520px] overflow-hidden rounded-2xl border-4 border-[#1A1033] bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={hasil.foto} alt="Hasil foto" className="h-full w-full object-contain" />
          <div className="absolute left-1/2 top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-1/2 border-4 border-white shadow-[0_0_0_2px_#1A1033]" aria-hidden />
        </div>
        <p className="text-center font-bold">Kotak putih = titik warna yang diukur. Hasilnya dirahasiakan sampai semua pemain selesai.</p>
        <div className="grid grid-cols-2 gap-3">
          <Tombol cepat warna="#FFFFFF" terang={false} className="!py-4 !text-xl" onClick={() => setHasil(null)}>🔄 Ulangi</Tombol>
          <Tombol cepat warna="#1A1033" className="!py-4 !text-xl" onClick={() => onKirim(hasil)}>{kirimLabel}</Tombol>
        </div>
        {batas}
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-3">
      {/* Jendela kamera: KOTAK (aspect-square) supaya tidak memanjang, kotak putih lebih besar */}
      <div className="relative mx-auto aspect-square w-full max-w-[520px] overflow-hidden rounded-2xl border-4 border-[#1A1033] bg-black"
        style={{ boxShadow: live ? `0 0 0 8px ${live}` : undefined }}>
        <video ref={kamera.pasangVideo} playsInline muted autoPlay className={`h-full w-full object-cover ${kamera.status === 'siap' ? '' : 'hidden'}`} />
        {kilat && <div className="absolute inset-0 bg-white" />}
        {kamera.status === 'siap' && (
          <>
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-md border-4 border-white shadow-[0_0_0_3px_#1A1033]" aria-hidden />
            <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-sm font-black text-white [text-shadow:0_1px_3px_#000]">Arahkan kotak putih ke bendanya — layar ikut warnanya</p>
          </>
        )}
        {kamera.status === 'minta' && <p className="p-6 text-center font-bold text-white">Meminta izin kamera…</p>}
        {kamera.status === 'galat' && (
          <div className="flex flex-col items-center gap-3 p-6 text-center text-white">
            <p className="font-bold">Kamera tidak bisa dibuka (butuh izin & HTTPS). Pakai kamera bawaan HP saja:</p>
            <Tombol cepat warna="#FFE14D" terang={false} kecil onClick={() => inputFile.current?.click()}>📷 Buka kamera HP</Tombol>
            <Tombol cepat warna="#FFFFFF" terang={false} kecil onClick={kamera.mulai}>Coba lagi</Tombol>
          </div>
        )}
      </div>
      <input ref={inputFile} type="file" accept="image/*" capture="environment" className="hidden" onChange={dariFile} />
      <Tombol cepat warna="#1A1033" className="!py-5 !text-3xl" disabled={kamera.status !== 'siap'} onClick={jepret}>📸 Jepret!</Tombol>
      {batas}
    </div>
  );
}
