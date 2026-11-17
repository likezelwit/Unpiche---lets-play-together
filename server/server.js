// server.js — Backend UnpicHe: Express + Socket.io + Redis (cermin state) + MongoDB (arsip & konten)
// Arsitektur: tiap game adalah modul di /games. Server hanya mengurus lobi, state machine, dan meneruskan
// aksi pemain ke game lewat satu event generik: `game:aksi`. Game mengirim tampilan per-pemain lewat `game:state`.
require('dotenv').config();

const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');
const { Server } = require('socket.io');

const { buatPenyimpanan } = require('./lib/penyimpanan');
const { buatTimer, FAKTOR } = require('./lib/util');
const konten = require('./lib/konten');
const GAME = require('./games');
const buatRouterApi = require('./routes/api');

// ───────────────────────────── Konfigurasi ─────────────────────────────
const PORT = process.env.PORT || 4000;
const ASAL_KLIEN = (process.env.CLIENT_URL || 'http://localhost:3000').split(',');
const ALFABET_KODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // tanpa 0/O/1/I agar tidak membingungkan
const DURASI_HITUNG_MUNDUR = 3;
const BATAS_HAPUS_ROOM_MS = 2 * 60 * 1000; // room kosong dihapus setelah 2 menit (waktu untuk refresh/sambung ulang)
const BATAS_GANTI_HOST_MS = 20 * 1000;

// State machine: LOBI -> HITUNG_MUNDUR -> BERMAIN -> HASIL -> LOBI
const TRANSISI = {
  LOBI: ['HITUNG_MUNDUR'],
  HITUNG_MUNDUR: ['BERMAIN', 'LOBI'],
  BERMAIN: ['HASIL', 'LOBI'],
  HASIL: ['LOBI', 'HITUNG_MUNDUR'],
};

// ───────────────────────────── Inisialisasi ─────────────────────────────
const app = express();
app.use(helmet());
app.use(cors({ origin: ASAL_KLIEN }));
app.use(express.json({ limit: '100kb' }));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: ASAL_KLIEN, methods: ['GET', 'POST'] }, pingInterval: 10000, pingTimeout: 8000 });

let penyimpanan; // diisi saat start
const rooms = new Map(); // kode -> room (sumber kebenaran, dicerminkan ke Redis)
const gameAktif = new Map(); // kode -> { meta, instance, ctx }
const timerRoom = new Map(); // kode -> { hapus, host, hitung }

// ───────────────────────────── Helper room ─────────────────────────────
async function ambilRoom(kode) {
  if (rooms.has(kode)) return rooms.get(kode);
  const dariCermin = await penyimpanan.ambil(kode);
  if (dariCermin) rooms.set(kode, dariCermin);
  return dariCermin;
}
const simpanRoom = (room) => { rooms.set(room.kode, room); return penyimpanan.simpan(room).catch(() => {}); };

async function buatKodeUnik(panjang = 5) {
  for (let i = 0; i < 10; i++) {
    let kode = '';
    for (let j = 0; j < panjang; j++) kode += ALFABET_KODE[Math.floor(Math.random() * ALFABET_KODE.length)];
    if (!rooms.has(kode) && !(await penyimpanan.ada(kode))) return kode;
  }
  throw new Error('Gagal membuat kode room, coba lagi.');
}

function pengaturanBawaan(idMode) {
  const meta = GAME.ambil(idMode);
  return { ronde: 3, durasi: 60, mrWhite: true, ...meta.bawaan };
}

async function buatRoomBaru({ idPemain, nama, avatar = '😎', mode = 'penyusup' }) {
  if (!GAME.ambil(mode)) mode = 'penyusup';
  const kode = await buatKodeUnik();
  const room = {
    kode, idHost: idPemain, mode, status: 'LOBI', hasil: null, pengaturan: pengaturanBawaan(mode),
    pemain: [{ id: idPemain, nama, avatar, siap: false, terhubung: false, skor: 0, socketId: null }],
  };
  await simpanRoom(room);
  jadwalHapus(kode); // hapus bila tak ada yang pernah bergabung
  return room;
}

const papanSkor = (room) =>
  [...room.pemain].map((p) => ({ id: p.id, nama: p.nama, avatar: p.avatar, skor: p.skor, terhubung: p.terhubung })).sort((a, b) => b.skor - a.skor);

// Data aman untuk klien (tanpa socketId)
function tampilanRoom(room) {
  return {
    kode: room.kode, idHost: room.idHost, mode: room.mode, status: room.status, pengaturan: room.pengaturan, hasil: room.hasil || null,
    pemain: room.pemain.map((p) => ({ id: p.id, nama: p.nama, avatar: p.avatar, siap: p.siap, terhubung: p.terhubung, skor: p.skor })),
  };
}
const siarkanRoom = (room) => io.to(room.kode).emit('room:diperbarui', tampilanRoom(room));

