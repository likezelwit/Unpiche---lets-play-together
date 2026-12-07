'use client';
// context/PermainanContext.jsx — Sumber kebenaran sisi klien berbasis Firebase Realtime Database.
// Mengelola: Room, Waiting Room (5 kursi, putus koneksi chat dari room utama), Isolasi Chat (gabungPada),
// Akses Teman / Kode & Undangan, Host Disconnect 1 menit (Kick Host 1/4 vote / Auto-hapus jika sendirian),
// serta Hentikan Game (1/2 pemain setuju -> langsung kembali ke lobi).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import {
  ref, onValue, onChildAdded, get, set, update, remove, push, runTransaction, onDisconnect, serverTimestamp,
  query, orderByChild, startAt, goOnline, goOffline,
} from 'firebase/database';
import { ambilFirebase } from '@/lib/firebase';
import GAME from '@/engine/games/index.js';
import { MesinHost, MAKS_PEMAIN, BATAS_SEMUA_PUTUS_MS } from '@/engine/host.js';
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
const KUNCI_TEMAN = 'unpiche_teman';
const ALFABET_KODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BATAS_KICK_HOST_MS = 60_000; // 1 menit host terputus -> tombol Kick Host muncul di chat
const MAKS_WAITING_ROOM = 5;       // Waiting room maksimal 5 kursi (0..4)

