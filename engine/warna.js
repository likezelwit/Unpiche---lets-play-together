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
