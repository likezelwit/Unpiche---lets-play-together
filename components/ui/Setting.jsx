'use client';
// components/ui/Setting.jsx — Panel pengaturan global modern: perizinan, volume & Lo-Fi, tema, bahasa, laporan bug, & kredit.
import { useEffect, useState } from 'react';
import { ref, push } from 'firebase/database';
import { BookOpen, X } from 'lucide-react';
import { ambilFirebase } from '@/lib/firebase';
import { tulisPengaturan, WARNA_TEMA } from '@/lib/pengaturan.js';
import { aturIzinKategori, cekIzinSemua, usePengaturan } from '@/hooks/useIzin';
import { usePopUp } from './index';
import BrandLogo from './BrandLogo';
import { StatusKoneksiChip } from './PWAStatus';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { getar, putarSuara } from '@/lib/efek';
import { toggleMusikLatar } from '@/lib/musik';
import { bukaTutorialPemula } from './TutorialPemula';

const KUNCI_LAPORAN = 'unpiche_laporan_masukan_v1';

const LABEL_IZIN = { belum: '⏳ Belum diminta', diberikan: '✅ Diizinkan', ditolak: '❌ Tidak diizinkan', tidakAda: '— Tidak tersedia' };
const TEMA_PILIHAN = [
  { id: 'ungu', nama: 'Biru Modern', warna: '#2563EB' },
  { id: 'gelap', nama: 'Gelap', warna: '#0F172A' },
  { id: 'terang', nama: 'Putih Bersih', warna: '#FFFFFF' },
];

function BarisIzin({ judul, status, diizinkan, onPilih, emoji }) {
  return (
    <div className="flex flex-col gap-2.5 rounded-3xl border border-slate-200/80 bg-white p-4 text-slate-900 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-slate-100 text-xl">{emoji}</span>
          <div className="min-w-0">
            <p className="text-sm font-extrabold">{judul}</p>
            <p className="truncate text-xs font-semibold text-slate-500">{LABEL_IZIN[status] ?? status}</p>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => { putarSuara('switchOn', { volume: 0.7 }); onPilih(true); }}
          disabled={status === 'tidakAda'}
          className={`min-h-[40px] rounded-xl px-2 text-xs font-extrabold transition ${
            diizinkan && status === 'diberikan'
              ? 'bg-emerald-500 text-white shadow-sm'
              : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
          } disabled:opacity-40`}
        >
          ✅ Diizinkan
        </button>
        <button
          onClick={() => { putarSuara('switchOff', { volume: 0.7 }); onPilih(false); }}
          className={`min-h-[40px] rounded-xl px-2 text-xs font-extrabold transition ${
            !diizinkan || status === 'ditolak'
              ? 'bg-rose-500 text-white shadow-sm'
              : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
          }`}
        >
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
        <span className="text-sm font-bold text-slate-800">{emoji} {judul}</span>
        <span className="rounded-lg bg-blue-50 px-2 py-0.5 text-xs font-extrabold tabular-nums text-[#2563EB]">{Math.round(nilai * 100)}%</span>
      </div>
      <input
        type="range"
        min="0"
        max="1"
        step="0.05"
        value={nilai}
        onChange={(e) => onUbah(Number(e.target.value))}
        className="slider-warna w-full accent-[#2563EB]"
        aria-label={judul}
      />
    </div>
  );
}

