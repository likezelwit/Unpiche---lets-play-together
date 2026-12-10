'use client';
// components/offline/MabarPanel.jsx — Tab Mabar Online: tampilan selaras Beranda dengan tombol Buat Ruangan & grid Room Global real-time.
import { useEffect, useMemo, useState } from 'react';
import { ref, onValue } from 'firebase/database';
import {
  CheckCircle2, ChevronRight, DoorOpen, Edit3, Globe, Lock, PlusCircle,
  Search, ShieldCheck, UserPlus, Users, WifiOff, X,
} from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Tombol, usePopUp } from '@/components/ui';
import { Stepper } from '@/components/ui/interaksi';
import VisualGame from '@/components/ui/VisualGame';
import { ambilFirebase } from '@/lib/firebase';
import { AVATAR_PILIHAN, tulisProfil, useProfil } from '@/lib/profil';
import { DAFTAR_OFFLINE, KATEGORI_BY_GAME, KATEGORI_GAME, bacaRiwayatMain } from './daftar';
import { MAKS_PEMAIN } from '@/engine/host.js';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { getar, putarSuara } from '@/lib/efek';
import { PESAN_TIDAK_VALID, petakanPesanGalat } from '@/lib/validasi';

export default function MabarPanel({ onPergiProfil, gelap = false, kartuKelas = '' }) {
  const {
    buatRoom, gabung, cariRoom, cariRoomMatch, terhubung, sambungUlang, setGalat, idPemain,
    teman, tambahTemanProfil, hapusTemanProfil, menungguPersetujuan, batalkanMenunggu, daftarGame,
  } = usePermainan();
  const { beritahu } = usePopUp();
  const { isOnline } = useOnlineStatus();
  const [profil] = useProfil();

  const [roomsGlobal, setRoomsGlobal] = useState([]);
  const [memuatRooms, setMemuatRooms] = useState(false);
  const [kategori, setKategori] = useState('semua');
  const [cari, setCari] = useState('');

  const [modal, setModal] = useState(null); // null | 'buat' | 'kode' | 'teman' | 'butuh_nama'
  const [aksiTertunda, setAksiTertunda] = useState(null); // { jenis: 'buat'|'match'|'gabung', kode?: string }
  const [namaCepat, setNamaCepat] = useState('');
  const [avatarCepat, setAvatarCepat] = useState(profil.avatar || '😎');

  const [kode, setKode] = useState('');
  const [infoRoomKode, setInfoRoomKode] = useState(null);
  const [memuat, setMemuat] = useState(false);
  const [pesan, setPesan] = useState('');

  // Pengaturan Buat Ruangan
  const [maksPeserta, setMaksPeserta] = useState(5);
  const [siapaBisaGabung, setSiapaBisaGabung] = useState('semua');
  const [izinkanMenonton, setIzinkanMenonton] = useState(true);
  const [perluPersetujuanHost, setPerluPersetujuanHost] = useState(false);

  // Teman UID
  const [uidTemanBaru, setUidTemanBaru] = useState('');
  const [namaTemanBaru, setNamaTemanBaru] = useState('');
  const [infoTeman, setInfoTeman] = useState('');

  // Deteksi ?kode= dari URL undangan
  useEffect(() => {
    try {
      const dariUrl = new URLSearchParams(window.location.search).get('kode');
      const kodeBersih = (dariUrl || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (kodeBersih.length >= 4) {
        setKode(kodeBersih);
        setModal('kode');
      }
    } catch {}
  }, []);

  // Langganan real-time daftar ruangan global (`roomsPublic`)
  useEffect(() => {
    if (!isOnline || !terhubung || !idPemain) {
      setRoomsGlobal([]);
      setMemuatRooms(false);
      return;
    }
    let stop = () => {};
    try {
      setMemuatRooms(true);
      const { db } = ambilFirebase();
      stop = onValue(
        ref(db, 'roomsPublic'),
        (snap) => {
          const val = snap.val() || {};
          const list = Object.entries(val)
            .filter(([k, r]) => k && r && typeof r === 'object')
            .map(([k, r]) => ({
              kode: r.kode || k,
              mode: r.mode || 'penyusup',
              status: r.status || 'LOBI',
              jumlahPemain: Number(r.jumlahPemain) || 1,
              maksPeserta: Number(r.maksPeserta) || 5,
              izinkanMenonton: Boolean(r.izinkanMenonton),
              perluPersetujuanHost: Boolean(r.perluPersetujuanHost),
              dibuat: Number(r.dibuat) || 0,
            }))
            .sort((a, b) => b.dibuat - a.dibuat);
          setRoomsGlobal(list);
          setMemuatRooms(false);
        },
        () => {
          setMemuatRooms(false);
        }
      );
    } catch {
      setMemuatRooms(false);
    }
    return () => stop();
  }, [isOnline, terhubung, idPemain]);

  // Cek detail kode room di modal Gabung Kode
  useEffect(() => {
    if (modal !== 'kode' || !isOnline) {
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
  }, [kode, modal, isOnline, terhubung, cariRoom, daftarGame]);

  const petaGame = useMemo(() => {
    const map = {};
    (daftarGame || []).forEach((g) => { map[g.id] = g; });
    return map;
  }, [daftarGame]);

  const roomFiltered = useMemo(() => {
    const q = cari.trim().toLowerCase();
    const riwayatIds = kategori === 'baru_dimainkan' ? bacaRiwayatMain() : [];
    return roomsGlobal.filter((r) => {
      const meta = petaGame[r.mode];
      const katList = KATEGORI_BY_GAME[r.mode] || ['pesta_klasik'];
      const cocokKat = kategori === 'semua'
        || (kategori === 'baru_dimainkan' ? riwayatIds.includes(r.mode) : katList.includes(kategori));
      const cocokCari = !q
        || r.kode.toLowerCase().includes(q)
        || (meta?.nama || r.mode).toLowerCase().includes(q);
      return cocokKat && cocokCari;
    });
  }, [roomsGlobal, kategori, cari, petaGame]);

  const pastikanNama = (aksi) => {
    if ((profil.nama || '').trim().length >= 2) return true;
    setNamaCepat(profil.nama || '');
    setAvatarCepat(profil.avatar || '😎');
    setAksiTertunda(aksi);
    setModal('butuh_nama');
    return false;
  };

  const tampilkanGalat = (teks, jenis = 'bug') => {
    beritahu({
      judul: 'Pemberitahuan',
      isi: petakanPesanGalat(teks, jenis),
      emoji: '⚠️',
    });
  };

  async function eksekusiBuat(namaPakai = profil.nama, avatarPakai = profil.avatar) {
    if (!isOnline) { tampilkanGalat('tidak terhubung', 'bug'); return; }
    setMemuat(true);
    setPesan('');
    setGalat('');
    const b = await buatRoom(namaPakai.trim(), avatarPakai, {
      maksPeserta,
      siapaBisaGabung,
      izinkanMenonton,
      perluPersetujuanHost,
    });
    setMemuat(false);
    if (!b.ok) tampilkanGalat(b.pesan, 'bug');
    else setModal(null);
  }

  async function eksekusiGabung(kodeTarget, namaPakai = profil.nama, avatarPakai = profil.avatar, viaLink = false) {
    if (!isOnline) { tampilkanGalat('tidak terhubung', 'bug'); return; }
    if (!pastikanNama({ jenis: 'gabung', kode: kodeTarget, viaLink })) return;
    setMemuat(true);
    setPesan('');
    setGalat('');
    const b = await gabung(kodeTarget, namaPakai.trim(), avatarPakai, viaLink);
    setMemuat(false);
    if (!b.ok) tampilkanGalat(b.pesan, 'invalid');
    else setModal(null);
  }

  async function eksekusiCariMatch(namaPakai = profil.nama, avatarPakai = profil.avatar) {
    if (!isOnline) { tampilkanGalat('tidak terhubung', 'bug'); return; }
    if (!pastikanNama({ jenis: 'match' })) return;
    setMemuat(true);
    setPesan('');
    setGalat('');
    const b = await cariRoomMatch(namaPakai.trim(), avatarPakai);
    setMemuat(false);
    if (!b.ok) tampilkanGalat(b.pesan, 'bug');
  }

  async function simpanNamaCepatDanLanjut(e) {
    e?.preventDefault?.();
    const bersih = namaCepat.trim().slice(0, 16);
    if (bersih.length < 2) {
      tampilkanGalat(PESAN_TIDAK_VALID, 'invalid');
      return;
    }
    const baru = tulisProfil({ nama: bersih, avatar: avatarCepat });
    putarSuara('ding', { volume: 0.7 });
    const pending = aksiTertunda;
    setAksiTertunda(null);
    setModal(null);
    if (pending?.jenis === 'buat') setModal('buat');
    else if (pending?.jenis === 'kode_modal') setModal('kode');
    else if (pending?.jenis === 'match') await eksekusiCariMatch(baru.nama, baru.avatar);
    else if (pending?.jenis === 'gabung' && pending.kode) await eksekusiGabung(pending.kode, baru.nama, baru.avatar, pending.viaLink);
  }

  function simpanTeman() {
    const res = tambahTemanProfil(uidTemanBaru, namaTemanBaru);
    if (!res.ok) { putarSuara('fart', { volume: 0.5 }); tampilkanGalat(res.pesan, 'invalid'); return; }
    putarSuara('plus', { volume: 0.7 });
    setUidTemanBaru('');
    setNamaTemanBaru('');
    setInfoTeman('Teman ditambahkan!');
    setTimeout(() => setInfoTeman(''), 2000);
  }

  if (menungguPersetujuan) {
    return (
      <div className={`mx-auto flex max-w-md flex-col items-center gap-4 rounded-3xl border p-6 text-center ${kartuKelas}`}>
        <div className="anim-goyang text-6xl">⏳</div>
        <h2 className="font-display text-2xl font-extrabold">Menunggu persetujuan host</h2>
        <p className="text-sm font-medium opacity-80">
          Permintaan masuk ke ruangan <span className="font-extrabold text-[#2563EB]">{menungguPersetujuan.kode}</span> sudah dikirim.
        </p>
        <Tombol warna="#EF4444" onClick={batalkanMenunggu}>Batalkan Permintaan</Tombol>
      </div>
    );
  }

  return (
    <section aria-label="Mabar Online" className="flex flex-col gap-4">
      {/* Banner Aksi Utama Mabar — tombol Buat Ruangan di atas daftar ruangan global */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2563EB] via-[#3B82F6] to-[#1D4ED8] p-5 text-white shadow-[0_14px_32px_-10px_rgba(37,99,235,0.45)] sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-md">
            <p className="text-xs font-bold text-blue-100">Mabar Online · Lobi Global</p>
            <h1 className="font-display mt-0.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Main Bareng Online
            </h1>
            <p className="mt-1 text-xs font-medium text-blue-50 sm:text-sm">
              Buat ruangan baru atau pilih ruangan global yang sedang terbuka di bawah.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={!isOnline}
              onClick={() => {
                getar(14, 'impactMedium');
                putarSuara('cassetteOpen', { volume: 0.7 });
                setPesan('');
                if (pastikanNama({ jenis: 'buat' })) setModal('buat');
              }}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-extrabold text-[#2563EB] shadow-lg transition hover:scale-[1.02] active:scale-95 disabled:opacity-50"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Buat Ruangan</span>
            </button>

            <button
              type="button"
              disabled={!isOnline}
              onClick={() => {
                getar(10, 'impactLight');
                putarSuara('cassetteOpen', { volume: 0.7 });
                setPesan('');
                if (pastikanNama({ jenis: 'kode_modal' })) setModal('kode');
              }}
              className="inline-flex min-h-[46px] items-center gap-1.5 rounded-full bg-white/15 px-4 py-2.5 text-xs font-extrabold text-white backdrop-blur-sm transition hover:bg-white/25 active:scale-95 disabled:opacity-50 sm:text-sm"
            >
              <DoorOpen className="h-4 w-4" />
              <span>Gabung Kode</span>
            </button>

            <button
              type="button"
              onClick={() => {
                getar(10, 'impactLight');
                putarSuara('panelTap', { volume: 0.65 });
                setModal('teman');
              }}
              aria-label="Kelola Teman UID"
              title="Teman UID"
              className="grid h-[46px] w-[46px] place-items-center rounded-full bg-white/15 text-white backdrop-blur-sm transition hover:bg-white/25 active:scale-95"
            >
              <UserPlus className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Strip Profil Kamu — selaras dengan Strip Pemain di Beranda */}
      <div className={`flex items-center justify-between gap-3 rounded-3xl border p-4 ${kartuKelas}`}>
        <div className="flex min-w-0 items-center gap-3">
          {profil.foto ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={profil.foto}
              alt={profil.nama || 'Profil'}
              className="h-12 w-12 shrink-0 rounded-full border-2 border-blue-500/30 object-cover shadow-sm"
            />
          ) : (
            <span
              style={{ background: profil.warnaBanner || '#2563EB' }}
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full text-2xl text-white shadow-sm"
            >
              {profil.avatar || '😎'}
            </span>
          )}
          <div className="min-w-0">
            <p className="font-display truncate text-base font-extrabold leading-tight">
              {profil.nama || 'Atur Nama Profilmu'}
            </p>
            <p className={`mt-0.5 truncate text-xs font-medium ${gelap ? 'text-slate-400' : 'text-slate-500'}`}>
              {profil.bio ? profil.bio : `${profil.gayaMain || 'Santai'} · ${teman.length} teman`}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            getar(10, 'impactLight');
            putarSuara('panelTap1', { volume: 0.6 });
            onPergiProfil?.();
          }}
          className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-2xl border px-3.5 text-xs font-extrabold transition active:scale-95 ${
            gelap ? 'border-slate-600 bg-slate-700 text-white' : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
          }`}
        >
          <Edit3 className="h-3.5 w-3.5 text-[#2563EB]" />
          <span>Edit Profil</span>
        </button>
      </div>

      {/* Bagian Ruangan Global Tersedia — layout selaras grid Beranda */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-xl bg-blue-100 text-[#2563EB]">
              <Globe className="h-4 w-4" />
            </span>
            <h2 className="font-display text-lg font-extrabold sm:text-xl">Ruangan Global</h2>
            <span className={`text-xs font-semibold tabular-nums ${gelap ? 'text-slate-400' : 'text-slate-500'}`}>
              · {roomFiltered.length} room
            </span>
          </div>

          <button
            type="button"
            disabled={!isOnline || memuat}
            onClick={() => eksekusiCariMatch()}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-600 active:scale-95 disabled:opacity-45"
          >
            <Search className="h-3.5 w-3.5" />
            <span>{memuat ? 'Mencari…' : 'Cari Cepat'}</span>
          </button>
        </div>

        {/* Pencarian & Filter Kategori Room */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari kode room atau nama game…"
            aria-label="Cari ruangan global"
            className={`h-11 w-full rounded-2xl border pl-10 pr-9 text-sm font-semibold outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20 ${
              gelap ? 'border-slate-700 bg-slate-800 text-white placeholder:text-slate-400' : 'border-slate-200 bg-white text-slate-900 placeholder:text-slate-400'
            }`}
          />
          {cari && (
            <button
              type="button"
              onClick={() => setCari('')}
              aria-label="Hapus pencarian"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5" role="tablist" aria-label="Kategori Ruangan">
          {KATEGORI_GAME.map((kat) => {
            const aktif = kategori === kat.id;
            return (
              <button
                key={kat.id}
                type="button"
                role="tab"
                aria-selected={aktif}
                onClick={() => { getar(10, 'impactLight'); putarSuara('panelTap1', { volume: 0.5 }); setKategori(kat.id); }}
                className={`shrink-0 whitespace-nowrap rounded-2xl px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
                  aktif
                    ? 'bg-[#2563EB] text-white shadow-md shadow-blue-500/25'
                    : gelap
                      ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      : 'border border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {kat.nama}
              </button>
            );
          })}
        </div>

        {/* Status Offline / Loading / Empty / Grid Room Global */}
        {!isOnline ? (
          <div className={`flex flex-col items-center gap-2 rounded-3xl border p-8 text-center ${kartuKelas}`}>
            <WifiOff className="h-8 w-8 text-amber-500" />
            <p className="font-display text-lg font-extrabold">Kamu Sedang Offline</p>
            <p className="max-w-sm text-xs font-medium opacity-75">
              Aktifkan Wi-Fi atau data seluler untuk melihat ruangan global yang tersedia dan bermain mabar online.
            </p>
          </div>
        ) : (!terhubung || memuatRooms) && roomsGlobal.length === 0 ? (
          <div className={`flex flex-col items-center gap-2.5 rounded-3xl border p-8 text-center ${kartuKelas}`}>
            <p className="text-3xl">🔌</p>
            <p className="font-display text-lg font-extrabold">Menghubungkan ke server global…</p>
            <p className="text-xs opacity-70">Memuat daftar ruangan yang sedang aktif.</p>
            {!terhubung && (
              <button
                type="button"
                onClick={() => { putarSuara('panelTap1', { volume: 0.55 }); sambungUlang(); }}
                className="mt-1 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-extrabold text-[#2563EB] active:scale-95"
              >
                Coba Sambungkan Ulang
              </button>
            )}
          </div>
        ) : roomFiltered.length === 0 ? (
          <div className={`flex flex-col items-center gap-3 rounded-3xl border p-8 text-center ${kartuKelas}`}>
            <p className="text-4xl">🌐</p>
            <div>
              <p className="font-display text-lg font-extrabold">
                {roomsGlobal.length === 0 ? 'Belum ada ruangan global terbuka' : 'Ruangan tidak ditemukan'}
              </p>
              <p className="mt-1 text-xs font-medium opacity-70">
                {roomsGlobal.length === 0
                  ? 'Jadilah yang pertama membuat ruangan atau gabung lewat kode dari temanmu!'
                  : 'Coba ubah filter kategori atau kata kunci pencarian.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                getar(14, 'impactMedium');
                putarSuara('cassetteOpen', { volume: 0.7 });
                if (pastikanNama({ jenis: 'buat' })) setModal('buat');
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#2563EB] px-5 py-2.5 text-sm font-extrabold text-white shadow-md transition active:scale-95"
            >
              <PlusCircle className="h-4 w-4" />
              <span>Buat Ruangan Baru</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {roomFiltered.map((r) => {
              const meta = r.mode === 'hangout'
                ? {
                  id: 'hangout',
                  nama: 'Ruang Hangout',
                  warna: '#2563EB',
                  gambar: '/images/hero_mascot.jpg',
                }
                : (petaGame[r.mode] || {
                  id: r.mode,
                  nama: r.mode,
                  warna: '#2563EB',
                  gambar: `/images/games/${r.mode}.jpg`,
                });
              const penuh = r.jumlahPemain >= r.maksPeserta;
              return (
                <button
                  key={r.kode}
                  type="button"
                  disabled={memuat || penuh}
                  onClick={() => eksekusiGabung(r.kode)}
                  style={{ background: meta.warna || '#2563EB' }}
                  className="group relative flex aspect-[4/3] w-full flex-col justify-between overflow-hidden rounded-3xl text-left shadow-[0_10px_22px_-8px_rgba(15,23,42,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl active:scale-[0.97] disabled:opacity-50"
                >
                  <div className="absolute inset-0">
                    <VisualGame id={meta.id} gambar={meta.gambar} nama={meta.nama} className="transition-transform duration-300 group-hover:scale-105" />
                  </div>
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/45" />

                  <div className="relative z-10 flex items-center justify-between gap-1.5 p-2.5 text-[11px] font-extrabold text-white">
                    <span className="font-mono tracking-wider drop-shadow">#{r.kode}</span>
                    <span className="inline-flex items-center gap-1 tabular-nums drop-shadow">
                      {r.perluPersetujuanHost && <Lock className="h-3 w-3" />}
                      <Users className="h-3 w-3" />
                      {r.jumlahPemain}/{r.maksPeserta}
                    </span>
                  </div>

                  <div className="relative z-10 flex items-end justify-between gap-2 p-3 text-white">
                    <div className="min-w-0">
                      <span className="font-display block truncate text-sm font-extrabold leading-tight drop-shadow sm:text-base">
                        {meta.nama}
                      </span>
                      <span className="mt-0.5 block text-[11px] font-semibold text-white/85">
                        {penuh ? 'Penuh' : r.status === 'HASIL' ? 'Selesai Ronde · Siap Lanjut' : 'Menunggu di Lobi'}
                      </span>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-white/90 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Isi Nama Cepat jika Profil belum punya nama */}
      {modal === 'butuh_nama' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={() => setModal(null)}>
          <form onSubmit={simpanNamaCepatDanLanjut} className="anim-pop flex w-full max-w-md flex-col gap-3.5 rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-extrabold">Siapkan Profil Mabar</h2>
              <button type="button" onClick={() => setModal(null)} className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-rose-500 hover:text-white"><X className="h-4 w-4" /></button>
            </div>
            <p className="text-xs font-medium text-slate-500">
              Isi nama panggilan terlebih dahulu supaya teman di ruangan bisa mengenalimu. Nama ini otomatis tersimpan ke Profil.
            </p>
            <input
              value={namaCepat}
              onChange={(e) => setNamaCepat(e.target.value)}
              maxLength={16}
              autoFocus
              placeholder="Nama panggilan (min. 2 huruf)"
              className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-base font-bold text-slate-900 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20"
            />
            <div className="flex flex-wrap gap-1.5">
              {AVATAR_PILIHAN.slice(0, 12).map((av) => (
                <button
                  key={av}
                  type="button"
                  onClick={() => setAvatarCepat(av)}
                  className={`grid h-10 w-10 place-items-center rounded-xl border text-xl ${
                    avatarCepat === av ? 'border-[#2563EB] bg-blue-50 ring-2 ring-blue-500/20' : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  {av}
                </button>
              ))}
            </div>
            <Tombol warna="#2563EB" type="submit">Simpan &amp; Lanjutkan</Tombol>
          </form>
        </div>
      )}

      {/* Modal Buat Ruangan */}
      {modal === 'buat' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setModal(null); }}>
          <div className="anim-pop flex max-h-[90dvh] w-full max-w-md flex-col gap-4 overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-extrabold">Buat Ruangan</h2>
              <button type="button" onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setModal(null); }} className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-rose-500 hover:text-white"><X className="h-4 w-4" /></button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-2xl bg-slate-50 p-3.5">
              <span className="text-sm font-extrabold">Jumlah peserta</span>
              <Stepper label="Jumlah peserta" nilai={maksPeserta} min={2} maks={MAKS_PEMAIN} onUbah={setMaksPeserta} />
            </div>

            <div className="flex flex-col gap-2 rounded-2xl bg-slate-50 p-3.5">
              <p className="text-sm font-extrabold">Siapa yang bisa bergabung?</p>
              <div className="flex flex-col gap-2">
                {[
                  { id: 'semua', label: '🌐 Global (Semua orang bisa lihat & gabung)' },
                  { id: 'teman', label: '👥 Teman UID saja' },
                  { id: 'undangan', label: '🔗 Hanya lewat kode / tautan undangan' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => { putarSuara('panelTap1', { volume: 0.55 }); setSiapaBisaGabung(opt.id); }}
                    className={`rounded-2xl border px-3.5 py-2.5 text-left text-xs font-extrabold transition sm:text-sm ${
                      siapaBisaGabung === opt.id ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]' : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2 rounded-2xl bg-slate-50 p-3.5">
              <p className="text-sm font-extrabold">Pengaturan ruangan</p>
              <label className="flex cursor-pointer items-center justify-between gap-2 py-1">
                <span className="text-xs font-bold text-slate-700 sm:text-sm">Izinkan penonton menonton game</span>
                <input type="checkbox" checked={izinkanMenonton} onChange={(e) => setIzinkanMenonton(e.target.checked)} className="h-5 w-5 accent-[#2563EB]" />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-2 py-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 sm:text-sm">
                  <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
                  <span>Host harus menyetujui peserta baru</span>
                </span>
                <input type="checkbox" checked={perluPersetujuanHost} onChange={(e) => setPerluPersetujuanHost(e.target.checked)} className="h-5 w-5 accent-[#2563EB]" />
              </label>
            </div>

            {(!isOnline || !terhubung || !idPemain) && (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900">
                <span>
                  {!isOnline
                    ? '⚠️ Kamu sedang offline. Aktifkan internet dulu.'
                    : '🔌 Koneksi server belum aktif. Klik tombol untuk langsung mencoba.'}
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

            <Tombol muat warna="#2563EB" disabled={memuat || !isOnline} onClick={() => eksekusiBuat()}>
              {memuat ? 'Membuat ruangan…' : 'Buat Ruangan & Kode Unik'}
            </Tombol>
          </div>
        </div>
      )}

      {/* Modal Gabung Lewat Kode */}
      {modal === 'kode' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setModal(null); }}>
          <div className="anim-pop flex w-full max-w-md flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-extrabold">Gabung Lewat Kode</h2>
              <button type="button" onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setModal(null); }} className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-rose-500 hover:text-white"><X className="h-4 w-4" /></button>
            </div>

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
                  <span>Memeriksa kode ruangan…</span>
                ) : infoRoomKode.ok ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Ruangan ditemukan · {infoRoomKode.modeNama} ({infoRoomKode.status})</span>
                  </>
                ) : (
                  <span>⚠️ {infoRoomKode.pesan}</span>
                )}
              </div>
            )}

            <Tombol
              muat
              warna="#2563EB"
              disabled={memuat || !isOnline || kode.length < 4}
              onClick={() => eksekusiGabung(kode, profil.nama, profil.avatar, Boolean(new URLSearchParams(window.location.search).get('kode')))}
            >
              {memuat ? 'Menggabung…' : 'Gabung Sekarang'}
            </Tombol>
          </div>
        </div>
      )}

      {/* Modal Kelola Teman UID */}
      {modal === 'teman' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setModal(null); }}>
          <div className="anim-pop flex w-full max-w-md flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-extrabold">Daftar Teman (UID)</h2>
              <button type="button" onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setModal(null); }} className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-rose-500 hover:text-white"><X className="h-4 w-4" /></button>
            </div>

            {idPemain && (
              <div className="rounded-2xl bg-slate-50 p-3">
                <p className="text-xs font-extrabold text-slate-500">UID kamu (bagikan ke teman):</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <code className="min-w-0 flex-1 truncate rounded-xl bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-white">{idPemain}</code>
                  <button
                    type="button"
                    onClick={() => { try { navigator.clipboard?.writeText(idPemain); putarSuara('ding', { volume: 0.7 }); setInfoTeman('UID disalin!'); } catch {} }}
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
              <Tombol kecil warna="#10B981" onClick={simpanTeman}>Tambahkan Teman</Tombol>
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
                        <p className="truncate text-sm font-extrabold">{t.nama}</p>
                        <p className="truncate font-mono text-[11px] text-slate-400">{t.uid}</p>
                      </div>
                      <button type="button" onClick={() => { putarSuara('remove', { volume: 0.7 }); hapusTemanProfil(t.uid); }} aria-label="Hapus teman" className="grid h-7 w-7 place-items-center rounded-xl bg-rose-100 text-xs font-black text-rose-600 hover:bg-rose-500 hover:text-white">✕</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
