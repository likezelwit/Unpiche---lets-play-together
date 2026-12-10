'use client';
// components/ui/Setting.jsx — Panel pengaturan global vertikal murni:
// Bahasa (22 negara), Tema (Default/Gelap), Suara, Efek Suara, Efek Visual, Optimasi Animasi Grid, Bacakan Pertanyaan,
// Perizinan (Mikrofon, Kamera, Notifikasi; Sensor Gerak aktif default), serta Umum (Berikan Masukan + Kredit).
import { useEffect, useState } from 'react';
import { ref, push } from 'firebase/database';
import {
  Bell, Camera, Check, ChevronDown, ChevronUp, Globe,
  MessageSquare, Mic, Palette, Sparkles, Volume2, VolumeX, Zap, X,
} from 'lucide-react';
import { ambilFirebase } from '@/lib/firebase';
import { tulisPengaturan, WARNA_TEMA } from '@/lib/pengaturan.js';
import { DAFTAR_BAHASA, ambilInfoBahasa, teksUI } from '@/lib/bahasa.js';
import { aturIzinKategori, cekIzinSemua, usePengaturan } from '@/hooks/useIzin';
import { usePopUp } from './index';
import { getar, harusHematAnimasi, hentiSemuaSuara, putarSuara } from '@/lib/efek';
import { hentiMusikLatar, mulaiMusikLatar } from '@/lib/musik';

const KUNCI_LAPORAN = 'unpiche_laporan_masukan_v1';

