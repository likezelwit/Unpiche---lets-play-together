'use client';
// components/ui/TombolMusikLatar.jsx — Tombol cepat menghidupkan/mematikan musik latar Lo-Fi yang menenangkan.
import { Music, VolumeX } from 'lucide-react';
import { usePengaturan } from '@/hooks/useIzin';
import { toggleMusikLatar } from '@/lib/musik';
import { getar, putarSuara } from '@/lib/efek';

export default function TombolMusikLatar() {
  const p = usePengaturan();
  const aktif = p.musikAktif !== false && (p.masterVolume ?? 1) > 0 && (p.musikVolume ?? 0.6) > 0;
  const mutedByVol = p.musikAktif !== false && ((p.masterVolume ?? 1) === 0 || (p.musikVolume ?? 0.6) === 0);

  const saatKlik = () => {
    getar(12, 'impactLight');
    putarSuara('panelTap1', { volume: 0.5 });
    toggleMusikLatar();
  };

  return (
    <button
      type="button"
      onClick={saatKlik}
      aria-pressed={aktif}
      aria-label={aktif ? 'Matikan musik latar Lo-Fi' : 'Nyalakan musik latar Lo-Fi'}
      title={mutedByVol ? 'Volume musik/master sedang 0% di Pengaturan' : aktif ? 'Musik Lo-Fi: Aktif (ketuk untuk bisukan)' : 'Musik Lo-Fi: Mati (ketuk untuk nyalakan)'}
      className={`fixed right-3 top-[max(4.65rem,calc(env(safe-area-inset-top)+4.1rem))] z-[45] inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full border-[3px] border-[#1A1033] px-3 py-1.5 text-xs font-black shadow-[3px_3px_0_#1A1033] transition active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0_#1A1033] ${
        aktif
          ? 'bg-[#2EE6A6] text-[#1A1033]'
          : 'bg-white/95 text-[#1A1033]/75'
      }`}
    >
      {aktif ? <Music className="h-4 w-4 shrink-0" /> : <VolumeX className="h-4 w-4 shrink-0" />}
      <span>{aktif ? 'Lo-Fi' : 'Bisu'}</span>
    </button>
  );
}
