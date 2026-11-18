'use client';
import { useEffect } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Pesan, Kartu } from '@/components/ui';
import { TahanLayar } from '@/components/ui/interaksi';
import { mulaiTikTik, hentiTikTik } from '@/lib/efek';

const NAMA_KATEGORI = { klasik: 'Klasik', kacau: 'Kacau', santai: 'Santai' };

export default function BomChaos({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const sayaPegang = s.pemegangId === idPemain;

  // Loop suara "tik tik tik" makin cepat selama bom aktif (fase main). Berhenti saat meledak / selesai.
  useEffect(() => {
    if (s.bomAktif) { const henti = mulaiTikTik(); return henti; }
    hentiTikTik();
  }, [s.bomAktif, s.rondeKe]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => hentiTikTik(), []);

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

  // Pemegang: seluruh layar jadi area "tahan 1 detik" untuk oper bom + ganti tantangan
  const isi = (
    <Layar warna={sayaPegang ? '#FFE14D' : meta.warna}>
      <p className="font-bold">Ronde {s.rondeKe} dari {s.total} · gaya {NAMA_KATEGORI[s.kategori] ?? s.kategori}</p>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <div className="anim-goyang text-8xl" style={{ animationDuration: `${Math.max(0.12, 0.3 - s.jumlahOper * 0.02)}s` }}>💣</div>
        <p className="text-lg font-bold">{sayaPegang ? 'Bom ada di tanganmu! Tik tik tik… cepat!' : `Bom ada di ${s.pemegangNama}`}</p>
        <Kartu key={s.tantangan} className="anim-pop w-full"><p className="text-3xl font-black leading-tight">{s.tantangan}</p></Kartu>
      </div>
      <p className="pb-16 text-center text-lg font-bold">
        {sayaPegang ? `Sudah selesai? Tahan layar 1 detik → oper ke ${s.berikutNama}` : 'Tonton dan jadi juri 😈'}
      </p>
    </Layar>
  );
  return sayaPegang
    ? <TahanLayar ms={1000} label={`Tahan 1 detik: oper ke ${s.berikutNama}`} onSelesai={() => aksi('oper')} className="min-h-[calc(100dvh-var(--bar,0px))]">{isi}</TahanLayar>
    : isi;
}
