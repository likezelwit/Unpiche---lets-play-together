'use client';
// Bidik benda → jepret → kirim (FULL LAYAR). Kemiripan TIDAK ditampilkan di sini: hasil baru muncul setelah semua pemain selesai dan sistem mengecek.
import { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, RotateCcw, Send } from 'lucide-react';
import { useKamera } from '@/hooks/useKamera';
import { putarSuara, getar, preloadSuara } from '@/lib/efek';

export default function PengambilFoto({
  onKirim,
  kirimLabel = 'Kirim Foto',
  batas,
  overlayAtas,
  warnaTarget,
  tanpaBidik = false,
}) {
  const kamera = useKamera();
  const [hasil, setHasil] = useState(null); // { hex, foto }
  const [kilat, setKilat] = useState(false);
  const [sedangKirim, setSedangKirim] = useState(false);
  const inputFile = useRef(null);

  useEffect(() => { preloadSuara('camera'); kamera.mulai(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const efekJepret = () => {
    setKilat(true);
    putarSuara('camera', { volume: 0.95 });
    getar(35);
    setTimeout(() => setKilat(false), 180);
  };
  const jepret = () => {
    const h = kamera.jepret(efekJepret);
    if (h) setHasil(h);
  };
  const dariFile = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const h = await kamera.dariFile(f);
    if (h) { efekJepret(); setHasil(h); }
    e.target.value = '';
  };

  const warnaBorder = warnaTarget || '#38BDF8';

  if (hasil) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-slate-950">
        {/* Foto hasil full layar */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={hasil.foto} alt="Hasil foto" className="h-full w-full object-cover" />

        {overlayAtas && (
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-end pl-16 pr-4 pt-[max(0.6rem,env(safe-area-inset-top))]">
            <div className="pointer-events-auto">{overlayAtas}</div>
          </div>
        )}

        {!tanpaBidik && (
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 h-32 w-32 -translate-x-1/2 -translate-y-1/2 rounded-3xl border-4 shadow-[0_0_0_9999px_rgba(0,0,0,0.28)] sm:h-40 sm:w-40"
            style={{ borderColor: warnaBorder }}
            aria-hidden
          />
        )}

        <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col gap-2.5 bg-gradient-to-t from-slate-950/92 via-slate-950/65 to-transparent px-4 pb-[max(1.1rem,env(safe-area-inset-bottom))] pt-10">
          <p className="mx-auto rounded-full bg-slate-950/70 px-4 py-1 text-center text-xs font-extrabold text-white backdrop-blur-md">
            {tanpaBidik ? 'Siap dinilai teman-teman' : 'Kotak tengah = warna yang diukur'}
          </p>
          <div className="mx-auto grid w-full max-w-lg grid-cols-2 gap-3">
            <button
              type="button"
              disabled={sedangKirim}
              onClick={() => { putarSuara('reset', { volume: 0.7 }); setHasil(null); }}
              className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white px-4 py-3 text-base font-extrabold text-slate-900 shadow-lg transition active:scale-95 disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Ulangi</span>
            </button>
            <button
              type="button"
              disabled={sedangKirim}
              onClick={() => {
                if (sedangKirim) return;
                setSedangKirim(true);
                putarSuara('takeClose', { volume: 0.75 });
                onKirim(hasil);
              }}
              className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 text-base font-extrabold text-white shadow-[0_8px_24px_-4px_rgba(16,185,129,0.65)] transition hover:bg-emerald-400 active:scale-95 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>{sedangKirim ? 'Mengirim…' : kirimLabel}</span>
            </button>
          </div>
          {batas && <div className="mx-auto w-full max-w-lg">{batas}</div>}
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950">
      <video
        ref={kamera.pasangVideo}
        playsInline
        muted
        autoPlay
        className={`h-full w-full object-cover ${kamera.status === 'siap' ? '' : 'hidden'}`}
      />
      {kilat && <div className="absolute inset-0 z-30 bg-white" />}

      {overlayAtas && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-end pl-16 pr-4 pt-[max(0.6rem,env(safe-area-inset-top))]">
          <div className="pointer-events-auto">{overlayAtas}</div>
        </div>
      )}

      {kamera.status === 'siap' && !tanpaBidik && (
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 h-32 w-32 -translate-x-1/2 -translate-y-1/2 rounded-3xl border-4 shadow-[0_0_0_9999px_rgba(0,0,0,0.24)] sm:h-40 sm:w-40"
          style={{ borderColor: warnaBorder }}
          aria-hidden
        />
      )}

      {kamera.status === 'minta' && (
        <div className="absolute inset-0 grid place-items-center p-6 text-center">
          <p className="rounded-2xl bg-white/10 px-5 py-3 text-base font-bold text-white/85 backdrop-blur-md">
            Menyiapkan kamera…
          </p>
        </div>
      )}

      {kamera.status === 'galat' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white">
          <p className="max-w-sm text-sm font-bold text-white/85 sm:text-base">
            Kamera langsung tidak tersedia. Gunakan kamera bawaan perangkat:
          </p>
          <button
            type="button"
            onClick={() => inputFile.current?.click()}
            className="inline-flex min-h-[52px] items-center gap-2 rounded-2xl bg-amber-400 px-6 py-3 text-base font-extrabold text-slate-950 shadow-lg active:scale-95"
          >
            <Camera className="h-5 w-5" />
            <span>Buka Kamera HP</span>
          </button>
          <button
            type="button"
            onClick={kamera.mulai}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-white/15 px-4 py-2 text-sm font-bold text-white hover:bg-white/25"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Coba kamera langsung</span>
          </button>
        </div>
      )}

      <input ref={inputFile} type="file" accept="image/*" capture="environment" className="hidden" onChange={dariFile} />

      <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col gap-2.5 bg-gradient-to-t from-slate-950/92 via-slate-950/65 to-transparent px-4 pb-[max(1.1rem,env(safe-area-inset-bottom))] pt-10">
        {kamera.status === 'siap' && (
          <p className="mx-auto rounded-full bg-slate-950/70 px-4 py-1 text-center text-xs font-extrabold text-white backdrop-blur-md">
            {tanpaBidik ? 'Arahkan lensa ke barangnya' : 'Paskan benda di kotak bidik'}
          </p>
        )}
        <div className="mx-auto flex w-full max-w-lg flex-col gap-2.5">
          <button
            type="button"
            disabled={kamera.status !== 'siap'}
            onClick={jepret}
            className="inline-flex min-h-[58px] w-full items-center justify-center gap-2 rounded-2xl bg-[#2563EB] px-6 py-3 font-display text-lg font-extrabold text-white shadow-[0_10px_28px_-6px_rgba(37,99,235,0.7)] transition hover:bg-blue-500 active:scale-[0.97] disabled:opacity-45"
          >
            <Camera className="h-5 w-5" />
            <span>Jepret Foto</span>
          </button>
          {batas}
        </div>
      </div>
    </div>
  );
}
