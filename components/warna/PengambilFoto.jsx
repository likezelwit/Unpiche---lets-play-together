'use client';
// Bidik benda → jepret → kirim. Kemiripan TIDAK ditampilkan di sini: hasil baru muncul setelah semua pemain selesai dan sistem mengecek.
//
// Revisi (sesuai permintaan):
//   • Jendela foto (video) jadi KOTAK (aspect-square), bukan memanjang seperti sebelumnya.
//   • Kotak putih (titik bidik) diperbesar (h-24 w-24 = 96px, sebelumnya 48px).
//   • Border kotak putih & latar belakang area kamera ikut warna target (`warnaTarget`) — bukan putih statis.
//     Saat kotak diarahkan ke benda, area kamera akan "berwarna" mengikuti target → membantu pemain menyamakan.
import { useEffect, useRef, useState } from 'react';
import { useKamera } from '@/hooks/useKamera';
import { Tombol } from '@/components/ui';
import { putarSuara, getar, preloadSuara } from '@/lib/efek';

export default function PengambilFoto({ onKirim, kirimLabel = 'Kirim foto ✅', batas, warnaTarget, tanpaBidik = false }) {
  const kamera = useKamera();
  const [hasil, setHasil] = useState(null); // { hex, foto }
  const [kilat, setKilat] = useState(false);
  const [sedangKirim, setSedangKirim] = useState(false);
  const inputFile = useRef(null);

  useEffect(() => { preloadSuara('camera'); kamera.mulai(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const efekJepret = () => { setKilat(true); putarSuara('camera', { volume: 0.95 }); getar(35); setTimeout(() => setKilat(false), 180); };
  const jepret = () => { const h = kamera.jepret(efekJepret); if (h) setHasil(h); };
  const dariFile = async (e) => { const f = e.target.files?.[0]; if (!f) return; const h = await kamera.dariFile(f); if (h) { efekJepret(); setHasil(h); } e.target.value = ''; };

  // Warna border & glow kotak bidik = warna target (bila ada). Bila tak ada, default putih.
  const warnaBorder = warnaTarget || '#FFFFFF';
  // Warna teks petunjuk di atas video: kontras dengan warna target.
  const teksGelap = warnaTarget && (() => { try { const h = warnaTarget.replace('#', ''); const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16); return (r * 299 + g * 587 + b * 114) / 1000 > 150; } catch { return false; } })();

  if (hasil) {
    return (
      <div className="flex flex-1 flex-col gap-3">
        {/* Foto utuh termasuk area di luar kotak putih ikut terfoto & terlihat */}
        <div className="relative mx-auto aspect-square w-full max-w-sm items-center justify-center overflow-hidden rounded-2xl border-4 bg-black" style={{ borderColor: warnaBorder, boxShadow: `0 0 0 3px ${warnaTarget ? warnaTarget + '40' : '#1A1033'}` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={hasil.foto} alt="Hasil foto" className="h-full w-full object-contain" />
          {!tanpaBidik && (
            <div className="pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-md border-4 shadow-[0_0_0_3px_rgba(0,0,0,0.5)]" style={{ borderColor: warnaBorder }} aria-hidden />
          )}
        </div>
        <p className="text-center text-sm font-bold">
          {tanpaBidik
            ? 'Foto barang sudah siap dikirim untuk dinilai teman-teman.'
            : 'Seluruh gambar ikut terfoto! Kotak tengah = titik warna yang diukur.'}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Tombol cepat tanpaSuara warna="#FFFFFF" terang={false} disabled={sedangKirim} className="!py-4 !text-xl" onClick={() => { putarSuara('reset', { volume: 0.7 }); setHasil(null); }}>🔄 Ulangi</Tombol>
          <Tombol cepat tanpaSuara warna="#1A1033" disabled={sedangKirim} className="!py-4 !text-xl" onClick={() => {
            if (sedangKirim) return;
            setSedangKirim(true);
            putarSuara('takeClose', { volume: 0.75 });
            onKirim(hasil);
          }}>{sedangKirim ? 'Mengirim…' : kirimLabel}</Tombol>
        </div>
        {batas}
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-3">
      <div className="relative mx-auto aspect-square w-full max-w-sm items-center justify-center overflow-hidden rounded-2xl border-4 bg-black" style={{ borderColor: warnaBorder }}>
        <video ref={kamera.pasangVideo} playsInline muted autoPlay className={`h-full w-full object-cover ${kamera.status === 'siap' ? '' : 'hidden'}`} />
        {kilat && <div className="absolute inset-0 bg-white" />}
        {kamera.status === 'siap' && (
          <>
            {!tanpaBidik && (
              <div className="pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-md border-4 shadow-[0_0_0_3px_rgba(0,0,0,0.5)]" style={{ borderColor: warnaBorder }} aria-hidden />
            )}
            <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-sm font-black [text-shadow:0_1px_3px_#000]" style={{ color: teksGelap ? '#1A1033' : '#fff' }}>
              {tanpaBidik ? 'Arahkan kamera ke barangnya' : 'Arahkan kotak ke bendanya'}
            </p>
          </>
        )}
        {kamera.status === 'minta' && <p className="p-6 text-center font-bold text-white">Menyiapkan kamera…</p>}
        {kamera.status === 'galat' && (
          <div className="flex flex-col items-center gap-3 p-6 text-center text-white">
            <p className="font-bold">Gunakan kamera bawaan perangkat untuk mengambil foto:</p>
            <Tombol cepat warna="#FFE14D" terang={false} kecil onClick={() => inputFile.current?.click()}>📷 Buka kamera HP</Tombol>
            <Tombol cepat warna="#FFFFFF" terang={false} kecil onClick={kamera.mulai}>Coba kamera langsung</Tombol>
          </div>
        )}
      </div>
      <input ref={inputFile} type="file" accept="image/*" capture="environment" className="hidden" onChange={dariFile} />
      <Tombol cepat warna="#1A1033" className="!py-5 !text-3xl" disabled={kamera.status !== 'siap'} onClick={jepret}>📸 Jepret!</Tombol>
      {batas}
    </div>
  );
}