function SaklarVertikal({ judul, ikon, aktif, onToggle, labelOn = 'ON', labelOff = 'OFF', kartuKelas = '' }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={aktif}
      className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left shadow-sm transition active:scale-[0.99] ${kartuKelas}`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-[#2563EB]">
          {ikon}
        </span>
        <span className="font-display truncate text-base font-extrabold">{judul}</span>
      </div>
      <span
        className={`inline-flex min-w-[68px] shrink-0 items-center justify-center rounded-full px-3.5 py-1.5 text-xs font-black tracking-wide transition ${
          aktif
            ? 'bg-emerald-500 text-white shadow-sm'
            : 'bg-slate-200 text-slate-600'
        }`}
      >
        {aktif ? labelOn : labelOff}
      </span>
    </button>
  );
}

export default function Setting({ buka, onTutup }) {
  const p = usePengaturan();
  const { beritahu } = usePopUp();

  const [bukaBahasa, setBukaBahasa] = useState(false);
  const [bukaTema, setBukaTema] = useState(false);
  const [bukaMasukan, setBukaMasukan] = useState(false);

  const [tipeLapor, setTipeLapor] = useState('bug');
  const [bagianLapor, setBagianLapor] = useState('Umum / Tampilan');
  const [pesanLapor, setPesanLapor] = useState('');
  const [riwayatLapor, setRiwayatLapor] = useState([]);
  const [sedangKirim, setSedangKirim] = useState(false);

  useEffect(() => {
    if (!buka) return;
    putarSuara('cassetteOpen', { volume: 0.7 });
    cekIzinSemua().catch(() => {});
    try {
      const raw = JSON.parse(localStorage.getItem(KUNCI_LAPORAN) || '[]');
      if (Array.isArray(raw)) setRiwayatLapor(raw);
    } catch {}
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
  const infoBahasa = ambilInfoBahasa(p.bahasa);
  const t = teksUI(p.bahasa);
  const tema = WARNA_TEMA[p.tema] || WARNA_TEMA.ungu;
  const gelap = p.tema === 'gelap';
  const kartuKelas = gelap
    ? 'border-slate-700 bg-slate-800 text-slate-50'
    : 'border-slate-200/80 bg-white text-slate-900';

  const suaraOn = (p.masterVolume ?? 1) > 0;
  const efekSuaraOn = (p.sfxVolume ?? 1) > 0;
  const efekVisualOn = p.efekVisualAktif !== false;
  const optimasiGridOn = p.hematAnimasi === 'hemat' || (p.hematAnimasi !== 'penuh' && harusHematAnimasi({ ...p, efekVisualAktif: true }));
  const bacakanOn = p.bacakanPertanyaan !== false;

  const mikrofonOn = p.izinkanMikrofon !== false && p.izinMikrofon === 'diberikan';
  const kameraOn = p.izinkanKamera !== false && p.izinKamera === 'diberikan';
  const notifikasiOn = p.izinkanNotifikasi !== false && p.izinNotifikasi === 'diberikan';

  const daftarTema = [
    { id: 'ungu', nama: t.temaDefault, warna: '#2563EB' },
    { id: 'gelap', nama: t.temaGelap, warna: '#0F172A' },
  ];
  const temaAktifMeta = daftarTema.find((item) => item.id === (p.tema === 'gelap' ? 'gelap' : 'ungu')) || daftarTema[0];

  const toggleSuara = () => {
    const baruOn = !suaraOn;
    getar(12, 'impactLight');
    if (baruOn) {
      set({ masterVolume: 1, voiceVolume: 1, musikAktif: true });
      mulaiMusikLatar();
      putarSuara('switchOn', { volume: 0.7 });
    } else {
      hentiSemuaSuara();
      hentiMusikLatar();
      try { window.speechSynthesis?.cancel?.(); } catch {}
      set({ masterVolume: 0, musikAktif: false });
    }
  };

  const toggleEfekSuara = () => {
    const baruOn = !efekSuaraOn;
    getar(12, 'impactLight');
    set({ sfxVolume: baruOn ? 1 : 0 });
    if (baruOn) putarSuara('switchOn', { volume: 0.7 });
  };

  const toggleEfekVisual = () => {
    const baruOn = !efekVisualOn;
    getar(12, 'impactLight');
    putarSuara(baruOn ? 'switchOn' : 'switchOff', { volume: 0.65 });
    set({ efekVisualAktif: baruOn });
  };

  const toggleOptimasiGrid = () => {
    const baruOn = !optimasiGridOn;
    getar(12, 'impactLight');
    putarSuara(baruOn ? 'switchOn' : 'switchOff', { volume: 0.65 });
    set({ hematAnimasi: baruOn ? 'hemat' : 'penuh' });
  };

  const toggleBacakan = () => {
    const baruOn = !bacakanOn;
    getar(12, 'impactLight');
    putarSuara(baruOn ? 'switchOn' : 'switchOff', { volume: 0.65 });
    if (!baruOn) {
      try { window.speechSynthesis?.cancel?.(); } catch {}
    }
    set({ bacakanPertanyaan: baruOn });
  };

  const toggleIzin = async (kategori, sedangOn, judulLabel, emoji) => {
    const targetOn = !sedangOn;
    getar(12, 'impactLight');
    const status = await aturIzinKategori(kategori, targetOn);
    putarSuara(status === 'diberikan' ? 'switchOn' : 'switchOff', { volume: 0.65 });
    if (targetOn && status !== 'diberikan') {
      await beritahu({
        judul: judulLabel,
        isi: status === 'tidakAda'
          ? 'Fitur ini tidak tersedia di perangkat atau browser ini.'
          : 'Izin belum diberikan oleh browser. Aktifkan izin melalui pengaturan situs browser.',
        emoji,
      });
    }
  };

  async function kirimMasukan(e) {
    e.preventDefault();
    const isi = pesanLapor.trim();
    if (isi.length < 5) {
      await beritahu({ judul: t.pesanSingkatJudul, isi: t.pesanSingkatIsi, emoji: '✍️' });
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
        : 'Masukanmu sudah disimpan di riwayat perangkat ini.',
      emoji: tipeLapor === 'bug' ? '🐛' : '💡',
    });
  }

  return (
    <div
      dir={infoBahasa.rtl ? 'rtl' : 'ltr'}
      style={{ background: tema.latar, color: tema.teks }}
      className="fixed inset-0 z-[110] flex flex-col overflow-y-auto"
    >
      <header className="mx-auto flex w-full max-w-xl items-center justify-between gap-2 px-5 pb-3 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">⚙️ {t.pengaturan}</h2>
        <button
          type="button"
          onClick={() => { putarSuara('cassetteClose', { volume: 0.7 }); onTutup?.(); }}
          aria-label="Tutup pengaturan"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:bg-rose-500 hover:text-white active:scale-95"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      <div className="mx-auto flex w-full max-w-xl flex-col gap-3 px-5 pb-[max(2rem,env(safe-area-inset-bottom))]">
        {/* 1. Bahasa (22 bahasa vertikal dengan ikon bendera + nama asli negara tersebut) */}
        <div className={`flex flex-col overflow-hidden rounded-2xl border shadow-sm ${kartuKelas}`}>
          <button
            type="button"
            onClick={() => { getar(10, 'impactLight'); putarSuara('panelTap1', { volume: 0.6 }); setBukaBahasa((v) => !v); }}
            aria-expanded={bukaBahasa}
            className="flex w-full items-center justify-between gap-3 p-4 text-left transition active:scale-[0.99]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-[#2563EB]">
                <Globe className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-base font-extrabold">{t.bahasa}</p>
                <p className={`mt-0.5 flex items-center gap-1.5 text-xs font-bold ${gelap ? 'text-slate-300' : 'text-slate-500'}`}>
                  <span className="text-base leading-none" aria-hidden="true">{infoBahasa.bendera}</span>
                  <span>{infoBahasa.nama}</span>
                </p>
              </div>
            </div>
            {bukaBahasa ? <ChevronUp className="h-5 w-5 shrink-0 opacity-70" /> : <ChevronDown className="h-5 w-5 shrink-0 opacity-70" />}
          </button>

          {bukaBahasa && (
            <div className={`flex flex-col gap-1.5 border-t p-3 ${gelap ? 'border-slate-700 bg-slate-900/40' : 'border-slate-100 bg-slate-50/70'}`}>
              {DAFTAR_BAHASA.map((b) => {
                const terpilih = (p.bahasa || 'id') === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    dir={b.rtl ? 'rtl' : 'ltr'}
                    onClick={() => {
                      getar(12, 'impactLight');
                      putarSuara('panelTap1', { volume: 0.65 });
                      set({ bahasa: b.id });
                      setBukaBahasa(false);
                    }}
                    aria-pressed={terpilih}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm font-extrabold transition active:scale-[0.99] ${
                      terpilih
                        ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-sm'
                        : gelap
                          ? 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
                          : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="text-xl leading-none" aria-hidden="true">{b.bendera}</span>
                      <span>{b.nama}</span>
                    </span>
                    {terpilih && <Check className="h-4 w-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 2. Tema: Default & Gelap (Vertikal) */}
        <div className={`flex flex-col overflow-hidden rounded-2xl border shadow-sm ${kartuKelas}`}>
          <button
            type="button"
            onClick={() => { getar(10, 'impactLight'); putarSuara('panelTap1', { volume: 0.6 }); setBukaTema((v) => !v); }}
            aria-expanded={bukaTema}
            className="flex w-full items-center justify-between gap-3 p-4 text-left transition active:scale-[0.99]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-[#2563EB]">
                <Palette className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="font-display text-base font-extrabold">{t.tema}</p>
                <p className={`mt-0.5 flex items-center gap-1.5 text-xs font-bold ${gelap ? 'text-slate-300' : 'text-slate-500'}`}>
                  <span className="inline-block h-3 w-3 rounded-full border border-slate-300" style={{ background: temaAktifMeta.warna }} />
                  <span>{temaAktifMeta.nama}</span>
                </p>
              </div>
            </div>
            {bukaTema ? <ChevronUp className="h-5 w-5 shrink-0 opacity-70" /> : <ChevronDown className="h-5 w-5 shrink-0 opacity-70" />}
          </button>

          {bukaTema && (
            <div className={`flex flex-col gap-1.5 border-t p-3 ${gelap ? 'border-slate-700 bg-slate-900/40' : 'border-slate-100 bg-slate-50/70'}`}>
              {daftarTema.map((item) => {
                const terpilih = temaAktifMeta.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      getar(12, 'impactLight');
                      putarSuara('panelTap1', { volume: 0.65 });
                      set({ tema: item.id });
                      setBukaTema(false);
                    }}
                    aria-pressed={terpilih}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm font-extrabold transition active:scale-[0.99] ${
                      terpilih
                        ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-sm'
                        : gelap
                          ? 'border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700'
                          : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="h-5 w-5 rounded-full border border-white/50 shadow-sm" style={{ background: item.warna }} />
                      <span>{item.nama}</span>
                    </span>
                    {terpilih && <Check className="h-4 w-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* 3. Suara On / Off */}
        <SaklarVertikal
          judul={t.suara}
          ikon={suaraOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          aktif={suaraOn}
          onToggle={toggleSuara}
          labelOn={t.on}
          labelOff={t.off}
          kartuKelas={kartuKelas}
        />

        {/* 4. Efek Suara (Sound Effect) On / Off */}
        <SaklarVertikal
          judul={t.efekSuara}
          ikon={<Volume2 className="h-5 w-5" />}
          aktif={efekSuaraOn}
          onToggle={toggleEfekSuara}
          labelOn={t.on}
          labelOff={t.off}
          kartuKelas={kartuKelas}
        />

        {/* 5. Efek Visual On / Off */}
        <SaklarVertikal
          judul={t.efekVisual}
          ikon={<Sparkles className="h-5 w-5" />}
          aktif={efekVisualOn}
          onToggle={toggleEfekVisual}
          labelOn={t.on}
          labelOff={t.off}
          kartuKelas={kartuKelas}
        />

        {/* 6. Optimasi Animasi Grid On / Off */}
        <SaklarVertikal
          judul={t.optimasiAnimasiGrid}
          ikon={<Zap className="h-5 w-5" />}
          aktif={optimasiGridOn}
          onToggle={toggleOptimasiGrid}
          labelOn={t.on}
          labelOff={t.off}
          kartuKelas={kartuKelas}
        />

        {/* 7. Bacakan Pertanyaan On / Off */}
        <SaklarVertikal
          judul={t.bacakanPertanyaan}
          ikon={<MessageSquare className="h-5 w-5" />}
          aktif={bacakanOn}
          onToggle={toggleBacakan}
          labelOn={t.on}
          labelOff={t.off}
          kartuKelas={kartuKelas}
        />

        {/* 8. Mikrofon, Kamera, Notifikasi On / Off (Sensor gerak aktif default & tidak ditampilkan) */}
        <SaklarVertikal
          judul={t.mikrofon}
          ikon={<Mic className="h-5 w-5" />}
          aktif={mikrofonOn}
          onToggle={() => toggleIzin('mikrofon', mikrofonOn, t.mikrofon, '🎙️')}
          labelOn={t.on}
          labelOff={t.off}
          kartuKelas={kartuKelas}
        />

        <SaklarVertikal
          judul={t.kamera}
          ikon={<Camera className="h-5 w-5" />}
          aktif={kameraOn}
          onToggle={() => toggleIzin('kamera', kameraOn, t.kamera, '📷')}
          labelOn={t.on}
          labelOff={t.off}
          kartuKelas={kartuKelas}
        />

        <SaklarVertikal
          judul={t.notifikasi}
          ikon={<Bell className="h-5 w-5" />}
          aktif={notifikasiOn}
          onToggle={() => toggleIzin('notifikasi', notifikasiOn, t.notifikasi, '🔔')}
          labelOn={t.on}
          labelOff={t.off}
          kartuKelas={kartuKelas}
        />

        {/* 9. Umum: Berikan Masukan + Kredit */}
        <div className="mt-2 flex flex-col gap-2.5">
          <p className={`px-1 text-xs font-extrabold uppercase tracking-wider ${gelap ? 'text-slate-400' : 'text-slate-500'}`}>
            {t.umum}
          </p>

          {/* Berikan Masukan (Vertikal) */}
          <div className={`flex flex-col overflow-hidden rounded-2xl border shadow-sm ${kartuKelas}`}>
            <button
              type="button"
              onClick={() => { getar(10, 'impactLight'); putarSuara('panelTap1', { volume: 0.6 }); setBukaMasukan((v) => !v); }}
              aria-expanded={bukaMasukan}
              className="flex w-full items-center justify-between gap-3 p-4 text-left transition active:scale-[0.99]"
            >
              <span className="font-display text-base font-extrabold">📮 {t.berikanMasukan}</span>
              {bukaMasukan ? <ChevronUp className="h-5 w-5 shrink-0 opacity-70" /> : <ChevronDown className="h-5 w-5 shrink-0 opacity-70" />}
            </button>

            {bukaMasukan && (
              <div className={`flex flex-col gap-3 border-t p-4 ${gelap ? 'border-slate-700' : 'border-slate-100'}`}>
                <form onSubmit={kirimMasukan} className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => { putarSuara('panelTap1', { volume: 0.6 }); setTipeLapor('bug'); }}
                    className={`min-h-[42px] w-full rounded-xl border px-3 text-left text-sm font-extrabold transition ${
                      tipeLapor === 'bug'
                        ? 'border-rose-500 bg-rose-500 text-white shadow-sm'
                        : gelap
                          ? 'border-slate-700 bg-slate-900 text-slate-200'
                          : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    🐛 {t.laporanBug}
                  </button>
                  <button
                    type="button"
                    onClick={() => { putarSuara('panelTap1', { volume: 0.6 }); setTipeLapor('saran'); }}
                    className={`min-h-[42px] w-full rounded-xl border px-3 text-left text-sm font-extrabold transition ${
                      tipeLapor === 'saran'
                        ? 'border-emerald-500 bg-emerald-500 text-white shadow-sm'
                        : gelap
                          ? 'border-slate-700 bg-slate-900 text-slate-200'
                          : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    💡 {t.saranFitur}
                  </button>

                  <label className="flex flex-col gap-1 text-xs font-extrabold opacity-80">
                    <span>{t.bagianMasukan}</span>
                    <select
                      value={bagianLapor}
                      onChange={(e) => setBagianLapor(e.target.value)}
                      className={`min-h-[44px] w-full rounded-xl border px-3 text-sm font-bold outline-none focus:border-[#2563EB] ${
                        gelap ? 'border-slate-700 bg-slate-900 text-white' : 'border-slate-200 bg-slate-50 text-slate-900'
                      }`}
                    >
                      <option value="Umum / Tampilan">Umum / Tampilan</option>
                      <option value="Game Offline (1 HP)">Game Offline (1 HP)</option>
                      <option value="Game Online / Lobby">Game Online / Lobby</option>
                      <option value="Kamera / Mikrofon / Kanvas">Kamera / Mikrofon / Kanvas</option>
                      <option value="Ide Game Baru">Ide Game Baru</option>
                    </select>
                  </label>

                  <label className="flex flex-col gap-1 text-xs font-extrabold opacity-80">
                    <span>{t.tulisPesan}</span>
                    <textarea
                      rows={4}
                      maxLength={800}
                      value={pesanLapor}
                      onChange={(e) => setPesanLapor(e.target.value)}
                      placeholder={t.placeholderMasukan}
                      className={`w-full rounded-xl border p-3 text-sm font-semibold outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20 ${
                        gelap ? 'border-slate-700 bg-slate-900 text-white' : 'border-slate-200 bg-slate-50 text-slate-900'
                      }`}
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={sedangKirim}
                    className="min-h-[46px] w-full rounded-xl bg-[#2563EB] px-4 text-sm font-extrabold text-white shadow-md transition active:scale-[0.98] disabled:opacity-50"
                  >
                    {sedangKirim ? t.mengirim : `📨 ${t.kirimMasukan}`}
                  </button>
                </form>

                {riwayatLapor.length > 0 && (
                  <div className="flex flex-col gap-2 pt-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-extrabold">🗂️ {t.riwayat} ({riwayatLapor.length})</p>
                      <button
                        type="button"
                        onClick={() => {
                          putarSuara('reset', { volume: 0.7 });
                          setRiwayatLapor([]);
                          try { localStorage.removeItem(KUNCI_LAPORAN); } catch {}
                        }}
                        className="text-xs font-extrabold text-rose-500 hover:underline"
                      >
                        {t.bersihkan}
                      </button>
                    </div>
                    {riwayatLapor.map((item) => (
                      <div key={item.id} className={`rounded-xl border p-2.5 text-xs ${gelap ? 'border-slate-700 bg-slate-900/50' : 'border-slate-100 bg-slate-50'}`}>
                        <p className="font-extrabold">
                          {item.tipe === 'bug' ? '🐛' : '💡'} {item.bagian} · {item.terkirimServer ? '✅' : '💾'}
                        </p>
                        <p className="mt-1 opacity-80">{item.pesan}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Kredit */}
          <div className={`flex flex-col gap-1 rounded-2xl border p-4 shadow-sm ${kartuKelas}`}>
            <p className="text-xs font-extrabold uppercase tracking-wider opacity-60">{t.kredit}</p>
            <p className="font-display text-base font-extrabold">zelwit like x VowViwEntertainment</p>
          </div>
        </div>
      </div>
    </div>
  );
}
