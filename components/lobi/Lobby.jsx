'use client';
// components/lobi/Lobby.jsx — Beranda (Tambah teman pojok kanan atas, Gabung ruangan, Buat ruangan) & Ruang Tunggu
import { useEffect, useMemo, useState } from 'react';
import { LogOut, MessageCircle, Mic, Settings, UserPlus, WifiOff } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { useVoice } from '@/context/VoiceContext';
import { Layar, Tombol, Kartu, Chip, usePopUp } from '@/components/ui';
import { Stepper, GeserMode } from '@/components/ui/interaksi';
import Setting from '@/components/ui/Setting';
import { ChatBubble, PanelChat, TitikMerah } from '@/components/ui/ChatBubble';
import VoiceBar from '@/components/ui/VoiceBar';
import { LABEL_OPSI, tampilOpsi } from '@/components/ui/label';
import { batasMusuh } from '@/engine/games/penyusup.js';
import { MAKS_PEMAIN } from '@/engine/host.js';
import { MAKS_DURASI_DETIK, MAKS_RONDE } from '@/engine/util.js';
import MemoriesCard from '@/components/ui/MemoriesCard';
import { OfflineBanner } from '@/components/ui/PWAStatus';
import VisualGame from '@/components/ui/VisualGame';
import EditorKataKustom from '@/components/ui/EditorKataKustom';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { putarSuara } from '@/lib/efek';

const AVATAR = ['😎', '🤠', '🥳', '🤪', '😈', '🐱', '🦊', '🐸', '🐼', '👽', '🤖', '🦄'];

export default function Lobby({ mode, onUbahMode }) {
  const { room } = usePermainan();
  return room ? <RuangTunggu /> : <Beranda mode={mode} onUbahMode={onUbahMode} />;
}

