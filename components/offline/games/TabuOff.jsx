'use client';
// Tabu versi 1 HP: pemberi petunjuk memegang HP (layar menghadap dirinya), yang lain menebak & berteriak TABU.
import { useEffect, useRef, useState } from 'react';
import { Layar, Tombol, Kartu, Pesan } from '@/components/ui';
import ComboStreak, { hitungKelipatanCombo } from '@/components/ui/ComboStreak';
import { BarSisa, OperHP, useTimer, acak, buatAntrean, tukarGiliranAntrean } from '../kit';
import { ambilKonten } from '@/engine/konten.js';
import { getar, putarSuara } from '@/lib/efek';

export default function TabuOff({ pemain, opsi, meta, tambah, selesai }) {
  const [antrean, setAntrean] = useState(() => buatAntrean(pemain, opsi.ronde, acak));
  const kartu = useRef(ambilKonten('tabu', 100, { kategori: opsi.kategori, kataKustom: opsi.kataKustom }));
  const [gi, setGi] = useState(0);
  const [fase, setFase] = useState('oper'); // oper | siap | main | jeda
  const [k, setK] = useState(null);
  const [h, setH] = useState({ benar: 0, tabu: 0, lewat: 0 });
  const [streak, setStreak] = useState(0);
  const t = useTimer();
  const giver = pemain.find((p) => p.id === antrean[gi]);
  const durasi = opsi.durasi * 1000;

  const berikutnya = () => setK(kartu.current.pop() ?? { kata: 'Kartu habis', terlarang: [] });
  const catat = (jenis) => {
    putarSuara(jenis === 'benar' ? 'ding' : jenis === 'tabu' ? 'fart' : 'poof', { volume: 0.75 });
    setH((x) => ({ ...x, [jenis]: x[jenis] + 1 }));
    if (jenis === 'benar') {
      const nextStreak = streak + 1;
      const mult = hitungKelipatanCombo(nextStreak);
      setStreak(nextStreak);
      getar(nextStreak >= 2 ? [20, 20, 40] : 20, nextStreak >= 2 ? 'impactMedium' : 'impactLight');
      tambah(giver.id, mult);
    } else if (jenis === 'tabu') {
      setStreak(0);
      getar([50, 30, 50], 'impactHeavy');
      tambah(giver.id, -1);
    } else {
      setStreak(0);
      getar(15, 'impactLight');
    }
    berikutnya();
  };
  function mulaiMain() {
    setStreak(0);
    berikutnya();
    setFase('main');
    putarSuara('startTimer', { volume: 0.75 });
    t.mulai(durasi, () => {
      getar([35, 25, 45], 'impactMedium');
      putarSuara('whistle', { volume: 0.75 });
      setFase('jeda');
    });
  }
  function berikut() {
    if (gi + 1 >= antrean.length) return selesai();
    setGi(gi + 1); setH({ benar: 0, tabu: 0, lewat: 0 }); setStreak(0); setFase('oper');
  }
  useEffect(() => () => t.henti(), []); // eslint-disable-line react-hooks/exhaustive-deps

  if (fase === 'oper') {
    return (
      <OperHP
        pemain={giver}
        warna={meta.warna}
        kecilNomor={`Giliran ${gi + 1} dari ${antrean.length}`}
        judul="Pemberi petunjuk:"
        isi="Pegang HP agar layar tidak terlihat penebak. Jelaskan kata tanpa menyebut kata terlarang!"
        tombol="Aku siap — mulai!"
        onGantiPemain={(arah) => setAntrean((a) => tukarGiliranAntrean(a, gi, pemain, arah))}
        onSiap={() => { setFase('siap'); mulaiMain(); }}
      />
    );
  }

  if (fase === 'jeda') {
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji="⏰" judul="Waktu habis!" isi={`Benar ${h.benar} · Tabu ${h.tabu} · Lewati ${h.lewat}`} />
        <Tombol warna="#1A1033" onClick={berikut}>{gi + 1 >= antrean.length ? 'Lihat hasil akhir 🏆' : 'Giliran berikutnya ➜'}</Tombol>
      </Layar>
    );
  }
  return (
    <Layar warna={meta.warna}>
      <BarSisa sisa={t.sisa} total={durasi} />
      <Kartu key={k?.kata} className="anim-pop flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <p className="text-sm font-black">{giver.avatar} {giver.nama} menjelaskan</p>
        <p className="text-5xl font-black">{k?.kata}</p>
        <ul className="mt-2 flex flex-col gap-1">
          {k?.terlarang.map((x) => <li key={x} className="rounded-lg bg-[#FF5C5C] px-4 py-1 text-xl font-black text-white">🚫 {x}</li>)}
        </ul>
      </Kartu>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <p className="text-center font-black">✅ {h.benar} · 🚫 {h.tabu} · ⏭️ {h.lewat}</p>
        <ComboStreak streak={streak} compact />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Tombol cepat tanpaSuara warna="#FFFFFF" terang={false} className="!px-2 !py-4 !text-lg" onClick={() => catat('lewat')}>⏭ Lewati</Tombol>
        <Tombol cepat tanpaSuara warna="#FF3B3B" className="!px-2 !py-4 !text-lg" onClick={() => catat('tabu')}>🚫 Tabu!</Tombol>
        <Tombol cepat tanpaSuara warna="#2EE6A6" terang={false} className="!px-2 !py-4 !text-lg" onClick={() => catat('benar')}>✅ Benar</Tombol>
      </div>
      <p className="text-center text-sm font-bold">Teman yang mendengar kata terlarang boleh teriak “TABU!” — pemberi menekan tombol 🚫 (−1 poin).</p>
    </Layar>
  );
}
