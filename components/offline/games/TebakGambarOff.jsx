'use client';
// components/offline/games/TebakGambarOff.jsx — Tebak Gambar versi 1 HP rame-rame:
// Tiap pemain bergiliran menggambar 1x (acak merata, tak ada yang menggambar 2x).
// Penggambar intip kata rahasia dulu, lalu menggambar dengan KanvasGambar (2 jari zoom/geser, alat di KIRI, mendukung Full Screen landscape).
import { useEffect, useRef, useState } from 'react';
import { Check, Clock, Eye, EyeOff, Maximize2, Minimize2 } from 'lucide-react';
import { Tombol } from '@/components/ui';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import { OperHP, useTimer, acak, tukarGiliranAntrean } from '../kit';
import { ambilKonten } from '@/engine/konten.js';
import KanvasGambar, { KanvasTampil } from '@/components/gambar/KanvasGambar';
import { putarSuara } from '@/lib/efek';

const POIN_PENEBANG = [6, 5, 4, 2, 2, 1];

export default function TebakGambarOff({ pemain, opsi, meta, tambah, selesai }) {
  const [antrean, setAntrean] = useState(() => acak(pemain.map((p) => p.id)));
  const daftarKata = useRef(
    ambilKonten('kata_gambar', 80, opsi.kategori && opsi.kategori !== 'campur' ? { kategori: opsi.kategori } : {})
  );
  const [gi, setGi] = useState(0);
  const [fase, setFase] = useState('oper'); // oper | intip | gambar | nilai
  const [kata, setKata] = useState(() => daftarKata.current.pop() || 'Kucing');
  const [strokes, setStrokes] = useState([]);
  const [intipDiKanvas, setIntipDiKanvas] = useState(false);
  const [fullScreen, setFullScreen] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const [penebakUrut, setPenebakUrut] = useState([]); // ID pemain yang berhasil menebak secara berurutan

  const t = useTimer();
  const durasiMs = (opsi.durasi || 60) * 1000;
  const penggambar = pemain.find((p) => p.id === antrean[gi]);

  useEffect(() => {
    const cek = () => setIsPortrait(window.innerHeight > window.innerWidth);
    cek();
    window.addEventListener('resize', cek);
    return () => window.removeEventListener('resize', cek);
  }, []);

  useEffect(() => () => t.henti(), []); // eslint-disable-line react-hooks/exhaustive-deps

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

  function mulaiMenggambar() {
    setStrokes([]);
    setPenebakUrut([]);
    setIntipDiKanvas(false);
    setFase('gambar');
    putarSuara('startTimer', { volume: 0.75 });
    t.mulai(durasiMs, () => {
      putarSuara('stopTimer', { volume: 0.75 });
      keluarFullScreen();
      setFase('nilai');
    });
  }

  function selesaiMenggambar() {
    t.henti();
    putarSuara('stopTimer', { volume: 0.75 });
    keluarFullScreen();
    setFase('nilai');
  }

  function togglePenebak(id) {
    setPenebakUrut((prev) => {
      const ada = prev.includes(id);
      putarSuara(ada ? 'panelTap2' : 'ding', { volume: ada ? 0.55 : 0.75 });
      return ada ? prev.filter((x) => x !== id) : [...prev, id];
    });
  }

  function simpanDanLanjut() {
    penebakUrut.forEach((pid, idx) => {
      const poin = POIN_PENEBANG[Math.min(idx, POIN_PENEBANG.length - 1)] ?? 1;
      tambah(pid, poin);
      tambah(penggambar.id, idx === 0 ? 2 : 1);
    });

    if (gi + 1 >= antrean.length) {
      return selesai();
    }
    setGi(gi + 1);
    setKata(daftarKata.current.pop() || 'Rumah');
    setStrokes([]);
    setPenebakUrut([]);
    setFase('oper');
  }

  if (fase === 'oper') {
    return (
      <OperHP
        pemain={penggambar}
        warna={meta.warna}
        kecilNomor={`Giliran ${gi + 1} dari ${antrean.length}`}
        judul="Penggambar:"
        isi="Jangan tunjukkan kata rahasia ke pemain lain. Lihat katamu lalu gambar secepat mungkin!"
        tombol="👁️ Lihat Kata Rahasia"
        onGantiPemain={(arah) => setAntrean((a) => tukarGiliranAntrean(a, gi, pemain, arah))}
        onSiap={() => setFase('intip')}
      />
    );
  }

  if (fase === 'intip') {
    return (
      <ArenaLayar tema="studio">
        <ArenaHUD gelap={false} ikon="🎨" judul={`Giliran ${gi + 1}/${antrean.length}`} sub={`Kata rahasia ${penggambar.nama}`} />
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
          <ArenaKartu className="w-full text-center">
            <span className="inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#2563EB]">
              Kata untuk {penggambar.nama}
            </span>
            <p className="mt-4 break-words font-display text-4xl font-extrabold text-slate-900 sm:text-5xl">{kata}</p>
            <p className="mt-3 text-sm font-semibold text-slate-500">
              Hafalkan baik-baik! Kata akan disembunyikan saat kanvas terbuka.
            </p>
          </ArenaKartu>
        </div>
        <Tombol warna="#2563EB" className="shrink-0" onClick={mulaiMenggambar}>🎨 Mulai Menggambar!</Tombol>
      </ArenaLayar>
    );
  }

  if (fase === 'nilai') {
    const lain = pemain.filter((p) => p.id !== penggambar.id);
    return (
      <ArenaLayar tema="studio">
        <ArenaHUD gelap={false} ikon="🎨" judul={`Jawabannya: ${kata}`} sub={`Karya ${penggambar.nama}`} />

        <div className="flex min-h-0 flex-1 items-center justify-center">
          <KanvasTampil strokes={strokes} className="h-full max-h-full w-full" />
        </div>

        <ArenaKartu className="flex max-h-[34dvh] shrink-0 flex-col gap-2 !p-3">
          <p className="shrink-0 text-xs font-extrabold text-slate-700 sm:text-sm">
            👆 Ketuk pemain yang berhasil menebak (urut tercepat):
          </p>
          <div className="no-scrollbar grid min-h-0 flex-1 grid-cols-2 gap-2 overflow-y-auto pr-0.5">
            {lain.map((p) => {
              const urut = penebakUrut.indexOf(p.id);
              const terpilih = urut >= 0;
              const poin = terpilih ? (POIN_PENEBANG[Math.min(urut, POIN_PENEBANG.length - 1)] ?? 1) : 0;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => togglePenebak(p.id)}
                  className={`flex min-h-[44px] items-center justify-between gap-2 rounded-2xl border px-3 py-1.5 text-left text-xs font-extrabold transition active:scale-[0.97] sm:text-sm ${
                    terpilih
                      ? 'border-emerald-400 bg-emerald-50 text-emerald-800 shadow-sm'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <span className="truncate">{p.avatar} {p.nama}</span>
                  {terpilih && (
                    <span className="shrink-0 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] text-white">
                      #{urut + 1} (+{poin})
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </ArenaKartu>

        <Tombol warna="#2563EB" className="shrink-0" onClick={simpanDanLanjut}>
          {gi + 1 >= antrean.length ? '🏆 Lihat Hasil Akhir' : 'Giliran Berikutnya ➜'}
        </Tombol>
      </ArenaLayar>
    );
  }

  // FASE MENGGAMBAR
  const rotasi = fullScreen && isPortrait;
  const studio = (
    <div className={`flex h-full w-full flex-col gap-2 bg-slate-900 py-2 text-slate-900 ${fullScreen ? 'pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))]' : 'px-2.5'}`}>
      <div className={`flex shrink-0 items-center justify-between gap-2 rounded-2xl border border-white/15 bg-white/95 px-3 py-1.5 shadow-md backdrop-blur-md ${fullScreen ? '' : 'ml-14'}`}>
        <button
          type="button"
          onClick={() => { putarSuara('panelTap2', { volume: 0.55 }); setIntipDiKanvas((v) => !v); }}
          className="flex min-w-0 items-center gap-2 rounded-xl bg-slate-100 px-2.5 py-1 text-left transition hover:bg-slate-200 active:scale-95"
        >
          {intipDiKanvas ? <EyeOff className="h-4 w-4 shrink-0 text-slate-500" /> : <Eye className="h-4 w-4 shrink-0 text-[#2563EB]" />}
          <div className="min-w-0">
            <span className="block text-[10px] font-bold leading-none text-slate-400">
              {intipDiKanvas ? 'Sembunyikan' : 'Intip Kata'}
            </span>
            <span className="mt-0.5 block truncate text-sm font-extrabold text-[#2563EB]">
              {intipDiKanvas ? kata : '••••••'}
            </span>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl bg-amber-100 px-2.5 py-1 text-xs font-extrabold tabular-nums text-amber-900 sm:text-sm">
            <Clock className="h-3.5 w-3.5" />
            {Math.ceil(t.sisa / 1000)}d
          </span>
          <button
            type="button"
            onClick={selesaiMenggambar}
            className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-xl bg-emerald-500 px-3 text-xs font-extrabold text-white shadow-sm active:scale-95"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Selesai</span>
          </button>
          <button
            type="button"
            onClick={() => {
              putarSuara('selectBlobby', { volume: 0.65 });
              if (fullScreen) keluarFullScreen();
              else masukFullScreen();
            }}
            className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-xl bg-slate-900 px-2.5 text-xs font-extrabold text-white active:scale-95"
          >
            {fullScreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span>{fullScreen ? 'Normal' : 'Full'}</span>
          </button>
        </div>
      </div>

      <KanvasGambar
        strokes={strokes}
        onStrokesChange={setStrokes}
        onUndo={() => setStrokes((prev) => prev.slice(0, -1))}
        onBersih={() => setStrokes([])}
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
            {studio}
          </div>
        ) : (
          <div className="h-dvh w-screen">{studio}</div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-full w-full max-w-2xl flex-col overflow-hidden">
      {studio}
    </div>
  );
}
