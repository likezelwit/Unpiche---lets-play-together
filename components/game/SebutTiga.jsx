'use client';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, BarWaktu, Pesan, Kartu, TombolJuri } from '@/components/ui';

export default function SebutTiga({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const sayaGiliran = s.pemainId === idPemain;
  const jumlah = Math.max(1, Number(s.jumlah) || 3);

  if (s.fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="🎉" judul="Semua giliran selesai!" /></Layar>;

  if (s.fase === 'hasil') {
    return <Layar warna={meta.warna}><Pesan emoji={s.lolos ? '✅' : '❌'} judul={s.lolos ? `${s.pemainNama} berhasil! +1` : `${s.pemainNama} gagal`} /></Layar>;
  }

  return (
    <Layar warna={meta.warna}>
      <p className="font-bold">Giliran {s.giliran} dari {s.total}</p>
      <Kartu key={s.kategori} className="anim-pop text-center"><p className="text-3xl font-black leading-tight">{s.kategori}</p></Kartu>

      {s.fase === 'bersiap' && (sayaGiliran ? (<>
        <Pesan emoji="🗣️" judul="Siap-siap!" isi={`Kamu punya ${s.durasi} detik untuk menyebut ${jumlah} jawaban dengan suara lantang.`} />
        <Tombol warna="#1A1033" onClick={() => aksi('mulai')}>Mulai!</Tombol>
      </>) : <Pesan emoji="👂" judul={`${s.pemainNama} akan menjawab`} isi="Hitung jawabannya, jadilah juri yang adil." />)}

  {s.fase === 'main' && (<>
        <BarWaktu sisaMs={s.sisaMs} totalMs={s.durasi * 1000} versi={s._n} />
        {sayaGiliran
          ? <><Pesan emoji="📣" judul={`Sebut ${jumlah} jawaban sekarang!`} anim={false} /><Tombol warna="#1A1033" onClick={() => aksi('sudah')}>Sudah {jumlah}! ✋</Tombol></>
          : <Pesan emoji="⏱️" judul={`${s.pemainNama} sedang menyebut…`} isi={`Hitung: harus ${jumlah} jawaban yang sesuai kategori.`} anim={false} />}
      </>)}

      {s.fase === 'periksa' && (<>
        {sayaGiliran
          ? <Pesan emoji="🧑‍⚖️" judul="Juri sedang menilai…" />
          : <><Pesan emoji="🧑‍⚖️" judul={`Apakah ${s.pemainNama} berhasil?`} isi={`${jumlah} jawaban benar & sesuai kategori?`} anim={false} /><TombolJuri suaraSaya={s.suaraSaya} onNilai={(sah) => aksi('nilai', { sah })} /></>}
        <p className="text-center font-bold">{s.sudahMenilai} dari {s.jumlahJuri} juri sudah menilai</p>
      </>)}
    </Layar>
  );
}