function pindahStatus(room, baru) {
  if (!TRANSISI[room.status]?.includes(baru)) throw new Error(`Transisi tidak valid: ${room.status} -> ${baru}`);
  room.status = baru;
  io.to(room.kode).emit('game:status_berubah', { status: baru, mode: room.mode });
}

function atur(kode) {
  if (!timerRoom.has(kode)) timerRoom.set(kode, {});
  return timerRoom.get(kode);
}
function jadwalHapus(kode) {
  const t = atur(kode);
  clearTimeout(t.hapus);
  t.hapus = setTimeout(async () => {
    const room = rooms.get(kode);
    if (room && room.pemain.some((p) => p.terhubung)) return;
    await hapusRoom(kode);
  }, BATAS_HAPUS_ROOM_MS * FAKTOR);
}
async function hapusRoom(kode) {
  const rt = gameAktif.get(kode);
  rt?.ctx.bersihTimer();
  gameAktif.delete(kode);
  const t = timerRoom.get(kode);
  if (t) { clearTimeout(t.hapus); clearTimeout(t.host); clearInterval(t.hitung); timerRoom.delete(kode); }
  rooms.delete(kode);
  await penyimpanan.hapus(kode).catch(() => {});
}

// ───────────────────────────── Runtime game ─────────────────────────────
function kirimKe(pemain, rt, papan) {
  if (!pemain.socketId || !rt.instance) return;
  let tampilan;
  try { tampilan = rt.instance.lihat(pemain.id); } catch (e) { return console.error('Galat lihat():', rt.meta.id, e); }
  io.to(pemain.socketId).emit('game:state', { jenis: rt.meta.id, ...tampilan, papanSkor: papan });
}
function kirimSemua(room, rt) {
  const papan = papanSkor(room);
  room.pemain.forEach((p) => kirimKe(p, rt, papan));
}

// Konteks yang diberikan ke setiap game — satu-satunya pintu game ke dunia luar
function buatCtx(room, rt) {
  return {
    ...buatTimer(),
    kode: room.kode,
    pengaturan: { ...room.pengaturan },
    registri: () => GAME.semua(),
    pemain: () => room.pemain,
    aktif: () => room.pemain.filter((p) => p.terhubung),
    nama: (id) => room.pemain.find((p) => p.id === id)?.nama ?? '—',
    skor: (id) => room.pemain.find((p) => p.id === id)?.skor ?? 0,
    tambahSkor: (id, n) => { const p = room.pemain.find((x) => x.id === id); if (p) p.skor += n; },
    konten: (jenis, jumlah, opsi) => konten.ambil(jenis, jumlah, opsi),
    sinkron: () => kirimSemua(room, rt),
    selesai: () => selesaiGame(room),
  };
}

async function jalankanGame(room) {
  const meta = GAME.ambil(room.mode);
  room.pemain.forEach((p) => { p.skor = 0; });
  room.hasil = null;
  const rt = { meta, instance: null, ctx: null };
  rt.ctx = buatCtx(room, rt);
  gameAktif.set(room.kode, rt);
  pindahStatus(room, 'BERMAIN');
  await simpanRoom(room);
  siarkanRoom(room);
  try {
    rt.instance = meta.buat(rt.ctx);
    await rt.instance.mulai();
    rt.ctx.sinkron();
  } catch (e) {
    console.error('Galat memulai game:', meta.id, e);
    io.to(room.kode).emit('room:error', { pesan: 'Gagal memulai permainan. Coba lagi.' });
    await kembaliKeLobi(room);
  }
}

function selesaiGame(room) {
  const rt = gameAktif.get(room.kode);
  if (!rt || room.status !== 'BERMAIN') return;
  rt.ctx.bersihTimer();
  gameAktif.delete(room.kode);
  const papan = papanSkor(room);
  room.hasil = { mode: room.mode, papanSkor: papan, ringkasan: rt.instance?.ringkasan?.() ?? null };
  pindahStatus(room, 'HASIL');
  simpanRoom(room);
  siarkanRoom(room);
  arsipkan(room, papan).catch((e) => console.warn('Arsip gagal:', e.message));
}

async function kembaliKeLobi(room) {
  const rt = gameAktif.get(room.kode);
  rt?.ctx.bersihTimer();
  gameAktif.delete(room.kode);
  room.pemain = room.pemain.filter((p) => p.terhubung);
  if (!room.pemain.some((p) => p.id === room.idHost) && room.pemain[0]) room.idHost = room.pemain[0].id;
  if (room.status !== 'LOBI') pindahStatus(room, 'LOBI');
  room.hasil = null;
  await simpanRoom(room);
  siarkanRoom(room);
}

