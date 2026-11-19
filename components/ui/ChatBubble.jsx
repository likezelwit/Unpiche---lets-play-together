'use client';
// components/ui/ChatBubble.jsx — Bubble chat mengambang (mirip notifikasi chat) yang muncul 10 detik lalu hilang.
// Dipakai di RuangTunggu & di dalam game supaya pesan baru gampang disadari.
// Juga ada indikator "titik merah" di tombol chat bila ada pesan belum dibaca.
import { useEffect, useRef, useState } from 'react';

/** Bubble mengambang: tampilkan pesan terakhir. Hilang otomatis 10 dtk. */
export function ChatBubble({ chat, terakhirDilihat, onLihat }) {
  const [tampil, setTampil] = useState(null);
  const terakhirBubble = useRef(terakhirDilihat || 0);
  const terakhir = chat[chat.length - 1];
  useEffect(() => {
    if (!terakhir) return;
    if (terakhir.t > Math.max(terakhirDilihat || 0, terakhirBubble.current)) {
      terakhirBubble.current = terakhir.t;
      setTampil(terakhir);
      onLihat?.(terakhir.t);
      const t = setTimeout(() => setTampil(null), 10000);
      return () => clearTimeout(t);
    }
  }, [terakhir]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!tampil) return null;
  return (
    <div className="pointer-events-none fixed left-1/2 top-[max(0.75rem,env(safe-area-inset-top))] z-[95] w-[88%] max-w-sm -translate-x-1/2">
      <div className="anim-pop rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-2 text-[#1A1033] shadow-[4px_4px_0_#1A1033]">
        <p className="text-xs font-black opacity-70">{tampil.avatar} {tampil.nama}</p>
        <p className="truncate text-sm font-bold">{tampil.teks}</p>
      </div>
    </div>
  );
}

/** Indikator titik merah di tombol chat bila ada pesan belum dibaca. */
export function TitikMerah({ adaBaru }) {
  if (!adaBaru) return null;
  return <span className="absolute -right-1.5 -top-1.5 grid h-4 w-4 place-items-center rounded-full border-2 border-[#1A1033] bg-[#FF3B3B] text-[9px] font-black text-white" aria-label="Pesan belum dibaca" />;
}

/** Panel chat lengkap (input + daftar pesan). Dipakai di RuangTunggu & saat game berjalan. */
export function PanelChat({ chat, idPemain, onKirim, onTutup }) {
  const [teks, setTeks] = useState('');
  const kirim = () => { if (teks.trim()) { onKirim(teks); setTeks(''); } };
  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-[#1A1033]/90 p-3" role="dialog" aria-label="Chat room">
      <div className="mb-2 flex items-center justify-between text-[#FFF8E7]">
        <h3 className="text-xl font-black">💬 Chat room</h3>
        <button onClick={onTutup} aria-label="Tutup chat" className="min-h-[44px] rounded-xl border-4 border-[#FFF8E7] bg-[#FF5CA8] px-3 font-black text-[#1A1033]">✕</button>
      </div>
      <div className="flex-1 overflow-y-auto rounded-2xl border-4 border-[#FFF8E7] bg-white p-2 text-[#1A1033]">
        {chat.length === 0 ? <p className="p-6 text-center text-sm font-bold opacity-60">Belum ada pesan. Sapa temanmu!</p> :
          chat.map((m, i) => (
            <div key={i} className={`mb-1 flex flex-col ${m.id === idPemain ? 'items-end' : 'items-start'}`}>
              <span className="text-xs font-bold opacity-70">{m.avatar} {m.nama}{m.id === idPemain ? ' (kamu)' : ''}</span>
              <span className={`max-w-[80%] rounded-xl border-2 border-[#1A1033] px-3 py-1 text-sm font-bold ${m.id === idPemain ? 'bg-[#5B2EFF] text-white' : 'bg-white text-[#1A1033]'}`}>{m.teks}</span>
            </div>
          ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input value={teks} onChange={(e) => setTeks(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') kirim(); }} placeholder="Ketik pesan…" maxLength={200} autoFocus
          className="w-full rounded-xl border-4 border-[#1A1033] bg-white px-3 py-2 text-base font-bold text-[#1A1033] outline-none focus-visible:ring-4 focus-visible:ring-[#5B2EFF]" />
        <button onClick={kirim} className="min-h-[48px] shrink-0 rounded-xl border-4 border-[#1A1033] bg-[#5B2EFF] px-4 font-black text-white active:translate-y-[2px]">Kirim</button>
      </div>
    </div>
  );
}
