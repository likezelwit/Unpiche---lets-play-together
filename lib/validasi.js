// lib/validasi.js — Helper validasi & sanitasi input untuk keamanan sisi klien & engine.

const RE_KODE_ROOM = /^[A-Z0-9]{4,8}$/;
const RE_UID = /^[A-Za-z0-9_-]{4,128}$/;
// Hanya izinkan gambar raster base64 (tolak SVG/HTML/javascript: URI).
const RE_DATA_IMAGE_RASTER = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i;
const RE_CTRL = /[\u0000-\u001F\u007F]/g;
const RE_CTRL_KEEP_NL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function normalisasiKode(kode) {
  return String(kode || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
}

export function kodeRoomSah(kode) {
  return typeof kode === 'string' && RE_KODE_ROOM.test(kode);
}

export function uidSah(uid) {
  return typeof uid === 'string' && RE_UID.test(uid);
}

export function bersihTeks(teks, maks = 200, izinkanBarisBaru = false) {
  const s = String(teks || '').replace(izinkanBarisBaru ? RE_CTRL_KEEP_NL : RE_CTRL, '');
  return s.trim().slice(0, maks);
}

export function fotoDataUrlSah(foto, maksLen = 90000) {
  if (typeof foto !== 'string') return null;
  if (foto.length > maksLen) return null;
  return RE_DATA_IMAGE_RASTER.test(foto) ? foto : null;
}
