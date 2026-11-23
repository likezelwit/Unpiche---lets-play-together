'use client';
// Layar jeda antar mini-game pada mode Campur (saat mini-game berjalan, GameRouter memakai layar game aslinya).
import { useEffect } from 'react';
import { Layar, Pesan, Kartu, Detik } from '@/components/ui';
import VisualGame from '@/components/ui/VisualGame';
import { putarSuara } from '@/lib/efek';

export default function Campur({ s, meta }) {
  const ke = s.campur?.ke || 0;
  const d = s.fase === 'selesai' ? 0 : Math.max(0, Math.min(3, Math.ceil((s.sisaMs || 0) / 1000)));

  useEffect(() => {
    if (s.fase !== 'selesai' && ke > 0) putarSuara('diceSpin', { volume: 0.75 });
  }, [ke, s.fase]);

  useEffect(() => {
    if (s.fase !== 'selesai' && d > 0 && d <= 3) putarSuara('clockChime', { volume: 0.6 });
  }, [d, s.fase]);

  if (s.fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="🎉" judul="Semua mini-game selesai!" /></Layar>;
  const b = s.berikutnya;
  return (
    <Layar warna={b?.warna ?? meta.warna}>
      <p className="font-bold">Mini-game {s.campur.ke} dari {s.campur.dari}</p>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        {b?.gambar && (
          <div className="aspect-[4/3] w-48 overflow-hidden rounded-2xl border-4 border-[#1A1033] bg-white shadow-[5px_5px_0_#1A1033]">
            <VisualGame id={b.id} gambar={b.gambar} nama={b.nama} eager />
          </div>
        )}
        <h2 className="text-3xl font-black leading-tight">{b?.nama ?? 'Mengacak…'}</h2>
        {b?.deskripsi && <p className="text-lg font-medium">{b.deskripsi}</p>}
      </div>
      <Kartu className="text-center text-xl font-black">Mulai dalam <Detik sisaMs={s.sisaMs} versi={s._n} /> detik</Kartu>
    </Layar>
  );
}
