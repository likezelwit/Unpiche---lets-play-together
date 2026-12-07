'use client';
// components/lobi/GameLobby.jsx — Lobi Online modern masuk/buat sesi permainan menggunakan kode unik Firebase.
import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, DoorOpen, PlusCircle, Search, Settings, UserPlus, X } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, Kartu, usePopUp } from '@/components/ui';
import BrandLogo from '@/components/ui/BrandLogo';
import { Stepper } from '@/components/ui/interaksi';
import Setting from '@/components/ui/Setting';
import MemoriesCard from '@/components/ui/MemoriesCard';
import { bukaTutorialPemula } from '@/components/ui/TutorialPemula';
import { OfflineBanner } from '@/components/ui/PWAStatus';
import { MAKS_PEMAIN } from '@/engine/host.js';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { bacaProfil, tulisProfil } from '@/lib/profil';
import { putarSuara } from '@/lib/efek';
import { PESAN_TIDAK_VALID, petakanPesanGalat } from '@/lib/validasi';

const AVATAR = ['😎', '🤠', '🥳', '🤪', '😈', '🐱', '🦊', '🐸', '🐼', '👽', '🤖', '🦄'];

export function GameLobby({ mode, onUbahMode }) {
  const {
    buatRoom, gabung, cariRoom, cariRoomMatch, terhubung, sambungUlang, setGalat, idPemain,
    teman, tambahTemanProfil, hapusTemanProfil, menungguPersetujuan, batalkanMenunggu, daftarGame,
  } = usePermainan();
  const { beritahu } = usePopUp();
  const { isOnline, swSiap } = useOnlineStatus();

  const [nama, setNama] = useState('');
  const [avatar, setAvatar] = useState('😎');
  const [kode, setKode] = useState('');
  const [infoRoomKode, setInfoRoomKode] = useState(null);
  const [memuat, setMemuat] = useState(false);
  const [pesan, setPesan] = useState('');
  const [bukaSetting, setBukaSetting] = useState(false);

  const [modal, setModal] = useState(null);
  const [subGabung, setSubGabung] = useState(null);

  const [maksPeserta, setMaksPeserta] = useState(5);
  const [siapaBisaGabung, setSiapaBisaGabung] = useState('semua');
  const [izinkanMenonton, setIzinkanMenonton] = useState(true);
  const [perluPersetujuanHost, setPerluPersetujuanHost] = useState(false);

  const [uidTemanBaru, setUidTemanBaru] = useState('');
  const [namaTemanBaru, setNamaTemanBaru] = useState('');
  const [infoTeman, setInfoTeman] = useState('');

  useEffect(() => {
    try {
      const p = bacaProfil();
      setNama(p.nama || localStorage.getItem('unpiche_nama') || '');
      if (p.avatar) setAvatar(p.avatar);
      const dariUrl = new URLSearchParams(window.location.search).get('kode');
      const kodeBersih = (dariUrl || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (kodeBersih.length >= 4) {
        setKode(kodeBersih);
        setModal('gabung');
        setSubGabung('kode');
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (modal !== 'gabung' || subGabung !== 'kode' || !isOnline) {
      setInfoRoomKode(null);
      return;
    }
    const bersih = kode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (bersih.length < 4) {
      setInfoRoomKode(null);
      return;
    }
    let aktif = true;
    setInfoRoomKode({ loading: true });
    const t = setTimeout(async () => {
      const hasil = await cariRoom(bersih);
      if (!aktif) return;
      if (hasil?.ok) {
        const metaGame = daftarGame?.find((g) => g.id === hasil.mode);
        setInfoRoomKode({
          loading: false,
          ok: true,
          modeNama: hasil.mode === 'hangout' ? 'Ruang Hangout' : (metaGame?.nama || hasil.mode),
          status: hasil.status,
        });
      } else {
        setInfoRoomKode({ loading: false, ok: false, pesan: hasil?.pesan || 'Room tidak ditemukan.' });
      }
    }, 280);
    return () => {
      aktif = false;
      clearTimeout(t);
    };
  }, [kode, modal, subGabung, isOnline, terhubung, cariRoom, daftarGame]);

  const tampilkanGalatPopup = (teks, jenis = 'invalid') => {
    beritahu({
      judul: 'Pemberitahuan',
      isi: petakanPesanGalat(teks, jenis),
      emoji: '⚠️',
    });
  };

  const valid = () => {
    if (nama.trim().length < 2) {
      tampilkanGalatPopup(PESAN_TIDAK_VALID, 'invalid');
      return false;
    }
    tulisProfil({ nama: nama.trim(), avatar });
    setGalat('');
    return true;
  };

  async function aksiBuat() {
    if (!isOnline) { tampilkanGalatPopup('tidak terhubung', 'bug'); return; }
    if (!valid()) return;
    setMemuat(true);
    const b = await buatRoom(nama.trim(), avatar, {
      maksPeserta,
      siapaBisaGabung,
      izinkanMenonton,
      perluPersetujuanHost,
    });
    setMemuat(false);
    if (!b.ok) tampilkanGalatPopup(b.pesan, 'bug');
    else setModal(null);
  }

  async function aksiGabung(viaLink = false) {
    if (!isOnline) { tampilkanGalatPopup('tidak terhubung', 'bug'); return; }
    if (!valid()) return;
    if (kode.length < 4) { tampilkanGalatPopup(PESAN_TIDAK_VALID, 'invalid'); return; }
    setMemuat(true);
    const b = await gabung(kode, nama.trim(), avatar, viaLink);
    setMemuat(false);
    if (!b.ok) tampilkanGalatPopup(b.pesan, 'invalid');
    else setModal(null);
  }

  async function aksiCariMatch() {
    if (!isOnline) { tampilkanGalatPopup('tidak terhubung', 'bug'); return; }
    if (!valid()) return;
    setMemuat(true);
    const b = await cariRoomMatch(nama.trim(), avatar);
    setMemuat(false);
    if (!b.ok) tampilkanGalatPopup(b.pesan, 'bug');
    else setModal(null);
  }

  function simpanTeman() {
    const res = tambahTemanProfil(uidTemanBaru, namaTemanBaru);
    if (!res.ok) { putarSuara('fart', { volume: 0.5 }); tampilkanGalatPopup(res.pesan, 'invalid'); return; }
    putarSuara('plus', { volume: 0.7 });
    setUidTemanBaru('');
    setNamaTemanBaru('');
    setInfoTeman('Teman ditambahkan!');
    setTimeout(() => setInfoTeman(''), 2000);
  }

  if (menungguPersetujuan) {
    return (
      <Layar warna="#F4F7FC" className="justify-center">
        <Kartu className="flex flex-col items-center gap-4 text-center">
          <div className="anim-goyang text-6xl">⏳</div>
          <h2 className="font-display text-2xl font-extrabold">Menunggu persetujuan host</h2>
          <p className="text-sm font-semibold text-slate-600">
            Permintaan masuk ke room <span className="rounded-lg bg-amber-100 px-2 py-0.5 font-extrabold text-amber-900">{menungguPersetujuan.kode}</span> sudah dikirim.
          </p>
          <Tombol warna="#EF4444" onClick={batalkanMenunggu}>Batalkan</Tombol>
        </Kartu>
      </Layar>
    );
  }

  return (
    <Layar warna="#F4F7FC" lebar="dashboard">
      <div className="flex items-center justify-between gap-2">
        <BrandLogo size="md" />
        <div className="flex items-center gap-2">
          {teman.length > 0 && (
            <button
              type="button"
              onClick={() => { putarSuara('cassetteOpen', { volume: 0.7 }); setModal('teman'); }}
              className="hidden h-10 items-center gap-1 rounded-full bg-emerald-50 px-3 text-xs font-extrabold text-emerald-700 sm:inline-flex"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>{teman.length} Teman</span>
            </button>
          )}
          <button
            onClick={() => { putarSuara('cassetteOpen', { volume: 0.7 }); setModal('teman'); }}
            aria-label="Tambah teman"
            title="Tambah teman (UID)"
            className="grid h-10 w-10 place-items-center rounded-full border border-slate-200/80 bg-white text-slate-700 shadow-sm hover:bg-slate-50 active:scale-95"
          >
            <UserPlus className="h-4 w-4 text-[#2563EB]" />
          </button>
          <button
            type="button"
            onClick={() => { putarSuara('panelTap', { volume: 0.6 }); bukaTutorialPemula(); }}
            aria-label="Panduan pemula"
            title="Panduan pemula"
            className="grid h-10 w-10 place-items-center rounded-full border border-slate-200/80 bg-white text-amber-500 shadow-sm hover:bg-amber-50 active:scale-95"
          >
            <BookOpen className="h-4 w-4" />
          </button>
          <button
            onClick={() => { putarSuara('panelTap', { volume: 0.6 }); setBukaSetting(true); }}
            aria-label="Pengaturan"
            className="grid h-10 w-10 place-items-center rounded-full border border-slate-200/80 bg-white text-slate-700 shadow-sm hover:bg-slate-50 active:scale-95"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>

      <OfflineBanner isOnline={isOnline} swSiap={swSiap} mode="online" onPindahOffline={() => onUbahMode?.('offline')} />
      <Setting buka={bukaSetting} onTutup={() => setBukaSetting(false)} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex flex-col gap-4 lg:col-span-7">
          <Kartu className="flex flex-col gap-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="font-display text-2xl font-extrabold tracking-tight">Mabar Online 🌐</h1>
                <p className="text-xs font-medium text-slate-500 sm:text-sm">
                  Buat room kode unik atau gabung room teman secara online.
                </p>
              </div>
            </div>

            <label className="flex flex-col gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Nama Panggilan
              <input
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                maxLength={16}
                placeholder="Contoh: Budi Kece"
                autoComplete="nickname"
                className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-base font-bold text-slate-900 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20"
              />
            </label>

            <div>
              <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-500">Pilih Avatar</p>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Avatar">
                {AVATAR.map((a) => (
                  <button
                    key={a}
                    role="radio"
                    aria-checked={avatar === a}
                    onClick={() => { putarSuara('panelTap', { volume: 0.5 }); setAvatar(a); }}
                    className={`grid h-11 w-11 place-items-center rounded-2xl border text-2xl transition ${
                      avatar === a ? 'border-[#2563EB] bg-blue-50 ring-2 ring-blue-500/20' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
              <Tombol
                tanpaSuara
                warna="#F59E0B"
                terang={false}
                disabled={!isOnline}
                onClick={() => { putarSuara('cassetteOpen', { volume: 0.7 }); setPesan(''); setSubGabung(null); setModal('gabung'); }}
                className="!text-base text-slate-950"
              >
                <DoorOpen className="h-5 w-5" />
                <span>Gabung Room</span>
              </Tombol>
              <Tombol
                tanpaSuara
                warna="#2563EB"
                disabled={!isOnline}
                onClick={() => { putarSuara('cassetteOpen', { volume: 0.7 }); setPesan(''); setModal('buat'); }}
                className="!text-base"
              >
                <PlusCircle className="h-5 w-5" />
                <span>Buat Room Baru</span>
              </Tombol>
            </div>

            {isOnline && !terhubung && <p className="text-xs font-bold text-slate-500">🔌 Menghubungkan ke server permainan…</p>}
          </Kartu>
        </div>

        <div className="lg:col-span-5">
          <MemoriesCard />
        </div>
      </div>

      {/* Modal Tambah Teman */}
      {modal === 'teman' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setModal(null); }}>
          <div className="anim-pop flex w-full max-w-md flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-extrabold">👥 Tambah Teman</h2>
              <button onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setModal(null); }} className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-rose-500 hover:text-white"><X className="h-4 w-4" /></button>
            </div>

            {idPemain && (
              <div className="rounded-2xl bg-slate-50 p-3">
                <p className="text-xs font-extrabold text-slate-500">🆔 UID-mu (bagikan ke teman):</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <code className="min-w-0 flex-1 truncate rounded-xl bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white">{idPemain}</code>
                  <button
                    onClick={() => { try { navigator.clipboard?.writeText(idPemain); putarSuara('ding', { volume: 0.7 }); setInfoTeman('UID kamu disalin!'); } catch {} }}
                    className="rounded-xl bg-[#2563EB] px-3 py-1.5 text-xs font-extrabold text-white"
                  >
                    Salin
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <input value={uidTemanBaru} onChange={(e) => setUidTemanBaru(e.target.value)} placeholder="Masukkan UID teman…"
                className="rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-[#2563EB]" />
              <input value={namaTemanBaru} onChange={(e) => setNamaTemanBaru(e.target.value)} placeholder="Nama panggilan teman (opsional)" maxLength={16}
                className="rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-[#2563EB]" />
              <Tombol kecil warna="#10B981" onClick={simpanTeman}>＋ Tambahkan ke daftar teman</Tombol>
              {infoTeman && <p className="text-xs font-extrabold text-emerald-600">{infoTeman}</p>}
            </div>

            <div className="max-h-40 overflow-y-auto">
              <p className="mb-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-400">Daftar teman ({teman.length})</p>
              {teman.length === 0 ? (
                <p className="text-sm font-medium text-slate-400">Belum ada teman ditambahkan.</p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {teman.map((t) => (
                    <li key={t.uid} className="flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50 px-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold">👤 {t.nama}</p>
                        <p className="truncate font-mono text-[11px] text-slate-400">{t.uid}</p>
                      </div>
                      <button onClick={() => { putarSuara('remove', { volume: 0.7 }); hapusTemanProfil(t.uid); }} aria-label="Hapus teman" className="grid h-7 w-7 place-items-center rounded-xl bg-rose-100 text-xs font-black text-rose-600 hover:bg-rose-500 hover:text-white">✕</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Gabung Ruangan */}
      {modal === 'gabung' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setModal(null); }}>
          <div className="anim-pop flex w-full max-w-md flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-extrabold">🚪 Gabung Ruangan</h2>
              <button onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setModal(null); }} className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-rose-500 hover:text-white"><X className="h-4 w-4" /></button>
            </div>

            {subGabung !== 'kode' ? (
              <div className="flex flex-col gap-3">
                <Tombol muat warna="#10B981" disabled={memuat || !isOnline} onClick={aksiCariMatch}>
                  <Search className="h-5 w-5" />
                  <span>{memuat ? 'Mencari…' : 'Cari Room Publik'}</span>
                </Tombol>
                <p className="-mt-1 text-center text-xs font-medium text-slate-500">Mencari room terbuka yang sedang mencari pemain.</p>
                <Tombol warna="#2563EB" onClick={() => setSubGabung('kode')}>
                  ⌨️ Masukkan Kode Room Unik
                </Tombol>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <button onClick={() => { putarSuara('panelTap', { volume: 0.55 }); setSubGabung(null); }} className="self-start text-xs font-extrabold text-[#2563EB] hover:underline">← Pilih cara lain</button>
                <input
                  value={kode}
                  onChange={(e) => setKode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  maxLength={6}
                  placeholder="KODE"
                  aria-label="Kode room"
                  autoFocus
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-2xl font-extrabold tracking-[0.3em] text-slate-900 outline-none focus:border-[#2563EB]"
                />
                {infoRoomKode && (
                  <div className={`flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-extrabold ${
                    infoRoomKode.loading
                      ? 'bg-slate-50 text-slate-600'
                      : infoRoomKode.ok
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-800'
                  }`}>
                    {infoRoomKode.loading ? (
                      <span>Memeriksa kode room…</span>
                    ) : infoRoomKode.ok ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>Room ditemukan · {infoRoomKode.modeNama} ({infoRoomKode.status})</span>
                      </>
                    ) : (
                      <span>⚠️ {infoRoomKode.pesan}</span>
                    )}
                  </div>
                )}
                <Tombol
                  muat
                  warna="#2563EB"
                  disabled={memuat || !isOnline}
                  onClick={() => aksiGabung(Boolean(new URLSearchParams(window.location.search).get('kode')))}
                >
                  {memuat ? 'Menggabung…' : 'Gabung Sekarang'}
                </Tombol>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Buat Ruangan */}
      {modal === 'buat' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setModal(null); }}>
          <div className="anim-pop flex max-h-[90dvh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-extrabold">➕ Buat Ruangan</h2>
              <button onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setModal(null); }} className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-rose-500 hover:text-white"><X className="h-4 w-4" /></button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-2xl bg-slate-50 p-3.5">
              <span className="text-sm font-extrabold">👥 Jumlah peserta</span>
              <Stepper label="Jumlah peserta" nilai={maksPeserta} min={2} maks={MAKS_PEMAIN} onUbah={setMaksPeserta} />
            </div>

            <div className="flex flex-col gap-2 rounded-2xl bg-slate-50 p-3.5">
              <p className="text-sm font-extrabold">🔑 Siapa yang bisa bergabung?</p>
              <div className="flex flex-col gap-2">
                {[
                  { id: 'semua', label: '🌐 Semua orang' },
                  { id: 'teman', label: '👥 Teman saja' },
                  { id: 'undangan', label: '🔗 Hanya lewat kode / tautan undangan' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => { putarSuara('panelTap1', { volume: 0.55 }); setSiapaBisaGabung(opt.id); }}
                    className={`rounded-2xl border px-3.5 py-2.5 text-left text-sm font-extrabold transition ${
                      siapaBisaGabung === opt.id ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]' : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2 rounded-2xl bg-slate-50 p-3.5">
              <p className="text-sm font-extrabold">🛠️ Pengaturan peserta</p>
              <label className="flex cursor-pointer items-center justify-between gap-2 py-1">
                <span className="text-xs font-bold text-slate-700 sm:text-sm">👁️ Izinkan menonton</span>
                <input type="checkbox" checked={izinkanMenonton} onChange={(e) => setIzinkanMenonton(e.target.checked)} className="h-5 w-5 accent-[#2563EB]" />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-2 py-1">
                <span className="text-xs font-bold text-slate-700 sm:text-sm">🛡️ Host harus menyetujui peserta baru</span>
                <input type="checkbox" checked={perluPersetujuanHost} onChange={(e) => setPerluPersetujuanHost(e.target.checked)} className="h-5 w-5 accent-[#2563EB]" />
              </label>
            </div>

            {(!isOnline || !terhubung || !idPemain) && (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900">
                <span>
                  {!isOnline
                    ? '⚠️ Kamu sedang offline.'
                    : '🔌 Koneksi server belum aktif. Klik tombol untuk mencoba.'}
                </span>
                {isOnline && (
                  <button
                    type="button"
                    onClick={sambungUlang}
                    className="shrink-0 rounded-xl bg-amber-200 px-2.5 py-1 text-[11px] font-extrabold text-amber-950 active:scale-95"
                  >
                    Hubungkan
                  </button>
                )}
              </div>
            )}

            <Tombol muat warna="#2563EB" disabled={memuat || !isOnline} onClick={aksiBuat}>
              {memuat ? 'Membuat kode unik…' : 'Buat Ruangan & Kode Unik'}
            </Tombol>
          </div>
        </div>
      )}
    </Layar>
  );
}

export default GameLobby;
