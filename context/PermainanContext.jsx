'use client';
// context/PermainanContext.jsx — Satu sumber kebenaran sisi klien, sekarang berbasis Firebase Realtime Database.
//
// Struktur data (rooms/KODE):
//   meta            { idHost, mode, status, pengaturan, hasil(JSON), hitung, galat, dibuat }  ← ditulis host
//   pemain/ID       { nama, avatar, siap, urut, sesi:{...} }                                    ← ditulis pemain itu sendiri
//   skor            { ID: angka }                                                               ← ditulis host
//   state/ID        string JSON tampilan game khusus pemain ID (hanya ID yang boleh membaca)    ← ditulis host
//   aksi/PUSHID     { id, a, d(JSON) }  antrean aksi pemain → dibaca & dihapus host
//
// Host (pembuat room) menjalankan MesinHost (lib/host.js) di browsernya. Bila host putus, pemain tertua
// yang masih terhubung mengambil alih; permainan yang sedang berjalan dibatalkan dan kembali ke lobi.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import {
  ref, onValue, onChildAdded, get, set, update, remove, push, runTransaction, onDisconnect, serverTimestamp,
} from 'firebase/database';
import { ambilFirebase } from '@/lib/firebase';
import GAME from '@/engine/games/index.js';
import { MesinHost, pengaturanBawaan, MAKS_PEMAIN, BATAS_AFK_MS, BATAS_AFK_HOST_MS } from '@/engine/host.js';

const KUNCI_SESI = 'unpiche_sesi';
const KUNCI_TEMAN = 'unpiche_teman'; // daftar UID teman (localStorage)
const ALFABET_KODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // tanpa 0/O/1/I agar tidak membingungkan
const BATAS_GANTI_HOST_MS = 8000;

const Konteks = createContext(null);
export const usePermainan = () => useContext(Konteks);

const bacaSesi = () => { try { return JSON.parse(localStorage.getItem(KUNCI_SESI)); } catch { return null; } };
const tulisSesi = (v) => { try { v ? localStorage.setItem(KUNCI_SESI, JSON.stringify(v)) : localStorage.removeItem(KUNCI_SESI); } catch {} };

const kodeAcak = (n = 5) => Array.from({ length: n }, () => ALFABET_KODE[Math.floor(Math.random() * ALFABET_KODE.length)]).join('');
const pesanGalat = (e) => (e?.code === 'PERMISSION_DENIED' || /permission_denied/i.test(e?.message || ''))
  ? 'Akses ditolak Firebase. Pastikan Rules Realtime Database sudah dipasang (lihat README).'
  : (e?.message || 'Terjadi kesalahan.');

// Koreksi hitung mundur bila state baru dibaca belakangan (mis. setelah refresh): kurangi selisih waktu sejak ditulis host
function koreksiWaktu(nilai, dt) {
  if (Array.isArray(nilai)) return nilai.map((x) => koreksiWaktu(x, dt));
  if (nilai && typeof nilai === 'object') {
    const hasil = {};
    for (const [k, v] of Object.entries(nilai)) {
      hasil[k] = (k === 'sisaMs' || k === 'kunciMs') && typeof v === 'number' ? Math.max(0, v - dt) : koreksiWaktu(v, dt);
    }
    return hasil;
  }
  return nilai;
}

