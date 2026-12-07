'use client';
// Layar jeda antar mini-game pada mode Campur (saat mini-game berjalan, GameRouter memakai layar game aslinya).
import { useEffect } from 'react';
import { Pesan, Detik } from '@/components/ui';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import VisualGame from '@/components/ui/VisualGame';
import { putarSuara } from '@/lib/efek';

export default function Campur({ s, meta }) {
  const ke = s.campur?.ke || 0;
  const d = s.fase === 'selesai' ? 0 : Math.max(0, Math.min(3, Math.ceil((s.sisaMs || 0) / 1000)));

  useEffect(() => {
    if (s.fase !== 'selesai' && ke > 0) putarSuara('diceSpin', { volume: 0.75 });
  }, [ke, s.fase]);

  useEffect(() => {
    if (s.fase !== 'selesai' && d > 0 && d <= 3) putarSuara('clockChime', { volume: 0.6 });
  }, [d, s.fase]);

  if (s.fase === 'selesai') {
    return (
      <ArenaLayar tema="pesta">
        <Pesan emoji="🎉" judul="Semua mini-game selesai!" />
      </ArenaLayar>
    );
  }

  const b = s.berikutnya;
  return (
    <ArenaLayar tema="pesta">
      <ArenaHUD ikon="🎲" judul="Mode Campur" sub={`Mini-game ${s.campur.ke} dari ${s.campur.dari}`} />

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 text-center">
        <ArenaKartu varian="kaca" className="w-full !p-5">
          {b?.gambar && (
            <div className="mx-auto aspect-[4/3] w-48 overflow-hidden rounded-2xl border border-white/25 bg-white shadow-xl sm:w-52">
              <VisualGame id={b.id} gambar={b.gambar} nama={b.nama} eager paksaAnimasi />
            </div>
          )}
          <h2 className="mt-4 font-display text-2xl font-extrabold leading-tight text-white sm:text-3xl">
            {b?.nama ?? 'Mengacak…'}
          </h2>
          {b?.deskripsi && <p className="mt-1.5 text-sm font-semibold text-white/75">{b.deskripsi}</p>}
        </ArenaKartu>
      </div>

      <div className="shrink-0 rounded-2xl bg-amber-400 px-5 py-3.5 text-center font-display text-lg font-extrabold text-slate-950 shadow-lg">
        Mulai dalam <Detik sisaMs={s.sisaMs} versi={s._n} /> detik
      </div>
    </ArenaLayar>
  );
}
