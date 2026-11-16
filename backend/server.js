#!/usr/bin/env node
/**
 * ============================================================
 * server.js — Backend UnpicHe (Node.js + Express + Socket.io)
 * Party game full-stack: Dahi Kata, Siapa Penyusup?, Bom Chaos
 * State room aktif disimpan di REDIS (cepat), diarsip ke MONGODB.
 * ============================================================
 */

// ---------------- Dependensi ----------------
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const Redis = require('ioredis');

const Room = require('./src/models/Room');
const User = require('./src/models/User');
const WordPack = require('./src/models/WordPack');

// ---------------- Konfigurasi ----------------
const PORT = process.env.PORT || 4000;
const URL_MONGO = process.env.MONGO_URL || 'mongodb://localhost:27017/unpichie';
const URL_REDIS = process.env.REDIS_URL || 'redis://localhost:6379';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

const app = express();
const server = http.createServer(app);

// Socket.io dengan CORS ke frontend (PWA Next.js / React)
const io = new Server(server, {
  cors: { origin: FRONTEND_URL, methods: ['GET', 'POST'] },
});

// ---------------- Middleware REST ----------------
app.use(cors({ origin: FRONTEND_URL }));
app.use(express.json());

// Koneksi database
mongoose.connect(URL_MONGO)
  .then(() => console.log('✅ MongoDB terhubung'))
  .catch((err) => console.error('❌ Gagal koneksi MongoDB:', err.message));

// Redis untuk state room in-memory (super cepat)
const redis = new Redis(URL_REDIS, { maxRetriesPerRequest: 3 });
redis.on('connect', () => console.log('✅ Redis terhubung'));

// Helper: simpan & baca state room dari Redis (TTL 2 jam agar tidak menumpuk)
const kunciRoom = (kode) => `room:${kode}`;
async function simpanState(room) {
  await redis.set(kunciRoom(room.kodeRoom), JSON.stringify(room), 'EX', 7200);
}
async function bacaState(kodeRoom) {
  const data = await redis.get(kunciRoom(kodeRoom.toUpperCase()));
  return data ? JSON.parse(data) : null;
}

// Helper: buat kode room 4-6 digit unik (digit aman, tanpa angka membingungkan)
async function buatKodeRoom() {
  const karakter = '23456789'; // hindari 0/O, 1/I agar mudah dibaca lantang
  for (let percobaan = 0; percobaan < 50; percobaan++) {
    let kode = '';
    for (let i = 0; i < 6; i++) {
      kode += karakter[Math.floor(Math.random() * karakter.length)];
    }
    if (!(await bacaState(kode))) return kode;
  }
  throw new Error('Gagal membuat kode room');
}

// ============================================================
// REST API ROUTES (endpoint non-realtime — detail: API-ROUTES.md)
// ============================================================

// Health check
app.get('/api/v1/health', async (req, res) => {
  res.json({
    status: 'ok',
    aplikasi: 'UnpicHe',
    mongodb: mongoose.connection.readyState === 1,
    redis: redis.status === 'ready',
  });
});

// Daftar kategori word pack (untuk UI pilih kategori)
app.get('/api/v1/meta/kategori', async (req, res) => {
  try {
    const packs = await WordPack.find({ disetujui: true }).select('nama kategori emoji');
    res.json(packs);
  } catch (err) {
    res.status(500).json({ pesan: 'Gagal mengambil kategori' });
  }
});

// Ambil kata acak per mode — contoh: /api/v1/kata/acak?mode=dahi-kata&kategori=umum
app.get('/api/v1/kata/acak', async (req, res) => {
  try {
    const { mode = 'dahi-kata', kategori = 'umum', jumlah = 1 } = req.query;
    const pack = await WordPack.findOne({ kategori, disetujui: true });
    if (!pack) return res.status(404).json({ pesan: 'Kategori tidak ditemukan' });

    let hasil;
    if (mode === 'dahi-kata') {
      const acak = [...pack.kataDahi].sort(() => Math.random() - 0.5);
      hasil = acak.slice(0, Number(jumlah));
    } else if (mode === 'penyusup') {
      const pasangan = pack.pasanganPenyusup[Math.floor(Math.random() * pack.pasanganPenyusup.length)];
      hasil = pasangan; // { kataWarga: "Pisang", kataPenyusup: "Mangga" }
    } else {
      const acak = [...pack.tantanganBom].sort(() => Math.random() - 0.5);
      hasil = acak.slice(0, Number(jumlah));
    }
    await WordPack.updateOne({ _id: pack._id }, { $inc: { totalDipakai: 1 } });
    res.json({ kategori, mode, data: hasil });
  } catch (err) {
    res.status(500).json({ pesan: 'Gagal mengambil kata' });
  }
});

