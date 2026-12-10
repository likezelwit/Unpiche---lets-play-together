import { LABEL_PALET } from '@/engine/warna.js';
export const LABEL_OPSI = {
  ronde: 'Ronde',
  durasi: 'Durasi (detik)',
  durasiPetunjuk: 'Durasi petunjuk (dtk)',
  durasiVoting: 'Durasi voting (dtk)',
  durasiPeran: 'Durasi lihat kartu (dtk)',
  modePeran: 'Mode permainan',
  sebutan: 'Jumlah sebutan',
  kategori: 'Kategori',
  palet: 'Palet warna',
  penyusup: 'Penyusup',
  mrWhite: 'Mr. White',
  budget: 'Budget awal',
  tingkat: 'Tingkat kesulitan',
  putaran: 'Jumlah lap',
  kecepatan: 'Kecepatan arena',
  peta: 'Pilih map arena',
  tinggiBalok: 'Tinggi balok',
};
const LABEL_NILAI = {
  klasik: '🏟️ Klasik',
  labirin: '🧱 Labirin Kota',
  koloseum: '⚔️ Koloseum',
  pulau_es: '❄️ Pulau Es Licin',
  atur_peran: 'Atur Peranku',
  bangunan: 'Bangunan',
  fasilitas: 'Fasilitas',
  toko: 'Toko',
  semua: '🎲 Semua / Random',
  tongkrongan: '🍻 Tongkrongan',
  keluarga: '🏠 Keluarga',
  nostalgia: '📼 Nostalgia',
  umum: '✨ Umum',
  santai: '😌 Santai',
  normal: '⚡ Normal',
  rush: '🔥 Rush (Sulit)',
  cepat: '🚀 Cepat',
};
const huruf = (v) => (typeof v === 'string' ? v.charAt(0).toUpperCase() + v.slice(1) : v);
/** Tampilan nilai opsi pada tombol pilihan (palet memakai label khusus). */
export const tampilOpsi = (kunci, v) => (
  kunci === 'palet'
    ? LABEL_PALET[v] ?? v
    : kunci === 'tinggiBalok'
      ? `${v} Tingkat`
      : LABEL_NILAI[v] ?? huruf(v)
);
