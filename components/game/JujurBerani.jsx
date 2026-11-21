'use client';
import { useEffect } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, BarWaktu, Pesan, Kartu } from '@/components/ui';
import { putarSuara } from '@/lib/efek';

export default function JujurBerani({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const sayaGiliran = s.pemainId === idPemain;

  useEffect(() => {
    if (s.fase === 'jalan') putarSuara('paper', { volume: 0.7 });
    else if (s.fase === 'hasil') putarSuara(s.hasil === 'selesai' ? 'ding' : 'fart', { volume: 0.75 });
  }, [s.fase, s.giliran, s.hasil]);

  if (s.fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="🎉" judul="Semua giliran selesai!" /></Layar>;
  if (s.fase === 'hasil') {
    return <Layar warna={meta.warna}><Pesan emoji={s.hasil === 'selesai' ? '✅' : '⏭️'} judul={s.hasil === 'selesai' ? `${s.pemainNama} menyelesaikannya! +1` : `${s.pemainNama} melewati (−1)`} /></Layar>;
  }

  return (
    <Layar warna={meta.warna}>
      <p className="font-bold">Giliran {s.giliran} dari {s.total}</p>
      {s.fase === 'pilih' && (sayaGiliran ? (<>
        <Pesan emoji="🔥" judul="Pilih satu!" isi="Jujur atau Berani?" />
        <div className="grid grid-cols-2 gap-3">
          <Tombol warna="#4DD0E1" terang={false} className="!py-8" onClick={() => aksi('pilih', { tipe: 'jujur' })}>💬 Jujur</Tombol>
          <Tombol warna="#FF5C5C" className="!py-8" onClick={() => aksi('pilih', { tipe: 'berani' })}>🔥 Berani</Tombol>
        </div>
        <BarWaktu sisaMs={s.sisaMs} totalMs={20000} versi={s._n} />
      </>) : <Pesan emoji="🤔" judul={`${s.pemainNama} sedang memilih…`} isi="Jujur atau Berani?" />)}

      {s.fase === 'jalan' && (<>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-xl font-black">{s.pemainNama} — {s.tipe === 'jujur' ? '💬 JUJUR' : '🔥 BERANI'}</p>
          <Kartu key={s.isi} className="anim-pop"><p className="text-3xl font-black leading-tight">{s.isi}</p></Kartu>
        </div>
        {sayaGiliran ? (
          <div className="grid grid-cols-2 gap-3">
            <Tombol warna="#FFFFFF" terang={false} onClick={() => aksi('lewati')}>Lewati −1</Tombol>
            <Tombol warna="#2EE6A6" terang={false} onClick={() => aksi('selesai')}>Selesai +1</Tombol>
          </div>
        ) : <p className="text-center text-lg font-bold">Tonton dan sorakin {s.pemainNama}! 📣</p>}
        <BarWaktu sisaMs={s.sisaMs} totalMs={60000} versi={s._n} />
      </>)}
    </Layar>
  );
}
