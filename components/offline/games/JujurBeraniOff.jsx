'use client';
// Jujur atau Berani versi 1 HP.
import { useRef, useState } from 'react';
import { Layar, Tombol, Kartu, Pesan } from '@/components/ui';
import ComboStreak, { hitungKelipatanCombo } from '@/components/ui/ComboStreak';
import { OperHP, acak, buatAntrean, tukarGiliranAntrean } from '../kit';
import { ambilKonten } from '@/engine/konten.js';
import { getar, putarSuara } from '@/lib/efek';

export default function JujurBeraniOff({ pemain, opsi, meta, tambah, selesai }) {
  const [antrean, setAntrean] = useState(() => buatAntrean(pemain, opsi.ronde, acak));
  const jujur = useRef(ambilKonten('jujur', 100, { kategori: opsi.kategori, kataKustom: opsi.kataKustom }));
  const berani = useRef(ambilKonten('berani', 100, { kategori: opsi.kategori, kataKustom: opsi.kataKustom }));
  const [gi, setGi] = useState(0);
  const [fase, setFase] = useState('oper'); // oper | pilih | jalan
  const [tipe, setTipe] = useState(null);
  const [isi, setIsi] = useState('');
  const skor = useRef({});
  const streakRef = useRef({});
  const pemainIni = pemain.find((p) => p.id === antrean[gi]);
  const curStreak = streakRef.current[pemainIni?.id] || 0;
  const potensiPoin = hitungKelipatanCombo(curStreak + 1);

  const berikut = () => { if (gi + 1 >= antrean.length) return selesai(); setGi(gi + 1); setFase('oper'); };
  const pilih = (j) => {
    getar(18, 'impactLight');
    putarSuara('paper', { volume: 0.7 });
    setTipe(j);
    setIsi((j === 'jujur' ? jujur : berani).current.pop() ?? 'Bebas! Ceritakan hal paling memalukanmu.');
    setFase('jalan');
  };
  const tugas = (ok) => {
    putarSuara(ok ? 'ding' : 'fart', { volume: 0.75 });
    const id = pemainIni.id;
    skor.current[id] = skor.current[id] || 0;
    if (ok) {
      const nextStreak = (streakRef.current[id] || 0) + 1;
      streakRef.current[id] = nextStreak;
      const mult = hitungKelipatanCombo(nextStreak);
      skor.current[id] += mult;
      tambah(id, mult);
      getar(nextStreak >= 2 ? [25, 25, 45] : 25, 'impactMedium');
    } else {
      streakRef.current[id] = 0;
      if (skor.current[id] > 0) {
        skor.current[id]--;
        tambah(id, -1);
      }
      getar(35, 'impactLight');
    }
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
        <div className="flex flex-col items-center gap-2">
          <ComboStreak streak={curStreak} compact />
        </div>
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold">{pemainIni.avatar} {pemainIni.nama} memilih {tipe === 'jujur' ? 'JUJUR' : 'BERANI'}</p>
        <ComboStreak streak={curStreak} compact />
      </div>
      <div className="flex flex-1 items-center"><Kartu className="anim-pop w-full text-center"><p className="text-3xl font-black leading-tight">{isi}</p></Kartu></div>
      <div className="grid grid-cols-2 gap-3">
        <Tombol tanpaSuara warna="#FFFFFF" terang={false} onClick={() => tugas(false)}>⏭ Lewati (−1)</Tombol>
        <Tombol tanpaSuara warna="#2EE6A6" terang={false} onClick={() => tugas(true)}>✅ Selesai (+{potensiPoin})</Tombol>
      </div>
    </Layar>
  );
}
