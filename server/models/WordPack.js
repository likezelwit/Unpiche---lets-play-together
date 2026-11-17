// models/WordPack.js — Paket konten (bawaan sistem maupun buatan pengguna) untuk semua game
const mongoose = require('mongoose');

// Jenis konten dan bentuk `item`:
//  kata_dahi: "Kucing"                      pasangan_kata: { kataWarga, kataPenyusup }
//  tabu: { kata, terlarang: [..] }          tantangan_bom: "Joget 5 detik"
//  kategori_estafet: "Nama hewan"           cari_barang: "Benda berbentuk bulat"
//  cari_warna: { nama, hex, teks }          sebut_3: "Sebut 3 merek mi instan"
//  suara_terbalik: "Aku lapar sekali"       jujur / berani: "pertanyaan / tantangan"
const JENIS = [
  'kata_dahi', 'pasangan_kata', 'tabu', 'tantangan_bom', 'kategori_estafet', 'cari_barang',
  'cari_warna', 'sebut_3', 'suara_terbalik', 'jujur', 'berani',
];

const skemaPaketKata = new mongoose.Schema(
  {
    nama: { type: String, required: true, trim: true },
    jenis: { type: String, enum: JENIS, required: true, index: true },
    kategori: { type: String, default: 'umum', index: true },
    bahasa: { type: String, default: 'id' },
    publik: { type: Boolean, default: true },
    idPembuat: { type: String, default: null }, // null = paket bawaan sistem
    item: [mongoose.Schema.Types.Mixed],
    jumlahDipakai: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: 'dibuatPada', updatedAt: 'diperbaruiPada' } }
);

module.exports = mongoose.model('WordPack', skemaPaketKata);
module.exports.JENIS = JENIS;
