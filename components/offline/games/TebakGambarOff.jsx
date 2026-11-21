'use client';
// components/offline/games/TebakGambarOff.jsx — Tebak Gambar versi 1 HP rame-rame:
// Tiap pemain bergiliran menggambar 1x (acak merata, tak ada yang menggambar 2x).
// Penggambar intip kata rahasia dulu, lalu menggambar dengan KanvasGambar (2 jari zoom/geser, alat di KIRI, mendukung Full Screen landscape).
import { useEffect, useRef, useState } from 'react';
import { Layar, Tombol, Kartu } from '@/components/ui';
import { OperHP, useTimer, acak, tukarGiliranAntrean } from '../kit';
import { ambilKonten } from '@/engine/konten.js';
import KanvasGambar, { KanvasTampil } from '@/components/gambar/KanvasGambar';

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
    t.mulai(durasiMs, () => {
      keluarFullScreen();
      setFase('nilai');
    });
  }

  function selesaiMenggambar() {
    t.henti();
    keluarFullScreen();
    setFase('nilai');
  }

  function togglePenebak(id) {
    setPenebakUrut((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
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
      <Layar warna={meta.warna} className="justify-center">
        <Kartu className="flex flex-col items-center gap-3 text-center">
          <p className="text-sm font-black uppercase opacity-70">Kata untuk {penggambar.nama}</p>
          <p className="break-words text-5xl font-black text-[#5B2EFF]">{kata}</p>
          <p className="text-sm font-bold opacity-80">Hafalkan baik-baik, lalu mulai menggambar. Kata akan disembunyikan di kanvas!</p>
        </Kartu>
        <Tombol warna="#1A1033" onClick={mulaiMenggambar}>🎨 Mulai Menggambar!</Tombol>
      </Layar>
    );
  }

  if (fase === 'nilai') {
    const lain = pemain.filter((p) => p.id !== penggambar.id);
    return (
      <Layar warna={meta.warna}>
        <div className="text-center">
          <p className="text-sm font-black opacity-75">Karya {penggambar.nama}</p>
          <h2 className="text-3xl font-black">Jawabannya: {kata}</h2>
        </div>

        <KanvasTampil strokes={strokes} className="aspect-[16/10] w-full" />

        <Kartu className="flex flex-col gap-2">
          <p className="text-sm font-black">👆 Ketuk pemain yang berhasil menebak (urut paling cepat):</p>
          <div className="grid grid-cols-2 gap-2">
            {lain.map((p) => {
              const urut = penebakUrut.indexOf(p.id);
              const terpilih = urut >= 0;
              const poin = terpilih ? (POIN_PENEBANG[Math.min(urut, POIN_PENEBANG.length - 1)] ?? 1) : 0;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => togglePenebak(p.id)}
                  className={`flex min-h-[48px] items-center justify-between gap-2 rounded-xl border-4 border-[#1A1033] px-3 py-2 text-left text-sm font-black transition active:translate-y-[1px] ${
                    terpilih ? 'bg-[#DCFCE7] text-[#15803D] shadow-[3px_3px_0_#1A1033]' : 'bg-white text-[#1A1033]'
                  }`}
                >
                  <span className="truncate">{p.avatar} {p.nama}</span>
                  {terpilih && <span className="shrink-0 rounded-full bg-[#16A34A] px-2 py-0.5 text-[11px] text-white">#{urut + 1} (+{poin})</span>}
                </button>
              );
            })}
          </div>
        </Kartu>

        <Tombol warna="#1A1033" className="mt-auto" onClick={simpanDanLanjut}>
          {gi + 1 >= antrean.length ? '🏆 Lihat Hasil Akhir' : 'Giliran Berikutnya ➜'}
        </Tombol>
      </Layar>
    );
  }

  // FASE MENGGAMBAR
  const rotasi = fullScreen && isPortrait;
  const studio = (
    <div className="flex h-full w-full flex-col gap-2 bg-[#64B5F6] p-2.5 text-[#1A1033]">
      <div className="flex shrink-0 items-center justify-between gap-2 rounded-2xl border-4 border-[#1A1033] bg-[#FFF8E7] px-3 py-1.5 shadow-[3px_3px_0_#1A1033]">
        <button
          type="button"
          onClick={() => setIntipDiKanvas((v) => !v)}
          className="min-w-0 rounded-xl border-2 border-[#1A1033] bg-white px-2.5 py-1 text-left active:translate-y-[1px]"
        >
          <span className="block text-[10px] font-black opacity-70">{intipDiKanvas ? 'Ketuk sembunyikan' : '👁️ Intip kata'}</span>
          <span className="block truncate text-sm font-black text-[#5B2EFF]">
            {intipDiKanvas ? kata : '••••••'}
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          <span className="rounded-xl border-2 border-[#1A1033] bg-[#FFE14D] px-2.5 py-1 text-sm font-black tabular-nums">
            ⏱️ {Math.ceil(t.sisa / 1000)}d
          </span>
          <button
            type="button"
            onClick={selesaiMenggambar}
            className="min-h-[36px] rounded-xl border-2 border-[#1A1033] bg-[#2EE6A6] px-2.5 text-xs font-black text-[#1A1033] active:translate-y-[1px]"
          >
            ✅ Selesai
          </button>
          <button
            type="button"
            onClick={fullScreen ? keluarFullScreen : masukFullScreen}
            className="min-h-[36px] rounded-xl border-2 border-[#1A1033] bg-[#1A1033] px-2.5 text-xs font-black text-white active:translate-y-[1px]"
          >
            {fullScreen ? '↙ Normal' : '⛶ Full'}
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
            {studio}
          </div>
        ) : (
          <div className="h-dvh w-screen">{studio}</div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-var(--bar,4rem))] w-full max-w-2xl flex-col overflow-hidden">
      {studio}
    </div>
  );
}
