// ============================================================
// Model: User (skema MongoDB/Mongoose)
// Autentikasi sederhana: hanya Nama Panggilan, tanpa email/password.
// ============================================================
const mongoose = require('mongoose');

const skemaUser = new mongoose.Schema(
  {
    namaPanggilan: {
      type: String,
      required: [true, 'Nama panggilan wajib diisi'],
      trim: true,
      minlength: 2,
      maxlength: 20,
    },
    // ID perangkat anonim — dipakai agar pemain bisa "login" ulang tanpa password
    deviceId: { type: String, index: true },

    avatar: {
      emoji: { type: String, default: '😎' }, // avatar Gen-Z berbasis emoji
      warna: { type: String, default: '#FF3B81' },
    },

    statistik: {
      totalMain: { type: Number, default: 0 },
      menangDahiKata: { type: Number, default: 0 },
      menangPenyusup: { type: Number, default: 0 },   // menang sebagai Warga ATAU Penyusup
      selamatSebagaiPenyusup: { type: Number, default: 0 },
      ledakanBomChaos: { type: Number, default: 0 },  // berapa kali bom meledak di tangannya
      skorTertinggi: { type: Number, default: 0 },
    },

    // Riwayat ruangan terakhir yang diikuti
    riwayatRoom: [{
      roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room' },
      mode: { type: String, enum: ['dahi-kata', 'penyusup', 'bom-chaos'] },
      tanggal: { type: Date, default: Date.now },
    }],

    terakhirAktif: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', skemaUser);
