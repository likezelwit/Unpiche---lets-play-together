'use client';
import { useEffect } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, Pesan, Kartu } from '@/components/ui';
import { getar, mulaiTikTik, hentiTikTik, putarSuara } from '@/lib/efek';

export default function BomEstafet({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const sayaPegang = s.pemegangId === idPemain;
  const sayaHidup = s.hidup.some((h) => h.id === idPemain);

  // Loop suara "tik tik tik" selama bom aktif.
  useEffect(() => {
    if (s.bomAktif) { const henti = mulaiTikTik(); return henti; }
    hentiTikTik();
  }, [s.bomAktif, s.kategori]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => hentiTikTik(), []);

  useEffect(() => {
    if (s.fase === 'meledak') putarSuara('explosion', { volume: 0.95 });
    else if (s.fase === 'selesai') putarSuara('whistle', { volume: 0.75 });
  }, [s.fase]);

  if (s.fase === 'selesai') {
    const menang = s.pemenangIds.includes(idPemain);
    return <Layar warna={meta.warna}><Pesan emoji={menang ? '🏆' : '🎉'} judul={menang ? 'Kamu bertahan sampai akhir!' : 'Permainan selesai'} /></Layar>;
  }
  if (s.fase === 'meledak') {
    return (
      <Layar warna="#FF3B3B" className="text-white">
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <div className="anim-ledak text-[9rem] leading-none">💥</div>
          <h2 className="text-4xl font-black">{s.korbanId === idPemain ? 'Kamu tersingkir!' : `${s.korbanNama} tersingkir!`}</h2>
          <p className="text-xl font-bold">Sisa {s.hidup.length} pemain</p>
        </div>
      </Layar>
    );
  }

  return (
    <Layar warna={sayaPegang ? '#FFE14D' : meta.warna}>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <div className="anim-goyang text-8xl">🧨</div>
        <p className="text-lg font-bold">{sayaPegang ? 'Bom di tanganmu! Tik tik tik… sebut satu, lalu oper!' : `Bom ada di ${s.pemegangNama}`}</p>
        <Kartu key={s.kategori} className="anim-pop w-full"><p className="text-3xl font-black">{s.kategori}</p></Kartu>
      </div>
      {sayaPegang && sayaHidup ? (
        <div className="grid grid-cols-2 gap-3">
          {s.hidup.filter((h) => h.id !== idPemain).map((h) => (
            <Tombol tanpaSuara key={h.id} warna="#1A1033" className="!px-2 !py-4 !text-xl" disabled={h.id === s.pengoperId && s.hidup.length > 2} onClick={() => { getar(30, 'impactMedium'); putarSuara('whoosh', { volume: 0.8 }); aksi('oper', { id: h.id }); }}>
              ➜ {h.nama}
            </Tombol>
          ))}
        </div>
      ) : <p className="text-center text-lg font-bold">{sayaHidup ? 'Jangan sampai bom jatuh ke tanganmu!' : '👻 Kamu sudah tersingkir — tonton saja'}</p>}
    </Layar>
  );
}
