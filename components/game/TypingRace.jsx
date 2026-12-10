'use client';
// components/game/TypingRace.jsx — Typing Race (Online Only, 2–10 pemain):
// Menara pendakian vulkanik: semakin tinggi posisi pemain, semakin panjang katanya & semakin cepat lava mengejar dari bawah!
import { useEffect, useRef, useState } from 'react';
import { Flame, Send, Zap } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import { getar, putarSuara } from '@/lib/efek';

export default function TypingRace({ s }) {
  const { aksi, idPemain } = usePermainan();
  const [ketikan, setKetikan] = useState('');
  const [goyang, setGoyang] = useState(false);
  const inputRef = useRef(null);
  const prevKataRef = useRef('');

  const targetKata = s.saya?.kata || '';

  useEffect(() => {
    if (targetKata && targetKata !== prevKataRef.current) {
      prevKataRef.current = targetKata;
      setKetikan('');
    }
  }, [targetKata]);

  useEffect(() => {
    if (s.fase === 'main') putarSuara('startTimer', { volume: 0.7 });
    else if (s.fase === 'selesai') putarSuara('score95', { volume: 0.85 });
  }, [s.fase]);

  const kirimKata = (teksKirim) => {
    const bersih = (teksKirim ?? ketikan).trim();
    if (!bersih || !s.sayaHidup || s.penonton || s.fase !== 'main') return;
    if (bersih.toLowerCase() === targetKata.trim().toLowerCase()) {
      getar(16, 'impactLight');
      putarSuara('ding', { volume: 0.75 });
      aksi('ketik', { teks: bersih });
      setKetikan('');
    } else {
      getar(28, 'error');
      putarSuara('fart', { volume: 0.45 });
      setGoyang(true);
      setTimeout(() => setGoyang(false), 380);
    }
  };

  const handleChange = (val) => {
    setKetikan(val);
    // Auto-kirim instan begitu ketikan persis sama dengan kata target!
    if (targetKata && val.trim().toLowerCase() === targetKata.trim().toLowerCase()) {
      kirimKata(val);
    }
  };

  const pendaki = s.pendaki || [];
  const maxView = Math.max(120, ...(pendaki.map((p) => p.tinggi || 0)), (s.lavaTinggi || 0) + 45);
  const minView = Math.max(-10, (s.lavaTinggi || 0) - 18);
  const rentang = Math.max(60, maxView - minView);
  const kePersen = (t) => Math.max(0, Math.min(96, ((t - minView) / rentang) * 100));
  const lavaPersen = Math.max(6, Math.min(100, ((s.lavaTinggi - minView) / rentang) * 100));

  return (
    <ArenaLayar tema="kobalt">
      <ArenaHUD
        gelap
        ikon="🌋"
        judul={s.fase === 'selesai' ? `Juara: ${s.pemenangNama || 'Selesai'}` : `Typing Race · Lava ${Math.round(s.lavaTinggi || 0)}m`}
        sub={`Laju lava ${s.kecepatanLava || 1.5} m/dtk · ${(s.hidup || []).length} selamat`}
        sisaMs={s.sisaMs}
        totalMs={s.totalMs}
        versi={s._n}
      />

      {/* Arena Visual Gunung Berapi & Posisi Pendaki */}
      <ArenaKartu className="relative min-h-0 flex-1 overflow-hidden !border-white/15 !bg-gradient-to-b from-slate-950 via-stone-900 to-orange-950 !p-0">
        {/* Garis skala ketinggian */}
        {[25, 60, 105, 160].map((m) => {
          const pct = kePersen(m);
          if (pct <= 2 || pct >= 98) return null;
          return (
            <div
              key={m}
              style={{ bottom: `${pct}%` }}
              className="pointer-events-none absolute inset-x-0 flex items-center justify-between border-t border-dashed border-white/15 px-3 text-[10px] font-bold text-white/40"
            >
              <span>{m}m</span>
              <span>Kata makin panjang!</span>
            </div>
          );
        })}

        {/* Pendaki Vertikal */}
        <div className="relative h-full w-full px-4">
          {pendaki.map((p, idx) => {
            const xPct = pendaki.length <= 1 ? 50 : 12 + (idx / Math.max(1, pendaki.length - 1)) * 76;
            const yPct = kePersen(p.tinggi);
            const isSaya = p.id === idPemain;
            return (
              <div
                key={p.id}
                style={{ left: `${xPct}%`, bottom: `${yPct}%` }}
                className={`absolute -translate-x-1/2 translate-y-1/2 transition-all duration-300 ${!p.hidup ? 'opacity-45 grayscale' : ''}`}
              >
                <div className="flex flex-col items-center">
                  <span className={`mb-0.5 rounded-lg px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums shadow ${
                    isSaya ? 'bg-amber-400 text-slate-950' : 'bg-slate-900/80 text-white'
                  }`}>
                    {p.tinggi}m
                  </span>
                  <div
                    style={{ borderColor: p.warna || '#3B82F6' }}
                    className={`grid h-10 w-10 place-items-center rounded-2xl border-2 bg-white text-xl shadow-lg ${
                      isSaya ? 'scale-110 ring-2 ring-amber-300' : ''
                    }`}
                  >
                    {p.hidup ? p.avatar : '🔥'}
                  </div>
                  <span className="mt-0.5 max-w-[68px] truncate text-[10px] font-extrabold text-white drop-shadow">
                    {p.nama}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Lava Menggelegak dari Bawah */}
        <div
          style={{ height: `${lavaPersen}%` }}
          className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-red-600 via-orange-500 to-amber-400/90 opacity-90 shadow-[0_-12px_32px_rgba(249,115,22,0.85)] transition-all duration-300"
        >
          <div className="flex items-center justify-center gap-2 pt-1 text-[11px] font-black uppercase tracking-widest text-yellow-100">
            <Flame className="h-3.5 w-3.5 animate-pulse" />
            <span>LAVA PANAS {Math.round(s.lavaTinggi || 0)}m</span>
          </div>
        </div>
      </ArenaKartu>

      {/* Panel Target Kata & Input Ketik Cepat */}
      {s.fase === 'main' && !s.penonton && (
        <ArenaKartu className={`shrink-0 !p-3.5 ${goyang ? 'anim-goyang border-rose-400 bg-rose-50' : ''}`}>
          {!s.sayaHidup ? (
            <div className="py-1 text-center">
              <p className="font-display text-lg font-extrabold text-rose-600">🌋 Kamu Tersentuh Lava!</p>
              <p className="text-xs font-semibold text-slate-500">Tinggi akhir: {s.saya?.tinggi || 0}m · Menunggu pemain lain selesai.</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                <span className="inline-flex items-center gap-1 rounded-xl bg-orange-100 px-2.5 py-1 text-orange-800">
                  <Zap className="h-3.5 w-3.5" />
                  Level {s.saya?.tier || 1} · {s.saya?.tinggi || 0}m
                </span>
                <span className="text-slate-500">
                  Kombo: <b className="text-emerald-600">{s.saya?.kombo || 0}x</b>
                </span>
              </div>

              {/* Kata / Kalimat Target dengan Highlight Huruf */}
              <div
                onClick={() => inputRef.current?.focus()}
                className="rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 py-2.5 text-center"
              >
                <p className="font-mono text-xl font-black tracking-wide text-slate-900 sm:text-2xl">
                  {targetKata.split('').map((ch, idx) => {
                    const diketikCh = ketikan[idx];
                    const sama = diketikCh && diketikCh.toLowerCase() === ch.toLowerCase();
                    const salah = diketikCh && diketikCh.toLowerCase() !== ch.toLowerCase();
                    return (
                      <span
                        key={idx}
                        className={sama ? 'text-emerald-600' : salah ? 'bg-rose-200 text-rose-700' : 'text-slate-900'}
                      >
                        {ch}
                      </span>
                    );
                  })}
                </p>
              </div>

              <form
                onSubmit={(e) => { e.preventDefault(); kirimKata(); }}
                className="flex gap-2"
              >
                <input
                  ref={inputRef}
                  value={ketikan}
                  onChange={(e) => handleChange(e.target.value)}
                  placeholder="Ketik kata di atas secepatnya…"
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  autoFocus
                  className="min-h-[46px] min-w-0 flex-1 rounded-2xl border-2 border-slate-200 bg-white px-4 font-mono text-base font-bold text-slate-900 outline-none focus:border-[#2563EB]"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[46px] shrink-0 items-center gap-1.5 rounded-2xl bg-[#2563EB] px-4 text-sm font-extrabold text-white shadow-md active:scale-95"
                >
                  <Send className="h-4 w-4" />
                  <span>Panjat</span>
                </button>
              </form>
            </div>
          )}
        </ArenaKartu>
      )}
    </ArenaLayar>
  );
}
