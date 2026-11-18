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
import { MesinHost, pengaturanBawaan, MAKS_PEMAIN } from '@/engine/host.js';

const KUNCI_SESI = 'unpiche_sesi';
const ALFABET_KODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // tanpa 0/O/1/I agar tidak membingungkan
const BATAS_GANTI_HOST_MS = 8000;

const Konteks = createContext(null);
export const usePermainan = () => useContext(Konteks);

const bacaSesi = () => { try { return JSON.parse(localStorage.getItem(KUNCI_SESI)); } catch { return null; } };
const tulisSesi = (v) => { try { v ? localStorage.setItem(KUNCI_SESI, JSON.stringify(v)) : localStorage.removeItem(KUNCI_SESI); } catch {} };

const kodeAcak = (n = 5) => Array.from({ length: n }, () => ALFABET_KODE[Math.floor(Math.random() * ALFABET_KODE.length)]).join('');
const pesanGalat = (e) => (e?.code === 'PERMISSION_DENIED' || /permission_denied/i.test(e?.message || ''))
  ? 'Akses ditolak Firebase. Pastikan Rules Realtime Database sudah dipasang (lihat README).'
  : `${e?.code ? `[${e.code}] ` : ''}${e?.message || 'Terjadi kesalahan.'}`;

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
    const batasLogin = setTimeout(() => { if (!auth.currentUser) setGalat('Login anonim belum berhasil setelah 8 detik. Cek Authentication → Anonymous & Authorized domains, atau pembatasan API key.'); }, 8000);
    const stopAuth = onAuthStateChanged(auth, (u) => {
      if (u) { clearTimeout(batasLogin); setIdPemain(u.uid); }
      else signInAnonymously(auth).catch((e) => setGalat(`Gagal masuk ke Firebase: ${pesanGalat(e)} (pastikan Authentication → Anonymous sudah aktif)`));
    }, (e) => setGalat(`Auth error: ${pesanGalat(e)}`));
    const stopKonek = onValue(ref(db, '.info/connected'), (s) => { const ok = s.val() === true; setTerhubung(ok); if (ok) clearTimeout(batas); });
    const stopOffset = onValue(ref(db, '.info/serverTimeOffset'), (s) => { offset.current = s.val() || 0; });
    return () => { clearTimeout(batas); clearTimeout(batasLogin); stopAuth(); stopKonek(); stopOffset(); };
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
        nungguIzin: Boolean(p.nungguIzin),
      })).sort((a, b) => a.urut - b.urut || (a.id < b.id ? -1 : 1));

      // Izin bergabung: host menyetujui lewat meta/izin/{id}; bila Rules menolak field meta baru,
      // host menulis cadangan di node pemain itu sendiri (diterima) yang bisa dibaca pemainnya.
      const putusanIzin = meta.izin?.[idPemain] ?? data.pemain[idPemain]?.diterima;
      if (putusanIzin === 'ya' && data.pemain[idPemain]?.nungguIzin) {
        update(ref(db, `${dasar}/pemain/${idPemain}`), { nungguIzin: null, diterima: null }).catch(lapor);
      }
      if (putusanIzin === 'tidak') { // host menolak → keluar otomatis dari room
        if (!menutup.current) {
          menutup.current = true;
          tulisSesi(null);
          remove(ref(db, `${dasar}/pemain/${idPemain}`)).catch(() => {});
          setKode(null); setRoom(null); setGameState(null); setGalat('Host tidak mengizinkanmu masuk ke room ini.');
        }
        return;
      }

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
      setRoom({
        kode, idHost: meta.idHost, mode: meta.mode, status: meta.status, pengaturan: meta.pengaturan || {}, hasil,
        maksPeserta: Math.max(2, Math.min(MAKS_PEMAIN, Number(meta.maksPeserta) || MAKS_PEMAIN)),
        izinHost: Boolean(meta.izinHost),
        izin: meta.izin || null,
        hitung: meta.status === 'HITUNG_MUNDUR' ? (meta.hitung ?? null) : null,
        pemain: daftar.map(({ urut, ...p }) => p),
      });
    }

    const galatListener = (e) => setGalat(pesanGalat(e));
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

    return () => {
      stop.forEach((f) => f());
      clearTimeout(pemilihan.current?.t); pemilihan.current = null;
      lepasMesin();
      onDisconnect(refSesi).cancel().catch(() => {});
      remove(refSesi).catch(() => {});
    };
  }, [kode, idPemain]);

  // ───────────── Masuk / buat room ─────────────
  const gabung = useCallback(async (kodeMasuk, nama, avatar = '😎') => {
    const { db } = fb.current || {};
    if (!db || !idPemain) return { ok: false, pesan: 'Belum terhubung ke Firebase. Tunggu sebentar.' };
    const k = String(kodeMasuk || '').trim().toUpperCase();
    nama = String(nama || '').trim().slice(0, 16);
    if (nama.length < 2) return { ok: false, pesan: 'Nama minimal 2 huruf.' };
    try {
      const [metaS, pemainS] = await Promise.all([get(ref(db, `rooms/${k}/meta`)), get(ref(db, `rooms/${k}/pemain`))]);
      if (!metaS.exists()) return { ok: false, pesan: 'Room tidak ditemukan. Cek lagi kodenya!' };
      const m = metaS.val();
      const batas = Math.max(2, Math.min(MAKS_PEMAIN, Number(m.maksPeserta) || MAKS_PEMAIN));
      const semua = pemainS.val() || {};
      if (!semua[idPemain]) {
        const status = m.status;
        if (status !== 'LOBI' && status !== 'HASIL') return { ok: false, pesan: 'Permainan sedang berjalan. Tunggu ronde berikutnya.' };
        if (Object.keys(semua).length >= batas) return { ok: false, pesan: `Room sudah penuh (maks. ${batas} peserta).` };
        const node = { nama, avatar, siap: false, urut: serverTimestamp() };
        if (m.izinHost) node.nungguIzin = true; // pemain baru menunggu izin host
        await set(ref(db, `rooms/${k}/pemain/${idPemain}`), node);
      } else {
        await update(ref(db, `rooms/${k}/pemain/${idPemain}`), { nama, avatar });
      }
      profil.current = { nama, avatar };
      tulisSesi({ kode: k, nama, avatar });
      setKode(k);
      return { ok: true, nungguIzin: Boolean(m.izinHost) && !semua[idPemain] };
    } catch (e) { return { ok: false, pesan: pesanGalat(e) }; }
  }, [idPemain]);

  const buatRoom = useCallback(async (nama, avatar = '😎', opsi = {}) => {
    const { db } = fb.current || {};
    if (!db || !idPemain) return { ok: false, pesan: 'Belum terhubung ke Firebase. Tunggu sebentar.' };
    nama = String(nama || '').trim().slice(0, 16);
    if (nama.length < 2) return { ok: false, pesan: 'Nama minimal 2 huruf.' };
    try {
      const maksPeserta = Math.max(2, Math.min(MAKS_PEMAIN, Math.round(Number(opsi.maksPeserta) || MAKS_PEMAIN)));
      const izinHost = Boolean(opsi.izinHost);
      for (let i = 0; i < 8; i++) {
        const k = kodeAcak();
        const dasar = { idHost: idPemain, mode: 'penyusup', status: 'LOBI', pengaturan: pengaturanBawaan('penyusup'), dibuat: Date.now() };
        // v0.4 menulis field baru (maksPeserta & izinHost) ke meta. Bila Rules Firebase yang terpasang masih lama
        // dan menolak field asing → coba sekali lagi TANPA keduanya supaya buat room tetap berhasil
        // (batas peserta kembali ke 20 & izin host mati). Perbarui Rules (lihat database.rules.json) untuk fitur penuh.
        let hasil = null;
        try {
          hasil = await runTransaction(ref(db, `rooms/${k}/meta`), (cur) => (cur ? undefined : { ...dasar, maksPeserta, izinHost }));
        } catch { hasil = null; } // ditolak rules → fallback di bawah
        let kompatibel = false;
        if (!hasil?.committed) {
          kompatibel = true;
          try {
            hasil = await runTransaction(ref(db, `rooms/${k}/meta`), (cur) => (cur ? undefined : dasar));
          } catch (e) { return { ok: false, pesan: pesanGalat(e) }; }
        }
        if (!hasil.committed) continue; // kode sudah dipakai, coba lagi
        await set(ref(db, `rooms/${k}/pemain/${idPemain}`), { nama, avatar, siap: false, urut: serverTimestamp() });
        profil.current = { nama, avatar };
        tulisSesi({ kode: k, nama, avatar });
        setKode(k);
        return { ok: true, kompatibel };
      }
      return { ok: false, pesan: 'Gagal membuat kode room, coba lagi.' };
    } catch (e) { return { ok: false, pesan: pesanGalat(e) }; }
  }, [idPemain]);

  // Host mengizinkan / menolak pemain baru yang menunggu. Utama: meta/izin/{id} (host pemilik meta).
  // Cadangan bila Rules menolak field meta baru: tulis ke node pemain itu (diterima) → pemain membacanya sendiri.
  const izinMasuk = useCallback((id, ya) => {
    const { db } = fb.current || {};
    const r = roomRef.current;
    if (!db || !r || r.idHost !== idPemain) return;
    const nilai = ya ? 'ya' : 'tidak';
    update(ref(db, `rooms/${r.kode}/meta`), { [`izin/${id}`]: nilai })
      .catch(() => update(ref(db, `rooms/${r.kode}/pemain/${id}`), { diterima: nilai }).catch(() => {}));
  }, [idPemain]);

  // Sambung ulang otomatis setelah refresh
  const sudahCoba = useRef(false);
  useEffect(() => {
    if (!idPemain || !terhubung || sudahCoba.current) return;
    sudahCoba.current = true;
    const s = bacaSesi();
    if (s) gabung(s.kode, s.nama, s.avatar).then((b) => { if (!b.ok) tulisSesi(null); });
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
    setKode(null); setRoom(null); setGameState(null);
    if (!db || !r) return;
    const aman = r.status === 'LOBI' || r.status === 'HASIL';
    const adaLain = r.pemain.some((p) => p.id !== idPemain && p.terhubung);
    if (aman && r.idHost === idPemain && !adaLain) {
      update(ref(db, `rooms/${r.kode}`), { meta: null, skor: null, state: null, aksi: null, [`pemain/${idPemain}`]: null }).catch(() => {});
    } else if (aman) {
      remove(ref(db, `rooms/${r.kode}/pemain/${idPemain}`)).catch(() => {});
    } // di tengah permainan: cukup putus (sesi dihapus saat berhenti berlangganan), pemain tetap tercatat
  }, [idPemain]);

  const nilai = useMemo(() => ({
    idPemain, terhubung, room, gameState, hitungMundur: room?.hitung ?? null, galat, daftarGame, setGalat,
    gabung, buatRoom, keluar, izinMasuk,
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
  }), [idPemain, terhubung, room, gameState, galat, daftarGame, gabung, buatRoom, keluar, izinMasuk, kode]);

  return <Konteks.Provider value={nilai}>{children}</Konteks.Provider>;
}
