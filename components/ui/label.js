import { LABEL_PALET } from '@/engine/warna.js';
export const LABEL_OPSI = {
  ronde: 'Ronde', durasi: 'Durasi (detik)', kategori: 'Kategori', palet: 'Palet warna',
  penyusup: 'Penyusup', mrWhite: 'Mr. White', jumlah: 'Jumlah disebut',
  waktuPetunjuk: 'Waktu petunjuk/orang', waktuVote: 'Waktu voting', otomatis: 'Bagi peran otomatis',
};
const huruf = (v) => (typeof v === 'string' ? v.charAt(0).toUpperCase() + v.slice(1) : v);
/** Tampilan nilai opsi pada tombol pilihan (palet & durasi memakai label khusus). */
export const tampilOpsi = (kunci, v) => {
  if (kunci === 'palet') return LABEL_PALET[v] ?? v;
  if ((kunci === 'durasi' || kunci === 'waktuPetunjuk' || kunci === 'waktuVote') && typeof v === 'number') {
    return v % 60 === 0 && v >= 60 ? `${v / 60} mnt` : `${v} dtk`;
  }
  return huruf(v);
};
