// engine/warna.js — Fungsi warna bersama (dipakai host, game online, dan mode 1 HP).
// Kemiripan diukur di ruang warna CIE-Lab (jarak ΔE) supaya sesuai dengan cara mata kita membedakan warna.

export const hexKeRgb = (hex) => {
  let h = String(hex).replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const rgbKeHex = ([r, g, b]) =>
  '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();
export const hexSah = (s) => typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s);

export function rgbKeLab([r, g, b]) {
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const Y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  const Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}

/** Jarak warna ΔE (makin kecil makin mirip). */
export function selisihWarna(hexA, hexB) {
  const a = rgbKeLab(hexKeRgb(hexA)), b = rgbKeLab(hexKeRgb(hexB));
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/**
 * Persen kemiripan 0–100. `skala` = ΔE saat kemiripan tepat 50%.
 * Foto kamera dipengaruhi cahaya, jadi lebih longgar (28). Meracik warna lewat slider lebih ketat (12).
 */
export function kemiripan(hexA, hexB, skala = 28) {
  if (!hexSah(hexA) || !hexSah(hexB)) return 0;
  const d = selisihWarna(hexA, hexB);
  return Math.max(0, Math.min(100, Math.round(100 / (1 + (d / skala) ** 2))));
}
export const SKALA_FOTO = 28;
export const SKALA_RACIK = 12;

export function hslKeHex(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbKeHex([f(0) * 255, f(8) * 255, f(4) * 255]);
}
export function hexKeHsl(hex) {
  const [r, g, b] = hexKeRgb(hex).map((v) => v / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
  let h = 0;
  if (d) {
    if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}

/** Warna acak yang enak dilihat & bisa diracik (tidak terlalu gelap/pudar). */
export function warnaAcak() {
  const h = Math.floor(Math.random() * 360), s = 45 + Math.floor(Math.random() * 51), l = 28 + Math.floor(Math.random() * 45);
  return hslKeHex(h, s, l);
}
export const warnaTeks = (hex) => { const [r, g, b] = hexKeRgb(hex); return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#1A1033' : '#FFFFFF'; };

/* ───────────── Palet "gacha" untuk Cocokkan Warna ───────────── */
const w = (nama, hex) => ({ nama, hex, teks: warnaTeks(hex) });
export const PALET = {
  klasik: ['Merah #E53935', 'Biru #1E88E5', 'Hijau #43A047', 'Kuning #FDD835', 'Ungu #8E24AA', 'Oranye #FB8C00', 'Pink #F06292', 'Cokelat #6D4C41', 'Hitam #212121', 'Putih #FAFAFA', 'Abu-abu #9E9E9E', 'Tosca #26C6DA'],
  gelato: ['Stroberi #F7A8B8', 'Vanila #F6E7B4', 'Pistachio #B5D99C', 'Cokelat Gelato #7B4B3A', 'Mangga #FFC857', 'Blueberry #8E9AE6', 'Mint #A8E6CF', 'Karamel #C68B59'],
  halloween: ['Labu #FF7518', 'Ungu Penyihir #5B2A86', 'Hitam Malam #1B1B1E', 'Hijau Racun #6BBF3A', 'Merah Darah #8B0000', 'Abu Kuburan #6E6E73', 'Putih Tulang #EFE6D2', 'Oranye Api #FF9F1C'],
  italia: ['Hijau Basil #2E7D32', 'Putih Mozzarella #F8F4E8', 'Merah Tomat #D32F2F', 'Kuning Pasta #F2C94C', 'Hijau Zaitun #708238', 'Terakota #C8643B', 'Merah Anggur #6D1F3B', 'Cokelat Espresso #6F4E37'],
  pantai: ['Pasir #E8D3A2', 'Biru Laut #1E90C8', 'Tosca Laguna #2CC3C3', 'Putih Kelapa #F5EFE6', 'Karang #FF7F6B', 'Hijau Palem #3E9B5C', 'Biru Langit #8FD3F4', 'Kuning Matahari #FFD54A'],
  musim_panas: ['Kuning Matahari #FFC93C', 'Merah Semangka #FF4D6D', 'Hijau Jeruk Nipis #B5E61D', 'Biru Langit Cerah #4FC3F7', 'Oranye Mangga #FFA62B', 'Hijau Rumput #4CAF50', 'Pink Es Krim #FF8FB1', 'Kuning Lemon #FFF176'],
  senja: ['Jingga Senja #FF8A3D', 'Ungu Senja #7B4B94', 'Pink Awan #F7A1C4', 'Biru Malam #26325B', 'Emas #F4B942', 'Magenta #C2185B', 'Lavender #A9A1E0', 'Merah Marun #6A1B3D'],
  samudra: ['Biru Laut Dalam #0B3C5D', 'Biru Karang #1D70A2', 'Tosca Samudra #2BB5B8', 'Putih Buih #DFF6F8', 'Pasir Dasar Laut #CDB98A', 'Ungu Ubur-ubur #8E6BBF', 'Hijau Rumput Laut #2E7D5B', 'Oranye Karang #FF7F50'],
  toko_permen: ['Pink Permen #FF77B7', 'Biru Kapas #7FD6FF', 'Hijau Apel #8BE04E', 'Kuning Lemon #FFEB3B', 'Ungu Anggur #A15CE0', 'Oranye Jeruk #FF9F43', 'Merah Stroberi #FF3B5C', 'Hijau Mint #7DF9C1'],
  arkade: ['Pink Neon #FF2ED1', 'Biru Neon #00E5FF', 'Hijau Neon #39FF14', 'Kuning Neon #FFF200', 'Ungu Piksel #7A2CFF', 'Merah Piksel #FF1744', 'Biru Layar #1A2A8A', 'Oranye Neon #FF6D00'],
  safari: ['Pasir Savana #D9B26F', 'Hijau Akasia #7A8F3A', 'Cokelat Tanah #8B5A2B', 'Kuning Singa #E0A526', 'Abu Gajah #8C8C8C', 'Oranye Senja Savana #E8731A', 'Putih Zebra #F3EFE0', 'Hijau Semak #4F6F2F'],
  musim_dingin: ['Putih Salju #F4F8FB', 'Biru Es #A8DDF0', 'Biru Beku #4F8FC0', 'Abu Awan #9AA5AE', 'Merah Syal #C62828', 'Hijau Cemara #1F5F4A', 'Perak #C9D1D9', 'Ungu Dingin #6C6FA8'],
  bunga_mekar: ['Merah Mawar #E91E63', 'Ungu Lavender #B39DDB', 'Kuning Bunga Matahari #FFC107', 'Merah Tulip #E53935', 'Hijau Daun #4CAF50', 'Pink Sakura #F8BBD0', 'Ungu Anggrek #9C27B0', 'Putih Daisy #FFFDE7'],
  monokrom: ['Hitam #111111', 'Abu Arang #444444', 'Abu Sedang #808080', 'Abu Muda #BDBDBD', 'Putih #F8F8F8'],
  natal: ['Merah Santa #C62828', 'Hijau Pinus #1B5E20', 'Emas #D4AF37', 'Putih Salju #F7FAFC', 'Perak #C0C0C0', 'Cokelat Kue Jahe #8D5524', 'Pink Permen Tongkat #FF6F91', 'Biru Lonceng #3F6FB5'],
};
export const LABEL_PALET = {
  klasik: 'Klasik', gelato: 'Gelato', halloween: 'Halloween', italia: 'Italia', pantai: 'Pantai', musim_panas: 'Musim Panas', senja: 'Senja',
  samudra: 'Samudra', toko_permen: 'Toko Permen', arkade: 'Arkade', safari: 'Safari', musim_dingin: 'Musim Dingin', bunga_mekar: 'Bunga Mekar',
  monokrom: 'Monokrom', natal: 'Natal',
};
/** Daftar warna {nama, hex, teks} untuk satu palet. */
export function warnaPalet(kunci) {
  return (PALET[kunci] || PALET.klasik).map((s) => { const i = s.lastIndexOf(' #'); return w(s.slice(0, i), s.slice(i + 1)); });
}
