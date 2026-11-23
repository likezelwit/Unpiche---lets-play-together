'use client';
// components/ui/ComboStreak.jsx — Pelacak kombo jawaban benar beruntun & efek visual pengali poin.
import { Flame, Zap } from 'lucide-react';

export function hitungKelipatanCombo(streak) {
  const s = Number(streak) || 0;
  if (s >= 7) return 4;
  if (s >= 4) return 3;
  if (s >= 2) return 2;
  return 1;
}

export default function ComboStreak({ streak = 0, compact = false, labelBonus = 'Poin' }) {
  if (!streak || streak < 2) return null;
  const kali = hitungKelipatanCombo(streak);
  const bg = kali >= 4 ? '#FF5CA8' : kali === 3 ? '#FF8A5B' : '#FFE14D';
  const teks = kali >= 4 ? '#FFFFFF' : '#1A1033';

  if (compact) {
    return (
      <div
        key={`c-${streak}`}
        style={{ background: bg, color: teks }}
        className="anim-pop inline-flex items-center gap-1 whitespace-nowrap rounded-full border-[3px] border-[#1A1033] px-2.5 py-0.5 text-xs font-black shadow-[2px_2px_0_#1A1033]"
        aria-live="polite"
      >
        {kali >= 3 ? <Zap className="h-3.5 w-3.5 shrink-0" /> : <Flame className="h-3.5 w-3.5 shrink-0" />}
        <span>{streak}x Beruntun</span>
        <span>·</span>
        <span>{kali}x {labelBonus}</span>
      </div>
    );
  }

  return (
    <div
      key={`f-${streak}`}
      style={{ background: bg, color: teks }}
      className="anim-pop pointer-events-none mx-auto inline-flex items-center gap-2 whitespace-nowrap rounded-2xl border-4 border-[#1A1033] px-4 py-1.5 text-sm font-black shadow-[4px_4px_0_#1A1033] sm:text-base"
      aria-live="polite"
    >
      {kali >= 3 ? <Zap className="h-5 w-5 shrink-0" /> : <Flame className="h-5 w-5 shrink-0" />}
      <span>COMBO {streak} BERUNTUN!</span>
      <span className="rounded-lg border-2 border-[#1A1033] bg-white px-2 py-0.5 text-xs font-black text-[#1A1033]">
        {kali}× {labelBonus}
      </span>
    </div>
  );
}
