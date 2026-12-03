'use client';
// components/ui/PopupIzinAwal.jsx — Pop-up saat pertama kali buka game untuk meminta izin Mikrofon & Kamera.
import { useEffect, useState } from 'react';
import { cekIzinSemua, mintaIzinKamera, mintaIzinKameraMikrofon, mintaIzinMikrofon, usePengaturan } from '@/hooks/useIzin';
import { putarSuara } from '@/lib/efek';

const KUNCI_AWAL = 'unpiche_izin_awal_v1';

export default function PopupIzinAwal() {
  const p = usePengaturan();
  const [tampil, setTampil] = useState(false);
  const [meminta, setMeminta] = useState(false);

  useEffect(() => {
    let aktif = true;
    cekIzinSemua().then((h) => {
      if (!aktif) return;
      try {
        const sudah = localStorage.getItem(KUNCI_AWAL);
        if (!sudah && (h.kamera !== 'diberikan' || h.mikrofon !== 'diberikan')) {
          setTampil(true);
        } else {
          if (!sudah) localStorage.setItem(KUNCI_AWAL, '1');
          window.dispatchEvent(new Event('unpiche:izin-selesai'));
        }
      } catch {}
    }).catch(() => {});
    return () => { aktif = false; };
  }, []);

  const tutup = () => {
    putarSuara('panelTap', { volume: 0.65 });
    try { localStorage.setItem(KUNCI_AWAL, '1'); } catch {}
    setTampil(false);
    window.dispatchEvent(new Event('unpiche:izin-selesai'));
  };

  if (!tampil) return null;

  const micOk = p.izinMikrofon === 'diberikan';
  const camOk = p.izinKamera === 'diberikan';

  return (
    <div className="fixed inset-0 z-[130] grid place-items-center bg-slate-950/65 p-5 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Izin Mikrofon dan Kamera">
      <div className="anim-pop w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 text-center text-slate-900 shadow-2xl">
        <div className="mb-2 text-5xl">🎙️📷</div>
        <h2 className="font-display text-2xl font-extrabold leading-tight">Izinkan Mikrofon &amp; Kamera</h2>
        <p className="mt-2 text-sm font-medium text-slate-500">
          Beberapa game butuh mikrofon &amp; kamera. Izinkan sekarang supaya saat main nanti tidak terganggu!
        </p>

        <div className="mt-4 flex flex-col gap-2">
          <button
            disabled={meminta || micOk}
            onClick={async () => { setMeminta(true); const s = await mintaIzinMikrofon(); if (s === 'diberikan') putarSuara('switchOn', { volume: 0.7 }); setMeminta(false); }}
            className={`flex min-h-[50px] items-center justify-between rounded-2xl border px-4 py-2 text-sm font-extrabold transition active:scale-[0.98] ${
              micOk ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
            }`}
          >
            <span>🎙️ Izinkan Mikrofon</span>
            <span className="text-xs">{micOk ? '✅ Diizinkan' : 'Ketuk'}</span>
          </button>

          <button
            disabled={meminta || camOk}
            onClick={async () => { setMeminta(true); const s = await mintaIzinKamera(); if (s === 'diberikan') putarSuara('switchOn', { volume: 0.7 }); setMeminta(false); }}
            className={`flex min-h-[50px] items-center justify-between rounded-2xl border px-4 py-2 text-sm font-extrabold transition active:scale-[0.98] ${
              camOk ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
            }`}
          >
            <span>📷 Izinkan Kamera</span>
            <span className="text-xs">{camOk ? '✅ Diizinkan' : 'Ketuk'}</span>
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <button
            disabled={meminta}
            onClick={async () => { setMeminta(true); await mintaIzinKameraMikrofon(); putarSuara('switchOn', { volume: 0.7 }); setMeminta(false); tutup(); }}
            className="min-h-[52px] rounded-2xl bg-[#2563EB] px-5 py-3 text-base font-extrabold text-white shadow-md transition hover:brightness-105 active:scale-[0.98]"
          >
            {meminta ? 'Meminta izin…' : '✅ Izinkan Keduanya & Mulai'}
          </button>
          <button
            disabled={meminta}
            onClick={tutup}
            className="min-h-[42px] rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-extrabold text-slate-600 hover:bg-slate-100"
          >
            Lanjutkan
          </button>
        </div>
      </div>
    </div>
  );
}
