'use client';
// components/game/DrawIt.jsx — Draw It! (Online 2–5 pemain):
// 1 orang menjadi Penggambar Utama, pemain lain melihat goresannya secara LIVE dan langsung meniru di kanvasnya!
import { useEffect, useRef, useState } from 'react';
import { Check, Lock, Send, Sparkles } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import KanvasGambar, { KanvasTampil } from '@/components/gambar/KanvasGambar';
import { getar, putarSuara } from '@/lib/efek';

export default function DrawIt({ s }) {
  const { aksi } = usePermainan();
  const [lokalStrokes, setLokalStrokes] = useState([]);
  const strokesRef = useRef([]);
  const lastJsonRef = useRef('[]');
  strokesRef.current = lokalStrokes;

  useEffect(() => {
    setLokalStrokes([]);
    lastJsonRef.current = '[]';
  }, [s.giliran]);

  useEffect(() => {
    if (s.fase === 'gambar') putarSuara('startTimer', { volume: 0.7 });
    else if (s.fase === 'banding') putarSuara('clockChime', { volume: 0.7 });
    else if (s.fase === 'selesai') putarSuara('score95', { volume: 0.85 });
  }, [s.fase, s.giliran]);

  const kirimSync = (arr) => {
    const json = JSON.stringify(arr);
    if (json === lastJsonRef.current) return;
    lastJsonRef.current = json;
    aksi(s.sayaKetua ? 'sync_gambar' : 'sync_tiruan', { strokes: arr });
  };

  useEffect(() => {
    if (s.fase !== 'gambar' || s.penonton || s.sayaKirim) return;
    const t = setInterval(() => {
      if (strokesRef.current.length > 0) kirimSync(strokesRef.current);
    }, 900);
    return () => clearInterval(t);
  }, [s.fase, s.penonton, s.sayaKirim, s.sayaKetua]); // eslint-disable-line react-hooks/exhaustive-deps

  const kunciSekarang = () => {
    if (s.sayaKirim || s.penonton) return;
    getar(18, 'impactMedium');
    putarSuara('takeClose', { volume: 0.8 });
    lastJsonRef.current = JSON.stringify(strokesRef.current);
    aksi(s.sayaKetua ? 'kunci' : 'kirim', { strokes: strokesRef.current });
  };

  if (s.fase === 'selesai') {
    const daftar = s.rekapSemua || [];
    return (
      <ArenaLayar tema="studio">
        <ArenaHUD gelap={false} ikon="✏️" judul="Draw It Selesai!" sub="Rekap peniru gambar terbaik tiap giliran" />
        <ArenaKartu className="no-scrollbar flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto !p-4">
          {daftar.length === 0 ? (
            <p className="m-auto text-sm font-bold text-slate-500">Permainan selesai! Menghitung skor akhir…</p>
          ) : (
            daftar.map((r, i) => (
              <div key={i} className="flex items-center justify-between gap-2 rounded-2xl bg-slate-50 px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-slate-900">🏆 {r.pemenangNama}</p>
                  <p className="truncate text-xs font-semibold text-slate-500">Meniru gambar {r.ketuaNama}</p>
                </div>
                <span className="shrink-0 rounded-xl bg-indigo-100 px-3 py-1 text-sm font-extrabold tabular-nums text-indigo-700">
                  {r.mirip}%
                </span>
              </div>
            ))
          )}
        </ArenaKartu>
      </ArenaLayar>
    );
  }

  if (s.fase === 'banding') {
    const hasil = s.hasilRonde || [];
    return (
      <ArenaLayar tema="studio">
        <ArenaHUD
          gelap={false}
          ikon="🔍"
          judul={`Bandingkan Tiruan · Giliran ${s.giliran}/${s.total}`}
          sub={`Asli oleh ${s.ketuaNama}`}
          sisaMs={s.sisaMs}
          totalMs={s.totalMs}
          versi={s._n}
        />

        <div className="no-scrollbar grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto sm:grid-cols-12">
          {/* Karya Master Ketua */}
          <ArenaKartu className="flex flex-col gap-2 !p-3 sm:col-span-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">🎨 Gambar Asli</span>
              <span className="text-xs font-extrabold text-slate-700">{s.ketuaNama}</span>
            </div>
            <KanvasTampil strokes={s.lukisanKetua || []} className="aspect-[16/10] w-full" />
          </ArenaKartu>

          {/* Hasil Tiruan Pemain */}
          <div className="grid grid-cols-1 gap-2.5 sm:col-span-7 sm:grid-cols-2">
            {hasil.map((h, idx) => (
              <ArenaKartu key={h.id} className={`flex flex-col gap-2 !p-2.5 ${idx === 0 ? 'ring-2 ring-amber-400' : ''}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-extrabold text-slate-800">
                    {idx === 0 ? '👑 ' : ''}{h.avatar} {h.nama}
                  </span>
                  <span className={`shrink-0 rounded-lg px-2 py-0.5 text-xs font-extrabold tabular-nums ${
                    h.mirip >= 70 ? 'bg-emerald-100 text-emerald-700' : h.mirip >= 40 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {h.mirip}% (+{h.poin})
                  </span>
                </div>
                <KanvasTampil strokes={h.strokes || []} className="aspect-[16/10] w-full" />
              </ArenaKartu>
            ))}
          </div>
        </div>
      </ArenaLayar>
    );
  }

  return (
    <ArenaLayar tema="studio">
      <ArenaHUD
        gelap={false}
        ikon={s.sayaKetua ? '🖌️' : '🪞'}
        judul={s.sayaKetua ? 'Kamu Menggambar!' : `Tiru Gambar ${s.ketuaNama}`}
        sub={`Giliran ${s.giliran}/${s.total}`}
        kanan={
          !s.penonton && !s.sayaKirim ? (
            <button
              type="button"
              onClick={kunciSekarang}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-500 px-3 text-xs font-extrabold text-white shadow-sm active:scale-95"
            >
              {s.sayaKetua ? <Lock className="h-3.5 w-3.5" /> : <Send className="h-3.5 w-3.5" />}
              <span>{s.sayaKetua ? 'Selesai' : 'Kirim'}</span>
            </button>
          ) : s.sayaKirim ? (
            <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-700">
              <Check className="h-3.5 w-3.5" /> Siap
            </span>
          ) : null
        }
        sisaMs={s.sisaMs}
        totalMs={s.totalMs}
        versi={s._n}
      />

      {s.sayaKetua && s.ideKata && (
        <div className="flex shrink-0 items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-950">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <span>Ide cepat: <strong className="text-sm font-extrabold">{s.ideKata}</strong> (atau bebas gambar apa saja!)</span>
          </span>
          <span className="shrink-0 text-[11px] font-semibold opacity-75">Teman melihat langsung</span>
        </div>
      )}

      {s.penonton ? (
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          <ArenaKartu className="flex min-h-0 flex-1 flex-col gap-2 !p-3">
            <p className="text-xs font-extrabold text-slate-600">👁️ Kanvas Live {s.ketuaNama}</p>
            <KanvasTampil strokes={s.lukisanKetua || []} className="min-h-0 flex-1" />
          </ArenaKartu>
        </div>
      ) : s.sayaKirim ? (
        <ArenaKartu className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="font-display text-2xl font-extrabold text-emerald-600">✅ Tersimpan!</p>
          <p className="text-sm font-semibold text-slate-600">
            Menunggu pemain lain selesai sebelum membandingkan hasil tiruan.
          </p>
          <KanvasTampil strokes={lokalStrokes} className="aspect-[16/10] max-h-[52%] w-auto" />
        </ArenaKartu>
      ) : s.sayaKetua ? (
        <KanvasGambar
          strokes={lokalStrokes}
          onStrokesChange={setLokalStrokes}
          onStrokeEnd={() => kirimSync(strokesRef.current)}
          onUndo={() => {
            const next = strokesRef.current.slice(0, -1);
            setLokalStrokes(next);
            kirimSync(next);
          }}
          onBersih={() => {
            setLokalStrokes([]);
            kirimSync([]);
          }}
          className="min-h-0 flex-1"
        />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-2 lg:flex-row">
          {/* Referensi LIVE gambar penggambar utama */}
          <ArenaKartu className="flex h-[34%] shrink-0 flex-col gap-1.5 !p-2.5 lg:h-auto lg:w-[38%]">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-indigo-700">
              <span>🎨 Gambar {s.ketuaNama} (LIVE)</span>
              <span className="text-slate-400">Ikuti di kanvasmu!</span>
            </div>
            <KanvasTampil strokes={s.lukisanKetua || []} className="min-h-0 flex-1" />
          </ArenaKartu>

          {/* Kanvas Peniru */}
          <KanvasGambar
            strokes={lokalStrokes}
            onStrokesChange={setLokalStrokes}
            onStrokeEnd={() => kirimSync(strokesRef.current)}
            onUndo={() => {
              const next = strokesRef.current.slice(0, -1);
              setLokalStrokes(next);
              kirimSync(next);
            }}
            onBersih={() => {
              setLokalStrokes([]);
              kirimSync([]);
            }}
            className="min-h-0 flex-1"
          />
        </div>
      )}
    </ArenaLayar>
  );
}
