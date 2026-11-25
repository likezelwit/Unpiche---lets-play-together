'use client';
// components/lobi/GameLobby.jsx — Lobi masuk/buat sesi permainan menggunakan kode unik terintegrasi Firebase Realtime Database.
import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, DoorOpen, PlusCircle, Search, Settings, UserPlus } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, Kartu } from '@/components/ui';
import { Stepper, GeserMode } from '@/components/ui/interaksi';
import Setting from '@/components/ui/Setting';
import MemoriesCard from '@/components/ui/MemoriesCard';
import { bukaTutorialPemula } from '@/components/ui/TutorialPemula';
import { OfflineBanner } from '@/components/ui/PWAStatus';
import { MAKS_PEMAIN } from '@/engine/host.js';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { putarSuara } from '@/lib/efek';

const AVATAR = ['😎', '🤠', '🥳', '🤪', '😈', '🐱', '🦊', '🐸', '🐼', '👽', '🤖', '🦄'];

export function GameLobby({ mode, onUbahMode }) {
  const {
    buatRoom, gabung, cariRoom, cariRoomMatch, terhubung, galat, setGalat, idPemain,
    teman, tambahTemanProfil, hapusTemanProfil, menungguPersetujuan, batalkanMenunggu, daftarGame,
  } = usePermainan();
  const { isOnline, swSiap } = useOnlineStatus();

  const [nama, setNama] = useState('');
  const [avatar, setAvatar] = useState('😎');
  const [kode, setKode] = useState('');
  const [infoRoomKode, setInfoRoomKode] = useState(null); // null | { loading, ok, modeNama, status, pesan }
  const [memuat, setMemuat] = useState(false);
  const [pesan, setPesan] = useState('');
  const [bukaSetting, setBukaSetting] = useState(false);

  // Panel modal: null | 'gabung' | 'buat' | 'teman'
  const [modal, setModal] = useState(null);
  const [subGabung, setSubGabung] = useState(null); // null | 'kode'

  // Form Buat Ruangan
  const [maksPeserta, setMaksPeserta] = useState(5);
  const [siapaBisaGabung, setSiapaBisaGabung] = useState('semua'); // 'semua' | 'teman' | 'undangan'
  const [izinkanMenonton, setIzinkanMenonton] = useState(true);
  const [perluPersetujuanHost, setPerluPersetujuanHost] = useState(false);

  // Form Tambah Teman
  const [uidTemanBaru, setUidTemanBaru] = useState('');
  const [namaTemanBaru, setNamaTemanBaru] = useState('');
  const [infoTeman, setInfoTeman] = useState('');

  useEffect(() => {
    try {
      setNama(localStorage.getItem('unpiche_nama') || '');
      const dariUrl = new URLSearchParams(window.location.search).get('kode');
      const kodeBersih = (dariUrl || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (kodeBersih.length >= 4) {
        setKode(kodeBersih);
        setModal('gabung');
        setSubGabung('kode');
      }
    } catch {}
  }, []);

  // Pratinjau status room langsung dari Firebase Realtime Database saat user mengetik kode
  useEffect(() => {
    if (modal !== 'gabung' || subGabung !== 'kode' || !isOnline || !terhubung) {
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
          modeNama: metaGame?.nama || hasil.mode,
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

  const valid = () => {
    if (nama.trim().length < 2) {
      setPesan('Isi nama panggilan dulu, minimal 2 huruf.');
      return false;
    }
    try { localStorage.setItem('unpiche_nama', nama.trim()); } catch {}
    setPesan('');
    setGalat('');
    return true;
  };

  async function aksiBuat() {
    if (!isOnline) { setPesan('Tidak ada koneksi internet. Mode Online membutuhkan internet.'); return; }
    if (!valid()) return;
    setMemuat(true);
    const b = await buatRoom(nama.trim(), avatar, {
      maksPeserta,
      siapaBisaGabung,
      izinkanMenonton,
      perluPersetujuanHost,
    });
    setMemuat(false);
    if (!b.ok) setPesan(b.pesan);
    else setModal(null);
  }

  async function aksiGabung(viaLink = false) {
    if (!isOnline) { setPesan('Tidak ada koneksi internet. Mode Online membutuhkan internet.'); return; }
    if (!valid()) return;
    if (kode.length < 4) return setPesan('Kode room terdiri dari 4–6 karakter.');
    setMemuat(true);
    const b = await gabung(kode, nama.trim(), avatar, viaLink);
    setMemuat(false);
    if (!b.ok) setPesan(b.pesan);
    else setModal(null);
  }

  async function aksiCariMatch() {
    if (!isOnline) { setPesan('Tidak ada koneksi internet. Mode Online membutuhkan internet.'); return; }
    if (!valid()) return;
    setMemuat(true);
    const b = await cariRoomMatch(nama.trim(), avatar);
    setMemuat(false);
    if (!b.ok) setPesan(b.pesan);
    else setModal(null);
  }

  function simpanTeman() {
    const res = tambahTemanProfil(uidTemanBaru, namaTemanBaru);
    if (!res.ok) { putarSuara('fart', { volume: 0.5 }); setInfoTeman(res.pesan); return; }
    putarSuara('plus', { volume: 0.7 });
    setUidTemanBaru('');
    setNamaTemanBaru('');
    setInfoTeman('Teman ditambahkan!');
    setTimeout(() => setInfoTeman(''), 2000);
  }

  if (menungguPersetujuan) {
    return (
      <Layar warna="#FFF8E7" className="justify-center">
        <Kartu className="flex flex-col items-center gap-4 text-center">
          <div className="anim-goyang text-6xl">⏳</div>
          <h2 className="text-2xl font-black">Menunggu persetujuan host</h2>
          <p className="font-bold">
            Permintaan masuk ke room <span className="rounded-lg bg-[#FFE14D] px-2 py-0.5">{menungguPersetujuan.kode}</span> sudah dikirim.
          </p>
          <Tombol warna="#FF5CA8" terang={false} onClick={batalkanMenunggu}>Batalkan</Tombol>
        </Kartu>
      </Layar>
    );
  }

  return (
    <Layar warna="#FFF8E7">
      {/* Bar atas: Settings, Panduan Pemula, Daftar Teman + Tambah Teman */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => { putarSuara('panelTap', { volume: 0.6 }); setBukaSetting(true); }}
            aria-label="Pengaturan"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border-4 border-[#1A1033] bg-white text-[#1A1033] shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]"
          >
            <Settings className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => { putarSuara('panelTap', { volume: 0.6 }); bukaTutorialPemula(); }}
            aria-label="Panduan pemula"
            title="Panduan pemula"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border-4 border-[#1A1033] bg-[#FFE14D] text-[#1A1033] shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]"
          >
            <BookOpen className="h-5 w-5" />
          </button>
        </div>

        <div className="flex min-w-0 items-center justify-end gap-1.5">
          {teman.length > 0 && (
            <div className="flex max-w-[180px] items-center gap-1 overflow-x-auto py-1">
              {teman.map((t) => (
                <button
                  key={t.uid}
                  onClick={() => { putarSuara('cassetteOpen', { volume: 0.7 }); setModal('teman'); }}
                  title={`${t.nama} (${t.uid})`}
                  className="shrink-0 rounded-full border-2 border-[#1A1033] bg-[#2EE6A6] px-2.5 py-1 text-xs font-black text-[#1A1033] shadow-[2px_2px_0_#1A1033]"
                >
                  👤 {t.nama}
                </button>
              ))}
            </div>
          )}
          <button
            onClick={() => { putarSuara('cassetteOpen', { volume: 0.7 }); setModal('teman'); }}
            aria-label="Tambah teman"
            title="Tambah teman (UID)"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-4 border-[#1A1033] bg-[#FFE14D] text-[#1A1033] shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]"
          >
            <UserPlus className="h-5 w-5" />
          </button>
        </div>
      </div>

      {onUbahMode && <GeserMode mode={mode} onUbah={onUbahMode} isOnline={isOnline} />}
      <OfflineBanner isOnline={isOnline} swSiap={swSiap} mode="online" onPindahOffline={() => onUbahMode?.('offline')} />
      <Setting buka={bukaSetting} onTutup={() => setBukaSetting(false)} />

      <header>
        <h1 className="text-6xl font-black tracking-tight">Unpic<span className="text-[#5B2EFF]">He</span> <span className="text-2xl">🌐</span></h1>
        <p className="text-lg font-medium">Main online: buat room dengan kode unik atau gabung ke room teman lewat Firebase!</p>
      </header>

      <label className="flex flex-col gap-2 font-bold">
        Nama panggilan
        <input
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          maxLength={16}
          placeholder="Contoh: Budi Kece"
          autoComplete="nickname"
          className="rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-3 text-xl text-[#1A1033] outline-none focus-visible:ring-4 focus-visible:ring-[#5B2EFF]"
        />
      </label>

      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Avatar">
        {AVATAR.map((a) => (
          <button
            key={a}
            role="radio"
            aria-checked={avatar === a}
            onClick={() => { putarSuara('panelTap', { volume: 0.5 }); setAvatar(a); }}
            className={`h-11 w-11 rounded-xl border-4 border-[#1A1033] text-2xl ${avatar === a ? 'bg-[#FFE14D] shadow-[3px_3px_0_#1A1033]' : 'bg-white'}`}
          >
            {a}
          </button>
        ))}
      </div>

      {/* Dua tombol utama: Gabung ruangan (Kode Unik / Matchmaking) & Buat ruangan (Generate Kode Unik) */}
      <div className="mt-2 grid grid-cols-1 gap-3">
        <Tombol
          tanpaSuara
          warna="#FFE14D"
          terang={false}
          disabled={!isOnline}
          onClick={() => { putarSuara('cassetteOpen', { volume: 0.7 }); setPesan(''); setSubGabung(null); setModal('gabung'); }}
        >
          <span className="inline-flex items-center justify-center gap-2">
            <DoorOpen className="h-5 w-5" />
            <span>Gabung ruangan</span>
          </span>
        </Tombol>
        <Tombol
          tanpaSuara
          warna="#5B2EFF"
          disabled={!isOnline}
          onClick={() => { putarSuara('cassetteOpen', { volume: 0.7 }); setPesan(''); setModal('buat'); }}
        >
          <span className="inline-flex items-center justify-center gap-2">
            <PlusCircle className="h-5 w-5" />
            <span>Buat ruangan (Kode Unik)</span>
          </span>
        </Tombol>
      </div>

      {isOnline && !terhubung && <p className="font-bold">🔌 Menghubungkan ke Firebase Realtime Database…</p>}
      {(pesan || galat) && <p role="alert" className="rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-4 py-3 font-bold">{pesan || galat}</p>}
      <MemoriesCard />

      {/* ───── Modal Tambah Teman & UID Saya ───── */}
      {modal === 'teman' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setModal(null); }}>
          <div className="anim-pop flex w-full max-w-md flex-col gap-3 rounded-2xl border-4 border-[#1A1033] bg-[#FFF8E7] p-5 text-[#1A1033] shadow-[8px_8px_0_#1A1033]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-black">👥 Tambah teman</h2>
              <button onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setModal(null); }} className="h-10 w-10 rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] font-black">✕</button>
            </div>

            {idPemain && (
              <div className="rounded-xl border-2 border-[#1A1033] bg-white p-3">
                <p className="text-xs font-black opacity-70">🆔 UID-mu (bagikan ke teman):</p>
                <div className="mt-1 flex items-center gap-2">
                  <code className="min-w-0 flex-1 truncate rounded-lg bg-[#1A1033] px-2 py-1.5 text-xs font-bold text-white">{idPemain}</code>
                  <button
                    onClick={() => { try { navigator.clipboard?.writeText(idPemain); putarSuara('ding', { volume: 0.7 }); setInfoTeman('UID kamu disalin!'); } catch {} }}
                    className="rounded-lg border-2 border-[#1A1033] bg-[#FFE14D] px-3 py-1 text-xs font-black"
                  >
                    Salin
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <input value={uidTemanBaru} onChange={(e) => setUidTemanBaru(e.target.value)} placeholder="Masukkan UID teman…"
                className="rounded-xl border-4 border-[#1A1033] bg-white px-3 py-2 text-sm font-bold text-[#1A1033] outline-none" />
              <input value={namaTemanBaru} onChange={(e) => setNamaTemanBaru(e.target.value)} placeholder="Nama panggilan teman (opsional)" maxLength={16}
                className="rounded-xl border-4 border-[#1A1033] bg-white px-3 py-2 text-sm font-bold text-[#1A1033] outline-none" />
              <Tombol kecil warna="#2EE6A6" terang={false} onClick={simpanTeman}>＋ Tambahkan ke daftar teman</Tombol>
              {infoTeman && <p className="text-xs font-black text-[#1B8F63]">{infoTeman}</p>}
            </div>

            <div className="max-h-40 overflow-y-auto">
              <p className="mb-1 text-xs font-black uppercase opacity-70">Daftar teman ({teman.length})</p>
              {teman.length === 0 ? (
                <p className="text-sm font-bold opacity-60">Belum ada teman ditambahkan.</p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {teman.map((t) => (
                    <li key={t.uid} className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#1A1033] bg-white px-3 py-1.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-black">👤 {t.nama}</p>
                        <p className="truncate font-mono text-[11px] opacity-60">{t.uid}</p>
                      </div>
                      <button onClick={() => { putarSuara('remove', { volume: 0.7 }); hapusTemanProfil(t.uid); }} aria-label="Hapus teman" className="rounded-lg border-2 border-[#1A1033] bg-[#FF5CA8] px-2 py-0.5 text-xs font-black">✕</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ───── Modal Gabung Ruangan ───── */}
      {modal === 'gabung' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setModal(null); }}>
          <div className="anim-pop flex w-full max-w-md flex-col gap-3 rounded-2xl border-4 border-[#1A1033] bg-[#FFF8E7] p-5 text-[#1A1033] shadow-[8px_8px_0_#1A1033]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-black">🚪 Gabung ruangan</h2>
              <button onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setModal(null); }} className="h-10 w-10 rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] font-black">✕</button>
            </div>

            {subGabung !== 'kode' ? (
              <div className="flex flex-col gap-3">
                <Tombol muat warna="#2EE6A6" terang={false} disabled={memuat || !terhubung} onClick={aksiCariMatch}>
                  <span className="inline-flex items-center justify-center gap-2">
                    <Search className="h-5 w-5" />
                    <span>{memuat ? 'Mencari…' : 'Cari room publik (Matchmaking)'}</span>
                  </span>
                </Tombol>
                <p className="-mt-1 text-center text-xs font-bold opacity-75">Mencari room terbuka di Firebase yang tidak mengunci akses link saja.</p>
                <Tombol warna="#FFE14D" terang={false} onClick={() => setSubGabung('kode')}>
                  ⌨️ Masukkan kode room unik
                </Tombol>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <button onClick={() => { putarSuara('panelTap', { volume: 0.55 }); setSubGabung(null); }} className="self-start text-sm font-black underline">← Pilih cara lain</button>
                <input
                  value={kode}
                  onChange={(e) => setKode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  maxLength={6}
                  placeholder="KODE"
                  aria-label="Kode room"
                  autoFocus
                  className="w-full rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-3 text-center text-2xl font-black tracking-[0.3em] text-[#1A1033] outline-none focus-visible:ring-4 focus-visible:ring-[#5B2EFF]"
                />
                {infoRoomKode && (
                  <div className={`flex items-center gap-2 rounded-xl border-2 border-[#1A1033] px-3 py-2 text-xs font-black ${
                    infoRoomKode.loading
                      ? 'bg-white'
                      : infoRoomKode.ok
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-[#FFE14D] text-[#1A1033]'
                  }`}>
                    {infoRoomKode.loading ? (
                      <span>Memeriksa kode room di Firebase…</span>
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
                  warna="#FFE14D"
                  terang={false}
                  disabled={memuat || !terhubung}
                  onClick={() => aksiGabung(Boolean(new URLSearchParams(window.location.search).get('kode')))}
                >
                  {memuat ? 'Menggabung…' : 'Gabung sekarang'}
                </Tombol>
              </div>
            )}

            {pesan && <p role="alert" className="rounded-xl border-2 border-[#1A1033] bg-[#FF5CA8] px-3 py-2 text-sm font-bold">{pesan}</p>}
          </div>
        </div>
      )}

      {/* ───── Modal Buat Ruangan ───── */}
      {modal === 'buat' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setModal(null); }}>
          <div className="anim-pop flex max-h-[90dvh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-2xl border-4 border-[#1A1033] bg-[#FFF8E7] p-5 text-[#1A1033] shadow-[8px_8px_0_#1A1033]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-black">➕ Buat ruangan</h2>
              <button onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setModal(null); }} className="h-10 w-10 rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] font-black">✕</button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#1A1033] bg-white p-3">
              <span className="font-black">👥 Jumlah peserta</span>
              <Stepper label="Jumlah peserta" nilai={maksPeserta} min={2} maks={MAKS_PEMAIN} onUbah={setMaksPeserta} />
            </div>

            <div className="flex flex-col gap-2 rounded-xl border-2 border-[#1A1033] bg-white p-3">
              <p className="font-black">🔑 Siapa yang bisa bergabung?</p>
              <div className="flex flex-col gap-2">
                {[
                  { id: 'semua', label: '🌐 Semua orang' },
                  { id: 'teman', label: '👥 Teman saja' },
                  { id: 'undangan', label: '🔗 Hanya melalui undangan' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => { putarSuara('panelTap1', { volume: 0.55 }); setSiapaBisaGabung(opt.id); }}
                    className={`rounded-xl border-4 border-[#1A1033] px-3 py-2 text-left text-sm font-black transition ${siapaBisaGabung === opt.id ? 'bg-[#FFE14D] shadow-[3px_3px_0_#1A1033]' : 'bg-[#FFF8E7]'}`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2 rounded-xl border-2 border-[#1A1033] bg-white p-3">
              <p className="font-black">🛠️ Pengaturan peserta</p>
              <label className="flex cursor-pointer items-center justify-between gap-2 py-1">
                <span className="text-sm font-bold">👁️ Izinkan menonton (masuk saat game berlangsung)</span>
                <input type="checkbox" checked={izinkanMenonton} onChange={(e) => setIzinkanMenonton(e.target.checked)} className="h-5 w-5 accent-[#5B2EFF]" />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-2 py-1">
                <span className="text-sm font-bold">🛡️ Host harus menyetujui peserta baru</span>
                <input type="checkbox" checked={perluPersetujuanHost} onChange={(e) => setPerluPersetujuanHost(e.target.checked)} className="h-5 w-5 accent-[#5B2EFF]" />
              </label>
            </div>

            {pesan && <p role="alert" className="rounded-xl border-2 border-[#1A1033] bg-[#FF5CA8] px-3 py-2 text-sm font-bold">{pesan}</p>}

            <Tombol muat warna="#5B2EFF" disabled={memuat || !terhubung} onClick={aksiBuat}>
              {memuat ? 'Membuat kode unik…' : 'Buat ruangan & kode unik!'}
            </Tombol>
          </div>
        </div>
      )}
    </Layar>
  );
}

export default GameLobby;
