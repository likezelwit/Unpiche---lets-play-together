'use client';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, Kartu, Judul } from '@/components/ui';

const MEDALI = ['🥇', '🥈', '🥉'];

export default function HasilAkhir() {
  const { room, idPemain, kembaliLobi, daftarGame } = usePermainan();
  const meta = daftarGame.find((g) => g.id === room.mode);
  const papan = room.hasil?.papanSkor ?? [];
  const sayaHost = room.idHost === idPemain;
  const tertinggi = papan[0]?.skor ?? 0;

  return (
    <Layar warna={meta?.warna ?? '#FFE14D'}>
      <div className="text-center">
        <div className="anim-pop text-6xl">🏆</div>
        <Judul>Hasil {meta?.nama}</Judul>
        {room.hasil?.ringkasan && <p className="mt-1 text-lg font-bold">{room.hasil.ringkasan}</p>}
      </div>
      <Kartu className="flex flex-col gap-2">
        {papan.map((p, i) => (
          <div key={p.id} className={`anim-naik flex items-center justify-between rounded-xl border-4 border-[#1A1033] px-3 py-2 ${p.skor === tertinggi && tertinggi > 0 ? 'bg-[#FFE14D]' : 'bg-white'}`} style={{ animationDelay: `${i * 80}ms` }}>
            <span className="text-lg font-black">{MEDALI[i] ?? `${i + 1}.`} {p.avatar} {p.nama}{p.id === idPemain ? ' (kamu)' : ''}</span>
            <span className="text-2xl font-black tabular-nums">{p.skor}</span>
          </div>
        ))}
      </Kartu>
      <div className="mt-auto">
        {sayaHost
          ? <Tombol warna="#5B2EFF" className="w-full" onClick={kembaliLobi}>Kembali ke lobi</Tombol>
          : <p className="text-center text-lg font-bold">Menunggu host membuka lobi…</p>}
      </div>
    </Layar>
  );
}
