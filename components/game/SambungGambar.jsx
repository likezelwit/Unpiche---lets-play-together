'use client';
// components/game/SambungGambar.jsx — Sambung Gambar (Online, mirip Gartic Phone Relay, minimal 5 pemain):
// Tiap babak menggambar selama durasi waktu lalu dioper ke pemain selanjutnya sampai semua mendapat giliran.
import { useEffect, useRef, useState } from 'react';
import { Clock, Play, Pause, Send, Sparkles } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Detik } from '@/components/ui';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import KanvasGambar, { KanvasTampil, strokesKeDataUrl } from '@/components/gambar/KanvasGambar';
import { getar, putarSuara } from '@/lib/efek';
import { simpanFotoMemory } from '@/lib/memories';

export default function SambungGambar({ s, meta }) {
  const { aksi } = usePermainan();
  const [lokalStrokes, setLokalStrokes] = useState([]);
  const [isPortrait, setIsPortrait] = useState(false);
  const [tahapLihat, setTahapLihat] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  const strokesRef = useRef([]);
  const baseStrokesRef = useRef([]);
  const lastSyncedJsonRef = useRef('[]');
  const sesiIdRef = useRef('');
  const savedPameranRef = useRef(new Set());
  strokesRef.current = lokalStrokes;

  useEffect(() => {
    const cek = () => setIsPortrait(window.innerHeight > window.innerWidth);
    cek();
    window.addEventListener('resize', cek);
    return () => window.removeEventListener('resize', cek);
  }, []);

  // Masuk fullscreen landscape otomatis saat fase menggambar
  useEffect(() => {
    if (s.fase !== 'gambar' || s.penonton) return;
    try {
      document.documentElement.requestFullscreen?.().catch?.(() => {});
      screen.orientation?.lock?.('landscape').catch?.(() => {});
    } catch {}
    return () => {
      try {
        if (document.fullscreenElement) document.exitFullscreen?.().catch?.(() => {});
        screen.orientation?.unlock?.();
      } catch {}
    };
  }, [s.fase, s.penonton]);

  // Reset buffer lokal setiap kali babak berganti
  useEffect(() => {
    if (s.fase === 'gambar') {
      if (!sesiIdRef.current) {
        sesiIdRef.current = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      }
      const awal = Array.isArray(s.strokesAwal) ? s.strokesAwal : [];
      const sekarang = Array.isArray(s.strokesSekarang) && s.strokesSekarang.length >= awal.length ? s.strokesSekarang : awal;
      baseStrokesRef.current = awal;
      setLokalStrokes(sekarang);
      lastSyncedJsonRef.current = JSON.stringify(sekarang);
      putarSuara('startTimer', { volume: 0.7 });
    } else if (s.fase === 'pameran') {
      setTahapLihat(0);
      setAutoPlay(true);
      putarSuara('clockChime', { volume: 0.65 });
    } else if (s.fase === 'selesai') {
      putarSuara('score95', { volume: 0.85 });
    }
  }, [s.fase, s.babakKe, s.pameranKe]); // eslint-disable-line react-hooks/exhaustive-deps

  const kirimSyncJikaBerubah = (targetStrokes) => {
    const json = JSON.stringify(targetStrokes);
    if (json === lastSyncedJsonRef.current) return;
    lastSyncedJsonRef.current = json;
    aksi('sync_gambar', { strokes: targetStrokes });
  };

  useEffect(() => {
    if (s.fase !== 'gambar' || s.penonton || s.sayaKirim) return;
    const iv = setInterval(() => {
      if (strokesRef.current.length > baseStrokesRef.current.length) {
        kirimSyncJikaBerubah(strokesRef.current);
      }
    }, 2200);
    return () => clearInterval(iv);
  }, [s.fase, s.penonton, s.sayaKirim, aksi]); // eslint-disable-line react-hooks/exhaustive-deps

  // Autoplay urutan tahap saat pameran
  useEffect(() => {
    if (s.fase !== 'pameran' || !autoPlay) return;
    const totalJejak = s.rantai?.jejak?.length || 0;
    if (totalJejak <= 1) return;
    const iv = setInterval(() => {
      setTahapLihat((prev) => (prev + 1) % totalJejak);
    }, 2200);
    return () => clearInterval(iv);
  }, [s.fase, autoPlay, s.pameranKe, s.rantai?.jejak?.length]);

  // Simpan hasil akhir setiap rantai gambar ke Card Memories
  useEffect(() => {
    if (s.fase !== 'pameran' || !s.rantai?.id) return;
    if (savedPameranRef.current.has(s.rantai.id)) return;
    const strokesAkhir = Array.isArray(s.rantai.strokesAkhir) ? s.rantai.strokesAkhir : [];
    if (strokesAkhir.length === 0) return;
    const foto = strokesKeDataUrl(strokesAkhir);
    if (!foto) return;
    savedPameranRef.current.add(s.rantai.id);
    const kontributor = (s.rantai.jejak || []).map((j) => j.nama).filter(Boolean);
    simpanFotoMemory({
      id: `sg_${sesiIdRef.current || Date.now().toString(36)}_${s.rantai.id}`,
      gameId: 'sambung_gambar',
      gameNama: meta?.nama || 'Sambung Gambar',
      pemainNama: s.rantai.pemantik?.nama ? `Estafet ${s.rantai.pemantik.nama}` : 'Tim Sambung Gambar',
      avatar: '🔗',
      target: kontributor.length ? `Estafet ${kontributor.length} pemain` : 'Karya Estafet',
      foto,
      mode: 'online',
    });
  }, [s.fase, s.rantai, meta?.nama]);

  const operKanvas = () => {
    if (s.penonton || s.sayaKirim) return;
    getar(20, 'impactMedium');
    putarSuara('takeClose', { volume: 0.75 });
    lastSyncedJsonRef.current = JSON.stringify(strokesRef.current);
    aksi('kirim', { strokes: strokesRef.current });
  };

  if (s.fase === 'selesai') {
    return (
      <ArenaLayar tema="studio">
        <ArenaHUD gelap={false} ikon="🎨" judul="Pameran Estafet Selesai!" sub={`${s.totalPameran || 0} kanvas kolaborasi tercipta`} />
        <ArenaKartu className="no-scrollbar flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto !p-3.5">
          <p className="shrink-0 text-xs font-extrabold uppercase tracking-wider text-slate-400">🏆 Peringkat Imajinasi</p>
          {(s.rekap || []).map((r, i) => (
            <div
              key={r.id}
              className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-extrabold ${
                i === 0 ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200' : 'bg-slate-50 text-slate-900'
              }`}
            >
              <span>{i + 1}. {r.avatar} {r.nama}</span>
              <span className="tabular-nums text-[#2563EB]">{r.skor} pts {r.fav > 0 ? `· ⭐ ${r.fav}` : ''}</span>
            </div>
          ))}
        </ArenaKartu>
      </ArenaLayar>
    );
  }

  if (s.fase === 'pameran') {
    const rantai = s.rantai;
    const jejak = rantai?.jejak || [];
    const aktifJejak = jejak[Math.min(tahapLihat, Math.max(0, jejak.length - 1))] || null;
    const tampilStrokes = aktifJejak ? aktifJejak.strokes : (rantai?.strokesAkhir || []);

    return (
      <ArenaLayar tema="studio">
        <ArenaHUD
          gelap={false}
          ikon="🔗"
          judul={`Karya ${s.pameranKe}/${s.totalPameran}`}
          sub={`Pemantik: ${rantai?.pemantik?.avatar || ''} ${rantai?.pemantik?.nama || ''}`}
          sisaMs={s.sisaMs}
          totalMs={s.totalMs || 12000}
          versi={s._n}
        />

        <ArenaKartu className="flex min-h-0 flex-1 flex-col gap-2 !p-3">
          <div className="flex shrink-0 items-center justify-between gap-2">
            <p className="truncate text-xs font-extrabold text-slate-800 sm:text-sm">
              {aktifJejak ? `Tahap ${aktifJejak.tahap}: ${aktifJejak.avatar} ${aktifJejak.nama}` : 'Hasil Akhir'}
            </p>
            {jejak.length > 1 && (
              <button
                type="button"
                onClick={() => { putarSuara('panelTap1', { volume: 0.6 }); setAutoPlay((v) => !v); }}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-900"
              >
                {autoPlay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                <span>{autoPlay ? 'Jeda' : 'Putar'}</span>
              </button>
            )}
          </div>

          <div className="min-h-0 flex-1">
            <KanvasTampil strokes={tampilStrokes} className="h-full w-full" />
          </div>

          {jejak.length > 0 && (
            <div className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto pt-0.5">
              {jejak.map((j, idx) => (
                <button
                  key={`${j.id}_${idx}`}
                  type="button"
                  onClick={() => { putarSuara('panelTap', { volume: 0.5 }); setAutoPlay(false); setTahapLihat(idx); }}
                  className={`shrink-0 whitespace-nowrap rounded-xl px-2.5 py-1 text-[11px] font-extrabold transition ${
                    tahapLihat === idx ? 'bg-[#2563EB] text-white shadow-sm' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {j.tahap}. {j.avatar} {j.nama}
                </button>
              ))}
            </div>
          )}
        </ArenaKartu>

        {!s.penonton && jejak.length > 0 && (
          <ArenaKartu className="flex max-h-36 shrink-0 flex-col gap-1.5 overflow-y-auto !p-3">
            <p className="inline-flex shrink-0 items-center gap-1 text-xs font-extrabold text-slate-700">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              <span>Pilih kontributor favorit (+3 pts):</span>
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {jejak.map((j) => {
                const dipilih = s.favoritSaya === j.id;
                return (
                  <button
                    key={j.id}
                    type="button"
                    disabled={Boolean(s.favoritSaya)}
                    onClick={() => {
                      getar(15, 'impactLight');
                      putarSuara('selectBlobby', { volume: 0.7 });
                      aksi('pilih_favorit', { id: j.id });
                    }}
                    className={`rounded-xl border px-2.5 py-1.5 text-xs font-extrabold transition active:scale-95 ${
                      dipilih
                        ? 'border-emerald-400 bg-emerald-500 text-white shadow-sm'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 disabled:opacity-60'
                    }`}
                  >
                    {j.avatar} {j.nama} {dipilih ? '⭐' : ''}
                  </button>
                );
              })}
            </div>
          </ArenaKartu>
        )}
      </ArenaLayar>
    );
  }

  // FASE MENGGAMBAR: FULLSCREEN LANDSCAPE
  const rotasi = isPortrait;
  const studio = (
    <div className="flex h-full w-full flex-col gap-2 bg-slate-900 py-2 pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] text-slate-900">
      <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-2xl border border-white/15 bg-white/95 px-3 py-1.5 shadow-md backdrop-blur-md">
        <div className="min-w-0 text-left">
          <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Tahap {s.babakKe}/{s.totalBabak}
          </span>
          <p className="truncate font-display text-xs font-extrabold leading-tight text-[#2563EB] sm:text-sm">
            {s.pengirimNama ? `Dari ${s.pengirimNama}` : 'Mulai gambar bebas!'}
          </p>
        </div>

        <div className="flex justify-center">
          {s.penonton ? (
            <span className="whitespace-nowrap rounded-xl bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900">👁️ Menonton</span>
          ) : s.sayaKirim ? (
            <span className="whitespace-nowrap rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-extrabold tabular-nums text-white">
              ✅ Teroper ({s.sudahKirim?.length ?? 0}/{s.totalBabak})
            </span>
          ) : (
            <button
              type="button"
              onClick={operKanvas}
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-500 px-3.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-400 active:scale-95 sm:text-sm"
            >
              <Send className="h-3.5 w-3.5 shrink-0" />
              <span>{s.penerimaNama ? `Oper → ${s.penerimaNama}` : 'Selesai'}</span>
            </button>
          )}
        </div>

        <div className="flex flex-col items-end text-right">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Waktu</span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold tabular-nums text-amber-900 sm:text-sm">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <Detik sisaMs={s.sisaMs} versi={s._n} />d
          </span>
        </div>
      </div>

      {s.sayaKirim ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl border border-slate-200 bg-white p-4 text-center shadow-lg">
          <p className="font-display text-2xl font-extrabold text-emerald-600">🚀 Kanvas Siap Dioper!</p>
          <p className="text-sm font-semibold text-slate-500">Menunggu pemain lain selesai menggambar di tahap {s.babakKe}.</p>
          <KanvasTampil strokes={lokalStrokes} className="aspect-[16/10] max-h-[60%] w-auto" />
        </div>
      ) : (
        <KanvasGambar
          strokes={lokalStrokes}
          onStrokesChange={setLokalStrokes}
          onStrokeEnd={() => kirimSyncJikaBerubah(strokesRef.current)}
          onUndo={() => {
            const minLen = baseStrokesRef.current.length;
            if (strokesRef.current.length <= minLen) return;
            const next = strokesRef.current.slice(0, -1);
            setLokalStrokes(next);
            kirimSyncJikaBerubah(next);
          }}
          onBersih={() => {
            const dasar = [...baseStrokesRef.current];
            setLokalStrokes(dasar);
            kirimSyncJikaBerubah(dasar);
          }}
          rotasiLandscape={rotasi}
          penuh
        />
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-[105] overflow-hidden bg-slate-950">
      {rotasi ? (
        <div
          style={{
            width: '100dvh',
            height: '100dvw',
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%) rotate(90deg)',
          }}
        >
          {studio}
        </div>
      ) : (
        <div className="h-dvh w-screen">{studio}</div>
      )}
    </div>
  );
}
