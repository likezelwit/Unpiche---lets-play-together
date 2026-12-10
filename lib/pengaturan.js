'use client';
// lib/pengaturan.js — Pengaturan global app: volume (master/sfx/voice/musik), tema, bahasa, izin.
// Tersimpan di localStorage, dengan subscribe supaya UI reaktif.

const KUNCI = 'unpiche_pengaturan';
export const PENGATURAN_BAWAAN = {
  masterVolume: 1, sfxVolume: 1, voiceVolume: 1, musikVolume: 0.6,
  musikAktif: true,
  haptikAktif: true,
  hematAnimasi: 'auto', // auto | hemat | penuh
  efekVisualAktif: true,
  bacakanPertanyaan: true,
  tema: 'ungu', // ungu | gelap | terang
  bahasa: 'id', // 22 bahasa (lihat lib/bahasa.js)
  // Izin status: 'belum' | 'diberikan' | 'ditolak' | 'tidakAda'
  izinKamera: 'belum', izinMikrofon: 'belum', izinSensor: 'diberikan', izinNotifikasi: 'belum',
  // Preferensi apakah fitur diizinkan oleh user di dalam Setting app
  izinkanKamera: true, izinkanMikrofon: true, izinkanSensor: true, izinkanNotifikasi: true,
  versi: 'v4.0.0',
};
const BAWAAN = PENGATURAN_BAWAAN;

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

// Helper volume & preferensi cepat
export const suaraAktif = () => (bacaPengaturan().masterVolume ?? 1) > 0;
export const haptikAktif = () => bacaPengaturan().haptikAktif !== false;
export const efekVisualAktif = () => bacaPengaturan().efekVisualAktif !== false;
export const bacakanPertanyaanAktif = () => bacaPengaturan().bacakanPertanyaan !== false;
export const volumeSfx = () => (bacaPengaturan().masterVolume ?? 1) * (bacaPengaturan().sfxVolume ?? 1);
export const volumeVoice = () => (bacaPengaturan().masterVolume ?? 1) * (bacaPengaturan().voiceVolume ?? 1);
export const volumeMusik = () => (bacaPengaturan().musikAktif === false ? 0 : (bacaPengaturan().masterVolume ?? 1) * (bacaPengaturan().musikVolume ?? 0.6));

// Tema → warna latar utama (dipakai Layar global).
export const WARNA_TEMA = {
  ungu: { latar: '#F4F7FC', aksen: '#2563EB', teks: '#0F172A', kartu: '#FFFFFF', batas: '#E2E8F0' },
  gelap: { latar: '#0F172A', aksen: '#3B82F6', teks: '#F8FAFC', kartu: '#1E293B', batas: '#334155' },
  terang: { latar: '#FFFFFF', aksen: '#2563EB', teks: '#0F172A', kartu: '#F8FAFC', batas: '#E2E8F0' },
};