// Buat custom word pack (moderasi: disetujui=false dulu)
app.post('/api/v1/wordpack', async (req, res) => {
  try {
    const pack = await WordPack.create({ ...req.body, sumber: 'custom', disetujui: false });
    res.status(201).json(pack);
  } catch (err) {
    res.status(400).json({ pesan: 'Data word pack tidak valid', detail: err.message });
  }
});

// Cadangan create room via REST (utama lewat socket `lobby:buat`)
app.post('/api/v1/room', async (req, res) => {
  try {
    const { namaPanggilan } = req.body;
    const kodeRoom = await buatKodeRoom();
    const room = { kodeRoom, mode: 'dahi-kata', fase: 'lobby', pemain: [], dipanduOleh: namaPanggilan };
    await simpanState(room);
    res.status(201).json(room);
  } catch (err) {
    res.status(500).json({ pesan: 'Gagal membuat room' });
  }
});

// ============================================================
// SOCKET.IO — LOGIKA REALTIME
// ============================================================
io.on('connection', (socket) => {
  console.log(`🔌 Terhubung: ${socket.id}`);
  socket.emit('koneksi:berhasil', { socketId: socket.id });

  // ---------- LOBBY: BUAT ROOM ----------
  socket.on('lobby:buat', async ({ namaPanggilan, avatar }, ack) => {
    try {
      const kodeRoom = await buatKodeRoom();
      const room = {
        kodeRoom,
        dipanduOleh: socket.id,               // host = socket pertama
        mode: 'dahi-kata',
        kategori: 'umum',
        fase: 'lobby',
        durasiTimerDetik: 60,
        pemain: [{
          userId: socket.id, namaPanggilan, avatar,
          socketId: socket.id, siap: false, poin: 0,
        }],
      };
      await simpanState(room);
      socket.join(`room:${kodeRoom}`);
      socket.kodeRoom = kodeRoom;
      if (typeof ack === 'function') ack({ ok: true, kodeRoom, stateRoom: room });
      io.to(`room:${kodeRoom}`).emit('lobby:state', room);
      console.log(`🏠 Room ${kodeRoom} dibuat oleh ${namaPanggilan}`);
    } catch (err) {
      if (typeof ack === 'function') ack({ ok: false, pesan: 'Gagal membuat room' });
    }
  });

  // ---------- LOBBY: GABUNG ROOM VIA KODE ----------
  socket.on('lobby:gabung', async ({ kodeRoom, namaPanggilan, avatar }, ack) => {
    const room = await bacaState(kodeRoom);
    if (!room) {
      return typeof ack === 'function'
        ? ack({ ok: false, pesan: 'Kode room tidak ditemukan 😢' })
        : null;
    }
    if (room.fase !== 'lobby') {
      return typeof ack === 'function'
        ? ack({ ok: false, pesan: 'Room sedang bermain, coba lagi nanti!' })
        : null;
    }
    room.pemain.push({
      userId: socket.id, namaPanggilan, avatar,
      socketId: socket.id, siap: false, poin: 0,
    });
    await simpanState(room);
    socket.join(`room:${room.kodeRoom}`);
    socket.kodeRoom = room.kodeRoom;
    if (typeof ack === 'function') ack({ ok: true, stateRoom: room });
    io.to(`room:${room.kodeRoom}`).emit('lobby:pemainBaru', { namaPanggilan });
    io.to(`room:${room.kodeRoom}`).emit('lobby:state', room);
    return undefined;
  });

  // ---------- LOBBY: READY CHECK ----------
  socket.on('lobby:siap', async ({ siap }) => {
    const room = await bacaState(socket.kodeRoom);
    if (!room) return;
    const p = room.pemain.find((x) => x.userId === socket.id);
    if (p) p.siap = Boolean(siap);
    await simpanState(room);
    io.to(`room:${room.kodeRoom}`).emit('lobby:state', room);
  });

  // ---------- LOBBY: PILIH MODE (host saja) ----------
  socket.on('lobby:pilihMode', async ({ mode, kategori }) => {
    const room = await bacaState(socket.kodeRoom);
    if (!room || room.dipanduOleh !== socket.id) return;
    if (!['dahi-kata', 'penyusup', 'bom-chaos'].includes(mode)) return;
    room.mode = mode;
    room.kategori = kategori || room.kategori;
    await simpanState(room);
    io.to(`room:${room.kodeRoom}`).emit('lobby:state', room);
  });

  // ============================================================
  // STATE MACHINE: LOBBY -> COUNTDOWN -> PLAYING -> VOTING/RESULT
  // ============================================================
  socket.on('game:mulai', async () => {
    const room = await bacaState(socket.kodeRoom);
    if (!room || room.dipanduOleh !== socket.id) return;
    if (room.pemain.length < 2) {
      return io.to(socket.id).emit('lobby:error', { pesan: 'Minimal 2 pemain ya!' });
    }
    if (!room.pemain.every((p) => p.siap)) {
      return io.to(socket.id).emit('lobby:error', { pesan: 'Belum semua pemain siap 🙋' });
    }

    // Hitung mundur 5 detik sinkron di semua perangkat
    room.fase = 'countdown';
    await simpanState(room);
    io.to(`room:${room.kodeRoom}`).emit('game:fase', { fase: 'countdown' });
    for (let hitung = 5; hitung >= 1; hitung--) {
      io.to(`room:${room.kodeRoom}`).emit('game:countdown', { dari: hitung });
      await new Promise((r) => setTimeout(r, 1000));
    }

    // Masuk fase PLAYING sesuai mode
    room.fase = 'playing';
    await simpanState(room);
    io.to(`room:${room.kodeRoom}`).emit('game:fase', { fase: 'playing', mode: room.mode });

    if (room.mode === 'dahi-kata') mulaiDahiKata(room);
    else if (room.mode === 'penyusup') mulaiPenyusup(room);
    else mulaiBomChaos(room);
  });

  // ============================================================
  // MODE 1: DAHI KATA (Heads Up!) — timer 60 detik, gesture gyro
  // ============================================================
  async function mulaiDahiKata(room) {
    const pemegang = room.pemain[0]; // ronde pertama: host memegang HP di dahi
    room.dahiKata = { giliranPegangHp: pemegang.userId, skorTim: 0, salah: 0, ronde: 1 };
    await simpanState(room);

    // Kirim kata rahasia HANYA ke pemegang HP (yang menempelkan HP ke dahi)
    const pack = await WordPack.findOne({ kategori: room.kategori, disetujui: true });
    const daftarKata = pack ? [...pack.kataDahi] : ['Kulkas', 'Sate Ayam', 'Sepatu Boling'];
    io.to(pemegang.socketId).emit('dahi:kataRahasia', {
      kata: daftarKata.pop(), kategori: room.kategori, timerDetik: room.durasiTimerDetik,
    });

    // Timer countdown broadcast tiap detik
    let sisa = room.durasiTimerDetik;
    const interval = setInterval(async () => {
      sisa -= 1;
      io.to(`room:${room.kodeRoom}`).emit('dahi:timer', { sisaDetik: sisa });
      if (sisa <= 0) {
        clearInterval(interval);
        room.fase = 'result';
        await simpanState(room);
        io.to(`room:${room.kodeRoom}`).emit('game:selesai', {
          pemenang: 'tim', papanSkor: [{ nama: pemegang.namaPanggilan, poin: room.dahiKata.skorTim }],
        });
      }
    }, 1000);

    // Gesture miring HP: bawah = benar, atas = skip/salah
    socket.on('dahi:miringBawah', async () => {
      room.dahiKata.skorTim += 1;
      await simpanState(room);
      io.to(`room:${room.kodeRoom}`).emit('dahi:skor', { skorTim: room.dahiKata.skorTim, salah: room.dahiKata.salih });
      io.to(pemegang.socketId).emit('dahi:kataBerikutnya', { kata: daftarKata.pop() ?? 'Selesai!' });
    });
    socket.on('dahi:miringAtas', async () => {
      room.dahiKata.salih += 1;
      await simpanState(room);
      io.to(pemegang.socketId).emit('dahi:kataBerikutnya', { kata: daftarKata.pop() ?? 'Selesai!' });
    });
  }

  // ============================================================
  // MODE 2: SIAPA PENYUSUP? (Undercover) — kata mirip + voting
  // ============================================================
  async function mulaiPenyusup(room) {
    const pack = await WordPack.findOne({ kategori: room.kategori, disetujui: true });
    const pasangan = pack?.pasanganPenyusup?.length
      ? pack.pasanganPenyusup[Math.floor(Math.random() * pack.pasanganPenyusup.length)]
      : { kataWarga: 'Pisang', kataPenyusup: 'Mangga' };

    // Acak peran: 1 penyusup dari seluruh pemain
    const urutan = [...room.pemain].sort(() => Math.random() - 0.5);
    const idPenyusup = urutan[0].userId;
    // Simpan idPenyusup agar event yang didaftarkan di fungsi lain bisa tahu siapa penyusupnya
    room.penyusupId = idPenyusup;
    room.penyusup = {
      kataWarga: pasangan.kataWarga, kataPenyusup: pasangan.kataPenyusup, jumlahPenyusup: 1, babak: 1,
      giliranBicara: room.pemain.map((p) => p.userId),
      voting: [], tersingkir: [], pemenang: null,
    };
    await simpanState(room);

    // Kartu rahasia per pemain (hanya dirinya yang tahu)
    room.pemain.forEach((p) => {
      io.to(p.socketId).emit('penyusup:kartuRahasia', {
        peran: p.userId === idPenyusup ? 'penyusup' : 'warga',
        kata: p.userId === idPenyusup ? pasangan.kataPenyusup : pasangan.kataWarga,
      });
    });

    // Giliran bicara berputar
    io.to(`room:${room.kodeRoom}`).emit('penyusup:giliranBicara', {
      urutan: room.penyusup.giliranBicara, aktif: room.penyusup.giliranBicara[0], batasDetik: 30,
    });

    // Voting setelah semua selesai bicara
    socket.on('penyusup:selesaiBicara', async () => {
      const idx = room.penyusup.giliranBicara.indexOf(socket.id);
      const berikutnya = room.penyusup.giliranBicara[idx + 1];
      if (berikutnya) {
        io.to(`room:${room.kodeRoom}`).emit('penyusup:giliranBicara', { aktif: berikutnya, batasDetik: 30 });
      } else {
        room.fase = 'voting';
        await simpanState(room);
        io.to(`room:${room.kodeRoom}`).emit('penyusup:masukVoting', { babak: room.penyusup.babak });
      }
    });

    // Suara masuk — pilihan disembunyikan sampai semua memilih
    socket.on('penyusup:vote', async ({ dipilih }) => {
      room.penyusup.voting.push({ pemilih: socket.id, dipilih, babak: room.penyusup.babak });
      await simpanState(room);
      io.to(`room:${room.kodeRoom}`).emit('penyusup:voteTerkunci', { pemilih: socket.id });

      // Semua sudah memilih? Hitung suara terbanyak.
      if (room.penyusup.voting.length >= room.pemain.length) {
        const hitungan = {};
        room.penyusup.voting.forEach((v) => { if (v.dipilih !== 'skip') hitungan[v.dipilih] = (hitungan[v.dipilih] || 0) + 1; });
        const [tersingkirId, suara] = Object.entries(hitungan).sort((a, b) => b[1] - a[1])[0] || [];
        const peranTersingkir = tersingkirId === room.penyusupId ? 'penyusup' : 'warga';
        io.to(`room:${room.kodeRoom}`).emit('penyusup:hasilVoting', { tersingkir: tersingkirId, peranTersingkir, votes: hitungan });

        // Penyusup ketangkap -> Warga menang; selain itu lanjut babak berikutnya
        if (peranTersingkir === 'penyusup') {
          room.fase = 'result';
          await simpanState(room);
          io.to(`room:${room.kodeRoom}`).emit('penyusup:menang', {
            pemenang: 'warga', kataWarga: pasangan.kataWarga, kataPenyusup: pasangan.kataPenyusup,
          });
        } else {
          room.penyusup.babak += 1;
          await simpanState(room);
          io.to(`room:${room.kodeRoom}`).emit('penyusup:babakBaru', { babak: room.penyusup.babak });
        }
      }
    });
  }

  // ============================================================
  // MODE 3: BOM CHAOS (Picoboom) — oper HP, ledakan waktu acak
  // ============================================================
  async function mulaiBomChaos(room) {
    const urutanOper = room.pemain.map((p) => p.userId);
    let indeksPemegang = 0;
    // Waktu ledakan ACAK 10-40 detik — disimpan HANYA di server (anti-cheat)
    let sisaLedakan = 10 + Math.floor(Math.random() * 31);
    let tantanganAcak = null;

    const ambilTantangan = async () => {
      const pack = await WordPack.findOne({ kategori: room.kategori, disetujui: true });
      const daftar = pack?.tantanganBom?.length
        ? pack.tantanganBom
        : ['Tiru suara ayam!', 'Sebut 3 merek mie instan!', 'Dansa 5 detik tanpa musik!'];
      return daftar[Math.floor(Math.random() * daftar.length)];
    };
    tantanganAcak = await ambilTantangan();

    io.to(`room:${room.kodeRoom}`).emit('bom:mulai', {
      urutanOper, pemegangAwal: urutanOper[0],
    });
    io.to(`room:${room.kodeRoom}`).emit('bom:tantangan', {
      tantangan: tantanganAcak, pemegangBom: urutanOper[0],
    });

    // Jantung bom: tick tiap detik, ledakan saat sisa = 0
    const tick = setInterval(async () => {
      sisaLedakan -= 1;
      // Ketegangan: hanya kabarkan saat < 5 detik (tanpa nilai pasti)
      if (sisaLedakan <= 5 && sisaLedakan > 0) {
        io.to(`room:${room.kodeRoom}`).emit('bom:detikTegang', {});
      }
      if (sisaLedakan <= 0) {
        clearInterval(tick);
        const korbannya = urutanOper[indeksPemegang];
        room.fase = 'result';
        await simpanState(room);
        io.to(`room:${room.kodeRoom}`).emit('bom:ledak', { korbannya, tantanganTerakhir: tantanganAcak });
        io.to(`room:${room.kodeRoom}`).emit('game:selesai', { pemenang: 'yang lain', korbannya });
      }
    }, 1000);

    // Oper bom — hanya pemegang saat ini yang boleh mengoper (validasi server)
    socket.on('bom:oper', async () => {
      if (urutanOper[indeksPemegang] !== socket.id) return; // bukan gilirannya, tolak
      indeksPemegang = (indeksPemegang + 1) % urutanOper.length;
      const pemegangBaru = urutanOper[indeksPemegang];
      io.to(`room:${room.kodeRoom}`).emit('bom:berpindah', { pemegangBom: pemegangBaru });
    });

    // Tantangan selesai -> poin + tantangan baru + reset sebagian ketegangan
    socket.on('bom:tantanganSelesai', async () => {
      tantanganAcak = await ambilTantangan();
      io.to(`room:${room.kodeRoom}`).emit('bom:tantangan', {
        tantangan: tantanganAcak, pemegangBom: urutanOper[indeksPemegang],
      });
    });
  }

  // ---------- PUTUS KONEKSI: kabari room, beri toleransi reconnect ----------
  socket.on('disconnect', async () => {
    console.log(`🔌 Putus: ${socket.id}`);
    if (!socket.kodeRoom) return;
    const room = await bacaState(socket.kodeRoom);
    if (!room) return;
    room.pemain = room.pemain.filter((p) => p.userId !== socket.id);
    await simpanState(room);
    io.to(`room:${room.kodeRoom}`).emit('lobby:pemainKeluar', { userId: socket.id, sebab: 'keluar' });
    io.to(`room:${room.kodeRoom}`).emit('lobby:state', room);
  });
});

// ---------------- Jalankan server ----------------
server.listen(PORT, () => {
  console.log(`💣🎉 UnpicHe server berjalan di http://localhost:${PORT}`);
});
