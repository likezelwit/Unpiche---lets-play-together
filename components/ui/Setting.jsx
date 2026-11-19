'use client';
// components/ui/Setting.jsx — Panel pengaturan global: perizinan (kamera/mikrofon/sensor/notif),
// volume (master/sfx/voice/musik), kredit (Zelwit like x VowViwEntertainment), versi, tema, bahasa.
import { useEffect, useState } from 'react';
import { bacaPengaturan, tulisPengaturan, WARNA_TEMA } from '@/lib/pengaturan.js';
import { mintaIzinKameraMikrofon, mintaIzinSensor, mintaIzinNotifikasi, cekIzinSemua, usePengaturan } from '@/hooks/useIzin';
import { usePopUp } from './index';

const LABEL_IZIN = { belum: '⏳ Belum diminta', diberikan: '✅ Diizinkan', ditolak: '❌ Ditolak', tidakAda: '— Tidak tersedia' };
const TEMA_PILIHAN = [
  { id: 'ungu', nama: 'Ungu', warna: '#5B2EFF' },
  { id: 'gelap', nama: 'Gelap', warna: '#1A1033' },
  { id: 'terang', nama: 'Terang', warna: '#FFFFFF' },
];

function BarisIzin({ judul, status, onMinta, emoji }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border-4 border-[#1A1033] bg-white px-3 py-2">
      <div className="flex min-w-0 items-center gap-2">
        <span className="text-2xl">{emoji}</span>
        <div className="min-w-0">
          <p className="text-sm font-black">{judul}</p>
          <p className="truncate text-xs font-bold opacity-70">{LABEL_IZIN[status] ?? status}</p>
        </div>
      </div>
      <button onClick={onMinta} disabled={status === 'tidakAda'}
        className="min-h-[44px] shrink-0 rounded-xl border-4 border-[#1A1033] bg-[#FFE14D] px-3 text-sm font-black active:translate-y-[2px] disabled:opacity-40">
        {status === 'diberikan' ? '↻ Cek' : 'Izinkan'}
      </button>
    </div>
  );
}

function BarisVolume({ judul, nilai, onUbah, emoji }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <span className="text-sm font-black">{emoji} {judul}</span>
        <span className="text-xs font-bold tabular-nums">{Math.round(nilai * 100)}%</span>
      </div>
      <input type="range" min="0" max="1" step="0.05" value={nilai} onChange={(e) => onUbah(Number(e.target.value))}
        className="slider-warna w-full accent-[#5B2EFF]" aria-label={judul} />
    </div>
  );
}

