'use client';
// components/offline/games/GambarCepatOff.jsx — Gambar Cepat! versi 1 HP rame-rame:
// Semua pemain mendapat 1 kata target yang sama, menggambar bergiliran rahasia, lalu seluruh karya dinilai 0–5 bintang bersama!
import { useEffect, useRef, useState } from 'react';
import { Check, Clock, Maximize2, Minimize2, Star } from 'lucide-react';
import { Tombol } from '@/components/ui';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import { OperHP, useTimer, acak, tukarGiliranAntrean } from '../kit';
import { ambilKonten } from '@/engine/konten.js';
import KanvasGambar, { KanvasTampil, strokesKeDataUrl } from '@/components/gambar/KanvasGambar';
import { simpanFotoMemory } from '@/lib/memories';
import { getar, putarSuara } from '@/lib/efek';

export default function GambarCepatOff({ pemain, opsi, meta, tambah, selesai }) {
  const [antrean, setAntrean] = useState(() => acak(pemain.map((p) => p.id)));
  const [kata] = useState(() => {
    const k = ambilKonten('kata_gambar', 30, opsi.kategori && opsi.kategori !== 'campur' ? { kategori: opsi.kategori } : {});
    return k[0] || 'Kucing';
  });
  const [gi, setGi] = useState(0);
  const [fase, setFase] = useState('oper'); // oper | gambar | nilai
  const [strokes, setStrokes] = useState([]);
  const [karya, setKarya] = useState({}); // idPemain -> strokes[]
  const [bintang, setBintang] = useState({}); // idPemain -> 0..5
  const [nilaiIdx, setNilaiIdx] = useState(0);
  const [fullScreen, setFullScreen] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);

  const strokesRef = useRef([]);
  const sesiRef = useRef(`gco_${Date.now().toString(36)}`);
  strokesRef.current = strokes;

  const t = useTimer();
  const durasiMs = Math.max(15, Number(opsi.durasi) || 45) * 1000;
  const penggambar = pemain.find((p) => p.id === antrean[gi]) || pemain[0];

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

  function simpanLukisanDanLanjut(hasilStrokes) {
    t.henti();
    keluarFullScreen();
    putarSuara('stopTimer', { volume: 0.7 });
    const salin = Array.isArray(hasilStrokes) ? hasilStrokes : [];
    const karyaBaru = { ...karya, [penggambar.id]: salin };
    setKarya(karyaBaru);

    const foto = salin.length ? strokesKeDataUrl(salin) : null;
    if (foto) {
      simpanFotoMemory({
        id: `${sesiRef.current}_${penggambar.id}`,
        gameId: 'gambar_cepat',
        gameNama: meta?.nama || 'Gambar Cepat!',
        pemainNama: penggambar.nama || 'Pemain',
        avatar: penggambar.avatar || '🎨',
        target: `Kata: ${kata}`,
        foto,
        mode: 'offline',
      });
    }

    if (gi + 1 >= antrean.length) {
      setBintang(Object.fromEntries(antrean.map((id) => [id, 3])));
      setNilaiIdx(0);
      setFase('nilai');
    } else {
      setGi((x) => x + 1);
      setStrokes([]);
      setFase('oper');
    }
  }

  function mulaiGambar() {
    setStrokes([]);
    setFase('gambar');
    putarSuara('startTimer', { volume: 0.75 });
    t.mulai(durasiMs, () => {
      simpanLukisanDanLanjut(strokesRef.current);
    });
  }

  function selesaiNilaiSemua() {
    antrean.forEach((id) => {
      const nilai = Number(bintang[id] ?? 0);
      if (nilai > 0) tambah(id, nilai);
    });
    putarSuara('ding', { volume: 0.8 });
    selesai(`Tema: ${kata}`);
  }

  if (fase === 'oper') {
    return (
      <OperHP
        pemain={penggambar}
        warna={meta.warna}
        kecilNomor={`Giliran ${gi + 1} dari ${antrean.length}`}
        judul="Tantangan Menggambar:"
        isi={`Gambar kata “${kata}” sekeren atau selucu mungkin dalam ${Math.round(durasiMs / 1000)} detik!`}
        tombol="🎨 Mulai Menggambar"
        onGantiPemain={(arah) => setAntrean((a) => tukarGiliranAntrean(a, gi, pemain, arah))}
        onSiap={mulaiGambar}
      />
    );
  }

  if (fase === 'nilai') {
    const idTarget = antrean[nilaiIdx];
    const targetPemain = pemain.find((p) => p.id === idTarget) || pemain[0];
    const nilaiSaatIni = bintang[idTarget] ?? 3;
    const terakhir = nilaiIdx + 1 >= antrean.length;

    return (
      <ArenaLayar tema="studio">
        <ArenaHUD
          gelap={false}
          ikon={targetPemain.avatar}
          judul={targetPemain.nama || 'Pemain'}
          sub={`Karya ${nilaiIdx + 1}/${antrean.length} · Kata: ${kata}`}
        />

        <div className="flex min-h-0 flex-1 items-center justify-center">
          <KanvasTampil strokes={karya[idTarget] || []} className="h-full max-h-full w-full" />
        </div>

        <ArenaKartu className="flex shrink-0 flex-col items-center gap-2 text-center !p-3">
          <p className="text-xs font-extrabold text-slate-700 sm:text-sm">Beri nilai karya ini (1–5 bintang):</p>
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3, 4, 5].map((n) => {
              const aktif = n <= nilaiSaatIni;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    getar(12, 'impactLight');
                    putarSuara('panelTap1', { volume: 0.65 });
                    setBintang((b) => ({ ...b, [idTarget]: n }));
                  }}
                  aria-label={`${n} bintang`}
                  className={`grid h-11 w-11 place-items-center rounded-2xl border transition active:scale-90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#2563EB]/35 ${
                    aktif ? 'border-amber-300 bg-amber-100 text-amber-500 shadow-sm' : 'border-slate-200 bg-slate-50 text-slate-300'
                  }`}
                >
                  <Star className={`h-5 w-5 ${aktif ? 'fill-current' : ''}`} />
                </button>
              );
            })}
          </div>
          <p className="text-xs font-bold text-[#2563EB] tabular-nums">Nilai dipilih: +{nilaiSaatIni} poin</p>
        </ArenaKartu>

        <Tombol
          warna="#2563EB"
          className="shrink-0"
          onClick={() => {
            if (!terakhir) {
              putarSuara('panelTap', { volume: 0.6 });
              setNilaiIdx((i) => i + 1);
            } else {
              selesaiNilaiSemua();
            }
          }}
        >
          {terakhir ? '🏆 Selesai & Lihat Skor' : 'Karya Berikutnya ➜'}
        </Tombol>
      </ArenaLayar>
    );
  }

  const rotasi = fullScreen && isPortrait;
  const studio = (
    <div className={`flex h-full w-full flex-col gap-2 bg-slate-900 py-2 text-slate-900 ${fullScreen ? 'pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))]' : 'px-2.5'}`}>
      <div className={`flex shrink-0 items-center justify-between gap-2 rounded-2xl border border-white/15 bg-white/95 px-3 py-1.5 shadow-md backdrop-blur-md ${fullScreen ? '' : 'ml-14'}`}>
        <div className="min-w-0">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Gambar Kata</span>
          <span className="block truncate text-sm font-extrabold text-[#2563EB]">{kata}</span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl bg-amber-100 px-2.5 py-1 text-xs font-extrabold tabular-nums text-amber-900 sm:text-sm">
            <Clock className="h-3.5 w-3.5" />
            {Math.ceil(t.sisa / 1000)}d
          </span>
          <button
            type="button"
            onClick={() => simpanLukisanDanLanjut(strokesRef.current)}
            className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-xl bg-emerald-500 px-3 text-xs font-extrabold text-white active:scale-95"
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
