// lib/konten.js — Konten bawaan (lokal). Tanpa database: semua kata/tantangan ada di data/konten.js
import KONTEN from './data/konten.js';
import { acak } from './util.js';

export function ambilKonten(jenis, jumlah = 20, { kategori } = {}) {
  const grup = KONTEN[jenis] || {};
  const kunci = kategori && grup[kategori] ? [kategori] : Object.keys(grup);
  return acak(kunci.flatMap((k) => grup[k])).slice(0, jumlah);
}
export const daftarKategori = (jenis) => Object.keys(KONTEN[jenis] || {});
export { KONTEN };