export default function Setting({ buka, onTutup }) {
  const p = usePengaturan();
  const { beritahu } = usePopUp();
  const { isOnline, swSiap, isMedianApp } = useOnlineStatus();
  const [tab, setTab] = useState('izin');
  const [bukaKategoriIzin, setBukaKategoriIzin] = useState(true);

  const [tipeLapor, setTipeLapor] = useState('bug');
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
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between gap-2 px-5 pb-3 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">⚙️ {id ? 'Pengaturan' : 'Settings'}</h2>
        <button
          onClick={() => { putarSuara('cassetteClose', { volume: 0.7 }); onTutup?.(); }}
          aria-label="Tutup pengaturan"
          className="grid h-10 w-10 place-items-center rounded-full bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:bg-rose-500 hover:text-white active:scale-95"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      <nav className="mx-auto grid w-full max-w-2xl grid-cols-5 gap-1.5 px-5 pb-4">
        {[
          { id: 'izin', nama: id ? 'Izin' : 'Perms' },
          { id: 'suara', nama: id ? 'Suara' : 'Audio' },
          { id: 'tampilan', nama: id ? 'Tema' : 'Theme' },
          { id: 'lapor', nama: id ? 'Lapor' : 'Report' },
          { id: 'tentang', nama: id ? 'Tentang' : 'About' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => { putarSuara('panelTap', { volume: 0.65 }); setTab(t.id); }}
            aria-pressed={tab === t.id}
            className={`min-h-[42px] rounded-2xl px-1 text-xs font-extrabold transition active:scale-95 ${
              tab === t.id
                ? 'bg-[#2563EB] text-white shadow-md shadow-blue-500/25'
                : 'border border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.nama}
          </button>
        ))}
      </nav>

      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {tab === 'izin' && (
          <div className="flex flex-col gap-3">
            <button
              onClick={() => setBukaKategoriIzin((v) => !v)}
              aria-expanded={bukaKategoriIzin}
              className="flex min-h-[52px] items-center justify-between rounded-2xl bg-blue-50 px-4 py-3 text-left font-extrabold text-blue-950 transition hover:bg-blue-100"
            >
              <span>🔐 {id ? 'Perizinan Perangkat' : 'Device Permissions'}</span>
              <span className="text-xs font-bold text-[#2563EB]">{bukaKategoriIzin ? '▲ Tutup' : '▼ Buka'}</span>
            </button>

            {bukaKategoriIzin && (
              <div className="flex flex-col gap-3">
                <p className="text-xs font-semibold opacity-75 sm:text-sm">
                  {id ? 'Pilih kategori di bawah untuk mengizinkan atau tidak mengizinkan fitur:' : 'Choose categories below to allow or disallow permissions:'}
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
              </div>
            )}
          </div>
        )}

        {tab === 'suara' && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-4 text-slate-900 shadow-sm sm:p-5">
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 p-3.5">
                <div className="min-w-0">
                  <p className="text-sm font-extrabold">🎧 {id ? 'Musik Latar Lo-Fi' : 'Lo-Fi Background Music'}</p>
                  <p className="text-xs font-medium text-slate-500">{id ? 'Alunan santai & menenangkan sepanjang permainan.' : 'Calming lo-fi track throughout gameplay.'}</p>
                </div>
                <button
                  type="button"
                  onClick={() => { getar(15, 'impactLight'); putarSuara('panelTap1', { volume: 0.6 }); toggleMusikLatar(); }}
                  aria-pressed={p.musikAktif !== false}
                  className={`min-h-[40px] shrink-0 rounded-xl px-3.5 text-xs font-extrabold transition active:scale-95 ${
                    p.musikAktif !== false ? 'bg-emerald-500 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {p.musikAktif !== false ? '🎵 Aktif' : '🔇 Mati'}
                </button>
              </div>
              <BarisVolume judul="Master Volume" nilai={p.masterVolume ?? 1} onUbah={(v) => set({ masterVolume: v })} emoji="🔊" />
              <BarisVolume judul="Music Volume (Lo-Fi)" nilai={p.musikVolume ?? 0.6} onUbah={(v) => set({ musikVolume: v })} emoji="🎵" />
              <BarisVolume judul="Sound Effect Volume" nilai={p.sfxVolume ?? 1} onUbah={(v) => set({ sfxVolume: v })} emoji="✨" />
              <BarisVolume judul="Voice / Speech Volume" nilai={p.voiceVolume ?? 1} onUbah={(v) => set({ voiceVolume: v })} emoji="🗣️" />
              <p className="text-xs font-medium text-slate-400">Master mengatur semua volume. Turunkan ke 0 untuk bisu total.</p>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-3xl border border-slate-200/80 bg-white p-4 text-slate-900 shadow-sm sm:p-5">
              <div className="min-w-0">
                <p className="text-sm font-extrabold">📳 {id ? 'Getaran & Haptik Sentuh' : 'Haptic Vibration Feedback'}</p>
                <p className="text-xs font-medium text-slate-500">{id ? 'Getar halus saat menekan tombol, kombo, dan menang.' : 'Tactile feedback on buttons, combos, and wins.'}</p>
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
                className={`min-h-[40px] shrink-0 rounded-xl px-3.5 text-xs font-extrabold transition active:scale-95 ${
                  p.haptikAktif !== false ? 'bg-[#2563EB] text-white shadow-sm' : 'border border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                {p.haptikAktif !== false ? '📳 Aktif' : '🚫 Mati'}
              </button>
            </div>
          </div>
        )}

        {tab === 'tampilan' && (
          <div className="flex flex-col gap-4">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-4 text-slate-900 shadow-sm sm:p-5">
              <p className="mb-3 font-display text-base font-extrabold">🎨 {id ? 'Tema Aplikasi' : 'App Theme'}</p>
              <div className="grid grid-cols-3 gap-2.5">
                {TEMA_PILIHAN.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => { getar(12, 'impactLight'); putarSuara('panelTap1', { volume: 0.65 }); set({ tema: t.id }); }}
                    aria-pressed={p.tema === t.id}
                    className={`flex flex-col items-center gap-2 rounded-2xl border px-2 py-3 transition ${
                      p.tema === t.id ? 'border-[#2563EB] bg-blue-50 ring-2 ring-blue-500/20' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                    }`}
                  >
                    <span className="h-8 w-8 rounded-full border border-slate-300 shadow-sm" style={{ background: t.warna }} />
                    <span className="text-xs font-extrabold">{t.nama}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white p-4 text-slate-900 shadow-sm sm:p-5">
              <p className="mb-1 font-display text-base font-extrabold">⚡ {id ? 'Optimasi Animasi Grid' : 'Grid Animation Saver'}</p>
              <p className="mb-3 text-xs font-medium text-slate-500">
                {id ? 'Hemat baterai & cegah lag di HP menengah dengan memakai poster statis pada daftar kartu beranda.' : 'Save battery on mid-range phones by using posters on the game grid.'}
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
                    className={`min-h-[42px] rounded-2xl border px-2 py-2 text-xs font-extrabold transition ${
                      (p.hematAnimasi || 'auto') === opt.id ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-sm' : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    {opt.nama}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200/80 bg-white p-4 text-slate-900 shadow-sm sm:p-5">
              <p className="mb-3 font-display text-base font-extrabold">🌐 {id ? 'Bahasa' : 'Language'}</p>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { id: 'id', nama: 'Bahasa Indonesia' }, { id: 'en', nama: 'English' },
                ].map((b) => (
                  <button
                    key={b.id}
                    onClick={() => { getar(12, 'impactLight'); putarSuara('panelTap1', { volume: 0.65 }); set({ bahasa: b.id }); }}
                    aria-pressed={p.bahasa === b.id}
                    className={`min-h-[46px] rounded-2xl border px-3 text-sm font-extrabold transition ${
                      p.bahasa === b.id ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-sm' : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    {b.nama}
                  </button>
                ))}
              </div>
              <p className="mt-2.5 text-xs font-medium text-slate-400">Bahasa mengubah teks UI & suara bacakan (TTS).</p>
            </div>
          </div>
        )}

        {tab === 'lapor' && (
          <div className="flex flex-col gap-4">
            <form onSubmit={kirimMasukan} className="flex flex-col gap-3 rounded-3xl border border-slate-200/80 bg-white p-4 text-slate-900 shadow-sm sm:p-5">
              <p className="font-display text-base font-extrabold">📮 {id ? 'Laporan Bug & Saran' : 'Bug Report & Suggestions'}</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => { putarSuara('panelTap1', { volume: 0.6 }); setTipeLapor('bug'); }}
                  className={`min-h-[42px] rounded-2xl border px-2 text-sm font-extrabold transition ${
                    tipeLapor === 'bug' ? 'border-rose-500 bg-rose-500 text-white shadow-sm' : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  🐛 Laporan Bug
                </button>
                <button
                  type="button"
                  onClick={() => { putarSuara('panelTap1', { volume: 0.6 }); setTipeLapor('saran'); }}
                  className={`min-h-[42px] rounded-2xl border px-2 text-sm font-extrabold transition ${
                    tipeLapor === 'saran' ? 'border-emerald-500 bg-emerald-500 text-white shadow-sm' : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  💡 Saran Fitur
                </button>
              </div>

              <label className="flex flex-col gap-1 text-xs font-extrabold text-slate-600">
                {tipeLapor === 'bug' ? 'Bagian yang bermasalah' : 'Kategori saran'}
                <select
                  value={bagianLapor}
                  onChange={(e) => setBagianLapor(e.target.value)}
                  className="min-h-[44px] rounded-2xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold text-slate-900 outline-none focus:border-[#2563EB]"
                >
                  <option value="Umum / Tampilan">Umum / Tampilan</option>
                  <option value="Game Offline (1 HP)">Game Offline (1 HP)</option>
                  <option value="Game Online / Lobby">Game Online / Lobby</option>
                  <option value="Kamera / Mikrofon / Kanvas">Kamera / Mikrofon / Kanvas</option>
                  <option value="Ide Game Baru">Ide Game Baru</option>
                </select>
              </label>

              <label className="flex flex-col gap-1 text-xs font-extrabold text-slate-600">
                {tipeLapor === 'bug' ? 'Jelaskan bug yang terjadi' : 'Tulis saran atau ide kamu'}
                <textarea
                  rows={4}
                  maxLength={800}
                  value={pesanLapor}
                  onChange={(e) => setPesanLapor(e.target.value)}
                  placeholder={tipeLapor === 'bug' ? 'Contoh: saat main Tebak Gambar, layar tidak...' : 'Contoh: tolong tambahkan fitur atau kategori baru...'}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-900 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20"
                />
              </label>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="submit"
                  disabled={sedangKirim}
                  className="min-h-[46px] rounded-2xl bg-[#2563EB] px-4 text-sm font-extrabold text-white shadow-md transition active:scale-[0.98] disabled:opacity-50"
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
                  className="min-h-[46px] rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-extrabold text-slate-800 transition hover:bg-slate-100 active:scale-[0.98]"
                >
                  📋 Salin Teks
                </button>
              </div>
            </form>

            {riwayatLapor.length > 0 && (
              <div className="flex flex-col gap-2 rounded-3xl border border-slate-200/80 bg-white p-4 text-slate-900 shadow-sm">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-extrabold">🗂️ Riwayat Terkirim ({riwayatLapor.length})</p>
                  <button
                    type="button"
                    onClick={() => {
                      putarSuara('reset', { volume: 0.7 });
                      setRiwayatLapor([]);
                      try { localStorage.removeItem(KUNCI_LAPORAN); } catch {}
                    }}
                    className="text-xs font-extrabold text-rose-600 hover:underline"
                  >
                    Bersihkan
                  </button>
                </div>
                {riwayatLapor.map((item) => (
                  <div key={item.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2 font-extrabold">
                      <span>{item.tipe === 'bug' ? '🐛 Bug' : '💡 Saran'} · {item.bagian}</span>
                      <span className="rounded-lg bg-white px-2 py-0.5 text-[10px] text-slate-600 shadow-sm">
                        {item.terkirimServer ? '✅ Terkirim' : '💾 Tersimpan'}
                      </span>
                    </div>
                    <p className="mt-1 font-medium text-slate-700">{item.pesan}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'tentang' && (
          <div className="flex flex-col items-center gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 text-center text-slate-900 shadow-sm">
            <div className="grid h-16 w-16 place-items-center rounded-3xl bg-blue-50 text-4xl">🎲</div>
            <BrandLogo size="lg" />
            <p className="max-w-sm text-sm font-medium text-slate-600">
              Aplikasi party game seru buat rame-rame — Mode 1 HP offline &amp; mabar online.
            </p>
            <StatusKoneksiChip isOnline={isOnline} swSiap={swSiap} isMedianApp={isMedianApp} />
            <button
              type="button"
              onClick={() => {
                getar(12, 'impactLight');
                putarSuara('panelTap1', { volume: 0.65 });
                onTutup?.();
                setTimeout(() => bukaTutorialPemula(), 120);
              }}
              className="inline-flex min-h-[46px] w-full max-w-xs items-center justify-center gap-2 rounded-2xl bg-amber-400 px-4 py-2 text-sm font-extrabold text-slate-950 shadow-sm transition active:scale-[0.98]"
            >
              <BookOpen className="h-4 w-4" />
              <span>{id ? 'Buka Tutorial Pemula' : 'Open Beginner Guide'}</span>
            </button>
            <div className="w-full rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#3B82F6] p-4 text-white shadow-md">
              <p className="text-[11px] font-bold uppercase tracking-wider opacity-85">Credit</p>
              <p className="mt-1 font-display text-lg font-extrabold">zelwit like x VowViwEntertainment</p>
            </div>
            <p className="text-xs font-bold text-slate-500">Versi {p.versi} · Dibuat dengan ❤️ untuk pesta game bersama teman.</p>
          </div>
        )}
      </div>
    </div>
  );
}