// Arsip ke MongoDB + statistik pemain (hanya bila MongoDB tersambung)
async function arsipkan(room, papan) {
  if (mongoose.connection.readyState !== 1) return;
  const Room = require('./models/Room');
  const User = require('./models/User');
  const tertinggi = papan[0]?.skor ?? 0;
  const pemenang = (p) => tertinggi > 0 && p.skor === tertinggi;
  await Room.create({
    kode: room.kode, idHost: room.idHost, mode: room.mode, pengaturan: room.pengaturan, ringkasan: room.hasil?.ringkasan,
    pemain: papan.map((p) => ({ idPemain: p.id, nama: p.nama, skor: p.skor, menang: pemenang(p) })),
  });
  await Promise.all(papan.map((p) =>
    User.findOneAndUpdate(
      { idPerangkat: p.id },
      { $set: { namaPanggilan: p.nama, avatar: p.avatar, terakhirAktif: new Date() },
        $inc: { 'statistik.totalMain': 1, ...(pemenang(p) ? { 'statistik.totalMenang': 1, [`statistik.menangPerMode.${room.mode}`]: 1 } : {}) } },
      { upsert: true }
    ).catch(() => {})
  ));
}

// ───────────────────────────── REST API ─────────────────────────────
app.use('/api', buatRouterApi({ GAME, konten, ambilRoom, buatRoomBaru, tampilanRoom }));

