// ============================================================
// Model: WordPack (skema MongoDB/Mongoose)
// Bank kata & tantangan untuk ketiga mode, dikelompokkan per kategori.
// Mendukung custom word pack buatan pengguna (butuh moderasi admin).
// ============================================================
const mongoose = require('mongoose');

// Pasangan kata mirip untuk mode "Siapa Penyusup?" (Warga vs Penyusup)
const skemaPasanganMirip = new mongoose.Schema({
  kataWarga: { type: String, required: true },      // contoh: "Pisang"
  kataPenyusup: { type: String, required: true },   // contoh: "Mangga"
});

const skemaWordPack = new mongoose.Schema(
  {
    nama: { type: String, required: true },              // contoh: "Buah-buahan"
    kategori: { type: String, required: true, lowercase: true, index: true },

    emoji: { type: String, default: '📦' },

    // ---- Untuk Mode Dahi Kata (kata tunggal yang harus ditebak) ----
    kataDahi: [{ type: String }], // contoh: ["Kulkas", "Sepatu Boling", "Sate Ayam"]

    // ---- Untuk Mode Siapa Penyusup? (pasangan kata SANGAT mirip) ----
    pasanganPenyusup: [skemaPasanganMirip],

    // ---- Untuk Mode Bom Chaos (tantangan konyol / pertanyaan cepat) ----
    tantanganBom: [{ type: String }], // contoh: ["Tiru suara ayam!", "Sebut 3 merek mie instan!"]

    // Pengaturan gameplay per pack (opsional, menimpa default room)
    pengaturan: {
      durasiDetik: { type: Number, default: 60 },
      tingkatKesulitan: { type: String, enum: ['mudah', 'sedang', 'sulit'], default: 'mudah' },
    },

    // Status kustomisasi
    sumber: { type: String, enum: ['bawaan', 'custom'], default: 'bawaan' },
    dibuatOleh: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    disetujui: { type: Boolean, default: true }, // pack custom perlu moderasi

    totalDipakai: { type: Number, default: 0 },
  },
  { timestamps: true }
);

skemaWordPack.index({ kategori: 1, disetujui: 1 });

module.exports = mongoose.model('WordPack', skemaWordPack);
