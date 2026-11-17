// games/index.js — Registri semua game. Tambah game baru = buat file modul + daftarkan di sini.
const daftar = [
  require('./penyusup'), require('./dahiKata'), require('./tabu'), require('./bomChaos'), require('./bomEstafet'),
  require('./cariBarang'), require('./cariWarna'), require('./sebutTiga'), require('./suaraTerbalik'),
  require('./tebakAngka'), require('./cocokkanWarna'), require('./jujurBerani'), require('./memori'), require('./campur'),
];
const peta = new Map(daftar.map((g) => [g.id, g]));

module.exports = {
  semua: () => daftar,
  ambil: (id) => peta.get(id),
  // Metadata untuk klien (tanpa fungsi `buat`)
  meta: () => daftar.map(({ buat, ...m }) => m),
};
