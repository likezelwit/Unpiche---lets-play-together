'use client';
// Kata di dahi versi 1 HP: HP ditaruh di dahi penebak, teman memberi petunjuk. Sensor miring + tombol cadangan.
// Saat mulai: layout LANDSCAPE + fullscreen (dengan rotasi CSS otomatis bila layar masih potret).
import { useEffect, useRef, useState } from 'react';
import { Tombol } from '@/components/ui';
import ComboStreak, { hitungKelipatanCombo } from '@/components/ui/ComboStreak';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import { BarSisa, OperHP, useTimer, acak, buatAntrean, tukarGiliranAntrean } from '../kit';
import { ambilKonten } from '@/engine/konten.js';
import { useSensorMiring } from '@/hooks/useSensorMiring';
import PanelSensor from '@/components/game/PanelSensor';
import { getar, putarSuara } from '@/lib/efek';

export default function DahiKataOff({ pemain, opsi, meta, tambah, selesai }) {
  const [antrean, setAntrean] = useState(() => buatAntrean(pemain, opsi.ronde, acak));
  const daftar = useRef(ambilKonten('kata_dahi', 200, { kategori: opsi.kategori, kataKustom: opsi.kataKustom }));
  const [gi, setGi] = useState(0);
  const [fase, setFase] = useState('oper'); // oper | siap | hitung | main | jeda
  const [kata, setKata] = useState('');
  const [benar, setBenar] = useState([]);
  const [lewat, setLewat] = useState([]);
  const [streak, setStreak] = useState(0);
  const [poinGiliran, setPoinGiliran] = useState(0);
  const [kilat, setKilat] = useState(null);
  const [showFallback, setShowFallback] = useState(false);
  const [potret, setPotret] = useState(false);
  const t = useTimer();
  const penebak = pemain.find((p) => p.id === antrean[gi]);
  const durasi = Math.max(10, Math.min(300, opsi.durasi)) * 1000;

  useEffect(() => {
    const cek = () => setPotret(window.innerHeight > window.innerWidth);
    cek();
    window.addEventListener('resize', cek);
    return () => window.removeEventListener('resize', cek);
  }, []);

  const kataBaru = () => setKata(daftar.current.pop() ?? 'Kata habis!');
  const jawab = (ok) => {
    if (fase !== 'main') return;
    putarSuara(ok ? 'ding' : 'poof', { volume: ok ? 0.8 : 0.65 });
    if (ok) {
      const nextStreak = streak + 1;
      const mult = hitungKelipatanCombo(nextStreak);
      setStreak(nextStreak);
      setPoinGiliran((p) => p + mult);
      getar(nextStreak >= 2 ? [20, 20, 40] : 25, nextStreak >= 2 ? 'impactMedium' : 'impactLight');
      setBenar((b) => [...b, kata]);
      setKilat('#10B981');
    } else {
      setStreak(0);
      getar(35, 'impactLight');
      setLewat((b) => [...b, kata]);
      setKilat('#F43F5E');
    }
    setTimeout(() => setKilat(null), 400);
    kataBaru();
  };
  const sensor = useSensorMiring({ aktif: fase === 'main', pantau: fase === 'siap', onBawah: () => jawab(true), onAtas: () => jawab(false) });

  function mulaiMain() {
    setStreak(0);
    setPoinGiliran(0);
    kataBaru();
    setFase('main');
    putarSuara('startTimer', { volume: 0.75 });
    t.mulai(durasi, () => {
      getar([40, 30, 50], 'impactMedium');
      putarSuara('whistle', { volume: 0.75 });
      setFase('jeda');
    });
  }

  const dHitung = fase === 'hitung' ? Math.max(1, Math.min(3, Math.ceil((t.sisa || 0) / 1000))) : 0;
  useEffect(() => {
    if (fase !== 'hitung' || !dHitung) return;
    putarSuara(dHitung === 3 ? 'tick' : dHitung === 2 ? 'tick2' : 'tick3', { volume: 0.7 });
  }, [fase, dHitung]);

  const poinRef = useRef(0);
  poinRef.current = poinGiliran;
  useEffect(() => {
    if (fase === 'jeda' && penebak && poinRef.current > 0) tambah(penebak.id, poinRef.current);
  }, [fase]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (fase === 'main') {
      setShowFallback(sensor.macet || sensor.status === 'tidakAda' || sensor.status === 'ditolak');
    } else {
      setShowFallback(false);
    }
  }, [fase, sensor.macet, sensor.status]);

  useEffect(() => {
    if (fase === 'main' || fase === 'hitung') {
      document.documentElement.requestFullscreen?.().catch(() => {});
      screen.orientation?.lock?.('landscape').catch(() => {});
    } else {
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      try { screen.orientation?.unlock?.(); } catch {}
    }
  }, [fase]);

  useEffect(() => () => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    try { screen.orientation?.unlock?.(); } catch {}
  }, []);

  function berikut() {
    if (gi + 1 >= antrean.length) {
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      try { screen.orientation?.unlock?.(); } catch {}
      return selesai();
    }
    setGi(gi + 1);
    setBenar([]);
    setLewat([]);
    setStreak(0);
    setPoinGiliran(0);
    setFase('oper');
  }

  if (fase === 'oper') {
    return (
      <OperHP
        pemain={penebak}
        warna={meta.warna}
        kecilNomor={`Giliran ${gi + 1} dari ${antrean.length}`}
        judul="Giliran menebak:"
        isi="Ambil HP, teman-temanmu akan memberi petunjuk."
        tombol="Aku siap!"
        onGantiPemain={(arah) => setAntrean((a) => tukarGiliranAntrean(a, gi, pemain, arah))}
        onSiap={() => setFase('siap')}
      />
    );
  }

  if (fase === 'siap') {
    return (
      <ArenaLayar tema="pesta">
        <ArenaHUD
          ikon={penebak.avatar}
          judul={penebak.nama}
          sub={`Giliran ${gi + 1} dari ${antrean.length}`}
        />
        <div className="flex min-h-0 flex-1 flex-col justify-center gap-3 overflow-y-auto pr-0.5">
          <ArenaKartu varian="kaca" className="text-center">
            <div className="anim-pop text-5xl">🤳</div>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-white">
              Taruh HP di Dahi (Landscape)
            </h2>
            <p className="mt-1.5 text-xs font-semibold text-white/80 sm:text-sm">
              Setelah tekan Mulai ada hitung mundur 3 detik. Layar otomatis mode landscape menghadap teman. Miring ke bawah = benar, ke atas = lewati.
            </p>
          </ArenaKartu>
          <PanelSensor {...sensor} />
        </div>
        <button
          type="button"
          onClick={async () => {
            await sensor.mintaIzin();
            screen.orientation?.lock?.('landscape').catch(() => {});
            setFase('hitung');
            t.mulai(3000, mulaiMain);
          }}
          className="inline-flex min-h-[54px] shrink-0 items-center justify-center rounded-2xl bg-amber-400 px-5 py-3 font-display text-lg font-extrabold text-slate-950 shadow-lg transition hover:bg-amber-300 active:scale-[0.97]"
        >
          Mulai Sekarang!
        </button>
      </ArenaLayar>
    );
  }

  if (fase === 'hitung') {
    return (
      <ArenaLayar tema="pesta">
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 text-center">
          <p className="font-display text-xl font-extrabold text-white sm:text-2xl">
            Putar HP horizontal & taruh di dahimu — layar menghadap teman!
          </p>
          <div key={Math.ceil(t.sisa / 1000)} className="anim-pop font-display text-[8rem] font-black leading-none text-amber-300 drop-shadow-lg">
            {Math.max(1, Math.ceil(t.sisa / 1000))}
          </div>
        </div>
      </ArenaLayar>
    );
  }

  if (fase === 'jeda') {
    return (
      <ArenaLayar tema="pesta">
        <ArenaHUD ikon={penebak.avatar} judul={penebak.nama} sub={`Giliran ${gi + 1}/${antrean.length}`} />
        <div className="my-auto flex min-h-0 flex-col gap-3">
          <ArenaKartu varian="kaca" className="w-full text-center">
            <div className="anim-pop text-5xl">⏰</div>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">Waktu Habis!</h2>
            <p className="mt-1 text-sm font-bold text-white/80">
              {penebak.nama} menjawab benar {benar.length} kata (+{poinGiliran} poin)
            </p>
          </ArenaKartu>
          <ArenaKartu varian="kacaTerang" className="max-h-[28dvh] overflow-y-auto text-center font-bold text-slate-900">
            {benar.length ? benar.join(' · ') : 'Belum ada yang benar 😅'}
          </ArenaKartu>
        </div>
        <Tombol warna="#2563EB" className="mt-auto shrink-0" onClick={berikut}>
          {gi + 1 >= antrean.length ? 'Lihat hasil akhir 🏆' : 'Giliran berikutnya ➜'}
        </Tombol>
      </ArenaLayar>
    );
  }

  const bgAktif = kilat ?? 'linear-gradient(135deg, #1E1B4B 0%, #312E81 55%, #16143A 100%)';
  const gayaLandscape = potret
    ? {
        width: '100dvh',
        height: '100dvw',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%) rotate(90deg)',
        background: bgAktif,
        transition: 'background 0.2s',
      }
    : {
        inset: 0,
        background: bgAktif,
        transition: 'background 0.2s',
      };

  return (
    <div
      className="fixed z-50 flex flex-col justify-between gap-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(0.75rem,env(safe-area-inset-top))] text-center text-white"
      style={gayaLandscape}
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1 rounded-2xl border border-white/15 bg-white/85 px-3 py-1.5 text-slate-900 shadow-sm backdrop-blur-md">
          <BarSisa sisa={t.sisa} total={durasi} />
        </div>
        <button
          type="button"
          onClick={() => { putarSuara('stopTimer', { volume: 0.7 }); if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); setFase('jeda'); }}
          className="min-h-[44px] shrink-0 whitespace-nowrap rounded-2xl bg-rose-500 px-4 text-sm font-extrabold text-white shadow-lg transition hover:bg-rose-400 active:scale-95"
        >
          ✕ Keluar
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
        <p className="rounded-full border border-white/15 bg-white/10 px-4 py-1 text-xs font-extrabold uppercase tracking-wider text-white/85 sm:text-sm">
          Beri petunjuk ke {penebak.nama}
        </p>
        <div key={kata} className="anim-pop break-words font-display text-[clamp(2.6rem,10vw,6.5rem)] font-black leading-none text-white drop-shadow-md">
          {kata}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-sm font-extrabold">
            ✅ {benar.length} &nbsp;·&nbsp; ⏭️ {lewat.length} &nbsp;·&nbsp; ⭐ {poinGiliran}
          </span>
          <ComboStreak streak={streak} compact />
        </div>
        {sensor.macet && (
          <p className="rounded-xl bg-white/15 px-3 py-1 text-xs font-bold text-white/90">
            Sensor tidak aktif — ketuk tombol di bawah untuk jawab
          </p>
        )}
      </div>

      {showFallback && (
        <div className="mx-auto grid w-full max-w-md grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => jawab(false)}
            className="min-h-[50px] rounded-2xl bg-rose-500 px-4 py-2.5 font-display text-lg font-extrabold text-white shadow-lg transition active:scale-95"
          >
            ⬆ Lewati
          </button>
          <button
            type="button"
            onClick={() => jawab(true)}
            className="min-h-[50px] rounded-2xl bg-emerald-500 px-4 py-2.5 font-display text-lg font-extrabold text-white shadow-lg transition active:scale-95"
          >
            ⬇ Benar
          </button>
        </div>
      )}
    </div>
  );
}
