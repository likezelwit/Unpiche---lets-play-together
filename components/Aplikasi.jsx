'use client';
// Router tingkat atas: memilih layar berdasarkan status room (LOBI → HITUNG_MUNDUR → BERMAIN → HASIL)
import { usePermainan } from '@/context/PermainanContext';
import Lobby from '@/components/lobi/Lobby';
import GameRouter from '@/components/game/GameRouter';
import HasilAkhir from '@/components/game/HasilAkhir';
import { Layar } from '@/components/ui';

export default function Aplikasi() {
  const { room, hitungMundur, idPemain, galat } = usePermainan();
  if (!idPemain) return <Layar><div className="m-auto max-w-sm text-center text-xl font-black">{galat || "Memuat…"}</div></Layar>;
  if (!room || room.status === 'LOBI') return <Lobby />;
  if (room.status === 'HITUNG_MUNDUR') {
    return (
      <div className="grid min-h-dvh place-items-center bg-[#5B2EFF] text-white">
        <div key={hitungMundur} className="anim-pop text-[9rem] font-black leading-none" aria-live="assertive">
          {hitungMundur === null ? '…' : hitungMundur > 0 ? hitungMundur : 'GAS!'}
        </div>
      </div>
    );
  }
  if (room.status === 'BERMAIN') return <GameRouter />;
  return <HasilAkhir />;
}