export default function Setting({ buka, onTutup }) {
  const p = usePengaturan();
  const { beritahu } = usePopUp();
  const [tab, setTab] = useState('izin'); // izin | suara | tampilan | tentang

  useEffect(() => { if (buka) cekIzinSemua().catch(() => {}); }, [buka]);
  // Tutup dengan tombol back HP saat panel terbuka.
  useEffect(() => {
    if (!buka) return;
    const onPop = () => onTutup?.();
    try { history.pushState({ setting: true }, ''); } catch {}
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [buka, onTutup]);

  if (!buka) return null;

  const set = (perubahan) => tulisPengaturan(perubahan);

  return (
    <div className="fixed inset-0 z-[110] flex flex-col bg-[#1A1033] text-[#FFF8E7]">
      <header className="flex items-center justify-between gap-2 border-b-4 border-[#FFF8E7]/30 px-4 py-3 pt-[max(1rem,env(safe-area-inset-top))]">
        <h2 className="text-2xl font-black">⚙️ Pengaturan</h2>
        <button onClick={onTutup} aria-label="Tutup pengaturan"
          className="min-h-[44px] rounded-xl border-4 border-[#FFF8E7] bg-[#FF5CA8] px-4 font-black text-[#1A1033] active:translate-y-[2px]">✕</button>
      </header>

      <nav className="flex gap-2 border-b-4 border-[#FFF8E7]/30 px-3 py-2">
        {[
          { id: 'izin', nama: 'Izin' }, { id: 'suara', nama: 'Suara' },
          { id: 'tampilan', nama: 'Tampilan' }, { id: 'tentang', nama: 'Tentang' },
        ].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} aria-pressed={tab === t.id}
            className={`min-h-[40px] flex-1 rounded-xl border-2 border-[#FFF8E7] px-2 text-sm font-black ${tab === t.id ? 'bg-[#5B2EFF] text-white' : 'text-[#FFF8E7]'}`}>{t.nama}</button>
        ))}
      </nav>

      <div className="flex-1 overflow-y-auto p-4">
        {tab === 'izin' && (
          <div className="flex flex-col gap-3">
            <p className="text-sm font-bold opacity-80">Kelola izin perangkat. Izinkan sekali di awal supaya game tak terganggu permintaan izin.</p>
            <BarisIzin emoji="📷" judul="Kamera" status={p.izinKamera} onMinta={async () => { const h = await mintaIzinKameraMikrofon(); await beritahu({ judul: 'Izin kamera & mikrofon', isi: `Kamera: ${LABEL_IZIN[h.kamera]}. Mikrofon: ${LABEL_IZIN[h.mikrofon]}.`, emoji: '📷' }); }} />
            <BarisIzin emoji="🎙️" judul="Mikrofon" status={p.izinMikrofon} onMinta={async () => { const h = await mintaIzinKameraMikrofon(); await beritahu({ judul: 'Izin mikrofon', isi: `Mikrofon: ${LABEL_IZIN[h.mikrofon]}.`, emoji: '🎙️' }); }} />
            <BarisIzin emoji="📱" judul="Sensor miring" status={p.izinSensor} onMinta={async () => { const s = await mintaIzinSensor(); await beritahu({ judul: 'Izin sensor', isi: `Sensor orientasi: ${LABEL_IZIN[s]}.`, emoji: '📱' }); }} />
            <BarisIzin emoji="🔔" judul="Notifikasi" status={p.izinNotifikasi} onMinta={async () => { const s = await mintaIzinNotifikasi(); await beritahu({ judul: 'Izin notifikasi', isi: `Notifikasi: ${LABEL_IZIN[s]}.`, emoji: '🔔' }); }} />
            <p className="mt-2 text-xs font-bold opacity-60">💡 Catatan: bila izin ditolak, kamu bisa mengaktifkannya ulang dari pengaturan browser (ikon gembok di address bar).</p>
          </div>
        )}

        {tab === 'suara' && (
          <div className="flex flex-col gap-4">
            <BarisVolume judul="Master (semua suara)" nilai={p.masterVolume ?? 1} onUbah={(v) => set({ masterVolume: v })} emoji="🔊" />
            <BarisVolume judul="Sound effect" nilai={p.sfxVolume ?? 1} onUbah={(v) => set({ sfxVolume: v })} emoji="✨" />
            <BarisVolume judul="Voice / Bacakan (TTS)" nilai={p.voiceVolume ?? 1} onUbah={(v) => set({ voiceVolume: v })} emoji="🗣️" />
            <BarisVolume judul="Musik" nilai={p.musikVolume ?? 0.6} onUbah={(v) => set({ musikVolume: v })} emoji="🎵" />
            <p className="text-xs font-bold opacity-60">Master mengatur semua suara. Turunkan ke 0 untuk bisu total.</p>
          </div>
        )}

        {tab === 'tampilan' && (
          <div className="flex flex-col gap-4">
            <div>
              <p className="mb-2 text-sm font-black">🎨 Tema</p>
              <div className="flex gap-2">
                {TEMA_PILIHAN.map((t) => (
                  <button key={t.id} onClick={() => set({ tema: t.id })} aria-pressed={p.tema === t.id}
                    className={`flex flex-1 flex-col items-center gap-1 rounded-xl border-4 border-[#FFF8E7] px-2 py-3 ${p.tema === t.id ? 'ring-4 ring-[#FFE14D]' : ''}`}>
                    <span className="h-8 w-8 rounded-full border-2 border-[#1A1033]" style={{ background: t.warna }} />
                    <span className="text-xs font-black">{t.nama}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-black">🌐 Bahasa</p>
              <div className="flex gap-2">
                {[
                  { id: 'id', nama: 'Bahasa Indonesia' }, { id: 'en', nama: 'English' },
                ].map((b) => (
                  <button key={b.id} onClick={() => set({ bahasa: b.id })} aria-pressed={p.bahasa === b.id}
                    className={`min-h-[48px] flex-1 rounded-xl border-4 border-[#FFF8E7] px-3 text-sm font-black ${p.bahasa === b.id ? 'bg-[#5B2EFF] text-white' : 'text-[#FFF8E7]'}`}>{b.nama}</button>
                ))}
              </div>
              <p className="mt-2 text-xs font-bold opacity-60">Bahasa mengubah teks UI & suara bacakan (TTS).</p>
            </div>
          </div>
        )}

        {tab === 'tentang' && (
          <div className="flex flex-col gap-4 text-center">
            <div className="text-6xl">🎲</div>
            <h3 className="text-3xl font-black">Unpic<span className="text-[#5B2EFF]">He</span></h3>
            <p className="text-sm font-bold opacity-80">Aplikasi party game seru buat rame-rame.</p>
            <div className="rounded-2xl border-4 border-[#FFF8E7] bg-[#5B2EFF] p-4">
              <p className="text-sm font-black opacity-90">Credit</p>
              <p className="text-lg font-black">Zelwit like x VowViwEntertainment</p>
            </div>
            <p className="text-sm font-bold">Versi: <span className="font-black">{p.versi}</span></p>
            <p className="text-xs font-bold opacity-60">Dibuat dengan ❤️ untuk pesta game bersama teman.</p>
          </div>
        )}
      </div>
    </div>
  );
}
