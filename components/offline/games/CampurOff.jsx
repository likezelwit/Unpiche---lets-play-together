'use client';
// components/offline/games/CampurOff.jsx — Mode Campur versi 1 HP rame-rame:
// Playlist acak mini-game cepat dari koleksi UnpicHe, skor diakumulasikan ke hasil akhir!
import { useEffect, useState } from 'react';
import { Tombol } from '@/components/ui';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import VisualGame from '@/components/ui/VisualGame';
import GAME from '@/engine/games/index.js';
import { acak } from '../kit';
import BomEstafetOff from './BomEstafetOff';
import DahiKataOff from './DahiKataOff';
import JujurBeraniOff from './JujurBeraniOff';
import LemonCepatOff from './LemonCepatOff';
import MemoriOff from './MemoriOff';
import PenyusupOff from './PenyusupOff';
import RacikWarnaOff from './RacikWarnaOff';
import SebutTigaOff from './SebutTigaOff';
import TabuOff from './TabuOff';
import TebakAngkaOff from './TebakAngkaOff';
import { putarSuara } from '@/lib/efek';

const KOMPONEN_SUB = {
  penyusup: PenyusupOff,
  dahi_kata: DahiKataOff,
  tabu: TabuOff,
  bom_estafet: BomEstafetOff,
  racik_warna: RacikWarnaOff,
  sebut_3: SebutTigaOff,
  tebak_angka: TebakAngkaOff,
  jujur_berani: JujurBeraniOff,
  memori: MemoriOff,
  lemon_cepat: LemonCepatOff,
};

export default function CampurOff({ pemain, opsi, meta, skor, tambah, selesai }) {
  const [playlist] = useState(() => {
    const jumlah = Math.max(2, Math.min(7, Number(opsi?.ronde) || 5));
    const kandidat = Object.keys(KOMPONEN_SUB)
      .map((id) => GAME.ambil(id))
      .filter((g) => g && pemain.length >= g.minPemain && (!g.maksPemain || pemain.length <= g.maksPemain));
    const acakan = acak(kandidat.length ? kandidat : [GAME.ambil('sebut_3')].filter(Boolean));
    return Array.from({ length: jumlah }, (_, idx) => acakan[idx % acakan.length]);
  });

  const [idx, setIdx] = useState(0);
  const [jeda, setJeda] = useState(true);

  const subMeta = playlist[idx];

  useEffect(() => {
    if (!jeda) return;
    putarSuara('clockChime', { volume: 0.65 });
    const t = setTimeout(() => setJeda(false), 2200);
    return () => clearTimeout(t);
  }, [jeda, idx]);

  if (!subMeta) {
    return (
      <ArenaLayar tema="pesta" className="justify-center">
        <Tombol warna="#2563EB" onClick={() => selesai('Mode Campur selesai!')}>Lihat Hasil</Tombol>
      </ArenaLayar>
    );
  }

  if (jeda) {
    return (
      <ArenaLayar tema="pesta">
        <ArenaHUD ikon="🎲" judul="Mode Campur" sub={`Mini-Game ${idx + 1} dari ${playlist.length}`} />
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center">
          <ArenaKartu varian="kaca" className="w-full !p-5">
            <div className="mx-auto aspect-[4/3] w-48 overflow-hidden rounded-2xl border border-white/25 bg-white shadow-xl sm:w-52">
              <VisualGame id={subMeta.id} gambar={subMeta.gambar} nama={subMeta.nama} eager paksaAnimasi />
            </div>
            <h2 className="mt-4 font-display text-2xl font-extrabold text-white sm:text-3xl">{subMeta.nama}</h2>
            <p className="mt-1.5 text-sm font-semibold text-white/75">{subMeta.deskripsi}</p>
          </ArenaKartu>
        </div>
        <Tombol warna="#2563EB" className="shrink-0" onClick={() => setJeda(false)}>Main Sekarang ➜</Tombol>
      </ArenaLayar>
    );
  }

  const KomponenSub = KOMPONEN_SUB[subMeta.id];
  const subOpsi = {
    ...(subMeta.bawaan || {}),
    ronde: 1,
    ...(subMeta.bawaan?.durasi ? { durasi: Math.min(Number(subMeta.bawaan.durasi) || 30, 35) } : {}),
  };

  return (
    <KomponenSub
      key={`${subMeta.id}_${idx}`}
      pemain={pemain}
      opsi={subOpsi}
      meta={subMeta}
      skor={skor}
      tambah={tambah}
      selesai={() => {
        if (idx + 1 >= playlist.length) {
          selesai(`Selesai memainkan ${playlist.length} mini-game acak!`);
        } else {
          setIdx((x) => x + 1);
          setJeda(true);
        }
      }}
    />
  );
}
