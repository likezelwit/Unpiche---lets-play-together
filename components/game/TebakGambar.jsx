'use client';
// components/game/TebakGambar.jsx — Tebak Gambar (Online):
// POV Penggambar: alat gambar di KIRI, kanvas 2-jari pan & zoom, tombol Full Screen landscape (alat tetap di kiri).
// POV Penebak: kanvas putih di tengah, card chat di bawah (scroll ke atas untuk riwayat, otomatis di bawah untuk pesan baru),
// input chat maks 15 kata, penebak benar muncul warna hijau tanpa bocorkan kata. Tanpa scroll halaman utama.
import { useEffect, useRef, useState } from 'react';
import { Clock, Maximize2, Minimize2, Send } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, BarWaktu, Pesan, Kartu, Detik } from '@/components/ui';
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
    return <Layar warna={meta.warna}><Pesan emoji="🎨" judul="Semua giliran selesai!" isi="Menghitung papan skor akhir…" /></Layar>;
  }

  if (s.fase === 'hasil') {
    const urutTebak = (s.chatTebak || []).filter((c) => c.benar);
    return (
      <Layar warna={meta.warna}>
        <div className="text-center">
          <p className="text-sm font-black opacity-75">Giliran {s.giliran} dari {s.total} · Karya {s.penggambarNama}</p>
          <h2 className="text-3xl font-black">Jawabannya: {s.kata}</h2>
        </div>
        <KanvasTampil strokes={s.strokes} className="aspect-[16/10] w-full" />
        <Kartu className="flex flex-col gap-1.5">
          <p className="text-sm font-black">🏆 Penebak Tercepat ({urutTebak.length})</p>
          {urutTebak.length === 0 ? (
            <p className="text-sm font-bold opacity-65">Belum ada yang berhasil menebak.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {urutTebak.map((c, idx) => (
                <span key={c.id} className="rounded-full border-2 border-[#1A1033] bg-[#DDF7EE] px-3 py-1 text-xs font-black text-[#15803D]">
                  #{idx + 1} {c.nama} (+{c.poin})
                </span>
              ))}
            </div>
          )}
        </Kartu>
      </Layar>
    );
  }

  // ───────────── POV PENGGAMBAR ─────────────
  if (s.sayaPenggambar) {
    const rotasi = fullScreen && isPortrait;
    const studioKonten = (
      <div className={`flex h-full w-full flex-col gap-2 bg-[#64B5F6] py-2 text-[#1A1033] ${fullScreen ? 'pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))]' : 'px-2.5'}`}>
        {/* Header penggambar */}
        <div className="flex shrink-0 items-center justify-between gap-2 rounded-2xl border-4 border-[#1A1033] bg-[#FFF8E7] px-3 py-1.5 shadow-[3px_3px_0_#1A1033]">
          <div className="min-w-0">
            <span className="block text-[10px] font-black uppercase leading-none opacity-65">Gambar kata ini</span>
            <p className="mt-0.5 truncate text-base font-black leading-tight text-[#5B2EFF] sm:text-lg">{s.kata}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="whitespace-nowrap rounded-full border-2 border-[#1A1033] bg-[#2EE6A6] px-2.5 py-0.5 text-xs font-black tabular-nums">
              ✅ {s.sudahTebak?.length ?? 0}
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border-2 border-[#1A1033] bg-[#FFE14D] px-2.5 py-1 text-xs font-black tabular-nums sm:text-sm">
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
              className="inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border-2 border-[#1A1033] bg-[#1A1033] px-2.5 text-xs font-black text-white active:translate-y-[1px]"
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
        <div className="fixed inset-0 z-[105] overflow-hidden bg-[#1A1033]">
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
      <div className="mx-auto flex h-[calc(100dvh-var(--bar,3.5rem))] w-full max-w-2xl flex-col overflow-hidden">
        {studioKonten}
      </div>
    );
  }

  // ───────────── POV PENEBAK (Kanvas putih tengah + Chat bawah, tidak perlu scroll layar utama) ─────────────
  const jumlahKata = hitungKata(tebak);
  const daftarChat = s.chatTebak || [];

  return (
    <div className="mx-auto flex h-[calc(100dvh-var(--bar,3.5rem))] w-full max-w-md flex-col gap-2 overflow-hidden px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 text-[#1A1033]">
      {/* Info penggambar & waktu */}
      <div className="flex shrink-0 items-center justify-between gap-2 rounded-2xl border-4 border-[#1A1033] bg-white px-3 py-1.5 shadow-[3px_3px_0_#1A1033]">
        <p className="min-w-0 truncate text-sm font-black">
          🎨 {s.penggambarNama} menggambar <span className="opacity-65">({s.giliran}/{s.total})</span>
        </p>
        <div className="w-28 shrink-0">
          <BarWaktu sisaMs={s.sisaMs} totalMs={s.totalMs} versi={s._n} />
        </div>
      </div>

      {/* Kanvas putih di tengah */}
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <KanvasTampil strokes={s.strokes} className="h-full w-full" />
      </div>

      {/* Card Chat di bagian bawah: otomatis di bawah, bisa di-scroll ke atas */}
      <div className="flex h-36 shrink-0 flex-col rounded-2xl border-4 border-[#1A1033] bg-white shadow-[4px_4px_0_#1A1033]">
        <div className="flex items-center justify-between border-b-2 border-[#1A1033]/15 px-3 py-1">
          <span className="text-[11px] font-black uppercase opacity-70">💬 Tebakan Live</span>
          <span className="text-[11px] font-black text-[#15803D]">
            {s.sudahTebak?.length ?? 0} benar
          </span>
        </div>
        <div ref={chatRef} className="flex flex-1 flex-col gap-1 overflow-y-auto px-2.5 py-1.5">
          {daftarChat.length === 0 ? (
            <p className="my-auto text-center text-xs font-bold opacity-50">Belum ada tebakan. Tulis jawabanmu di bawah!</p>
          ) : (
            daftarChat.map((c) => (
              <div
                key={c.id}
                className={`rounded-xl px-2.5 py-1 text-xs font-bold ${
                  c.benar
                    ? 'border-2 border-[#16A34A] bg-[#DCFCE7] font-black text-[#15803D]'
                    : 'bg-[#F1F5F9] text-[#1A1033]'
                }`}
              >
                {c.benar ? (
                  <span>✅ {c.teks}</span>
                ) : (
                  <span><strong className="font-black">{c.nama}:</strong> {c.teks}</span>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Tombol / Input Chat di bagian paling bawah (di bawah card chat / area navigasi) */}
      {s.penonton ? (
        <div className="shrink-0 rounded-2xl border-4 border-[#1A1033] bg-[#FFE14D] px-3 py-2 text-center text-xs font-black">
          👁️ Mode menonton
        </div>
      ) : s.sayaSudahTebak ? (
        <div className="shrink-0 rounded-2xl border-4 border-[#16A34A] bg-[#DCFCE7] px-3 py-2.5 text-center text-sm font-black text-[#15803D] shadow-[3px_3px_0_#1A1033]">
          ✅ Kamu berhasil menebak gambar! Tunggu pemain lain selesai.
        </div>
      ) : (
        <form onSubmit={kirimTebakan} className="flex shrink-0 items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <input
              value={tebak}
              onChange={(e) => {
                const v = e.target.value;
                // Batasi maksimal 15 kata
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
              className="min-h-[48px] w-full rounded-2xl border-4 border-[#1A1033] bg-white pl-3 pr-14 text-sm font-bold text-[#1A1033] outline-none focus-visible:ring-4 focus-visible:ring-[#5B2EFF]"
            />
            <span className={`pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-black ${jumlahKata >= 15 ? 'text-[#EF4444]' : 'opacity-50'}`}>
              {jumlahKata}/15
            </span>
          </div>
          <button
            type="submit"
            disabled={!tebak.trim()}
            className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-2xl border-4 border-[#1A1033] bg-[#FFE14D] px-4 text-sm font-black text-[#1A1033] shadow-[3px_3px_0_#1A1033] active:translate-y-[2px] disabled:opacity-45"
          >
            <Send className="h-4 w-4" />
            <span>Kirim</span>
          </button>
        </form>
      )}
    </div>
  );
}
