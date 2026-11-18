'use client';
// Cocokkan Warna (online): 3-2-1 → gacha warna → foto (warna target turun seiring waktu) → sistem mengecek → hasil.
import { useEffect } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Pesan, Detik } from '@/components/ui';
import PengambilFoto from '@/components/warna/PengambilFoto';
import PapanRonde from '@/components/warna/PapanRonde';
import Gacha from '@/components/warna/Gacha';
import TangkiWarna from '@/components/warna/TangkiWarna';
import Mengecek from '@/components/warna/Mengecek';
import { nada, getar } from '@/lib/efek';

export default function CocokkanWarna({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  // Latar ikut warna palet (bila ada); fallback ke warna meta game.
  const warnaLatar = s.warnaPalet ?? meta.warna;
  const detik = Math.ceil(s.sisaMs / 1000);
  useEffect(() => { if (s.fase === 'hitung' && detik > 0) { nada(440 + (3 - detik) * 110, 150, 'square', 0.15); getar(25); } }, [detik, s.fase, s.rondeKe]);

  if (s.fase === 'selesai') return <Layar warna={warnaLatar}><Pesan emoji="🎉" judul="Semua ronde selesai!" isi="Papan poin muncul sebentar lagi." /></Layar>;

  if (s.fase === 'hitung') {
    return (
      <Layar warna={warnaLatar}>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-2xl font-black">Ronde {s.rondeKe} dari {s.total}</p>
          <div key={detik} className="anim-pop text-[10rem] font-black leading-none [text-shadow:0_8px_0_#1A1033]"><Detik sisaMs={s.sisaMs} versi={s._n} /></div>
          <p className="text-xl font-bold">Siap-siap, sistem akan mengacak warna!</p>
        </div>
      </Layar>
    );
  }
  if (s.fase === 'gacha') return <Layar warna={warnaLatar}><p className="font-bold">Ronde {s.rondeKe} dari {s.total}</p><Gacha key={s.rondeKe} palet={s.palet} target={s.target} /></Layar>;
  if (s.fase === 'cek') return <Layar warna={warnaLatar}><Mengecek hex={s.target.hex} /></Layar>;
  if (s.fase === 'hasil') return <Layar warna={warnaLatar}><PapanRonde targetHex={s.target.hex} targetNama={s.target.nama} hasil={s.hasil} idSaya={idPemain} /></Layar>;

  const tangki = <TangkiWarna target={s.target} sisaMs={s.sisaMs} totalMs={s.durasi * 1000} versi={s._n} />;
  if (s.sayaSudah) {
    return (
      <Layar warna={warnaLatar}>
        {tangki}
        <Pesan emoji="📨" judul="Fotomu terkirim!" isi={`${s.sudahKirim} dari ${s.jumlah} pemain sudah kirim. Hasil muncul setelah semua selesai & dicek.`} />
      </Layar>
    );
  }
  return (
    <Layar warna={warnaLatar}>
      {tangki}
      <p className="font-bold">Ronde {s.rondeKe} dari {s.total} · {s.sudahKirim}/{s.jumlah} sudah kirim</p>
      <PengambilFoto key={s.rondeKe} onKirim={(h) => aksi('foto', { hex: h.hex })} warnaTarget={s.target?.hex} />
    </Layar>
  );
}
