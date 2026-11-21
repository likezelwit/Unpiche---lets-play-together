'use client';
// lib/memories.js — Card Memories: menyimpan hasil foto & riwayat pertandingan di localStorage.
import { useEffect, useState } from 'react';
import { bersihTeks, fotoDataUrlSah } from './validasi.js';

const KUNCI = 'unpiche_memories_v1';
const MAKS_ITEM = 36;
const pendengar = new Set();

function amanBaca() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = JSON.parse(localStorage.getItem(KUNCI) || '[]');
    return Array.isArray(raw)
      ? raw.filter((m) => m && typeof m === 'object' && (m.tipe !== 'foto' || Boolean(fotoDataUrlSah(m.foto, 200000))))
      : [];
  } catch {
    return [];
  }
}

function amanTulis(daftar) {
  if (typeof window === 'undefined') return daftar;
  let list = daftar.slice(0, MAKS_ITEM);
  // Pangkas item terlama bila mendekati batas kuota localStorage
  while (list.length > 0) {
    try {
      localStorage.setItem(KUNCI, JSON.stringify(list));
      break;
    } catch {
      list = list.slice(0, Math.max(0, list.length - 3));
      if (list.length === 0) {
        try { localStorage.removeItem(KUNCI); } catch {}
        break;
      }
    }
  }
  pendengar.forEach((fn) => fn(list));
  return list;
}

export function bacaMemories() {
  return amanBaca();
}

export function simpanFotoMemory({ id, gameId = 'foto', gameNama, pemainNama, avatar = '📸', target, foto, hex = null, nilai = null, mode = 'offline' }) {
  const fotoBersih = fotoDataUrlSah(foto, 200000);
  if (!fotoBersih) return;
  const sekarang = amanBaca();
  const kunciId = id || `${gameId}_${pemainNama}_${target}_${Math.floor(Date.now() / 4000)}`;
  if (sekarang.some((m) => m.id === kunciId)) return;
  const item = {
    id: kunciId,
    tipe: 'foto',
    t: Date.now(),
    mode,
    gameId,
    gameNama: bersihTeks(gameNama || 'Foto', 40),
    pemainNama: bersihTeks(pemainNama || 'Pemain', 20),
    avatar: bersihTeks(avatar, 16) || '📸',
    target: bersihTeks(target || '', 80),
    foto: fotoBersih,
    hex,
    nilai,
  };
  amanTulis([item, ...sekarang]);
}

export function simpanMatchMemory({ id, gameId, gameNama, warna = '#FFE14D', ringkasan = '', papan = [], mode = 'offline' }) {
  if (!gameNama) return;
  const sekarang = amanBaca();
  const kunciId = id || `match_${gameId}_${Math.floor(Date.now() / 5000)}`;
  if (sekarang.some((m) => m.id === kunciId)) return;
  const urut = [...papan].sort((a, b) => (b.skor ?? 0) - (a.skor ?? 0)).slice(0, 6);
  const item = {
    id: kunciId,
    tipe: 'pertandingan',
    t: Date.now(),
    mode,
    gameId,
    gameNama,
    warna,
    ringkasan,
    pemenang: urut[0] ? { nama: urut[0].nama || 'Pemain', avatar: urut[0].avatar || '🏆', skor: urut[0].skor ?? 0 } : null,
    papan: urut.map((p) => ({ nama: p.nama || 'Pemain', avatar: p.avatar || '😎', skor: p.skor ?? 0 })),
  };
  amanTulis([item, ...sekarang]);
}

export function hapusMemory(id) {
  const baru = amanBaca().filter((m) => m.id !== id);
  amanTulis(baru);
}

export function bersihkanMemories() {
  amanTulis([]);
}

export function useMemories() {
  const [daftar, setDaftar] = useState([]);
  useEffect(() => {
    setDaftar(amanBaca());
    const fn = (v) => setDaftar([...v]);
    pendengar.add(fn);
    return () => pendengar.delete(fn);
  }, []);
  return daftar;
}
