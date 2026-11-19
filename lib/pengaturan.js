'use client';
// lib/pengaturan.js — Pengaturan global app: volume (master/sfx/voice/musik), tema, bahasa, izin.
// Tersimpan di localStorage, dengan subscribe supaya UI reaktif.

const KUNCI = 'unpiche_pengaturan';
const BAWAAN = {
  masterVolume: 1, sfxVolume: 1, voiceVolume: 1, musikVolume: 0.6,
  tema: 'ungu', // ungu | gelap | terang
  bahasa: 'id', // id | en
  // Izin (cache status — sumber kebenaran tetap browser): 'belum' | 'diberikan' | 'ditolak' | 'tidakAda'
  izinKamera: 'belum', izinMikrofon: 'belum', izinSensor: 'belum', izinNotifikasi: 'belum',
  versi: 'v4.0.0',
};

const pendengar = new Set();
let cache = null;

export function bacaPengaturan() {
  if (cache) return cache;
  try {
    const s = JSON.parse(localStorage.getItem(KUNCI) || '{}');
    cache = { ...BAWAAN, ...s };
  } catch { cache = { ...BAWAAN }; }
  return cache;
}

export function tulisPengaturan(perubahan) {
  const baru = { ...bacaPengaturan(), ...perubahan };
  cache = baru;
  try { localStorage.setItem(KUNCI, JSON.stringify(baru)); } catch {}
  pendengar.forEach((fn) => fn(baru));
  return baru;
}

export function langgananPengaturan(fn) {
  pendengar.add(fn);
  fn(bacaPengaturan());
  return () => pendengar.delete(fn);
}

// Helper: apakah suara diperbolehkan (master > 0)?
export const suaraAktif = () => (bacaPengaturan().masterVolume ?? 1) > 0;

// Tema → warna latar utama (dipakai Layar global).
export const WARNA_TEMA = {
  ungu: { latar: '#FFF8E7', aksen: '#5B2EFF', teks: '#1A1033' },
  gelap: { latar: '#1A1033', aksen: '#5B2EFF', teks: '#FFF8E7' },
  terang: { latar: '#FFFFFF', aksen: '#5B2EFF', teks: '#1A1033' },
};
