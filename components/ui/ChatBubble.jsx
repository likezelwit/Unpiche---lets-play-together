'use client';
// components/ui/ChatBubble.jsx — Bubble chat mengambang (mirip notifikasi chat) yang muncul 10 detik lalu hilang.
// Dipakai di RuangTunggu & di dalam game supaya pesan baru gampang disadari.
// Juga ada indikator "titik merah" di tombol chat bila ada pesan belum dibaca.
import { useEffect, useRef, useState } from 'react';
import { putarSuara } from '@/lib/efek';

/** Bubble mengambang: tampilkan pesan terakhir. Hilang otomatis 10 dtk, atau geser kanan/kiri untuk langsung hilang. */
export function ChatBubble({ chat, terakhirDilihat, onLihat }) {
  const [tampil, setTampil] = useState(null);
  const [dx, setDx] = useState(0);
  const [seret, setSeret] = useState(false);
  const awalX = useRef(null);
  const dxRef = useRef(0);
  const terakhirBubble = useRef(terakhirDilihat || 0);
  const terakhir = chat[chat.length - 1];

  useEffect(() => {
    if (!terakhir) return;
    if (terakhir.t > Math.max(terakhirDilihat || 0, terakhirBubble.current)) {
      terakhirBubble.current = terakhir.t;
      setDx(0);
      dxRef.current = 0;
      setTampil(terakhir);
      putarSuara('spitOut1', { volume: 0.7 });
      onLihat?.(terakhir.t);
      const t = setTimeout(() => setTampil(null), 10000);
      return () => clearTimeout(t);
    }
  }, [terakhir]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!tampil) return null;

  const mulaiGeser = (e) => {
    try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch {}
    awalX.current = e.clientX;
    dxRef.current = 0;
    setSeret(true);
  };
  const gerakGeser = (e) => {
    if (awalX.current === null) return;
    const d = e.clientX - awalX.current;
    dxRef.current = d;
    setDx(d);
  };
  const selesaiGeser = () => {
    if (awalX.current === null) return;
    const akhir = dxRef.current;
    awalX.current = null;
    setSeret(false);
    if (Math.abs(akhir) >= 55) {
      putarSuara('whoosh', { volume: 0.65 });
      setTampil(null);
      setDx(0);
    } else {
      setDx(0);
    }
    dxRef.current = 0;
  };

  return (
    <div className="pointer-events-none fixed left-1/2 top-[max(0.75rem,env(safe-area-inset-top))] z-[95] w-[88%] max-w-sm -translate-x-1/2">
      <div
        onPointerDown={mulaiGeser}
        onPointerMove={gerakGeser}
        onPointerUp={selesaiGeser}
        onPointerCancel={selesaiGeser}
        style={{
          transform: `translateX(${dx}px)`,
          opacity: Math.max(0.15, 1 - Math.abs(dx) / 140),
          transition: seret ? 'none' : 'transform 0.2s ease, opacity 0.2s ease',
          touchAction: 'pan-y',
        }}
        className="pointer-events-auto anim-pop cursor-grab select-none rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-2 text-[#1A1033] shadow-[4px_4px_0_#1A1033] active:cursor-grabbing"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-black opacity-70">{tampil.avatar} {tampil.nama}</p>
          <span className="text-[10px] font-black opacity-45">↔ geser tutup</span>
        </div>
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

/** Panel chat lengkap (input + daftar pesan). Selalu mulai dari paling bawah saat dibuka. */
export function PanelChat({ chat, idPemain, onKirim, onTutup }) {
  const [teks, setTeks] = useState('');
  const daftarRef = useRef(null);

  useEffect(() => {
    putarSuara('cassetteOpen', { volume: 0.65 });
  }, []);

  useEffect(() => {
    const scrollBawah = () => {
      const el = daftarRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    };
    scrollBawah();
    const raf = requestAnimationFrame(scrollBawah);
    return () => cancelAnimationFrame(raf);
  }, [chat.length]);

  const kirim = () => { if (teks.trim()) { putarSuara('spitOut2', { volume: 0.7 }); onKirim(teks); setTeks(''); } };
  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-[#1A1033]/90 p-3" role="dialog" aria-label="Chat room">
      <div className="mb-2 flex items-center justify-between text-[#FFF8E7]">
        <h3 className="text-xl font-black">💬 Chat room</h3>
        <button onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); onTutup?.(); }} aria-label="Tutup chat" className="min-h-[44px] rounded-xl border-4 border-[#FFF8E7] bg-[#FF5CA8] px-3 font-black text-[#1A1033]">✕</button>
      </div>
      <div ref={daftarRef} className="flex flex-1 flex-col overflow-y-auto rounded-2xl border-4 border-[#FFF8E7] bg-white p-2 text-[#1A1033]">
        {chat.length === 0 ? <p className="m-auto p-6 text-center text-sm font-bold opacity-60">Belum ada pesan. Sapa temanmu!</p> :
          <div className="mt-auto flex flex-col">
            {chat.map((m, i) => (
              <div key={i} className={`mb-1 flex flex-col ${m.id === idPemain ? 'items-end' : 'items-start'}`}>
                <span className="text-xs font-bold opacity-70">{m.avatar} {m.nama}{m.id === idPemain ? ' (kamu)' : ''}</span>
                <span className={`max-w-[80%] rounded-xl border-2 border-[#1A1033] px-3 py-1 text-sm font-bold ${m.id === idPemain ? 'bg-[#5B2EFF] text-white' : 'bg-white text-[#1A1033]'}`}>{m.teks}</span>
              </div>
            ))}
          </div>}
      </div>
      <div className="mt-2 flex gap-2">
        <input value={teks} onChange={(e) => setTeks(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') kirim(); }} placeholder="Ketik pesan…" maxLength={200} autoFocus
          className="w-full rounded-xl border-4 border-[#1A1033] bg-white px-3 py-2 text-base font-bold text-[#1A1033] outline-none focus-visible:ring-4 focus-visible:ring-[#5B2EFF]" />
        <button onClick={kirim} className="min-h-[48px] shrink-0 rounded-xl border-4 border-[#1A1033] bg-[#5B2EFF] px-4 font-black text-white active:translate-y-[2px]">Kirim</button>
      </div>
    </div>
  );
}
