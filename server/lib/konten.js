// lib/konten.js — Word/Tantangan Engine: ambil dari MongoDB (WordPack), cadangan ke data lokal
const mongoose = require('mongoose');
const KONTEN = require('../data/konten');
const { acak } = require('./util');

async function ambil(jenis, jumlah = 20, { kategori } = {}) {
  let semua = [];
  if (mongoose.connection.readyState === 1) {
    const WordPack = require('../models/WordPack');
    const filter = { jenis, publik: true };
    if (kategori) filter.kategori = kategori;
    const paket = await WordPack.find(filter).lean();
    semua = paket.flatMap((p) => p.item);
  }
  if (!semua.length) {
    const grup = KONTEN[jenis] || {};
    const kunci = kategori && grup[kategori] ? [kategori] : Object.keys(grup);
    semua = kunci.flatMap((k) => grup[k]);
  }
  return acak(semua).slice(0, jumlah);
}

const daftarKategori = (jenis) => Object.keys(KONTEN[jenis] || {});

module.exports = { ambil, daftarKategori, KONTEN };
