'use client';
// components/offline/games/LemonCepatOff.jsx — Make The Lemon Quickly versi 1 HP rame-rame.
import { useEffect, useRef, useState } from 'react';
import { Layar, Tombol, Kartu, OperHP, BarSisa, useTimer, acak, tukarGiliranAntrean } from '../kit';
import { ArenaLemon } from '@/components/game/LemonCepat';
import { pilihResepBerikut, RESEP_LEMON, susunTombolBerikut, URUTAN_BAKU } from '@/engine/games/lemonCepat.js';
import { getar, putarSuara } from '@/lib/efek';

export default function LemonCepatOff({ pemain, opsi, meta, tambah, selesai }) {
  const [antrean, setAntrean] = useState(() => acak(pemain.map((p) => p.id)));
  const [gi, setGi] = useState(0);
  const [fase, setFase] = useState('oper'); // oper | main | rekap_giliran
  const [resep, setResep] = useState(() => RESEP_LEMON[0]);
  const [tahap, setTahap] = useState(0);
  const [ketuk, setKetuk] = useState(0);
  const [cup, setCup] = useState(0);
  const [streak, setStreak] = useState(0);
  const [urutanTombol, setUrutanTombol] = useState(URUTAN_BAKU);
  const [goyang, setGoyang] = useState(false);
  const [tumpah, setTumpah] = useState(false);
  const [baruSelesai, setBaruSelesai] = useState(false);
  const [hasilCup, setHasilCup] = useState({});

  const t = useTimer();
  const durasiMs = (opsi.durasi || 40) * 1000;
  const tingkat = opsi.tingkat || 'normal';
  const cupRef = useRef(0);
  const baruTimerRef = useRef(null);
  const tumpahTimerRef = useRef(null);
  cupRef.current = cup;

  const pemainAktif = pemain.find((p) => p.id === antrean[gi]) || pemain[0];

  useEffect(() => () => {
    t.henti();
    clearTimeout(baruTimerRef.current);
    clearTimeout(tumpahTimerRef.current);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function mulaiGiliran() {
    setResep(pilihResepBerikut(0, tingkat));
    setUrutanTombol(susunTombolBerikut(0, tingkat));
    setTahap(0);
    setKetuk(0);
    setCup(0);
    setStreak(0);
    setTumpah(false);
    setBaruSelesai(false);
    setFase('main');
    putarSuara('startTimer', { volume: 0.75 });
    t.mulai(durasiMs, () => {
      putarSuara('stopTimer', { volume: 0.75 });
      setHasilCup((prev) => ({ ...prev, [pemainAktif.id]: cupRef.current }));
      setFase('rekap_giliran');
    });
  }

  function tanganiLangkah(idAksi) {
    if (fase !== 'main') return;
    const langkah = resep.langkah[tahap];
    if (!langkah) return;

    if (idAksi === langkah.id) {
      const nextKetuk = ketuk + 1;
      if (nextKetuk >= langkah.target) {
        const nextTahap = tahap + 1;
        if (nextTahap >= resep.langkah.length) {
          const nextStreak = streak + 1;
          const nextCup = cup + 1;
          const bonus = nextStreak >= 5 ? 2 : nextStreak >= 3 ? 1 : 0;
          const poin = (resep.poin || 2) + bonus;
          getar([25, 20, 35], 'success');
          putarSuara('ding', { volume: 0.85 });
          tambah(pemainAktif.id, poin);
          setCup(nextCup);
          setStreak(nextStreak);
          setTahap(0);
          setKetuk(0);
          setResep(pilihResepBerikut(nextCup, tingkat, resep.id));
          setUrutanTombol(susunTombolBerikut(nextCup, tingkat));
          setBaruSelesai(true);
          clearTimeout(baruTimerRef.current);
          baruTimerRef.current = setTimeout(() => setBaruSelesai(false), 650);
          return;
        }
        getar(14, 'impactLight');
        putarSuara('selectBlobby', { volume: 0.65 });
        setTahap(nextTahap);
        setKetuk(0);
      } else {
        getar(16, 'impactMedium');
        putarSuara('pop', { volume: 0.7, rate: 0.95 + nextKetuk * 0.1 });
        setKetuk(nextKetuk);
      }
    } else {
      getar(40, 'error');
      putarSuara('fart', { volume: 0.55 });
      setStreak(0);
      if (tingkat !== 'santai') {
        setTahap(0);
        setKetuk(0);
        setTumpah(true);
      }
      setGoyang(true);
      clearTimeout(tumpahTimerRef.current);
      tumpahTimerRef.current = setTimeout(() => {
        setGoyang(false);
        setTumpah(false);
      }, 750);
    }
  }

  function lanjutPemain() {
    if (gi + 1 >= antrean.length) {
      const catatan = { ...hasilCup, [pemainAktif.id]: cup };
      const juara = pemain
        .map((p) => ({ nama: p.nama || 'Pemain', cup: catatan[p.id] || 0 }))
        .sort((a, b) => b.cup - a.cup)[0];
      return selesai(juara ? `Barista tercepat: ${juara.nama} (${juara.cup} cup es lemon!)` : '');
    }
    setGi((i) => i + 1);
    setFase('oper');
  }

  if (fase === 'oper') {
    return (
      <OperHP
        pemain={pemainAktif}
        warna={meta.warna}
        kecilNomor={`Giliran ${gi + 1} dari ${antrean.length}`}
        judul="Giliran Barista:"
        isi="Tiap cup punya pesanan berbeda (Es, Jeruk, Peras, Madu). Jangan salah tekan nanti gelasnya tumpah & posisi tombol ikut teracak!"
        tombol="🍋 Mulai Racik!"
        onGantiPemain={(arah) => setAntrean((a) => tukarGiliranAntrean(a, gi, pemain, arah))}
        onSiap={mulaiGiliran}
      />
    );
  }

  if (fase === 'rekap_giliran') {
    return (
      <Layar warna={meta.warna} className="justify-center">
        <Kartu className="flex flex-col items-center gap-3 py-6 text-center">
          <div className="text-6xl">🧋</div>
          <h2 className="text-3xl font-black">Waktu Habis!</h2>
          <p className="text-base font-bold">
            {pemainAktif.avatar} {pemainAktif.nama || 'Pemain'} berhasil menyajikan:
          </p>
          <p className="rounded-2xl border-4 border-[#1A1033] bg-[#FFE14D] px-6 py-2 text-4xl font-black tabular-nums shadow-[4px_4px_0_#1A1033]">
            {cup} Cup
          </p>
        </Kartu>
        <Tombol warna="#1A1033" onClick={lanjutPemain}>
          {gi + 1 >= antrean.length ? '🏆 Lihat Hasil Akhir' : 'Oper ke Pemain Berikutnya ➜'}
        </Tombol>
      </Layar>
    );
  }

  return (
    <Layar warna={meta.warna}>
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full border-2 border-[#1A1033] bg-white px-3 py-1 text-xs font-black">
          {pemainAktif.avatar} {pemainAktif.nama || 'Pemain'}
        </span>
        <span className="rounded-full border-2 border-[#1A1033] bg-[#FFE14D] px-3 py-1 text-xs font-black tabular-nums">
          Giliran {gi + 1}/{antrean.length}
        </span>
      </div>

      <BarSisa sisa={t.sisa} total={durasiMs} />

      <ArenaLemon
        resep={resep}
        tahap={tahap}
        ketuk={ketuk}
        cup={cup}
        streak={streak}
        urutanTombol={urutanTombol}
        tingkat={tingkat}
        goyang={goyang}
        tumpah={tumpah}
        baruSelesai={baruSelesai}
        onLangkah={tanganiLangkah}
      />
    </Layar>
  );
}
