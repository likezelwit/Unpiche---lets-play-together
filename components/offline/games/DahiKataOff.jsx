'use client';
// Dahi Kata versi 1 HP: HP ditaruh di dahi penebak, teman memberi petunjuk. Sensor miring + tombol cadangan.
// Saat mulai: layout landscape + fullscreen, hanya kata besar + tombol keluar. Tombol Lewati/Benar dihapus default
// (sensor cukup); tombol kecil muncul HANYA bila sensor macet.
import { useEffect, useRef, useState } from 'react';
import { Layar, Tombol, Kartu, Pesan } from '@/components/ui';
import { BarSisa, OperHP, useTimer, acak, buatAntrean } from '../kit';
import { ambilKonten } from '@/engine/konten.js';
import { useSensorMiring } from '@/hooks/useSensorMiring';
import PanelSensor from '@/components/game/PanelSensor';

export default function DahiKataOff({ pemain, opsi, meta, tambah, selesai }) {
  // Antrean giliran dibuat sebagai state agar bisa diganti via swipe (bukan const useMemo).
  const [antrean, setAntrean] = useState(() => buatAntrean(pemain, opsi.ronde, acak)); // eslint-disable-line react-hooks/exhaustive-deps
  const [gi, setGi] = useState(0);
  const daftar = useRef(ambilKonten('kata_dahi', 200, { kategori: opsi.kategori }));
  const [fase, setFase] = useState('oper'); // oper | siap | hitung | main | jeda
  const [kata, setKata] = useState('');
  const [benar, setBenar] = useState([]);
  const [lewat, setLewat] = useState([]);
  const [kilat, setKilat] = useState(null);
  const [showFallback, setShowFallback] = useState(false);
  const t = useTimer();
  const penebak = pemain.find((p) => p.id === antrean[gi]);
  const durasi = Math.max(10, Math.min(300, opsi.durasi)) * 1000;

  // Ganti pemain via swipe di layar "Giliran menebak". Geser kanan = pemain berikut, kiri = sebelum.
  const gantiPemain = (arah) => {
    if (fase !== 'oper') return;
    const next = (arah === 'kanan' ? gi + 1 : gi - 1 + antrean.length) % antrean.length;
    if (next === gi) return;
    setGi(next);
  };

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

  // Bila sensor macet, tampilkan tombol cadangan setelah 1,5 dtk.
  useEffect(() => {
    if (fase === 'main') {
      const tm = setTimeout(() => setShowFallback(sensor.macet || sensor.status === 'tidakAda' || sensor.status === 'ditolak'), 1500);
      return () => clearTimeout(tm);
    }
    setShowFallback(false);
  }, [fase, sensor.macet, sensor.status]);

  // Fullscreen saat main untuk pengalaman imersif + kunci orientasi landscape.
  useEffect(() => {
    const el = document.documentElement;
    if (fase === 'main') {
      el.requestFullscreen?.().catch(() => {});
      // Coba kunci orientasi landscape (bila didukung). Gagal diam-diam (iOS tak dukung).
      try { screen.orientation?.lock?.('landscape').catch(() => {}); } catch {}
    } else {
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      try { screen.orientation?.unlock?.(); } catch {}
    }
  }, [fase]);

  function berikut() {
    if (gi + 1 >= antrean.length) { if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); return selesai(); }
    setGi(gi + 1); setBenar([]); setLewat([]); setFase('oper');
  }

  const adaSebelum = antrean.length > 1, adaSesudah = antrean.length > 1;
  if (fase === 'oper') return <OperHP pemain={penebak} warna={meta.warna} kecilNomor={`Giliran ${gi + 1} dari ${antrean.length}`} judul="Giliran menebak:" isi="Ambil HP, teman-temanmu akan memberi petunjuk. (Geser ←/→ untuk ganti pemain kalau yang ini tak mau duluan.)" tombol="Aku siap!" onSiap={() => setFase('siap')} onGantiKiri={() => gantiPemain('kiri')} onGantiKanan={() => gantiPemain('kanan')} adaSebelum={adaSebelum} adaSesudah={adaSesudah} />;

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

  // fase 'main' → LAYOUT LANDSCAPE (paksa rotasi bila HP portrait) FULLSCREEN: kata besar di tengah.
  return (
    <div
      className="landscape-paksa flex flex-col items-center justify-center gap-4 p-4 text-center"
      style={{ background: kilat ?? meta.warna, transition: 'background 0.2s' }}
    >
      <button
        onClick={() => { if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); setFase('jeda'); }}
        className="absolute right-4 top-4 z-10 min-h-[44px] rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-3 text-base font-black shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]"
      >✕ Keluar</button>

      <BarSisa sisa={t.sisa} total={durasi} />
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <p className="text-lg font-bold">Beri petunjuk ke {penebak.nama}</p>
        <div key={kata} className="anim-pop break-words text-[clamp(3rem,12vw,8rem)] font-black leading-tight">{kata}</div>
        <p className="text-xl font-black">✅ {benar.length} &nbsp; ⏭️ {lewat.length}</p>
        {sensor.macet && <p className="rounded-xl bg-white px-3 py-1 text-sm font-bold">Sensor tidak aktif — ketuk di bawah untuk jawab</p>}
      </div>
      {showFallback && (
        <div className="grid w-full max-w-md grid-cols-2 gap-3">
          <Tombol cepat warna="#FF5C5C" onClick={() => jawab(false)}>⬆ Lewati</Tombol>
          <Tombol cepat warna="#2EE6A6" terang={false} onClick={() => jawab(true)}>⬇ Benar</Tombol>
        </div>
      )}
    </div>
  );
}
