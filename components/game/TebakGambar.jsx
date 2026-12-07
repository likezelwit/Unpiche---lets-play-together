'use client';
// components/game/TebakGambar.jsx — Tebak Gambar (Online):
// POV Penggambar: alat gambar di KIRI, kanvas 2-jari pan & zoom, tombol Full Screen landscape (alat tetap di kiri).
// POV Penebak: kanvas putih di tengah, card chat di bawah (scroll ke atas untuk riwayat, otomatis di bawah untuk pesan baru),
// input chat maks 15 kata, penebak benar muncul warna hijau tanpa bocorkan kata. Tanpa scroll halaman utama.
import { useEffect, useRef, useState } from 'react';
import { Clock, Maximize2, Minimize2, Send } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Pesan, Detik } from '@/components/ui';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import KanvasGambar, { KanvasTampil } from '@/components/gambar/KanvasGambar';
import { putarSuara } from '@/lib/efek';

const hitungKata = (t) => String(t || '').trim().split(/\s+/).filter(Boolean).length;

export default function TebakGambar({ s, meta }) {
  const { aksi } = usePermainan();
  const [fullScreen, setFullScreen] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const [lokalStrokes, setLokalStrokes] = useState([]);
  const [tebak, setTebak] = useState('');
  const chatRef = useRef(null);

  // Deteksi orientasi layar untuk rotasi landscape otomatis saat Full Screen di HP portrait
  useEffect(() => {
    const cek = () => setIsPortrait(window.innerHeight > window.innerWidth);
    cek();
    window.addEventListener('resize', cek);
    return () => window.removeEventListener('resize', cek);
  }, []);

  // Sinkronkan stroke dari state server saat bukan sedang menggambar atau saat giliran baru
  useEffect(() => {
    if (!s.sayaPenggambar || s.fase !== 'gambar') {
      setLokalStrokes(s.strokes || []);
    } else if ((s.strokes || []).length === 0 && lokalStrokes.length > 0 && s.giliran) {
      // Reset saat bersih atau ganti giliran
    }
  }, [s.strokes, s.sayaPenggambar, s.fase, s.giliran]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reset stroke lokal ketika ganti penggambar/giliran
  useEffect(() => {
    setLokalStrokes(s.strokes || []);
    setTebak('');
    if (!s.sayaPenggambar && fullScreen) keluarFullScreen();
  }, [s.giliran, s.sayaPenggambar]); // eslint-disable-line react-hooks/exhaustive-deps

  const prevBenarRef = useRef(0);
  const jmlBenar = (s.chatTebak || []).filter((c) => c.benar).length;

  useEffect(() => {
    if (s.fase === 'gambar') putarSuara('startTimer', { volume: 0.7 });
    else if (s.fase === 'hasil') putarSuara('stopTimer', { volume: 0.75 });
  }, [s.fase, s.giliran]);

  useEffect(() => {
    if (jmlBenar > prevBenarRef.current) {
      putarSuara('ding', { volume: 0.85 });
    }
    prevBenarRef.current = jmlBenar;
  }, [jmlBenar]);

  // Auto-scroll chat ke pesan paling bawah agar user tidak perlu scroll ke bawah manual (tetap bisa scroll ke atas)
  useEffect(() => {
    const el = chatRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [s.chatTebak?.length]);

  async function masukFullScreen() {
    setFullScreen(true);
    try {
      await document.documentElement.requestFullscreen?.();
      await screen.orientation?.lock?.('landscape');
    } catch {}
  }

  async function keluarFullScreen() {
    setFullScreen(false);
    try {
      if (document.fullscreenElement) await document.exitFullscreen?.();
      screen.orientation?.unlock?.();
    } catch {}
  }

  useEffect(() => () => {
    try {
      if (document.fullscreenElement) document.exitFullscreen?.();
      screen.orientation?.unlock?.();
    } catch {}
  }, []);

  const kirimTebakan = (e) => {
    e?.preventDefault?.();
    const bersih = tebak.trim();
    if (!bersih || s.sayaSudahTebak || s.penonton) return;
    const kataArr = bersih.split(/\s+/).filter(Boolean).slice(0, 15);
    putarSuara('spitOut2', { volume: 0.65 });
    aksi('tebak', { teks: kataArr.join(' ') });
    setTebak('');
  };

  if (s.fase === 'selesai') {
    return (
      <ArenaLayar tema="studio">
        <Pesan emoji="🎨" judul="Semua giliran selesai!" isi="Menghitung papan skor akhir…" />
      </ArenaLayar>
    );
  }

  if (s.fase === 'hasil') {
    const urutTebak = (s.chatTebak || []).filter((c) => c.benar);
    return (
      <ArenaLayar tema="studio">
        <ArenaHUD
          gelap={false}
          ikon="🎨"
          judul={`Jawabannya: ${s.kata}`}
          sub={`Giliran ${s.giliran}/${s.total} · Karya ${s.penggambarNama}`}
        />
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <KanvasTampil strokes={s.strokes} className="h-full w-full" />
        </div>
        <ArenaKartu className="flex max-h-36 shrink-0 flex-col gap-2 overflow-y-auto !p-3">
          <p className="text-xs font-extrabold text-slate-700 sm:text-sm">🏆 Penebak Tercepat ({urutTebak.length})</p>
          {urutTebak.length === 0 ? (
            <p className="text-xs font-semibold text-slate-500 sm:text-sm">Belum ada yang berhasil menebak.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {urutTebak.map((c, idx) => (
                <span key={c.id} className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
                  #{idx + 1} {c.nama} (+{c.poin})
                </span>
              ))}
            </div>
          )}
        </ArenaKartu>
      </ArenaLayar>
    );
  }

  // ───────────── POV PENGGAMBAR ─────────────
  if (s.sayaPenggambar) {
    const rotasi = fullScreen && isPortrait;
    const studioKonten = (
      <div className={`flex h-full w-full flex-col gap-2 bg-slate-900 py-2 text-slate-900 ${fullScreen ? 'pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))]' : 'px-2.5'}`}>
        {/* Header penggambar */}
        <div className={`flex shrink-0 items-center justify-between gap-2 rounded-2xl border border-white/15 bg-white/95 px-3 py-1.5 shadow-md backdrop-blur-md ${fullScreen ? '' : 'ml-14'}`}>
          <div className="min-w-0">
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Gambar Kata</span>
            <p className="truncate font-display text-base font-extrabold leading-tight text-[#2563EB] sm:text-lg">{s.kata}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="whitespace-nowrap rounded-xl bg-emerald-100 px-2.5 py-1 text-xs font-extrabold tabular-nums text-emerald-800">
              ✅ {s.sudahTebak?.length ?? 0}
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl bg-amber-100 px-2.5 py-1 text-xs font-extrabold tabular-nums text-amber-900 sm:text-sm">
              <Clock className="h-3.5 w-3.5" />
              <Detik sisaMs={s.sisaMs} versi={s._n} />d
            </span>
            <button
              type="button"
              onClick={() => {
                putarSuara('selectBlobby', { volume: 0.65 });
                if (fullScreen) keluarFullScreen();
                else masukFullScreen();
              }}
              className="inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-slate-900 px-2.5 text-xs font-extrabold text-white active:scale-95"
            >
              {fullScreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              <span>{fullScreen ? 'Normal' : 'Full'}</span>
            </button>
          </div>
        </div>

        {/* Kanvas + Alat di SISI KIRI */}
        <KanvasGambar
          strokes={lokalStrokes}
          onStrokesChange={setLokalStrokes}
          onStrokeLive={(stroke) => aksi('coret', { stroke })}
          onStrokeEnd={(stroke) => aksi('coret', { stroke })}
          onUndo={() => {
            setLokalStrokes((prev) => prev.slice(0, -1));
            aksi('undo');
          }}
          onBersih={() => {
            setLokalStrokes([]);
            aksi('bersih');
          }}
          rotasiLandscape={rotasi}
          penuh={fullScreen}
        />
      </div>
    );

    if (fullScreen) {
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
              {studioKonten}
            </div>
          ) : (
            <div className="h-dvh w-screen">{studioKonten}</div>
          )}
        </div>
      );
    }

    return (
      <div className="mx-auto flex h-full w-full max-w-2xl flex-col overflow-hidden">
        {studioKonten}
      </div>
    );
  }

  // ───────────── POV PENEBAK ─────────────
  const jumlahKata = hitungKata(tebak);
  const daftarChat = s.chatTebak || [];

  return (
    <ArenaLayar tema="studio">
      <ArenaHUD
        gelap={false}
        ikon="🎨"
        judul={`${s.penggambarNama} menggambar`}
        sub={`Giliran ${s.giliran} dari ${s.total}`}
        sisaMs={s.sisaMs}
        totalMs={s.totalMs}
        versi={s._n}
      />

      {/* Kanvas putih di tengah */}
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <KanvasTampil strokes={s.strokes} className="h-full w-full" />
      </div>

      {/* Feed tebakan dark translucent modern */}
      <div className="flex h-36 shrink-0 flex-col overflow-hidden rounded-2xl border border-slate-900/15 bg-slate-900/92 text-white shadow-lg backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/70">💬 Tebakan Live</span>
          <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-extrabold text-emerald-300">
            {s.sudahTebak?.length ?? 0} benar
          </span>
        </div>
        <div ref={chatRef} className="no-scrollbar flex flex-1 flex-col gap-1 overflow-y-auto px-2.5 py-1.5">
          {daftarChat.length === 0 ? (
            <p className="my-auto text-center text-xs font-semibold text-white/50">Belum ada tebakan. Tulis jawabanmu di bawah!</p>
          ) : (
            daftarChat.map((c) => (
              <div
                key={c.id}
                className={`rounded-xl px-2.5 py-1 text-xs font-semibold ${
                  c.benar
                    ? 'bg-emerald-500/25 font-extrabold text-emerald-200'
                    : 'bg-white/8 text-white/90'
                }`}
              >
                {c.benar ? (
                  <span>✅ {c.teks}</span>
                ) : (
                  <span><strong className="font-extrabold text-sky-300">{c.nama}:</strong> {c.teks}</span>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Input tebakan bawah */}
      {s.penonton ? (
        <div className="shrink-0 rounded-2xl bg-amber-100 px-3 py-2.5 text-center text-xs font-extrabold text-amber-900">
          👁️ Mode menonton
        </div>
      ) : s.sayaSudahTebak ? (
        <div className="shrink-0 rounded-2xl bg-emerald-500 px-3 py-2.5 text-center text-sm font-extrabold text-white shadow-md">
          ✅ Kamu berhasil menebak! Tunggu pemain lain selesai.
        </div>
      ) : (
        <form onSubmit={kirimTebakan} className="flex shrink-0 items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <input
              value={tebak}
              onChange={(e) => {
                const v = e.target.value;
                const kataList = v.trim().split(/\s+/).filter(Boolean);
                if (kataList.length > 15 && /\s$/.test(v)) return;
                if (kataList.length > 15) {
                  setTebak(kataList.slice(0, 15).join(' '));
                  return;
                }
                setTebak(v);
              }}
              maxLength={140}
              placeholder="Tebak gambar (maks 15 kata)…"
              className="min-h-[48px] w-full rounded-2xl border border-slate-200 bg-white pl-3.5 pr-14 text-sm font-bold text-slate-900 shadow-sm outline-none focus-visible:ring-4 focus-visible:ring-[#2563EB]/30"
            />
            <span className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-extrabold ${jumlahKata >= 15 ? 'text-rose-500' : 'text-slate-400'}`}>
              {jumlahKata}/15
            </span>
          </div>
          <button
            type="submit"
            disabled={!tebak.trim()}
            className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-2xl bg-[#2563EB] px-4 text-sm font-extrabold text-white shadow-md active:scale-95 disabled:opacity-45"
          >
            <Send className="h-4 w-4" />
            <span>Kirim</span>
          </button>
        </form>
      )}
    </ArenaLayar>
  );
}
