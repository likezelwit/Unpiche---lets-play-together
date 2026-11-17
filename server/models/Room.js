// models/Room.js — ARSIP satu permainan yang selesai di sebuah room (satu room bisa punya banyak arsip).
// State room yang sedang AKTIF disimpan di memori server + cermin Redis, bukan di sini.
const mongoose = require('mongoose');

const skemaPemain = new mongoose.Schema(
  { idPemain: { type: String, required: true }, nama: String, skor: { type: Number, default: 0 }, menang: Boolean },
  { _id: false }
);

const skemaRoom = new mongoose.Schema(
  {
    kode: { type: String, required: true, uppercase: true, index: true },
    idHost: { type: String, required: true },
    mode: { type: String, required: true, index: true }, // id game: penyusup, dahi_kata, tabu, ...
    pemain: [skemaPemain],
    pengaturan: mongoose.Schema.Types.Mixed, // { ronde, durasi, mrWhite }
    ringkasan: String, // mis. "Warga menang. Semua penyusup berhasil diusir!"
    selesaiPada: { type: Date, default: Date.now },
  },
  { timestamps: { createdAt: 'dibuatPada', updatedAt: 'diperbaruiPada' } }
);

skemaRoom.index({ 'pemain.idPemain': 1, dibuatPada: -1 });
skemaRoom.index({ dibuatPada: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 }); // arsip terhapus setelah 30 hari

module.exports = mongoose.model('Room', skemaRoom);
