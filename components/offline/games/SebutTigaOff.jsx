'use client';
// Sebut 3 versi 1 HP: sebut 3 hal dari kategori sebelum waktu habis; teman-teman menilai bersama.
import { useMemo, useRef, useState } from 'react';
import { Layar, Tombol, Pesan } from '@/components/ui';
import { BarSisa, OperHP, useTimer, acak, buatAntrean } from '../kit';
import { ambilKonten } from '@/engine/konten.js';

export default function SebutTigaOff({ pemain, opsi, meta, tambah, selesai }) {
  const antrean = useMemo(() => buatAntrean(pemain, opsi.ronde, acak), []); // eslint-disable-line react-hooks/exhaustive-deps
  const daftar = useRef(ambilKonten('sebut_3', 100));
  const [gi, setGi] = useState(0);
  const [fase, setFase] = useState('oper'); // oper | main | nilai | hasil
  const [kategori, setKategori] = useState('');
  const [lolos, setLolos] = useState(false);
  const t = useTimer();
  const pemainIni = pemain.find((p) => p.id === antrean[gi]);
  const durasi = opsi.durasi * 1000;

  function berikut() { if (gi + 1 >= antrean.length) return selesai(); setGi(gi + 1); setFase('oper'); }

  if (fase === 'oper') return <OperHP pemain={pemainIni} warna={meta.warna} kecilNomor={`Giliran ${gi + 1} dari ${antrean.length}`} judul="Giliran menyebut:" isi={`Kamu punya ${opsi.durasi} detik untuk menyebut 3 hal.`} tombol="Aku siap — tampilkan kategori" onSiap={() => { setKategori(daftar.current.pop() ?? 'Sebut 3 benda di sekitarmu'); setFase('main'); t.mulai(durasi, () => setFase('nilai')); }} />;
  if (fase === 'hasil') {
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji={lolos ? '✅' : '❌'} judul={lolos ? `${pemainIni.nama} dapat 1 poin!` : 'Belum berhasil'} />
        <Tombol warna="#1A1033" onClick={berikut}>{gi + 1 >= antrean.length ? 'Lihat hasil akhir 🏆' : 'Giliran berikutnya ➜'}</Tombol>
      </Layar>
    );
  }
  if (fase === 'nilai') {
    return (
      <Layar warna={meta.warna}>
        <p className="text-lg font-black">{kategori}</p>
        <Pesan emoji="🧑‍⚖️" judul={`Apakah ${pemainIni.nama} berhasil?`} isi="Teman-teman memutuskan bersama." anim={false} />
        <div className="grid grid-cols-2 gap-3">
          <Tombol warna="#FF5CA8" terang={false} onClick={() => { setLolos(false); setFase('hasil'); }}>👎 Tidak</Tombol>
          <Tombol warna="#2EE6A6" terang={false} onClick={() => { tambah(pemainIni.id, 1); setLolos(true); setFase('hasil'); }}>👍 Sah</Tombol>
        </div>
      </Layar>
    );
  }
  return (
    <Layar warna={meta.warna}>
      <BarSisa sisa={t.sisa} total={durasi} />
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <p className="text-lg font-bold">{pemainIni.avatar} {pemainIni.nama}</p>
        <div key={kategori} className="anim-pop text-5xl font-black leading-tight">{kategori}</div>
      </div>
      <Tombol cepat warna="#1A1033" onClick={() => { t.henti(); setFase("nilai"); }}>Sudah 3! ✋</Tombol>
    </Layar>
  );
}
