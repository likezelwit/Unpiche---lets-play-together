'use client';
// lib/profil.js — Penyimpanan & langganan profil pemain UnpicHe (dipakai di Tab Profil, Mabar Online, dan Lobi).
import { useEffect, useState } from 'react';
import { bersihTeks, fotoDataUrlSah } from './validasi.js';

const KUNCI_PROFIL = 'unpiche_profil_v1';
const KUNCI_NAMA_LAMA = 'unpiche_nama';

export const AVATAR_PILIHAN = [
  '😎', '🤠', '🥳', '🤪', '😈', '🐱', '🦊', '🐸', '🐼', '👽',
  '🤖', '🦄', '🐯', '🐵', '🦁', '🐙', '🐧', '🦖', '🍉', '🌵',
];

export const WARNA_BANNER_PROFIL = [
  { id: '#2563EB', nama: 'Biru' },
  { id: '#EF4444', nama: 'Merah' },
  { id: '#F59E0B', nama: 'Kuning' },
  { id: '#10B981', nama: 'Hijau' },
  { id: '#7C3AED', nama: 'Ungu' },
  { id: '#0F172A', nama: 'Gelap' },
];

export const GAYA_MAIN_PILIHAN = [
  'Santai',
  'Kompetitif',
  'Tukang Tebak',
  'Raja Impostor',
  'Seniman Kanvas',
  'Si Paling Cepat',
];

const PROFIL_BAWAAN = {
  nama: '',
  avatar: '😎',
  foto: '',
  bio: '',
  gayaMain: 'Santai',
  warnaBanner: '#2563EB',
  gameFavorit: 'cari_barang',
};

const pendengar = new Set();
let cache = null;

function sanitasiProfil(raw, fallbackNama = '') {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const nama = bersihTeks(obj.nama ?? fallbackNama, 16);
  const avatarRaw = bersihTeks(obj.avatar, 16);
  const avatar = AVATAR_PILIHAN.includes(avatarRaw) ? avatarRaw : (avatarRaw || '😎');
  const foto = fotoDataUrlSah(obj.foto, 120000) || '';
  const bio = bersihTeks(obj.bio, 120);
  const gayaMain = GAYA_MAIN_PILIHAN.includes(obj.gayaMain) ? obj.gayaMain : 'Santai';
  const warnaBanner = WARNA_BANNER_PROFIL.some((w) => w.id === obj.warnaBanner) ? obj.warnaBanner : '#2563EB';
  const gameFavorit = bersihTeks(obj.gameFavorit, 40) || 'cari_barang';
  return { nama, avatar, foto, bio, gayaMain, warnaBanner, gameFavorit };
}

export function bacaProfil() {
  if (cache) return cache;
  if (typeof window === 'undefined') return { ...PROFIL_BAWAAN };
  try {
    const namaLama = localStorage.getItem(KUNCI_NAMA_LAMA) || '';
    const raw = JSON.parse(localStorage.getItem(KUNCI_PROFIL) || 'null');
    cache = sanitasiProfil(raw, namaLama);
  } catch {
    cache = { ...PROFIL_BAWAAN };
  }
  return cache;
}

export function tulisProfil(perubahan) {
  const saatIni = bacaProfil();
  const baru = sanitasiProfil({ ...saatIni, ...perubahan }, saatIni.nama);
  cache = baru;
  try {
    localStorage.setItem(KUNCI_PROFIL, JSON.stringify(baru));
    if (baru.nama) localStorage.setItem(KUNCI_NAMA_LAMA, baru.nama);
    else localStorage.removeItem(KUNCI_NAMA_LAMA);
  } catch {}
  pendengar.forEach((fn) => fn(baru));
  return baru;
}

export function langgananProfil(fn) {
  pendengar.add(fn);
  fn(bacaProfil());
  return () => pendengar.delete(fn);
}

export function useProfil() {
  const [profil, setProfil] = useState(PROFIL_BAWAAN);
  useEffect(() => {
    setProfil(bacaProfil());
    return langgananProfil(setProfil);
  }, []);
  return [profil, tulisProfil];
}
