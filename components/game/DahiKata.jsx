'use client';
// Kata di dahi (online): penebak menaruh HP di dahi, teman memberi petunjuk.
// Saat mulai (fase 'main'), layout otomatis landscape + fullscreen (dengan rotasi CSS bila layar potret).
import { useEffect, useRef, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { BarWaktu, Pesan, Detik } from '@/components/ui';
import ComboStreak from '@/components/ui/ComboStreak';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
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
      setKilat('#10B981');
      getar((s.streak || 0) >= 2 ? [25, 20, 45] : 30, (s.streak || 0) >= 2 ? 'impactMedium' : 'impactLight');
      putarSuara('ding', { volume: 0.8 });
    } else if (s.lewat.length > awal.current.lewat) {
      setKilat('#F43F5E');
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

  if (s.fase === 'selesai') {
    return (
      <ArenaLayar tema="pesta">
        <Pesan emoji="🎉" judul="Semua giliran selesai!" />
      </ArenaLayar>
    );
  }

  if (s.fase === 'bersiap') {
    return (
      <ArenaLayar tema="pesta">
        <ArenaHUD
          ikon="🤳"
          judul={meta?.nama || 'Kata di Dahi'}
          sub={`Giliran ${s.giliran} dari ${s.total}`}
          sisaMs={s.sisaMs}
          totalMs={15000}
          versi={s._n}
        />
        {sayaPenebak ? (
          <>
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-3 overflow-y-auto pr-0.5">
              <ArenaKartu varian="kaca" className="text-center">
                <div className="anim-pop text-5xl">🤳</div>
                <h2 className="mt-2 font-display text-2xl font-extrabold text-white">Giliranmu Menebak!</h2>
                <p className="mt-1.5 text-xs font-semibold text-white/80 sm:text-sm">
                  Tekan Mulai → hitung mundur 3 detik untuk taruh HP di dahi (otomatis landscape). Miring ke bawah = benar, ke atas = lewati.
                </p>
              </ArenaKartu>
              <PanelSensor {...sensor} />
            </div>
            <button
              type="button"
              onClick={async () => {
                await sensor.mintaIzin();
                screen.orientation?.lock?.('landscape').catch(() => {});
                aksi('mulai');
              }}
              className="inline-flex min-h-[54px] shrink-0 items-center justify-center rounded-2xl bg-amber-400 px-5 py-3 font-display text-lg font-extrabold text-slate-950 shadow-lg transition hover:bg-amber-300 active:scale-[0.97]"
            >
              Mulai Sekarang!
            </button>
          </>
        ) : (
          <div className="flex min-h-0 flex-1 items-center justify-center">
            <ArenaKartu varian="kaca" className="w-full text-center">
              <div className="text-5xl">🗣️</div>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-white">
                {s.penebakNama} Akan Menebak
              </h2>
              <p className="mt-1.5 text-sm font-semibold text-white/80">
                Kamu akan melihat katanya. Beri petunjuk TANPA menyebut kata itu!
              </p>
            </ArenaKartu>
          </div>
        )}
      </ArenaLayar>
    );
  }

  if (s.fase === 'hitung') {
    return (
      <ArenaLayar tema="pesta">
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <p className="font-display text-xl font-extrabold text-white sm:text-2xl">
            {sayaPenebak ? 'Putar HP horizontal & taruh di dahimu!' : `${s.penebakNama} bersiap…`}
          </p>
          <div key={Math.ceil(s.sisaMs / 1000)} className="anim-pop font-display text-[8rem] font-black leading-none text-amber-300 drop-shadow-lg">
            <Detik sisaMs={s.sisaMs} versi={s._n} />
          </div>
        </div>
      </ArenaLayar>
    );
  }

  if (s.fase === 'jeda') {
    return (
      <ArenaLayar tema="pesta">
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3">
          <ArenaKartu varian="kaca" className="w-full text-center">
            <div className="anim-pop text-5xl">⏰</div>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">Waktu Habis!</h2>
            <p className="mt-1 text-sm font-bold text-white/80">
              {s.penebakNama} menjawab benar {s.benar.length} kata
            </p>
          </ArenaKartu>
          <ArenaKartu varian="kacaTerang" className="max-h-44 w-full shrink-0 overflow-y-auto text-center font-bold text-slate-900">
            {s.benar.length ? s.benar.join(' · ') : 'Belum ada yang benar 😅'}
          </ArenaKartu>
        </div>
      </ArenaLayar>
    );
  }

  const bgAktif = kilat ?? 'linear-gradient(135deg, #1E1B4B 0%, #312E81 55%, #16143A 100%)';
  const gayaLandscape = potret && sayaPenebak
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
        <div className="min-w-0 flex-1 rounded-2xl border border-white/15 bg-white/10 px-3 py-1.5 backdrop-blur-md">
          <BarWaktu sisaMs={s.sisaMs} totalMs={s.durasi * 1000} versi={s._n} />
        </div>
        {sayaPenebak && (
          <button
            type="button"
            onClick={() => { if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); aksi('lewat'); }}
            className="min-h-[44px] shrink-0 whitespace-nowrap rounded-2xl bg-rose-500 px-4 text-sm font-extrabold text-white shadow-lg transition hover:bg-rose-400 active:scale-95"
          >
            ✕ Lewati
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
        <p className="rounded-full border border-white/15 bg-white/10 px-4 py-1 text-xs font-extrabold uppercase tracking-wider text-white/85 sm:text-sm">
          {sayaPenebak ? 'Kamu menebak — layar menghadap teman!' : `Beri petunjuk ke ${s.penebakNama}`}
        </p>
        <div key={s.kata} className="anim-pop break-words font-display text-[clamp(2.6rem,10vw,6.5rem)] font-black leading-none text-white drop-shadow-md">
          {s.kata}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-sm font-extrabold">
            ✅ {s.benar.length} &nbsp;·&nbsp; ⏭️ {s.lewat.length}
          </span>
          <ComboStreak streak={s.streak || 0} compact />
        </div>
        {sayaPenebak && sensor.macet && (
          <p className="rounded-xl bg-white/15 px-3 py-1 text-xs font-bold text-white/90">
            Sensor tidak aktif — ketuk tombol di bawah untuk jawab
          </p>
        )}
      </div>

      {sayaPenebak && showFallback && (
        <div className="mx-auto grid w-full max-w-md grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => aksi('lewat')}
            className="min-h-[50px] rounded-2xl bg-rose-500 px-4 py-2.5 font-display text-lg font-extrabold text-white shadow-lg transition active:scale-95"
          >
            ⬆ Lewati
          </button>
          <button
            type="button"
            onClick={() => aksi('benar')}
            className="min-h-[50px] rounded-2xl bg-emerald-500 px-4 py-2.5 font-display text-lg font-extrabold text-white shadow-lg transition active:scale-95"
          >
            ⬇ Benar
          </button>
        </div>
      )}
    </div>
  );
}
