'use client';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, Pesan, Kartu } from '@/components/ui';

export default function BomChaos({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const sayaPegang = s.pemegangId === idPemain;

  if (s.fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="🎉" judul="Semua ronde selesai!" /></Layar>;

  if (s.fase === 'meledak') {
    const sayaKorban = s.korbanId === idPemain;
    return (
      <Layar warna="#FF3B3B" className="text-white">
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <div className="anim-ledak text-[9rem] leading-none">💥</div>
          <h2 className="text-4xl font-black">{sayaKorban ? 'BOM MELEDAK DI TANGANMU!' : `Bom meledak di ${s.korbanNama}!`}</h2>
          <p className="text-xl font-bold">{sayaKorban ? 'Kamu tidak dapat poin ronde ini. Kamu mulai ronde berikutnya.' : 'Kamu dapat +1 poin.'}</p>
        </div>
      </Layar>
    );
  }

  return (
    <Layar warna={sayaPegang ? '#FFE14D' : meta.warna}>
      <p className="font-bold">Ronde {s.rondeKe} dari {s.total}</p>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <div className="anim-goyang text-8xl" style={{ animationDuration: `${Math.max(0.12, 0.3 - s.jumlahOper * 0.02)}s` }}>💣</div>
        <p className="text-lg font-bold">{sayaPegang ? 'Bom ada di tanganmu!' : `Bom ada di ${s.pemegangNama}`}</p>
        <Kartu key={s.tantangan} className="anim-pop w-full"><p className="text-3xl font-black leading-tight">{s.tantangan}</p></Kartu>
      </div>
      {sayaPegang
        ? <Tombol warna="#1A1033" onClick={() => { navigator.vibrate?.(40); aksi('oper'); }}>Selesai! Oper ke {s.berikutNama} ➜</Tombol>
        : <p className="text-center text-lg font-bold">Tonton dan jadi juri 😈</p>}
    </Layar>
  );
}
