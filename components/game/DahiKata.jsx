'use client';
// Dahi Kata (online) — sama seperti versi 1 HP: saat penebak menekan "Mulai", layar otomatis
// fullscreen + landscape; saat bermain hanya ada kata besar, bar waktu, dan tombol keluar.
// Tombol Benar/Lewati DIHAPUS karena memakai sensor (cadangan hanya muncul bila sensor mati).
import { useEffect, useRef, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { usePopup } from '@/components/ui/Popup';
import { Layar, Tombol, BarWaktu, Pesan, Kartu, Detik } from '@/components/ui';
import { useSensorMiring } from '@/hooks/useSensorMiring';
import PanelSensor from './PanelSensor';
import { bukaLayarPenuhLandscape, tutupLayarPenuhLandscape } from '@/lib/layarpenuh.js';

export default function DahiKata({ s, meta }) {
  const { aksi, idPemain, keluar } = usePermainan();
  const popup = usePopup();
  const sayaPenebak = s.penebakId === idPemain;
  const [kilat, setKilat] = useState(null);
  const awal = useRef({ benar: 0, lewat: 0 });
  const pernahPenuh = useRef(false);

  const sensor = useSensorMiring({
    aktif: sayaPenebak && s.fase === 'main',
    pantau: sayaPenebak && (s.fase === 'bersiap' || s.fase === 'hitung'), // kalibrasi netral selagi HP ditata di dahi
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
  // Bersihkan fullscreen saat giliran selesai / komponen dibongkar
  useEffect(() => { if (pernahPenuh.current && s.fase !== 'main' && s.fase !== 'hitung') tutupLayarPenuhLandscape(); }, [s.fase]);
  useEffect(() => () => tutupLayarPenuhLandscape(), []);

  const keluarDariGame = async () => {
    if (await popup.tanya('Keluar dari room ini?', { ya: 'Keluar', judul: 'Keluar permainan' })) keluar();
  };

  if (s.fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="🎉" judul="Semua giliran selesai!" /></Layar>;

  if (s.fase === 'bersiap') {
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Giliran {s.giliran} dari {s.total}</p>
        {sayaPenebak ? (
          <>
            <Pesan emoji="🤳" judul="Giliranmu menebak!" isi="Tekan Mulai → layar otomatis landscape + fullscreen, lalu hitung mundur 3 detik untuk menaruh HP di dahi (layar menghadap teman). Miring ke bawah = benar, ke atas = lewati." />
            <PanelSensor {...sensor} />
            <Tombol warna="#1A1033" onClick={async () => { await sensor.mintaIzin(); pernahPenuh.current = true; await bukaLayarPenuhLandscape(); aksi('mulai'); }}>Mulai!</Tombol>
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
      <div className="fixed inset-0 z-[60] grid place-items-center text-white" style={{ background: meta.warna }}>
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-2xl font-black">{sayaPenebak ? 'Taruh HP di dahimu — layar menghadap teman!' : `${s.penebakNama} bersiap…`}</p>
          <div key={Math.ceil(s.sisaMs / 1000)} className="anim-pop text-[8rem] font-black leading-none"><Detik sisaMs={s.sisaMs} versi={s._n} /></div>
        </div>
        {sayaPenebak && <TombolKeluar onClick={keluarDariGame} />}
      </div>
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

  // fase 'main' — untuk penebak: FULLSCREEN + LANDSCAPE, hanya kata + timer + keluar (tanpa tombol benar/lewati)
  const sensorMati = sayaPenebak && (sensor.macet || ['ditolak', 'tidakAda'].includes(sensor.status));
  if (sayaPenebak) {
    return (
      <div className="fixed inset-0 z-[60] flex flex-col transition-colors duration-200" style={{ background: kilat ?? meta.warna }}>
        <div className="flex items-center gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <BarWaktu sisaMs={s.sisaMs} totalMs={s.durasi * 1000} versi={s._n} />
        </div>
        <div className="relative flex flex-1 flex-col items-center justify-center gap-2 overflow-hidden px-6 text-center">
          <div key={s.kata} className="anim-pop break-words font-black leading-tight" style={{ fontSize: 'clamp(3.5rem, 16vw, 10rem)' }}>{s.kata}</div>
          <p className="text-2xl font-black">✅ {s.benar.length}</p>
          {sensorMati && <p className="rounded-xl bg-white px-3 py-1 text-sm font-bold text-[#1A1033]">Sensor tidak aktif — tombol cadangan muncul di bawah</p>}
        </div>
        {sensorMati && (
          <div className="grid grid-cols-2 gap-3 px-5 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <Tombol cepat warna="#FF5C5C" onClick={() => aksi('lewat')}>⬆ Lewati</Tombol>
            <Tombol cepat warna="#2EE6A6" terang={false} onClick={() => aksi('benar')}>⬇ Benar</Tombol>
          </div>
        )}
        <TombolKeluar onClick={keluarDariGame} />
      </div>
    );
  }
  return (
    <Layar warna={kilat ?? meta.warna} className="transition-colors duration-200">
      <BarWaktu sisaMs={s.sisaMs} totalMs={s.durasi * 1000} versi={s._n} />
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <p className="text-lg font-bold">Beri petunjuk ke {s.penebakNama}</p>
        <div key={s.kata} className="anim-pop break-words text-6xl font-black leading-tight">{s.kata}</div>
        <p className="text-xl font-black">✅ {s.benar.length} &nbsp; ⏭️ {s.lewat.length}</p>
      </div>
    </Layar>
  );
}

function TombolKeluar({ onClick }) {
  return (
    <button onClick={onClick} aria-label="Keluar permainan"
      className="absolute right-3 top-3 z-10 min-h-[44px] rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-3 py-1 text-base font-black text-white shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]">
      ✕
    </button>
  );
}
