// games/cocokkanWarna.js — Gaya Stroop: tekan warna TINTA tulisan, bukan arti katanya. Semua main bersamaan.
const { pilih, sisa } = require('../lib/util');

const WARNA = [
  { kunci: 'merah', nama: 'MERAH', hex: '#E53935' }, { kunci: 'biru', nama: 'BIRU', hex: '#1E88E5' },
  { kunci: 'hijau', nama: 'HIJAU', hex: '#43A047' }, { kunci: 'kuning', nama: 'KUNING', hex: '#FDD835' },
  { kunci: 'ungu', nama: 'UNGU', hex: '#8E24AA' }, { kunci: 'oranye', nama: 'ORANYE', hex: '#FB8C00' },
];

module.exports = {
  id: 'cocokkan_warna', nama: 'Cocokkan Warna', emoji: '🌈', warna: '#F06292',
  deskripsi: 'Tulisan warna sengaja dibuat menipu! Tekan warna TINTA-nya, bukan arti katanya. Secepat mungkin!',
  minPemain: 2, maksPemain: 12, opsi: { durasi: [20, 30, 45] }, bawaan: { durasi: 30 },

  buat(ctx) {
    const soal = [], idx = {}, kunciSampai = {};
    const s = { fase: 'main', berakhir: 0 };
    return {
      mulai() {
        for (let i = 0; i < 150; i++) {
          const kata = pilih(WARNA);
          const tinta = Math.random() < 0.25 ? kata : pilih(WARNA.filter((w) => w.kunci !== kata.kunci));
          soal.push({ kata: kata.nama, tinta: tinta.kunci, hex: tinta.hex });
        }
        const ms = ctx.pengaturan.durasi * 1000;
        s.berakhir = Date.now() + ms;
        ctx.timer(ms, () => { s.fase = 'selesai'; ctx.sinkron(); ctx.timer(3000, () => ctx.selesai()); });
      },
      tangani(id, aksi, data) {
        if (aksi !== 'jawab' || s.fase !== 'main' || (kunciSampai[id] || 0) > Date.now()) return;
        const q = soal[(idx[id] || 0) % soal.length];
        if (data.warna === q.tinta) ctx.tambahSkor(id, 1);
        else { if (ctx.skor(id) > 0) ctx.tambahSkor(id, -1); kunciSampai[id] = Date.now() + 700; }
        idx[id] = (idx[id] || 0) + 1;
      },
      lihat(id) {
        const q = soal[(idx[id] || 0) % soal.length];
        return {
          fase: s.fase, soal: { kata: q.kata, hex: q.hex }, warna: WARNA.map(({ kunci, nama, hex }) => ({ kunci, nama, hex })),
          sisaMs: sisa(s.berakhir), kunciMs: Math.max(0, (kunciSampai[id] || 0) - Date.now()),
        };
      },
    };
  },
};
