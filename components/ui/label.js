import { LABEL_PALET } from '@/engine/warna.js';
export const LABEL_OPSI = { mode: 'Mode', ronde: 'Ronde', durasi: 'Durasi (detik)', kategori: 'Kategori', palet: 'Palet warna', penyusup: 'Dalang', mrWhite: 'Mr. White', durasiPetunjuk: 'Waktu petunjuk', durasiVoting: 'Waktu voting', durasiPeran: 'Waktu lihat peran', sebutan: 'Jumlah sebutan' };
const huruf = (v) => (typeof v === 'string' ? v.charAt(0).toUpperCase() + v.slice(1) : v);
/** Tampilan nilai opsi pada tombol pilihan (palet memakai label khusus). */
export const tampilOpsi = (kunci, v) => {
  if (kunci === 'palet') return LABEL_PALET[v] ?? v;
  if (kunci === 'mode') return v === 'aturPeranku' ? 'Atur peranku' : 'Klasik';
  return huruf(v);
};
