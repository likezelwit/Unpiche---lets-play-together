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
import { MesinHost, pengaturanBawaan, MAKS_PEMAIN, BATAS_AFK_MS, BATAS_AFK_HOST_MS, BATAS_SEMUA_PUTUS_MS } from '@/engine/host.js';
import {
  bersihTeks,
  kodeRoomSah,
  normalisasiKode,
  PESAN_IZIN,
  PESAN_TIDAK_MERESPON,
  PESAN_TIDAK_VALID,
  petakanPesanGalat,
  uidSah,
} from '@/lib/validasi.js';

const KUNCI_SESI = 'unpiche_sesi';
const KUNCI_TEMAN = 'unpiche_teman'; // daftar UID teman (localStorage)
const ALFABET_KODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // tanpa 0/O/1/I agar tidak membingungkan
const BATAS_GANTI_HOST_MS = 8000;

async function hapusNodeRoom(db, kodeRoom) {
  if (!db || !kodeRoom) return;
  await remove(ref(db, `roomsPublic/${kodeRoom}`)).catch(() => {});
  const anak = ['aksi', 'chat', 'reaksi', 'menunggu', 'teman', 'skor', 'state', 'voice', 'rtc'];
  await Promise.all(anak.map((n) => remove(ref(db, `rooms/${kodeRoom}/${n}`)).catch(() => {})));
  await remove(ref(db, `rooms/${kodeRoom}/pemain`)).catch(() => {});
  await remove(ref(db, `rooms/${kodeRoom}/meta`)).catch(() => {});
}

const Konteks = createContext(null);
export const usePermainan = () => useContext(Konteks);

const bacaSesi = () => { try { return JSON.parse(localStorage.getItem(KUNCI_SESI)); } catch { return null; } };
const tulisSesi = (v) => { try { v ? localStorage.setItem(KUNCI_SESI, JSON.stringify(v)) : localStorage.removeItem(KUNCI_SESI); } catch {} };
const bacaTeman = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(KUNCI_TEMAN));
    return Array.isArray(raw) ? raw.filter((t) => t && typeof t.uid === 'string') : [];
  } catch { return []; }
};
const tulisTeman = (v) => { try { localStorage.setItem(KUNCI_TEMAN, JSON.stringify(v)); } catch {} };

