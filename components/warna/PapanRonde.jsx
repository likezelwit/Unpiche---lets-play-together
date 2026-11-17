'use client';
// Peringkat satu ronde permainan warna: target di atas, tiap pemain dengan warnanya dan persen kemiripan.
import { Kartu } from '@/components/ui';
import { warnaTeks } from '@/engine/warna.js';

const MEDALI = ['🥇', '🥈', '🥉'];

export default function PapanRonde({ targetHex, targetNama, hasil, idSaya }) {
  return (
    <div className="flex flex-1 flex-col gap-3">
      <div style={{ background: targetHex, color: warnaTeks(targetHex) }} className="rounded-2xl border-4 border-[#1A1033] px-4 py-3 text-center">
        <p className="text-sm font-black opacity-80">Warna target</p>
        <p className="text-3xl font-black">{targetNama ? targetNama.toUpperCase() : targetHex}</p>
      </div>
      <Kartu className="flex flex-col gap-2">
        {hasil.map((h, i) => (
          <div key={h.id} className={`anim-naik flex items-center gap-3 rounded-xl border-4 border-[#1A1033] px-3 py-2 ${h.id === idSaya ? 'bg-[#FFE14D]' : 'bg-white'}`} style={{ animationDelay: `${i * 70}ms` }}>
            <span className="w-8 text-xl font-black">{MEDALI[i] ?? `${i + 1}.`}</span>
            <span className="flex-1 truncate font-black">{h.nama}{h.id === idSaya ? ' (kamu)' : ''}</span>
            <span style={{ background: h.hex || '#E5E5E5' }} className="h-8 w-8 shrink-0 rounded-lg border-4 border-[#1A1033]" aria-label={h.hex || 'tidak ada'} />
            <span className="w-16 text-right text-2xl font-black tabular-nums">{h.pct}%</span>
          </div>
        ))}
      </Kartu>
      <p className="text-center text-sm font-bold">Poin ronde = persen ÷ 10 (dibulatkan)</p>
    </div>
  );
}
