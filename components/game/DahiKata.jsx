'use client';
// Dahi Kata (online): penebak menaruh HP di dahi, teman memberi petunjuk.
// Saat mulai (fase 'main'), layout otomatis landscape + fullscreen: hanya kata besar + tombol keluar.
// Hanya pakai sensor miring (ke bawah = benar, ke atas = lewati). Tombol Lewati/Benar dihapus (sensor cukup);
// fallback tombol kecil muncul HANYA bila sensor macet.
import { useEffect, useRef, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, BarWaktu, Pesan, Kartu, Detik } from '@/components/ui';
import { useSensorMiring } from '@/hooks/useSensorMiring';
import PanelSensor from './PanelSensor';

export default function DahiKata({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const sayaPenebak = s.penebakId === idPemain;
  const [kilat, setKilat] = useState(null);
  const [showFallback, setShowFallback] = useState(false); // tampilkan tombol cadangan bila sensor macet
  const awal = useRef({ benar: 0, lewat: 0 });

  const sensor = useSensorMiring({
    aktif: sayaPenebak && s.fase === 'main',
    pantau: sayaPenebak && s.fase === 'bersiap', // uji sensor sebelum mulai
    onBawah: () => aksi('benar'),
    onAtas: () => aksi('lewat'),
  });

  // Kilatan hijau/merah + getar saat benar/lewat
  useEffect(() => {
    if (s.benar.length > awal.current.benar) { setKilat('#2EE6A6'); navigator.vibrate?.(80); }
    else if (s.lewat.length > awal.current.lewat) setKilat('#FF5C5C');
    awal.current = { benar: s.benar.length, lewat: s.lewat.length };
    const t = setTimeout(() => setKilat(null), 450);
    return () => clearTimeout(t);
  }, [s.benar.length, s.lewat.length]);

  // Bila sensor macet selama main, beri tombol cadangan (sensor tak bisa diandalkan).
  useEffect(() => {
    if (sayaPenebak && s.fase === 'main') {
      const t = setTimeout(() => setShowFallback(sensor.macet || sensor.status === 'tidakAda' || sensor.status === 'ditolak'), 1500);
      return () => clearTimeout(t);
    }
    setShowFallback(false);
  }, [sayaPenebak, s.fase, sensor.macet, sensor.status]);

  // Minta fullscreen saat masuk fase 'main' (penebak saja) untuk pengalaman imersif.
  useEffect(() => {
    if (sayaPenebak && s.fase === 'main' && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
    // Keluar fullscreen saat keluar fase main.
    if (s.fase !== 'main' && document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  }, [sayaPenebak, s.fase]);

  if (s.fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="🎉" judul="Semua giliran selesai!" /></Layar>;

  if (s.fase === 'bersiap') {
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Giliran {s.giliran} dari {s.total}</p>
        {sayaPenebak ? (
          <>
            <Pesan emoji="🤳" judul="Giliranmu menebak!" isi="Tekan Mulai, lalu ada hitung mundur 3 detik untuk menaruh HP di dahi (layar menghadap teman). Miring ke bawah = benar, ke atas = lewati." />
            <PanelSensor {...sensor} />
            <Tombol warna="#1A1033" onClick={async () => { await sensor.mintaIzin(); aksi('mulai'); }}>Mulai!</Tombol>
          </>
        ) : (
          <Pesan emoji="🗣️" judul={`${s.penebakNama} akan menebak`} isi="Kamu akan melihat katanya. Beri petunjuk TANPA menyebut kata itu!" />
        )}
        <BarWaktu sisaMs={s.sisaMs} totalMs={15000} versi={s._n} />
      </Layar>
    );
  }

  if (s.fase === 'hitung') {
    return (
      <Layar warna={meta.warna}>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <p className="text-2xl font-black">{sayaPenebak ? 'Taruh HP di dahimu — layar menghadap teman!' : `${s.penebakNama} bersiap…`}</p>
          <div key={Math.ceil(s.sisaMs / 1000)} className="anim-pop text-[8rem] font-black leading-none"><Detik sisaMs={s.sisaMs} versi={s._n} /></div>
        </div>
      </Layar>
    );
  }

  if (s.fase === 'jeda') {
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji="⏰" judul="Waktu habis!" isi={`${s.penebakNama} menjawab benar ${s.benar.length} kata`} />
        <Kartu className="text-center font-bold">{s.benar.length ? s.benar.join(' · ') : 'Belum ada yang benar 😅'}</Kartu>
      </Layar>
    );
  }

  // fase 'main' → LAYOUT LANDSCAPE FULLSCREEN: kata besar di tengah, bar waktu + tombol keluar saja.
  // Optimalkan untuk hp & tablet: rotasi tampilan via flex-row di layar lebar, kata tetap besar & mudah dibaca teman.
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 p-4 text-center landscape-optimized"
      style={{ background: kilat ?? meta.warna, transition: 'background 0.2s' }}
    >
      {/* Tombol keluar kecil di pojok supaya penebak bisa batal walau fullscreen */}
      <button
        onClick={() => { if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); aksi('lewat'); }}
        className="absolute right-4 top-4 z-10 min-h-[44px] rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-3 text-base font-black shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]"
      >✕ Keluar</button>

      <BarWaktu sisaMs={s.sisaMs} totalMs={s.durasi * 1000} versi={s._n} />
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <p className="text-lg font-bold">{sayaPenebak ? 'Kamu menebak — jangan lihat layar!' : `Beri petunjuk ke ${s.penebakNama}`}</p>
        <div key={s.kata} className="anim-pop break-words text-[clamp(3rem,12vw,8rem)] font-black leading-tight">{s.kata}</div>
        <p className="text-xl font-black">✅ {s.benar.length} &nbsp; ⏭️ {s.lewat.length}</p>
        {sayaPenebak && sensor.macet && <p className="rounded-xl bg-white px-3 py-1 text-sm font-bold">Sensor tidak aktif — ketuk di bawah untuk jawab</p>}
      </div>
      {/* Tombol Lewati/Benar HANYA muncul sebagai fallback bila sensor macet (tak dipakai default). */}
      {sayaPenebak && showFallback && (
        <div className="grid w-full max-w-md grid-cols-2 gap-3">
          <Tombol cepat warna="#FF5C5C" onClick={() => aksi('lewat')}>⬆ Lewati</Tombol>
          <Tombol cepat warna="#2EE6A6" terang={false} onClick={() => aksi('benar')}>⬇ Benar</Tombol>
        </div>
      )}
    </div>
  );
}
