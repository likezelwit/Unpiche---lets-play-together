'use client';
// components/game/TowerBlocks.jsx — Tower Blocks 3D (Uno Balok 3D, Online 2–10 pemain):
// Memakai kanvas Three.js 3D penuh + HUD minimalis non-obstruktif di atas panggung.
import { useEffect } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import TowerBlocks3D from './TowerBlocks3D';
import { putarSuara } from '@/lib/efek';

export default function TowerBlocks({ s }) {
  const { aksi } = usePermainan();

  useEffect(() => {
    if (s.fase === 'roboh') putarSuara('takeEject', { volume: 0.9 });
    else if (s.fase === 'selesai') putarSuara('score95', { volume: 0.85 });
  }, [s.fase]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0E1628] text-white">
      <TowerBlocks3D
        fase={s.fase}
        menara={s.menara}
        targetBlok={s.targetBlok}
        bebasPilih={s.bebasPilih}
        goyang={s.goyang}
        ketat={s.ketat}
        giliranSaya={s.giliranSaya}
        penonton={s.penonton}
        terakhirAksi={s.terakhirAksi}
        robohOlehNama={s.robohOlehNama}
        alasanRoboh={s.alasanRoboh}
        onTarik={({ tingkat, slot }) => aksi('tarik', { tingkat, slot })}
      />

      {/* Lencana Giliran & Tinggi Menara (tanpa backdrop-blur agar WebGL mulus) */}
      <div
        style={{ background: 'rgba(15, 23, 42, 0.88)' }}
        className="pointer-events-none absolute left-1/2 top-3 z-20 flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-white/15 px-3.5 py-1.5 text-xs font-extrabold shadow"
      >
        <span>{s.giliranSaya ? '🧱 Giliranmu!' : `⏳ Giliran ${s.giliranNama}`}</span>
        <span className="opacity-40">·</span>
        <span className="text-sky-300">Tinggi {s.tinggi || 12} · {s.arah > 0 ? '↻' : '↺'}</span>
      </div>
    </div>
  );
}
