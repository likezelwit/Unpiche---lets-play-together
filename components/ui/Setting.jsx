'use client';
// components/ui/Setting.jsx — Panel pengaturan global: perizinan (kamera/mikrofon/sensor/notif),
// volume (master/musik/sfx/voice), kredit (zelwit like x VowViwEntertainment), versi, tema, bahasa.
import { useEffect, useState } from 'react';
import { ref, push } from 'firebase/database';
import { ambilFirebase } from '@/lib/firebase';
import { tulisPengaturan, WARNA_TEMA } from '@/lib/pengaturan.js';
import { aturIzinKategori, cekIzinSemua, usePengaturan } from '@/hooks/useIzin';
import { usePopUp } from './index';
import { PWAInstallButton, StatusKoneksiChip } from './PWAStatus';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { BookOpen } from 'lucide-react';
import { getar, putarSuara } from '@/lib/efek';
import { toggleMusikLatar } from '@/lib/musik';
import { bukaTutorialPemula } from './TutorialPemula';

const KUNCI_LAPORAN = 'unpiche_laporan_masukan_v1';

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
        <button onClick={() => { putarSuara('switchOn', { volume: 0.7 }); onPilih(true); }} disabled={status === 'tidakAda'}
          className={`min-h-[42px] rounded-xl border-2 border-[#1A1033] px-2 text-xs font-black transition ${diizinkan && status === 'diberikan' ? 'bg-[#2EE6A6] text-[#1A1033] shadow-[2px_2px_0_#1A1033]' : 'bg-[#FFF8E7] text-[#1A1033] opacity-80'} disabled:opacity-40`}>
          ✅ Diizinkan
        </button>
        <button onClick={() => { putarSuara('switchOff', { volume: 0.7 }); onPilih(false); }}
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
  const { isOnline, swSiap, isMedianApp } = useOnlineStatus();
  const [tab, setTab] = useState('izin'); // izin | suara | tampilan | lapor | tentang
  const [bukaKategoriIzin, setBukaKategoriIzin] = useState(true);

  // State laporan bug & saran
  const [tipeLapor, setTipeLapor] = useState('bug'); // bug | saran
  const [bagianLapor, setBagianLapor] = useState('Umum / Tampilan');
  const [pesanLapor, setPesanLapor] = useState('');
  const [riwayatLapor, setRiwayatLapor] = useState([]);
  const [sedangKirim, setSedangKirim] = useState(false);

  useEffect(() => {
    if (buka) {
      putarSuara('cassetteOpen', { volume: 0.7 });
      cekIzinSemua().catch(() => {});
      try {
        const raw = JSON.parse(localStorage.getItem(KUNCI_LAPORAN) || '[]');
        if (Array.isArray(raw)) setRiwayatLapor(raw);
      } catch {}
    }
  }, [buka]);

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

  async function kirimMasukan(e) {
    e.preventDefault();
    const isi = pesanLapor.trim();
    if (isi.length < 5) {
      await beritahu({ judul: id ? 'Pesan terlalu singkat' : 'Message too short', isi: id ? 'Jelaskan minimal 5 huruf agar mudah dipahami.' : 'Please write at least 5 characters.', emoji: '✍️' });
      return;
    }
    setSedangKirim(true);
    const entry = {
      id: `lap_${Date.now()}`,
      tipe: tipeLapor,
      bagian: bagianLapor,
      pesan: isi.slice(0, 800),
      versi: p.versi,
      t: Date.now(),
      terkirimServer: false,
    };
    try {
      const { db } = ambilFirebase();
      await push(ref(db, 'masukan'), { ...entry, ua: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 120) : '' });
      entry.terkirimServer = true;
    } catch {}
    const baru = [entry, ...riwayatLapor].slice(0, 20);
    setRiwayatLapor(baru);
    try { localStorage.setItem(KUNCI_LAPORAN, JSON.stringify(baru)); } catch {}
    setPesanLapor('');
    setSedangKirim(false);
    putarSuara('takeClose', { volume: 0.75 });
    await beritahu({
      judul: tipeLapor === 'bug' ? 'Laporan bug tercatat!' : 'Saran fitur tercatat!',
      isi: entry.terkirimServer
        ? 'Terima kasih! Masukanmu sudah terkirim & disimpan di riwayat.'
        : 'Masukanmu sudah disimpan di riwayat perangkat ini. Kamu juga bisa menyalin teksnya untuk dikirim langsung.',
      emoji: tipeLapor === 'bug' ? '🐛' : '💡',
    });
  }

  return (
    <div style={{ background: tema.latar, color: tema.teks }} className="fixed inset-0 z-[110] flex flex-col overflow-y-auto">
      <header className="mx-auto flex w-full max-w-md items-center justify-between gap-2 px-5 pb-3 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <h2 className="text-3xl font-black tracking-tight">⚙️ {id ? 'Pengaturan' : 'Settings'}</h2>
        <button onClick={() => { putarSuara('cassetteClose', { volume: 0.7 }); onTutup?.(); }} aria-label="Tutup pengaturan"
          className="grid min-h-[48px] min-w-[48px] place-items-center rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-3 text-lg font-black text-white shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]">✕</button>
      </header>

      <nav className="mx-auto grid w-full max-w-md grid-cols-5 gap-1.5 px-5 pb-4">
        {[
          { id: 'izin', nama: id ? 'Izin' : 'Perms' },
          { id: 'suara', nama: id ? 'Suara' : 'Audio' },
          { id: 'tampilan', nama: id ? 'Tema' : 'Theme' },
          { id: 'lapor', nama: id ? 'Lapor' : 'Report' },
          { id: 'tentang', nama: id ? 'Tentang' : 'About' },
        ].map((t) => (
          <button key={t.id} onClick={() => { putarSuara('panelTap', { volume: 0.65 }); setTab(t.id); }} aria-pressed={tab === t.id}
            className={`min-h-[44px] rounded-xl border-4 border-[#1A1033] px-1 text-[11px] font-black transition active:translate-y-[2px] sm:text-xs ${tab === t.id ? 'bg-[#5B2EFF] text-white shadow-[3px_3px_0_#1A1033]' : 'bg-white text-[#1A1033]'}`}>{t.nama}</button>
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
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-4 rounded-2xl border-4 border-[#1A1033] bg-white p-4 text-[#1A1033] shadow-[5px_5px_0_#1A1033]">
              <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#1A1033] bg-[#FFF8E7] p-3">
                <div className="min-w-0">
                  <p className="text-sm font-black">🎧 {id ? 'Musik Latar Lo-Fi' : 'Lo-Fi Background Music'}</p>
                  <p className="text-xs font-bold opacity-70">{id ? 'Alunan santai & menenangkan sepanjang permainan.' : 'Calming lo-fi track throughout gameplay.'}</p>
                </div>
                <button
                  type="button"
                  onClick={() => { getar(15, 'impactLight'); putarSuara('panelTap1', { volume: 0.6 }); toggleMusikLatar(); }}
                  aria-pressed={p.musikAktif !== false}
                  className={`min-h-[42px] shrink-0 rounded-xl border-2 border-[#1A1033] px-3.5 text-xs font-black transition active:translate-y-[1px] ${p.musikAktif !== false ? 'bg-[#2EE6A6] text-[#1A1033] shadow-[2px_2px_0_#1A1033]' : 'bg-white text-[#1A1033]'}`}
                >
                  {p.musikAktif !== false ? '🎵 Aktif' : '🔇 Mati'}
                </button>
              </div>
              <BarisVolume judul="Master Volume" nilai={p.masterVolume ?? 1} onUbah={(v) => set({ masterVolume: v })} emoji="🔊" />
              <BarisVolume judul="Music Volume (Lo-Fi)" nilai={p.musikVolume ?? 0.6} onUbah={(v) => set({ musikVolume: v })} emoji="🎵" />
              <BarisVolume judul="Sound Effect Volume" nilai={p.sfxVolume ?? 1} onUbah={(v) => set({ sfxVolume: v })} emoji="✨" />
              <BarisVolume judul="Voice / Speech Volume" nilai={p.voiceVolume ?? 1} onUbah={(v) => set({ voiceVolume: v })} emoji="🗣️" />
              <p className="text-xs font-bold opacity-70">Master mengatur semua volume. Turunkan ke 0 untuk bisu total.</p>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border-4 border-[#1A1033] bg-white p-4 text-[#1A1033] shadow-[5px_5px_0_#1A1033]">
              <div className="min-w-0">
                <p className="text-sm font-black">📳 {id ? 'Getaran & Haptik Sentuh' : 'Haptic Vibration Feedback'}</p>
                <p className="text-xs font-bold opacity-70">{id ? 'Getar halus saat menekan tombol, kombo, dan menang.' : 'Tactile feedback on buttons, combos, and wins.'}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const baru = p.haptikAktif === false;
                  set({ haptikAktif: baru });
                  putarSuara(baru ? 'switchOn' : 'switchOff', { volume: 0.65 });
                  if (baru) getar(30, 'impactMedium');
                }}
                aria-pressed={p.haptikAktif !== false}
                className={`min-h-[42px] shrink-0 rounded-xl border-2 border-[#1A1033] px-3.5 text-xs font-black transition active:translate-y-[1px] ${p.haptikAktif !== false ? 'bg-[#FFE14D] text-[#1A1033] shadow-[2px_2px_0_#1A1033]' : 'bg-white text-[#1A1033]'}`}
              >
                {p.haptikAktif !== false ? '📳 Aktif' : '🚫 Mati'}
              </button>
            </div>
          </div>
        )}

        {tab === 'tampilan' && (
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl border-4 border-[#1A1033] bg-white p-4 text-[#1A1033] shadow-[5px_5px_0_#1A1033]">
              <p className="mb-3 text-base font-black">🎨 {id ? 'Tema' : 'Theme'}</p>
              <div className="grid grid-cols-3 gap-2">
                {TEMA_PILIHAN.map((t) => (
                  <button key={t.id} onClick={() => { getar(12, 'impactLight'); putarSuara('panelTap1', { volume: 0.65 }); set({ tema: t.id }); }} aria-pressed={p.tema === t.id}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border-4 border-[#1A1033] px-2 py-3 transition ${p.tema === t.id ? 'bg-[#FFE14D] shadow-[3px_3px_0_#1A1033]' : 'bg-[#FFF8E7]'}`}>
                    <span className="h-8 w-8 rounded-full border-2 border-[#1A1033]" style={{ background: t.warna }} />
                    <span className="text-xs font-black">{t.nama}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border-4 border-[#1A1033] bg-white p-4 text-[#1A1033] shadow-[5px_5px_0_#1A1033]">
              <p className="mb-1 text-base font-black">⚡ {id ? 'Optimasi Animasi Grid' : 'Grid Animation Saver'}</p>
              <p className="mb-3 text-xs font-bold opacity-70">
                {id ? 'Hemat baterai & cegah lag di HP menengah dengan memakai poster statis pada daftar kartu beranda (pratinjau penuh tetap bergerak).' : 'Save battery on mid-range phones by using posters on the game grid.'}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'auto', nama: id ? '🤖 Otomatis' : 'Auto' },
                  { id: 'hemat', nama: id ? '🔋 Hemat' : 'Battery Saver' },
                  { id: 'penuh', nama: id ? '✨ Penuh' : 'Always On' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => { getar(12, 'impactLight'); putarSuara('panelTap1', { volume: 0.65 }); set({ hematAnimasi: opt.id }); }}
                    aria-pressed={(p.hematAnimasi || 'auto') === opt.id}
                    className={`min-h-[44px] rounded-xl border-4 border-[#1A1033] px-1.5 py-2 text-xs font-black transition ${(p.hematAnimasi || 'auto') === opt.id ? 'bg-[#2EE6A6] text-[#1A1033] shadow-[3px_3px_0_#1A1033]' : 'bg-[#FFF8E7] text-[#1A1033]'}`}
                  >
                    {opt.nama}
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
                  <button key={b.id} onClick={() => { getar(12, 'impactLight'); putarSuara('panelTap1', { volume: 0.65 }); set({ bahasa: b.id }); }} aria-pressed={p.bahasa === b.id}
                    className={`min-h-[48px] rounded-xl border-4 border-[#1A1033] px-3 text-sm font-black transition ${p.bahasa === b.id ? 'bg-[#5B2EFF] text-white shadow-[3px_3px_0_#1A1033]' : 'bg-[#FFF8E7] text-[#1A1033]'}`}>{b.nama}</button>
                ))}
              </div>
              <p className="mt-2.5 text-xs font-bold opacity-70">Bahasa mengubah teks UI & suara bacakan (TTS).</p>
            </div>
          </div>
        )}

        {tab === 'lapor' && (
          <div className="flex flex-col gap-4">
            <form onSubmit={kirimMasukan} className="flex flex-col gap-3 rounded-2xl border-4 border-[#1A1033] bg-white p-4 text-[#1A1033] shadow-[5px_5px_0_#1A1033]">
              <p className="text-base font-black">📮 {id ? 'Laporan Bug & Saran' : 'Bug Report & Suggestions'}</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { putarSuara('panelTap1', { volume: 0.6 }); setTipeLapor('bug'); }}
                  className={`min-h-[44px] rounded-xl border-4 border-[#1A1033] px-2 text-sm font-black transition ${tipeLapor === 'bug' ? 'bg-[#FF5CA8] text-white shadow-[3px_3px_0_#1A1033]' : 'bg-[#FFF8E7]'}`}
                >
                  🐛 Laporan Bug
                </button>
                <button
                  type="button"
                  onClick={() => { putarSuara('panelTap1', { volume: 0.6 }); setTipeLapor('saran'); }}
                  className={`min-h-[44px] rounded-xl border-4 border-[#1A1033] px-2 text-sm font-black transition ${tipeLapor === 'saran' ? 'bg-[#2EE6A6] text-[#1A1033] shadow-[3px_3px_0_#1A1033]' : 'bg-[#FFF8E7]'}`}
                >
                  💡 Saran Fitur
                </button>
              </div>

              <label className="flex flex-col gap-1 text-xs font-black">
                {tipeLapor === 'bug' ? 'Bagian yang bermasalah' : 'Kategori saran'}
                <select
                  value={bagianLapor}
                  onChange={(e) => setBagianLapor(e.target.value)}
                  className="min-h-[44px] rounded-xl border-2 border-[#1A1033] bg-[#FFF8E7] px-3 text-sm font-bold text-[#1A1033] outline-none"
                >
                  <option value="Umum / Tampilan">Umum / Tampilan</option>
                  <option value="Game Offline (1 HP)">Game Offline (1 HP)</option>
                  <option value="Game Online / Lobby">Game Online / Lobby</option>
                  <option value="Kamera / Mikrofon / Kanvas">Kamera / Mikrofon / Kanvas</option>
                  <option value="Ide Game Baru">Ide Game Baru</option>
                </select>
              </label>

              <label className="flex flex-col gap-1 text-xs font-black">
                {tipeLapor === 'bug' ? 'Jelaskan bug yang terjadi' : 'Tulis saran atau ide kamu'}
                <textarea
                  rows={4}
                  maxLength={800}
                  value={pesanLapor}
                  onChange={(e) => setPesanLapor(e.target.value)}
                  placeholder={tipeLapor === 'bug' ? 'Contoh: saat main Tebak Gambar, layar tidak...' : 'Contoh: tolong tambahkan fitur atau kategori baru...'}
                  className="rounded-xl border-4 border-[#1A1033] bg-[#FFF8E7] p-3 text-sm font-bold text-[#1A1033] outline-none focus-visible:ring-4 focus-visible:ring-[#5B2EFF]"
                />
              </label>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="submit"
                  disabled={sedangKirim}
                  className="min-h-[48px] rounded-xl border-4 border-[#1A1033] bg-[#5B2EFF] px-4 text-sm font-black text-white shadow-[3px_3px_0_#1A1033] active:translate-y-[1px] disabled:opacity-50"
                >
                  {sedangKirim ? 'Mengirim…' : '📨 Kirim Masukan'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const teks = `[${tipeLapor.toUpperCase()} - ${bagianLapor} (${p.versi})]\n${pesanLapor.trim() || '(Belum diisi)'}`;
                    try {
                      await navigator.clipboard.writeText(teks);
                      putarSuara('ding', { volume: 0.55 });
                      await beritahu({ judul: 'Teks disalin!', isi: 'Format laporan/saran sudah disalin ke clipboard.', emoji: '📋' });
                    } catch {}
                  }}
                  className="min-h-[48px] rounded-xl border-4 border-[#1A1033] bg-[#FFE14D] px-4 text-sm font-black text-[#1A1033] shadow-[3px_3px_0_#1A1033] active:translate-y-[1px]"
                >
                  📋 Salin Teks
                </button>
              </div>
            </form>

            {riwayatLapor.length > 0 && (
              <div className="flex flex-col gap-2 rounded-2xl border-4 border-[#1A1033] bg-white p-4 text-[#1A1033] shadow-[5px_5px_0_#1A1033]">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-black">🗂️ Riwayat Terkirim ({riwayatLapor.length})</p>
                  <button
                    type="button"
                    onClick={() => {
                      putarSuara('reset', { volume: 0.7 });
                      setRiwayatLapor([]);
                      try { localStorage.removeItem(KUNCI_LAPORAN); } catch {}
                    }}
                    className="text-xs font-black underline opacity-70"
                  >
                    Bersihkan
                  </button>
                </div>
                {riwayatLapor.map((item) => (
                  <div key={item.id} className="rounded-xl border-2 border-[#1A1033] bg-[#FFF8E7] p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2 font-black">
                      <span>{item.tipe === 'bug' ? '🐛 Bug' : '💡 Saran'} · {item.bagian}</span>
                      <span className="rounded-full border border-[#1A1033] bg-white px-2 py-0.5 text-[10px]">
                        {item.terkirimServer ? '✅ Terkirim' : '💾 Tersimpan'}
                      </span>
                    </div>
                    <p className="mt-1 font-bold">{item.pesan}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'tentang' && (
          <div className="flex flex-col gap-4 rounded-2xl border-4 border-[#1A1033] bg-white p-5 text-center text-[#1A1033] shadow-[5px_5px_0_#1A1033]">
            <div className="text-6xl">🎲</div>
            <h3 className="text-3xl font-black">Unpic<span className="text-[#5B2EFF]">He</span></h3>
            <p className="text-sm font-bold opacity-80">Aplikasi party game seru buat rame-rame — Mode 1 HP offline & mabar online.</p>
            <StatusKoneksiChip isOnline={isOnline} swSiap={swSiap} isMedianApp={isMedianApp} />
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => {
                getar(12, 'impactLight');
                putarSuara('panelTap1', { volume: 0.65 });
                onTutup?.();
                setTimeout(() => bukaTutorialPemula(), 120);
              }}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl border-4 border-[#1A1033] bg-[#FFE14D] px-4 py-2 text-sm font-black text-[#1A1033] shadow-[4px_4px_0_#1A1033] active:translate-y-[2px]"
            >
              <BookOpen className="h-4 w-4" />
              <span>{id ? 'Buka Tutorial Pemula' : 'Open Beginner Guide'}</span>
            </button>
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