async function hapusNodeRoom(db, kodeRoom) {
  if (!db || !kodeRoom) return;
  await remove(ref(db, `roomsPublic/${kodeRoom}`)).catch(() => {});
  const anak = ['aksi', 'chat', 'reaksi', 'menunggu', 'waitingRoom', 'teman', 'skor', 'state', 'voice', 'rtc'];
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
  const [chat, setChat] = useState([]);
  const [reaksi, setReaksi] = useState([]);
  const [teman, setTeman] = useState([]);
  const [daftarMenunggu, setDaftarMenunggu] = useState([]);
  const [menungguPersetujuan, setMenungguPersetujuan] = useState(null);
  const [daftarWaitingRoom, setDaftarWaitingRoom] = useState([]); // untuk Host melihat penghuni waiting room (0..5)
  const [diWaitingRoom, setDiWaitingRoom] = useState(null);       // { kode, nama, avatar, kursi } saat user di waiting room
  const [waitingRoomList, setWaitingRoomList] = useState([]);     // daftar penghuni waiting room saat user berada di dalamnya
  const [bisaKickHost, setBisaKickHost] = useState(false);
  const [sisaKickHostDetik, setSisaKickHostDetik] = useState(0);
  const daftarGame = useMemo(() => GAME.meta(), []);

  const fb = useRef(null);
  const mesin = useRef(null);
  const lepasAksi = useRef(null);
  const offset = useRef(0);
  const penghitung = useRef(0);
  const profil = useRef({ nama: '', avatar: '😎' });
  const roomRef = useRef(null);
  const temanRef = useRef([]);
  const menungguKickHostRef = useRef(null); // hostLama yang baru saja dikick oleh quorum dan perlu dibersihkan setelah takeover
  const menutup = useRef(false);
  const lepasSemuaRef = useRef(null);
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

    try { goOnline(db); } catch {}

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
      try { goOnline(db); } catch {}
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

  const denganBatas = useCallback((janji, ms = 10000) => {
    let t;
    return Promise.race([
      janji,
      new Promise((_, reject) => {
        t = setTimeout(() => reject(new Error('timeout')), ms);
      }),
    ]).finally(() => clearTimeout(t));
  }, []);

  const pastikanSiap = useCallback(async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { ok: false, pesan: 'Tidak ada koneksi internet. Mode Online membutuhkan internet.' };
    }
    let x = fb.current;
    if (!x) {
      try {
        x = ambilFirebase();
        fb.current = x;
      } catch (e) {
        return { ok: false, pesan: pesanGalat(e, 'bug') };
      }
    }
    const { auth, db } = x;
    try { goOnline(db); } catch {}
    let uid = auth.currentUser?.uid || idPemain;
    if (!uid) {
      try {
        const cred = await denganBatas(signInAnonymously(auth), 8000);
        uid = cred?.user?.uid || auth.currentUser?.uid || null;
        if (uid) setIdPemain(uid);
      } catch (e) {
        return { ok: false, pesan: pesanGalat(e, e?.code === 'auth/operation-not-allowed' ? 'izin' : 'bug') };
      }
    }
    if (!uid) return { ok: false, pesan: PESAN_TIDAK_MERESPON };
    return { ok: true, db, uid };
  }, [idPemain, denganBatas]);

  const sambungUlang = useCallback(() => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setGalat('Tidak ada koneksi internet. Mode Online / Mabar wajib memakai internet.');
      return;
    }
    try {
      const x = fb.current || ambilFirebase();
      fb.current = x;
      goOffline(x.db);
      goOnline(x.db);
      if (!x.auth.currentUser) {
        signInAnonymously(x.auth).then((cred) => {
          if (cred?.user?.uid) setIdPemain(cred.user.uid);
        }).catch(() => {});
      }
    } catch {}
  }, []);

  // ───────────── Daftar Teman Lokal ─────────────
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
    const { db } = fb.current || {};
    if (db && kode && roomRef.current?.idHost === idPemain && uidSah(uid)) {
      remove(ref(db, `rooms/${kode}/teman/${uid}`)).catch(() => {});
    }
  }, [idPemain, kode]);

  // ───────────── Sinkronisasi daftar room publik ─────────────
  const sinkronRoomsPublic = useCallback((kodeRoom, meta, jumlahPemain) => {
    const { db } = fb.current || {};
    if (!db || !kodeRoom) return;
    const siapa = meta?.siapaBisaGabung || (meta?.izinViaLinkTeman ? 'undangan' : 'semua');
    const terbuka = meta && siapa === 'semua' && (meta.status === 'LOBI' || meta.status === 'HASIL');
    if (terbuka) {
      set(ref(db, `roomsPublic/${kodeRoom}`), {
        kode: kodeRoom,
        mode: meta.mode || 'hangout',
        status: meta.status,
        jumlahPemain: jumlahPemain ?? 1,
        maksPeserta: meta.maksPeserta ?? 5,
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
    const stopMenunggu = onValue(ref(db, `rooms/${k}/menunggu/${idPemain}`), (s) => {
      if (!s.exists()) {
        get(ref(db, `rooms/${k}/pemain/${idPemain}`)).then((pSnap) => {
          if (pSnap.exists()) {
            profil.current = { nama: menungguPersetujuan.nama, avatar: menungguPersetujuan.avatar };
            tulisSesi({ kode: k, nama: menungguPersetujuan.nama, avatar: menungguPersetujuan.avatar });
            setMenungguPersetujuan(null);
            setKode(k);
          } else {
            tulisSesi(null);
            setMenungguPersetujuan(null);
            setGalat('Permintaan masuk ditolak atau dibatalkan.');
          }
        }).catch(() => {
          tulisSesi(null);
          setMenungguPersetujuan(null);
        });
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

  // ───────────── Waiting Room Terisolasi (benar-benar putus koneksi chat & voice dari room utama) ─────────────
  useEffect(() => {
    if (!diWaitingRoom || !idPemain || !fb.current) {
      setWaitingRoomList([]);
      return;
    }
    const { db } = fb.current;
    const k = diWaitingRoom.kode;
    let sudahPindahBalik = false;

    const stopWait = onValue(ref(db, `rooms/${k}/waitingRoom`), (s) => {
      const val = s.val() || {};
      const list = Object.entries(val).map(([id, v]) => ({
        id,
        nama: v?.nama || 'Pemain',
        avatar: v?.avatar || '😎',
        kursi: Number.isInteger(v?.kursi) ? v.kursi : null,
        t: v?.t || 0,
      })).sort((a, b) => (a.kursi ?? 99) - (b.kursi ?? 99) || a.t - b.t);
      setWaitingRoomList(list);

      if (!val[idPemain] && !sudahPindahBalik) {
        get(ref(db, `rooms/${k}/pemain/${idPemain}`)).then((pSnap) => {
          if (pSnap.exists()) {
            sudahPindahBalik = true;
            setChat([]);
            profil.current = { nama: diWaitingRoom.nama, avatar: diWaitingRoom.avatar };
            tulisSesi({ kode: k, nama: diWaitingRoom.nama, avatar: diWaitingRoom.avatar });
            setDiWaitingRoom(null);
            setKode(k);
          } else {
            tulisSesi(null);
            setDiWaitingRoom(null);
            setGalat('Kamu telah dikeluarkan dari ruangan.');
          }
        }).catch(() => {
          tulisSesi(null);
          setDiWaitingRoom(null);
        });
      }
    }, () => {
      tulisSesi(null);
      setDiWaitingRoom(null);
    });

    const stopPemain = onValue(ref(db, `rooms/${k}/pemain/${idPemain}`), (s) => {
      if (s.exists() && !sudahPindahBalik) {
        sudahPindahBalik = true;
        setChat([]);
        profil.current = { nama: diWaitingRoom.nama, avatar: diWaitingRoom.avatar };
        tulisSesi({ kode: k, nama: diWaitingRoom.nama, avatar: diWaitingRoom.avatar });
        setDiWaitingRoom(null);
        setKode(k);
      }
    }, () => {});

    const stopMeta = onValue(ref(db, `rooms/${k}/meta`), (s) => {
      if (!s.exists()) {
        tulisSesi(null);
        setDiWaitingRoom(null);
        setGalat('Room sudah ditutup.');
        return;
      }
      const m = s.val();
      if (m?.pindahKe && m.pindahKe !== k) {
        tulisSesi({ kode: m.pindahKe, nama: diWaitingRoom.nama, avatar: diWaitingRoom.avatar });
        setDiWaitingRoom((prev) => (prev ? { ...prev, kode: m.pindahKe } : null));
      }
    }, () => {});

    return () => { stopWait(); stopPemain(); stopMeta(); };
  }, [diWaitingRoom, idPemain]);

  // ───────────── Antrean Persetujuan & Daftar Waiting Room untuk Host ─────────────
  useEffect(() => {
    if (!kode || !idPemain || !fb.current || room?.idHost !== idPemain) {
      setDaftarMenunggu([]);
      setDaftarWaitingRoom([]);
      return;
    }
    const { db } = fb.current;
    const stopMenunggu = onValue(ref(db, `rooms/${kode}/menunggu`), (s) => {
      const val = s.val() || {};
      setDaftarMenunggu(Object.entries(val).map(([id, v]) => ({ id, nama: v?.nama || 'Pemain', avatar: v?.avatar || '😎', penonton: Boolean(v?.penonton), t: v?.t || 0 })));
    }, () => {});
    const stopWait = onValue(ref(db, `rooms/${kode}/waitingRoom`), (s) => {
      const val = s.val() || {};
      setDaftarWaitingRoom(Object.entries(val).map(([id, v]) => ({
        id, nama: v?.nama || 'Pemain', avatar: v?.avatar || '😎',
        kursi: Number.isInteger(v?.kursi) ? v.kursi : null,
        penonton: Boolean(v?.penonton), t: v?.t || 0,
      })).sort((a, b) => (a.kursi ?? 99) - (b.kursi ?? 99) || a.t - b.t));
    }, () => {});
    return () => { stopMenunggu(); stopWait(); };
  }, [kode, idPemain, room?.idHost]);

  // ───────────── Berlangganan ke room ─────────────
  useEffect(() => {
    if (!kode || !idPemain || !fb.current) return;
    const { db } = fb.current;
    const dasar = `rooms/${kode}`;
    const data = { meta: undefined, pemain: undefined, skor: undefined };
    const sesiId = push(ref(db)).key;
    const refSesi = ref(db, `${dasar}/pemain/${idPemain}/sesi/${sesiId}`);
    const refHostPutus = ref(db, `${dasar}/meta/hostPutusPada`);
    let galatTerakhir;
    const semuaPutusSejakRef = { current: null };
    const hostPutusSejakRef = { current: null };
    let offlineSejak = null;
    let lepasChatListener = null;
    let chatTerpasangUntuk = null;
    const kunciChatSeen = new Set();
    menutup.current = false;

    const isIzinDitolak = (e) => e?.code === 'PERMISSION_DENIED' || /permission_denied/i.test(e?.message || '');
    const paksaKeluarAman = (pesan) => {
      menutup.current = true;
      lepasSemuaRef.current?.();
      lepasSemuaRef.current = null;
      tulisSesi(null);
      setKode(null); setRoom(null); setGameState(null); setChat([]); setDaftarMenunggu([]); setDaftarWaitingRoom([]);
      setBisaKickHost(false); setSisaKickHostDetik(0);
      if (pesan) setGalat(pesan);
    };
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
      if (meta.status === 'HITUNG_MUNDUR' || meta.status === 'BERMAIN') {
        m.kembaliKeLobi();
        m.galat('Host sebelumnya berganti, permainan dikembalikan ke lobi.');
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

    function pasangChatTerisolasi(gabungPada) {
      const batas = typeof gabungPada === 'number' && gabungPada > 0 ? gabungPada : (Date.now() + offset.current);
      if (chatTerpasangUntuk === batas && lepasChatListener) return;
      lepasChatListener?.();
      kunciChatSeen.clear();
      setChat([]);
      chatTerpasangUntuk = batas;
      const qChat = query(ref(db, `${dasar}/chat`), orderByChild('t'), startAt(batas));
      lepasChatListener = onChildAdded(qChat, (s) => {
        const v = s.val();
        if (!v) return;
        if (typeof v.t === 'number' && v.t < batas) return;
        const key = s.key || `${v.id}_${v.t}`;
        if (kunciChatSeen.has(key)) return;
        kunciChatSeen.add(key);
        setChat((c) => [...c, { key, id: v.id, nama: v.nama, avatar: v.avatar, teks: v.teks, t: v.t }].slice(-100));
      }, (e) => {
        if (menutup.current) return;
        if (isIzinDitolak(e)) paksaKeluarAman(PESAN_IZIN);
        else lapor(e);
      });
    }

    function susun() {
      if (data.meta === undefined || data.pemain === undefined || data.skor === undefined) return;
      const meta = data.meta;
      if (meta === null) {
        if (menutup.current) return;
        paksaKeluarAman('Room sudah ditutup.');
        return;
      }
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
        gabungPada: p.gabungPada || null,
        voteKickHost: p.voteKickHost || null,
        voteHentikan: p.voteHentikan || null,
        terhubung: Boolean(p.sesi) && Object.keys(p.sesi).length > 0,
        skor: data.skor[id] ?? 0,
      })).sort((a, b) => a.urut - b.urut || (a.id < b.id ? -1 : 1));

      // Pantau seluruh pemain / host sendirian terputus (1 menit -> otomatis hapus grup)
      if (daftar.length > 0 && daftar.every((p) => !p.terhubung)) {
        if (semuaPutusSejakRef.current === null) semuaPutusSejakRef.current = Date.now();
      } else {
        semuaPutusSejakRef.current = null;
      }

      // Jika saya di-kick atau dipindahkan ke waiting room oleh host
      if (data.pemain && !data.pemain[idPemain] && meta.idHost !== idPemain && !menutup.current) {
        const sedangDiRoomIni = roomRef.current?.kode === kode && roomRef.current?.pemain.some((p) => p.id === idPemain);
        if (sedangDiRoomIni || Object.keys(data.pemain).length > 0) {
          menutup.current = true;
          lepasMesin();
          setKode(null); setRoom(null); setGameState(null); setChat([]);
          setBisaKickHost(false); setSisaKickHostDetik(0);
          Promise.all([
            get(ref(db, `${dasar}/waitingRoom/${idPemain}`)).catch(() => null),
            get(ref(db, `${dasar}/menunggu/${idPemain}`)).catch(() => null),
          ]).then(([wSnap, mSnap]) => {
            if (wSnap?.exists()) {
              const w = wSnap.val();
              setDiWaitingRoom({ kode, nama: w?.nama || profil.current.nama || 'Pemain', avatar: w?.avatar || profil.current.avatar || '😎', kursi: w?.kursi ?? null });
            } else if (mSnap?.exists()) {
              tulisSesi(null);
              setMenungguPersetujuan({ kode, nama: profil.current.nama || 'Pemain', avatar: profil.current.avatar || '😎' });
              setGalat('Host memindahkanmu ke antrean persetujuan.');
            } else {
              tulisSesi(null);
              setGalat('Kamu telah dikeluarkan dari grup.');
            }
          }).catch(() => {
            tulisSesi(null);
            setGalat('Kamu telah dikeluarkan dari grup.');
          });
          return;
        }
      }

      // Pasang listener chat yang terisolasi sejak timestamp `gabungPada` pemain ini
      const dataSaya = data.pemain?.[idPemain];
      if (dataSaya && !lepasChatListener) {
        pasangChatTerisolasi(dataSaya.gabungPada);
      }

      // Bersihkan host lama yang baru saja dikick setelah takeover berhasil
      if (meta.idHost === idPemain && menungguKickHostRef.current && menungguKickHostRef.current !== idPemain) {
        const hostLama = menungguKickHostRef.current;
        menungguKickHostRef.current = null;
        const patchBersih = { [hostLama]: null };
        daftar.forEach((p) => { if (p.id !== hostLama && p.voteKickHost) patchBersih[`${p.id}/voteKickHost`] = null; });
        update(ref(db, `${dasar}/pemain`), patchBersih).catch(() => {});
      }

      if (meta.idHost === idPemain && !mesin.current) buatMesin(meta, daftar);
      else if (meta.idHost !== idPemain && mesin.current) lepasMesin();
      mesin.current?.perbaruiPemain(daftar);

      if (meta.idHost === idPemain) {
        if (meta.jumlahPemain !== daftar.length) {
          update(ref(db, `${dasar}/meta`), { jumlahPemain: daftar.length }).catch(() => {});
        }
        if (meta.hostPutusPada) {
          remove(refHostPutus).catch(() => {});
        }
        onDisconnect(refHostPutus).set(serverTimestamp()).catch(() => {});
        sinkronRoomsPublic(kode, meta, daftar.length);
      } else {
        onDisconnect(refHostPutus).cancel().catch(() => {});
      }

      // Pantau status koneksi host (tidak ada batas waktu auto-kick, tapi jika host putus 1 menit -> muncul tombol Kick Host di chat; jika sendirian -> hapus grup 1 menit)
      const host = daftar.find((p) => p.id === meta.idHost);
      const hostTerhubung = Boolean(host && host.terhubung);
      if (!hostTerhubung) {
        if (hostPutusSejakRef.current === null) {
          hostPutusSejakRef.current = meta.hostPutusPada || (Date.now() + offset.current);
        }
      } else {
        hostPutusSejakRef.current = null;
        setBisaKickHost(false);
        setSisaKickHostDetik(0);
        if (dataSaya?.voteKickHost) {
          update(ref(db, `${dasar}/pemain/${idPemain}`), { voteKickHost: null }).catch(() => {});
        }
      }

      // Evaluasi vote Kick Host (minimal 1/4 dari pemain menyetujui)
      if (!hostTerhubung && meta.idHost !== idPemain) {
        const lainAktif = daftar.filter((p) => p.id !== meta.idHost && p.terhubung);
        const setujuKick = lainAktif.filter((p) => p.voteKickHost === meta.idHost);
        const targetKick = Math.max(1, Math.min(lainAktif.length || 1, Math.ceil(daftar.length / 4)));
        const kandidat = lainAktif.find((p) => !p.penonton) || lainAktif[0];
        if (setujuKick.length >= targetKick && kandidat?.id === idPemain) {
          const hostLama = meta.idHost;
          menungguKickHostRef.current = hostLama;
          runTransaction(ref(db, `${dasar}/meta/idHost`), (cur) => (cur === hostLama ? idPemain : undefined)).catch(() => {
            menungguKickHostRef.current = null;
          });
        }
      }

      // Evaluasi vote Hentikan Permainan (jika >= setengah pemain mengatakan iya -> langsung putus game dan kembali ke lobby)
      if (meta.idHost === idPemain && meta.hentikanVote && (meta.status === 'BERMAIN' || meta.status === 'HITUNG_MUNDUR')) {
        const aktifMain = daftar.filter((p) => p.terhubung && !p.penonton);
        const lainAktif = aktifMain.filter((p) => p.id !== meta.idHost);
        const idVote = meta.hentikanVote.id;
        const setujuLain = lainAktif.filter((p) => p.voteHentikan?.id === idVote && p.voteHentikan?.setuju === true).length;
        const tolakLain = lainAktif.filter((p) => p.voteHentikan?.id === idVote && p.voteHentikan?.setuju === false).length;
        const targetSetuju = Math.ceil(aktifMain.length / 2);
        const lolos = (1 + setujuLain) >= targetSetuju && (aktifMain.length < 2 || setujuLain >= 1);
        if (lolos) {
          const patchVote = {};
          daftar.forEach((p) => { if (p.voteHentikan) patchVote[`${p.id}/voteHentikan`] = null; });
          if (Object.keys(patchVote).length) update(ref(db, `${dasar}/pemain`), patchVote).catch(() => {});
          mesin.current?.kembaliKeLobi();
          mesin.current?.galat('Permainan dihentikan atas persetujuan pemain. Kembali ke lobi.');
        } else if (lainAktif.length > 0 && (setujuLain + tolakLain) >= lainAktif.length) {
          const patchVote = {};
          daftar.forEach((p) => { if (p.voteHentikan) patchVote[`${p.id}/voteHentikan`] = null; });
          if (Object.keys(patchVote).length) update(ref(db, `${dasar}/pemain`), patchVote).catch(() => {});
          update(ref(db, `${dasar}/meta`), { hentikanVote: null }).catch(() => {});
          mesin.current?.galat('Permainan dilanjutkan (kurang dari setengah pemain setuju berhenti).');
        }
      }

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
        maksPeserta: meta.maksPeserta ?? 5,
        siapaBisaGabung,
        izinViaLinkTeman: siapaBisaGabung === 'undangan',
        izinkanMenonton: Boolean(meta.izinkanMenonton),
        perluPersetujuanHost: Boolean(meta.perluPersetujuanHost),
        hentikanVote: meta.hentikanVote || null,
        hitung: meta.status === 'HITUNG_MUNDUR' ? (meta.hitung ?? null) : null,
        pemain: daftar.map(({ urut, gabungPada, ...p }) => p),
      });
    }

    const galatListener = (e) => {
      if (menutup.current) return;
      if (isIzinDitolak(e)) {
        paksaKeluarAman(PESAN_IZIN);
        return;
      }
      setGalat(pesanGalat(e));
    };

    setChat([]);
    setReaksi([]);
    setDaftarMenunggu([]);
    setDaftarWaitingRoom([]);
    setBisaKickHost(false);
    setSisaKickHostDetik(0);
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
          const petaPemain = semuaPemainSnap?.val() || {};
          const adaYangAktif = Object.values(petaPemain).some((p) => p?.sesi && Object.keys(p.sesi).length > 0);
          const metaSaatIni = metaSnap?.val();
          // Jika host sendirian dan terputus selama 1 menit -> otomatis hapus grup
          if (durasiOffline >= BATAS_SEMUA_PUTUS_MS && !adaYangAktif && metaSaatIni?.idHost === idPemain) {
            paksaKeluarAman('Grup otomatis dihapus karena host terputus sendirian selama 1 menit.');
            hapusNodeRoom(db, kode).catch(() => {});
            return;
          }
          if (ada.exists()) {
            await set(refSesi, true);
            if (metaSaatIni?.idHost === idPemain) {
              remove(refHostPutus).catch(() => {});
              onDisconnect(refHostPutus).set(serverTimestamp()).catch(() => {});
            }
          } else {
            const wSnap = await get(ref(db, `${dasar}/waitingRoom/${idPemain}`)).catch(() => null);
            if (wSnap?.exists()) {
              const w = wSnap.val();
              paksaKeluarAman();
              setDiWaitingRoom({ kode, nama: w?.nama || profil.current.nama || 'Pemain', avatar: w?.avatar || profil.current.avatar || '😎', kursi: w?.kursi ?? null });
            } else {
              paksaKeluarAman();
            }
          }
        } catch (e) {
          if (isIzinDitolak(e)) paksaKeluarAman(PESAN_IZIN);
          else lapor(e);
        }
      }),
    ];

    const cekStatusTimer = setInterval(() => {
      if (menutup.current) return;
      const r = roomRef.current;
      // 1. Jika semua pemain / host sendirian terputus selama 1 menit -> otomatis hapus grup
      const semuaPutusLama = (mesin.current && mesin.current.harusHapusKosong())
        || (semuaPutusSejakRef.current !== null && Date.now() - semuaPutusSejakRef.current >= BATAS_SEMUA_PUTUS_MS);
      if (semuaPutusLama) {
        const sayaHostSekarang = Boolean(mesin.current || r?.idHost === idPemain);
        paksaKeluarAman('Grup otomatis dihapus karena terputus selama 1 menit.');
        if (sayaHostSekarang) hapusNodeRoom(db, kode).catch(() => {});
        return;
      }

      // 2. Pantau host terputus 1 menit -> munculkan tombol Kick Host di kolom obrolan
      if (r && r.idHost !== idPemain) {
        const host = r.pemain.find((p) => p.id === r.idHost);
        if ((!host || !host.terhubung) && hostPutusSejakRef.current !== null && r.pemain.length > 1) {
          const elapsed = (Date.now() + offset.current) - hostPutusSejakRef.current;
          if (elapsed >= BATAS_KICK_HOST_MS) {
            setBisaKickHost(true);
            setSisaKickHostDetik(0);
          } else {
            setBisaKickHost(false);
            setSisaKickHostDetik(Math.max(1, Math.ceil((BATAS_KICK_HOST_MS - elapsed) / 1000)));
          }
        } else {
          setBisaKickHost(false);
          setSisaKickHostDetik(0);
        }
      }
    }, 1000);

    const bersihkanSemua = () => {
      stop.forEach((f) => f());
      lepasChatListener?.();
      lepasChatListener = null;
      clearInterval(cekStatusTimer);
      lepasMesin();
      onDisconnect(refSesi).cancel().catch(() => {});
      onDisconnect(refHostPutus).cancel().catch(() => {});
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
    const siapKoneksi = await pastikanSiap();
    if (!siapKoneksi.ok) return { ok: false, pesan: siapKoneksi.pesan };
    const { db, uid: uidPakai } = siapKoneksi;
    const k = normalisasiKode(kodeMasuk);
    if (!kodeRoomSah(k)) return { ok: false, pesan: PESAN_TIDAK_VALID };
    nama = bersihTeks(nama, 16);
    avatar = bersihTeks(avatar, 16) || '😎';
    if (nama.length < 2) return { ok: false, pesan: PESAN_TIDAK_VALID };
    try {
      const [metaS, pemainSayaS, waitSayaS] = await denganBatas(Promise.all([
        get(ref(db, `rooms/${k}/meta`)),
        get(ref(db, `rooms/${k}/pemain/${uidPakai}`)),
        get(ref(db, `rooms/${k}/waitingRoom/${uidPakai}`)).catch(() => null),
      ]), 10000);
      if (!metaS.exists()) {
        tulisSesi(null);
        remove(ref(db, `roomsPublic/${k}`)).catch(() => {});
        return { ok: false, pesan: 'Room tidak ditemukan. Cek lagi kodenya!' };
      }
      const meta = metaS.val();
      const status = meta.status;
      const sedangBermain = status !== 'LOBI' && status !== 'HASIL';

      // Cek apakah room usang (host sendirian terputus >= 1 menit)
      const jml = Number(meta.jumlahPemain) || 1;
      if (jml <= 1 && meta.hostPutusPada && ((Date.now() + offset.current) - meta.hostPutusPada >= BATAS_SEMUA_PUTUS_MS)) {
        tulisSesi(null);
        if (idPemain === meta.idHost) hapusNodeRoom(db, k).catch(() => {});
        else remove(ref(db, `roomsPublic/${k}`)).catch(() => {});
        return { ok: false, pesan: 'Room sudah ditutup karena host terputus sendirian selama 1 menit.' };
      }

      // Periksa akses SEBELUM apa pun (berlaku bahkan jika pemainSayaS pernah ada, mencegah bypass!)
      const siapa = meta.siapaBisaGabung || (meta.izinViaLinkTeman ? 'undangan' : 'semua');
      if (siapa === 'teman' && uidPakai !== meta.idHost) {
        const temanSnap = await get(ref(db, `rooms/${k}/teman/${uidPakai}`)).catch(() => null);
        if (!temanSnap?.exists()) {
          tulisSesi(null);
          return { ok: false, pesan: 'Room ini khusus teman host. Pastikan UID kamu sudah ditambahkan!' };
        }
      }
      // Untuk 'undangan': boleh lewat kode unik atau tautan undangan (yang tidak tampil di Ruangan Global publik).
      // Namun jika game sedang berjalan dan room bukan publik, blokir orang random luar yang belum pernah masuk!
      if (siapa === 'undangan' && sedangBermain && !pemainSayaS.exists() && !waitSayaS?.exists() && uidPakai !== meta.idHost && !viaLink) {
        tulisSesi(null);
        return { ok: false, pesan: 'Permainan privat sedang berjalan. Gunakan link undangan atau tunggu selesai di lobi.' };
      }

      // Jika user sedang berada di waitingRoom (mis. habis refresh halaman), arahkan ke Waiting Room
      if (waitSayaS?.exists() && !pemainSayaS.exists()) {
        const w = waitSayaS.val();
        profil.current = { nama, avatar };
        tulisSesi({ kode: k, nama, avatar });
        setChat([]);
        setDiWaitingRoom({ kode: k, nama, avatar, kursi: w?.kursi ?? null });
        return { ok: true, waiting: true };
      }

      if (!pemainSayaS.exists()) {
        if (sedangBermain && !meta.izinkanMenonton) {
          tulisSesi(null);
          return { ok: false, pesan: 'Permainan sedang berjalan dan host tidak mengizinkan menonton.' };
        }
        // Pastikan host masih terhubung jika mau masuk di tengah game agar tidak terjebak di layar "Menyiapkan permainan"
        if (sedangBermain && uidPakai !== meta.idHost) {
          const hostSesiSnap = await get(ref(db, `rooms/${k}/pemain/${meta.idHost}/sesi`)).catch(() => null);
          if (!hostSesiSnap?.exists()) {
            tulisSesi(null);
            return { ok: false, pesan: 'Host sedang tidak aktif, permainan belum bisa dimasuki saat ini.' };
          }
        }
        const maks = meta.maksPeserta || 5;
        if (!sedangBermain && jml >= maks) {
          tulisSesi(null);
          return { ok: false, pesan: `Room sudah penuh (maks. ${maks} pemain).` };
        }

        if (meta.perluPersetujuanHost && uidPakai !== meta.idHost) {
          await set(ref(db, `rooms/${k}/menunggu/${uidPakai}`), {
            nama, avatar, penonton: sedangBermain, t: Date.now(),
          });
          setMenungguPersetujuan({ kode: k, nama, avatar });
          return { ok: true, menunggu: true };
        }

        await set(ref(db, `rooms/${k}/pemain/${uidPakai}`), {
          nama, avatar, siap: false, penonton: sedangBermain, urut: serverTimestamp(), gabungPada: serverTimestamp(),
        });
      } else {
        // Jika kembali ke sesi yang sedang BERMAIN tetapi state/host tidak tersedia, jangan biarkan terjebak di Menyiapkan permainan
        if (sedangBermain && uidPakai !== meta.idHost) {
          const [hostSesiSnap, stateSayaSnap] = await Promise.all([
            get(ref(db, `rooms/${k}/pemain/${meta.idHost}/sesi`)).catch(() => null),
            get(ref(db, `rooms/${k}/state/${uidPakai}`)).catch(() => null),
          ]);
          if (!hostSesiSnap?.exists() && !stateSayaSnap?.exists()) {
            tulisSesi(null);
            remove(ref(db, `rooms/${k}/pemain/${uidPakai}`)).catch(() => {});
            return { ok: false, pesan: 'Permainan sebelumnya sudah tidak aktif.' };
          }
        }
        const existing = pemainSayaS.val();
        await update(ref(db, `rooms/${k}/pemain/${uidPakai}`), {
          nama,
          avatar,
          ...(existing?.gabungPada ? {} : { gabungPada: serverTimestamp() }),
        });
      }

      profil.current = { nama, avatar };
      tulisSesi({ kode: k, nama, avatar });
      setDiWaitingRoom(null);
      setKode(k);
      return { ok: true };
    } catch (e) {
      tulisSesi(null);
      return { ok: false, pesan: pesanGalat(e) };
    }
  }, [pastikanSiap, denganBatas]);

  const batalkanMenunggu = useCallback(() => {
    const { db } = fb.current || {};
    if (db && menungguPersetujuan && idPemain) {
      remove(ref(db, `rooms/${menungguPersetujuan.kode}/menunggu/${idPemain}`)).catch(() => {});
    }
    tulisSesi(null);
    setMenungguPersetujuan(null);
  }, [menungguPersetujuan, idPemain]);

  const terimaPeserta = useCallback(async (uid, { nama, avatar, penonton }) => {
    const { db } = fb.current || {};
    if (!db || !kode || !room || room.idHost !== idPemain || !uidSah(uid)) return;
    const namaBersih = bersihTeks(nama, 16);
    const avatarBersih = bersihTeks(avatar, 16) || '😎';
    if (namaBersih.length < 2) return;
    await set(ref(db, `rooms/${kode}/pemain/${uid}`), {
      nama: namaBersih, avatar: avatarBersih, siap: false, penonton: Boolean(penonton),
      urut: serverTimestamp(), gabungPada: serverTimestamp(),
    });
    await remove(ref(db, `rooms/${kode}/menunggu/${uid}`));
  }, [kode, idPemain, room]);

  const tolakPeserta = useCallback((uid) => {
    const { db } = fb.current || {};
    if (!db || !kode || !room || room.idHost !== idPemain || !uidSah(uid)) return;
    remove(ref(db, `rooms/${kode}/menunggu/${uid}`)).catch(() => {});
  }, [kode, idPemain, room]);

  const buatRoom = useCallback(async (nama, avatar = '😎', opsiRoom = {}) => {
    const siapKoneksi = await pastikanSiap();
    if (!siapKoneksi.ok) return { ok: false, pesan: siapKoneksi.pesan };
    const { db, uid: uidHost } = siapKoneksi;
    nama = bersihTeks(nama, 16);
    avatar = bersihTeks(avatar, 16) || '😎';
    if (nama.length < 2) return { ok: false, pesan: PESAN_TIDAK_VALID };
    const maks = Math.max(2, Math.min(MAKS_PEMAIN, Number(opsiRoom.maksPeserta) || 5));
    const siapaBisaGabung = ['semua', 'teman', 'undangan'].includes(opsiRoom.siapaBisaGabung)
      ? opsiRoom.siapaBisaGabung
      : (opsiRoom.izinViaLinkTeman ? 'undangan' : 'semua');
    const izinkanMenonton = Boolean(opsiRoom.izinkanMenonton);
    const perluPersetujuanHost = Boolean(opsiRoom.perluPersetujuanHost);

    try {
      for (let i = 0; i < 8; i++) {
        const k = kodeAcak();
        const meta = {
          idHost: uidHost, mode: 'hangout', status: 'LOBI',
          pengaturan: { ronde: 3, durasi: 60 }, dibuat: Date.now(),
          maksPeserta: maks,
          jumlahPemain: 1,
          siapaBisaGabung,
          izinViaLinkTeman: siapaBisaGabung === 'undangan',
          izinkanMenonton,
          perluPersetujuanHost,
        };
        const hasil = await denganBatas(
          runTransaction(ref(db, `rooms/${k}/meta`), (cur) => (cur ? undefined : meta)),
          10000
        );
        if (!hasil.committed) continue;
        await denganBatas(
          set(ref(db, `rooms/${k}/pemain/${uidHost}`), {
            nama, avatar, siap: false, penonton: false, urut: serverTimestamp(), gabungPada: serverTimestamp(),
          }),
          10000
        );
        if (temanRef.current.length) {
          const petaTeman = Object.fromEntries(temanRef.current.map((t) => [t.uid, true]));
          await set(ref(db, `rooms/${k}/teman`), petaTeman).catch(() => {});
        }
        sinkronRoomsPublic(k, meta, 1);
        profil.current = { nama, avatar };
        tulisSesi({ kode: k, nama, avatar });
        setDiWaitingRoom(null);
        setKode(k);
        return { ok: true };
      }
      return { ok: false, pesan: PESAN_TIDAK_MERESPON };
    } catch (e) { return { ok: false, pesan: pesanGalat(e) }; }
  }, [pastikanSiap, denganBatas, sinkronRoomsPublic]);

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

  /** Keluar dari room utama (di lobi maupun di dalam game). */
  const keluar = useCallback(() => {
    const { db } = fb.current || {};
    const r = roomRef.current;
    menutup.current = true;
    lepasSemuaRef.current?.();
    lepasSemuaRef.current = null;
    tulisSesi(null);
    setKode(null); setRoom(null); setGameState(null); setChat([]); setDaftarMenunggu([]); setDaftarWaitingRoom([]);
    setDiWaitingRoom(null); setBisaKickHost(false); setSisaKickHostDetik(0);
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

  /** Keluar dari Waiting Room. */
  const keluarWaitingRoom = useCallback(() => {
    const { db } = fb.current || {};
    const wr = diWaitingRoom;
    tulisSesi(null);
    setDiWaitingRoom(null);
    setWaitingRoomList([]);
    setChat([]);
    if (db && wr?.kode && idPemain) {
      remove(ref(db, `rooms/${wr.kode}/waitingRoom/${idPemain}`)).catch(() => {});
    }
  }, [diWaitingRoom, idPemain]);

  /** Cari room kosong terbuka (Matchmaking). */
  const cariRoomMatch = useCallback(async (nama, avatar = '😎') => {
    const siapKoneksi = await pastikanSiap();
    if (!siapKoneksi.ok) return { ok: false, pesan: siapKoneksi.pesan };
    const { db } = siapKoneksi;
    try {
      const snap = await denganBatas(get(ref(db, 'roomsPublic')), 10000);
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
        const maks = meta.maksPeserta || 5;
        if (siapa !== 'semua' || meta.izinViaLinkTeman) {
          remove(ref(db, `roomsPublic/${k}`)).catch(() => {});
          continue;
        }
        if (jumlah <= 1 && meta.hostPutusPada && ((Date.now() + offset.current) - meta.hostPutusPada >= BATAS_SEMUA_PUTUS_MS)) {
          remove(ref(db, `roomsPublic/${k}`)).catch(() => {});
          continue;
        }
        if ((meta.status === 'LOBI' || meta.status === 'HASIL') && jumlah < maks) {
          return await gabung(k, nama, avatar, false);
        }
      }
      return { ok: false, pesan: 'Semua room publik sedang penuh atau sedang bermain.' };
    } catch (e) { return { ok: false, pesan: pesanGalat(e) }; }
  }, [pastikanSiap, denganBatas, gabung]);

  /** Cari room berdasarkan kode. Memeriksa hak akses teman / status aktif agar user tidak tersesat. */
  const cariRoom = useCallback(async (kodeMasuk) => {
    const siapKoneksi = await pastikanSiap();
    if (!siapKoneksi.ok) return { ok: false, pesan: siapKoneksi.pesan };
    const { db, uid: uidPakai } = siapKoneksi;
    const k = normalisasiKode(kodeMasuk);
    if (!kodeRoomSah(k)) return { ok: false, pesan: PESAN_TIDAK_VALID };
    try {
      const metaS = await denganBatas(get(ref(db, `rooms/${k}/meta`)), 8000);
      if (!metaS.exists()) return { ok: false, pesan: 'Room tidak ditemukan.' };
      const meta = metaS.val();
      const jml = Number(meta.jumlahPemain) || 1;
      if (jml <= 1 && meta.hostPutusPada && ((Date.now() + offset.current) - meta.hostPutusPada >= BATAS_SEMUA_PUTUS_MS)) {
        remove(ref(db, `roomsPublic/${k}`)).catch(() => {});
        return { ok: false, pesan: 'Room sudah ditutup.' };
      }
      const siapa = meta.siapaBisaGabung || (meta.izinViaLinkTeman ? 'undangan' : 'semua');
      if (siapa === 'teman' && meta.idHost !== uidPakai) {
        const temanSnap = await get(ref(db, `rooms/${k}/teman/${uidPakai}`)).catch(() => null);
        if (!temanSnap?.exists()) {
          return { ok: false, pesan: 'Room ini khusus teman host.' };
        }
      }
      if (meta.status !== 'LOBI' && meta.status !== 'HASIL' && !meta.izinkanMenonton) {
        return { ok: false, pesan: 'Permainan sedang berjalan.' };
      }
      return { ok: true, kode: k, mode: meta.mode, status: meta.status, siapaBisaGabung: siapa };
    } catch (e) { return { ok: false, pesan: pesanGalat(e) }; }
  }, [pastikanSiap, denganBatas]);

  /** Host: ganti kode room. */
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

  /** Kirim pesan chat ke room (memakai serverTimestamp agar sinkron dengan batas gabungPada). */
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
      t: serverTimestamp(),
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

  /** Host: pindahkan pemain ke Waiting Room terpisah (maksimal 5 kursi, terputus dari chat room utama). */
  const pindahKeWaitingRoom = useCallback(async (idTarget) => {
    const { db } = fb.current || {};
    if (!db || !kode || !room) return { ok: false, pesan: PESAN_TIDAK_MERESPON };
    if (room.idHost !== idPemain || idTarget === idPemain || !uidSah(idTarget)) return { ok: false, pesan: PESAN_IZIN };
    const target = room.pemain.find((p) => p.id === idTarget);
    if (!target) return { ok: false, pesan: PESAN_TIDAK_VALID };
    try {
      const waitSnap = await get(ref(db, `rooms/${kode}/waitingRoom`));
      const current = waitSnap.val() || {};
      const entries = Object.entries(current);
      if (entries.length >= MAKS_WAITING_ROOM) {
        return { ok: false, pesan: `Waiting room sudah penuh (maksimal ${MAKS_WAITING_ROOM} kursi).` };
      }
      const terpakai = new Set(entries.map(([, v]) => v?.kursi).filter((n) => Number.isInteger(n)));
      let kursiBebas = 0;
      while (kursiBebas < MAKS_WAITING_ROOM && terpakai.has(kursiBebas)) kursiBebas++;
      await set(ref(db, `rooms/${kode}/waitingRoom/${idTarget}`), {
        nama: bersihTeks(target.nama, 16) || 'Pemain',
        avatar: bersihTeks(target.avatar, 16) || '😎',
        kursi: Math.min(MAKS_WAITING_ROOM - 1, kursiBebas),
        penonton: Boolean(target.penonton),
        t: serverTimestamp(),
      });
      await remove(ref(db, `rooms/${kode}/pemain/${idTarget}`));
      return { ok: true };
    } catch (e) {
      return { ok: false, pesan: pesanGalat(e) };
    }
  }, [kode, idPemain, room]);

  /** Host: kembalikan pemain dari Waiting Room ke room utama (chat sebelumnya tidak bisa dipulihkan). */
  const kembalikanDariWaitingRoom = useCallback(async (idTarget) => {
    const { db } = fb.current || {};
    if (!db || !kode || !room || room.idHost !== idPemain || !uidSah(idTarget)) return { ok: false, pesan: PESAN_IZIN };
    try {
      const wSnap = await get(ref(db, `rooms/${kode}/waitingRoom/${idTarget}`));
      if (!wSnap.exists()) return { ok: false, pesan: 'Pemain tidak ada di waiting room.' };
      const w = wSnap.val();
      await set(ref(db, `rooms/${kode}/pemain/${idTarget}`), {
        nama: bersihTeks(w?.nama, 16) || 'Pemain',
        avatar: bersihTeks(w?.avatar, 16) || '😎',
        siap: false,
        penonton: false,
        urut: serverTimestamp(),
        gabungPada: serverTimestamp(), // reset waktu gabung agar chat saat di waiting room tak terbaca
      });
      await remove(ref(db, `rooms/${kode}/waitingRoom/${idTarget}`));
      return { ok: true };
    } catch (e) {
      return { ok: false, pesan: pesanGalat(e) };
    }
  }, [kode, idPemain, room]);

  /** Host: keluarkan penghuni waiting room dari grup. */
  const kickDariWaitingRoom = useCallback((idTarget) => {
    const { db } = fb.current || {};
    if (!db || !kode || !room || room.idHost !== idPemain || !uidSah(idTarget)) return;
    remove(ref(db, `rooms/${kode}/waitingRoom/${idTarget}`)).catch(laporAksiGagal);
  }, [kode, idPemain, room, laporAksiGagal]);

  /** Pemain di Waiting Room: pindah antar 5 kursi (0..4). */
  const pindahKursiWaitingRoom = useCallback((nomorKursi) => {
    const { db } = fb.current || {};
    const k = diWaitingRoom?.kode;
    if (!db || !k || !idPemain || !Number.isInteger(nomorKursi) || nomorKursi < 0 || nomorKursi >= MAKS_WAITING_ROOM) {
      setGalat(PESAN_TIDAK_VALID);
      return;
    }
    update(ref(db, `rooms/${k}/waitingRoom/${idPemain}`), { kursi: nomorKursi }).catch(laporAksiGagal);
  }, [diWaitingRoom, idPemain, laporAksiGagal]);

  /** Pindah ke slot kursi tertentu di room utama (0..maksPeserta-1). */
  const pindahKursi = useCallback((nomorKursi) => {
    const { db } = fb.current || {};
    if (!db || !kode || !idPemain || !Number.isInteger(nomorKursi) || nomorKursi < 0) {
      setGalat(PESAN_TIDAK_VALID);
      return;
    }
    update(ref(db, `rooms/${kode}/pemain/${idPemain}`), { kursi: nomorKursi }).catch(laporAksiGagal);
  }, [kode, idPemain, laporAksiGagal]);

  /** Pemain: setujui Kick Host setelah host terputus >= 1 menit (quorum 1/4 pemain). */
  const kickHostVote = useCallback(() => {
    const { db } = fb.current || {};
    const r = roomRef.current;
    if (!db || !kode || !idPemain || !r || r.idHost === idPemain) return;
    update(ref(db, `rooms/${kode}/pemain/${idPemain}`), { voteKickHost: r.idHost }).catch(laporAksiGagal);
  }, [kode, idPemain, laporAksiGagal]);

  /** Host: ajukan hentikan permainan ke seluruh pemain (jika >= 1/2 setuju -> langsung kembali ke lobi). */
  const ajukanHentikanGame = useCallback(() => {
    const { db } = fb.current || {};
    const r = roomRef.current;
    if (!db || !kode || !idPemain || !r || r.idHost !== idPemain) return;
    const voteId = push(ref(db)).key || String(Date.now());
    const namaHost = bersihTeks(profil.current.nama, 20) || 'Host';
    update(ref(db, `rooms/${kode}/meta`), {
      hentikanVote: { id: voteId, oleh: namaHost, t: Date.now() },
    }).catch(laporAksiGagal);
  }, [kode, idPemain, laporAksiGagal]);

  /** Pemain: jawab pop up persetujuan hentikan permainan. */
  const jawabHentikanGame = useCallback((setuju) => {
    const { db } = fb.current || {};
    const hv = roomRef.current?.hentikanVote;
    if (!db || !kode || !idPemain || !hv?.id) return;
    update(ref(db, `rooms/${kode}/pemain/${idPemain}`), {
      voteHentikan: { id: hv.id, setuju: Boolean(setuju) },
    }).catch(laporAksiGagal);
  }, [kode, idPemain, laporAksiGagal]);

  /** Host: batalkan usulan hentikan permainan. */
  const batalHentikanGame = useCallback(() => {
    const { db } = fb.current || {};
    const r = roomRef.current;
    if (!db || !kode || !idPemain || !r || r.idHost !== idPemain) return;
    update(ref(db, `rooms/${kode}/meta`), { hentikanVote: null }).catch(laporAksiGagal);
  }, [kode, idPemain, laporAksiGagal]);

  /** Laporkan pengguna di ruangan. */
  const laporkanPemain = useCallback(async (target, alasan = '') => {
    const { db } = fb.current || {};
    if (!db || !idPemain || !target) return { ok: false };
    const namaTarget = bersihTeks(target.nama || 'Pemain', 16);
    const detail = bersihTeks(alasan || `Dilaporkan dari room ${kode || ''}`, 300);
    const pesan = `Laporan pengguna ${namaTarget} (${target.id}): ${detail}`.slice(0, 800);
    try {
      await push(ref(db, 'masukan'), {
        id: idPemain, tipe: 'bug', bagian: 'Laporkan Pengguna', pesan, t: Date.now(),
      });
      return { ok: true };
    } catch (e) {
      return { ok: false, pesan: pesanGalat(e) };
    }
  }, [idPemain, kode]);

  const transferHost = useCallback((idTarget) => {
    const { db } = fb.current || {};
    if (!db || !kode || !room) return;
    if (room.idHost !== idPemain || idTarget === idPemain || !uidSah(idTarget)) return;
    update(ref(db, `rooms/${kode}/meta`), { idHost: idTarget }).catch(() => {});
  }, [kode, idPemain, room]);

  const addTeman = useCallback((uidTeman, namaTeman = '') => {
    const { db } = fb.current || {};
    const u = String(uidTeman || '').trim();
    if (!uidSah(u)) return;
    tambahTemanProfil(u, namaTeman);
    if (db && kode && roomRef.current?.idHost === idPemain) {
      set(ref(db, `rooms/${kode}/teman/${u}`), true).catch(() => {});
    }
  }, [kode, idPemain, tambahTemanProfil]);

  const ubahKonfigurasiRoom = useCallback((perubahan) => {
    const { db } = fb.current || {};
    if (!db || !kode || !room) return;
    if (room.idHost !== idPemain) return;
    const patch = {};
    if (perubahan.maksPeserta != null) patch.maksPeserta = Math.max(2, Math.min(MAKS_PEMAIN, Number(perubahan.maksPeserta) || 5));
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

  const hapusRoom = useCallback(() => {
    const { db } = fb.current || {};
    if (!db || !kode || !room) return;
    if (room.idHost !== idPemain) { setGalat(PESAN_IZIN); return; }
    menutup.current = true;
    lepasSemuaRef.current?.();
    lepasSemuaRef.current = null;
    tulisSesi(null);
    hapusNodeRoom(db, kode).catch(() => {});
  }, [kode, idPemain, room]);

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

  const voteGame = useCallback((modeId) => {
    const { db } = fb.current || {};
    if (!db || !kode || !idPemain) return;
    update(ref(db, `rooms/${kode}/pemain/${idPemain}`), {
      voteGame: modeId || null,
      ...(modeId ? { siap: true, saranGame: null } : {}),
    }).catch(laporAksiGagal);
  }, [kode, idPemain, laporAksiGagal]);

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

  /** Sarankan game lain + otomatis kirim ke kolom obrolan! */
  const sarankanGame = useCallback((modeId) => {
    const { db } = fb.current || {};
    if (!db || !kode || !idPemain) return;
    const gameMeta = daftarGame.find((g) => g.id === modeId);
    const namaGame = gameMeta?.nama || modeId;
    const namaSaya = bersihTeks(profil.current.nama, 16) || 'Pemain';
    update(ref(db, `rooms/${kode}/pemain/${idPemain}`), {
      saranGame: modeId || null,
      ...(modeId ? { siap: false, voteGame: null } : {}),
    }).catch(laporAksiGagal);
    if (modeId) {
      push(ref(db, `rooms/${kode}/chat`), {
        id: idPemain,
        nama: namaSaya,
        avatar: bersihTeks(profil.current.avatar, 16) || '😎',
        teks: `💡 ${namaSaya} menyarankan bermain game ${namaGame}`,
        t: serverTimestamp(),
      }).catch(() => {});
    }
  }, [kode, idPemain, daftarGame, laporAksiGagal]);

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
    if (!mesin.current) { setGalat(PESAN_IZIN); return; }
    mesin.current.pilihMode(mode);
    const { db } = fb.current || {};
    const daftar = roomRef.current?.pemain || [];
    if (db && kode && daftar.length) {
      const patch = {};
      daftar.forEach((p) => {
        if (p.id === idPemain && mode !== 'hangout') {
          patch[`${p.id}/siap`] = true;
          patch[`${p.id}/voteGame`] = mode;
          patch[`${p.id}/saranGame`] = null;
        } else {
          patch[`${p.id}/siap`] = false;
          patch[`${p.id}/voteGame`] = null;
          if (mode === 'hangout' || p.saranGame === mode) patch[`${p.id}/saranGame`] = null;
        }
      });
      update(ref(db, `rooms/${kode}/pemain`), patch).catch(laporAksiGagal);
    }
  }, [kode, idPemain, laporAksiGagal]);

  /** Host: hapus game terpilih dan kembalikan room ke mode Hangout. */
  const hapusGameRoom = useCallback(() => {
    pilihMode('hangout');
  }, [pilihMode]);

  const nilai = useMemo(() => ({
    idPemain, terhubung, sambungUlang, room, gameState, hitungMundur: room?.hitung ?? null, galat, daftarGame, chat, reaksi, teman,
    daftarMenunggu, menungguPersetujuan,
    daftarWaitingRoom, diWaitingRoom, waitingRoomList,
    bisaKickHost, sisaKickHostDetik,
    setGalat, gabung, buatRoom, keluar, keluarWaitingRoom, cariRoom, cariRoomMatch, gantiKodeRoom,
    kirimChat, kirimReaksi, voteGame, setujuGame, sarankanGame, togglePengamat, kickPemain,
    pindahKeWaitingRoom, kembalikanDariWaitingRoom, kickDariWaitingRoom, pindahKursiWaitingRoom,
    pindahKursi, laporkanPemain,
    kickHostVote, ajukanHentikanGame, jawabHentikanGame, batalHentikanGame,
    transferHost, addTeman, tambahTemanProfil, hapusTemanProfil,
    ubahKonfigurasiRoom, hapusRoom, terimaPeserta, tolakPeserta, batalkanMenunggu,
    siap: (v) => { const { db } = fb.current || {}; if (db && kode) update(ref(db, `rooms/${kode}/pemain/${idPemain}`), { siap: Boolean(v) }).catch(laporAksiGagal); },
    pilihMode, hapusGameRoom,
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
          patch[`${p.id}/voteHentikan`] = null;
        });
        update(ref(fb.current.db, `rooms/${kode}/pemain`), patch).catch(laporAksiGagal);
      }
      mesin.current?.kembaliKeLobi();
    },
  }), [
    idPemain, terhubung, sambungUlang, room, gameState, galat, daftarGame, chat, reaksi, teman, daftarMenunggu, menungguPersetujuan,
    daftarWaitingRoom, diWaitingRoom, waitingRoomList, bisaKickHost, sisaKickHostDetik,
    gabung, buatRoom, keluar, keluarWaitingRoom, kode, cariRoom, cariRoomMatch, gantiKodeRoom,
    kirimChat, kirimReaksi, voteGame, setujuGame, sarankanGame, pilihMode, hapusGameRoom, togglePengamat, kickPemain,
    pindahKeWaitingRoom, kembalikanDariWaitingRoom, kickDariWaitingRoom, pindahKursiWaitingRoom,
    pindahKursi, laporkanPemain, kickHostVote, ajukanHentikanGame, jawabHentikanGame, batalHentikanGame,
    transferHost, addTeman, tambahTemanProfil, hapusTemanProfil,
    ubahKonfigurasiRoom, hapusRoom, terimaPeserta, tolakPeserta, batalkanMenunggu,
  ]);

  return <Konteks.Provider value={nilai}>{children}</Konteks.Provider>;
}
