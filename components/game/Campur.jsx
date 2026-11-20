'use client';
// Layar jeda antar mini-game pada mode Campur (saat mini-game berjalan, GameRouter memakai layar game aslinya).
import { Layar, Pesan, Kartu, Detik } from '@/components/ui';

export default function Campur({ s, meta }) {
  if (s.fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="🎉" judul="Semua mini-game selesai!" /></Layar>;
  const b = s.berikutnya;
  return (
    <Layar warna={b?.warna ?? meta.warna}>
      <p className="font-bold">Mini-game {s.campur.ke} dari {s.campur.dari}</p>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        {b?.gambar && (
          <div className="aspect-[4/3] w-48 overflow-hidden rounded-2xl border-4 border-[#1A1033] bg-white shadow-[5px_5px_0_#1A1033]">
            <img src={b.gambar} alt={b.nama} className="h-full w-full object-cover" />
          </div>
        )}
        <h2 className="text-3xl font-black leading-tight">{b?.nama ?? 'Mengacak…'}</h2>
        {b?.deskripsi && <p className="text-lg font-medium">{b.deskripsi}</p>}
      </div>
      <Kartu className="text-center text-xl font-black">Mulai dalam <Detik sisaMs={s.sisaMs} versi={s._n} /> detik</Kartu>
    </Layar>
  );
}
