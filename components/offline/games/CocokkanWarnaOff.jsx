'use client';
// Cocokkan Warna versi 1 HP: satu warna target per ronde; tiap pemain bergiliran memotret benda berwarna itu.
import { useMemo, useRef, useState } from 'react';
import { Layar, Tombol, Pesan } from '@/components/ui';
import PengambilFoto from '@/components/warna/PengambilFoto';
import PapanRonde from '@/components/warna/PapanRonde';
import { OperHP, acak } from '../kit';
import { ambilKonten } from '@/engine/konten.js';
import { kemiripan, SKALA_FOTO } from '@/engine/warna.js';

export default function CocokkanWarnaOff({ pemain, opsi, meta, tambah, selesai }) {
  const urutan = useMemo(() => acak(pemain), []); // eslint-disable-line react-hooks/exhaustive-deps
  const daftar = useRef(ambilKonten('cari_warna', 50));
  const [ronde, setRonde] = useState(1);
  const [target, setTarget] = useState(() => daftar.current.pop());
  const [i, setI] = useState(0);
  const [fase, setFase] = useState('oper'); // oper | foto | papan
  const [hasil, setHasil] = useState([]);
  const cur = urutan[i];

  function kirim(h) {
    const pct = kemiripan(h.hex, target.hex, SKALA_FOTO);
    tambah(cur.id, Math.round(pct / 10));
    const baru = [...hasil, { id: cur.id, nama: cur.nama, hex: h.hex, pct }];
    setHasil(baru);
    if (i + 1 < urutan.length) { setI(i + 1); setFase('oper'); } else setFase('papan');
  }
  function berikut() {
    if (ronde >= opsi.ronde) return selesai();
    setRonde(ronde + 1); setTarget(daftar.current.pop() ?? daftar.current[0]); setI(0); setHasil([]); setFase('oper');
  }

  if (fase === 'papan') {
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Ronde {ronde} dari {opsi.ronde}</p>
        <PapanRonde targetHex={target.hex} targetNama={target.nama} hasil={[...hasil].sort((a, b) => b.pct - a.pct)} />
        <Tombol warna="#1A1033" onClick={berikut}>{ronde >= opsi.ronde ? 'Lihat hasil akhir 🏆' : 'Ronde berikutnya ➜'}</Tombol>
      </Layar>
    );
  }
  if (fase === 'oper') {
    return <OperHP pemain={cur} warna={target.hex} kecilNomor={`Ronde ${ronde} dari ${opsi.ronde} · giliran ${i + 1} dari ${urutan.length}`} judul="Oper HP ke" isi={`Cari benda berwarna ${target.nama.toUpperCase()}, lalu foto! (warna target sama untuk semua)`} tombol="Aku siap — buka kamera" onSiap={() => setFase('foto')} />;
  }
  return (
    <Layar warna={meta.warna}>
      <p className="font-bold">{cur.avatar} {cur.nama} · ronde {ronde} dari {opsi.ronde}</p>
      <PengambilFoto key={`${ronde}-${cur.id}`} target={target} onKirim={kirim} kirimLabel="Kunci hasil ✅" />
    </Layar>
  );
}
