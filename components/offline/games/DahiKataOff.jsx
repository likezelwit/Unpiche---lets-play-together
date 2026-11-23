'use client';
// Kata di dahi versi 1 HP: HP ditaruh di dahi penebak, teman memberi petunjuk. Sensor miring + tombol cadangan.
// Saat mulai: layout LANDSCAPE + fullscreen (dengan rotasi CSS otomatis bila layar masih potret).
import { useEffect, useRef, useState } from 'react';
import { Layar, Tombol, Kartu, Pesan } from '@/components/ui';
import ComboStreak, { hitungKelipatanCombo } from '@/components/ui/ComboStreak';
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
      setKilat('#2EE6A6');
    } else {
      setStreak(0);
      getar(35, 'impactLight');
      setLewat((b) => [...b, kata]);
      setKilat('#FF5C5C');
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
  const poinRef = useRef(0); poinRef.current = poinGiliran;
  useEffect(() => { if (fase === 'jeda' && penebak && poinRef.current > 0) tambah(penebak.id, poinRef.current); }, [fase]); // eslint-disable-line react-hooks/exhaustive-deps

  // Bila sensor macet atau tidak tersedia, langsung tampilkan tombol cadangan.
  useEffect(() => {
    if (fase === 'main') {
      setShowFallback(sensor.macet || sensor.status === 'tidakAda' || sensor.status === 'ditolak');
    } else {
      setShowFallback(false);
    }
  }, [fase, sensor.macet, sensor.status]);

  // Kunci orientasi landscape + fullscreen saat main/hitung.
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
    setGi(gi + 1); setBenar([]); setLewat([]); setStreak(0); setPoinGiliran(0); setFase('oper');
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
      <Layar warna={meta.warna}>
        <p className="font-bold">{penebak.avatar} {penebak.nama} · giliran {gi + 1} dari {antrean.length}</p>
        <Pesan emoji="🤳" judul="Taruh HP di dahi (Landscape)" isi="Setelah tekan Mulai ada hitung mundur 3 detik. Layar otomatis mode landscape menghadap teman. Miring ke bawah = benar, ke atas = lewati." />
        <PanelSensor {...sensor} />
        <Tombol warna="#1A1033" onClick={async () => {
          await sensor.mintaIzin();
          screen.orientation?.lock?.('landscape').catch(() => {});
          setFase('hitung');
          t.mulai(3000, mulaiMain);
        }}>Mulai!</Tombol>
      </Layar>
    );
  }

  if (fase === 'hitung') {
    return (
      <Layar warna={meta.warna}>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <p className="text-2xl font-black">Putar HP horizontal & taruh di dahimu — layar menghadap teman!</p>
          <div key={Math.ceil(t.sisa / 1000)} className="anim-pop text-[8rem] font-black leading-none">{Math.max(1, Math.ceil(t.sisa / 1000))}</div>
        </div>
      </Layar>
    );
  }

  if (fase === 'jeda') {
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji="⏰" judul="Waktu habis!" isi={`${penebak.nama} menjawab benar ${benar.length} kata (+${poinGiliran} poin)`} />
        <Kartu className="text-center font-bold">{benar.length ? benar.join(' · ') : 'Belum ada yang benar 😅'}</Kartu>
        <Tombol warna="#1A1033" onClick={berikut}>{gi + 1 >= antrean.length ? 'Lihat hasil akhir 🏆' : 'Giliran berikutnya ➜'}</Tombol>
      </Layar>
    );
  }

  // fase 'main' → LAYOUT LANDSCAPE FULLSCREEN (otomatis rotasi 90° bila device masih potret)
  const gayaLandscape = potret
    ? {
        width: '100dvh',
        height: '100dvw',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%) rotate(90deg)',
        background: kilat ?? meta.warna,
        transition: 'background 0.2s',
      }
    : {
        inset: 0,
        background: kilat ?? meta.warna,
        transition: 'background 0.2s',
      };

  return (
    <div
      className="fixed z-50 flex flex-col justify-between gap-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(0.75rem,env(safe-area-inset-top))] text-center text-[#1A1033]"
      style={gayaLandscape}
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <BarSisa sisa={t.sisa} total={durasi} />
        </div>
        <button
          onClick={() => { putarSuara('stopTimer', { volume: 0.7 }); if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); setFase('jeda'); }}
          className="min-h-[42px] shrink-0 whitespace-nowrap rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-3 text-sm font-black text-white shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]"
        >✕ Keluar</button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
        <p className="text-base font-black sm:text-lg">Beri petunjuk ke {penebak.nama}</p>
        <div key={kata} className="anim-pop break-words text-[clamp(2.5rem,10vw,6.5rem)] font-black leading-none">{kata}</div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <p className="text-lg font-black">✅ {benar.length} &nbsp; ⏭️ {lewat.length} &nbsp; ⭐ {poinGiliran}</p>
          <ComboStreak streak={streak} compact />
        </div>
        {sensor.macet && <p className="rounded-xl bg-white px-3 py-1 text-xs font-bold">Sensor tidak aktif — ketuk di bawah untuk jawab</p>}
      </div>

      {showFallback && (
        <div className="mx-auto grid w-full max-w-md grid-cols-2 gap-3">
          <Tombol cepat warna="#FF5C5C" className="!py-3 !text-lg" onClick={() => jawab(false)}>⬆ Lewati</Tombol>
          <Tombol cepat warna="#2EE6A6" terang={false} className="!py-3 !text-lg" onClick={() => jawab(true)}>⬇ Benar</Tombol>
        </div>
      )}
    </div>
  );
}
