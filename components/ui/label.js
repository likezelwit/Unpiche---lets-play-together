import { LABEL_PALET } from '@/engine/warna.js';
export const LABEL_OPSI = { ronde: 'Ronde', durasi: 'Durasi (detik)', kategori: 'Kategori', palet: 'Palet warna', penyusup: 'Penyusup', mrWhite: 'Mr. White' };
const huruf = (v) => (typeof v === 'string' ? v.charAt(0).toUpperCase() + v.slice(1) : v);
/** Tampilan nilai opsi pada tombol pilihan (palet memakai label khusus). */
export const tampilOpsi = (kunci, v) => (kunci === 'palet' ? LABEL_PALET[v] ?? v : huruf(v));
