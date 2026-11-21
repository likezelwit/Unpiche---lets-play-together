'use client';
// Jujur atau Berani versi 1 HP.
import { useRef, useState } from 'react';
import { Layar, Tombol, Kartu, Pesan } from '@/components/ui';
import { OperHP, acak, buatAntrean, tukarGiliranAntrean } from '../kit';
import { ambilKonten } from '@/engine/konten.js';
import { putarSuara } from '@/lib/efek';

export default function JujurBeraniOff({ pemain, opsi, meta, tambah, selesai }) {
  const [antrean, setAntrean] = useState(() => buatAntrean(pemain, opsi.ronde, acak));
  const jujur = useRef(ambilKonten('jujur', 100)), berani = useRef(ambilKonten('berani', 100));
  const [gi, setGi] = useState(0);
  const [fase, setFase] = useState('oper'); // oper | pilih | jalan
  const [tipe, setTipe] = useState(null);
  const [isi, setIsi] = useState('');
  const skor = useRef({});
  const pemainIni = pemain.find((p) => p.id === antrean[gi]);

  const berikut = () => { if (gi + 1 >= antrean.length) return selesai(); setGi(gi + 1); setFase('oper'); };
  const pilih = (j) => {
    putarSuara('paper', { volume: 0.7 });
    setTipe(j);
    setIsi((j === 'jujur' ? jujur : berani).current.pop() ?? 'Bebas! Ceritakan hal paling memalukanmu.');
    setFase('jalan');
  };
  const tugas = (ok) => {
    putarSuara(ok ? 'ding' : 'fart', { volume: 0.75 });
    const id = pemainIni.id; skor.current[id] = skor.current[id] || 0;
    if (ok) { skor.current[id]++; tambah(id, 1); } else if (skor.current[id] > 0) { skor.current[id]--; tambah(id, -1); }
    berikut();
  };

  if (fase === 'oper') {
    return (
      <OperHP
        pemain={pemainIni}
        warna={meta.warna}
        kecilNomor={`Giliran ${gi + 1} dari ${antrean.length}`}
        judul="Giliran:"
        tombol="Aku siap!"
        onGantiPemain={(arah) => setAntrean((a) => tukarGiliranAntrean(a, gi, pemain, arah))}
        onSiap={() => setFase('pilih')}
      />
    );
  }
  if (fase === 'pilih') {
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji="🔥" judul={`${pemainIni.nama}, pilih!`} />
        <div className="grid gap-3">
          <Tombol warna="#5B2EFF" className="!py-8 !text-4xl" onClick={() => pilih('jujur')}>🗣️ Jujur</Tombol>
          <Tombol warna="#FF5C5C" className="!py-8 !text-4xl" onClick={() => pilih('berani')}>⚡ Berani</Tombol>
        </div>
      </Layar>
    );
  }
  return (
    <Layar warna={tipe === 'jujur' ? '#B39DFF' : '#FF9A9A'}>
      <p className="font-bold">{pemainIni.avatar} {pemainIni.nama} memilih {tipe === 'jujur' ? 'JUJUR' : 'BERANI'}</p>
      <div className="flex flex-1 items-center"><Kartu className="anim-pop w-full text-center"><p className="text-3xl font-black leading-tight">{isi}</p></Kartu></div>
      <div className="grid grid-cols-2 gap-3">
        <Tombol tanpaSuara warna="#FFFFFF" terang={false} onClick={() => tugas(false)}>⏭ Lewati (−1)</Tombol>
        <Tombol tanpaSuara warna="#2EE6A6" terang={false} onClick={() => tugas(true)}>✅ Selesai (+1)</Tombol>
      </div>
    </Layar>
  );
}