function Beranda({ mode, onUbahMode }) {
  const {
    buatRoom, gabung, cariRoomMatch, terhubung, galat, setGalat, idPemain,
    teman, tambahTemanProfil, hapusTemanProfil, menungguPersetujuan, batalkanMenunggu,
  } = usePermainan();
  const { isOnline, swSiap } = useOnlineStatus();

  const [nama, setNama] = useState('');
  const [avatar, setAvatar] = useState('😎');
  const [kode, setKode] = useState('');
  const [memuat, setMemuat] = useState(false);
  const [pesan, setPesan] = useState('');
  const [bukaSetting, setBukaSetting] = useState(false);

  // Panel modal: null | 'gabung' | 'buat' | 'teman'
  const [modal, setModal] = useState(null);
  const [subGabung, setSubGabung] = useState(null); // null | 'kode'

  // Form Buat Ruangan (default 3 peserta)
  const [maksPeserta, setMaksPeserta] = useState(3);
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

  const valid = () => {
    if (nama.trim().length < 2) { setPesan('Isi nama panggilan dulu, minimal 2 huruf.'); return false; }
    try { localStorage.setItem('unpiche_nama', nama.trim()); } catch {}
    setPesan(''); setGalat('');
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

  // Tampilan menunggu persetujuan host
  if (menungguPersetujuan) {
    return (
      <Layar warna="#FFF8E7" className="justify-center">
        <Kartu className="flex flex-col items-center gap-4 text-center">
          <div className="anim-goyang text-6xl">⏳</div>
          <h2 className="text-2xl font-black">Menunggu persetujuan host</h2>
          <p className="font-bold">Permintaan masuk ke room <span className="rounded-lg bg-[#FFE14D] px-2 py-0.5">{menungguPersetujuan.kode}</span> sudah dikirim.</p>
          <Tombol warna="#FF5CA8" terang={false} onClick={batalkanMenunggu}>Batalkan</Tombol>
        </Kartu>
      </Layar>
    );
  }

  return (
    <Layar warna="#FFF8E7">
      {/* Bar paling atas: GeserMode, Settings, Daftar Teman + Tombol bulat Tambah Teman di pojok kanan atas */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => { putarSuara('panelTap', { volume: 0.6 }); setBukaSetting(true); }}
            aria-label="Pengaturan"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border-4 border-[#1A1033] bg-white text-[#1A1033] shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]"
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>

        {/* Daftar teman di samping tombol tambah teman (pojok kanan atas) */}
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
        <p className="text-lg font-medium">Main online: tiap teman pakai HP sendiri. Gabung atau buat ruangan!</p>
      </header>

      <label className="flex flex-col gap-2 font-bold">
        Nama panggilan
        <input value={nama} onChange={(e) => setNama(e.target.value)} maxLength={16} placeholder="Contoh: Budi Kece" autoComplete="nickname"
          className="rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-3 text-xl text-[#1A1033] outline-none focus-visible:ring-4 focus-visible:ring-[#5B2EFF]" />
      </label>

      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Avatar">
        {AVATAR.map((a) => (
          <button key={a} role="radio" aria-checked={avatar === a} onClick={() => { putarSuara('panelTap', { volume: 0.5 }); setAvatar(a); }}
            className={`h-11 w-11 rounded-xl border-4 border-[#1A1033] text-2xl ${avatar === a ? 'bg-[#FFE14D] shadow-[3px_3px_0_#1A1033]' : 'bg-white'}`}>{a}</button>
        ))}
      </div>

      {/* Dua tombol utama: Gabung ruangan & Buat ruangan */}
      <div className="mt-2 grid grid-cols-1 gap-3">
        <Tombol tanpaSuara warna="#FFE14D" terang={false} disabled={!isOnline} onClick={() => { putarSuara('cassetteOpen', { volume: 0.7 }); setPesan(''); setSubGabung(null); setModal('gabung'); }}>
          🚪 Gabung ruangan
        </Tombol>
        <Tombol tanpaSuara warna="#5B2EFF" disabled={!isOnline} onClick={() => { putarSuara('cassetteOpen', { volume: 0.7 }); setPesan(''); setModal('buat'); }}>
          ➕ Buat ruangan
        </Tombol>
      </div>

      {isOnline && !terhubung && <p className="font-bold">🔌 Menghubungkan ke Firebase…</p>}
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
                  <button onClick={() => { try { navigator.clipboard?.writeText(idPemain); putarSuara('ding', { volume: 0.7 }); setInfoTeman('UID kamu disalin!'); } catch {} }}
                    className="rounded-lg border-2 border-[#1A1033] bg-[#FFE14D] px-3 py-1 text-xs font-black">Salin</button>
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
                  {memuat ? 'Mencari…' : '🔍 Cari room (Matchmaking)'}
                </Tombol>
                <p className="-mt-1 text-center text-xs font-bold opacity-75">Mencari room terbuka yang tidak mengunci akses link saja.</p>
                <Tombol warna="#FFE14D" terang={false} onClick={() => setSubGabung('kode')}>
                  ⌨️ Masukkan kode
                </Tombol>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <button onClick={() => { putarSuara('panelTap', { volume: 0.55 }); setSubGabung(null); }} className="self-start text-sm font-black underline">← Pilih cara lain</button>
                <input value={kode} onChange={(e) => setKode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} maxLength={6} placeholder="KODE" aria-label="Kode room" autoFocus
                  className="w-full rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-3 text-center text-2xl font-black tracking-[0.3em] text-[#1A1033] outline-none focus-visible:ring-4 focus-visible:ring-[#5B2EFF]" />
                <Tombol muat warna="#FFE14D" terang={false} disabled={memuat || !terhubung} onClick={() => aksiGabung(Boolean(new URLSearchParams(window.location.search).get('kode')))}>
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
              {memuat ? 'Membuat…' : 'Buat ruangan sekarang!'}
            </Tombol>
          </div>
        </div>
      )}
    </Layar>
  );
}

