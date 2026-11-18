// lib/konten.js — Konten bawaan (lokal). Tanpa database: semua kata/tantangan ada di data/konten.js
// BARU: kata yang pernah keluar DITANDAI (disimpan di HP) dan tidak akan keluar lagi selama masih ada cadangan,
// supaya permainan tidak membosankan karena kata berulang (mis. "Gitar" lalu "Ukulele" terus).
import KONTEN from './data/konten.js';
import { acak, normal } from './util.js';

const KUNCI_TERPAKAI = 'unpiche_kata_terpakai';
const MAKS_TERPAKAI = 600;
let terpakaiMemori = new Set(); // cadangan bila localStorage tidak ada (mis. saat uji otomatis)

/** Normalisasi satu item konten (string / pasangan array / objek) jadi kunci pembanding. */
const kunciItem = (x) => normal(typeof x === 'string' ? x : JSON.stringify(x));

/** Semua kata yang pernah keluar (di HP ini). */
export function kataTerpakai() {
  try {
    const mentah = JSON.parse(localStorage.getItem(KUNCI_TERPAKAI) || '[]');
    if (Array.isArray(mentah)) mentah.forEach((k) => terpakaiMemori.add(String(k)));
  } catch {}
  return terpakaiMemori;
}

/** Tandai kata (atau daftar kata) supaya tidak keluar lagi. */
export function tandaiKata(daftar) {
  const kumpul = kataTerpakai();
  (Array.isArray(daftar) ? daftar : [daftar]).forEach((x) => kumpul.add(kunciItem(x)));
  if (kumpul.size > MAKS_TERPAKAI) kumpul.clear(); // penuh → mulai siklus lagi
  try { localStorage.setItem(KUNCI_TERPAKAI, JSON.stringify([...kumpul])); } catch {}
}

export function hapusKataTerpakai() {
  terpakaiMemori = new Set();
  try { localStorage.removeItem(KUNCI_TERPAKAI); } catch {}
}

export function ambilKonten(jenis, jumlah = 20, { kategori, hindari } = {}) {
  const grup = KONTEN[jenis] || {};
  const kunci = kategori && grup[kategori] ? [kategori] : Object.keys(grup);
  const semua = kunci.flatMap((k) => grup[k]);
  // Hindari kata yang pernah keluar; kalau cadangan tidak cukup, pakai semuanya lagi
  if (hindari && hindari.size) {
    const segar = semua.filter((x) => !hindari.has(kunciItem(x)));
    if (segar.length >= Math.min(jumlah, 5)) return acak(segar).slice(0, jumlah);
  }
  return acak(semua).slice(0, jumlah);
}
export const daftarKategori = (jenis) => Object.keys(KONTEN[jenis] || {});
export { KONTEN };
