'use client';
// components/game/GambarCepat.jsx — Gambar Cepat! (Online):
// Saat mulai menggambar langsung Full Screen & Landscape.
// Bar atas: Kata (KIRI) · Submit/Kirim (TENGAH, terkunci s/d setengah waktu) · Waktu (KANAN).
// Fase nilai: tiap karya dinilai 0–5 bintang selama 10 dtk; gambar sendiri bar bintang otomatis hilang.
import { useEffect, useRef, useState } from 'react';
import { Lock, Send, Clock } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Detik } from '@/components/ui';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import { useSisaMs } from '@/hooks/useSisaMs';
import KanvasGambar, { KanvasTampil, strokesKeDataUrl } from '@/components/gambar/KanvasGambar';
import { putarSuara } from '@/lib/efek';
import { perbaruiNilaiMemory, simpanFotoMemory } from '@/lib/memories';

export default function GambarCepat({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const [lokalStrokes, setLokalStrokes] = useState([]);
  const [isPortrait, setIsPortrait] = useState(false);
  const strokesRef = useRef([]);
  const lastSyncedJsonRef = useRef('[]');
  const sesiIdRef = useRef('');
  strokesRef.current = lokalStrokes;

  const kunciSisaMs = useSisaMs(s.kunciMs ?? 0, s._n);
  const terkunci = kunciSisaMs > 0;

  useEffect(() => {
    const cek = () => setIsPortrait(window.innerHeight > window.innerWidth);
    cek();
    window.addEventListener('resize', cek);
    return () => window.removeEventListener('resize', cek);
  }, []);

  // Masuk layar penuh & kunci landscape otomatis saat fase menggambar dimulai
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

  const kirimSyncJikaBerubah = (targetStrokes) => {
    const json = JSON.stringify(targetStrokes);
    if (json === lastSyncedJsonRef.current) return;
    lastSyncedJsonRef.current = json;
    aksi('sync_gambar', { strokes: targetStrokes });
  };

  // Sinkronkan kanvas secara berkala (hanya bila ada perubahan) agar hemat kuota & tetap cepat di sinyal lambat
  useEffect(() => {
    if (s.fase !== 'gambar' || s.penonton || s.sayaKirim) return;
    const t = setInterval(() => {
      if (strokesRef.current.length > 0) {
        kirimSyncJikaBerubah(strokesRef.current);
      }
    }, 2500);
    return () => clearInterval(t);
  }, [s.fase, s.penonton, s.sayaKirim, aksi]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (s.fase === 'gambar') {
      sesiIdRef.current = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      lastSyncedJsonRef.current = '[]';
      putarSuara('startTimer', { volume: 0.75 });
    } else if (s.fase === 'nilai') {
      if (!sesiIdRef.current) {
        sesiIdRef.current = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      }
      putarSuara('clockChime', { volume: 0.65 });
    } else if (s.fase === 'selesai') {
      const top = (s.rekap || []).reduce((m, r) => Math.max(m, Number(r?.rata) || 0), 0);
      if (top >= 4.8) putarSuara('score100', { volume: 0.9 });
      else if (top >= 4.2) putarSuara('score95', { volume: 0.85 });
      else putarSuara('ding', { volume: 0.8 });
    }
  }, [s.fase, s.urutanKe]); // eslint-disable-line react-hooks/exhaustive-deps

  // Simpan gambar tiap pemain ke Card Memories saat fase penilaian & perbarui rating bintangnya saat selesai
  useEffect(() => {
    if (s.fase === 'nilai' && s.targetId && Array.isArray(s.targetStrokes) && s.targetStrokes.length > 0) {
      if (!sesiIdRef.current) {
        sesiIdRef.current = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      }
      const foto = strokesKeDataUrl(s.targetStrokes);
      if (foto) {
        simpanFotoMemory({
          id: `gc_${sesiIdRef.current}_${s.targetId}`,
          gameId: 'gambar_cepat',
          gameNama: meta?.nama || 'Gambar Cepat!',
          pemainNama: s.targetNama || 'Pemain',
          avatar: '🎨',
          target: s.kata ? `Kata: ${s.kata}` : '',
          foto,
          mode: 'online',
        });
      }
    }
  }, [s.fase, s.urutanKe, s.targetId, s.targetNama, s.targetStrokes, s.kata, meta?.nama]);

  useEffect(() => {
    if (s.fase !== 'selesai' || !sesiIdRef.current) return;
    if (idPemain && strokesRef.current.length > 0) {
      const fotoSendiri = strokesKeDataUrl(strokesRef.current);
      if (fotoSendiri) {
        const rekapSendiri = (s.rekap || []).find((r) => r.id === idPemain);
        simpanFotoMemory({
          id: `gc_${sesiIdRef.current}_${idPemain}`,
          gameId: 'gambar_cepat',
          gameNama: meta?.nama || 'Gambar Cepat!',
          pemainNama: rekapSendiri?.nama || 'Kamu',
          avatar: '🎨',
          target: s.kata ? `Kata: ${s.kata}` : '',
          foto: fotoSendiri,
          nilai: rekapSendiri ? `⭐ ${rekapSendiri.rata}/5` : null,
          mode: 'online',
        });
      }
    }
    if (Array.isArray(s.rekap)) {
      s.rekap.forEach((r) => {
        perbaruiNilaiMemory(`gc_${sesiIdRef.current}_${r.id}`, `⭐ ${r.rata}/5`);
      });
    }
  }, [s.fase, s.rekap, s.kata, idPemain, meta?.nama]);

  const kirimGambar = () => {
    if (terkunci || s.sayaKirim || s.penonton) return;
    putarSuara('takeClose', { volume: 0.8 });
    lastSyncedJsonRef.current = JSON.stringify(strokesRef.current);
    aksi('kirim', { strokes: strokesRef.current });
  };

  if (s.fase === 'selesai') {
    const daftar = s.rekap || [];
    return (
      <ArenaLayar tema="studio">
        <ArenaHUD gelap={false} ikon="⚡" judul="Penilaian Selesai!" sub={`Kata: "${s.kata}"`} />
        <ArenaKartu className="no-scrollbar flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto !p-3.5">
          <p className="shrink-0 text-xs font-extrabold uppercase tracking-wider text-slate-400">⭐ Peringkat Karya Terbaik</p>
          {daftar
            .slice()
            .sort((a, b) => b.rata - a.rata)
            .map((r, i) => (
              <div
                key={r.id}
                className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-extrabold ${
                  i === 0 ? 'bg-amber-50 text-amber-900 ring-1 ring-amber-200' : 'bg-slate-50 text-slate-900'
                }`}
              >
                <span>{i + 1}. {r.nama}</span>
                <span className="tabular-nums text-amber-600">⭐ {r.rata}/5</span>
              </div>
            ))}
        </ArenaKartu>
      </ArenaLayar>
    );
  }

  // ───────────── FASE NILAI (10 detik per gambar, 0–5 bintang, karya sendiri bar bintang hilang) ─────────────
  if (s.fase === 'nilai') {
    return (
      <ArenaLayar tema="studio">
        <ArenaHUD
          gelap={false}
          ikon="🎨"
          judul={`Karya ${s.targetNama}`}
          sub={`Karya ${s.urutanKe}/${s.totalGambar} · Kata: ${s.kata}`}
          kanan={
            <span className="rounded-xl bg-slate-100 px-2.5 py-1 text-[11px] font-extrabold tabular-nums text-slate-600">
              {s.sudahNilai}/{s.totalPenilai} nilai
            </span>
          }
          sisaMs={s.sisaMs}
          totalMs={10000}
          versi={s._n}
        />

        <div className="min-h-0 flex-1">
          <KanvasTampil strokes={s.targetStrokes} className="h-full w-full" />
        </div>

        {/* Gambar sendiri tidak bisa dinilai sendiri → bar bintang otomatis hilang! */}
        {s.targetPemilik ? (
          <div className="shrink-0 rounded-3xl border border-amber-200 bg-amber-50 p-3.5 text-center text-amber-950 shadow-sm">
            <p className="text-sm font-extrabold sm:text-base">🖌️ Ini gambar buatanmu sendiri!</p>
            <p className="text-xs font-semibold opacity-75">Teman-teman sedang memberi bintang untuk karyamu.</p>
          </div>
        ) : s.penonton ? (
          <div className="shrink-0 rounded-2xl bg-white p-3 text-center text-sm font-extrabold text-slate-700 shadow-sm">
            👁️ Mode menonton
          </div>
        ) : (
          <ArenaKartu className="flex shrink-0 flex-col gap-2 !p-3 text-center">
            <p className="text-xs font-extrabold text-slate-700 sm:text-sm">
              Beri bintang untuk karya {s.targetNama} (0–5 ⭐)
            </p>
            <div className="grid grid-cols-6 gap-1.5">
              {[0, 1, 2, 3, 4, 5].map((b) => {
                const aktif = s.suaraSaya === b;
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => {
                      putarSuara('selectBlobby', { volume: 0.7, rate: 0.9 + b * 0.05 });
                      aksi('nilai', { bintang: b });
                    }}
                    className={`flex min-h-[48px] flex-col items-center justify-center rounded-2xl border text-xs font-extrabold transition active:scale-90 sm:min-h-[52px] sm:text-sm ${
                      aktif
                        ? 'border-amber-400 bg-amber-300 text-slate-950 shadow-md'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <span className="text-sm sm:text-base">{b === 0 ? '🚫' : '⭐'}</span>
                    <span>{b}</span>
                  </button>
                );
              })}
            </div>
            {s.suaraSaya !== null && (
              <p className="text-xs font-extrabold text-emerald-600">✅ Kamu memberi {s.suaraSaya} bintang!</p>
            )}
          </ArenaKartu>
        )}
      </ArenaLayar>
    );
  }

  // ───────────── FASE MENGGAMBAR: LANGSUNG FULLSCREEN & LANDSCAPE ─────────────
  const rotasi = isPortrait;
  const studio = (
    <div className="flex h-full w-full flex-col gap-2 bg-slate-900 py-2 pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] text-slate-900">
      {/* Bar Atas: KATA (kiri) · SUBMIT/KIRIM (tengah) · WAKTU (kanan) */}
      <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-2xl border border-white/15 bg-white/95 px-3 py-1.5 shadow-md backdrop-blur-md">
        <div className="min-w-0 text-left">
          <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Kata</span>
          <p className="truncate font-display text-sm font-extrabold leading-tight text-[#2563EB] sm:text-base">{s.kata}</p>
        </div>

        <div className="flex justify-center">
          {s.penonton ? (
            <span className="whitespace-nowrap rounded-xl bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900">👁️ Menonton</span>
          ) : s.sayaKirim ? (
            <span className="whitespace-nowrap rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-extrabold tabular-nums text-white">
              ✅ Terkirim ({s.sudahKirim?.length ?? 0})
            </span>
          ) : (
            <button
              type="button"
              disabled={terkunci}
              onClick={kirimGambar}
              className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 text-xs font-extrabold shadow-sm transition active:scale-95 sm:text-sm ${
                terkunci
                  ? 'cursor-not-allowed bg-slate-200 text-slate-500 shadow-none'
                  : 'bg-emerald-500 text-white hover:bg-emerald-400'
              }`}
            >
              {terkunci ? <Lock className="h-3.5 w-3.5 shrink-0" /> : <Send className="h-3.5 w-3.5 shrink-0" />}
              <span className="tabular-nums">{terkunci ? `Kirim (${Math.ceil(kunciSisaMs / 1000)}d)` : 'Kirim Karya'}</span>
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

      {/* Kanvas + Alat di SISI KIRI */}
      {s.sayaKirim ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl border border-slate-200 bg-white p-4 text-center shadow-lg">
          <p className="font-display text-2xl font-extrabold text-emerald-600">🎉 Gambarmu Terkirim!</p>
          <p className="text-sm font-semibold text-slate-500">Menunggu teman lain selesai sebelum sesi penilaian bintang.</p>
          <KanvasTampil strokes={lokalStrokes} className="aspect-[16/10] max-h-[60%] w-auto" />
        </div>
      ) : (
        <KanvasGambar
          strokes={lokalStrokes}
          onStrokesChange={setLokalStrokes}
          onStrokeEnd={() => kirimSyncJikaBerubah(strokesRef.current)}
          onUndo={() => {
            const next = strokesRef.current.slice(0, -1);
            setLokalStrokes(next);
            kirimSyncJikaBerubah(next);
          }}
          onBersih={() => {
            setLokalStrokes([]);
            kirimSyncJikaBerubah([]);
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
