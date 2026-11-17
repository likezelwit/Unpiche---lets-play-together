'use client';
// context/PermainanContext.jsx — Satu sumber kebenaran sisi klien: koneksi socket, room, dan state game.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';

export const URL_API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
const KUNCI_ID = 'unpiche_id';
const KUNCI_SESI = 'unpiche_sesi';

const Konteks = createContext(null);
export const usePermainan = () => useContext(Konteks);

function ambilIdPemain() {
  try {
    let id = localStorage.getItem(KUNCI_ID);
    if (!id) { id = crypto.randomUUID(); localStorage.setItem(KUNCI_ID, id); }
    return id;
  } catch { return crypto.randomUUID(); }
}
const bacaSesi = () => { try { return JSON.parse(localStorage.getItem(KUNCI_SESI)); } catch { return null; } };
const tulisSesi = (v) => { try { v ? localStorage.setItem(KUNCI_SESI, JSON.stringify(v)) : localStorage.removeItem(KUNCI_SESI); } catch {} };

export function PermainanProvider({ children }) {
  const [idPemain, setIdPemain] = useState(null);
  const [terhubung, setTerhubung] = useState(false);
  const [room, setRoom] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [hitungMundur, setHitungMundur] = useState(null);
  const [galat, setGalat] = useState('');
  const [daftarGame, setDaftarGame] = useState([]);
  const socketRef = useRef(null);
  const penghitung = useRef(0);

  useEffect(() => { setIdPemain(ambilIdPemain()); }, []);

  useEffect(() => {
    fetch(`${URL_API}/api/game`).then((r) => r.json()).then(setDaftarGame).catch(() => setGalat('Server tidak bisa dihubungi.'));
  }, []);

  useEffect(() => {
    if (!idPemain) return;
    const socket = io(URL_API, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      setTerhubung(true);
      const sesi = bacaSesi(); // sambung ulang otomatis setelah refresh / koneksi putus
      if (sesi) socket.emit('room:gabung', { kode: sesi.kode, idPemain, nama: sesi.nama, avatar: sesi.avatar }, (b) => {
        if (b.ok) setRoom(b.room); else { tulisSesi(null); setRoom(null); setGameState(null); }
      });
    });
    socket.on('disconnect', () => setTerhubung(false));
    socket.on('room:diperbarui', (r) => {
      setRoom(r);
      if (r.status !== 'HITUNG_MUNDUR') setHitungMundur(null);
      if (r.status === 'LOBI') setGameState(null);
    });
    socket.on('game:hitung_mundur', ({ sisa }) => setHitungMundur(sisa));
    socket.on('game:state', (st) => setGameState({ ...st, _n: ++penghitung.current }));
    socket.on('room:error', ({ pesan }) => setGalat(pesan));
    return () => socket.close();
  }, [idPemain]);

  const gabung = useCallback((kode, nama, avatar = '😎') => new Promise((selesai) => {
    socketRef.current.emit('room:gabung', { kode, idPemain, nama, avatar }, (b) => {
      if (b.ok) { setRoom(b.room); tulisSesi({ kode: b.room.kode, nama, avatar }); }
      selesai(b);
    });
  }), [idPemain]);

  const buatRoom = useCallback(async (nama, avatar = '😎') => {
    try {
      const res = await fetch(`${URL_API}/api/room`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idPemain, nama, avatar }),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, pesan: data.pesan };
      return gabung(data.kode, nama, avatar);
    } catch { return { ok: false, pesan: 'Server tidak bisa dihubungi. Coba lagi.' }; }
  }, [idPemain, gabung]);

  const nilai = useMemo(() => ({
    idPemain, terhubung, room, gameState, hitungMundur, galat, daftarGame, setGalat,
    gabung, buatRoom,
    keluar: () => { socketRef.current.emit('room:keluar'); tulisSesi(null); setRoom(null); setGameState(null); },
    siap: (siap) => socketRef.current.emit('pemain:siap', { siap }),
    pilihMode: (mode) => socketRef.current.emit('mode:pilih', { mode }),
    ubahPengaturan: (kunci, nilai) => socketRef.current.emit('pengaturan:ubah', { kunci, nilai }),
    mulai: () => new Promise((r) => socketRef.current.emit('game:mulai', null, r)),
    aksi: (aksi, data = {}) => socketRef.current?.emit('game:aksi', { aksi, data }),
    kembaliLobi: () => socketRef.current.emit('game:kembali_lobi'),
  }), [idPemain, terhubung, room, gameState, hitungMundur, galat, daftarGame, gabung, buatRoom]);

  return <Konteks.Provider value={nilai}>{children}</Konteks.Provider>;
}
