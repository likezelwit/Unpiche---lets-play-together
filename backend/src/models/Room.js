// ============================================================
// Model: Room (skema MongoDB/Mongoose)
// Menyimpan PERMANEN riwayat & hasil room.
// CATATAN ARSITEKTUR: state real-time room yang AKTIF disimpan di REDIS
// (key: `room:{kodeRoom}`) agar super cepat; Mongo hanya menyimpan
// snapshot saat room berakhir (arsip riwayat).
// ============================================================
const mongoose = require('mongoose');

const skemaPemain = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  namaPanggilan: { type: String, required: true },
  avatar: { emoji: String, warna: String },
  socketId: { type: String },
  siap: { type: Boolean, default: false },        // status ready-check di lobby
  poin: { type: Number, default: 0 },
  peran: { type: String, enum: ['warga', 'penyusup', 'mr-white', null], default: null }, // khusus mode Penyusup
  disconnectedAt: { type: Date, default: null },
});

const skemaRoom = new mongoose.Schema(
  {
    kodeRoom: { type: String, required: true, unique: true, uppercase: true }, // 4-6 digit
    dipanduOleh: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },        // host / pemandu permainan

    mode: {
      type: String,
      enum: ['dahi-kata', 'penyusup', 'bom-chaos'],
      default: 'dahi-kata',
    },
    kategori: { type: String, default: 'umum' }, // merujuk ke WordPack.kategori

    // State Machine: LOBBY -> COUNTDOWN -> PLAYING -> VOTING -> RESULT -> LOBBY
    fase: {
      type: String,
      enum: ['lobby', 'countdown', 'playing', 'voting', 'result'],
      default: 'lobby',
    },

    pemain: [skemaPemain],

    // ---- Data khusus Mode Dahi Kata ----
    dahiKata: {
      giliranPegangHp: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      kataSaatIni: { type: String, default: null },
      skorTim: { type: Number, default: 0 },     // tebakan benar dalam 60 detik
      salah: { type: Number, default: 0 },       // tebakan salah/skip
      ronde: { type: Number, default: 1 },
    },

    // ---- Data khusus Mode Siapa Penyusup? ----
    penyusup: {
      kataWarga: { type: String, default: null },     // contoh: "Pisang"
      kataPenyusup: { type: String, default: null },  // contoh: "Mangga" (pasangan mirip)
      jumlahPenyusup: { type: Number, default: 1 },
      babak: { type: Number, default: 1 },
      giliranBicara: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      voting: [{
        pemilih: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        dipilih: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        babak: { type: Number },
      }],
      tersingkir: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      pemenang: { type: String, enum: ['warga', 'penyusup', null], default: null },
    },

    // ---- Data khusus Mode Bom Chaos ----
    bomChaos: {
      tantanganSaatIni: { type: String, default: null },
      kategoriTantangan: { type: String, default: null },
      waktuLedakAcak: { type: Number, default: null }, // detik acak 10-40, disembunyikan dari klien
      pemegangBomTerakhir: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      ledakDi: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      hidup: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // pemain yang belum kena penalti
    },

    durasiTimerDetik: { type: Number, default: 60 },
    riwayatAksi: [{ waktu: Date, teks: String }], // log ringkas untuk debugging/rewind
    isActive: { type: Boolean, default: true },   // false setelah room ditutup (arsip ke Mongo)
    ditutupPada: { type: Date, default: null },
  },
  { timestamps: true }
);

skemaRoom.index({ kodeRoom: 1 });
skemaRoom.index({ isActive: 1, createdAt: -1 });

module.exports = mongoose.model('Room', skemaRoom);
