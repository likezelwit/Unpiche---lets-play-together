'use client';
// components/offline/games/LemonCepatOff.jsx — Make The Lemon Quickly versi 1 HP rame-rame.
import { useEffect, useRef, useState } from 'react';
import { Tombol } from '@/components/ui';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import { OperHP, useTimer, acak, tukarGiliranAntrean } from '../kit';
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
      <ArenaLayar warnaKustom="linear-gradient(180deg, #FEF9C3 0%, #FDE047 100%)" gelap={false}>
        <ArenaHUD gelap={false} ikon="🍋" judul={`Giliran ${gi + 1}/${antrean.length}`} sub={pemainAktif.nama || 'Pemain'} />
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <ArenaKartu className="w-full py-6 text-center">
            <div className="text-6xl">🧋</div>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-slate-900">Waktu Habis!</h2>
            <p className="mt-1 text-sm font-bold text-slate-600">
              {pemainAktif.avatar} {pemainAktif.nama || 'Pemain'} menyajikan:
            </p>
            <p className="mx-auto mt-3 inline-block rounded-2xl bg-amber-300 px-6 py-2 font-display text-4xl font-extrabold tabular-nums text-slate-950 shadow-sm">
              {cup} Cup
            </p>
          </ArenaKartu>
        </div>
        <Tombol warna="#2563EB" className="shrink-0" onClick={lanjutPemain}>
          {gi + 1 >= antrean.length ? '🏆 Lihat Hasil Akhir' : 'Oper ke Pemain Berikutnya ➜'}
        </Tombol>
      </ArenaLayar>
    );
  }

  const detik = Math.ceil(t.sisa / 1000);
  const persen = durasiMs ? Math.min(100, (t.sisa / durasiMs) * 100) : 0;
  const mepet = detik <= 3;

  return (
    <ArenaLayar warnaKustom="linear-gradient(180deg, #FEF9C3 0%, #FDE047 100%)" gelap={false}>
      <ArenaHUD
        gelap={false}
        ikon={pemainAktif.avatar}
        judul={pemainAktif.nama || 'Pemain'}
        sub={`Giliran ${gi + 1}/${antrean.length}`}
        kanan={
          <span className={`rounded-2xl px-3 py-1.5 text-sm font-black tabular-nums ${mepet ? 'anim-denyut bg-rose-500 text-white' : 'border border-slate-200 bg-white text-slate-900'}`}>
            {detik}d
          </span>
        }
      />
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900/10 p-0.5">
        <div className="h-full rounded-full transition-[width] duration-100 ease-linear" style={{ width: `${persen}%`, background: mepet ? '#EF4444' : '#2563EB' }} />
      </div>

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
    </ArenaLayar>
  );
}