function RuangTunggu() {
  const {
    room, idPemain, daftarGame, pilihMode, ubahPengaturan, siap, mulai, keluar, galat, setGalat,
    kirimChat, chat, voteGame, togglePengamat, kickPemain, transferHost, addTeman, ubahKonfigurasiRoom, gantiKodeRoom,
    daftarMenunggu, terimaPeserta, tolakPeserta,
  } = usePermainan();
  const voice = useVoice();
  const { isOnline } = useOnlineStatus();
  const bicaraMap = voice?.bicaraMap || {};
  const { beritahu } = usePopUp();
  const [salin, setSalin] = useState(false);
  const [mengajukan, setMengajukan] = useState(false);
  const [tampilkanChat, setTampilkanChat] = useState(false);
  const [terakhirBaca, setTerakhirBaca] = useState(0);
  const [uidTeman, setUidTeman] = useState('');
  const [panelKelola, setPanelKelola] = useState(false);
  const [gantiKodeMuat, setGantiKodeMuat] = useState(false);
  const [autoMulaiDetik, setAutoMulaiDetik] = useState(null);

  const daftarOnline = useMemo(() => daftarGame.filter((g) => !g.bukanOnline && g.id !== 'dahi_kata'), [daftarGame]);
  const meta = daftarOnline.find((g) => g.id === room.mode);
  const sayaHost = room.idHost === idPemain;
  const saya = room.pemain.find((p) => p.id === idPemain);
  const aktif = room.pemain.filter((p) => p.terhubung && !p.penonton);
  const cukup = meta && aktif.length >= meta.minPemain;
  const kelebihan = meta && meta.maksPemain && aktif.length > meta.maksPemain;
  const semuaSiap = aktif.every((p) => p.siap || p.id === room.idHost);
  const masalah = meta?.validasi?.(room.pengaturan, aktif.length) ?? null;
  const poinLobby = room.poinLobby || {};

  // Rekap Vote Game dari pemain aktif (non-pengamat)
  const rekapVote = useMemo(() => {
    const hitung = {};
    let sudahVote = 0;
    aktif.forEach((p) => {
      if (p.voteGame && daftarOnline.some((g) => g.id === p.voteGame)) {
        hitung[p.voteGame] = (hitung[p.voteGame] || 0) + 1;
        sudahVote++;
      }
    });
    const urut = Object.entries(hitung).sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      if (a[0] === room.mode) return -1;
      if (b[0] === room.mode) return 1;
      return 0;
    });
    const topId = urut[0]?.[0] || null;
    const topJumlah = urut[0]?.[1] || 0;
    return { hitung, sudahVote, topId, topJumlah };
  }, [aktif, daftarOnline, room.mode]);

  const topMeta = daftarOnline.find((g) => g.id === rekapVote.topId) || null;
  const semuaSepakatVote = Boolean(
    topMeta &&
    aktif.length >= 2 &&
    rekapVote.sudahVote === aktif.length &&
    aktif.length >= topMeta.minPemain &&
    (!topMeta.maksPemain || aktif.length <= topMeta.maksPemain) &&
    !(topMeta.validasi?.(room.pengaturan, aktif.length))
  );

  // Host otomatis menyelaraskan mode terpilih ke hasil vote terbanyak
  useEffect(() => {
    if (!sayaHost || !rekapVote.topId || rekapVote.topJumlah < 1) return;
    if (rekapVote.topId !== room.mode) {
      pilihMode(rekapVote.topId);
    }
  }, [sayaHost, rekapVote.topId, rekapVote.topJumlah, room.mode, pilihMode]);

  // Jika semua pemain aktif sudah voting dan game valid -> hitung mundur 3 detik lalu otomatis mulai
  useEffect(() => {
    if (!semuaSepakatVote || room.status !== 'LOBI') {
      setAutoMulaiDetik(null);
      return;
    }
    setAutoMulaiDetik(3);
    const iv = setInterval(() => {
      setAutoMulaiDetik((d) => {
        if (d === null) return null;
        if (d <= 1) {
          clearInterval(iv);
          if (sayaHost) {
            mulai().then((b) => { if (b && !b.ok) setGalat(b.pesan); });
          }
          return 0;
        }
        return d - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [semuaSepakatVote, rekapVote.topId, room.status, sayaHost]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (autoMulaiDetik === 3) putarSuara('tick', { volume: 0.7 });
    else if (autoMulaiDetik === 2) putarSuara('tick2', { volume: 0.7 });
    else if (autoMulaiDetik === 1) putarSuara('tick3', { volume: 0.75 });
    else if (autoMulaiDetik === 0) putarSuara('introJingle', { volume: 0.8 });
  }, [autoMulaiDetik]);

  const terakhirChat = chat[chat.length - 1];
  const adaChatBaru = Boolean(terakhirChat && !tampilkanChat && terakhirChat.t > terakhirBaca && terakhirChat.id !== idPemain);

  useEffect(() => {
    if (tampilkanChat && terakhirChat) setTerakhirBaca(terakhirChat.t);
  }, [tampilkanChat, terakhirChat]);

  useEffect(() => { if (galat) { const t = setTimeout(() => setGalat(''), 4000); return () => clearTimeout(t); } }, [galat, setGalat]);

  async function bagikan() {
    putarSuara('ding', { volume: 0.7 });
    const host = room.pemain.find((p) => p.id === room.idHost);
    const namaHost = host?.nama || 'Host';
    const namaGame = meta?.nama || 'UnpicHe';
    const url = `${window.location.origin}/?kode=${room.kode}`;
    const teks = `Gabung room ${namaHost}!\nbuat main game ${namaGame} rame rame!\n${url}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Main UnpicHe', text: teks, url });
      else { await navigator.clipboard.writeText(teks); setSalin(true); setTimeout(() => setSalin(false), 1500); }
    } catch {}
  }

  async function aksiMulai() {
    setMengajukan(true);
    const b = await mulai();
    setMengajukan(false);
    if (!b.ok) setGalat(b.pesan);
  }

  async function aksiGantiKode() {
    setGantiKodeMuat(true);
    const r = await gantiKodeRoom();
    setGantiKodeMuat(false);
    if (!r.ok) beritahu({ judul: 'Gagal mengganti kode', isi: r.pesan, emoji: '⚠️' });
  }

  return (
    <Layar warna="#FFF8E7">
      {!isOnline && <OfflineBanner isOnline={isOnline} mode="online" onPindahOffline={keluar} />}
      {/* Bubble mengambang 10 detik saat ada pesan masuk */}
      {!tampilkanChat && <ChatBubble chat={chat} terakhirDilihat={terakhirBaca} />}

      {/* Header standar: Keluar (kiri), Chat (tengah), Kelola (kanan) — muat rapi di layar HP kecil */}
      <header className="flex items-center justify-between gap-2">
        <button
          onClick={keluar}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border-[3px] border-[#1A1033] bg-[#FF5CA8] px-3 text-xs font-black text-white shadow-[2px_2px_0_#1A1033] active:translate-y-[1px] sm:text-sm"
        >
          <LogOut className="h-4 w-4" />
          <span>Keluar</span>
        </button>

        <button
          onClick={() => { setTampilkanChat(true); if (terakhirChat) setTerakhirBaca(terakhirChat.t); }}
          aria-label="Chat room"
          className="relative inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border-[3px] border-[#1A1033] bg-[#FFE14D] px-3.5 text-xs font-black text-[#1A1033] shadow-[2px_2px_0_#1A1033] active:translate-y-[1px] sm:text-sm"
        >
          <MessageCircle className="h-4 w-4" />
          <span>Chat</span>
          <TitikMerah adaBaru={adaChatBaru} />
        </button>

        <button
          onClick={() => { putarSuara('cassetteOpen', { volume: 0.7 }); setPanelKelola(true); }}
          aria-label="Kelola ruangan"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border-[3px] border-[#1A1033] bg-white px-3 text-xs font-black text-[#1A1033] shadow-[2px_2px_0_#1A1033] active:translate-y-[1px] sm:text-sm"
        >
          <Settings className="h-4 w-4" />
          <span>Kelola</span>
        </button>
      </header>

      {/* Panel Chat penuh */}
      {tampilkanChat && (
        <PanelChat
          chat={chat}
          idPemain={idPemain}
          onKirim={kirimChat}
          onTutup={() => setTampilkanChat(false)}
        />
      )}

      {/* Voice Chat Online (WebRTC P2P + Fallback Chat) */}
      <VoiceBar onBukaChat={() => { setTampilkanChat(true); if (terakhirChat) setTerakhirBaca(terakhirChat.t); }} />

      {/* ───── 1. PEMAIN ───── */}
      <section aria-label="Daftar pemain" className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-black tabular-nums">👥 Pemain ({aktif.length}/{room.maksPeserta})</h2>
          <span className="text-xs font-black opacity-75">
            {room.siapaBisaGabung === 'teman' ? '👥 Teman saja' : room.siapaBisaGabung === 'undangan' ? '🔗 Undangan' : '🌐 Terbuka'}
          </span>
        </div>

        {/* Antrean persetujuan host */}
        {sayaHost && daftarMenunggu.length > 0 && (
          <Kartu className="flex flex-col gap-2 !bg-[#FFE14D]">
            <p className="text-sm font-black">🛡️ Menunggu persetujuanmu ({daftarMenunggu.length}):</p>
            {daftarMenunggu.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#1A1033] bg-white px-3 py-2">
                <span className="font-black">{m.avatar} {m.nama}</span>
                <div className="flex gap-1.5">
                  <button onClick={() => { putarSuara('ding', { volume: 0.75 }); terimaPeserta(m.id, m)} } className="rounded-lg border-2 border-[#1A1033] bg-[#2EE6A6] px-2.5 py-1 text-xs font-black">✓ Terima</button>
                  <button onClick={() => { putarSuara('takeEject', { volume: 0.75 }); tolakPeserta(m.id); }} className="rounded-lg border-2 border-[#1A1033] bg-[#FF5CA8] px-2.5 py-1 text-xs font-black">✕ Tolak</button>
                </div>
              </div>
            ))}
          </Kartu>
        )}

        <ul className="flex flex-col gap-1.5">
          {room.pemain.map((p) => {
            const sedangBicara = Boolean(p.terhubung && bicaraMap[p.id]);
            return (
              <li
                key={p.id}
                className={`flex items-center justify-between gap-2 rounded-xl border-[3px] border-[#1A1033] px-3.5 py-2 transition ${
                  !p.terhubung
                    ? 'bg-white/70 opacity-55'
                    : sedangBicara
                      ? 'bg-[#F0FDF4] ring-2 ring-[#16A34A]'
                      : 'bg-white'
                }`}
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="truncate text-sm font-black sm:text-base">
                    {p.avatar} {p.nama}{p.id === room.idHost && ' 👑'}{p.id === idPemain && ' (kamu)'}
                  </span>
                  {sedangBicara && (
                    <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#16A34A] px-1.5 py-0.5 text-[10px] font-black text-white">
                      <Mic className="h-3 w-3" />
                    </span>
                  )}
                  {p.penonton && <span className="shrink-0 rounded-full bg-[#B39DFF] px-2 py-0.5 text-[11px] font-black">👁️ Pengamat</span>}
                  {poinLobby[p.id] > 0 && <span className="shrink-0 rounded-full bg-[#FFE14D] px-2 py-0.5 text-[11px] font-black tabular-nums">🏆 {poinLobby[p.id]}</span>}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {!p.terhubung ? (
                    <span className="inline-flex items-center gap-1 text-xs font-black text-[#DC2626]">
                      <WifiOff className="h-3.5 w-3.5" />
                      Terputus
                    </span>
                  ) : (
                    <span className="text-xs font-black sm:text-sm">{p.id === room.idHost ? 'Host' : p.siap ? 'Siap ✅' : 'Belum'}</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ───── 2. TOMBOL SIAP / MULAI & MODE PENGAMAT (Langsung di bawah pemain) ───── */}
      <div className="flex flex-col gap-2">
        {masalah && sayaHost && cukup && <p role="alert" className="rounded-xl border-4 border-[#1A1033] bg-[#FFE14D] px-4 py-3 font-bold">⚠️ {masalah}</p>}
        {galat && <p role="alert" className="rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-4 py-3 font-bold">{galat}</p>}
        {autoMulaiDetik !== null && autoMulaiDetik > 0 && topMeta && (
          <p className="anim-pop rounded-xl border-4 border-[#1A1033] bg-[#2EE6A6] px-4 py-2.5 text-center text-sm font-black text-[#1A1033]">
            🗳️ Semua sudah vote! <b>{topMeta.nama}</b> otomatis dimulai dalam {autoMulaiDetik} dtk…
          </p>
        )}
        <div className="flex items-stretch gap-2.5">
          {sayaHost ? (
            <Tombol muat className="min-w-0 flex-1" onClick={aksiMulai} disabled={!cukup || kelebihan || !semuaSiap || mengajukan || Boolean(masalah)}>
              {!cukup ? `Butuh minimal ${meta?.minPemain} pemain` : kelebihan ? `Maksimal ${meta?.maksPemain} pemain` : masalah ? 'Periksa aturan pemain dulu' : !semuaSiap ? 'Menunggu yang lain siap' : '🚀 Mulai main!'}
            </Tombol>
          ) : saya?.penonton ? (
            <div className="flex min-w-0 flex-1 items-center justify-center rounded-2xl border-4 border-[#1A1033] bg-[#B39DFF] px-4 py-3 text-center text-sm font-black text-[#1A1033] shadow-[5px_5px_0_#1A1033]">
              👁️ Mode Pengamat aktif — menonton saat game mulai
            </div>
          ) : (
            <Tombol tanpaSuara warna={saya?.siap ? '#FFFFFF' : '#2EE6A6'} terang={false} className="min-w-0 flex-1" onClick={() => { putarSuara(saya?.siap ? 'poof' : 'switchOn', { volume: 0.7 }); siap(!saya?.siap); }}>
              {saya?.siap ? 'Batal siap' : 'Aku siap! ✅'}
            </Tombol>
          )}
          <button
            type="button"
            onClick={() => { putarSuara('panelTap', { volume: 0.6 }); beritahu({ gameId: meta?.id, gambar: meta?.gambar, judul: `Cara main ${meta?.nama || 'Game'}`, isi: meta?.deskripsi || 'Ikuti instruksi di layar saat game dimulai.' }); }}
            aria-label={`Cara bermain ${meta?.nama || 'game'}`}
            title="Cara bermain"
            className="grid min-h-[64px] w-16 shrink-0 place-items-center rounded-2xl border-4 border-[#1A1033] bg-[#FFE14D] text-3xl font-black text-[#1A1033] shadow-[5px_5px_0_#1A1033] transition active:translate-x-[3px] active:translate-y-[3px] active:shadow-[2px_2px_0_#1A1033]"
          >?</button>
        </div>

        {/* Toggle Pengamat (Tahap 3) */}
        {!sayaHost && (
          <button
            type="button"
            onClick={() => { putarSuara(saya?.penonton ? 'switchOff' : 'switchOn', { volume: 0.65 }); togglePengamat(!saya?.penonton); }}
            className={`self-start rounded-xl border-2 border-[#1A1033] px-3 py-1.5 text-xs font-black shadow-[2px_2px_0_#1A1033] active:translate-y-[1px] ${saya?.penonton ? 'bg-[#FFE14D] text-[#1A1033]' : 'bg-white text-[#1A1033]'}`}
          >
            {saya?.penonton ? '🎮 Ikut bermain lagi' : '👁️ Masuk Mode Pengamat'}
          </button>
        )}
      </div>

      {/* ───── 3. PILIH & VOTE GAME ───── */}
      <section aria-label="Pilih dan vote game">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <h2 className="text-lg font-black">🎮 Pilih / Vote Game</h2>
          <span className="text-xs font-black tabular-nums opacity-75">
            {rekapVote.sudahVote}/{aktif.length} vote
          </span>
        </div>
        <p className="mb-2.5 text-xs font-bold opacity-75">
          Vote terbanyak otomatis dipilih &amp; langsung dimulai saat semua pemain aktif sudah voting.
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          {daftarOnline.map((g) => {
            const terpilih = g.id === room.mode;
            const jumlahVote = rekapVote.hitung[g.id] || 0;
            const sayaVoteIni = saya?.voteGame === g.id;
            return (
              <div
                key={g.id}
                style={{ background: g.warna }}
                onClick={() => { if (sayaHost) { putarSuara('selectBlobby', { volume: 0.7 }); pilihMode(g.id); } }}
                className={`group flex flex-col overflow-hidden rounded-2xl border-[3px] border-[#1A1033] text-left transition ${
                  terpilih
                    ? 'shadow-[4px_4px_0_#1A1033] ring-4 ring-[#1A1033]/25'
                    : 'opacity-85 hover:opacity-100'
                } ${sayaHost ? 'cursor-pointer' : ''}`}
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden border-b-[3px] border-[#1A1033] bg-white">
                  <VisualGame id={g.id} gambar={g.gambar} nama={g.nama} />
                  {terpilih && (
                    <span className="absolute left-1.5 top-1.5 rounded-lg border-2 border-[#1A1033] bg-[#2EE6A6] px-1.5 py-0.5 text-[10px] font-black text-[#1A1033]">
                      Dipilih
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between gap-1.5 px-2.5 py-2">
                  <div>
                    <span className="block text-sm font-black leading-tight text-[#1A1033]">{g.nama}</span>
                    <span className="mt-0.5 block text-[11px] font-bold tabular-nums text-[#1A1033]/75">
                      {g.maksPemain === g.minPemain ? `${g.minPemain} pemain` : `Min. ${g.minPemain} pemain`}
                      {jumlahVote > 0 ? ` · ${jumlahVote} vote` : ''}
                    </span>
                  </div>
                  {!saya?.penonton && (
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); putarSuara('selectBlobby', { volume: 0.7 }); voteGame(sayaVoteIni ? null : g.id); }}
                      className={`min-h-[32px] w-full rounded-lg border-2 border-[#1A1033] px-2 py-1 text-xs font-black transition active:translate-y-[1px] ${sayaVoteIni ? 'bg-[#1A1033] text-white' : 'bg-white text-[#1A1033]'}`}
                    >
                      {sayaVoteIni ? '✔ Divote' : 'Vote'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-center text-xs font-bold opacity-70">🤳 Kata di dahi, Tabu &amp; Bom Estafet tersedia di mode 1 HP rame-rame.</p>
      </section>

      {meta && (
        <Kartu style={{ background: meta.warna }} className="flex flex-col gap-3">
          <div className="flex items-start gap-3">
            {meta.gambar && (
              <div className="aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-xl border-4 border-[#1A1033] bg-white shadow-[3px_3px_0_#1A1033]">
                <VisualGame id={meta.id} gambar={meta.gambar} nama={meta.nama} eager paksaAnimasi klikUntukLihat />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xl font-black leading-tight">{meta.nama}</p>
              <p className="mt-0.5 text-sm font-medium">{meta.deskripsi}</p>
              <p className="mt-1 text-xs font-black">
                {meta.maksPemain === meta.minPemain ? `Khusus ${meta.minPemain} pemain` : `Minimal ${meta.minPemain} pemain`}
              </p>
            </div>
          </div>
          {Object.entries(meta.opsi).map(([kunci, opsi]) => {
            if (room.mode === 'penyusup' && room.pengaturan.modePeran === 'atur_peran' && (kunci === 'mrWhite' || kunci === 'kategori')) return null;
            const isPeran = kunci === 'penyusup' || kunci === 'mrWhite';
            const isDurasi = kunci === 'durasi' || kunci.startsWith('durasi');
            const maks = isPeran
              ? Math.min(opsi.maks, Math.max(1, batasMusuh(aktif.length)))
              : isDurasi
                ? Math.min(opsi.maks, MAKS_DURASI_DETIK)
                : kunci === 'ronde'
                  ? Math.min(opsi.maks, MAKS_RONDE)
                  : opsi.maks;
            const label = (room.mode === 'penyusup' && kunci === 'penyusup' && room.pengaturan.modePeran === 'atur_peran') ? 'Impostor' : (LABEL_OPSI[kunci] ?? kunci);
            return (
              <div key={kunci} className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-black">{label}:</span>
                {Array.isArray(opsi)
                  ? opsi.map((o) => <Chip key={o} aktif={room.pengaturan[kunci] === o} disabled={!sayaHost} onClick={() => ubahPengaturan(kunci, o)}>{tampilOpsi(kunci, o)}</Chip>)
                  : typeof opsi === 'object'
                    ? <Stepper label={label} nilai={Number(room.pengaturan[kunci]) || 0} min={opsi.min} maks={maks} langkah={opsi.langkah ?? 1} disabled={!sayaHost} onUbah={(v) => ubahPengaturan(kunci, v)} />
                    : [true, false].map((o) => <Chip key={String(o)} aktif={room.pengaturan[kunci] === o} disabled={!sayaHost} onClick={() => ubahPengaturan(kunci, o)}>{o ? 'Aktif' : 'Mati'}</Chip>)}
              </div>
            );
          })}
          {room.mode === 'penyusup' && room.pengaturan.modePeran === 'atur_peran' && (
            <p className="text-sm font-bold">
              👤 Warga: {Math.max(0, aktif.length - Math.max(1, Number(room.pengaturan.penyusup) || 1))} · 🕵️ Impostor: {Math.max(1, Number(room.pengaturan.penyusup) || 1)} (tanpa kata rahasia & tanpa Mr. White).
            </p>
          )}
          {room.mode === 'penyusup' && room.pengaturan.modePeran !== 'atur_peran' && (
            <p className="text-sm font-bold">
              👤 Warga: {Math.max(0, aktif.length - (Number(room.pengaturan.penyusup) || 0) - (Number(room.pengaturan.mrWhite) || 0))}
              {' '}· Kosongkan salah satu (0) kalau tidak mau ada Penyusup / Mr. White, tapi minimal 1 dari keduanya.
            </p>
          )}
          {['penyusup', 'dahi_kata', 'tabu', 'jujur_berani'].includes(room.mode)
            && !(room.mode === 'penyusup' && room.pengaturan.modePeran === 'atur_peran') && (
              <EditorKataKustom
                gameId={room.mode}
                daftar={room.pengaturan.kataKustom || []}
                disabled={!sayaHost}
                onUbah={(list) => ubahPengaturan('kataKustom', list)}
              />
            )}
        </Kartu>
      )}

      {/* ───── 4. KODE RUANGAN (Paling bawah) ───── */}
      <button onClick={bagikan} aria-label="Bagikan kode room" className="mt-auto w-full rounded-2xl border-4 border-[#1A1033] bg-[#5B2EFF] px-4 py-3 text-center text-white shadow-[5px_5px_0_#1A1033] active:translate-y-[2px]">
        <p className="text-xs font-bold opacity-90">{salin ? 'Tautan & kode disalin ✅' : '🃏 Kode ruangan · ketuk untuk bagikan undangan'}</p>
        <p className="text-4xl font-black tracking-[0.28em]">{room.kode}</p>
      </button>

      {/* ───── Modal Kelola Ruangan (dari pojok kanan atas) ───── */}
      {panelKelola && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setPanelKelola(false); }}>
          <div className="anim-pop flex max-h-[90dvh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-2xl border-4 border-[#1A1033] bg-[#FFF8E7] p-5 text-[#1A1033] shadow-[8px_8px_0_#1A1033]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-black">⚙️ Kelola ruangan</h2>
              <button onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setPanelKelola(false); }} className="h-10 w-10 rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] font-black">✕</button>
            </div>

            {/* Akses & Pengaturan Room */}
            <div className="flex flex-col gap-3 rounded-xl border-2 border-[#1A1033] bg-white p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-black">👥 Jumlah peserta</span>
                <Stepper label="Jumlah peserta" nilai={room.maksPeserta ?? 3} min={2} maks={MAKS_PEMAIN} disabled={!sayaHost} onUbah={(v) => ubahKonfigurasiRoom({ maksPeserta: v })} />
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-black">🔑 Siapa yang bisa bergabung?</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'semua', label: '🌐 Semua' },
                    { id: 'teman', label: '👥 Teman' },
                    { id: 'undangan', label: '🔗 Undangan' },
                  ].map((o) => (
                    <button
                      key={o.id}
                      disabled={!sayaHost}
                      onClick={() => { putarSuara('panelTap1', { volume: 0.55 }); ubahKonfigurasiRoom({ siapaBisaGabung: o.id }); }}
                      className={`rounded-xl border-2 border-[#1A1033] py-2 text-xs font-black ${room.siapaBisaGabung === o.id ? 'bg-[#FFE14D]' : 'bg-[#FFF8E7] opacity-70'}`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold">👁️ Izinkan menonton</span>
                <input type="checkbox" disabled={!sayaHost} checked={Boolean(room.izinkanMenonton)} onChange={(e) => ubahKonfigurasiRoom({ izinkanMenonton: e.target.checked })} className="h-5 w-5 accent-[#5B2EFF]" />
              </label>

              <label className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold">🛡️ Host harus menyetujui peserta baru</span>
                <input type="checkbox" disabled={!sayaHost} checked={Boolean(room.perluPersetujuanHost)} onChange={(e) => ubahKonfigurasiRoom({ perluPersetujuanHost: e.target.checked })} className="h-5 w-5 accent-[#5B2EFF]" />
              </label>

              {sayaHost && (
                <Tombol kecil muat warna="#5B2EFF" disabled={gantiKodeMuat} onClick={aksiGantiKode}>
                  {gantiKodeMuat ? 'Mengganti kode…' : '🔄 Ganti kode room'}
                </Tombol>
              )}
            </div>

            {/* Pengaturan Fungsi: Kick pemain & Pindahkan host */}
            <div className="flex flex-col gap-2 rounded-xl border-2 border-[#1A1033] bg-white p-3">
              <p className="text-sm font-black">👑 Peserta di ruangan</p>
              {room.pemain.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#1A1033] bg-[#FFF8E7] px-3 py-2">
                  <span className="truncate text-sm font-bold">{p.avatar} {p.nama}{p.id === room.idHost && ' 👑'}</span>
                  {sayaHost && p.id !== idPemain && (
                    <div className="flex shrink-0 gap-1.5">
                      <button onClick={() => { putarSuara('selectBlobby', { volume: 0.7 }); transferHost(p.id); }} className="rounded-lg border-2 border-[#1A1033] bg-[#5B2EFF] px-2 py-1 text-xs font-black text-white" title="Pindahkan host">
                        👑 Jadi Host
                      </button>
                      <button onClick={() => { putarSuara('takeEject', { volume: 0.75 }); kickPemain(p.id); }} className="rounded-lg border-2 border-[#1A1033] bg-[#FF5CA8] px-2 py-1 text-xs font-black text-[#1A1033]" title="Kick pemain">
                        ✕ Kick
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Tambah teman ke whitelist room */}
            {sayaHost && (
              <div className="flex flex-col gap-2 rounded-xl border-2 border-[#1A1033] bg-white p-3">
                <p className="text-sm font-black">➕ Tambah teman ke room (UID)</p>
                <div className="flex gap-2">
                  <input value={uidTeman} onChange={(e) => setUidTeman(e.target.value)} placeholder="UID teman"
                    className="w-full rounded-xl border-2 border-[#1A1033] bg-[#FFF8E7] px-3 py-2 text-sm font-bold text-[#1A1033] outline-none" />
                  <Tombol kecil tanpaSuara warna="#2EE6A6" terang={false} className="shrink-0" onClick={() => { if (uidTeman.trim()) { putarSuara('plus', { volume: 0.7 }); addTeman(uidTeman); setUidTeman(''); } }}>Add</Tombol>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </Layar>
  );
}
