'use client';
// components/lobi/Lobby.jsx — Penghubung Lobi (GameLobby saat belum masuk room & RuangTunggu mode default Hangout, Tempat Duduk 5x2 berhalaman 1/2–2/2, Chat panjang + Voice di kiri input).
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Copy, Crown,
  Eye, EyeOff, Flag, Gamepad2, HelpCircle, Lightbulb, LogOut, Mic, MicOff,
  PhoneOff, Pin, Plus, PlusCircle, RefreshCw, Send, Settings, Share2,
  ShieldAlert, SlidersHorizontal, Trash2, UserCheck, UserMinus, Users, Volume2, VolumeX, X,
} from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { useVoice } from '@/context/VoiceContext';
import { Layar, Tombol, Kartu, Chip, usePopUp } from '@/components/ui';
import { Stepper } from '@/components/ui/interaksi';
import { LABEL_OPSI, tampilOpsi } from '@/components/ui/label';
import { batasMusuh } from '@/engine/games/penyusup.js';
import { MAKS_PEMAIN } from '@/engine/host.js';
import { MAKS_DURASI_DETIK, MAKS_RONDE } from '@/engine/util.js';
import { OfflineBanner } from '@/components/ui/PWAStatus';
import VisualGame from '@/components/ui/VisualGame';
import EditorKataKustom from '@/components/ui/EditorKataKustom';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { useProfil } from '@/lib/profil';
import { getar, putarSuara } from '@/lib/efek';
import { petakanPesanGalat } from '@/lib/validasi';
import GameLobby from './GameLobby';

const KURSI_PER_HALAMAN = 10; // 5x2

export default function Lobby({ mode, onUbahMode }) {
  const { room } = usePermainan();
  return room ? <RuangTunggu /> : <GameLobby mode={mode} onUbahMode={onUbahMode} />;
}

