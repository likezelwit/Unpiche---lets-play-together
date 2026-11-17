// models/User.js — Pengguna ringan: cukup nama panggilan + ID perangkat (tanpa email/password)
const mongoose = require('mongoose');

const skemaUser = new mongoose.Schema(
  {
    idPerangkat: { type: String, required: true, unique: true, index: true }, // UUID dari localStorage klien
    namaPanggilan: { type: String, required: true, trim: true, minlength: 2, maxlength: 16 },
    avatar: { type: String, default: '😎' },
    statistik: {
      totalMain: { type: Number, default: 0 },
      totalMenang: { type: Number, default: 0 },
      menangPerMode: { type: mongoose.Schema.Types.Mixed, default: {} }, // { penyusup: 3, tabu: 1, ... }
    },
    terakhirAktif: { type: Date, default: Date.now },
  },
  { timestamps: { createdAt: 'dibuatPada', updatedAt: 'diperbaruiPada' }, minimize: false }
);

module.exports = mongoose.model('User', skemaUser);
