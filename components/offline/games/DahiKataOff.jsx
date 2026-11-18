'use client';
// Dahi Kata versi 1 HP: HP ditaruh di dahi penebak, teman memberi petunjuk. Sensor miring + tombol cadangan.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Layar, Tombol, Kartu, Pesan } from '@/components/ui';
import { useSensorMiring } from '@/hooks/useSensorMiring';
import PanelSensor from '@/components/game/PanelSensor';
import { BarSisa, OperHP, useTimer, acak, buatAntrean } from '../kit';
import { ambilKonten } from '@/engine/konten.js';

export default function DahiKataOff({ pemain, opsi, meta, tambah, selesai }) {
  const antrean = useMemo(() => buatAntrean(pemain, opsi.ronde, acak), []); // eslint-disable-line react-hooks/exhaustive-deps
  const daftar = useRef(ambilKonten('kata_dahi', 200, { kategori: opsi.kategori }));
  const [gi, setGi] = useState(0);
  const [fase, setFase] = useState('oper'); // oper | siap | hitung | main | jeda
  const [kata, setKata] = useState('');
  const [benar, setBenar] = useState([]);
  const [lewat, setLewat] = useState([]);
  const [kilat, setKilat] = useState(null);
  const t = useTimer();
  const penebak = pemain.find((p) => p.id === antrean[gi]);
  const durasi = opsi.durasi * 1000;

  const kataBaru = () => setKata(daftar.current.pop() ?? 'Kata habis!');
  const jawab = (ok) => {
    if (fase !== 'main') return;
    if (ok) { setBenar((b) => [...b, kata]); setKilat('#2EE6A6'); } else { setLewat((b) => [...b, kata]); setKilat('#FF5C5C'); }
    setTimeout(() => setKilat(null), 400);
    kataBaru();
  };
  const sensor = useSensorMiring({ aktif: fase === 'main', pantau: fase === 'siap', onBawah: () => jawab(true), onAtas: () => jawab(false) });

  function mulaiMain() { kataBaru(); setFase('main'); t.mulai(durasi, () => setFase('jeda')); }
  const benarRef = useRef(0); benarRef.current = benar.length;
  useEffect(() => { if (fase === 'jeda' && penebak) tambah(penebak.id, benarRef.current); }, [fase]); // eslint-disable-line react-hooks/exhaustive-deps

  function berikut() {
    if (gi + 1 >= antrean.length) return selesai();
    setGi(gi + 1); setBenar([]); setLewat([]); setFase('oper');
  }

  if (fase === 'oper') return <OperHP pemain={penebak} warna={meta.warna} kecilNomor={`Giliran ${gi + 1} dari ${antrean.length}`} judul="Giliran menebak:" isi="Ambil HP, teman-temanmu akan memberi petunjuk." tombol="Aku siap!" onSiap={() => setFase('siap')} />;

  if (fase === 'siap') {
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">{penebak.avatar} {penebak.nama} · giliran {gi + 1} dari {antrean.length}</p>
        <Pesan emoji="🤳" judul="Taruh HP di dahi" isi="Setelah tekan Mulai ada hitung mundur 3 detik. Layar menghadap teman. Miring ke bawah = benar, ke atas = lewati." />
        <PanelSensor {...sensor} />
        <Tombol warna="#1A1033" onClick={async () => { await sensor.mintaIzin(); setFase('hitung'); t.mulai(3000, mulaiMain); }}>Mulai!</Tombol>
      </Layar>
    );
  }

  if (fase === 'hitung') {
    return (
      <Layar warna={meta.warna}>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <p className="text-2xl font-black">Taruh HP di dahimu — layar menghadap teman!</p>
          <div key={Math.ceil(t.sisa / 1000)} className="anim-pop text-[8rem] font-black leading-none">{Math.max(1, Math.ceil(t.sisa / 1000))}</div>
        </div>
      </Layar>
    );
  }

  if (fase === 'jeda') {
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji="⏰" judul="Waktu habis!" isi={`${penebak.nama} menjawab benar ${benar.length} kata`} />
        <Kartu className="text-center font-bold">{benar.length ? benar.join(' · ') : 'Belum ada yang benar 😅'}</Kartu>
        <Tombol warna="#1A1033" onClick={berikut}>{gi + 1 >= antrean.length ? 'Lihat hasil akhir 🏆' : 'Giliran berikutnya ➜'}</Tombol>
      </Layar>
    );
  }

  return (
    <Layar warna={kilat ?? meta.warna} className="transition-colors duration-200">
      <BarSisa sisa={t.sisa} total={durasi} />
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <p className="text-lg font-bold">Beri petunjuk ke {penebak.nama}</p>
        <div key={kata} className="anim-pop break-words text-6xl font-black leading-tight">{kata}</div>
        <p className="text-xl font-black">✅ {benar.length} &nbsp; ⏭️ {lewat.length}</p>
        {sensor.macet && <p className="rounded-xl bg-white px-3 py-1 text-sm font-bold">Sensor tidak aktif — teman bisa tekan tombol di bawah</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Tombol cepat warna="#FF5C5C" onClick={() => jawab(false)}>⬆ Lewati</Tombol>
        <Tombol cepat warna="#2EE6A6" terang={false} onClick={() => jawab(true)}>⬇ Benar</Tombol>
      </div>
    </Layar>
  );
}