function RuangTunggu() {
  const {
    room, idPemain, daftarGame, pilihMode, hapusGameRoom, ubahPengaturan, mulai, keluar, galat, setGalat,
    kirimChat, chat, setujuGame, sarankanGame, togglePengamat, kickPemain,
    pindahKeWaitingRoom, daftarWaitingRoom, kembalikanDariWaitingRoom, kickDariWaitingRoom,
    bisaKickHost, sisaKickHostDetik, kickHostVote,
    pindahKursi, laporkanPemain, transferHost, addTeman, ubahKonfigurasiRoom, gantiKodeRoom,
    daftarMenunggu, terimaPeserta, tolakPeserta,
  } = usePermainan();
  const voice = useVoice();
  const { isOnline } = useOnlineStatus();
  const [profil] = useProfil();
  const bicaraMap = voice?.bicaraMap || {};
  const mutedPeers = voice?.mutedPeers || {};
  const { beritahu, tanya } = usePopUp();

  const [salin, setSalin] = useState(false);
  const [mengajukan, setMengajukan] = useState(false);
  const [teksChat, setTeksChat] = useState('');
  const [uidTeman, setUidTeman] = useState('');
  const [panelKelola, setPanelKelola] = useState(false);
  const [gantiKodeMuat, setGantiKodeMuat] = useState(false);
  const [modalGame, setModalGame] = useState(null); // null | 'tambah' | 'ganti' | 'saran'
  const [bukaPengaturanGame, setBukaPengaturanGame] = useState(false);
  const [halamanKursi, setHalamanKursi] = useState(0); // 0 -> 1/2 (1..10), 1 -> 2/2 (11..20)

  // Jendela mengambang saat klik profile di kursi + aksi lokal (pin, sembunyikan, lihat profile)
  const [menuPemainId, setMenuPemainId] = useState(null);
  const [lihatProfilPemain, setLihatProfilPemain] = useState(null);
  const [pinnedIds, setPinnedIds] = useState([]);
  const [hiddenIds, setHiddenIds] = useState([]);
  const [infoAksi, setInfoAksi] = useState('');

  const daftarChatRef = useRef(null);
  const areaKursiRef = useRef(null);

  const daftarOnline = useMemo(() => daftarGame.filter((g) => !g.bukanOnline && g.id !== 'dahi_kata'), [daftarGame]);
  const petaGame = useMemo(() => Object.fromEntries(daftarOnline.map((g) => [g.id, g])), [daftarOnline]);
  const meta = room.mode && room.mode !== 'hangout' ? (petaGame[room.mode] || null) : null;
  const sedangHangout = !meta;
  const sayaHost = room.idHost === idPemain;
  const saya = room.pemain.find((p) => p.id === idPemain);
  const aktif = room.pemain.filter((p) => p.terhubung && !p.penonton);
  const cukup = Boolean(meta && aktif.length >= meta.minPemain);
  const kelebihan = Boolean(meta && meta.maksPemain && aktif.length > meta.maksPemain);
  const masalah = meta?.validasi?.(room.pengaturan, aktif.length) ?? null;
  const poinLobby = room.poinLobby || {};

  // Pemain non-host harus setuju pada 1 game terpilih sebelum mulai
  const jumlahSetuju = meta
    ? aktif.filter((p) => p.id === room.idHost || (p.siap && p.voteGame === room.mode)).length
    : 0;
  const semuaSetuju = Boolean(meta && aktif.length > 0 && jumlahSetuju === aktif.length);
  const sayaSetuju = Boolean(meta && saya && (saya.id === room.idHost || (saya.siap && saya.voteGame === room.mode)));

  const hostPemain = room.pemain.find((p) => p.id === room.idHost);
  const hostTerputus = Boolean(!hostPemain || !hostPemain.terhubung);
  const lainAktifKick = room.pemain.filter((p) => p.id !== room.idHost && p.terhubung);
  const targetVoteKickHost = Math.max(1, Math.min(lainAktifKick.length || 1, Math.ceil(room.pemain.length / 4)));
  const jumlahVoteKickHost = lainAktifKick.filter((p) => p.voteKickHost === room.idHost).length;
  const sayaVoteKickHost = Boolean(saya?.voteKickHost === room.idHost);

  // Daftar saran game dari pemain lain
  const daftarSaran = useMemo(() => {
    return room.pemain
      .filter((p) => !hiddenIds.includes(p.id) && p.terhubung && !p.penonton && p.saranGame && petaGame[p.saranGame] && p.saranGame !== room.mode)
      .map((p) => ({ pemain: p, game: petaGame[p.saranGame] }));
  }, [room.pemain, petaGame, room.mode, hiddenIds]);

  // Susun hingga 20 kursi (2 halaman x 10 kursi 5x2)
  const batasKapasitas = Math.max(2, Math.min(MAKS_PEMAIN, room.maksPeserta || 5));
  const totalSlotSemua = batasKapasitas > KURSI_PER_HALAMAN ? MAKS_PEMAIN : KURSI_PER_HALAMAN;
  const slotsKursi = useMemo(() => {
    const arr = Array.from({ length: totalSlotSemua }, () => null);
    const sisa = [];
    const urutPemain = [...room.pemain].sort((a, b) => {
      const aPin = pinnedIds.includes(a.id) ? 0 : 1;
      const bPin = pinnedIds.includes(b.id) ? 0 : 1;
      if (aPin !== bPin) return aPin - bPin;
      return 0;
    });
    for (const p of urutPemain) {
      if (Number.isInteger(p.kursi) && p.kursi >= 0 && p.kursi < totalSlotSemua && !arr[p.kursi]) {
        arr[p.kursi] = p;
      } else {
        sisa.push(p);
      }
    }
    let idx = 0;
    for (const p of sisa) {
      while (idx < totalSlotSemua && arr[idx]) idx++;
      if (idx < totalSlotSemua) arr[idx] = p;
    }
    return arr;
  }, [room.pemain, totalSlotSemua, pinnedIds]);

  const halaman1Penuh = slotsKursi.slice(0, KURSI_PER_HALAMAN).every(Boolean);
  const adaPemainHalaman2 = slotsKursi.slice(KURSI_PER_HALAMAN).some(Boolean);
  const bolehHalaman2 = batasKapasitas > KURSI_PER_HALAMAN && (halaman1Penuh || adaPemainHalaman2 || halamanKursi === 1);

  useEffect(() => {
    if (halamanKursi === 1 && !bolehHalaman2) setHalamanKursi(0);
  }, [halamanKursi, bolehHalaman2]);

  const slotTampil = slotsKursi.slice(halamanKursi * KURSI_PER_HALAMAN, (halamanKursi + 1) * KURSI_PER_HALAMAN);

  const targetMenuPemain = useMemo(
    () => room.pemain.find((p) => p.id === menuPemainId) || null,
    [room.pemain, menuPemainId]
  );

  // Tutup jendela mengambang saat klik di luar area kursi
  useEffect(() => {
    if (!menuPemainId) return;
    const onDown = (e) => {
      if (areaKursiRef.current && !areaKursiRef.current.contains(e.target)) {
        setMenuPemainId(null);
      }
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [menuPemainId]);

  // Gulir otomatis chat ke pesan terbaru
  useEffect(() => {
    const el = daftarChatRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [chat.length]);

  useEffect(() => {
    if (!infoAksi) return;
    const t = setTimeout(() => setInfoAksi(''), 2800);
    return () => clearTimeout(t);
  }, [infoAksi]);

  async function bagikan() {
    putarSuara('ding', { volume: 0.7 });
    const host = room.pemain.find((p) => p.id === room.idHost);
    const namaHost = host?.nama || 'Host';
    const namaGame = meta?.nama || 'Hangout UnpicHe';
    const url = `${window.location.origin}/?kode=${room.kode}`;
    const teks = `Gabung di UnpicHe bersama ${namaHost}!\n${meta ? `Main bareng ${namaGame}` : 'Ngobrol di Ruang Hangout'} · Kode: ${room.kode}\n${url}`;
    try {
      if (navigator.share) await navigator.share({ title: 'UnpicHe Mabar', text: teks, url });
      else {
        await navigator.clipboard.writeText(teks);
        setSalin(true);
        setTimeout(() => setSalin(false), 1600);
      }
    } catch {}
  }

  async function salinKodeSaja() {
    putarSuara('ding', { volume: 0.65 });
    try {
      await navigator.clipboard.writeText(room.kode);
      setSalin(true);
      setTimeout(() => setSalin(false), 1600);
    } catch {
      await bagikan();
    }
  }

  async function klikKursiKosong(slotIdx) {
    if (slotIdx >= batasKapasitas) {
      setInfoAksi(`Kursi ${slotIdx + 1} terkunci (batas ${batasKapasitas} peserta di Kelola).`);
      return;
    }
    putarSuara('panelTap1', { volume: 0.6 });
    const yakin = await tanya({
      judul: 'Pindah Tempat Duduk?',
      isi: `Apakah kamu ingin pindah ke Kursi ${slotIdx + 1}?`,
      emoji: '💺',
      tombol: [
        { label: 'Batal', warna: '#FFFFFF', nilai: false },
        { label: 'Ya, Pindah', warna: '#2563EB', nilai: true },
      ],
    });
    if (yakin) {
      putarSuara('switchOn', { volume: 0.7 });
      pindahKursi(slotIdx);
    }
  }

  function kirimPesan(e) {
    e?.preventDefault?.();
    const bersih = teksChat.trim();
    if (!bersih) return;
    putarSuara('spitOut2', { volume: 0.7 });
    kirimChat(bersih);
    setTeksChat('');
  }

  async function aksiMulai() {
    setMengajukan(true);
    const b = await mulai();
    setMengajukan(false);
    if (!b.ok) {
      beritahu({ judul: 'Tidak Bisa Memulai', isi: petakanPesanGalat(b.pesan, 'bug'), emoji: '⚠️' });
    }
  }

  async function aksiGantiKode() {
    setGantiKodeMuat(true);
    const r = await gantiKodeRoom();
    setGantiKodeMuat(false);
    if (!r.ok) beritahu({ judul: 'Tidak Bisa Mengganti Kode', isi: petakanPesanGalat(r.pesan, 'bug'), emoji: '⚠️' });
  }

  function togglePinPemain(uid) {
    setPinnedIds((prev) => (prev.includes(uid) ? prev.filter((x) => x !== uid) : [...prev, uid]));
  }

  function toggleSembunyikanPemain(uid) {
    setHiddenIds((prev) => (prev.includes(uid) ? prev.filter((x) => x !== uid) : [...prev, uid]));
  }

  const chatTampil = useMemo(
    () => chat.filter((m) => !hiddenIds.includes(m.id)),
    [chat, hiddenIds]
  );

  return (
    <Layar warna="#F4F7FC" lebar="dashboard">
      {!isOnline && <OfflineBanner isOnline={isOnline} mode="online" onPindahOffline={keluar} />}

      {/* Header Bar */}
      <header className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={keluar}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-2xl bg-rose-500 px-3.5 text-xs font-extrabold text-white shadow-sm active:scale-95 sm:text-sm"
        >
          <LogOut className="h-4 w-4" />
          <span>Keluar</span>
        </button>

        <button
          type="button"
          onClick={salinKodeSaja}
          title="Ketuk untuk menyalin kode ruangan"
          className="inline-flex h-10 items-center gap-2 rounded-2xl border border-blue-200 bg-white px-3.5 text-xs font-extrabold text-slate-900 shadow-sm transition hover:border-[#2563EB] active:scale-95 sm:text-sm"
        >
          <span className="text-slate-400">KODE</span>
          <span className="font-mono tracking-[0.18em] text-[#2563EB]">{room.kode}</span>
          {salin ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-slate-400" />}
        </button>

        <button
          type="button"
          onClick={() => { putarSuara('cassetteOpen', { volume: 0.7 }); setPanelKelola(true); }}
          aria-label="Kelola ruangan"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-2xl border border-slate-200 bg-white px-3.5 text-xs font-extrabold text-slate-800 shadow-sm active:scale-95 sm:text-sm"
        >
          <Settings className="h-4 w-4 text-[#2563EB]" />
          <span>Kelola</span>
        </button>
      </header>

      {infoAksi && (
        <p
          role="status"
          className="rounded-2xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-bold text-[#2563EB] sm:text-sm"
        >
          {infoAksi}
        </p>
      )}

      {/* Bagian 1 (Atas): Tempat Duduk 5x2 (1/2 & 2/2 saat penuh) dengan Latar Gambar Game Jelas */}
      <section aria-label="Tempat duduk" ref={areaKursiRef} className="relative">
        <div className="relative min-h-[250px] overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-4 text-slate-900 shadow-[0_8px_24px_-8px_rgba(15,23,42,0.08)] sm:min-h-[275px] sm:p-5">
          {/* Gambar game muncul jelas (tidak terlalu samar) di latar belakang div tempat duduk */}
          {meta?.gambar && (
            <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={meta.gambar}
                alt=""
                aria-hidden="true"
                className="h-full w-full object-cover opacity-50"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-white/55 via-white/35 to-white/60" />
            </div>
          )}

          <div className="relative z-10 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 rounded-2xl bg-white/85 px-2.5 py-1.5 backdrop-blur-sm">
                <span className="grid h-7 w-7 place-items-center rounded-xl bg-blue-50 text-[#2563EB]">
                  <Users className="h-3.5 w-3.5" />
                </span>
                <div>
                  <h1 className="font-display text-base font-extrabold leading-tight sm:text-lg">
                    Tempat duduk
                  </h1>
                  <p className="text-[11px] font-semibold tabular-nums text-slate-600">
                    {aktif.length}/{room.maksPeserta} terisi · {room.siapaBisaGabung === 'teman' ? 'Teman saja' : room.siapaBisaGabung === 'undangan' ? 'Kode / Undangan' : 'Terbuka Global'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {bolehHalaman2 && (
                  <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white/95 p-1 text-xs font-extrabold text-slate-800 shadow-sm">
                    <button
                      type="button"
                      disabled={halamanKursi === 0}
                      onClick={() => { putarSuara('panelTap1', { volume: 0.5 }); setHalamanKursi(0); }}
                      aria-label="Halaman tempat duduk sebelumnya"
                      className="grid h-7 w-7 place-items-center rounded-lg hover:bg-slate-100 disabled:opacity-35"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="px-1 tabular-nums">{halamanKursi + 1}/2</span>
                    <button
                      type="button"
                      disabled={halamanKursi === 1}
                      onClick={() => { putarSuara('panelTap1', { volume: 0.5 }); setHalamanKursi(1); }}
                      aria-label="Lihat tempat duduk lainnya (2/2)"
                      className="grid h-7 w-7 place-items-center rounded-lg bg-[#2563EB] text-white hover:brightness-105 disabled:bg-slate-100 disabled:text-slate-400 disabled:opacity-35"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={bagikan}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-white/95 px-3 py-1.5 text-xs font-extrabold text-[#2563EB] shadow-sm backdrop-blur-sm transition hover:bg-blue-50 active:scale-95"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>{salin ? 'Disalin!' : 'Undang'}</span>
                </button>
              </div>
            </div>

            {sayaHost && daftarMenunggu.length > 0 && (
              <div className="flex flex-col gap-1.5 rounded-2xl bg-amber-50/95 p-2.5 shadow-sm">
                <p className="text-[11px] font-extrabold text-amber-900">Permintaan masuk ({daftarMenunggu.length}):</p>
                {daftarMenunggu.map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-2 rounded-xl bg-white px-2.5 py-1.5 shadow-sm">
                    <span className="text-xs font-extrabold">{m.avatar} {m.nama}</span>
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => { putarSuara('ding', { volume: 0.75 }); terimaPeserta(m.id, m); }} className="rounded-lg bg-emerald-500 px-2 py-1 text-[11px] font-extrabold text-white">Terima</button>
                      <button type="button" onClick={() => { putarSuara('takeEject', { volume: 0.75 }); tolakPeserta(m.id); }} className="rounded-lg bg-rose-500 px-2 py-1 text-[11px] font-extrabold text-white">Tolak</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {sayaHost && daftarWaitingRoom.length > 0 && (
              <div className="flex flex-col gap-1.5 rounded-2xl border border-indigo-200 bg-indigo-50/95 p-2.5 shadow-sm">
                <p className="text-[11px] font-extrabold text-indigo-950">
                  🚪 Waiting Room ({daftarWaitingRoom.length}/5 kursi — terputus dari obrolan):
                </p>
                {daftarWaitingRoom.map((w) => (
                  <div key={w.id} className="flex items-center justify-between gap-2 rounded-xl bg-white px-2.5 py-1.5 shadow-sm">
                    <span className="min-w-0 truncate text-xs font-extrabold text-slate-800">
                      {w.avatar} {w.nama}
                      {Number.isInteger(w.kursi) ? ` · Kursi ${w.kursi + 1}` : ''}
                    </span>
                    <div className="flex shrink-0 gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          putarSuara('ding', { volume: 0.75 });
                          const r = await kembalikanDariWaitingRoom(w.id);
                          if (!r.ok) setGalat(petakanPesanGalat(r.pesan, 'izin'));
                        }}
                        className="rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-extrabold text-white active:scale-95"
                      >
                        Kembalikan
                      </button>
                      <button
                        type="button"
                        onClick={() => { putarSuara('takeEject', { volume: 0.75 }); kickDariWaitingRoom(w.id); }}
                        className="rounded-lg bg-rose-500 px-2.5 py-1 text-[11px] font-extrabold text-white active:scale-95"
                      >
                        Keluarkan
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Grid Tempat Duduk 5x2 */}
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
              {slotTampil.map((p, idxLokal) => {
                const slotIdx = halamanKursi * KURSI_PER_HALAMAN + idxLokal;
                if (!p) {
                  const terkunci = slotIdx >= batasKapasitas;
                  return (
                    <button
                      key={`kursi-kosong-${slotIdx}`}
                      type="button"
                      onClick={() => klikKursiKosong(slotIdx)}
                      title={terkunci ? `Kursi ${slotIdx + 1} terkunci` : `Pindah ke Kursi ${slotIdx + 1}`}
                      className={`flex min-h-[82px] flex-col items-center justify-center gap-0.5 rounded-2xl border border-dashed p-1.5 text-center backdrop-blur-sm transition active:scale-95 sm:min-h-[88px] ${
                        terkunci
                          ? 'border-slate-300/60 bg-white/55 text-slate-400'
                          : 'border-slate-300 bg-white/80 text-slate-600 hover:border-[#2563EB] hover:bg-blue-50/90 hover:text-[#2563EB]'
                      }`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span className="text-[9px] font-bold leading-tight sm:text-[10px]">
                        {terkunci ? 'Terkunci' : `Kursi ${slotIdx + 1}`}
                      </span>
                    </button>
                  );
                }

                const sedangBicara = Boolean(p.terhubung && bicaraMap[p.id]);
                const isHost = p.id === room.idHost;
                const isSaya = p.id === idPemain;
                const setuju = Boolean(meta && (isHost || (p.siap && p.voteGame === room.mode)));
                const isPinned = pinnedIds.includes(p.id);
                const isHidden = hiddenIds.includes(p.id);
                const isMuted = Boolean(mutedPeers[p.id]);
                const pakaiFotoSaya = isSaya && profil.foto;
                const menuTerbuka = menuPemainId === p.id;

                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      getar(10, 'impactLight');
                      putarSuara('panelTap1', { volume: 0.6 });
                      setMenuPemainId((prev) => (prev === p.id ? null : p.id));
                    }}
                    className={`relative flex min-h-[82px] flex-col items-center justify-center gap-1 rounded-2xl border p-1.5 text-center shadow-sm backdrop-blur-sm transition active:scale-95 sm:min-h-[88px] ${
                      menuTerbuka
                        ? 'border-[#2563EB] bg-blue-50/95 ring-2 ring-blue-500/30'
                        : !p.terhubung
                          ? 'border-rose-200 bg-rose-50/90 opacity-75'
                          : sedangBicara
                            ? 'border-emerald-400 bg-emerald-50/95 ring-2 ring-emerald-400/25'
                            : isPinned
                              ? 'border-amber-400 bg-amber-50/95'
                              : setuju && !p.penonton
                                ? 'border-emerald-300 bg-white/95'
                                : 'border-slate-200/90 bg-white/95'
                    }`}
                  >
                    <div className="absolute right-1 top-1 flex items-center gap-0.5">
                      {isPinned && <Pin className="h-2.5 w-2.5 text-amber-600" />}
                      {isMuted && <VolumeX className="h-2.5 w-2.5 text-rose-500" />}
                      {sedangBicara && <Mic className="h-2.5 w-2.5 text-emerald-600" />}
                      {isHost && <Crown className="h-2.5 w-2.5 text-amber-500" />}
                    </div>

                    {isHidden ? (
                      <div className="grid h-8 w-8 place-items-center rounded-full bg-slate-200 text-slate-500">
                        <EyeOff className="h-3.5 w-3.5" />
                      </div>
                    ) : pakaiFotoSaya ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={profil.foto}
                        alt={p.nama}
                        className="h-8 w-8 rounded-full border border-[#2563EB]/40 object-cover shadow-sm"
                      />
                    ) : (
                      <div
                        style={{ background: isSaya ? (profil.warnaBanner || '#2563EB') : isHost ? '#2563EB' : '#E2E8F0' }}
                        className={`grid h-8 w-8 place-items-center rounded-full text-base shadow-sm ${
                          isSaya || isHost ? 'text-white' : 'text-slate-900'
                        }`}
                      >
                        {p.avatar}
                      </div>
                    )}

                    <div className="w-full min-w-0">
                      <p className="font-display truncate text-[10px] font-extrabold leading-tight text-slate-900 sm:text-[11px]">
                        {isHidden ? 'Disembunyikan' : p.nama}
                      </p>
                      <p
                        className={`truncate text-[9px] font-bold leading-tight ${
                          !p.terhubung
                            ? 'text-rose-600'
                            : p.penonton
                              ? 'text-violet-700'
                              : isHost
                                ? 'text-[#2563EB]'
                                : sedangHangout
                                  ? 'text-slate-500'
                                  : setuju
                                    ? 'text-emerald-600'
                                    : 'text-slate-500'
                        }`}
                      >
                        {!p.terhubung
                          ? 'Putus'
                          : p.penonton
                            ? 'Pengamat'
                            : isHost
                              ? 'Host'
                              : sedangHangout
                                ? 'Hangout'
                                : setuju
                                  ? 'Setuju ✓'
                                  : 'Menunggu'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Jendela Mengambang Aksi Profil Pemain (bukan pop up penuh layar) */}
        {targetMenuPemain && (
          <div
            role="menu"
            aria-label={`Menu profil ${targetMenuPemain.nama}`}
            className="anim-pop absolute right-2 top-full z-40 mt-2 w-64 rounded-2xl border border-slate-200 bg-white/95 p-2 text-slate-900 shadow-2xl backdrop-blur-md sm:right-4"
          >
            <div className="mb-1.5 flex items-center justify-between gap-2 border-b border-slate-100 px-2 pb-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blue-50 text-base">
                  {targetMenuPemain.avatar}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-slate-900">
                    {targetMenuPemain.nama}{targetMenuPemain.id === idPemain ? ' (kamu)' : ''}
                  </p>
                  <p className="truncate text-[10px] font-semibold text-slate-500">
                    {targetMenuPemain.id === room.idHost ? 'Host Ruangan' : targetMenuPemain.penonton ? 'Pengamat' : 'Peserta'}
                    {poinLobby[targetMenuPemain.id] > 0 ? ` · 🏆 ${poinLobby[targetMenuPemain.id]}` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMenuPemainId(null)}
                aria-label="Tutup menu pengguna"
                className="grid h-7 w-7 place-items-center rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-col gap-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setLihatProfilPemain(targetMenuPemain);
                  setMenuPemainId(null);
                }}
                className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-slate-700 hover:bg-slate-100"
              >
                <UserCheck className="h-3.5 w-3.5 text-[#2563EB]" />
                <span>Lihat profile</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  togglePinPemain(targetMenuPemain.id);
                  setMenuPemainId(null);
                }}
                className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-slate-700 hover:bg-slate-100"
              >
                <Pin className="h-3.5 w-3.5 text-amber-600" />
                <span>{pinnedIds.includes(targetMenuPemain.id) ? 'Lepas pin pengguna' : 'Pin pengguna'}</span>
              </button>

              {targetMenuPemain.id !== idPemain && (
                <button
                  type="button"
                  onClick={() => {
                    voice?.toggleMutePeer?.(targetMenuPemain.id);
                    setInfoAksi(mutedPeers[targetMenuPemain.id] ? `${targetMenuPemain.nama} tidak dibisukan lagi.` : `${targetMenuPemain.nama} dibisukan (Mute).`);
                    setMenuPemainId(null);
                  }}
                  className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-slate-700 hover:bg-slate-100"
                >
                  {mutedPeers[targetMenuPemain.id] ? <Volume2 className="h-3.5 w-3.5 text-emerald-600" /> : <VolumeX className="h-3.5 w-3.5 text-slate-600" />}
                  <span>{mutedPeers[targetMenuPemain.id] ? 'Unmute' : 'Mute'}</span>
                </button>
              )}

              {targetMenuPemain.id !== idPemain && (
                <button
                  type="button"
                  onClick={() => {
                    toggleSembunyikanPemain(targetMenuPemain.id);
                    setMenuPemainId(null);
                  }}
                  className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-slate-700 hover:bg-slate-100"
                >
                  <EyeOff className="h-3.5 w-3.5 text-slate-600" />
                  <span>{hiddenIds.includes(targetMenuPemain.id) ? 'Tampilkan pengguna' : 'Sembunyikan pengguna'}</span>
                </button>
              )}

              {targetMenuPemain.id !== idPemain && (
                <button
                  type="button"
                  onClick={async () => {
                    const target = targetMenuPemain;
                    setMenuPemainId(null);
                    const res = await laporkanPemain(target);
                    if (res.ok) setInfoAksi(`Pengguna ${target.nama} berhasil dilaporkan.`);
                    else setGalat(petakanPesanGalat(res.pesan, 'bug'));
                  }}
                  className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-amber-700 hover:bg-amber-50"
                >
                  <Flag className="h-3.5 w-3.5 text-amber-600" />
                  <span>Laporkan</span>
                </button>
              )}

              {sayaHost && targetMenuPemain.id !== idPemain && (
                <>
                  <div className="my-1 border-t border-slate-100" />
                  <button
                    type="button"
                    onClick={() => {
                      putarSuara('selectBlobby', { volume: 0.7 });
                      transferHost(targetMenuPemain.id);
                      setMenuPemainId(null);
                    }}
                    className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[#2563EB] hover:bg-blue-50"
                  >
                    <Crown className="h-3.5 w-3.5" />
                    <span>Jadikan host</span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      const target = targetMenuPemain;
                      setMenuPemainId(null);
                      putarSuara('takeEject', { volume: 0.7 });
                      const res = await pindahKeWaitingRoom(target.id);
                      if (res.ok) setInfoAksi(`${target.nama} dipindahkan ke waiting room.`);
                      else setGalat(petakanPesanGalat(res.pesan, 'izin'));
                    }}
                    className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-slate-700 hover:bg-slate-100"
                  >
                    <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
                    <span>Pindahkan ke waiting room</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      putarSuara('takeEject', { volume: 0.75 });
                      kickPemain(targetMenuPemain.id);
                      setMenuPemainId(null);
                    }}
                    className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-rose-600 hover:bg-rose-50"
                  >
                    <UserMinus className="h-3.5 w-3.5" />
                    <span>Keluarkan dari grup</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Kartu Mengambang Ringkas Lihat Profile */}
      {lihatProfilPemain && (
        <div className="anim-pop flex items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-white px-4 py-3 text-slate-900 shadow-lg">
          <div className="flex min-w-0 items-center gap-3">
            {lihatProfilPemain.id === idPemain && profil.foto ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={profil.foto} alt={lihatProfilPemain.nama} className="h-11 w-11 shrink-0 rounded-full object-cover" />
            ) : (
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-blue-50 text-2xl">
                {lihatProfilPemain.avatar}
              </span>
            )}
            <div className="min-w-0">
              <p className="font-display truncate text-sm font-extrabold">
                {lihatProfilPemain.nama}{lihatProfilPemain.id === room.idHost ? ' 👑' : ''}
              </p>
              <p className="truncate text-xs font-medium text-slate-500">
                {lihatProfilPemain.id === idPemain && profil.bio
                  ? profil.bio
                  : `UID: ${lihatProfilPemain.id.slice(0, 10)}… · 🏆 ${poinLobby[lihatProfilPemain.id] || 0} poin`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLihatProfilPemain(null)}
            aria-label="Tutup profil"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Bagian 2: Kolom Chat Lebih Panjang + Pilihan Manual 1 Game */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Kolom Chat Lebih Panjang (div:nth-of-type(1)) */}
        <div className="flex flex-col gap-3 lg:col-span-6">
          <Kartu className="flex min-h-[380px] flex-1 flex-col gap-3 sm:min-h-[430px]">
            {!sayaHost && room.pemain.length > 1 && (bisaKickHost || (hostTerputus && sisaKickHostDetik > 0)) && (
              <div className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-xs font-bold ${
                bisaKickHost ? 'border-rose-200 bg-rose-50 text-rose-900' : 'border-amber-200 bg-amber-50 text-amber-900'
              }`}>
                {bisaKickHost ? (
                  <>
                    <div className="min-w-0 flex-1">
                      <p className="font-extrabold">⚠️ Host terputus ≥ 1 menit</p>
                      <p className="text-[11px] font-semibold tabular-nums text-rose-700">
                        Persetujuan Kick Host: {jumlahVoteKickHost}/{targetVoteKickHost} pemain (min. 1/4)
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={sayaVoteKickHost}
                      onClick={() => { putarSuara('takeEject', { volume: 0.75 }); kickHostVote(); }}
                      className="shrink-0 rounded-xl bg-rose-600 px-3 py-2 text-xs font-extrabold text-white shadow-sm transition active:scale-95 disabled:bg-emerald-600"
                    >
                      {sayaVoteKickHost ? `Menunggu (${jumlahVoteKickHost}/${targetVoteKickHost})` : 'Kick Host'}
                    </button>
                  </>
                ) : (
                  <p className="w-full text-[11px] font-bold">
                    ⏳ Host terputus — tombol Kick Host muncul dalam <span className="tabular-nums">{sisaKickHostDetik}d</span>
                  </p>
                )}
              </div>
            )}

            {/* Daftar Pesan Chat Lebih Panjang */}
            <div
              ref={daftarChatRef}
              className="flex min-h-[290px] flex-1 flex-col overflow-y-auto rounded-2xl border border-slate-100 bg-slate-50/80 p-3 sm:min-h-[340px]"
            >
              {chatTampil.length === 0 ? (
                <div className="m-auto max-w-xs text-center">
                  <p className="text-sm font-bold text-slate-500">Belum ada obrolan</p>
                  <p className="mt-0.5 text-xs font-medium text-slate-400">
                    Ngobrol di sini atau tekan tombol mik di kiri kolom ketik untuk voice chat.
                  </p>
                </div>
              ) : (
                <div className="mt-auto flex flex-col gap-2">
                  {chatTampil.map((m, i) => {
                    const punyaSaya = m.id === idPemain;
                    return (
                      <div key={m.t ? `${m.id}-${m.t}-${i}` : i} className={`flex flex-col ${punyaSaya ? 'items-end' : 'items-start'}`}>
                        <span className="px-1 text-[11px] font-bold text-slate-400">
                          {m.avatar} {m.nama}{punyaSaya ? ' (kamu)' : ''}
                        </span>
                        <span
                          className={`mt-0.5 max-w-[85%] break-words rounded-2xl px-3.5 py-2 text-sm font-semibold shadow-sm ${
                            punyaSaya ? 'bg-[#2563EB] text-white' : 'border border-slate-200/70 bg-white text-slate-800'
                          }`}
                        >
                          {m.teks}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Input Pesan dengan Tombol Voice Chat di Kiri Input */}
            <form onSubmit={kirimPesan} className="flex items-center gap-1.5">
              {!voice?.aktifVoice ? (
                <button
                  type="button"
                  onClick={() => {
                    putarSuara('switchOn', { volume: 0.65 });
                    voice?.gabungVoice?.('buka');
                  }}
                  aria-label="Aktifkan Voice Chat"
                  title="Gabung Voice Chat"
                  className="grid h-[44px] w-[44px] shrink-0 place-items-center rounded-2xl border border-slate-200 bg-slate-100 text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-600 active:scale-95"
                >
                  <MicOff className="h-4 w-4" />
                </button>
              ) : (
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      const target = voice.modeMic === 'buka' ? 'mati' : 'buka';
                      putarSuara(target === 'buka' ? 'switchOn' : 'switchOff', { volume: 0.6 });
                      voice.ubahModeMic(target);
                    }}
                    aria-label={voice.modeMic === 'buka' ? 'Matikan mikrofon' : 'Nyalakan mikrofon'}
                    title={voice.modeMic === 'buka' ? 'Mic Aktif (ketuk untuk bisu)' : 'Mic Bisu (ketuk untuk nyala)'}
                    className={`grid h-[44px] w-[40px] place-items-center rounded-2xl transition active:scale-95 ${
                      voice.modeMic === 'buka' ? 'bg-emerald-500 text-white shadow-sm' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {voice.modeMic === 'buka' ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => { putarSuara('switchOff', { volume: 0.6 }); voice.keluarVoice(); }}
                    aria-label="Keluar dari Voice Chat"
                    title="Putuskan Voice Chat"
                    className="grid h-[44px] w-[36px] place-items-center rounded-2xl bg-rose-500 text-white active:scale-95"
                  >
                    <PhoneOff className="h-4 w-4" />
                  </button>
                </div>
              )}

              <input
                value={teksChat}
                onChange={(e) => setTeksChat(e.target.value)}
                placeholder="Ketik pesan…"
                maxLength={200}
                aria-label="Kolom chat"
                className="min-h-[44px] min-w-0 flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-900 outline-none transition focus:border-[#2563EB] focus:bg-white"
              />

              <button
                type="submit"
                disabled={!teksChat.trim()}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-2xl bg-[#2563EB] px-4 text-sm font-extrabold text-white shadow-sm transition active:scale-95 disabled:opacity-45"
              >
                <Send className="h-4 w-4" />
                <span>Kirim</span>
              </button>
            </form>

            {voice?.aktifVoice && voice.galatVoice && (
              <p className="rounded-xl bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-900">
                ⚠️ {voice.galatVoice}
              </p>
            )}
          </Kartu>
        </div>

        {/* Kolom Permainan: Default Hangout (tak ada game), Host Tambah Manual 1 Game atau Ganti Game */}
        <div className="flex flex-col gap-3 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-extrabold leading-tight">
                {sedangHangout ? 'Mode Hangout' : 'Permainan (1 Game)'}
              </h2>
              <p className="text-xs font-semibold tabular-nums text-slate-500">
                {sedangHangout
                  ? 'Belum ada game dipilih'
                  : `${jumlahSetuju}/${aktif.length} setuju · ganti untuk ubah game`}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {!sayaHost && (
                <button
                  type="button"
                  onClick={() => { putarSuara(saya?.penonton ? 'switchOff' : 'switchOn', { volume: 0.65 }); togglePengamat(!saya?.penonton); }}
                  className={`inline-flex min-h-[38px] items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-extrabold transition active:scale-95 ${
                    saya?.penonton ? 'border-amber-300 bg-amber-100 text-amber-950' : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>{saya?.penonton ? 'Ikut Main' : 'Pengamat'}</span>
                </button>
              )}

              {sayaHost && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      putarSuara('cassetteOpen', { volume: 0.7 });
                      setModalGame(sedangHangout ? 'tambah' : 'ganti');
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl bg-[#2563EB] px-3.5 py-2 text-xs font-extrabold text-white shadow-md transition hover:brightness-105 active:scale-95 sm:text-sm"
                  >
                    {sedangHangout ? <PlusCircle className="h-4 w-4" /> : <RefreshCw className="h-3.5 w-3.5" />}
                    <span>{sedangHangout ? 'Tambah Game' : 'Ganti Game'}</span>
                  </button>
                  {!sedangHangout && (
                    <button
                      type="button"
                      onClick={() => {
                        putarSuara('remove', { volume: 0.7 });
                        hapusGameRoom();
                        setBukaPengaturanGame(false);
                      }}
                      aria-label="Hapus game"
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-extrabold text-rose-600 shadow-sm transition hover:bg-rose-500 hover:text-white active:scale-95 sm:text-sm"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus Game</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Tampilan Default Hangout (Belum ada game) */}
          {sedangHangout && (
            <Kartu className="flex flex-col items-center gap-3 py-7 text-center">
              <div className="grid h-14 w-14 place-items-center rounded-2xl bg-blue-50 text-[#2563EB]">
                <Gamepad2 className="h-7 w-7" />
              </div>
              <div>
                <p className="font-display text-base font-extrabold text-slate-900">
                  Belum Ada Game yang Ditambahkan
                </p>
                <p className="mt-1 max-w-xs text-xs font-medium text-slate-500">
                  {sayaHost
                    ? 'Ruangan dimulai dalam mode Hangout. Tekan tombol Tambah Game untuk memilih 1 game.'
                    : 'Ruangan dalam mode Hangout. Tunggu Host menambah game atau sarankan game pilihanmu!'}
                </p>
              </div>
              {sayaHost ? (
                <button
                  type="button"
                  onClick={() => { putarSuara('cassetteOpen', { volume: 0.7 }); setModalGame('tambah'); }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#2563EB] px-5 py-2.5 text-sm font-extrabold text-white shadow-md transition hover:brightness-105 active:scale-95"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>Tambah Game Sekarang</span>
                </button>
              ) : !saya?.penonton && (
                <button
                  type="button"
                  onClick={() => { putarSuara('cassetteOpen', { volume: 0.65 }); setModalGame('saran'); }}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-2.5 text-sm font-extrabold text-amber-900 shadow-sm transition hover:bg-amber-100 active:scale-95"
                >
                  <Lightbulb className="h-4 w-4" />
                  <span>Sarankan Game ke Host</span>
                </button>
              )}
            </Kartu>
          )}

          {/* Kartu 1 Game Terpilih — Tekan game untuk mengatur */}
          {meta && (
            <button
              type="button"
              onClick={() => {
                getar(10, 'impactLight');
                putarSuara(bukaPengaturanGame ? 'cassetteClose' : 'panelTap', { volume: 0.65 });
                setBukaPengaturanGame((v) => !v);
              }}
              aria-expanded={bukaPengaturanGame}
              className="group flex w-full flex-col gap-3 rounded-3xl border border-slate-200/90 bg-white p-4 text-left shadow-sm transition hover:border-[#2563EB] hover:shadow-md active:scale-[0.99]"
            >
              <div className="flex items-start gap-3">
                <div className="aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm">
                  <VisualGame id={meta.id} gambar={meta.gambar} nama={meta.nama} eager paksaAnimasi />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#2563EB]">
                      1 Game Dipilih
                    </span>
                    <span className="text-xs font-bold tabular-nums text-slate-500">
                      {meta.maksPemain === meta.minPemain ? `${meta.minPemain} pemain` : `Min. ${meta.minPemain} pemain`}
                    </span>
                  </div>
                  <p className="font-display mt-0.5 truncate text-lg font-extrabold leading-tight text-slate-900">
                    {meta.nama}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs font-medium text-slate-600">
                    {meta.deskripsi}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-2xl bg-blue-50/80 px-3.5 py-2 text-xs font-extrabold text-[#2563EB]">
                <span className="inline-flex items-center gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Tekan game untuk mengatur</span>
                </span>
                {bukaPengaturanGame ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </div>
            </button>
          )}

          {/* Div Pengaturan Game — HANYA MUNCUL SAAT GAME DITEKAN */}
          {meta && bukaPengaturanGame && (
            <Kartu className="anim-pop flex flex-col gap-3 border-blue-200">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-[#2563EB]" />
                  <h3 className="font-display text-base font-extrabold">Pengaturan {meta.nama}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => { putarSuara('cassetteClose', { volume: 0.6 }); setBukaPengaturanGame(false); }}
                  aria-label="Tutup pengaturan game"
                  className="grid h-8 w-8 place-items-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {!sayaHost && (
                <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500">
                  Hanya host yang dapat mengubah pengaturan game ini.
                </p>
              )}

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
                  <div key={kunci} className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-slate-700">{label}:</span>
                    {Array.isArray(opsi)
                      ? <div className="flex flex-wrap gap-1.5">{opsi.map((o) => <Chip key={o} aktif={room.pengaturan[kunci] === o} disabled={!sayaHost} onClick={() => ubahPengaturan(kunci, o)}>{tampilOpsi(kunci, o)}</Chip>)}</div>
                      : typeof opsi === 'object'
                        ? <Stepper label={label} nilai={Number(room.pengaturan[kunci]) || 0} min={opsi.min} maks={maks} langkah={opsi.langkah ?? 1} disabled={!sayaHost} onUbah={(v) => ubahPengaturan(kunci, v)} />
                        : <div className="flex gap-1.5">{[true, false].map((o) => <Chip key={String(o)} aktif={room.pengaturan[kunci] === o} disabled={!sayaHost} onClick={() => ubahPengaturan(kunci, o)}>{o ? 'Aktif' : 'Mati'}</Chip>)}</div>}
                  </div>
                );
              })}

              {room.mode === 'penyusup' && room.pengaturan.modePeran === 'atur_peran' && (
                <p className="rounded-2xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
                  👤 Warga: {Math.max(0, aktif.length - Math.max(1, Number(room.pengaturan.penyusup) || 1))} · 🕵️ Impostor: {Math.max(1, Number(room.pengaturan.penyusup) || 1)} (tanpa kata rahasia &amp; tanpa Mr. White).
                </p>
              )}
              {room.mode === 'penyusup' && room.pengaturan.modePeran !== 'atur_peran' && (
                <p className="rounded-2xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
                  👤 Warga: {Math.max(0, aktif.length - (Number(room.pengaturan.penyusup) || 0) - (Number(room.pengaturan.mrWhite) || 0))} · Minimal 1 Penyusup atau Mr. White aktif.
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

          {/* Persetujuan Pemain & Saran Game Lain saat game sudah ditambahkan */}
          {meta && !saya?.penonton && !sayaHost && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  putarSuara(sayaSetuju ? 'poof' : 'switchOn', { volume: 0.7 });
                  setujuGame(!sayaSetuju);
                }}
                className={`flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-sm font-extrabold shadow-sm transition active:scale-95 ${
                  sayaSetuju
                    ? 'bg-emerald-500 text-white'
                    : 'border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                }`}
              >
                <Check className="h-4 w-4" />
                <span>{sayaSetuju ? 'Setuju Main ✓' : 'Setuju Main'}</span>
              </button>

              <button
                type="button"
                onClick={() => { putarSuara('cassetteOpen', { volume: 0.65 }); setModalGame('saran'); }}
                className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm font-extrabold text-amber-900 shadow-sm transition hover:bg-amber-100 active:scale-95"
              >
                <Lightbulb className="h-4 w-4" />
                <span>Sarankan Game Lain</span>
              </button>
            </div>
          )}

          {saya?.penonton && (
            <div className="flex items-center justify-center rounded-2xl bg-violet-100 px-4 py-3 text-center text-sm font-extrabold text-violet-900">
              👁️ Mode Pengamat aktif — menonton saat game mulai
            </div>
          )}

          {/* Saran Game dari Pemain */}
          {daftarSaran.length > 0 && (
            <div className="flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50/80 p-3">
              <p className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
                <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                <span>Saran game dari pemain:</span>
              </p>
              <div className="flex flex-col gap-1.5">
                {daftarSaran.map(({ pemain, game }) => (
                  <div key={pemain.id} className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 shadow-sm">
                    <span className="min-w-0 truncate text-xs font-bold text-slate-800 sm:text-sm">
                      {pemain.avatar} <b>{pemain.nama}</b> menyarankan <b>{game.nama}</b>
                    </span>
                    {sayaHost && (
                      <button
                        type="button"
                        onClick={() => {
                          putarSuara('selectBlobby', { volume: 0.7 });
                          pilihMode(game.id);
                          setBukaPengaturanGame(false);
                        }}
                        className="shrink-0 rounded-xl bg-[#2563EB] px-3 py-1.5 text-xs font-extrabold text-white active:scale-95"
                      >
                        {sedangHangout ? 'Pilih' : 'Ganti ke Ini'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {masalah && sayaHost && cukup && (
            <p role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-900">
              ⚠️ {masalah}
            </p>
          )}

          {/* Tombol Mulai (Host) / Info Status + Cara Main */}
          {meta && (
            <div className="flex items-stretch gap-2">
              {sayaHost ? (
                <Tombol
                  muat
                  className="min-w-0 flex-1"
                  onClick={aksiMulai}
                  disabled={!cukup || kelebihan || !semuaSetuju || mengajukan || Boolean(masalah)}
                >
                  {!cukup
                    ? `Butuh min. ${meta.minPemain} pemain`
                    : kelebihan
                      ? `Maks. ${meta.maksPemain} pemain`
                      : masalah
                        ? 'Periksa aturan dulu'
                        : !semuaSetuju
                          ? `Menunggu semua setuju (${jumlahSetuju}/${aktif.length})`
                          : '🚀 Mulai Main!'}
                </Tombol>
              ) : (
                <div className="flex min-h-[56px] min-w-0 flex-1 items-center justify-center rounded-2xl border border-slate-200 bg-white px-4 py-3 text-center text-sm font-extrabold text-slate-700 shadow-sm">
                  {sayaSetuju
                    ? semuaSetuju
                      ? '✅ Semua pemain setuju! Menunggu Host memulai…'
                      : `✅ Kamu setuju (${jumlahSetuju}/${aktif.length} setuju)`
                    : 'Tekan "Setuju Main" atau "Sarankan Game Lain"'}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  putarSuara('panelTap', { volume: 0.6 });
                  beritahu({
                    gameId: meta.id,
                    gambar: meta.gambar,
                    judul: `Cara main ${meta.nama}`,
                    isi: meta.deskripsi || 'Ikuti instruksi di layar saat game dimulai.',
                  });
                }}
                aria-label={`Cara bermain ${meta.nama}`}
                title="Cara bermain"
                className="grid min-h-[56px] w-14 shrink-0 place-items-center rounded-2xl bg-amber-400 text-slate-950 shadow-md active:scale-95"
              >
                <HelpCircle className="h-6 w-6" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modal Tambah / Ganti 1 Game (Host) atau Sarankan Game Lain (Pemain) */}
      {modalGame && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setModalGame(null); }}
        >
          <div
            className="anim-pop flex max-h-[88dvh] w-full max-w-2xl flex-col gap-3 overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-extrabold">
                  {modalGame === 'tambah'
                    ? 'Tambah 1 Game'
                    : modalGame === 'ganti'
                      ? 'Ganti Game (Pilih 1)'
                      : 'Sarankan Game Lain'}
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  {modalGame === 'saran'
                    ? 'Pilih 1 game lain untuk diusulkan ke Host.'
                    : 'Hanya 1 game yang bisa dipilih. Memilih game baru akan mengganti game saat ini.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setModalGame(null); }}
                aria-label="Tutup pilihan game"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-rose-500 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modalGame === 'ganti' && (
              <button
                type="button"
                onClick={() => {
                  putarSuara('cassetteClose', { volume: 0.65 });
                  pilihMode('hangout');
                  setBukaPengaturanGame(false);
                  setModalGame(null);
                }}
                className="rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-left text-xs font-extrabold text-slate-700 hover:bg-slate-100"
              >
                💬 Kosongkan game (Kembali ke Mode Hangout)
              </button>
            )}

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {daftarOnline.map((g) => {
                const terpilih = g.id === room.mode;
                return (
                  <button
                    key={g.id}
                    type="button"
                    disabled={terpilih}
                    onClick={() => {
                      putarSuara('selectBlobby', { volume: 0.7 });
                      if (modalGame === 'tambah' || modalGame === 'ganti') {
                        pilihMode(g.id);
                        setBukaPengaturanGame(false);
                      } else {
                        sarankanGame(g.id);
                      }
                      setModalGame(null);
                    }}
                    style={{ background: g.warna || '#2563EB' }}
                    className={`group relative flex flex-col overflow-hidden rounded-3xl border-2 text-left transition active:scale-[0.98] disabled:opacity-55 ${
                      terpilih ? 'border-[#2563EB] ring-4 ring-blue-500/20' : 'border-slate-200 hover:border-[#2563EB]'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-white">
                      <VisualGame id={g.id} gambar={g.gambar} nama={g.nama} />
                      {terpilih && (
                        <span className="absolute left-2 top-2 rounded-lg bg-[#2563EB] px-2 py-0.5 text-[10px] font-extrabold text-white shadow">
                          Sedang Dipilih
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col justify-between gap-1 bg-white px-3 py-2.5 text-slate-900">
                      <span className="font-display block truncate text-xs font-extrabold leading-tight sm:text-sm">
                        {g.nama}
                      </span>
                      <span className="text-[11px] font-semibold tabular-nums text-slate-500">
                        {g.maksPemain === g.minPemain ? `${g.minPemain} pemain` : `Min. ${g.minPemain} pemain`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="text-center text-xs font-medium text-slate-500">
              🤳 Kata di dahi, Tabu &amp; Bom Estafet tersedia di Mode 1 HP.
            </p>
          </div>
        </div>
      )}

      {/* Modal Kelola Ruangan */}
      {panelKelola && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setPanelKelola(false); }}
        >
          <div
            className="anim-pop flex max-h-[90dvh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-extrabold">⚙️ Kelola Ruangan</h2>
              <button
                type="button"
                onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setPanelKelola(false); }}
                className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-rose-500 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl bg-slate-50 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold">👥 Jumlah peserta</span>
                <Stepper label="Jumlah peserta" nilai={room.maksPeserta ?? 5} min={2} maks={MAKS_PEMAIN} disabled={!sayaHost} onUbah={(v) => ubahKonfigurasiRoom({ maksPeserta: v })} />
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-extrabold">🔑 Siapa yang bisa bergabung?</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'semua', label: '🌐 Semua' },
                    { id: 'teman', label: '👥 Teman' },
                    { id: 'undangan', label: '🔗 Kode / Undangan' },
                  ].map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      disabled={!sayaHost}
                      onClick={() => { putarSuara('panelTap1', { volume: 0.55 }); ubahKonfigurasiRoom({ siapaBisaGabung: o.id }); }}
                      className={`rounded-xl border py-2 text-xs font-extrabold ${
                        room.siapaBisaGabung === o.id ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]' : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-700">👁️ Izinkan menonton</span>
                <input type="checkbox" disabled={!sayaHost} checked={Boolean(room.izinkanMenonton)} onChange={(e) => ubahKonfigurasiRoom({ izinkanMenonton: e.target.checked })} className="h-5 w-5 accent-[#2563EB]" />
              </label>

              <label className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-700">🛡️ Host harus menyetujui peserta baru</span>
                <input type="checkbox" disabled={!sayaHost} checked={Boolean(room.perluPersetujuanHost)} onChange={(e) => ubahKonfigurasiRoom({ perluPersetujuanHost: e.target.checked })} className="h-5 w-5 accent-[#2563EB]" />
              </label>

              {sayaHost && (
                <Tombol kecil muat warna="#2563EB" disabled={gantiKodeMuat} onClick={aksiGantiKode}>
                  {gantiKodeMuat ? 'Mengganti kode…' : '🔄 Ganti kode room'}
                </Tombol>
              )}
            </div>

            {sayaHost && (
              <div className="flex flex-col gap-2 rounded-2xl bg-slate-50 p-3.5">
                <p className="text-sm font-extrabold">➕ Tambah teman ke room (UID)</p>
                <div className="flex gap-2">
                  <input value={uidTeman} onChange={(e) => setUidTeman(e.target.value)} placeholder="UID teman"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-[#2563EB]" />
                  <Tombol kecil tanpaSuara warna="#10B981" className="shrink-0" onClick={() => { if (uidTeman.trim()) { putarSuara('plus', { volume: 0.7 }); addTeman(uidTeman); setUidTeman(''); } }}>Add</Tombol>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </Layar>
  );
}

/** Ruangan Khusus Waiting Room (Maksimal 5 Kursi, terputus total dari obrolan & voice chat room utama). */
export function WaitingRoomView() {
  const {
    diWaitingRoom, waitingRoomList, idPemain, keluarWaitingRoom, pindahKursiWaitingRoom,
  } = usePermainan();
  const { isOnline } = useOnlineStatus();
  const { tanya } = usePopUp();
  const [profil] = useProfil();

  if (!diWaitingRoom) return null;

  const slots = Array.from({ length: 5 }, () => null);
  const sisa = [];
  for (const w of waitingRoomList) {
    if (Number.isInteger(w.kursi) && w.kursi >= 0 && w.kursi < 5 && !slots[w.kursi]) {
      slots[w.kursi] = w;
    } else {
      sisa.push(w);
    }
  }
  let idx = 0;
  for (const w of sisa) {
    while (idx < 5 && slots[idx]) idx++;
    if (idx < 5) slots[idx] = w;
  }

  async function klikKursiKosong(slotIdx) {
    putarSuara('panelTap1', { volume: 0.6 });
    const yakin = await tanya({
      judul: 'Pindah Tempat Duduk?',
      isi: `Apakah kamu ingin pindah ke Kursi ${slotIdx + 1} di Waiting Room?`,
      emoji: '💺',
      tombol: [
        { label: 'Batal', warna: '#FFFFFF', nilai: false },
        { label: 'Ya, Pindah', warna: '#2563EB', nilai: true },
      ],
    });
    if (yakin) {
      putarSuara('switchOn', { volume: 0.7 });
      pindahKursiWaitingRoom(slotIdx);
    }
  }

  return (
    <Layar warna="#F4F7FC" lebar="dashboard">
      {!isOnline && <OfflineBanner isOnline={isOnline} mode="online" onPindahOffline={keluarWaitingRoom} />}

      <header className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={keluarWaitingRoom}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-2xl bg-rose-500 px-3.5 text-xs font-extrabold text-white shadow-sm active:scale-95 sm:text-sm"
        >
          <LogOut className="h-4 w-4" />
          <span>Keluar</span>
        </button>

        <div className="inline-flex h-10 items-center gap-2 rounded-2xl border border-indigo-200 bg-white px-3.5 text-xs font-extrabold text-slate-900 shadow-sm sm:text-sm">
          <span className="text-slate-400">WAITING ROOM</span>
          <span className="font-mono tracking-[0.18em] text-[#2563EB]">{diWaitingRoom.kode}</span>
        </div>
      </header>

      <Kartu className="flex flex-col gap-4 border-indigo-200">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
              <ShieldAlert className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-display text-lg font-extrabold leading-tight text-slate-900 sm:text-xl">
                Waiting Room
              </h1>
              <p className="text-xs font-semibold tabular-nums text-slate-500">
                {waitingRoomList.length}/5 kursi terisi · Menunggu host memanggil kembali ke ruangan utama
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {slots.map((w, slotIdx) => {
            if (!w) {
              return (
                <button
                  key={`wr-kosong-${slotIdx}`}
                  type="button"
                  onClick={() => klikKursiKosong(slotIdx)}
                  className="flex min-h-[86px] flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 p-1.5 text-center text-slate-500 transition hover:border-[#2563EB] hover:bg-blue-50 hover:text-[#2563EB] active:scale-95"
                >
                  <Plus className="h-4 w-4" />
                  <span className="text-[10px] font-bold">Kursi {slotIdx + 1}</span>
                </button>
              );
            }
            const isSaya = w.id === idPemain;
            const pakaiFotoSaya = isSaya && profil.foto;
            return (
              <div
                key={w.id}
                className={`flex min-h-[86px] flex-col items-center justify-center gap-1 rounded-2xl border p-1.5 text-center shadow-sm ${
                  isSaya ? 'border-[#2563EB] bg-blue-50/90' : 'border-slate-200 bg-white'
                }`}
              >
                {pakaiFotoSaya ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={profil.foto} alt={w.nama} className="h-9 w-9 rounded-full border border-[#2563EB]/40 object-cover" />
                ) : (
                  <div
                    style={{ background: isSaya ? (profil.warnaBanner || '#2563EB') : '#E2E8F0' }}
                    className={`grid h-9 w-9 place-items-center rounded-full text-lg ${isSaya ? 'text-white' : 'text-slate-900'}`}
                  >
                    {w.avatar}
                  </div>
                )}
                <p className="font-display w-full truncate text-[10px] font-extrabold text-slate-900 sm:text-xs">
                  {w.nama}{isSaya ? ' (kamu)' : ''}
                </p>
                <p className="text-[9px] font-bold text-slate-500">Kursi {slotIdx + 1}</p>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center">
          <p className="text-sm font-extrabold text-amber-950">
            🔒 Kamu sedang berada di Waiting Room
          </p>
          <p className="mt-1 text-xs font-semibold text-amber-800">
            Obrolan dan Voice Chat ruangan utama terputus selama berada di sini. Saat Host mengembalikanmu ke ruangan utama, riwayat obrolan sebelumnya tidak akan ditampilkan.
          </p>
        </div>
      </Kartu>
    </Layar>
  );
}

