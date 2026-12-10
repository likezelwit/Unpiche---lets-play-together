'use client';
// components/ui/VisualGame.jsx — Menampilkan motion graphic HTML animasi untuk game yang memiliki aset HTML/GIF,
// dan fallback otomatis ke gambar `.jpg` bawaan untuk game lainnya.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, Play, X } from 'lucide-react';
import { getar, harusHematAnimasi, putarSuara } from '@/lib/efek';
import { usePengaturan } from '@/hooks/useIzin';

export const ANIMASI_GAME = {
  penyusup: '/assets/aistudio/Siapa_dalangnya__-_Motion_Graphic_a3ebb3ca.html',
  bom_estafet: '/assets/aistudio/Bom_Estafet_-_Motion_Graphic_18ed592b.html',
  cocokkan_warna: '/assets/aistudio/Cocokkan_warna_b1cf9a22.html',
  jujur_berani: '/assets/aistudio/Jujur_atau_Berani_-_Motion_Graphic_c4db0208.html',
  racik_warna: '/assets/aistudio/Racik_Warna_-_Motion_Graphic_bdfe7a33.html',
  suara_terbalik: '/assets/aistudio/Suara_Terbalik_-_Motion_Graphic_54007619.html',
  tebak_angka: '/assets/aistudio/Tebak_Angka_-_Motion_Graphic_3023d1aa.html',
  sebut_3: '/assets/aistudio/Sebut_3_-_Motion_Graphic_4a6aa82d.html',
  cari_barang: '/assets/aistudio/Cari_barangnya_-_Motion_Graphic_c2ccf146.html',
  memori: '/assets/aistudio/Ingat_Urutan_-_Motion_Graphic_cfb37bcd.html',
};

const buatEmbedCss = (fit = 'cover') => `
html, body {
  margin: 0 !important;
  padding: 0 !important;
  width: 100% !important;
  height: 100% !important;
  min-height: 0 !important;
  overflow: hidden !important;
  display: block !important;
}
.info {
  display: none !important;
}
canvas {
  width: 100% !important;
  height: 100% !important;
  max-width: none !important;
  object-fit: ${fit} !important;
  display: block !important;
}
`;

function suntikCssIframe(iframe, fit = 'cover') {
  try {
    const doc = iframe?.contentDocument;
    if (doc && !doc.getElementById('unpiche-embed-style')) {
      const st = doc.createElement('style');
      st.id = 'unpiche-embed-style';
      st.textContent = buatEmbedCss(fit);
      (doc.head || doc.documentElement).appendChild(st);
    }
  } catch {}
}

function tebakIdDariGambar(gambar) {
  if (typeof gambar !== 'string') return null;
  const m = gambar.match(/\/images\/games\/([a-z0-9_]+)\./i);
  return m?.[1] || null;
}

