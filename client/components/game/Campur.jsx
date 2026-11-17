'use client';
// Layar jeda antar mini-game pada mode Campur (saat mini-game berjalan, GameRouter memakai layar game aslinya).
import { Layar, Pesan, Kartu, Detik } from '@/components/ui';

export default function Campur({ s, meta }) {
  if (s.fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="🎉" judul="Semua mini-game selesai!" /></Layar>;
  const b = s.berikutnya;
  return (
    <Layar warna={b?.warna ?? meta.warna}>
      <p className="font-bold">Mini-game {s.campur.ke} dari {s.campur.dari}</p>
      <Pesan emoji={b?.emoji ?? '🎲'} judul={b?.nama ?? 'Mengacak…'} isi={b?.deskripsi} />
      <Kartu className="text-center text-xl font-black">Mulai dalam <Detik sisaMs={s.sisaMs} versi={s._n} /> detik</Kartu>
    </Layar>
  );
}
