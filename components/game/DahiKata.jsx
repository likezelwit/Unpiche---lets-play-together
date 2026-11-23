'use client';
// Kata di dahi (online): penebak menaruh HP di dahi, teman memberi petunjuk.
// Saat mulai (fase 'main'), layout otomatis landscape + fullscreen (dengan rotasi CSS bila layar potret).
import { useEffect, useRef, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, BarWaktu, Pesan, Kartu, Detik } from '@/components/ui';
import ComboStreak from '@/components/ui/ComboStreak';
import { useSensorMiring } from '@/hooks/useSensorMiring';
import PanelSensor from './PanelSensor';
import { getar, putarSuara } from '@/lib/efek';

export default function DahiKata({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const sayaPenebak = !s.penonton && s.penebakId === idPemain;
  const [kilat, setKilat] = useState(null);
  const [showFallback, setShowFallback] = useState(false);
  const [potret, setPotret] = useState(false);
  const awal = useRef({ benar: 0, lewat: 0 });

  useEffect(() => {
    const cek = () => setPotret(window.innerHeight > window.innerWidth);
    cek();
    window.addEventListener('resize', cek);
    return () => window.removeEventListener('resize', cek);
  }, []);

  const sensor = useSensorMiring({
    aktif: sayaPenebak && s.fase === 'main',
    pantau: sayaPenebak && s.fase === 'bersiap',
    onBawah: () => aksi('benar'),
    onAtas: () => aksi('lewat'),
  });

  useEffect(() => {
    if (s.benar.length > awal.current.benar) {
      setKilat('#2EE6A6');
      getar((s.streak || 0) >= 2 ? [25, 20, 45] : 30, (s.streak || 0) >= 2 ? 'impactMedium' : 'impactLight');
      putarSuara('ding', { volume: 0.8 });
    } else if (s.lewat.length > awal.current.lewat) {
      setKilat('#FF5C5C');
      getar(25, 'impactLight');
      putarSuara('poof', { volume: 0.65 });
    }
    awal.current = { benar: s.benar.length, lewat: s.lewat.length };
    const t = setTimeout(() => setKilat(null), 450);
    return () => clearTimeout(t);
  }, [s.benar.length, s.lewat.length, s.streak]);

  useEffect(() => {
    if (s.fase === 'main') putarSuara('startTimer', { volume: 0.75 });
    else if (s.fase === 'jeda') putarSuara('whistle', { volume: 0.75 });
  }, [s.fase, s.giliran]);

  const dHitung = s.fase === 'hitung' ? Math.max(1, Math.min(3, Math.ceil((s.sisaMs || 0) / 1000))) : 0;
  useEffect(() => {
    if (s.fase !== 'hitung' || !dHitung) return;
    putarSuara(dHitung === 3 ? 'tick' : dHitung === 2 ? 'tick2' : 'tick3', { volume: 0.7 });
  }, [s.fase, dHitung]);

  useEffect(() => {
    if (sayaPenebak && s.fase === 'main') {
      setShowFallback(sensor.macet || sensor.status === 'tidakAda' || sensor.status === 'ditolak');
    } else {
      setShowFallback(false);
    }
  }, [sayaPenebak, s.fase, sensor.macet, sensor.status]);

  useEffect(() => {
    if (sayaPenebak && (s.fase === 'main' || s.fase === 'hitung')) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      screen.orientation?.lock?.('landscape').catch(() => {});
    } else if (s.fase !== 'main' && s.fase !== 'hitung') {
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      try { screen.orientation?.unlock?.(); } catch {}
    }
  }, [sayaPenebak, s.fase]);

  useEffect(() => () => {
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    try { screen.orientation?.unlock?.(); } catch {}
  }, []);

  if (s.fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="🎉" judul="Semua giliran selesai!" /></Layar>;

  if (s.fase === 'bersiap') {
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Giliran {s.giliran} dari {s.total}</p>
        {sayaPenebak ? (
          <>
            <Pesan emoji="🤳" judul="Giliranmu menebak!" isi="Tekan Mulai, lalu ada hitung mundur 3 detik untuk menaruh HP di dahi (otomatis landscape menghadap teman). Miring ke bawah = benar, ke atas = lewati." />
            <PanelSensor {...sensor} />
            <Tombol warna="#1A1033" onClick={async () => {
              await sensor.mintaIzin();
              screen.orientation?.lock?.('landscape').catch(() => {});
              aksi('mulai');
            }}>Mulai!</Tombol>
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
          <p className="text-2xl font-black">{sayaPenebak ? 'Putar HP horizontal & taruh di dahimu!' : `${s.penebakNama} bersiap…`}</p>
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

  const gayaLandscape = potret && sayaPenebak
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
          <BarWaktu sisaMs={s.sisaMs} totalMs={s.durasi * 1000} versi={s._n} />
        </div>
        {sayaPenebak && (
          <button
            onClick={() => { if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); aksi('lewat'); }}
            className="min-h-[42px] shrink-0 whitespace-nowrap rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-3 text-sm font-black text-white shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]"
          >✕ Lewati</button>
        )}
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
        <p className="text-base font-black sm:text-lg">{sayaPenebak ? 'Kamu menebak — layar menghadap teman!' : `Beri petunjuk ke ${s.penebakNama}`}</p>
        <div key={s.kata} className="anim-pop break-words text-[clamp(2.5rem,10vw,6.5rem)] font-black leading-none">{s.kata}</div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <p className="text-lg font-black">✅ {s.benar.length} &nbsp; ⏭️ {s.lewat.length}</p>
          <ComboStreak streak={s.streak || 0} compact />
        </div>
        {sayaPenebak && sensor.macet && <p className="rounded-xl bg-white px-3 py-1 text-xs font-bold">Sensor tidak aktif — ketuk di bawah untuk jawab</p>}
      </div>

      {sayaPenebak && showFallback && (
        <div className="mx-auto grid w-full max-w-md grid-cols-2 gap-3">
          <Tombol cepat warna="#FF5C5C" className="!py-3 !text-lg" onClick={() => aksi('lewat')}>⬆ Lewati</Tombol>
          <Tombol cepat warna="#2EE6A6" terang={false} className="!py-3 !text-lg" onClick={() => aksi('benar')}>⬇ Benar</Tombol>
        </div>
      )}
    </div>
  );
}