const kodeAcak = (n = 5) => Array.from({ length: n }, () => ALFABET_KODE[Math.floor(Math.random() * ALFABET_KODE.length)]).join('');
const pesanGalat = (e, fallbackJenis = 'bug') => petakanPesanGalat(e, fallbackJenis);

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
  const [reaksi, setReaksi] = useState([]); // reaksi pengamat real-time
  const [teman, setTeman] = useState([]); // daftar teman lokal: [{ uid, nama }]
  const [daftarMenunggu, setDaftarMenunggu] = useState([]); // antrean peserta menunggu persetujuan host
  const [menungguPersetujuan, setMenungguPersetujuan] = useState(null); // { kode, nama, avatar } saat user menunggu ACC host
  const daftarGame = useMemo(() => GAME.meta(), []);

  const fb = useRef(null);
  const mesin = useRef(null);      // MesinHost, hanya ada bila saya host
  const lepasAksi = useRef(null);
  const offset = useRef(0);        // selisih jam perangkat ↔ jam server Firebase
  const penghitung = useRef(0);
  const profil = useRef({ nama: '', avatar: '😎' });
  const roomRef = useRef(null);
  const temanRef = useRef([]);
  const pemilihan = useRef(null);  // pemilihan host baru yang sedang menunggu
  const menutup = useRef(false);   // true saat saya sendiri yang menghapus/meninggalkan/pindah room
  const lepasSemuaRef = useRef(null); // lepas seluruh listener room secara sinkron sebelum keluar/hapus
  roomRef.current = room;
  temanRef.current = teman;

  useEffect(() => { setTeman(bacaTeman()); }, []);

  // ───────────── Auth anonim + status koneksi ─────────────
  useEffect(() => {
    let x;
    try { x = ambilFirebase(); } catch (e) { setGalat(pesanGalat(e, 'bug')); return; }
    fb.current = x;
    const { auth, db } = x;
    let batas = null;
    const mulaiBatas = () => {
      clearTimeout(batas);
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setGalat('Tidak ada koneksi internet. Mode Online / Mabar wajib memakai internet.');
        return;
      }
      batas = setTimeout(() => setGalat(PESAN_TIDAK_MERESPON), 10000);
    };
    const cobaMasukAnonim = () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      if (!auth.currentUser) {
        signInAnonymously(auth).catch((e) => {
          if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            setGalat('Tidak ada koneksi internet. Mode Online / Mabar wajib memakai internet.');
          } else {
            setGalat(pesanGalat(e, 'izin'));
          }
        });
      }
    };

    mulaiBatas();
    const stopAuth = onAuthStateChanged(auth, (u) => {
      if (u) {
        setIdPemain(u.uid);
        setGalat((prev) => (prev.includes('koneksi internet') ? '' : prev));
      } else {
        cobaMasukAnonim();
      }
    });
    const stopKonek = onValue(ref(db, '.info/connected'), (s) => {
      const ok = s.val() === true;
      setTerhubung(ok);
      if (ok) {
        clearTimeout(batas);
        setGalat((prev) => (prev.includes('koneksi') ? '' : prev));
      }
    });
    const stopOffset = onValue(ref(db, '.info/serverTimeOffset'), (s) => { offset.current = s.val() || 0; });

    const onOnline = () => {
      setGalat('');
      mulaiBatas();
      cobaMasukAnonim();
    };
    const onOffline = () => {
      clearTimeout(batas);
      setTerhubung(false);
      setGalat('Tidak ada koneksi internet. Mode Online / Mabar wajib memakai internet.');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      clearTimeout(batas);
      stopAuth();
      stopKonek();
      stopOffset();
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // ───────────── Daftar Teman Lokal (Pojok kanan atas) ─────────────
  const tambahTemanProfil = useCallback((uid, nama = '') => {
    const cleanUid = String(uid || '').trim();
    if (!uidSah(cleanUid)) return { ok: false, pesan: PESAN_TIDAK_VALID };
    if (cleanUid === idPemain) return { ok: false, pesan: PESAN_TIDAK_VALID };
    const cleanNama = bersihTeks(nama, 16) || `Teman-${cleanUid.slice(0, 4)}`;
    setTeman((prev) => {
      const ada = prev.some((t) => t.uid === cleanUid);
      const baru = ada ? prev.map((t) => (t.uid === cleanUid ? { uid: cleanUid, nama: cleanNama } : t)) : [...prev, { uid: cleanUid, nama: cleanNama }];
      tulisTeman(baru);
      return baru;
    });
    // Jika sedang jadi host di room, sinkronkan juga ke whitelist teman room
    const { db } = fb.current || {};
    if (db && kode && roomRef.current?.idHost === idPemain) {
      set(ref(db, `rooms/${kode}/teman/${cleanUid}`), true).catch(() => {});
    }
    return { ok: true };
  }, [idPemain, kode]);

  const hapusTemanProfil = useCallback((uid) => {
    setTeman((prev) => {
      const baru = prev.filter((t) => t.uid !== uid);
      tulisTeman(baru);
      return baru;
    });
  }, []);

  // ───────────── Sinkronisasi daftar room publik (untuk Cari Room / Matchmaking) ─────────────
  const sinkronRoomsPublic = useCallback((kodeRoom, meta, jumlahPemain) => {
    const { db } = fb.current || {};
    if (!db || !kodeRoom) return;
    const siapa = meta?.siapaBisaGabung || (meta?.izinViaLinkTeman ? 'undangan' : 'semua');
    const terbuka = meta && siapa === 'semua' && (meta.status === 'LOBI' || meta.status === 'HASIL');
    if (terbuka) {
      set(ref(db, `roomsPublic/${kodeRoom}`), {
        kode: kodeRoom,
        mode: meta.mode || 'penyusup',
        status: meta.status,
        jumlahPemain: jumlahPemain ?? 1,
        maksPeserta: meta.maksPeserta ?? 3,
        izinkanMenonton: Boolean(meta.izinkanMenonton),
        perluPersetujuanHost: Boolean(meta.perluPersetujuanHost),
        dibuat: meta.dibuat || Date.now(),
      }).catch(() => {});
    } else {
      remove(ref(db, `roomsPublic/${kodeRoom}`)).catch(() => {});
    }
  }, []);

  // ───────────── Dengarkan status menunggu persetujuan host ─────────────
  useEffect(() => {
    if (!menungguPersetujuan || !idPemain || !fb.current) return;
    const { db } = fb.current;
    const k = menungguPersetujuan.kode;
    let adaMenunggu = true;
    const stopMenunggu = onValue(ref(db, `rooms/${k}/menunggu/${idPemain}`), (s) => {
      adaMenunggu = s.exists();
      if (!adaMenunggu) {
        // Cek apakah sudah dipindah ke pemain oleh host atau ditolak
        get(ref(db, `rooms/${k}/pemain/${idPemain}`)).then((pSnap) => {
          if (pSnap.exists()) {
            profil.current = { nama: menungguPersetujuan.nama, avatar: menungguPersetujuan.avatar };
            tulisSesi({ kode: k, nama: menungguPersetujuan.nama, avatar: menungguPersetujuan.avatar });
            setMenungguPersetujuan(null);
            setKode(k);
          } else {
            setMenungguPersetujuan(null);
            setGalat('Permintaan masuk ditolak atau dibatalkan.');
          }
        }).catch(() => {});
      }
    });
    const stopPemain = onValue(ref(db, `rooms/${k}/pemain/${idPemain}`), (s) => {
      if (s.exists()) {
        profil.current = { nama: menungguPersetujuan.nama, avatar: menungguPersetujuan.avatar };
        tulisSesi({ kode: k, nama: menungguPersetujuan.nama, avatar: menungguPersetujuan.avatar });
        setMenungguPersetujuan(null);
        setKode(k);
      }
    });
    return () => { stopMenunggu(); stopPemain(); };
  }, [menungguPersetujuan, idPemain]);

  // ───────────── Dengarkan antrean persetujuan khusus untuk host ─────────────
  useEffect(() => {
    if (!kode || !idPemain || !fb.current || room?.idHost !== idPemain) {
      setDaftarMenunggu([]);
      return;
    }
    const { db } = fb.current;
    return onValue(ref(db, `rooms/${kode}/menunggu`), (s) => {
      const val = s.val() || {};
      setDaftarMenunggu(Object.entries(val).map(([id, v]) => ({ id, nama: v?.nama || 'Pemain', avatar: v?.avatar || '😎', penonton: Boolean(v?.penonton), t: v?.t || 0 })));
    }, () => {});
  }, [kode, idPemain, room?.idHost]);

  // ───────────── Berlangganan ke room ─────────────
  useEffect(() => {
    if (!kode || !idPemain || !fb.current) return;
    const { db } = fb.current;
    const dasar = `rooms/${kode}`;
    const data = { meta: undefined, pemain: undefined, skor: undefined };
    const sesiId = push(ref(db)).key;
    const refSesi = ref(db, `${dasar}/pemain/${idPemain}/sesi/${sesiId}`);
    let galatTerakhir;
    const semuaPutusSejakRef = { current: null };
    let offlineSejak = null;
    menutup.current = false;
    const isIzinDitolak = (e) => e?.code === 'PERMISSION_DENIED' || /permission_denied/i.test(e?.message || '');
    const lapor = (e) => {
      if (menutup.current) return;
      if (isIzinDitolak(e)) {
        setGalat(PESAN_IZIN);
        return;
      }
      setGalat(PESAN_TIDAK_MERESPON);
    };

    function lepasMesin() {
      lepasAksi.current?.(); lepasAksi.current = null;
      mesin.current?.hancurkan(); mesin.current = null;
    }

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
        awal: { mode: meta.mode, pengaturan: meta.pengaturan, status: meta.status, hasil, poinLobby: meta.poinLobby },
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
      }, (e) => {
        if (menutup.current) return;
        if (isIzinDitolak(e)) {
          // Hak akses aksi hanya milik host aktif; bila host baru saja berpindah/room ditutup, lepas mesin secara bersih.
          lepasMesin();
          get(ref(db, `${dasar}/meta/idHost`)).then((snap) => {
            if (!menutup.current && snap.exists() && snap.val() === idPemain) {
              setGalat(pesanGalat(e));
            }
          }).catch(() => {});
          return;
        }
        lapor(e);
      });
    }

    function susun() {
      if (data.meta === undefined || data.pemain === undefined || data.skor === undefined) return;
      const meta = data.meta;
      if (meta === null) { // room sudah dihapus
        if (menutup.current) return;
        tulisSesi(null); lepasMesin(); setKode(null); setRoom(null); setGameState(null); setDaftarMenunggu([]); setGalat('Room sudah ditutup.');
        return;
      }
      // Host mengganti kode room → ikut pindah ke kode baru secara otomatis
      if (meta.pindahKe && meta.pindahKe !== kode) {
        const kodeBaru = meta.pindahKe;
        menutup.current = true;
        lepasMesin();
        tulisSesi({ kode: kodeBaru, nama: profil.current.nama, avatar: profil.current.avatar });
        setKode(kodeBaru);
        return;
      }

      const daftar = Object.entries(data.pemain).map(([id, p]) => ({
        id, nama: p.nama || '—', avatar: p.avatar || '😎', siap: Boolean(p.siap), penonton: Boolean(p.penonton),
        voteGame: p.voteGame || null, saranGame: p.saranGame || null,
        kursi: Number.isInteger(p.kursi) ? p.kursi : null,
        urut: p.urut || 0,
        terhubung: Boolean(p.sesi) && Object.keys(p.sesi).length > 0, skor: data.skor[id] ?? 0,
      })).sort((a, b) => a.urut - b.urut || (a.id < b.id ? -1 : 1));

      // Pantau status semua pemain terputus (10 detik -> lobby dihapus otomatis)
      if (daftar.length > 0 && daftar.every((p) => !p.terhubung)) {
        if (semuaPutusSejakRef.current === null) semuaPutusSejakRef.current = Date.now();
      } else {
        semuaPutusSejakRef.current = null;
      }

      // Jika saya di-kick atau dipindah ke waiting room oleh host
      if (data.pemain && Object.keys(data.pemain).length > 0 && !data.pemain[idPemain] && meta.idHost !== idPemain && !menutup.current) {
        // Pastikan bukan race condition saat baru masuk
        if (roomRef.current?.kode === kode && roomRef.current?.pemain.some((p) => p.id === idPemain)) {
          menutup.current = true;
          tulisSesi(null); lepasMesin(); setKode(null); setRoom(null); setGameState(null);
          get(ref(db, `${dasar}/menunggu/${idPemain}`)).then((mSnap) => {
            if (mSnap.exists()) {
              setMenungguPersetujuan({ kode, nama: profil.current.nama || 'Pemain', avatar: profil.current.avatar || '😎' });
              setGalat('Host memindahkanmu ke waiting room.');
            } else {
              setGalat('Kamu telah dikeluarkan dari room.');
            }
          }).catch(() => {
            setGalat('Kamu telah dikeluarkan dari room.');
          });
          return;
        }
      }

      // Saya host? → jalankan mesin. Bukan lagi host? → matikan.
      if (meta.idHost === idPemain && !mesin.current) buatMesin(meta, daftar);
      else if (meta.idHost !== idPemain && mesin.current) lepasMesin();
      mesin.current?.perbaruiPemain(daftar);

      if (meta.idHost === idPemain) {
        if (meta.jumlahPemain !== daftar.length) {
          update(ref(db, `${dasar}/meta`), { jumlahPemain: daftar.length }).catch(() => {});
        }
        sinkronRoomsPublic(kode, meta, daftar.length);
      }

      // Host putus → pemain tertua yang terhubung mengambil alih setelah jeda (waktu untuk refresh halaman)
      const host = daftar.find((p) => p.id === meta.idHost);
      const kandidat = daftar.find((p) => p.terhubung && !p.penonton) || daftar.find((p) => p.terhubung);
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
      let poinLobby = {};
      try { poinLobby = meta.poinLobby ? JSON.parse(meta.poinLobby) : {}; } catch {}
      const siapaBisaGabung = meta.siapaBisaGabung || (meta.izinViaLinkTeman ? 'undangan' : 'semua');
      setRoom({
        kode, idHost: meta.idHost, mode: meta.mode, status: meta.status, pengaturan: meta.pengaturan || {}, hasil,
        poinLobby,
        maksPeserta: meta.maksPeserta ?? 3,
        siapaBisaGabung,
        izinViaLinkTeman: siapaBisaGabung === 'undangan',
        izinkanMenonton: Boolean(meta.izinkanMenonton),
        perluPersetujuanHost: Boolean(meta.perluPersetujuanHost),
        hitung: meta.status === 'HITUNG_MUNDUR' ? (meta.hitung ?? null) : null,
        pemain: daftar.map(({ urut, ...p }) => p),
      });
    }

    const galatListener = (e) => {
      if (menutup.current) return;
      setGalat(pesanGalat(e));
    };
    setChat([]);
    setReaksi([]);
    setDaftarMenunggu([]);
    const masukSejak = Date.now() - 3000;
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
      onChildAdded(ref(db, `${dasar}/chat`), (s) => {
        const v = s.val();
        if (!v) return;
        setChat((c) => [...c, { id: v.id, nama: v.nama, avatar: v.avatar, teks: v.teks, t: v.t }].slice(-100));
      }, galatListener),
      onChildAdded(ref(db, `${dasar}/reaksi`), (s) => {
        const v = s.val();
        if (!v || (v.t && v.t < masukSejak)) return;
        const key = s.key || `${v.id}_${v.t}`;
        setReaksi((prev) => [...prev.slice(-10), { key, id: v.id, nama: v.nama, avatar: v.avatar, emoji: v.emoji, t: v.t }]);
        setTimeout(() => { setReaksi((prev) => prev.filter((item) => item.key !== key)); }, 3200);
      }, () => {}),
      onValue(ref(db, '.info/connected'), async (s) => {
        const terkoneksi = s.val() === true;
        if (!terkoneksi) {
          if (offlineSejak === null) offlineSejak = Date.now();
          return;
        }
        const durasiOffline = offlineSejak !== null ? (Date.now() - offlineSejak) : 0;
        offlineSejak = null;
        if (menutup.current) return;
        try {
          await onDisconnect(refSesi).remove();
          if (menutup.current) return;
          const pRef = ref(db, `${dasar}/pemain/${idPemain}`);
          const [ada, semuaPemainSnap, metaSnap] = await Promise.all([
            get(pRef),
            get(ref(db, `${dasar}/pemain`)).catch(() => null),
            get(ref(db, `${dasar}/meta`)).catch(() => null),
          ]);
          if (menutup.current) return;
          // Bila sebelumnya offline >= 10 detik dan seluruh pemain di server juga kosong sesinya -> hapus lobby usang
          const petaPemain = semuaPemainSnap?.val() || {};
          const adaYangAktif = Object.values(petaPemain).some((p) => p?.sesi && Object.keys(p.sesi).length > 0);
          const metaSaatIni = metaSnap?.val();
          if (durasiOffline >= BATAS_SEMUA_PUTUS_MS && !adaYangAktif && metaSaatIni?.idHost === idPemain) {
            menutup.current = true;
            lepasSemuaRef.current?.();
            lepasSemuaRef.current = null;
            tulisSesi(null);
            hapusNodeRoom(db, kode).catch(() => {});
            setKode(null); setRoom(null); setGameState(null); setChat([]); setDaftarMenunggu([]);
            setGalat('Lobby otomatis dihapus karena seluruh pemain terputus selama 10 detik.');
            return;
          }
          if (ada.exists()) {
            await set(refSesi, true);
          } else if (!roomRef.current || roomRef.current.kode !== kode) {
            await set(pRef, { nama: profil.current.nama, avatar: profil.current.avatar, siap: false, penonton: false, urut: serverTimestamp(), sesi: { [sesiId]: true } });
          }
        } catch (e) { lapor(e); }
      }),
    ];

    const cekAFK = setInterval(() => {
      if (menutup.current) return;
      const semuaPutusLama = (mesin.current && mesin.current.harusHapusKosong())
        || (semuaPutusSejakRef.current !== null && Date.now() - semuaPutusSejakRef.current >= BATAS_SEMUA_PUTUS_MS);
      if (semuaPutusLama) {
        const sayaHostSekarang = Boolean(mesin.current || roomRef.current?.idHost === idPemain);
        menutup.current = true;
        lepasSemuaRef.current?.();
        lepasSemuaRef.current = null;
        tulisSesi(null);
        if (sayaHostSekarang) hapusNodeRoom(db, kode).catch(() => {});
        setKode(null); setRoom(null); setGameState(null); setChat([]); setDaftarMenunggu([]);
        setGalat('Lobby otomatis dihapus karena seluruh pemain terputus selama 10 detik.');
        return;
      }
      if (!mesin.current) return;
      const keluarAfk = mesin.current.cekAFK();
      if (keluarAfk.length) {
        update(ref(db, `${dasar}/pemain`), Object.fromEntries(keluarAfk.map((id) => [id, null]))).catch(() => {});
      }
    }, 2000);

    const bersihkanSemua = () => {
      stop.forEach((f) => f());
      clearInterval(cekAFK);
      clearTimeout(pemilihan.current?.t); pemilihan.current = null;
      lepasMesin();
      onDisconnect(refSesi).cancel().catch(() => {});
      remove(refSesi).catch(() => {});
    };
    lepasSemuaRef.current = bersihkanSemua;

    return () => {
      if (lepasSemuaRef.current === bersihkanSemua) lepasSemuaRef.current = null;
      bersihkanSemua();
    };
  }, [kode, idPemain, sinkronRoomsPublic]);

  // ───────────── Masuk / buat room ─────────────
  const gabung = useCallback(async (kodeMasuk, nama, avatar = '😎', viaLink = false) => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { ok: false, pesan: 'Tidak ada koneksi internet. Mode Online membutuhkan internet.' };
    }
    const { db } = fb.current || {};
    if (!db || !idPemain) return { ok: false, pesan: PESAN_TIDAK_MERESPON };
    const k = normalisasiKode(kodeMasuk);
    if (!kodeRoomSah(k)) return { ok: false, pesan: PESAN_TIDAK_VALID };
    nama = bersihTeks(nama, 16);
    avatar = bersihTeks(avatar, 16) || '😎';
    if (nama.length < 2) return { ok: false, pesan: PESAN_TIDAK_VALID };
    try {
      const [metaS, pemainSayaS] = await Promise.all([
        get(ref(db, `rooms/${k}/meta`)),
        get(ref(db, `rooms/${k}/pemain/${idPemain}`)),
      ]);
      if (!metaS.exists()) return { ok: false, pesan: 'Room tidak ditemukan. Cek lagi kodenya!' };
      const meta = metaS.val();
      const status = meta.status;
      const sedangBermain = status !== 'LOBI' && status !== 'HASIL';

      if (!pemainSayaS.exists()) {
        if (sedangBermain && !meta.izinkanMenonton) {
          return { ok: false, pesan: 'Permainan sedang berjalan dan host tidak mengizinkan menonton.' };
        }
        const maks = meta.maksPeserta || 3;
        const jumlahSaatIni = Number(meta.jumlahPemain) || 1;
        if (!sedangBermain && jumlahSaatIni >= maks) {
          return { ok: false, pesan: `Room sudah penuh (maks. ${maks} pemain).` };
        }
        const siapa = meta.siapaBisaGabung || (meta.izinViaLinkTeman ? 'undangan' : 'semua');
        if (siapa === 'undangan') {
          const temanSnap = await get(ref(db, `rooms/${k}/teman/${idPemain}`));
          if (!viaLink && !temanSnap.exists() && idPemain !== meta.idHost) {
            return { ok: false, pesan: 'Room ini hanya bisa dimasuki melalui link undangan.' };
          }
        } else if (siapa === 'teman') {
          const temanSnap = await get(ref(db, `rooms/${k}/teman/${idPemain}`));
          if (!temanSnap.exists() && idPemain !== meta.idHost) {
            return { ok: false, pesan: 'Room ini khusus teman host. Pastikan UID kamu sudah ditambahkan!' };
          }
        }

        // Jika host mewajibkan persetujuan peserta baru
        if (meta.perluPersetujuanHost && idPemain !== meta.idHost) {
          await set(ref(db, `rooms/${k}/menunggu/${idPemain}`), {
            nama, avatar, penonton: sedangBermain, t: Date.now(),
          });
          setMenungguPersetujuan({ kode: k, nama, avatar });
          return { ok: true, menunggu: true };
        }

        await set(ref(db, `rooms/${k}/pemain/${idPemain}`), {
          nama, avatar, siap: false, penonton: sedangBermain, urut: serverTimestamp(),
        });
      } else {
        await update(ref(db, `rooms/${k}/pemain/${idPemain}`), { nama, avatar });
      }
      profil.current = { nama, avatar };
      tulisSesi({ kode: k, nama, avatar });
      setKode(k);
      return { ok: true };
    } catch (e) { return { ok: false, pesan: pesanGalat(e) }; }
  }, [idPemain]);

  const batalkanMenunggu = useCallback(() => {
    const { db } = fb.current || {};
    if (db && menungguPersetujuan && idPemain) {
      remove(ref(db, `rooms/${menungguPersetujuan.kode}/menunggu/${idPemain}`)).catch(() => {});
    }
    setMenungguPersetujuan(null);
  }, [menungguPersetujuan, idPemain]);

  const terimaPeserta = useCallback(async (uid, { nama, avatar, penonton }) => {
    const { db } = fb.current || {};
    if (!db || !kode || !room || room.idHost !== idPemain || !uidSah(uid)) return;
    const namaBersih = bersihTeks(nama, 16);
    const avatarBersih = bersihTeks(avatar, 16) || '😎';
    if (namaBersih.length < 2) return;
    await set(ref(db, `rooms/${kode}/pemain/${uid}`), {
      nama: namaBersih, avatar: avatarBersih, siap: false, penonton: Boolean(penonton), urut: serverTimestamp(),
    });
    await remove(ref(db, `rooms/${kode}/menunggu/${uid}`));
  }, [kode, idPemain, room]);

  const tolakPeserta = useCallback((uid) => {
    const { db } = fb.current || {};
    if (!db || !kode || !room || room.idHost !== idPemain || !uidSah(uid)) return;
    remove(ref(db, `rooms/${kode}/menunggu/${uid}`)).catch(() => {});
  }, [kode, idPemain, room]);

  const buatRoom = useCallback(async (nama, avatar = '😎', opsiRoom = {}) => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { ok: false, pesan: 'Tidak ada koneksi internet. Mode Online membutuhkan internet.' };
    }
    const { db } = fb.current || {};
    if (!db || !idPemain) return { ok: false, pesan: PESAN_TIDAK_MERESPON };
    nama = bersihTeks(nama, 16);
    avatar = bersihTeks(avatar, 16) || '😎';
    if (nama.length < 2) return { ok: false, pesan: PESAN_TIDAK_VALID };
    const maks = Math.max(2, Math.min(MAKS_PEMAIN, Number(opsiRoom.maksPeserta) || 3));
    const siapaBisaGabung = ['semua', 'teman', 'undangan'].includes(opsiRoom.siapaBisaGabung)
      ? opsiRoom.siapaBisaGabung
      : (opsiRoom.izinViaLinkTeman ? 'undangan' : 'semua');
    const izinkanMenonton = Boolean(opsiRoom.izinkanMenonton);
    const perluPersetujuanHost = Boolean(opsiRoom.perluPersetujuanHost);

    try {
      for (let i = 0; i < 8; i++) {
        const k = kodeAcak();
        const meta = {
          idHost: idPemain, mode: 'hangout', status: 'LOBI',
          pengaturan: { ronde: 3, durasi: 60 }, dibuat: Date.now(),
          maksPeserta: maks,
          jumlahPemain: 1,
          siapaBisaGabung,
          izinViaLinkTeman: siapaBisaGabung === 'undangan',
          izinkanMenonton,
          perluPersetujuanHost,
        };
        const hasil = await runTransaction(ref(db, `rooms/${k}/meta`), (cur) => (cur ? undefined : meta));
        if (!hasil.committed) continue;
        await set(ref(db, `rooms/${k}/pemain/${idPemain}`), { nama, avatar, siap: false, penonton: false, urut: serverTimestamp() });
        // Sinkronkan teman lokal host ke whitelist room
        if (temanRef.current.length) {
          const petaTeman = Object.fromEntries(temanRef.current.map((t) => [t.uid, true]));
          await set(ref(db, `rooms/${k}/teman`), petaTeman).catch(() => {});
        }
        sinkronRoomsPublic(k, meta, 1);
        profil.current = { nama, avatar };
        tulisSesi({ kode: k, nama, avatar });
        setKode(k);
        return { ok: true };
      }
      return { ok: false, pesan: PESAN_TIDAK_MERESPON };
    } catch (e) { return { ok: false, pesan: pesanGalat(e) }; }
  }, [idPemain, sinkronRoomsPublic]);

  // Sambung ulang otomatis setelah refresh
  const sudahCoba = useRef(false);
  useEffect(() => {
    if (!idPemain || !terhubung || sudahCoba.current) return;
    sudahCoba.current = true;
    const s = bacaSesi();
    if (s) {
      let viaLink = false;
      try { viaLink = new URLSearchParams(window.location.search).has('kode'); } catch {}
      gabung(s.kode, s.nama, s.avatar, viaLink).then((b) => { if (!b.ok) tulisSesi(null); });
    }
  }, [idPemain, terhubung, gabung]);

  // Jaga layar tetap menyala selama permainan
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

  /** Keluar dari room (di lobi maupun di dalam game): otomatis hapus diri dari daftar pemain! */
  const keluar = useCallback(() => {
    const { db } = fb.current || {};
    const r = roomRef.current;
    menutup.current = true;
    lepasSemuaRef.current?.();
    lepasSemuaRef.current = null;
    tulisSesi(null);
    setKode(null); setRoom(null); setGameState(null); setChat([]); setDaftarMenunggu([]);
    if (!db || !r) return;
    const lain = r.pemain.filter((p) => p.id !== idPemain && p.terhubung);
    if (r.idHost === idPemain && lain.length === 0) {
      hapusNodeRoom(db, r.kode).catch(() => {});
    } else if (r.idHost === idPemain && lain.length > 0) {
      const kandidat = lain.find((p) => !p.penonton) || lain[0];
      update(ref(db, `rooms/${r.kode}/meta`), { idHost: kandidat.id }).catch(() => {});
      remove(ref(db, `rooms/${r.kode}/pemain/${idPemain}`)).catch(() => {});
    } else {
      remove(ref(db, `rooms/${r.kode}/pemain/${idPemain}`)).catch(() => {});
    }
  }, [idPemain]);

  /** Cari room kosong terbuka (Matchmaking: siapaBisaGabung === 'semua', belum penuh, tidak link-only). */
  const cariRoomMatch = useCallback(async (nama, avatar = '😎') => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { ok: false, pesan: 'Tidak ada koneksi internet. Mode Online membutuhkan internet.' };
    }
    const { db } = fb.current || {};
    if (!db || !idPemain) return { ok: false, pesan: PESAN_TIDAK_MERESPON };
    try {
      const snap = await get(ref(db, 'roomsPublic'));
      if (!snap.exists()) return { ok: false, pesan: 'Belum ada room publik yang terbuka saat ini.' };
      const entries = Object.entries(snap.val() || {})
        .sort((a, b) => (b[1]?.dibuat || 0) - (a[1]?.dibuat || 0));

      for (const [k, infoPub] of entries) {
        if (!kodeRoomSah(k)) continue;
        const metaS = await get(ref(db, `rooms/${k}/meta`));
        if (!metaS.exists()) { remove(ref(db, `roomsPublic/${k}`)).catch(() => {}); continue; }
        const meta = metaS.val();
        const siapa = meta.siapaBisaGabung || (meta.izinViaLinkTeman ? 'undangan' : 'semua');
        const jumlah = Number(meta.jumlahPemain ?? infoPub?.jumlahPemain ?? 1);
        const maks = meta.maksPeserta || 3;
        if (siapa !== 'semua' || meta.izinViaLinkTeman) {
          remove(ref(db, `roomsPublic/${k}`)).catch(() => {});
          continue;
        }
        if ((meta.status === 'LOBI' || meta.status === 'HASIL') && jumlah < maks) {
          return await gabung(k, nama, avatar, false);
        }
      }
      return { ok: false, pesan: 'Semua room publik sedang penuh atau sedang bermain.' };
    } catch (e) { return { ok: false, pesan: pesanGalat(e) }; }
  }, [idPemain, gabung]);

  /** Cari room berdasarkan kode. */
  const cariRoom = useCallback(async (kodeMasuk) => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { ok: false, pesan: 'Tidak ada koneksi internet. Mode Online membutuhkan internet.' };
    }
    const { db } = fb.current || {};
    if (!db || !idPemain) return { ok: false, pesan: PESAN_TIDAK_MERESPON };
    const k = normalisasiKode(kodeMasuk);
    if (!kodeRoomSah(k)) return { ok: false, pesan: PESAN_TIDAK_VALID };
    try {
      const metaS = await get(ref(db, `rooms/${k}/meta`));
      if (!metaS.exists()) return { ok: false, pesan: 'Room tidak ditemukan.' };
      const meta = metaS.val();
      if (meta.status !== 'LOBI' && meta.status !== 'HASIL' && !meta.izinkanMenonton) {
        return { ok: false, pesan: 'Permainan sedang berjalan.' };
      }
      return { ok: true, kode: k, mode: meta.mode, status: meta.status };
    } catch (e) { return { ok: false, pesan: pesanGalat(e) }; }
  }, [idPemain]);

  /** Host: ganti kode room (membuat kode undangan baru dan memindahkan semua anggota). */
  const gantiKodeRoom = useCallback(async () => {
    const { db } = fb.current || {};
    const r = roomRef.current;
    if (!db || !kode || !r || r.idHost !== idPemain) return { ok: false, pesan: 'Hanya host yang bisa mengganti kode.' };
    try {
      const [metaS, pemainS, skorS, temanS] = await Promise.all([
        get(ref(db, `rooms/${kode}/meta`)),
        get(ref(db, `rooms/${kode}/pemain`)),
        get(ref(db, `rooms/${kode}/skor`)),
        get(ref(db, `rooms/${kode}/teman`)),
      ]);
      if (!metaS.exists()) return { ok: false, pesan: 'Room tidak ditemukan.' };
      const metaLama = metaS.val() || {};
      const pemainLama = pemainS.val() || {};
      for (let i = 0; i < 8; i++) {
        const kodeBaru = kodeAcak();
        const metaBaru = { ...metaLama, pindahKe: null };
        const tx = await runTransaction(ref(db, `rooms/${kodeBaru}/meta`), (cur) => (cur ? undefined : metaBaru));
        if (!tx.committed) continue;
        await set(ref(db, `rooms/${kodeBaru}/pemain`), pemainLama);
        if (temanS.exists()) await set(ref(db, `rooms/${kodeBaru}/teman`), temanS.val()).catch(() => {});
        if (skorS.exists()) await set(ref(db, `rooms/${kodeBaru}/skor`), skorS.val()).catch(() => {});
        sinkronRoomsPublic(kodeBaru, metaBaru, Object.keys(pemainLama).length);
        remove(ref(db, `roomsPublic/${kode}`)).catch(() => {});
        await update(ref(db, `rooms/${kode}/meta`), { pindahKe: kodeBaru });
        const kodeLama = kode;
        setTimeout(() => { hapusNodeRoom(db, kodeLama).catch(() => {}); }, 2000);
        return { ok: true, kodeBaru };
      }
      return { ok: false, pesan: 'Gagal membuat kode baru.' };
    } catch (e) { return { ok: false, pesan: pesanGalat(e) }; }
  }, [kode, idPemain, sinkronRoomsPublic]);

  const laporAksiGagal = useCallback((e) => {
    setGalat(pesanGalat(e, 'bug'));
  }, []);

  /** Kirim pesan chat ke room. */
  const kirimChat = useCallback((teks) => {
    const { db } = fb.current || {};
    if (!db || !kode || !idPemain) return;
    const t = bersihTeks(teks, 200);
    if (!t) return;
    push(ref(db, `rooms/${kode}/chat`), {
      id: idPemain,
      nama: bersihTeks(profil.current.nama, 16) || 'Pemain',
      avatar: bersihTeks(profil.current.avatar, 16) || '😎',
      teks: t,
      t: Date.now(),
    }).catch(laporAksiGagal);
  }, [kode, idPemain, laporAksiGagal]);

  /** Host: kick pemain (hapus dari room). */
  const kickPemain = useCallback((idTarget) => {
    const { db } = fb.current || {};
    if (!db || !kode || !room) return;
    if (room.idHost !== idPemain || idTarget === idPemain || !uidSah(idTarget)) {
      setGalat(PESAN_IZIN);
      return;
    }
    remove(ref(db, `rooms/${kode}/pemain/${idTarget}`)).catch(laporAksiGagal);
  }, [kode, idPemain, room, laporAksiGagal]);

  /** Host: pindahkan pemain ke waiting room (node menunggu). */
  const pindahKeWaitingRoom = useCallback(async (idTarget) => {
    const { db } = fb.current || {};
    if (!db || !kode || !room) return { ok: false, pesan: PESAN_TIDAK_MERESPON };
    if (room.idHost !== idPemain || idTarget === idPemain || !uidSah(idTarget)) return { ok: false, pesan: PESAN_IZIN };
    const target = room.pemain.find((p) => p.id === idTarget);
    if (!target) return { ok: false, pesan: PESAN_TIDAK_VALID };
    try {
      await set(ref(db, `rooms/${kode}/menunggu/${idTarget}`), {
        nama: bersihTeks(target.nama, 16) || 'Pemain',
        avatar: bersihTeks(target.avatar, 16) || '😎',
        penonton: Boolean(target.penonton),
        t: Date.now(),
      });
      await remove(ref(db, `rooms/${kode}/pemain/${idTarget}`));
      return { ok: true };
    } catch (e) {
      return { ok: false, pesan: pesanGalat(e) };
    }
  }, [kode, idPemain, room]);

  /** Pindah ke slot kursi tertentu (0..maksPeserta-1). */
  const pindahKursi = useCallback((nomorKursi) => {
    const { db } = fb.current || {};
    if (!db || !kode || !idPemain || !Number.isInteger(nomorKursi) || nomorKursi < 0) {
      setGalat(PESAN_TIDAK_VALID);
      return;
    }
    update(ref(db, `rooms/${kode}/pemain/${idPemain}`), { kursi: nomorKursi }).catch(laporAksiGagal);
  }, [kode, idPemain, laporAksiGagal]);

  /** Laporkan pengguna di ruangan (tersimpan ke /masukan). */
  const laporkanPemain = useCallback(async (target, alasan = '') => {
    const { db } = fb.current || {};
    if (!db || !idPemain || !target) return { ok: false };
    const namaTarget = bersihTeks(target.nama || 'Pemain', 16);
    const detail = bersihTeks(alasan || `Dilaporkan dari room ${kode || ''}`, 300);
    const pesan = `Laporan pengguna ${namaTarget} (${target.id}): ${detail}`.slice(0, 800);
    try {
      await push(ref(db, 'masukan'), {
        id: idPemain,
        tipe: 'bug',
        bagian: 'Laporkan Pengguna',
        pesan,
        t: Date.now(),
      });
      return { ok: true };
    } catch (e) {
      return { ok: false, pesan: pesanGalat(e) };
    }
  }, [idPemain, kode]);

  /** Host: transfer kepemilikan room ke pemain lain. */
  const transferHost = useCallback((idTarget) => {
    const { db } = fb.current || {};
    if (!db || !kode || !room) return;
    if (room.idHost !== idPemain || idTarget === idPemain || !uidSah(idTarget)) return;
    update(ref(db, `rooms/${kode}/meta`), { idHost: idTarget }).catch(() => {});
  }, [kode, idPemain, room]);

  /** Host: tambah UID sebagai teman yang boleh gabung. */
  const addTeman = useCallback((uidTeman, namaTeman = '') => {
    const { db } = fb.current || {};
    const u = String(uidTeman || '').trim();
    if (!uidSah(u)) return;
    tambahTemanProfil(u, namaTeman);
    if (db && kode && roomRef.current?.idHost === idPemain) {
      set(ref(db, `rooms/${kode}/teman/${u}`), true).catch(() => {});
    }
  }, [kode, idPemain, tambahTemanProfil]);

  /** Host: ubah konfigurasi room. */
  const ubahKonfigurasiRoom = useCallback((perubahan) => {
    const { db } = fb.current || {};
    if (!db || !kode || !room) return;
    if (room.idHost !== idPemain) return;
    const patch = {};
    if (perubahan.maksPeserta != null) patch.maksPeserta = Math.max(2, Math.min(MAKS_PEMAIN, Number(perubahan.maksPeserta) || 3));
    if (perubahan.siapaBisaGabung && ['semua', 'teman', 'undangan'].includes(perubahan.siapaBisaGabung)) {
      patch.siapaBisaGabung = perubahan.siapaBisaGabung;
      patch.izinViaLinkTeman = perubahan.siapaBisaGabung === 'undangan';
    } else if (perubahan.izinViaLinkTeman != null) {
      patch.izinViaLinkTeman = Boolean(perubahan.izinViaLinkTeman);
      patch.siapaBisaGabung = patch.izinViaLinkTeman ? 'undangan' : 'semua';
    }
    if (perubahan.izinkanMenonton != null) patch.izinkanMenonton = Boolean(perubahan.izinkanMenonton);
    if (perubahan.perluPersetujuanHost != null) patch.perluPersetujuanHost = Boolean(perubahan.perluPersetujuanHost);
    if (Object.keys(patch).length) {
      update(ref(db, `rooms/${kode}/meta`), patch).catch(() => {});
      sinkronRoomsPublic(kode, { ...room, ...patch }, room.pemain.length);
    }
  }, [kode, idPemain, room, sinkronRoomsPublic]);

  /** Host: hapus room sepenuhnya dari server. */
  const hapusRoom = useCallback(() => {
    const { db } = fb.current || {};
    if (!db || !kode || !room) return;
    if (room.idHost !== idPemain) {
      setGalat(PESAN_IZIN);
      return;
    }
    menutup.current = true;
    lepasSemuaRef.current?.();
    lepasSemuaRef.current = null;
    hapusNodeRoom(db, kode).catch(() => {});
  }, [kode, idPemain, room]);

  /** Kirim reaksi cepat pengamat ke room. */
  const kirimReaksi = useCallback((emoji) => {
    const { db } = fb.current || {};
    if (!db || !kode || !idPemain) return;
    push(ref(db, `rooms/${kode}/reaksi`), {
      id: idPemain,
      nama: bersihTeks(profil.current.nama, 16) || 'Pengamat',
      avatar: bersihTeks(profil.current.avatar, 16) || '👁️',
      emoji: bersihTeks(emoji || '👏', 8) || '👏',
      t: Date.now(),
    }).catch(laporAksiGagal);
  }, [kode, idPemain, laporAksiGagal]);

  /** Vote game pilihan di lobi (otomatis menandai siap kecuali batal vote). */
  const voteGame = useCallback((modeId) => {
    const { db } = fb.current || {};
    if (!db || !kode || !idPemain) return;
    update(ref(db, `rooms/${kode}/pemain/${idPemain}`), {
      voteGame: modeId || null,
      ...(modeId ? { siap: true, saranGame: null } : {}),
    }).catch(laporAksiGagal);
  }, [kode, idPemain, laporAksiGagal]);

  /** Setujui atau batalkan persetujuan untuk game yang sedang dipilih host di lobi hangout. */
  const setujuGame = useCallback((setuju = true) => {
    const { db } = fb.current || {};
    const modeAktif = roomRef.current?.mode;
    if (!db || !kode || !idPemain || !modeAktif) return;
    update(ref(db, `rooms/${kode}/pemain/${idPemain}`), {
      siap: Boolean(setuju),
      voteGame: setuju ? modeAktif : null,
      ...(setuju ? { saranGame: null } : {}),
    }).catch(laporAksiGagal);
  }, [kode, idPemain, laporAksiGagal]);

  /** Sarankan game lain ke host & pemain lain di lobi hangout. */
  const sarankanGame = useCallback((modeId) => {
    const { db } = fb.current || {};
    if (!db || !kode || !idPemain) return;
    update(ref(db, `rooms/${kode}/pemain/${idPemain}`), {
      saranGame: modeId || null,
      ...(modeId ? { siap: false, voteGame: null } : {}),
    }).catch(laporAksiGagal);
  }, [kode, idPemain, laporAksiGagal]);

  /** Aktif/nonaktifkan mode pengamat sebelum atau sesudah game. */
  const togglePengamat = useCallback((penonton) => {
    const { db } = fb.current || {};
    if (!db || !kode || !idPemain) return;
    const p = Boolean(penonton);
    update(ref(db, `rooms/${kode}/pemain/${idPemain}`), {
      penonton: p,
      ...(p ? { siap: false, voteGame: null, saranGame: null } : {}),
    }).catch(laporAksiGagal);
  }, [kode, idPemain, laporAksiGagal]);

  const pilihMode = useCallback((mode) => {
    if (!mesin.current) {
      setGalat(PESAN_IZIN);
      return;
    }
    mesin.current.pilihMode(mode);
    const { db } = fb.current || {};
    const daftar = roomRef.current?.pemain || [];
    if (db && kode && daftar.length) {
      const patch = {};
      daftar.forEach((p) => {
        if (p.id === idPemain) {
          patch[`${p.id}/siap`] = true;
          patch[`${p.id}/voteGame`] = mode;
          patch[`${p.id}/saranGame`] = null;
        } else {
          patch[`${p.id}/siap`] = false;
          patch[`${p.id}/voteGame`] = null;
          if (p.saranGame === mode) patch[`${p.id}/saranGame`] = null;
        }
      });
      update(ref(db, `rooms/${kode}/pemain`), patch).catch(laporAksiGagal);
    }
  }, [kode, idPemain, laporAksiGagal]);

  const nilai = useMemo(() => ({
    idPemain, terhubung, room, gameState, hitungMundur: room?.hitung ?? null, galat, daftarGame, chat, reaksi, teman,
    daftarMenunggu, menungguPersetujuan,
    setGalat, gabung, buatRoom, keluar, cariRoom, cariRoomMatch, gantiKodeRoom,
    kirimChat, kirimReaksi, voteGame, setujuGame, sarankanGame, togglePengamat, kickPemain, pindahKeWaitingRoom, pindahKursi, laporkanPemain,
    transferHost, addTeman, tambahTemanProfil, hapusTemanProfil,
    ubahKonfigurasiRoom, hapusRoom, terimaPeserta, tolakPeserta, batalkanMenunggu,
    siap: (v) => { const { db } = fb.current || {}; if (db && kode) update(ref(db, `rooms/${kode}/pemain/${idPemain}`), { siap: Boolean(v) }).catch(laporAksiGagal); },
    pilihMode,
    ubahPengaturan: (kunci, nilaiBaru) => mesin.current?.ubahPengaturan(kunci, nilaiBaru),
    mulai: async () => {
      if (!mesin.current) return { ok: false, pesan: PESAN_IZIN };
      const res = mesin.current.mulai();
      if (res?.ok && fb.current?.db && kode && roomRef.current?.pemain) {
        const bersihVote = {};
        roomRef.current.pemain.forEach((p) => {
          bersihVote[`${p.id}/voteGame`] = null;
          bersihVote[`${p.id}/saranGame`] = null;
        });
        update(ref(fb.current.db, `rooms/${kode}/pemain`), bersihVote).catch(() => {});
      }
      return res;
    },
    aksi: (aksi, data = {}) => {
      if (mesin.current) return mesin.current.aksi(idPemain, aksi, data);
      const { db } = fb.current || {};
      if (!db || !kode) return;
      push(ref(db, `rooms/${kode}/aksi`), { id: idPemain, a: String(aksi), d: JSON.stringify(data) }).catch(laporAksiGagal);
    },
    kembaliLobi: () => {
      if (fb.current?.db && kode && roomRef.current?.pemain) {
        const patch = {};
        roomRef.current.pemain.forEach((p) => {
          patch[`${p.id}/siap`] = false;
          patch[`${p.id}/voteGame`] = null;
          patch[`${p.id}/saranGame`] = null;
          patch[`${p.id}/penonton`] = false;
        });
        update(ref(fb.current.db, `rooms/${kode}/pemain`), patch).catch(laporAksiGagal);
      }
      mesin.current?.kembaliKeLobi();
    },
  }), [
    idPemain, terhubung, room, gameState, galat, daftarGame, chat, reaksi, teman, daftarMenunggu, menungguPersetujuan,
    gabung, buatRoom, keluar, kode, cariRoom, cariRoomMatch, gantiKodeRoom,
    kirimChat, kirimReaksi, voteGame, setujuGame, sarankanGame, pilihMode, togglePengamat, kickPemain, pindahKeWaitingRoom, pindahKursi, laporkanPemain,
    transferHost, addTeman, tambahTemanProfil, hapusTemanProfil,
    ubahKonfigurasiRoom, hapusRoom, terimaPeserta, tolakPeserta, batalkanMenunggu,
  ]);

  return <Konteks.Provider value={nilai}>{children}</Konteks.Provider>;
}
