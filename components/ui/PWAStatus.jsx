'use client';
// components/ui/PWAStatus.jsx — Tombol pasang aplikasi PWA & indikator status koneksi modern.
import { useState } from 'react';
import { Download, Share, Smartphone, Wifi, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { putarSuara } from '@/lib/efek';

export function PWAInstallButton({ compact = false, className = '' }) {
  const { isInstallable, isInstalled, isIOS, isMedian, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || isMedian) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          putarSuara('panelTap1', { volume: 0.7 });
          install();
        }}
        className={`inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 font-bold text-white shadow-sm transition hover:bg-emerald-600 active:scale-[0.98] ${
          compact ? 'min-h-[38px] px-3 py-1.5 text-xs' : 'min-h-[48px] w-full px-4 py-2.5 text-sm'
        } ${className}`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>Pasang App Offline</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            putarSuara('panelTap1', { volume: 0.7 });
            setShowIOSGuide(true);
          }}
          className={`inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-400 font-bold text-slate-950 shadow-sm transition active:scale-[0.98] ${
            compact ? 'min-h-[38px] px-3 py-1.5 text-xs' : 'min-h-[48px] w-full px-4 py-2.5 text-sm'
          } ${className}`}
        >
          <Share className="h-4 w-4 shrink-0" />
          <span>Pasang di iPhone/iPad</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="anim-pop w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-xl font-extrabold">📱 Pasang di iOS</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Tutup panduan"
                  className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-sm font-medium leading-relaxed text-slate-600">
                1. Ketuk tombol <strong>Bagikan (Share)</strong> di bilah Safari.
                <br />
                2. Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 min-h-[44px] w-full rounded-2xl bg-[#2563EB] font-extrabold text-white shadow-md"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineBanner({ isOnline, swSiap = false, mode = 'offline', onPindahOffline }) {
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-between gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-slate-900 shadow-sm"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-amber-400 text-slate-950">
          <WifiOff className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-extrabold uppercase tracking-wide text-amber-900">
            Mode Offline
          </p>
          <p className="text-xs font-medium leading-snug text-amber-800">
            {mode === 'offline'
              ? `Mode 1 HP tetap bisa dimainkan penuh.${swSiap ? ' Cache offline siap.' : ''}`
              : 'Mode Online / Mabar wajib memakai internet.'}
          </p>
        </div>
      </div>
      {mode === 'online' && onPindahOffline && (
        <button
          type="button"
          onClick={() => {
            putarSuara('switchOff', { volume: 0.8 });
            onPindahOffline();
          }}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm active:scale-95"
        >
          <Smartphone className="h-3.5 w-3.5" />
          <span>Mode 1 HP</span>
        </button>
      )}
    </div>
  );
}

export function StatusKoneksiChip({ isOnline, swSiap, isMedianApp }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
      <span
        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 ${
          isOnline ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
        }`}
      >
        {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
        {isOnline ? 'Internet Tersambung' : 'Offline (Tanpa Internet)'}
      </span>
      {swSiap && (
        <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-slate-700">
          💾 Cache Offline Siap
        </span>
      )}
      {isMedianApp && (
        <span className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-blue-700">
          📱 Mode Aplikasi
        </span>
      )}
    </div>
  );
}
