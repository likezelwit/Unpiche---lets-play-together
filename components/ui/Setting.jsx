'use client';
// components/ui/Setting.jsx — Panel pengaturan global: perizinan (kamera/mikrofon/sensor/notif),
// volume (master/musik/sfx/voice), kredit (zelwit like x VowViwEntertainment), versi, tema, bahasa.
import { useEffect, useState } from 'react';
import { tulisPengaturan, WARNA_TEMA } from '@/lib/pengaturan.js';
import { aturIzinKategori, cekIzinSemua, usePengaturan } from '@/hooks/useIzin';
import { usePopUp } from './index';

const LABEL_IZIN = { belum: '⏳ Belum diminta', diberikan: '✅ Diizinkan', ditolak: '❌ Tidak diizinkan', tidakAda: '— Tidak tersedia' };
const TEMA_PILIHAN = [
  { id: 'ungu', nama: 'Ungu', warna: '#5B2EFF' },
  { id: 'gelap', nama: 'Gelap', warna: '#1A1033' },
  { id: 'terang', nama: 'Terang', warna: '#FFFFFF' },
];

function BarisIzin({ judul, status, diizinkan, onPilih, emoji }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border-4 border-[#1A1033] bg-white p-3.5 text-[#1A1033] shadow-[5px_5px_0_#1A1033]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="text-2xl">{emoji}</span>
          <div className="min-w-0">
            <p className="text-sm font-black">{judul}</p>
            <p className="truncate text-xs font-bold opacity-70">{LABEL_IZIN[status] ?? status}</p>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => onPilih(true)} disabled={status === 'tidakAda'}
          className={`min-h-[42px] rounded-xl border-2 border-[#1A1033] px-2 text-xs font-black transition ${diizinkan && status === 'diberikan' ? 'bg-[#2EE6A6] text-[#1A1033] shadow-[2px_2px_0_#1A1033]' : 'bg-[#FFF8E7] text-[#1A1033] opacity-80'} disabled:opacity-40`}>
          ✅ Diizinkan
        </button>
        <button onClick={() => onPilih(false)}
          className={`min-h-[42px] rounded-xl border-2 border-[#1A1033] px-2 text-xs font-black transition ${!diizinkan || status === 'ditolak' ? 'bg-[#FF5CA8] text-white shadow-[2px_2px_0_#1A1033]' : 'bg-[#FFF8E7] text-[#1A1033] opacity-80'}`}>
          🚫 Tidak diizinkan
        </button>
      </div>
    </div>
  );
}

