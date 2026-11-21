'use client';
// Peringkat satu ronde permainan warna: target di atas, tiap pemain dengan foto hasil jepretan, swatch warnanya, dan persen kemiripan.
import { useState } from 'react';
import { Kartu } from '@/components/ui';
import { warnaTeks } from '@/engine/warna.js';

const MEDALI = ['🥇', '🥈', '🥉'];

export default function PapanRonde({ targetHex, targetNama, hasil, idSaya }) {
  const [zoom, setZoom] = useState(null);

  return (
    <div className="flex flex-1 flex-col gap-3">
      <div style={{ background: targetHex, color: warnaTeks(targetHex) }} className="rounded-2xl border-4 border-[#1A1033] px-4 py-3 text-center">
        <p className="text-sm font-black opacity-80">Warna target</p>
        <p className="text-3xl font-black">{targetNama ? targetNama.toUpperCase() : targetHex}</p>
      </div>
      <Kartu className="flex flex-col gap-2">
        {hasil.map((h, i) => (
          <div key={h.id} className={`anim-naik flex items-center gap-2.5 rounded-xl border-4 border-[#1A1033] px-3 py-2 ${h.id === idSaya ? 'bg-[#FFE14D]' : 'bg-white'}`} style={{ animationDelay: `${i * 70}ms` }}>
            <span className="w-7 shrink-0 text-xl font-black">{MEDALI[i] ?? `${i + 1}.`}</span>
            {h.foto && (
              <button
                type="button"
                onClick={() => setZoom(h)}
                aria-label={`Lihat foto ${h.nama}`}
                className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 border-[#1A1033] bg-black"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={h.foto} alt={`Foto ${h.nama}`} className="h-full w-full object-cover" />
              </button>
            )}
            <span className="flex-1 truncate font-black">{h.nama}{h.id === idSaya ? ' (kamu)' : ''}</span>
            <span style={{ background: h.hex || '#E5E5E5' }} className="h-8 w-8 shrink-0 rounded-lg border-4 border-[#1A1033]" aria-label={h.hex || 'tidak ada'} />
            <span className="w-14 text-right text-2xl font-black tabular-nums">{h.pct}%</span>
          </div>
        ))}
      </Kartu>
      <p className="text-center text-sm font-bold">Poin ronde = persen ÷ 10 (dibulatkan). Ketuk foto untuk perbesar.</p>

      {zoom && (
        <div className="fixed inset-0 z-[115] flex items-center justify-center bg-black/85 p-4" onClick={() => setZoom(null)}>
          <div className="anim-pop flex w-full max-w-md flex-col gap-3 rounded-2xl border-4 border-[#1A1033] bg-[#FFF8E7] p-4 text-[#1A1033]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <p className="font-black">📸 {zoom.nama} — {zoom.pct}%</p>
              <button onClick={() => setZoom(null)} className="h-9 w-9 rounded-xl border-2 border-[#1A1033] bg-[#FF5CA8] font-black text-white">✕</button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={zoom.foto} alt={`Foto ${zoom.nama}`} className="max-h-[65dvh] w-full rounded-xl border-2 border-[#1A1033] bg-black object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}
