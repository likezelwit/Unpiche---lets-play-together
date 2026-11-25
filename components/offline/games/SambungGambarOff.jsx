'use client';
// components/offline/games/SambungGambarOff.jsx — Sambung Gambar versi 1 HP rame-rame (minimal 5 pemain):
// Tiap pemain menggambar sesuai imajinasi dalam batas waktu, lalu oper HP ke pemain berikutnya untuk melanjutkan sampai orang terakhir!
import { useEffect, useRef, useState } from 'react';
import { Check, Clock, Maximize2, Minimize2, Pause, Play, Sparkles } from 'lucide-react';
import { Layar, Tombol, Kartu, OperHP, useTimer, acak, tukarGiliranAntrean } from '../kit';
import KanvasGambar, { KanvasTampil, strokesKeDataUrl } from '@/components/gambar/KanvasGambar';
import { getar, putarSuara } from '@/lib/efek';
import { simpanFotoMemory } from '@/lib/memories';

export default function SambungGambarOff({ pemain, opsi, meta, tambah, selesai }) {
  const [antrean, setAntrean] = useState(() => acak(pemain.map((p) => p.id)));
  const [gi, setGi] = useState(0);
  const [fase, setFase] = useState('oper'); // oper | gambar | pameran
  const [strokes, setStrokes] = useState([]);
  const [baseStrokes, setBaseStrokes] = useState([]);
  const [jejak, setJejak] = useState([]);
  const [fullScreen, setFullScreen] = useState(false);
  const [isPortrait, setIsPortrait] = useState(false);
  const [tahapLihat, setTahapLihat] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [favoritId, setFavoritId] = useState(null);

  const t = useTimer();
  const durasiMs = (opsi.durasi || 25) * 1000;
  const strokesRef = useRef([]);
  const baseRef = useRef([]);
  const savedRef = useRef(false);
  const selesaiTahapRef = useRef(null);

  strokesRef.current = strokes;
  baseRef.current = baseStrokes;

  const pelukis = pemain.find((p) => p.id === antrean[gi]) || pemain[0];
  const pelukisBerikut = gi + 1 < antrean.length ? pemain.find((p) => p.id === antrean[gi + 1]) : null;

  useEffect(() => {
    const cek = () => setIsPortrait(window.innerHeight > window.innerWidth);
    cek();
    window.addEventListener('resize', cek);
    return () => window.removeEventListener('resize', cek);
  }, []);

  useEffect(() => () => t.henti(), []); // eslint-disable-line react-hooks/exhaustive-deps

  // Autoplay timeline pada fase pameran
  useEffect(() => {
    if (fase !== 'pameran' || !autoPlay || jejak.length <= 1) return;
    const iv = setInterval(() => {
      setTahapLihat((prev) => (prev + 1) % jejak.length);
    }, 2200);
    return () => clearInterval(iv);
  }, [fase, autoPlay, jejak.length]);

  // Simpan karya akhir ke Card Memories saat masuk pameran
  useEffect(() => {
    if (fase !== 'pameran' || savedRef.current || strokes.length === 0) return;
    const foto = strokesKeDataUrl(strokes);
    if (!foto) return;
    savedRef.current = true;
    simpanFotoMemory({
      id: `sg_off_${Date.now().toString(36)}`,
      gameId: 'sambung_gambar',
      gameNama: meta.nama || 'Sambung Gambar',
      pemainNama: `Estafet ${antrean.length} Pemain`,
      avatar: '🔗',
      target: jejak.map((j) => j.nama).filter(Boolean).slice(0, 4).join(' → '),
      foto,
      mode: 'offline',
    });
  }, [fase, strokes, antrean.length, jejak, meta.nama]);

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

  function selesaikanTahap() {
    t.henti();
    putarSuara('stopTimer', { volume: 0.75 });
    keluarFullScreen();

    const akhirStrokes = [...strokesRef.current];
    const tambahCoretan = Math.max(0, akhirStrokes.length - baseRef.current.length);
    if (tambahCoretan > 0) {
      tambah(pelukis.id, 1);
    }

    setJejak((prev) => [
      ...prev,
      {
        tahap: gi + 1,
        id: pelukis.id,
        nama: pelukis.nama || `Pemain ${gi + 1}`,
        avatar: pelukis.avatar,
        strokes: akhirStrokes,
        tambah: tambahCoretan,
      },
    ]);

    if (gi + 1 >= antrean.length) {
      setTahapLihat(0);
      setAutoPlay(true);
      setFase('pameran');
      putarSuara('clockChime', { volume: 0.7 });
      return;
    }

    setBaseStrokes(akhirStrokes);
    setGi((i) => i + 1);
    setFase('oper');
  }
  selesaiTahapRef.current = selesaikanTahap;

  function mulaiTahap() {
    setBaseStrokes([...strokesRef.current]);
    setFase('gambar');
    putarSuara('startTimer', { volume: 0.75 });
    t.mulai(durasiMs, () => {
      selesaiTahapRef.current?.();
    });
  }

  function tutupPameran() {
    if (favoritId) {
      tambah(favoritId, 3);
    }
    const favPemain = favoritId ? pemain.find((p) => p.id === favoritId) : null;
    selesai(
      favPemain
        ? `Karya estafet ${antrean.length} pemain selesai! Kontributor favorit: ${favPemain.avatar} ${favPemain.nama}`
        : `Karya estafet ${antrean.length} pemain selesai dibuat!`
    );
  }

  if (fase === 'oper') {
    const adalahPertama = gi === 0;
    return (
      <OperHP
        pemain={pelukis}
        warna={meta.warna}
        kecilNomor={`Tahap ${gi + 1} dari ${antrean.length}`}
        judul="Giliran Menggambar:"
        isi={
          adalahPertama
            ? 'Kamu pemain pertama! Mulai gambar apa saja sesuai imajinasimu sebelum waktu habis.'
            : `Lanjutkan gambar dari pemain sebelumnya sesuai imajinasimu! (Coretan lama tidak bisa dihapus)`
        }
        tombol={adalahPertama ? '🎨 Mulai Menggambar!' : '🖌️ Lanjutkan Gambar!'}
        onGantiPemain={adalahPertama ? (arah) => setAntrean((a) => tukarGiliranAntrean(a, gi, pemain, arah)) : undefined}
        onSiap={mulaiTahap}
      />
    );
  }

  if (fase === 'pameran') {
    const aktifJejak = jejak[Math.min(tahapLihat, Math.max(0, jejak.length - 1))] || null;
    const tampilStrokes = aktifJejak ? aktifJejak.strokes : strokes;

    return (
      <Layar warna={meta.warna}>
        <div className="text-center">
          <p className="text-xs font-black uppercase opacity-75">Pameran Estafet {antrean.length} Pemain</p>
          <h2 className="text-2xl font-black">Lihat Transformasi Gambarmu!</h2>
        </div>

        <Kartu className="flex flex-col gap-2.5 !p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-black">
              {aktifJejak ? `Tahap ${aktifJejak.tahap}: ${aktifJejak.avatar} ${aktifJejak.nama}` : 'Hasil Akhir'}
            </p>
            {jejak.length > 1 && (
              <button
                type="button"
                onClick={() => { putarSuara('panelTap1', { volume: 0.6 }); setAutoPlay((v) => !v); }}
                className="inline-flex items-center gap-1 rounded-xl border-2 border-[#1A1033] bg-[#FFE14D] px-2.5 py-1 text-xs font-black"
              >
                {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{autoPlay ? 'Jeda' : 'Putar'}</span>
              </button>
            )}
          </div>

          <KanvasTampil strokes={tampilStrokes} className="aspect-[16/10] w-full" />

          {jejak.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {jejak.map((j, idx) => (
                <button
                  key={`${j.id}_${idx}`}
                  type="button"
                  onClick={() => { putarSuara('panelTap', { volume: 0.5 }); setAutoPlay(false); setTahapLihat(idx); }}
                  className={`rounded-xl border-2 border-[#1A1033] px-2 py-1 text-xs font-black transition ${
                    tahapLihat === idx ? 'bg-[#5B2EFF] text-white' : 'bg-[#FFF8E7] text-[#1A1033]'
                  }`}
                >
                  {j.tahap}. {j.avatar} {j.nama}
                </button>
              ))}
            </div>
          )}
        </Kartu>

        <Kartu className="flex flex-col gap-2">
          <p className="inline-flex items-center gap-1 text-xs font-black">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Pilih kontributor favorit bersama (+3 poin):</span>
          </p>
          <div className="grid grid-cols-2 gap-2">
            {jejak.map((j) => {
              const aktif = favoritId === j.id;
              return (
                <button
                  key={j.id}
                  type="button"
                  onClick={() => {
                    getar(15, 'impactLight');
                    putarSuara('selectBlobby', { volume: 0.7 });
                    setFavoritId(aktif ? null : j.id);
                  }}
                  className={`rounded-xl border-2 border-[#1A1033] px-2.5 py-2 text-xs font-black transition active:translate-y-[1px] ${
                    aktif ? 'bg-[#2EE6A6] text-[#1A1033] shadow-[2px_2px_0_#1A1033]' : 'bg-white text-[#1A1033]'
                  }`}
                >
                  {j.avatar} {j.nama} {aktif ? '⭐ +3' : ''}
                </button>
              );
            })}
          </div>
        </Kartu>

        <Tombol warna="#1A1033" className="mt-auto" onClick={tutupPameran}>
          🏆 Selesai & Lihat Skor
        </Tombol>
      </Layar>
    );
  }

  // FASE MENGGAMBAR
  const rotasi = fullScreen && isPortrait;
  const studio = (
    <div className={`flex h-full w-full flex-col gap-2 bg-[#A78BFA] py-2 text-[#1A1033] ${fullScreen ? 'pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))]' : 'px-2.5'}`}>
      <div className="flex shrink-0 items-center justify-between gap-2 rounded-2xl border-4 border-[#1A1033] bg-[#FFF8E7] px-3 py-1.5 shadow-[3px_3px_0_#1A1033]">
        <div className="min-w-0">
          <span className="block text-[10px] font-black leading-none opacity-65">
            Tahap {gi + 1}/{antrean.length} · {pelukis.avatar} {pelukis.nama || 'Pemain'}
          </span>
          <span className="mt-0.5 block truncate text-xs font-black text-[#5B2EFF]">
            {gi === 0 ? 'Mulai imajinasimu!' : 'Sambung gambar sebelumnya!'}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border-2 border-[#1A1033] bg-[#FFE14D] px-2.5 py-1 text-xs font-black tabular-nums sm:text-sm">
            <Clock className="h-3.5 w-3.5" />
            {Math.ceil(t.sisa / 1000)}d
          </span>
          <button
            type="button"
            onClick={selesaiTahap}
            className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-xl border-2 border-[#1A1033] bg-[#2EE6A6] px-2.5 text-xs font-black text-[#1A1033] active:translate-y-[1px]"
          >
            <Check className="h-3.5 w-3.5" />
            <span>{pelukisBerikut ? `Oper → ${pelukisBerikut.nama || 'Berikut'}` : 'Selesai'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              putarSuara('selectBlobby', { volume: 0.65 });
              if (fullScreen) keluarFullScreen();
              else masukFullScreen();
            }}
            className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-xl border-2 border-[#1A1033] bg-[#1A1033] px-2.5 text-xs font-black text-white active:translate-y-[1px]"
          >
            {fullScreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span>{fullScreen ? 'Normal' : 'Full'}</span>
          </button>
        </div>
      </div>

      <KanvasGambar
        strokes={strokes}
        onStrokesChange={setStrokes}
        onUndo={() => {
          setStrokes((prev) => (prev.length > baseRef.current.length ? prev.slice(0, -1) : prev));
        }}
        onBersih={() => setStrokes([...baseRef.current])}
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
    <div className="mx-auto flex h-[calc(100dvh-var(--bar,3.5rem))] w-full max-w-2xl flex-col overflow-hidden">
      {studio}
    </div>
  );
}
