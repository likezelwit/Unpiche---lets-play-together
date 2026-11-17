'use client';
// Cocokkan Warna (online): cari benda berwarna sama dengan target → foto → persen kemiripan dihitung host.
import { usePermainan } from '@/context/PermainanContext';
import { Layar, BarWaktu, Pesan, Kartu } from '@/components/ui';
import PengambilFoto from '@/components/warna/PengambilFoto';
import PapanRonde from '@/components/warna/PapanRonde';

export default function CocokkanWarna({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  if (s.fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="🎉" judul="Semua ronde selesai!" isi="Cek papan skor di atas." /></Layar>;

  if (s.fase === 'hasil') {
    return <Layar warna={meta.warna}><PapanRonde targetHex={s.target.hex} targetNama={s.target.nama} hasil={s.hasil} idSaya={idPemain} /></Layar>;
  }

  const waktu = <BarWaktu sisaMs={s.sisaMs} totalMs={null} versi={s._n} />;
  if (s.sayaSudah) {
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Ronde {s.rondeKe} dari {s.total}</p>
        <Pesan emoji="📨" judul={`Fotomu terkirim: ${s.sayaPct}%`} isi={`${s.sudahKirim} dari ${s.jumlah} pemain sudah kirim. Menunggu yang lain…`} />
        <Kartu className="flex items-center justify-center gap-3 font-black">
          <span style={{ background: s.target.hex }} className="h-10 w-10 rounded-lg border-4 border-[#1A1033]" /> vs
          <span style={{ background: s.sayaHex }} className="h-10 w-10 rounded-lg border-4 border-[#1A1033]" />
        </Kartu>
        {waktu}
      </Layar>
    );
  }
  return (
    <Layar warna={meta.warna}>
      <p className="font-bold">Ronde {s.rondeKe} dari {s.total} · {s.sudahKirim}/{s.jumlah} sudah kirim</p>
      <PengambilFoto key={s.rondeKe} target={s.target} onKirim={(h) => aksi('foto', { hex: h.hex })} batas={waktu} />
    </Layar>
  );
}
