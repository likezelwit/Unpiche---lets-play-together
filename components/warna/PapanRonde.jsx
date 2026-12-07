'use client';
// Peringkat satu ronde permainan warna: target di atas, tiap pemain dengan foto hasil jepretan, swatch warnanya, dan persen kemiripan.
import { useEffect, useState } from 'react';
import { X, ZoomIn } from 'lucide-react';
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
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
      <div
        style={{ background: targetHex, color: warnaTeks(targetHex) }}
        className="flex shrink-0 items-center justify-between rounded-3xl border border-white/25 px-5 py-3.5 shadow-lg"
      >
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider opacity-85">Target Warna</p>
          <p className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">
            {targetNama ? targetNama.toUpperCase() : targetHex}
          </p>
        </div>
        <span className="rounded-2xl bg-black/20 px-3 py-1.5 font-mono text-sm font-extrabold">
          {targetHex}
        </span>
      </div>

      <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto rounded-3xl border border-white/15 bg-slate-950/45 p-3 backdrop-blur-md">
        {hasil.map((h, i) => {
          const fotoUrl = fotoDataUrlSah(h.foto, 200000);
          return (
            <div
              key={h.id}
              className={`anim-naik flex items-center gap-3 rounded-2xl px-3.5 py-2.5 transition ${
                h.id === idSaya
                  ? 'border border-amber-300/70 bg-amber-400/20 text-white'
                  : 'border border-white/10 bg-white/8 text-white'
              }`}
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <span className="w-8 shrink-0 text-center text-xl font-extrabold tabular-nums">
                {MEDALI[i] ?? `${i + 1}.`}
              </span>
              {fotoUrl && (
                <button
                  type="button"
                  onClick={() => { putarSuara('panelTap', { volume: 0.6 }); setZoom(h); }}
                  aria-label={`Lihat foto ${h.nama}`}
                  className="group relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-white/25 bg-black"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={fotoUrl} alt={`Foto ${h.nama}`} className="h-full w-full object-cover" />
                  <span className="absolute inset-0 grid place-items-center bg-black/30 opacity-0 transition group-hover:opacity-100">
                    <ZoomIn className="h-4 w-4 text-white" />
                  </span>
                </button>
              )}
              <span className="min-w-0 flex-1 truncate text-base font-extrabold sm:text-lg">
                {h.nama}{h.id === idSaya ? ' (Kamu)' : ''}
              </span>
              <span
                style={{ background: h.hex || '#334155' }}
                className="h-10 w-10 shrink-0 rounded-2xl border border-white/30 shadow-inner"
                aria-label={h.hex || 'tidak ada'}
              />
              <span className="w-16 text-right font-display text-xl font-black tabular-nums sm:text-2xl">
                {h.pct}%
              </span>
            </div>
          );
        })}
      </div>

      <p className="shrink-0 text-center text-xs font-bold text-white/80 sm:text-sm">
        Poin ronde = persen ÷ 10 (dibulatkan). Ketuk foto untuk memperbesar.
      </p>

      {zoom && (
        <div
          className="fixed inset-0 z-[115] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          onClick={() => { putarSuara('switchOff', { volume: 0.6 }); setZoom(null); }}
        >
          <div
            className="anim-pop flex w-full max-w-md flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-display truncate text-lg font-extrabold">📸 {zoom.nama} — {zoom.pct}%</p>
              <button
                type="button"
                onClick={() => { putarSuara('switchOff', { volume: 0.6 }); setZoom(null); }}
                aria-label="Tutup foto"
                className="grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-slate-700 hover:bg-rose-500 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {fotoDataUrlSah(zoom.foto, 200000) && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={fotoDataUrlSah(zoom.foto, 200000)}
                alt={`Foto ${zoom.nama}`}
                className="max-h-[65dvh] w-full rounded-2xl bg-slate-950 object-contain"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
