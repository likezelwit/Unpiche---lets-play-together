// lib/konten.js — Konten bawaan (lokal) + penggabungan kata kustom pengguna.
import KONTEN from './data/konten.js';
import { acak } from './util.js';

const bersihkan = (teks, maks = 80) => String(teks ?? '')
  .replace(/[\u0000-\u001F\u007F]/g, '')
  .trim()
  .slice(0, maks);

function olahKataKustom(jenis, kataKustom, poolBawaan) {
  if (!Array.isArray(kataKustom) || kataKustom.length === 0) return [];
  const hasil = [];

  for (const raw of kataKustom.slice(0, 30)) {
    if (jenis === 'pasangan_kata') {
      if (raw && typeof raw === 'object') {
        const w = bersihkan(raw.kataWarga, 40);
        const p = bersihkan(raw.kataPenyusup, 40);
        if (w && p && w.toLowerCase() !== p.toLowerCase()) hasil.push({ kataWarga: w, kataPenyusup: p });
        continue;
      }
      const s = bersihkan(raw, 80);
      if (!s) continue;
      const bagian = s.split(/[|/,;-]+/).map((x) => bersihkan(x, 40)).filter(Boolean);
      if (bagian.length >= 2 && bagian[0].toLowerCase() !== bagian[1].toLowerCase()) {
        hasil.push({ kataWarga: bagian[0], kataPenyusup: bagian[1] });
      } else {
        const cadangan = poolBawaan[Math.floor(Math.random() * Math.max(1, poolBawaan.length))]?.kataPenyusup || 'Rahasia';
        const kataPenyusup = cadangan.toLowerCase() === s.toLowerCase() ? 'Rahasia' : cadangan;
        hasil.push({ kataWarga: s, kataPenyusup });
      }
    } else if (jenis === 'tabu') {
      if (raw && typeof raw === 'object') {
        const kata = bersihkan(raw.kata, 40);
        const terlarang = Array.isArray(raw.terlarang)
          ? raw.terlarang.map((x) => bersihkan(x, 30)).filter(Boolean).slice(0, 5)
          : [];
        if (kata) hasil.push({ kata, terlarang });
        continue;
      }
      const s = bersihkan(raw, 100);
      if (!s) continue;
      const bagian = s.split(/[|,;]+/).map((x) => bersihkan(x, 30)).filter(Boolean);
      if (bagian.length >= 1) {
        hasil.push({ kata: bagian[0], terlarang: bagian.slice(1, 6) });
      }
    } else {
      const s = typeof raw === 'object' ? bersihkan(raw?.teks || raw?.kata, 120) : bersihkan(raw, 120);
      if (!s) continue;
      if (jenis === 'jujur' || jenis === 'berani') {
        if (typeof raw === 'object' && raw.tipe && raw.tipe !== 'keduanya' && raw.tipe !== jenis) continue;
        if (s.toLowerCase().startsWith('jujur:') && jenis !== 'jujur') continue;
        if (s.toLowerCase().startsWith('berani:') && jenis !== 'berani') continue;
        const bersihPrompt = s.replace(/^(jujur|berani)\s*:\s*/i, '');
        if (bersihPrompt) hasil.push(bersihPrompt);
      } else {
        hasil.push(s);
      }
    }
  }
  return hasil;
}

export function ambilKonten(jenis, jumlah = 20, { kategori, kataKustom } = {}) {
  const grup = KONTEN[jenis] || {};
  const pakaimu = kategori && kategori !== 'semua' && kategori !== 'random' && grup[kategori] ? [kategori] : Object.keys(grup);
  const poolBawaan = pakaimu.flatMap((k) => grup[k] || []);
  const bawaanAcak = acak(poolBawaan);
  const kustomAcak = acak(olahKataKustom(jenis, kataKustom, poolBawaan));

  if (kustomAcak.length === 0) return bawaanAcak.slice(0, jumlah);
  // Untuk pasangan_kata pengambil membaca indeks [0]; untuk game lain (pop) pengambil membaca dari akhir array.
  const gabungan = jenis === 'pasangan_kata'
    ? [...kustomAcak, ...bawaanAcak]
    : [...bawaanAcak.slice(0, Math.max(0, jumlah - kustomAcak.length)), ...kustomAcak];
  return gabungan.slice(0, jumlah);
}

export const daftarKategori = (jenis) => Object.keys(KONTEN[jenis] || {});
export { KONTEN };