function BarisVolume({ judul, nilai, onUbah, emoji }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-black">{emoji} {judul}</span>
        <span className="rounded-full border-2 border-[#1A1033] bg-[#FFE14D] px-2 py-0.5 text-xs font-black tabular-nums">{Math.round(nilai * 100)}%</span>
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
  const [bukaKategoriIzin, setBukaKategoriIzin] = useState(true);

  useEffect(() => { if (buka) cekIzinSemua().catch(() => {}); }, [buka]);
  useEffect(() => {
    if (!buka) return;
    const onPop = () => onTutup?.();
    try { history.pushState({ setting: true }, ''); } catch {}
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [buka, onTutup]);

  if (!buka) return null;

  const set = (perubahan) => tulisPengaturan(perubahan);
  const id = p.bahasa !== 'en';
  const tema = WARNA_TEMA[p.tema] || WARNA_TEMA.ungu;

  return (
    <div style={{ background: tema.latar, color: tema.teks }} className="fixed inset-0 z-[110] flex flex-col overflow-y-auto">
      <header className="mx-auto flex w-full max-w-md items-center justify-between gap-2 px-5 pb-3 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <h2 className="text-3xl font-black tracking-tight">⚙️ {id ? 'Pengaturan' : 'Settings'}</h2>
        <button onClick={onTutup} aria-label="Tutup pengaturan"
          className="grid min-h-[48px] min-w-[48px] place-items-center rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-3 text-lg font-black text-white shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]">✕</button>
      </header>

      <nav className="mx-auto grid w-full max-w-md grid-cols-4 gap-2 px-5 pb-4">
        {[
          { id: 'izin', nama: id ? 'Izin' : 'Perms' },
          { id: 'suara', nama: id ? 'Suara' : 'Audio' },
          { id: 'tampilan', nama: id ? 'Tampilan' : 'Theme' },
          { id: 'tentang', nama: id ? 'Tentang' : 'About' },
        ].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} aria-pressed={tab === t.id}
            className={`min-h-[44px] rounded-xl border-4 border-[#1A1033] px-1.5 text-xs font-black transition active:translate-y-[2px] sm:text-sm ${tab === t.id ? 'bg-[#5B2EFF] text-white shadow-[3px_3px_0_#1A1033]' : 'bg-white text-[#1A1033]'}`}>{t.nama}</button>
        ))}
      </nav>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {tab === 'izin' && (
          <div className="flex flex-col gap-3">
            <button
              onClick={() => setBukaKategoriIzin((v) => !v)}
              aria-expanded={bukaKategoriIzin}
              className="flex min-h-[56px] items-center justify-between rounded-2xl border-4 border-[#1A1033] bg-[#FFE14D] px-4 py-3 text-left font-black text-[#1A1033] shadow-[5px_5px_0_#1A1033] active:translate-y-[2px]"
            >
              <span>🔐 {id ? 'Perizinan Perangkat' : 'Device Permissions'}</span>
              <span className="text-xs font-black sm:text-sm">{bukaKategoriIzin ? '▲ Tutup' : '▼ Buka'}</span>
            </button>

            {bukaKategoriIzin && (
              <div className="flex flex-col gap-3">
                <p className="text-sm font-bold opacity-80">
                  {id ? 'Pilih kategori di bawah untuk mengizinkan atau tidak mengizinkan fitur:' : 'Choose categories below to allow or disallow permissions:'}
                </p>
                <BarisIzin emoji="🎙️" judul={id ? 'Mikrofon' : 'Microphone'} status={p.izinMikrofon} diizinkan={p.izinkanMikrofon !== false}
                  onPilih={async (ok) => {
                    const s = await aturIzinKategori('mikrofon', ok);
                    await beritahu({ judul: id ? 'Izin Mikrofon' : 'Microphone Permission', isi: LABEL_IZIN[s] ?? s, emoji: '🎙️' });
                  }} />
                <BarisIzin emoji="📷" judul={id ? 'Kamera' : 'Camera'} status={p.izinKamera} diizinkan={p.izinkanKamera !== false}
                  onPilih={async (ok) => {
                    const s = await aturIzinKategori('kamera', ok);
                    await beritahu({ judul: id ? 'Izin Kamera' : 'Camera Permission', isi: LABEL_IZIN[s] ?? s, emoji: '📷' });
                  }} />
                <BarisIzin emoji="📱" judul={id ? 'Sensor miring / Gerak' : 'Motion Sensor'} status={p.izinSensor} diizinkan={p.izinkanSensor !== false}
                  onPilih={async (ok) => {
                    const s = await aturIzinKategori('sensor', ok);
                    await beritahu({ judul: id ? 'Izin Sensor' : 'Sensor Permission', isi: LABEL_IZIN[s] ?? s, emoji: '📱' });
                  }} />
                <BarisIzin emoji="🔔" judul={id ? 'Notifikasi & Lainnya' : 'Notifications & Other'} status={p.izinNotifikasi} diizinkan={p.izinkanNotifikasi !== false}
                  onPilih={async (ok) => {
                    const s = await aturIzinKategori('notifikasi', ok);
                    await beritahu({ judul: id ? 'Izin Notifikasi' : 'Notification Permission', isi: LABEL_IZIN[s] ?? s, emoji: '🔔' });
                  }} />
              </div>
            )}
          </div>
        )}

        {tab === 'suara' && (
          <div className="flex flex-col gap-4 rounded-2xl border-4 border-[#1A1033] bg-white p-4 text-[#1A1033] shadow-[5px_5px_0_#1A1033]">
            <BarisVolume judul="Master Volume" nilai={p.masterVolume ?? 1} onUbah={(v) => set({ masterVolume: v })} emoji="🔊" />
            <BarisVolume judul="Music Volume" nilai={p.musikVolume ?? 0.6} onUbah={(v) => set({ musikVolume: v })} emoji="🎵" />
            <BarisVolume judul="Sound Effect Volume" nilai={p.sfxVolume ?? 1} onUbah={(v) => set({ sfxVolume: v })} emoji="✨" />
            <BarisVolume judul="Voice / Speech Volume" nilai={p.voiceVolume ?? 1} onUbah={(v) => set({ voiceVolume: v })} emoji="🗣️" />
            <p className="text-xs font-bold opacity-70">Master mengatur semua volume. Turunkan ke 0 untuk bisu total.</p>
          </div>
        )}

        {tab === 'tampilan' && (
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl border-4 border-[#1A1033] bg-white p-4 text-[#1A1033] shadow-[5px_5px_0_#1A1033]">
              <p className="mb-3 text-base font-black">🎨 {id ? 'Tema' : 'Theme'}</p>
              <div className="grid grid-cols-3 gap-2">
                {TEMA_PILIHAN.map((t) => (
                  <button key={t.id} onClick={() => set({ tema: t.id })} aria-pressed={p.tema === t.id}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border-4 border-[#1A1033] px-2 py-3 transition ${p.tema === t.id ? 'bg-[#FFE14D] shadow-[3px_3px_0_#1A1033]' : 'bg-[#FFF8E7]'}`}>
                    <span className="h-8 w-8 rounded-full border-2 border-[#1A1033]" style={{ background: t.warna }} />
                    <span className="text-xs font-black">{t.nama}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border-4 border-[#1A1033] bg-white p-4 text-[#1A1033] shadow-[5px_5px_0_#1A1033]">
              <p className="mb-3 text-base font-black">🌐 {id ? 'Bahasa' : 'Language'}</p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'id', nama: 'Bahasa Indonesia' }, { id: 'en', nama: 'English' },
                ].map((b) => (
                  <button key={b.id} onClick={() => set({ bahasa: b.id })} aria-pressed={p.bahasa === b.id}
                    className={`min-h-[48px] rounded-xl border-4 border-[#1A1033] px-3 text-sm font-black transition ${p.bahasa === b.id ? 'bg-[#5B2EFF] text-white shadow-[3px_3px_0_#1A1033]' : 'bg-[#FFF8E7] text-[#1A1033]'}`}>{b.nama}</button>
                ))}
              </div>
              <p className="mt-2.5 text-xs font-bold opacity-70">Bahasa mengubah teks UI & suara bacakan (TTS).</p>
            </div>
          </div>
        )}

        {tab === 'tentang' && (
          <div className="flex flex-col gap-4 rounded-2xl border-4 border-[#1A1033] bg-white p-5 text-center text-[#1A1033] shadow-[5px_5px_0_#1A1033]">
            <div className="text-6xl">🎲</div>
            <h3 className="text-3xl font-black">Unpic<span className="text-[#5B2EFF]">He</span></h3>
            <p className="text-sm font-bold opacity-80">Aplikasi party game seru buat rame-rame.</p>
            <div className="rounded-2xl border-4 border-[#1A1033] bg-[#5B2EFF] p-4 text-white shadow-[4px_4px_0_#1A1033]">
              <p className="text-xs font-black uppercase opacity-90">Credit</p>
              <p className="mt-1 text-lg font-black">zelwit like x VowViwEntertainment</p>
            </div>
            <p className="text-sm font-bold">Versi: <span className="font-black">{p.versi}</span></p>
            <p className="text-xs font-bold opacity-70">Dibuat dengan ❤️ untuk pesta game bersama teman.</p>
          </div>
        )}
      </div>
    </div>
  );
}

