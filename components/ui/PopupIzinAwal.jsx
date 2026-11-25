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
    <div className="fixed inset-0 z-[130] grid place-items-center bg-[#1A1033]/80 p-5 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label="Izin Mikrofon dan Kamera">
      <div className="anim-pop w-full max-w-sm rounded-3xl border-4 border-[#1A1033] bg-[#FFF8E7] p-6 text-center text-[#1A1033] shadow-[8px_8px_0_#1A1033]">
        <div className="mb-2 text-5xl">🎙️📷</div>
        <h2 className="text-2xl font-black leading-tight">Izinkan Mikrofon & Kamera</h2>
        <p className="mt-2 text-sm font-bold opacity-80">
          Beberapa game butuh mikrofon & kamera. Izinkan sekarang supaya saat main nanti tidak terganggu!
        </p>

        <div className="mt-4 flex flex-col gap-2">
          <button
            disabled={meminta || micOk}
            onClick={async () => { setMeminta(true); const s = await mintaIzinMikrofon(); if (s === 'diberikan') putarSuara('switchOn', { volume: 0.7 }); setMeminta(false); }}
            className={`flex min-h-[52px] items-center justify-between rounded-2xl border-4 border-[#1A1033] px-4 py-2 font-black shadow-[3px_3px_0_#1A1033] active:translate-y-[2px] ${micOk ? 'bg-[#2EE6A6]' : 'bg-white'}`}
          >
            <span>🎙️ Izinkan Mikrofon</span>
            <span className="text-sm">{micOk ? '✅ Diizinkan' : 'Ketuk'}</span>
          </button>

          <button
            disabled={meminta || camOk}
            onClick={async () => { setMeminta(true); const s = await mintaIzinKamera(); if (s === 'diberikan') putarSuara('switchOn', { volume: 0.7 }); setMeminta(false); }}
            className={`flex min-h-[52px] items-center justify-between rounded-2xl border-4 border-[#1A1033] px-4 py-2 font-black shadow-[3px_3px_0_#1A1033] active:translate-y-[2px] ${camOk ? 'bg-[#2EE6A6]' : 'bg-white'}`}
          >
            <span>📷 Izinkan Kamera</span>
            <span className="text-sm">{camOk ? '✅ Diizinkan' : 'Ketuk'}</span>
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <button
            disabled={meminta}
            onClick={async () => { setMeminta(true); await mintaIzinKameraMikrofon(); putarSuara('switchOn', { volume: 0.7 }); setMeminta(false); tutup(); }}
            className="min-h-[56px] rounded-2xl border-4 border-[#1A1033] bg-[#5B2EFF] px-5 py-3 text-lg font-black text-white shadow-[4px_4px_0_#1A1033] active:translate-y-[2px]"
          >
            {meminta ? 'Meminta izin…' : '✅ Izinkan Keduanya & Mulai'}
          </button>
          <button
            disabled={meminta}
            onClick={tutup}
            className="min-h-[44px] rounded-xl border-2 border-[#1A1033] bg-white px-4 py-2 text-sm font-black"
          >
            Lanjutkan
          </button>
        </div>
      </div>
    </div>
  );
}
