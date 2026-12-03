'use client';
// components/offline/ProfilPanel.jsx — Tab Profil lengkap: edit nama, foto/avatar, bio, gaya main, game favorit, UID & Teman, Poin, Memories, Pengaturan.
import { useEffect, useRef, useState } from 'react';
import {
  BookOpen, Camera, Check, ChevronRight, Copy, RotateCcw, Settings,
  Trash2, Trophy, UserPlus,
} from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { usePopUp } from '@/components/ui';
import MemoriesCard from '@/components/ui/MemoriesCard';
import { bukaTutorialPemula } from '@/components/ui/TutorialPemula';
import {
  AVATAR_PILIHAN, GAYA_MAIN_PILIHAN, WARNA_BANNER_PROFIL, tulisProfil, useProfil,
} from '@/lib/profil';
import { DAFTAR_OFFLINE } from './daftar';
import { getar, putarSuara } from '@/lib/efek';

function kompresFotoProfil(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File bukan gambar yang valid.'));
      img.onload = () => {
        const sisi = 180;
        const c = document.createElement('canvas');
        c.width = sisi;
        c.height = sisi;
        const ctx = c.getContext('2d');
        const min = Math.min(img.width, img.height);
        const sx = (img.width - min) / 2;
        const sy = (img.height - min) / 2;
        ctx.drawImage(img, sx, sy, min, min, 0, 0, sisi, sisi);
        resolve(c.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export default function ProfilPanel({ pemain, total, onResetTotal, onBukaSetting, gelap = false, kartuKelas = '' }) {
  const { tanya } = usePopUp();
  const { idPemain, teman, tambahTemanProfil, hapusTemanProfil } = usePermainan();
  const [profil] = useProfil();

  const [sedangEdit, setSedangEdit] = useState(false);
  const [nama, setNama] = useState(profil.nama || '');
  const [avatar, setAvatar] = useState(profil.avatar || '😎');
  const [foto, setFoto] = useState(profil.foto || '');
  const [bio, setBio] = useState(profil.bio || '');
  const [gayaMain, setGayaMain] = useState(profil.gayaMain || 'Santai');
  const [warnaBanner, setWarnaBanner] = useState(profil.warnaBanner || '#2563EB');
  const [gameFavorit, setGameFavorit] = useState(profil.gameFavorit || 'cari_barang');
  const [tersimpanMsg, setTersimpanMsg] = useState(false);
  const [salinUid, setSalinUid] = useState(false);

  const [uidTeman, setUidTeman] = useState('');
  const [namaTeman, setNamaTeman] = useState('');
  const [pesanTeman, setPesanTeman] = useState('');
  const inputFotoRef = useRef(null);

  useEffect(() => {
    setNama(profil.nama || '');
    setAvatar(profil.avatar || '😎');
    setFoto(profil.foto || '');
    setBio(profil.bio || '');
    setGayaMain(profil.gayaMain || 'Santai');
    setWarnaBanner(profil.warnaBanner || '#2563EB');
    setGameFavorit(profil.gameFavorit || 'cari_barang');
  }, [profil]);

  const adaTotal = pemain.some((p) => (total[p.id] || 0) > 0);
  const gameFavMeta = DAFTAR_OFFLINE.find((g) => g.id === (sedangEdit ? gameFavorit : profil.gameFavorit)) || DAFTAR_OFFLINE[0];

  const simpanPerubahan = (e) => {
    e?.preventDefault?.();
    tulisProfil({ nama, avatar, foto, bio, gayaMain, warnaBanner, gameFavorit });
    getar(16, 'impactMedium');
    putarSuara('ding', { volume: 0.75 });
    setSedangEdit(false);
    setTersimpanMsg(true);
    setTimeout(() => setTersimpanMsg(false), 2200);
  };

  async function pilihFileFoto(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const hasil = await kompresFotoProfil(f);
      setFoto(hasil);
      putarSuara('panelTap1', { volume: 0.6 });
    } catch {}
    e.target.value = '';
  }

  function handleTambahTeman(e) {
    e?.preventDefault?.();
    const res = tambahTemanProfil(uidTeman, namaTeman);
    if (!res.ok) { putarSuara('fart', { volume: 0.5 }); setPesanTeman(res.pesan); return; }
    putarSuara('plus', { volume: 0.7 });
    setUidTeman('');
    setNamaTeman('');
    setPesanTeman('Teman ditambahkan!');
    setTimeout(() => setPesanTeman(''), 2000);
  }

  return (
    <section aria-label="Profil dan Kenangan" className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Kolom Kiri: Kartu Profil Editable + UID Teman + Poin Malam Ini */}
      <div className="flex flex-col gap-4 lg:col-span-5">
        {/* Kartu Profil Utama */}
        <div className={`overflow-hidden rounded-3xl border ${kartuKelas}`}>
          <div
            style={{ background: sedangEdit ? warnaBanner : (profil.warnaBanner || '#2563EB') }}
            className="flex items-center justify-between px-5 pb-10 pt-5 text-white transition-colors"
          >
            <div className="min-w-0">
              <p className="text-xs font-bold text-white/80">Profil Pemain · Online &amp; Offline</p>
              <h1 className="font-display truncate text-xl font-extrabold">
                {(sedangEdit ? nama : profil.nama) || 'Pemain UnpicHe'}
              </h1>
            </div>
            <button
              type="button"
              onClick={() => {
                getar(10, 'impactLight');
                putarSuara('panelTap', { volume: 0.6 });
                setSedangEdit((v) => !v);
              }}
              className="rounded-full bg-white/20 px-3.5 py-1.5 text-xs font-extrabold text-white backdrop-blur-sm transition hover:bg-white/30"
            >
              {sedangEdit ? 'Batal' : 'Edit Profil'}
            </button>
          </div>

          <div className="px-5 pb-5">
            {/* Avatar / Foto Overlap */}
            <div className="-mt-8 flex items-end justify-between gap-3">
              <div className="relative">
                {(sedangEdit ? foto : profil.foto) ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={sedangEdit ? foto : profil.foto}
                    alt="Foto Profil"
                    className="h-20 w-20 rounded-3xl border-4 border-white bg-white object-cover shadow-md"
                  />
                ) : (
                  <div
                    style={{ background: sedangEdit ? warnaBanner : (profil.warnaBanner || '#2563EB') }}
                    className="grid h-20 w-20 place-items-center rounded-3xl border-4 border-white text-4xl text-white shadow-md"
                  >
                    {sedangEdit ? avatar : (profil.avatar || '😎')}
                  </div>
                )}
                {sedangEdit && (
                  <button
                    type="button"
                    onClick={() => inputFotoRef.current?.click()}
                    aria-label="Unggah foto profil"
                    title="Ganti foto profil"
                    className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full bg-slate-900 text-white shadow-md transition active:scale-95"
                  >
                    <Camera className="h-4 w-4" />
                  </button>
                )}
                <input ref={inputFotoRef} type="file" accept="image/*" className="hidden" onChange={pilihFileFoto} />
              </div>

              {tersimpanMsg && (
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-600">
                  <Check className="h-4 w-4" />
                  Profil tersimpan
                </span>
              )}
            </div>

            {!sedangEdit ? (
              <div className="mt-3 flex flex-col gap-3">
                <p className={`text-sm font-medium leading-relaxed ${gelap ? 'text-slate-300' : 'text-slate-600'}`}>
                  {profil.bio || 'Belum ada bio. Ketuk "Edit Profil" untuk menambahkan nama panggilan, foto, bio, dan gaya main untuk Mabar Online.'}
                </p>

                <div className={`flex flex-wrap items-center gap-2 text-xs font-bold ${gelap ? 'text-slate-400' : 'text-slate-500'}`}>
                  <span>Gaya: <strong className={gelap ? 'text-white' : 'text-slate-800'}>{profil.gayaMain || 'Santai'}</strong></span>
                  <span aria-hidden="true">·</span>
                  <span>Favorit: <strong className={gelap ? 'text-white' : 'text-slate-800'}>{gameFavMeta?.nama || 'Cari Barangnya!'}</strong></span>
                  <span aria-hidden="true">·</span>
                  <span>{teman.length} Teman</span>
                </div>

                {idPemain && (
                  <div className={`flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 ${gelap ? 'bg-slate-900/70' : 'bg-slate-50'}`}>
                    <div className="min-w-0">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">UID Mabar Online</span>
                      <code className="block truncate font-mono text-xs font-bold">{idPemain}</code>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        try {
                          navigator.clipboard?.writeText(idPemain);
                          putarSuara('ding', { volume: 0.65 });
                          setSalinUid(true);
                          setTimeout(() => setSalinUid(false), 1800);
                        } catch {}
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#2563EB] px-3 py-1.5 text-xs font-extrabold text-white active:scale-95"
                    >
                      {salinUid ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{salinUid ? 'Disalin' : 'Salin'}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={simpanPerubahan} className="mt-4 flex flex-col gap-3">
                <label className="flex flex-col gap-1 text-xs font-extrabold text-slate-500">
                  Nama Panggilan (dipakai saat Mabar Online)
                  <input
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    maxLength={16}
                    placeholder="Contoh: Budi Kece"
                    className={`rounded-2xl border px-3.5 py-2.5 text-sm font-bold outline-none focus:border-[#2563EB] ${
                      gelap ? 'border-slate-600 bg-slate-700 text-white' : 'border-slate-200 bg-slate-50 text-slate-900'
                    }`}
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs font-extrabold text-slate-500">
                  Bio Singkat
                  <textarea
                    rows={2}
                    maxLength={120}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tulis status atau motto bermainmu…"
                    className={`rounded-2xl border px-3.5 py-2 text-sm font-semibold outline-none focus:border-[#2563EB] ${
                      gelap ? 'border-slate-600 bg-slate-700 text-white' : 'border-slate-200 bg-slate-50 text-slate-900'
                    }`}
                  />
                </label>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-500">Avatar Mabar &amp; Foto</span>
                    {foto && (
                      <button type="button" onClick={() => setFoto('')} className="text-xs font-bold text-rose-500 hover:underline">
                        Hapus foto kustom
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {AVATAR_PILIHAN.map((av) => (
                      <button
                        key={av}
                        type="button"
                        onClick={() => { putarSuara('panelTap1', { volume: 0.5 }); setAvatar(av); }}
                        className={`grid h-9 w-9 place-items-center rounded-xl border text-lg transition ${
                          avatar === av ? 'border-[#2563EB] bg-blue-50 ring-2 ring-blue-500/20' : gelap ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        {av}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-extrabold text-slate-500">Warna Kartu Profil</span>
                  <div className="flex flex-wrap gap-2">
                    {WARNA_BANNER_PROFIL.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setWarnaBanner(w.id)}
                        style={{ background: w.id }}
                        aria-label={w.nama}
                        className={`h-8 w-8 rounded-full border-2 transition ${warnaBanner === w.id ? 'scale-110 border-slate-900 ring-2 ring-blue-400' : 'border-white'}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-extrabold text-slate-500">Gaya Main</span>
                  <div className="flex flex-wrap gap-1.5">
                    {GAYA_MAIN_PILIHAN.map((gm) => (
                      <button
                        key={gm}
                        type="button"
                        onClick={() => setGayaMain(gm)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                          gayaMain === gm ? 'border-[#2563EB] bg-[#2563EB] text-white' : gelap ? 'border-slate-700 bg-slate-900 text-slate-300' : 'border-slate-200 bg-slate-50 text-slate-700'
                        }`}
                      >
                        {gm}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex flex-col gap-1 text-xs font-extrabold text-slate-500">
                  Game Favorit
                  <select
                    value={gameFavorit}
                    onChange={(e) => setGameFavorit(e.target.value)}
                    className={`min-h-[42px] rounded-2xl border px-3 text-sm font-bold outline-none focus:border-[#2563EB] ${
                      gelap ? 'border-slate-600 bg-slate-700 text-white' : 'border-slate-200 bg-slate-50 text-slate-900'
                    }`}
                  >
                    {DAFTAR_OFFLINE.map((g) => (
                      <option key={g.id} value={g.id}>{g.nama}</option>
                    ))}
                  </select>
                </label>

                <button
                  type="submit"
                  className="mt-1 min-h-[46px] w-full rounded-2xl bg-[#2563EB] text-sm font-extrabold text-white shadow-md transition active:scale-[0.98]"
                >
                  Simpan Profil
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Kelola Teman Online */}
        <div className={`flex flex-col gap-3 rounded-3xl border p-4 sm:p-5 ${kartuKelas}`}>
          <div className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-[#2563EB]" />
            <h2 className="font-display text-base font-extrabold">Teman Online ({teman.length})</h2>
          </div>
          <form onSubmit={handleTambahTeman} className="flex flex-col gap-2">
            <div className="flex gap-2">
              <input
                value={uidTeman}
                onChange={(e) => setUidTeman(e.target.value)}
                placeholder="UID teman…"
                className={`min-w-0 flex-1 rounded-2xl border px-3 py-2 text-xs font-semibold outline-none focus:border-[#2563EB] ${
                  gelap ? 'border-slate-600 bg-slate-700 text-white' : 'border-slate-200 bg-slate-50 text-slate-900'
                }`}
              />
              <input
                value={namaTeman}
                onChange={(e) => setNamaTeman(e.target.value)}
                placeholder="Nama"
                maxLength={16}
                className={`w-28 rounded-2xl border px-3 py-2 text-xs font-semibold outline-none focus:border-[#2563EB] ${
                  gelap ? 'border-slate-600 bg-slate-700 text-white' : 'border-slate-200 bg-slate-50 text-slate-900'
                }`}
              />
            </div>
            <button type="submit" className="min-h-[38px] rounded-xl bg-emerald-500 px-3 text-xs font-extrabold text-white active:scale-95">
              Tambahkan Teman
            </button>
            {pesanTeman && <p className="text-xs font-bold text-emerald-600">{pesanTeman}</p>}
          </form>

          {teman.length > 0 && (
            <ul className="flex max-h-36 flex-col gap-1.5 overflow-y-auto">
              {teman.map((t) => (
                <li key={t.uid} className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 ${gelap ? 'border-slate-700 bg-slate-900/60' : 'border-slate-100 bg-slate-50'}`}>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold">{t.nama}</p>
                    <p className="truncate font-mono text-[10px] opacity-60">{t.uid}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => { putarSuara('remove', { volume: 0.65 }); hapusTemanProfil(t.uid); }}
                    aria-label={`Hapus ${t.nama}`}
                    className="grid h-7 w-7 place-items-center rounded-lg bg-rose-100 text-rose-600 hover:bg-rose-500 hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Poin Malam Ini */}
        <div className={`flex flex-col gap-3 rounded-3xl border p-4 sm:p-5 ${kartuKelas}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-amber-100 text-amber-500">
                <Trophy className="h-4 w-4" />
              </span>
              <h2 className="font-display text-base font-extrabold">Poin Malam Ini</h2>
            </div>
            {adaTotal && (
              <button
                type="button"
                onClick={async () => {
                  const ya = await tanya({ judul: 'Reset poin malam ini?', isi: 'Semua poin kumulatif akan kembali ke 0.', emoji: '♻️' });
                  if (ya) onResetTotal();
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            )}
          </div>

          {adaTotal ? (
            <div className="flex flex-col gap-2">
              {[...pemain]
                .sort((a, b) => (total[b.id] || 0) - (total[a.id] || 0))
                .map((p, idx) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 ${
                      idx === 0
                        ? 'border-amber-200 bg-amber-50 text-slate-900'
                        : gelap
                          ? 'border-slate-700 bg-slate-900/60'
                          : 'border-slate-100 bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-5 text-center text-sm font-extrabold">{idx === 0 ? '👑' : `${idx + 1}.`}</span>
                      <span className="text-xl">{p.avatar}</span>
                      <span className="text-sm font-extrabold">{p.nama || `Pemain ${idx + 1}`}</span>
                    </div>
                    <span className="text-sm font-extrabold tabular-nums text-[#2563EB]">{total[p.id] || 0} pts</span>
                  </div>
                ))}
            </div>
          ) : (
            <p className={`text-xs font-medium ${gelap ? 'text-slate-400' : 'text-slate-500'}`}>
              Belum ada skor terkumpul malam ini. Mainkan game di Beranda untuk mengisi papan juara!
            </p>
          )}
        </div>

        {/* Bantuan & Pengaturan (Tanpa tombol APK!) */}
        <div className={`flex flex-col gap-2.5 rounded-3xl border p-4 sm:p-5 ${kartuKelas}`}>
          <h2 className="font-display text-base font-extrabold">Bantuan &amp; Pengaturan</h2>
          <button
            type="button"
            onClick={() => { getar(10, 'impactLight'); putarSuara('panelTap', { volume: 0.6 }); bukaTutorialPemula(); }}
            className="flex min-h-[46px] items-center justify-between rounded-2xl bg-amber-50 px-4 py-2.5 text-sm font-extrabold text-amber-950 transition hover:bg-amber-100"
          >
            <span className="inline-flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-amber-600" />
              <span>Panduan Pemula</span>
            </span>
            <ChevronRight className="h-4 w-4 opacity-60" />
          </button>
          <button
            type="button"
            onClick={() => { getar(10, 'impactLight'); putarSuara('panelTap', { volume: 0.6 }); onBukaSetting(); }}
            className={`flex min-h-[46px] items-center justify-between rounded-2xl px-4 py-2.5 text-sm font-extrabold transition ${
              gelap ? 'bg-slate-700 text-white hover:bg-slate-600' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Settings className="h-4 w-4 text-[#2563EB]" />
              <span>Pengaturan Suara, Tema &amp; Izin</span>
            </span>
            <ChevronRight className="h-4 w-4 opacity-60" />
          </button>
        </div>
      </div>

      {/* Kolom Kanan: Card Memories */}
      <div className="lg:col-span-7">
        <MemoriesCard />
      </div>
    </section>
  );
}
