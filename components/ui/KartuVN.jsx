'use client';
// components/ui/KartuVN.jsx — Pesan suara (voice note) bergaya WhatsApp: tombol putar + gelombang + durasi.
// Dipakai Suara Terbalik (versi 1 HP & online).
const TINGGI_BAR = [0.5, 0.8, 0.4, 0.95, 0.6, 0.35, 0.75, 0.5, 0.9, 0.45, 0.7, 0.55, 0.85, 0.4, 0.65, 0.5, 0.95, 0.6, 0.45, 0.75];

export default function KartuVN({ nama, label, durasiMs, onPutar, sedangPutar }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl rounded-br-md border-4 border-[#1A1033] bg-[#E7FFDB] p-3 text-[#1A1033] shadow-[4px_4px_0_#1A1033]">
      <button onClick={onPutar} aria-label="Putar pesan suara"
        className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-4 border-[#1A1033] bg-white text-xl active:scale-95">
        {sedangPutar ? '⏸' : '▶️'}
      </button>
      <div className="flex h-8 flex-1 items-center gap-[3px]" aria-hidden>
        {TINGGI_BAR.map((t, i) => (
          <span key={i} className={`w-[4px] rounded-full bg-[#1A1033] ${sedangPutar ? 'anim-denyut' : 'opacity-60'}`}
            style={{ height: `${Math.round(t * 100)}%`, animationDelay: `${i * 90}ms` }} />
        ))}
      </div>
      <div className="shrink-0 text-right">
        {label && <p className="text-xs font-black uppercase opacity-70">{label}</p>}
        <p className="text-sm font-black leading-tight">{nama}</p>
        <p className="text-xs font-bold tabular-nums opacity-70">{Math.max(1, Math.round((durasiMs || 1000) / 1000))},0 dtk</p>
      </div>
    </div>
  );
}
