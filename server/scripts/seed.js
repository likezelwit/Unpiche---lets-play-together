// scripts/seed.js — Isi MongoDB dengan konten bawaan. Jalankan: npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const WordPack = require('../models/WordPack');
const KONTEN = require('../data/konten');

(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/unpiche', { serverSelectionTimeoutMS: 4000 });
  await WordPack.deleteMany({ idPembuat: null });
  const dokumen = [];
  for (const [jenis, kategori] of Object.entries(KONTEN)) {
    for (const [namaKategori, item] of Object.entries(kategori)) {
      dokumen.push({ nama: `${jenis} — ${namaKategori}`, jenis, kategori: namaKategori, item });
    }
  }
  await WordPack.insertMany(dokumen);
  console.log(`✅ ${dokumen.length} paket konten dimasukkan`);
  await mongoose.disconnect();
})().catch((e) => { console.error('❌ Gagal seed:', e.message); process.exit(1); });
