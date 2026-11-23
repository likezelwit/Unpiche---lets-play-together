'use client';
// Peringkat satu ronde permainan warna: target di atas, tiap pemain dengan foto hasil jepretan, swatch warnanya, dan persen kemiripan.
import { useEffect, useState } from 'react';
import { Kartu } from '@/components/ui';
import { warnaTeks } from '@/engine/warna.js';
import { fotoDataUrlSah } from '@/lib/validasi.js';
import { putarSuara } from '@/lib/efek';

const MEDALI = ['🥇', '🥈', '🥉'];

export default function PapanRonde({ targetHex, targetNama, hasil, idSaya }) {
  const [zoom, setZoom] = useState(null);

  useEffect(() => {
    if (!Array.isArray(hasil) || hasil.length === 0) return;
    const top = Math.max(...hasil.map((h) => Number(h.pct) || 0));
    if (top >= 100) putarSuara('score100', { volume: 0.9 });
    else if (top >= 95) putarSuara('score95', { volume: 0.9 });
    else if (top >= 55) putarSuara('ding', { volume: 0.75 });
    else if (top < 30) putarSuara('fart', { volume: 0.7 });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex flex-1 flex-col gap-3">
      <div style={{ background: targetHex, color: warnaTeks(targetHex) }} className="rounded-2xl border-4 border-[#1A1033] px-4 py-3 text-center">
        <p className="text-sm font-black opacity-80">Warna target</p>
        <p className="text-3xl font-black">{targetNama ? targetNama.toUpperCase() : targetHex}</p>
      </div>
      <Kartu className="flex flex-col gap-1.5 !p-3">
        {hasil.map((h, i) => (
          <div key={h.id} className={`anim-naik flex items-center gap-2.5 rounded-xl border-2 border-[#1A1033] px-3 py-2 ${h.id === idSaya ? 'bg-[#FFE14D]' : 'bg-white'}`} style={{ animationDelay: `${i * 70}ms` }}>
            <span className="w-7 shrink-0 text-lg font-black tabular-nums">{MEDALI[i] ?? `${i + 1}.`}</span>
            {fotoDataUrlSah(h.foto, 200000) && (
              <button
                type="button"
                onClick={() => { putarSuara('panelTap', { volume: 0.6 }); setZoom(h); }}
                aria-label={`Lihat foto ${h.nama}`}
                className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border-2 border-[#1A1033] bg-black"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={fotoDataUrlSah(h.foto, 200000)} alt={`Foto ${h.nama}`} className="h-full w-full object-cover" />
              </button>
            )}
            <span className="flex-1 truncate text-sm font-black sm:text-base">{h.nama}{h.id === idSaya ? ' (kamu)' : ''}</span>
            <span style={{ background: h.hex || '#E5E5E5' }} className="h-8 w-8 shrink-0 rounded-lg border-2 border-[#1A1033]" aria-label={h.hex || 'tidak ada'} />
            <span className="w-12 text-right text-xl font-black tabular-nums sm:text-2xl">{h.pct}%</span>
          </div>
        ))}
      </Kartu>
      <p className="text-center text-sm font-bold">Poin ronde = persen ÷ 10 (dibulatkan). Ketuk foto untuk perbesar.</p>

      {zoom && (
        <div className="fixed inset-0 z-[115] flex items-center justify-center bg-black/85 p-4" onClick={() => { putarSuara('switchOff', { volume: 0.6 }); setZoom(null); }}>
          <div className="anim-pop flex w-full max-w-md flex-col gap-3 rounded-2xl border-4 border-[#1A1033] bg-[#FFF8E7] p-4 text-[#1A1033]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <p className="font-black">📸 {zoom.nama} — {zoom.pct}%</p>
              <button onClick={() => { putarSuara('switchOff', { volume: 0.6 }); setZoom(null); }} className="h-9 w-9 rounded-xl border-2 border-[#1A1033] bg-[#FF5CA8] font-black text-white">✕</button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {fotoDataUrlSah(zoom.foto, 200000) && (
              <img src={fotoDataUrlSah(zoom.foto, 200000)} alt={`Foto ${zoom.nama}`} className="max-h-[65dvh] w-full rounded-xl border-2 border-[#1A1033] bg-black object-contain" />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
