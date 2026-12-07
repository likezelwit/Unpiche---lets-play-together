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
        className="pointer-events-auto anim-pop cursor-grab select-none rounded-2xl border border-slate-200 bg-white/95 px-4 py-2.5 text-slate-900 shadow-lg backdrop-blur-md active:cursor-grabbing"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-extrabold text-slate-600">{tampil.avatar} {tampil.nama}</p>
          <span className="text-[10px] font-semibold text-slate-400">↔ geser tutup</span>
        </div>
        <p className="truncate text-sm font-bold">{tampil.teks}</p>
      </div>
    </div>
  );
}

/** Indikator titik merah di tombol chat bila ada pesan belum dibaca. */
export function TitikMerah({ adaBaru }) {
  if (!adaBaru) return null;
  return <span className="absolute -right-1 -top-1 grid h-3.5 w-3.5 place-items-center rounded-full border-2 border-white bg-rose-500 text-[9px] font-black text-white" aria-label="Pesan belum dibaca" />;
}

/** Panel chat lengkap (input + daftar pesan). */
export function PanelChat({ chat, idPemain, onKirim, onTutup, kickHost = null }) {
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
    <div className="fixed inset-0 z-[100] flex flex-col bg-slate-950/75 p-3 backdrop-blur-sm" role="dialog" aria-label="Chat room">
      <div className="mx-auto flex h-full w-full max-w-lg flex-col gap-2.5">
        <div className="flex items-center justify-between text-white">
          <h3 className="font-display text-xl font-extrabold">💬 Chat Room</h3>
          <button onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); onTutup?.(); }} aria-label="Tutup chat" className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-lg font-extrabold text-white hover:bg-rose-500">✕</button>
        </div>
        {kickHost && (kickHost.tampil || kickHost.sisaDetik > 0) && (
          <div className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-bold shadow ${
            kickHost.tampil ? 'border-rose-300 bg-rose-50 text-rose-950' : 'border-amber-300 bg-amber-50 text-amber-950'
          }`}>
            {kickHost.tampil ? (
              <>
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold">⚠️ Host terputus ≥ 1 menit</p>
                  <p className="text-[11px] font-semibold tabular-nums text-rose-700">
                    Setuju Kick Host: {kickHost.jumlah}/{kickHost.target} pemain (min. 1/4)
                  </p>
                </div>
                <button
                  type="button"
                  disabled={kickHost.sudahVote}
                  onClick={() => { putarSuara('takeEject', { volume: 0.75 }); kickHost.onVote?.(); }}
                  className="shrink-0 rounded-xl bg-rose-600 px-3 py-2 text-xs font-extrabold text-white shadow-sm active:scale-95 disabled:bg-emerald-600"
                >
                  {kickHost.sudahVote ? `Menunggu (${kickHost.jumlah}/${kickHost.target})` : 'Kick Host'}
                </button>
              </>
            ) : (
              <p className="w-full text-[11px] font-bold">
                ⏳ Host terputus — tombol Kick Host muncul dalam <span className="tabular-nums">{kickHost.sisaDetik}d</span>
              </p>
            )}
          </div>
        )}
        <div ref={daftarRef} className="flex flex-1 flex-col overflow-y-auto rounded-3xl border border-slate-200 bg-white p-3 text-slate-900 shadow-xl">
          {chat.length === 0 ? <p className="m-auto p-6 text-center text-sm font-semibold text-slate-400">Belum ada pesan. Sapa temanmu!</p> :
            <div className="mt-auto flex flex-col gap-1.5">
              {chat.map((m, i) => (
                <div key={i} className={`flex flex-col ${m.id === idPemain ? 'items-end' : 'items-start'}`}>
                  <span className="px-1 text-[11px] font-bold text-slate-400">{m.avatar} {m.nama}{m.id === idPemain ? ' (kamu)' : ''}</span>
                  <span className={`max-w-[80%] rounded-2xl px-3.5 py-1.5 text-sm font-semibold ${m.id === idPemain ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-800'}`}>{m.teks}</span>
                </div>
              ))}
            </div>}
        </div>
        <div className="flex gap-2">
          <input value={teks} onChange={(e) => setTeks(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') kirim(); }} placeholder="Ketik pesan…" maxLength={200} autoFocus
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-base font-semibold text-slate-900 outline-none focus:border-[#2563EB]" />
          <button onClick={kirim} className="min-h-[48px] shrink-0 rounded-2xl bg-[#2563EB] px-5 font-extrabold text-white shadow-md active:scale-95">Kirim</button>
        </div>
      </div>
    </div>
  );
}