// ───────────────────────────── Socket.io ─────────────────────────────
io.on('connection', (socket) => {
  let kodeSaatIni = null;
  let idSaya = null;
  const roomSaya = () => (kodeSaatIni ? ambilRoom(kodeSaatIni) : null);
  const galat = (pesan) => socket.emit('room:error', { pesan });

  // Gabung (juga dipakai untuk sambung ulang setelah refresh/koneksi putus)
  socket.on('room:gabung', async ({ kode, idPemain, nama, avatar = '😎' } = {}, balas = () => {}) => {
    try {
      kode = String(kode || '').toUpperCase();
      nama = String(nama || '').trim().slice(0, 16);
      const room = await ambilRoom(kode);
      if (!room) return balas({ ok: false, pesan: 'Room tidak ditemukan. Cek lagi kodenya!' });
      if (!idPemain || nama.length < 2) return balas({ ok: false, pesan: 'Nama minimal 2 huruf.' });

      let pemain = room.pemain.find((p) => p.id === idPemain);
      if (!pemain) {
        if (room.status !== 'LOBI' && room.status !== 'HASIL') return balas({ ok: false, pesan: 'Permainan sedang berjalan. Tunggu ronde berikutnya.' });
        if (room.pemain.length >= 12) return balas({ ok: false, pesan: 'Room sudah penuh (maks. 12 pemain).' });
        pemain = { id: idPemain, nama, avatar, siap: false, terhubung: true, skor: 0, socketId: socket.id };
        room.pemain.push(pemain);
      } else {
        Object.assign(pemain, { terhubung: true, socketId: socket.id });
      }

      socket.join(kode);
      kodeSaatIni = kode; idSaya = idPemain;
      clearTimeout(atur(kode).hapus);
      await simpanRoom(room);
      siarkanRoom(room);
      balas({ ok: true, room: tampilanRoom(room) });

      const rt = gameAktif.get(kode);
      if (rt && room.status === 'BERMAIN') kirimKe(pemain, rt, papanSkor(room)); // pulihkan layar game
    } catch (e) { balas({ ok: false, pesan: e.message }); }
  });

  socket.on('pemain:siap', async ({ siap } = {}) => {
    const room = await roomSaya();
    if (!room || room.status !== 'LOBI') return;
    const p = room.pemain.find((x) => x.id === idSaya);
    if (p) p.siap = Boolean(siap);
    await simpanRoom(room); siarkanRoom(room);
  });

  socket.on('mode:pilih', async ({ mode } = {}) => {
    const room = await roomSaya();
    if (!room || room.idHost !== idSaya || room.status !== 'LOBI' || !GAME.ambil(mode)) return;
    room.mode = mode;
    room.pengaturan = pengaturanBawaan(mode);
    await simpanRoom(room); siarkanRoom(room);
  });

  socket.on('pengaturan:ubah', async ({ kunci, nilai } = {}) => {
    const room = await roomSaya();
    if (!room || room.idHost !== idSaya || room.status !== 'LOBI') return;
    const opsi = GAME.ambil(room.mode).opsi[kunci];
    const sah = Array.isArray(opsi) ? opsi.includes(nilai) : typeof opsi === 'boolean' && typeof nilai === 'boolean';
    if (!sah) return;
    room.pengaturan[kunci] = nilai;
    await simpanRoom(room); siarkanRoom(room);
  });

  // Host memulai: LOBI -> HITUNG_MUNDUR -> BERMAIN
  socket.on('game:mulai', async (_, balas = () => {}) => {
    try {
      const room = await roomSaya();
      if (!room) return balas({ ok: false, pesan: 'Room tidak ada.' });
      if (room.idHost !== idSaya) return balas({ ok: false, pesan: 'Hanya host yang boleh memulai.' });
      if (room.status !== 'LOBI') return balas({ ok: false, pesan: 'Permainan sudah berjalan.' });
      const meta = GAME.ambil(room.mode);
      const aktif = room.pemain.filter((p) => p.terhubung);
      if (aktif.length < meta.minPemain) return balas({ ok: false, pesan: `${meta.nama} butuh minimal ${meta.minPemain} pemain.` });
      if (!aktif.every((p) => p.siap || p.id === room.idHost)) return balas({ ok: false, pesan: 'Masih ada yang belum siap.' });

      pindahStatus(room, 'HITUNG_MUNDUR');
      await simpanRoom(room); siarkanRoom(room);
      balas({ ok: true });

      let sisa = DURASI_HITUNG_MUNDUR;
      const t = atur(room.kode);
      clearInterval(t.hitung);
      t.hitung = setInterval(() => {
        io.to(room.kode).emit('game:hitung_mundur', { sisa });
        if (sisa-- > 0) return;
        clearInterval(t.hitung);
        jalankanGame(room).catch((e) => console.error('Galat jalankanGame:', e));
      }, 1000 * FAKTOR);
    } catch (e) { balas({ ok: false, pesan: e.message }); }
  });

  // Semua aksi dalam game lewat satu pintu; game memvalidasi sendiri
  socket.on('game:aksi', async ({ aksi, data } = {}) => {
    const room = await roomSaya();
    const rt = room && gameAktif.get(room.kode);
    if (!rt || !rt.instance || room.status !== 'BERMAIN' || typeof aksi !== 'string') return;
    try {
      await rt.instance.tangani(idSaya, aksi, data && typeof data === 'object' ? data : {});
      rt.ctx.sinkron();
    } catch (e) { console.error('Galat tangani():', rt.meta.id, aksi, e); }
  });

  socket.on('game:kembali_lobi', async () => {
    const room = await roomSaya();
    if (!room || room.idHost !== idSaya || room.status === 'LOBI') return;
    await kembaliKeLobi(room);
  });

  socket.on('room:keluar', () => tanganiKeluar(true));
  socket.on('disconnect', () => tanganiKeluar(false));

  async function tanganiKeluar(sengaja) {
    if (!kodeSaatIni) return;
    const kode = kodeSaatIni;
    const room = await ambilRoom(kode);
    kodeSaatIni = null;
    if (!room) return;

    const aman = ['LOBI', 'HASIL'].includes(room.status);
    if (sengaja) socket.leave(kode);
    if (sengaja && aman) room.pemain = room.pemain.filter((p) => p.id !== idSaya);
    else {
      const p = room.pemain.find((x) => x.id === idSaya);
      if (p && p.socketId === socket.id) Object.assign(p, { terhubung: false, socketId: null });
    }

    if (!room.pemain.some((p) => p.terhubung)) { jadwalHapus(kode); await simpanRoom(room); return; }
    // Host pergi: beri waktu sebentar (refresh halaman), lalu oper host
    if (!room.pemain.some((p) => p.id === room.idHost && p.terhubung)) {
      const t = atur(kode);
      clearTimeout(t.host);
      t.host = setTimeout(async () => {
        const r = rooms.get(kode);
        if (!r || r.pemain.some((p) => p.id === r.idHost && p.terhubung)) return;
        const baru = r.pemain.find((p) => p.terhubung);
        if (baru) { r.idHost = baru.id; await simpanRoom(r); siarkanRoom(r); }
      }, BATAS_GANTI_HOST_MS * FAKTOR);
    }
    await simpanRoom(room);
    siarkanRoom(room);
  }
});

// ───────────────────────────── Jalankan ─────────────────────────────
async function sambungMongo() {
  const uri = process.env.MONGO_URI;
  if (!uri) return console.warn('⚠️  MONGO_URI kosong — jalan tanpa database (konten lokal, tanpa riwayat)');
  try { await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 }); console.log('🍃 MongoDB tersambung'); }
  catch (e) { console.warn('⚠️  MongoDB tidak tersedia — jalan tanpa database:', e.message); }
}

async function mulai() {
  penyimpanan = await buatPenyimpanan(process.env.REDIS_URL);
  await sambungMongo();
  server.listen(PORT, () => console.log(`🚀 UnpicHe server jalan di http://localhost:${PORT} (${GAME.semua().length} game)`));
}

if (require.main === module) {
  mulai().catch((e) => { console.error('❌ Gagal menjalankan server:', e); process.exit(1); });
}
process.on('unhandledRejection', (e) => console.error('Galat tak tertangani:', e));
