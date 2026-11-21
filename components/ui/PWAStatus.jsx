'use client';
// components/ui/PWAStatus.jsx — Tombol pasang aplikasi PWA & indikator status koneksi / mode offline.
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
        className={`inline-flex items-center justify-center gap-2 rounded-xl border-4 border-[#1A1033] bg-[#2EE6A6] font-black text-[#1A1033] shadow-[3px_3px_0_#1A1033] transition active:translate-y-[2px] ${
          compact ? 'min-h-[40px] px-3 py-1.5 text-xs' : 'min-h-[48px] w-full px-4 py-2.5 text-sm'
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
          className={`inline-flex items-center justify-center gap-2 rounded-xl border-4 border-[#1A1033] bg-[#FFE14D] font-black text-[#1A1033] shadow-[3px_3px_0_#1A1033] transition active:translate-y-[2px] ${
            compact ? 'min-h-[40px] px-3 py-1.5 text-xs' : 'min-h-[48px] w-full px-4 py-2.5 text-sm'
          } ${className}`}
        >
          <Share className="h-4 w-4 shrink-0" />
          <span>Pasang di iPhone/iPad</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="anim-pop w-full max-w-sm rounded-2xl border-4 border-[#1A1033] bg-[#FFF8E7] p-5 text-[#1A1033] shadow-[8px_8px_0_#1A1033]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xl font-black">📱 Pasang di iOS</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Tutup panduan"
                  className="grid h-9 w-9 place-items-center rounded-xl border-2 border-[#1A1033] bg-[#FF5CA8] text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-sm font-bold leading-relaxed">
                1. Ketuk tombol <strong>Bagikan (Share)</strong> di bilah Safari.
                <br />
                2. Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 min-h-[44px] w-full rounded-xl border-4 border-[#1A1033] bg-[#5B2EFF] font-black text-white shadow-[3px_3px_0_#1A1033]"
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
      className="flex items-center justify-between gap-2 rounded-2xl border-4 border-[#1A1033] bg-[#FFE14D] px-3.5 py-2.5 text-[#1A1033] shadow-[4px_4px_0_#1A1033]"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border-2 border-[#1A1033] bg-[#FF5CA8] text-white">
          <WifiOff className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-black uppercase tracking-wide">
            Sedang Offline (Tanpa Internet)
          </p>
          <p className="text-xs font-bold leading-snug opacity-90">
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
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border-2 border-[#1A1033] bg-[#2EE6A6] px-2.5 py-1.5 text-xs font-black shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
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
    <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-black">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border-2 border-[#1A1033] px-3 py-1 ${
          isOnline ? 'bg-[#2EE6A6] text-[#1A1033]' : 'bg-[#FFE14D] text-[#1A1033]'
        }`}
      >
        {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
        {isOnline ? 'Internet Tersambung' : 'Offline (Tanpa Internet)'}
      </span>
      {swSiap && (
        <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#1A1033] bg-white px-3 py-1 text-[#1A1033]">
          💾 Cache Offline Siap
        </span>
      )}
      {isMedianApp && (
        <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#1A1033] bg-[#5B2EFF] px-3 py-1 text-white">
          📱 Mode Aplikasi Android
        </span>
      )}
    </div>
  );
}
