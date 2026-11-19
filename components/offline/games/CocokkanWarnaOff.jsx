'use client';
// Cocokkan Warna 1 HP: 3-2-1 → gacha warna → tiap pemain bergiliran memotret (warna target turun seiring waktu) →
// setelah SEMUA selesai, sistem mengecek → baru hasil muncul.
import { useMemo, useRef, useState } from 'react';
import { Layar, Tombol, Pesan } from '@/components/ui';
import PengambilFoto from '@/components/warna/PengambilFoto';
import PapanRonde from '@/components/warna/PapanRonde';
import Gacha from '@/components/warna/Gacha';
import TangkiWarna from '@/components/warna/TangkiWarna';
import Mengecek from '@/components/warna/Mengecek';
import HitungMundur3 from '@/components/efek/HitungMundur3';
import { OperHP, useTimer, acak, tukarGiliranAntrean } from '../kit';
import { kemiripan, warnaPalet, SKALA_FOTO } from '@/engine/warna.js';
import { MS_CEK } from '@/engine/games/cocokkanWarna.js';

export default function CocokkanWarnaOff({ pemain, opsi, meta, tambah, selesai }) {
  const [urutanIds, setUrutanIds] = useState(() => acak(pemain).map((p) => p.id));
  const urutan = useMemo(() => urutanIds.map((id) => pemain.find((p) => p.id === id)).filter(Boolean), [urutanIds, pemain]);
  const palet = useMemo(() => warnaPalet(opsi.palet), []); // eslint-disable-line react-hooks/exhaustive-deps
  const daftar = useRef(acak(palet));
  const [ronde, setRonde] = useState(1);
  const [target, setTarget] = useState(() => daftar.current.pop());
  const [i, setI] = useState(0);
  const [fase, setFase] = useState('hitung'); // hitung | gacha | oper | foto | cek | papan
  const [fotos, setFotos] = useState([]);     // { id, nama, hex } — tanpa persen sampai dicek
  const [hasil, setHasil] = useState([]);
  const t = useTimer();
  const durasi = opsi.durasi * 1000;
  const cur = urutan[i];
  // Latar ikut warna palet (warna pertama palet) supaya tema layar konsisten dengan palet pilihan.
  const warnaLatar = palet[0]?.hex ?? meta.warna;

  function simpan(hex) {
    t.henti();
    const baru = [...fotos, { id: cur.id, nama: cur.nama, hex }];
    setFotos(baru);
    if (i + 1 < urutan.length) { setI(i + 1); setFase('oper'); } else mulaiCek(baru);
  }
  function mulaiCek(daftarFoto) {
    setFase('cek');
    setTimeout(() => {
      const h = daftarFoto.map((f) => { const pct = f.hex ? kemiripan(f.hex, target.hex, SKALA_FOTO) : 0; tambah(f.id, Math.round(pct / 10)); return { ...f, pct }; }).sort((a, b) => b.pct - a.pct);
      setHasil(h); setFase('papan');
    }, MS_CEK);
  }
  function berikut() {
    if (ronde >= opsi.ronde) return selesai();
    setRonde(ronde + 1); setTarget(daftar.current.pop() ?? palet[0]); setI(0); setFotos([]); setHasil([]); setFase('hitung');
  }

  if (fase === 'hitung') return <HitungMundur3 warna={warnaLatar} judul={`Ronde ${ronde} dari ${opsi.ronde} — sistem akan mengacak warna!`} onSelesai={() => setFase('gacha')} />;
  if (fase === 'gacha') return <Layar warna={warnaLatar}><p className="font-bold">Ronde {ronde} dari {opsi.ronde}</p><Gacha key={ronde} palet={palet} target={target} onSelesai={() => setFase('oper')} /></Layar>;
  if (fase === 'cek') return <Layar warna={warnaLatar}><Mengecek hex={target.hex} /></Layar>;
  if (fase === 'papan') {
    return (
      <Layar warna={warnaLatar}>
        <p className="font-bold">Ronde {ronde} dari {opsi.ronde}</p>
        <PapanRonde targetHex={target.hex} targetNama={target.nama} hasil={hasil} />
        <Tombol warna="#1A1033" onClick={berikut}>{ronde >= opsi.ronde ? 'Lihat poin akhir 🏆' : 'Ronde berikutnya ➜'}</Tombol>
      </Layar>
    );
  }
  if (fase === 'oper') {
    return (
      <OperHP
        pemain={cur}
        warna={target.hex}
        kecilNomor={`Ronde ${ronde} dari ${opsi.ronde} · giliran ${i + 1} dari ${urutan.length}`}
        judul="Oper HP ke"
        isi={`Cari benda berwarna ${target.nama.toUpperCase()}! Kamu punya ${opsi.durasi} detik setelah menekan tombol.`}
        tombol="Aku siap — mulai cari!"
        onGantiPemain={(arah) => setUrutanIds((u) => tukarGiliranAntrean(u, i, pemain, arah))}
        onSiap={() => { setFase('foto'); t.mulai(durasi, () => simpan(null)); }}
      />
    );
  }
  return (
    <Layar warna={warnaLatar}>
      <TangkiWarna target={target} sisaMs={t.sisa} totalMs={durasi} angka={Math.ceil(t.sisa / 1000)} />
      <p className="font-bold">{cur.avatar} {cur.nama} · ronde {ronde} dari {opsi.ronde}</p>
      <PengambilFoto key={`${ronde}-${cur.id}`} onKirim={(h) => simpan(h.hex)} kirimLabel="Kunci foto ✅" warnaTarget={target.hex} />
    </Layar>
  );
}
