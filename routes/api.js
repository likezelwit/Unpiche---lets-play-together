// routes/api.js — Endpoint REST
const express = require('express');
const mongoose = require('mongoose');

module.exports = function buatRouterApi({ GAME, konten, ambilRoom, buatRoomBaru, tampilanRoom }) {
  const r = express.Router();
  const mongoSiap = () => mongoose.connection.readyState === 1;
  const butuhMongo = (_req, res, next) =>
    mongoSiap() ? next() : res.status(503).json({ pesan: 'Database belum tersedia. Fitur ini butuh MongoDB.' });

  r.get('/kesehatan', (_req, res) => res.json({ ok: true, mongo: mongoSiap(), waktu: Date.now() }));

  // Daftar game + metadata (nama, emoji, opsi pengaturan, jumlah pemain)
  r.get('/game', (_req, res) => res.json(GAME.meta()));

  // Room
  r.post('/room', async (req, res) => {
    try {
      const { idPemain, nama, avatar, mode } = req.body;
      if (!idPemain || !nama || String(nama).trim().length < 2) {
        return res.status(400).json({ pesan: 'Nama (min. 2 huruf) dan idPemain wajib diisi.' });
      }
      const room = await buatRoomBaru({ idPemain, nama: String(nama).trim().slice(0, 16), avatar, mode });
      res.status(201).json({ kode: room.kode, room: tampilanRoom(room) });
    } catch (e) { res.status(500).json({ pesan: e.message }); }
  });

  r.get('/room/:kode', async (req, res) => {
    const room = await ambilRoom(req.params.kode.toUpperCase());
    if (!room) return res.status(404).json({ pesan: 'Room tidak ditemukan.' });
    res.json(tampilanRoom(room));
  });

  // Word engine: /api/kata?jenis=kata_dahi&kategori=hewan&jumlah=20
  r.get('/kata', async (req, res) => {
    try {
      const { jenis = 'kata_dahi', kategori, jumlah = 20 } = req.query;
      const item = await konten.ambil(jenis, Math.min(Number(jumlah) || 20, 100), { kategori });
      if (!item.length) return res.status(404).json({ pesan: 'Konten tidak ditemukan.' });
      res.json({ jenis, kategori: kategori || null, item });
    } catch (e) { res.status(500).json({ pesan: e.message }); }
  });

  r.get('/kategori/:jenis', (req, res) => res.json(konten.daftarKategori(req.params.jenis)));

  // Paket kata (butuh MongoDB)
  r.get('/paket-kata', butuhMongo, async (req, res) => {
    const filter = { publik: true };
    if (req.query.jenis) filter.jenis = req.query.jenis;
    res.json(await require('../models/WordPack').find(filter).select('-item').limit(100).lean());
  });
  r.post('/paket-kata', butuhMongo, async (req, res) => {
    try {
      const { nama, jenis, kategori, item, idPembuat, publik } = req.body;
      if (!idPembuat) return res.status(400).json({ pesan: 'idPembuat wajib diisi.' });
      res.status(201).json(await require('../models/WordPack').create({ nama, jenis, kategori, item, idPembuat, publik }));
    } catch (e) { res.status(400).json({ pesan: e.message }); }
  });
  r.put('/paket-kata/:id', butuhMongo, async (req, res) => {
    const { idPembuat, nama, item, publik } = req.body;
    const paket = await require('../models/WordPack').findOneAndUpdate({ _id: req.params.id, idPembuat }, { nama, item, publik }, { new: true });
    paket ? res.json(paket) : res.status(404).json({ pesan: 'Paket tidak ditemukan atau bukan milikmu.' });
  });
  r.delete('/paket-kata/:id', butuhMongo, async (req, res) => {
    const hasil = await require('../models/WordPack').deleteOne({ _id: req.params.id, idPembuat: req.query.idPembuat });
    hasil.deletedCount ? res.json({ ok: true }) : res.status(404).json({ pesan: 'Paket tidak ditemukan atau bukan milikmu.' });
  });

  // Pengguna & riwayat (butuh MongoDB)
  r.get('/pengguna/:idPerangkat', butuhMongo, async (req, res) => {
    const u = await require('../models/User').findOne({ idPerangkat: req.params.idPerangkat }).lean();
    u ? res.json(u) : res.status(404).json({ pesan: 'Pengguna belum ada.' });
  });
  r.put('/pengguna/:idPerangkat', butuhMongo, async (req, res) => {
    const { namaPanggilan, avatar } = req.body;
    const u = await require('../models/User').findOneAndUpdate(
      { idPerangkat: req.params.idPerangkat },
      { $set: { namaPanggilan, ...(avatar && { avatar }) } },
      { upsert: true, new: true, runValidators: true }
    );
    res.json(u);
  });
  r.get('/riwayat/:idPerangkat', butuhMongo, async (req, res) => {
    res.json(await require('../models/Room').find({ 'pemain.idPemain': req.params.idPerangkat }).sort({ dibuatPada: -1 }).limit(20).lean());
  });

  return r;
};