export function PermainanProvider({ children }) {
  const [idPemain, setIdPemain] = useState(null);
  const [terhubung, setTerhubung] = useState(false);
  const [kode, setKode] = useState(null);
  const [room, setRoom] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [galat, setGalat] = useState('');
  const [chat, setChat] = useState([]); // pesan chat room: [{ id, nama, avatar, teks, t }]
  const [teman, setTeman] = useState([]); // daftar UID teman
  const daftarGame = useMemo(() => GAME.meta(), []);

  const fb = useRef(null);
  const mesin = useRef(null);      // MesinHost, hanya ada bila saya host
  const lepasAksi = useRef(null);
  const offset = useRef(0);        // selisih jam perangkat ↔ jam server Firebase
  const penghitung = useRef(0);
  const profil = useRef({ nama: '', avatar: '😎' });
  const roomRef = useRef(null);
  const pemilihan = useRef(null);  // pemilihan host baru yang sedang menunggu
  const menutup = useRef(false);   // true saat saya sendiri yang menghapus/meninggalkan room
  roomRef.current = room;

  // ───────────── Auth anonim + status koneksi ─────────────
  useEffect(() => {
    let x;
    try { x = ambilFirebase(); } catch (e) { setGalat(`Firebase gagal dimulai: ${e.message}`); return; }
    fb.current = x;
    const { auth, db } = x;
    const batas = setTimeout(() => setGalat('Belum bisa terhubung ke Firebase. Cek NEXT_PUBLIC_FIREBASE_DATABASE_URL dan koneksi internet.'), 10000);
    const stopAuth = onAuthStateChanged(auth, (u) => {
      if (u) setIdPemain(u.uid);
      else signInAnonymously(auth).catch((e) => setGalat(`Gagal masuk ke Firebase: ${pesanGalat(e)} (pastikan Authentication → Anonymous sudah aktif)`));
    });
    const stopKonek = onValue(ref(db, '.info/connected'), (s) => { const ok = s.val() === true; setTerhubung(ok); if (ok) clearTimeout(batas); });
    const stopOffset = onValue(ref(db, '.info/serverTimeOffset'), (s) => { offset.current = s.val() || 0; });
    return () => { clearTimeout(batas); stopAuth(); stopKonek(); stopOffset(); };
  }, []);

  // ───────────── Berlangganan ke room ─────────────
  useEffect(() => {
    if (!kode || !idPemain || !fb.current) return;
    const { db } = fb.current;
    const dasar = `rooms/${kode}`;
    const data = { meta: undefined, pemain: undefined, skor: undefined };
    const sesiId = push(ref(db)).key;
    const refSesi = ref(db, `${dasar}/pemain/${idPemain}/sesi/${sesiId}`);
    let galatTerakhir;
    menutup.current = false;
    const lapor = (e) => console.error('Firebase:', e);

    function buatMesin(meta, daftar) {
      const transport = {
        tulisMeta: (p) => update(ref(db, `${dasar}/meta`), p).catch(lapor),
        tulisSkor: (p) => set(ref(db, `${dasar}/skor`), p).catch(lapor),
        tulisState: (peta) => update(ref(db, `${dasar}/state`), peta).catch(lapor),
        hapusPemain: (ids) => update(ref(db, `${dasar}/pemain`), Object.fromEntries(ids.map((i) => [i, null]))).catch(lapor),
      };
      let hasil = null;
      try { hasil = meta.hasil ? JSON.parse(meta.hasil) : null; } catch {}
      const m = new MesinHost({
        kode, idHost: idPemain, transport, waktuServer: () => Date.now() + offset.current,
        awal: { mode: meta.mode, pengaturan: meta.pengaturan, status: meta.status, hasil },
      });
      m.perbaruiPemain(daftar);
      // Menjadi host di tengah permainan: logika game lama ada di browser host sebelumnya dan sudah hilang
      if (meta.status === 'HITUNG_MUNDUR' || meta.status === 'BERMAIN') {
        m.kembaliKeLobi();
        m.galat('Host sebelumnya terputus, permainan dibatalkan. Mulai lagi ya!');
      }
      mesin.current = m;
      lepasAksi.current = onChildAdded(ref(db, `${dasar}/aksi`), (s) => {
        const v = s.val();
        remove(s.ref).catch(() => {});
        if (!v || !mesin.current) return;
        let d = {};
        try { d = JSON.parse(v.d || '{}'); } catch {}
        mesin.current.aksi(v.id, v.a, d);
      }, lapor);
    }
    function lepasMesin() {
      lepasAksi.current?.(); lepasAksi.current = null;
      mesin.current?.hancurkan(); mesin.current = null;
    }

    function susun() {
      if (data.meta === undefined || data.pemain === undefined || data.skor === undefined) return;
      const meta = data.meta;
      if (meta === null) { // room sudah dihapus
        if (menutup.current) return;
        tulisSesi(null); lepasMesin(); setKode(null); setRoom(null); setGameState(null); setGalat('Room sudah ditutup.');
        return;
      }
      const daftar = Object.entries(data.pemain).map(([id, p]) => ({
        id, nama: p.nama || '—', avatar: p.avatar || '😎', siap: Boolean(p.siap), urut: p.urut || 0,
        terhubung: Boolean(p.sesi) && Object.keys(p.sesi).length > 0, skor: data.skor[id] ?? 0,
      })).sort((a, b) => a.urut - b.urut || (a.id < b.id ? -1 : 1));

      // Saya host? → jalankan mesin. Bukan lagi host? → matikan.
      if (meta.idHost === idPemain && !mesin.current) buatMesin(meta, daftar);
      else if (meta.idHost !== idPemain && mesin.current) lepasMesin();
      mesin.current?.perbaruiPemain(daftar);

      // Host putus → pemain tertua yang terhubung mengambil alih setelah jeda (waktu untuk refresh halaman)
      const host = daftar.find((p) => p.id === meta.idHost);
      const kandidat = daftar.find((p) => p.terhubung);
      const perluGanti = (!host || !host.terhubung) && kandidat?.id === idPemain && meta.idHost !== idPemain;
      if (perluGanti) {
        if (pemilihan.current?.hostLama !== meta.idHost) {
          clearTimeout(pemilihan.current?.t);
          const hostLama = meta.idHost;
          pemilihan.current = { hostLama, t: setTimeout(() => {
            runTransaction(ref(db, `${dasar}/meta/idHost`), (cur) => (cur === hostLama ? idPemain : undefined)).catch(lapor);
          }, host ? BATAS_GANTI_HOST_MS : 800) };
        }
      } else if (pemilihan.current) { clearTimeout(pemilihan.current.t); pemilihan.current = null; }

      if (meta.galat && meta.galat.t !== galatTerakhir) {
        if (galatTerakhir !== undefined) setGalat(meta.galat.pesan);
        galatTerakhir = meta.galat.t;
      } else if (!meta.galat && galatTerakhir === undefined) galatTerakhir = null;
      if (meta.status === 'LOBI') setGameState(null);

      let hasil = null;
      try { hasil = meta.hasil ? JSON.parse(meta.hasil) : null; } catch {}
      // poinLobby: poin kumulatif lintas game (tersimpan di lobby, tak hilang saat ganti game / host berganti).
      let poinLobby = {};
      try { poinLobby = meta.poinLobby ? JSON.parse(meta.poinLobby) : {}; } catch {}
      setRoom({
        kode, idHost: meta.idHost, mode: meta.mode, status: meta.status, pengaturan: meta.pengaturan || {}, hasil,
        poinLobby,
        maksPeserta: meta.maksPeserta ?? MAKS_PEMAIN,
        izinViaLinkTeman: Boolean(meta.izinViaLinkTeman),
        izinGabung: meta.izinGabung ?? (meta.izinViaLinkTeman ? 'undangan' : 'semua'),
        izinMenonton: Boolean(meta.izinMenonton ?? true),
        hostSetujui: Boolean(meta.hostSetujui),
        hitung: meta.status === 'HITUNG_MUNDUR' ? (meta.hitung ?? null) : null,
        pemain: daftar.map(({ urut, ...p }) => p),
      });
    }

    const galatListener = (e) => setGalat(pesanGalat(e));
    setChat([]); // reset chat tiap masuk room
    const stop = [
      onValue(ref(db, `${dasar}/meta`), (s) => { data.meta = s.val(); susun(); }, galatListener),
      onValue(ref(db, `${dasar}/pemain`), (s) => { data.pemain = s.val() || {}; susun(); }, galatListener),
      onValue(ref(db, `${dasar}/skor`), (s) => { data.skor = s.val() || {}; susun(); }, galatListener),
      onValue(ref(db, `${dasar}/state/${idPemain}`), (s) => {
        const mentah = s.val();
        if (!mentah) return setGameState(null);
        try {
          const st = JSON.parse(mentah);
          const dt = Math.max(0, Date.now() + offset.current - (st._t || Date.now() + offset.current));
          setGameState({ ...koreksiWaktu(st, dt), _n: ++penghitung.current });
        } catch (e) { console.error('State rusak:', e); }
      }, galatListener),
      // Chat room: dengarkan pesan baru (id, nama, avatar, teks, t).
      onChildAdded(ref(db, `${dasar}/chat`), (s) => {
        const v = s.val();
        if (!v) return;
        setChat((c) => [...c, { id: v.id, nama: v.nama, avatar: v.avatar, teks: v.teks, t: v.t }].slice(-100));
      }, galatListener),
      // Kehadiran: tiap koneksi punya "sesi"; pemain dianggap terhubung selama punya ≥1 sesi (aman untuk refresh & banyak tab)
      onValue(ref(db, '.info/connected'), async (s) => {
        if (s.val() !== true) return;
        try {
          await onDisconnect(refSesi).remove();
          const pRef = ref(db, `${dasar}/pemain/${idPemain}`);
          const ada = await get(pRef);
          if (ada.exists()) await set(refSesi, true);
          else await set(pRef, { nama: profil.current.nama, avatar: profil.current.avatar, siap: false, urut: serverTimestamp(), sesi: { [sesiId]: true } });
        } catch (e) { lapor(e); }
      }),
    ];

    // Auto-kick AFK: host cek setiap 5 dtk, kirim perintah hapus pemain yang AFK melebihi batas.
    // Host lebih cepat (45 dtk) dari pemain biasa (60 dtk).
    const cekAFK = setInterval(() => {
      if (!mesin.current) return;
      const keluar = mesin.current.cekAFK();
      if (keluar.length) {
        // Hapus node pemain yang AFK (di lobi) atau tandai tersingkir (di tengah permainan via hapusPemain).
        update(ref(db, `${dasar}/pemain`), Object.fromEntries(keluar.map((id) => [id, null]))).catch(() => {});
      }
    }, 5000);

    return () => {
      stop.forEach((f) => f());
      clearInterval(cekAFK);
      clearTimeout(pemilihan.current?.t); pemilihan.current = null;
      lepasMesin();
      onDisconnect(refSesi).cancel().catch(() => {});
      remove(refSesi).catch(() => {});
    };
  }, [kode, idPemain]);

  // ───────────── Masuk / buat room ─────────────
  const gabung = useCallback(async (kodeMasuk, nama, avatar = '😎', viaLink = false, sebagaiPenonton = false) => {
    const { db } = fb.current || {};
    if (!db || !idPemain) return { ok: false, pesan: 'Belum terhubung ke Firebase. Tunggu sebentar.' };
    const k = String(kodeMasuk || '').trim().toUpperCase();
    nama = String(nama || '').trim().slice(0, 16);
    if (nama.length < 2) return { ok: false, pesan: 'Nama minimal 2 huruf.' };
    try {
      const [metaS, pemainS] = await Promise.all([get(ref(db, `rooms/${k}/meta`)), get(ref(db, `rooms/${k}/pemain`))]);
      if (!metaS.exists()) return { ok: false, pesan: 'Room tidak ditemukan. Cek lagi kodenya!' };
      const meta = metaS.val();
      const semua = pemainS.val() || {};
      if (!semua[idPemain]) {
        const status = meta.status;
        const izinGabung = meta.izinGabung || (meta.izinViaLinkTeman ? 'undangan' : 'semua');
        // Saat game berjalan: hanya boleh gabung sebagai penonton bila host mengizinkan menonton.
        if (status === 'BERMAIN' || status === 'HITUNG_MUNDUR') {
          if (!meta.izinMenonton) return { ok: false, pesan: 'Permainan sedang berjalan & host tak mengizinkan menonton.' };
          // Tambah sebagai penonton (node penonton, bukan pemain aktif).
          await set(ref(db, `rooms/${k}/penonton/${idPemain}`), { nama, avatar, t: Date.now() });
          profil.current = { nama, avatar };
          tulisSesi({ kode: k, nama, avatar });
          setKode(k);
          return { ok: true, penonton: true };
        }
        if (status !== 'LOBI' && status !== 'HASIL') return { ok: false, pesan: 'Permainan sedang berjalan.' };
        const maks = meta.maksPeserta || MAKS_PEMAIN;
        if (Object.keys(semua).length >= maks) return { ok: false, pesan: `Room sudah penuh (maks. ${maks} peserta).` };
        // Izin gabung: semua | teman | undangan.
        if (izinGabung === 'undangan' && !viaLink) {
          const temanRef = await get(ref(db, `rooms/${k}/teman/${idPemain}`));
          if (!temanRef.exists()) return { ok: false, pesan: 'Room terkunci. Hanya yang punya link undangan yang boleh gabung.' };
        } else if (izinGabung === 'teman') {
          const temanRef = await get(ref(db, `rooms/${k}/teman/${idPemain}`));
          if (!temanRef.exists()) return { ok: false, pesan: 'Room hanya untuk teman host. Minta host menambah UID-mu sebagai teman.' };
        }
        // Host harus menyetujui peserta baru?
        if (meta.hostSetujui && meta.idHost !== idPemain) {
          // Tandai sebagai "antrian" persetujuan; host akan approve.
          await set(ref(db, `rooms/${k}/antrian/${idPemain}`), { nama, avatar, t: Date.now() });
          profil.current = { nama, avatar };
          tulisSesi({ kode: k, nama, avatar });
          setKode(k);
          return { ok: true, menungguPersetujuan: true };
        }
        await set(ref(db, `rooms/${k}/pemain/${idPemain}`), { nama, avatar, siap: false, urut: serverTimestamp() });
      } else {
        await update(ref(db, `rooms/${k}/pemain/${idPemain}`), { nama, avatar });
      }
      profil.current = { nama, avatar };
      tulisSesi({ kode: k, nama, avatar });
      setKode(k);
      return { ok: true };
    } catch (e) { return { ok: false, pesan: pesanGalat(e) }; }
  }, [idPemain]);

  const buatRoom = useCallback(async (nama, avatar = '😎', { maksPeserta = 3, izinGabung = 'semua', izinMenonton = true, hostSetujui = false } = {}) => {
    const { db } = fb.current || {};
    if (!db || !idPemain) return { ok: false, pesan: 'Belum terhubung ke Firebase. Tunggu sebentar.' };
    nama = String(nama || '').trim().slice(0, 16);
    if (nama.length < 2) return { ok: false, pesan: 'Nama minimal 2 huruf.' };
    const maks = Math.max(2, Math.min(MAKS_PEMAIN, Number(maksPeserta) || 3));
    try {
      for (let i = 0; i < 8; i++) {
        const k = kodeAcak();
        const izinViaLinkTeman = izinGabung === 'undangan' || izinGabung === 'teman';
        const meta = {
          idHost: idPemain, mode: 'penyusup', status: 'LOBI', pengaturan: pengaturanBawaan('penyusup'), dibuat: Date.now(),
          maksPeserta: maks, izinViaLinkTeman, izinGabung, izinMenonton: Boolean(izinMenonton), hostSetujui: Boolean(hostSetujui),
        };
        const hasil = await runTransaction(ref(db, `rooms/${k}/meta`), (cur) => (cur ? undefined : meta));
        if (!hasil.committed) continue; // kode sudah dipakai, coba lagi
        await set(ref(db, `rooms/${k}/pemain/${idPemain}`), { nama, avatar, siap: false, urut: serverTimestamp() });
        profil.current = { nama, avatar };
        tulisSesi({ kode: k, nama, avatar });
        setKode(k);
        return { ok: true };
      }
      return { ok: false, pesan: 'Gagal membuat kode room, coba lagi.' };
    } catch (e) { return { ok: false, pesan: pesanGalat(e) }; }
  }, [idPemain]);

  // Sambung ulang otomatis setelah refresh
  const sudahCoba = useRef(false);
  useEffect(() => {
    if (!idPemain || !terhubung || sudahCoba.current) return;
    sudahCoba.current = true;
    const s = bacaSesi();
    if (s) {
      // Cek apakah ada ?kode= di URL (via link). Bila ada, anggap viaLink=true.
      let viaLink = false;
      try { viaLink = new URLSearchParams(window.location.search).has('kode'); } catch {}
      gabung(s.kode, s.nama, s.avatar, viaLink).then((b) => { if (!b.ok) tulisSesi(null); });
    }
  }, [idPemain, terhubung, gabung]);

  // Jaga layar tetap menyala selama permainan (timer host akan melambat bila tab/layar tidur)
  const sedangMain = room?.status === 'HITUNG_MUNDUR' || room?.status === 'BERMAIN';
  useEffect(() => {
    if (!sedangMain || !('wakeLock' in navigator)) return;
    let kunci = null;
    const minta = () => navigator.wakeLock.request('screen').then((k) => { kunci = k; }).catch(() => {});
    const saatTampil = () => { if (document.visibilityState === 'visible') minta(); };
    minta();
    document.addEventListener('visibilitychange', saatTampil);
    return () => { document.removeEventListener('visibilitychange', saatTampil); kunci?.release?.().catch(() => {}); };
  }, [sedangMain]);

  const keluar = useCallback(() => {
    const { db } = fb.current || {};
    const r = roomRef.current;
    menutup.current = true;
    tulisSesi(null);
    setKode(null); setRoom(null); setGameState(null); setChat([]);
    if (!db || !r) return;
    const aman = r.status === 'LOBI' || r.status === 'HASIL';
    const adaLain = r.pemain.some((p) => p.id !== idPemain && p.terhubung);
    if (aman && r.idHost === idPemain && !adaLain) {
      // Host keluar & tak ada pemain lain → hapus room sepenuhnya dari Firebase.
      remove(ref(db, `rooms/${r.kode}`)).catch(() => {});
    } else if (aman && r.idHost === idPemain) {
      // Host keluar tapi masih ada pemain → transfer host ke pemain tertua yang terhubung, lalu hapus diri.
      const kandidat = r.pemain.find((p) => p.id !== idPemain && p.terhubung);
      if (kandidat) update(ref(db, `rooms/${r.kode}/meta`), { idHost: kandidat.id }).catch(() => {});
      remove(ref(db, `rooms/${r.kode}/pemain/${idPemain}`)).catch(() => {});
    } else if (aman) {
      remove(ref(db, `rooms/${r.kode}/pemain/${idPemain}`)).catch(() => {});
    } // di tengah permainan: cukup putus (sesi dihapus saat berhenti berlangganan), pemain tetap tercatat
  }, [idPemain]);

  /** Cari room yang terbuka (status LOBI) dari kode. Untuk fitur "search a room". */
  const cariRoom = useCallback(async (kodeMasuk) => {
    const { db } = fb.current || {};
    if (!db || !idPemain) return { ok: false, pesan: 'Belum terhubung ke Firebase.' };
    const k = String(kodeMasuk || '').trim().toUpperCase();
    if (k.length < 4) return { ok: false, pesan: 'Kode minimal 4 karakter.' };
    try {
      const metaS = await get(ref(db, `rooms/${k}/meta`));
      if (!metaS.exists()) return { ok: false, pesan: 'Room tidak ditemukan.' };
      const meta = metaS.val();
      if (meta.status !== 'LOBI' && meta.status !== 'HASIL') return { ok: false, pesan: 'Permainan sedang berjalan.' };
      return { ok: true, kode: k, mode: meta.mode, status: meta.status };
    } catch (e) { return { ok: false, pesan: pesanGalat(e) }; }
  }, [idPemain]);

  /** Kirim pesan chat ke room. */
  const kirimChat = useCallback((teks) => {
    const { db } = fb.current || {};
    if (!db || !kode || !idPemain) return;
    const t = String(teks || '').trim().slice(0, 200);
    if (!t) return;
    push(ref(db, `rooms/${kode}/chat`), { id: idPemain, nama: profil.current.nama, avatar: profil.current.avatar, teks: t, t: Date.now() }).catch(() => {});
  }, [kode, idPemain]);

  /** Host: kick pemain (hapus dari room). */
  const kickPemain = useCallback((idTarget) => {
    const { db } = fb.current || {};
    if (!db || !kode || !room) return;
    if (room.idHost !== idPemain || idTarget === idPemain) return;
    remove(ref(db, `rooms/${kode}/pemain/${idTarget}`)).catch(() => {});
  }, [kode, idPemain, room]);

  /** Host: transfer kepemilikan room ke pemain lain. */
  const transferHost = useCallback((idTarget) => {
    const { db } = fb.current || {};
    if (!db || !kode || !room) return;
    if (room.idHost !== idPemain || idTarget === idPemain) return;
    update(ref(db, `rooms/${kode}/meta`), { idHost: idTarget }).catch(() => {});
  }, [kode, idPemain, room]);

  /** Host: tambah UID sebagai teman yang boleh gabung (untuk izin via link/teman). */
  const addTeman = useCallback((uidTeman) => {
    const { db } = fb.current || {};
    if (!db || !kode) return;
    const u = String(uidTeman || '').trim();
    if (u.length < 6) return;
    set(ref(db, `rooms/${kode}/teman/${u}`), true).catch(() => {});
  }, [kode]);

  /** Host: ubah konfigurasi room (maksPeserta, izinViaLinkTeman). */
  const ubahKonfigurasiRoom = useCallback((perubahan) => {
    const { db } = fb.current || {};
    if (!db || !kode || !room) return;
    if (room.idHost !== idPemain) return;
    const patch = {};
    if (perubahan.maksPeserta != null) patch.maksPeserta = Math.max(2, Math.min(MAKS_PEMAIN, Number(perubahan.maksPeserta) || MAKS_PEMAIN));
    if (perubahan.izinViaLinkTeman != null) patch.izinViaLinkTeman = Boolean(perubahan.izinViaLinkTeman);
    if (Object.keys(patch).length) update(ref(db, `rooms/${kode}/meta`), patch).catch(() => {});
  }, [kode, idPemain, room]);

  /** Host: hapus room sepenuhnya dari Firebase (jika kosong / dipaksa). */
  const hapusRoom = useCallback(() => {
    const { db } = fb.current || {};
    if (!db || !kode || !room) return;
    if (room.idHost !== idPemain) return;
    remove(ref(db, `rooms/${kode}`)).catch(() => {});
  }, [kode, idPemain, room]);

  /** Host: ganti kode room (membuat kode undangan baru) — semua node dipindahkan ke kode baru. */
  const gantiKodeRoom = useCallback(async () => {
    const { db } = fb.current || {};
    if (!db || !kode || !room || room.idHost !== idPemain) return { ok: false, pesan: 'Hanya host.' };
    try {
      const baru = kodeAcak();
      const snap = await get(ref(db, `rooms/${kode}`));
      if (snap.exists()) await set(ref(db, `rooms/${baru}`), snap.val());
      await remove(ref(db, `rooms/${kode}`));
      tulisSesi({ kode: baru, nama: profil.current.nama, avatar: profil.current.avatar });
      setKode(baru);
      return { ok: true, kode: baru };
    } catch (e) { return { ok: false, pesan: pesanGalat(e) }; }
  }, [kode, idPemain, room]);

  /** Matching: cari room LOBI yang TERBUKA (izinViaLinkTeman=false) untuk pemain yang ingin gabung cepat. */
  const cariRoomTerbuka = useCallback(async () => {
    const { db } = fb.current || {};
    if (!db || !idPemain) return { ok: false, pesan: 'Belum terhubung.' };
    try {
      const snap = await get(ref(db, 'rooms'));
      if (!snap.exists()) return { ok: false, pesan: 'Belum ada room terbuka. Buat sendiri atau masukkan kode.' };
      const semua = snap.val();
      const kandidat = Object.entries(semua).filter(([k, r]) => {
        const meta = r.meta || {};
        if (meta.status !== 'LOBI') return false;
        if (meta.izinViaLinkTeman) return false; // room terkunci, tak termasuk matching
        if (meta.izinGabung === 'teman' || meta.izinGabung === 'undangan') return false;
        const pemain = r.pemain || {};
        const n = Object.keys(pemain).length;
        const maks = meta.maksPeserta || MAKS_PEMAIN;
        return n < maks && n > 0;
      });
      if (!kandidat.length) return { ok: false, pesan: 'Belum ada room terbuka yang masih kosong.' };
      // Pilih room dengan pemain terbanyak (lebih seru) yang masih ada slot.
      const [k, r] = kandidat.sort((a, b) => Object.keys(b[1].pemain || {}).length - Object.keys(a[1].pemain || {}).length)[0];
      return { ok: true, kode: k, mode: r.meta.mode };
    } catch (e) { return { ok: false, pesan: pesanGalat(e) }; }
  }, [idPemain]);

  /* ───────────── Teman global (UID, persistent di localStorage) ─────────────
     Daftar UID teman yang disimpan per pengguna. Dipakai untuk add teman di beranda online. */
  const bacaTemanGlobal = useCallback(() => {
    try { return JSON.parse(localStorage.getItem(KUNCI_TEMAN) || '[]'); } catch { return []; }
  }, []);
  const [temanGlobal, setTemanGlobal] = useState(() => bacaTemanGlobal());
  const addTemanGlobal = useCallback((uid, nama) => {
    const u = String(uid || '').trim();
    if (u.length < 6) return false;
    const daftar = bacaTemanGlobal();
    if (daftar.some((t) => t.uid === u)) return false;
    const baru = [...daftar, { uid: u, nama: String(nama || 'Teman').slice(0, 16) }];
    try { localStorage.setItem(KUNCI_TEMAN, JSON.stringify(baru)); } catch {}
    setTemanGlobal(baru);
    return true;
  }, [bacaTemanGlobal]);
  const hapusTemanGlobal = useCallback((uid) => {
    const daftar = bacaTemanGlobal().filter((t) => t.uid !== uid);
    try { localStorage.setItem(KUNCI_TEMAN, JSON.stringify(daftar)); } catch {}
    setTemanGlobal(daftar);
  }, [bacaTemanGlobal]);

  /** Host: atur mode izin gabung ('semua' | 'teman' | 'undangan') & flag izin menonton & setujui peserta. */
  const ubahIzinGabung = useCallback((perubahan) => {
    const { db } = fb.current || {};
    if (!db || !kode || !room || room.idHost !== idPemain) return;
    const patch = {};
    if (perubahan.izinGabung) patch.izinGabung = perubahan.izinGabung;
    if (perubahan.izinMenonton != null) patch.izinMenonton = Boolean(perubahan.izinMenonton);
    if (perubahan.hostSetujui != null) patch.hostSetujui = Boolean(perubahan.hostSetujui);
    // izinViaLinkTeman tetap sinkron dengan izinGabung
    if (perubahan.izinGabung) patch.izinViaLinkTeman = perubahan.izinGabung === 'undangan' || perubahan.izinGabung === 'teman';
    if (Object.keys(patch).length) update(ref(db, `rooms/${kode}/meta`), patch).catch(() => {});
  }, [kode, idPemain, room]);

  /** Keluar dari game yang sedang berjalan (penonton atau pemain). Hapus node pemain bila di lobi/hasil; di tengah game cukup putus. */
  const keluarDariGame = useCallback(() => {
    const { db } = fb.current || {};
    if (!db || !kode) return;
    menutup.current = true;
    if (room && room.status === 'BERMAIN') {
      // Tandai terputus saja (engine host akan deteksi AFK & hapus nanti).
      remove(ref(db, `rooms/${kode}/sesi/${idPemain}`)).catch(() => {});
    } else {
      remove(ref(db, `rooms/${kode}/pemain/${idPemain}`)).catch(() => {});
    }
    tulisSesi(null); setKode(null); setRoom(null); setGameState(null); setChat([]);
    menutup.current = false;
  }, [kode, idPemain, room]);

  const nilai = useMemo(() => ({
    idPemain, terhubung, room, gameState, hitungMundur: room?.hitung ?? null, galat, daftarGame, chat, teman, setGalat,
    gabung, buatRoom, keluar, cariRoom, kirimChat, kickPemain, transferHost, addTeman, ubahKonfigurasiRoom, hapusRoom,
    gantiKodeRoom, cariRoomTerbuka, temanGlobal, addTemanGlobal, hapusTemanGlobal, ubahIzinGabung, keluarDariGame,
    siap: (v) => { const { db } = fb.current; if (kode) update(ref(db, `rooms/${kode}/pemain/${idPemain}`), { siap: Boolean(v) }).catch(() => {}); },
    pilihMode: (mode) => mesin.current?.pilihMode(mode),
    ubahPengaturan: (kunci, nilaiBaru) => mesin.current?.ubahPengaturan(kunci, nilaiBaru),
    mulai: async () => (mesin.current ? mesin.current.mulai() : { ok: false, pesan: 'Hanya host yang boleh memulai.' }),
    aksi: (aksi, data = {}) => {
      if (mesin.current) return mesin.current.aksi(idPemain, aksi, data); // host: langsung, tanpa lewat jaringan
      const { db } = fb.current || {};
      if (!db || !kode) return;
      push(ref(db, `rooms/${kode}/aksi`), { id: idPemain, a: String(aksi), d: JSON.stringify(data) }).catch(() => {});
    },
    kembaliLobi: () => mesin.current?.kembaliKeLobi(),
  }), [idPemain, terhubung, room, gameState, galat, daftarGame, chat, teman, gabung, buatRoom, keluar, kode, cariRoom, kirimChat, kickPemain, transferHost, addTeman, ubahKonfigurasiRoom, hapusRoom, gantiKodeRoom, cariRoomTerbuka, temanGlobal, addTemanGlobal, hapusTemanGlobal, ubahIzinGabung, keluarDariGame]);

  return <Konteks.Provider value={nilai}>{children}</Konteks.Provider>;
}