export default function VisualGame({ id, gambar, nama, className = '', eager = false, klikUntukLihat = false, paksaAnimasi = false }) {
  const pengaturan = usePengaturan();
  const [terpasang, setTerpasang] = useState(false);
  const resolvedId = id || tebakIdDariGambar(gambar);
  const srcAnimasi = resolvedId ? ANIMASI_GAME[resolvedId] : null;
  const srcPoster = gambar || (resolvedId ? `/images/games/${resolvedId}.jpg` : '');
  const efekMati = pengaturan?.efekVisualAktif === false;
  const modeHemat = efekMati || (!paksaAnimasi && !eager && (!terpasang || harusHematAnimasi(pengaturan)));
  const tampilIframeGrid = !efekMati && terpasang && Boolean(srcAnimasi && !modeHemat);

  const wadahRef = useRef(null);
  const iframeRef = useRef(null);
  const modalIframeRef = useRef(null);
  const [terlihat, setTerlihat] = useState(eager);
  const [siap, setSiap] = useState(false);
  const [terbuka, setTerbuka] = useState(false);

  useEffect(() => {
    setTerpasang(true);
  }, []);

  useEffect(() => {
    setSiap(false);
  }, [srcAnimasi, tampilIframeGrid]);

  useEffect(() => {
    if (!tampilIframeGrid) {
      setTerlihat(false);
      return;
    }
    if (eager) {
      setTerlihat(true);
      return;
    }
    const el = wadahRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setTerlihat(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setTerlihat(entry.isIntersecting);
          if (!entry.isIntersecting) setSiap(false);
        }
      },
      { rootMargin: '80px', threshold: 0.01 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [tampilIframeGrid, eager]);

  useEffect(() => {
    if (!terbuka) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setTerbuka(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [terbuka]);

  const saatMuatIframe = () => {
    suntikCssIframe(iframeRef.current, 'cover');
    requestAnimationFrame(() => setSiap(true));
  };

  const bukaPreview = () => {
    if (!klikUntukLihat) return;
    getar(12, 'impactLight');
    putarSuara('panelTap', { volume: 0.6 });
    setTerbuka(true);
  };

  const tutupPreview = () => {
    getar(10, 'impactLight');
    putarSuara('panelTap1', { volume: 0.55 });
    setTerbuka(false);
  };

  const konten = !tampilIframeGrid ? (
    srcPoster ? (
      <div className="relative h-full w-full overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={srcPoster}
          alt={nama || 'Game'}
          className={`h-full w-full object-cover ${className}`}
          loading={eager ? 'eager' : 'lazy'}
        />
        {terpasang && srcAnimasi && modeHemat && (
          <span
            title="Mode hemat animasi — ketuk kartu untuk animasi penuh"
            className="pointer-events-none absolute right-2 top-2 inline-flex items-center gap-0.5 rounded-lg bg-white/90 px-1.5 py-0.5 text-[9px] font-extrabold text-slate-800 shadow-sm"
          >
            <Play className="h-2.5 w-2.5" />
          </span>
        )}
      </div>
    ) : null
  ) : (
    <div ref={wadahRef} className={`relative h-full w-full overflow-hidden ${className}`}>
      {srcPoster && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={srcPoster}
          alt={nama || 'Game'}
          className={`h-full w-full object-cover transition-opacity duration-200 ${siap && terlihat ? 'opacity-0' : 'opacity-100'}`}
          loading={eager ? 'eager' : 'lazy'}
        />
      )}
      {terlihat && (
        <iframe
          ref={iframeRef}
          src={srcAnimasi}
          title={nama || resolvedId}
          tabIndex={-1}
          aria-hidden="true"
          onLoad={saatMuatIframe}
          className={`pointer-events-none absolute inset-0 h-full w-full border-0 transition-opacity duration-200 ${siap ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
    </div>
  );

  if (!konten) return null;

  const modal = terbuka && typeof document !== 'undefined'
    ? createPortal(
      <div
        className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-label={`Pratinjau ${nama || 'Game'}`}
        onClick={tutupPreview}
      >
        <div
          className="anim-pop flex w-full max-w-md flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white text-slate-900 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3">
            <span className="font-display truncate text-base font-extrabold">{nama || 'Pratinjau Game'}</span>
            <button
              type="button"
              onClick={tutupPreview}
              aria-label="Tutup pratinjau"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-200 text-slate-700 transition hover:bg-rose-500 hover:text-white active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="relative aspect-square w-full overflow-hidden bg-slate-950">
            {srcAnimasi ? (
              <iframe
                ref={modalIframeRef}
                src={srcAnimasi}
                title={`Motion graphic ${nama || resolvedId}`}
                onLoad={() => suntikCssIframe(modalIframeRef.current, 'contain')}
                className="h-full w-full border-0"
              />
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={srcPoster} alt={nama || 'Game'} className="h-full w-full object-contain" />
            )}
          </div>
        </div>
      </div>,
      document.body
    )
    : null;

  if (!klikUntukLihat) return konten;

  return (
    <>
      <button
        type="button"
        onClick={bukaPreview}
        aria-label={`Lihat ${srcAnimasi ? 'motion graphic' : 'gambar'} ${nama || 'game'}`}
        title="Ketuk untuk lihat penuh"
        className="group relative block h-full w-full cursor-pointer overflow-hidden border-0 bg-transparent p-0 text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#2563EB]"
      >
        {konten}
        <span className="pointer-events-none absolute bottom-2 right-2 grid h-7 w-7 place-items-center rounded-xl bg-white/90 text-slate-800 shadow-md backdrop-blur-sm transition group-hover:scale-105">
          <Maximize2 className="h-3.5 w-3.5" />
        </span>
      </button>
      {modal}
    </>
  );
}
