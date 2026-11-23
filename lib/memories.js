'use client';
// lib/memories.js — Card Memories: menyimpan hasil foto & gambar permainan di localStorage (tanpa hasil pertandingan).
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
      ? raw.filter((m) => m && typeof m === 'object' && m.tipe === 'foto' && Boolean(fotoDataUrlSah(m.foto, 200000)))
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

export function simpanFotoMemory({ id, gameId = 'foto', gameNama, pemainNama, avatar = '📸', target, foto, hex = null, nilai = null, border = 'klasik', mode = 'offline' }) {
  const fotoBersih = fotoDataUrlSah(foto, 200000);
  if (!fotoBersih) return;
  const sekarang = amanBaca();
  const kunciId = id || `${gameId}_${pemainNama}_${target}_${Math.floor(Date.now() / 4000)}`;
  const idxAda = sekarang.findIndex((m) => m.id === kunciId);
  if (idxAda !== -1) {
    if (nilai != null && sekarang[idxAda].nilai !== nilai) {
      const diperbarui = [...sekarang];
      diperbarui[idxAda] = { ...diperbarui[idxAda], nilai };
      amanTulis(diperbarui);
    }
    return;
  }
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
    border: bersihTeks(border || 'klasik', 20) || 'klasik',
  };
  amanTulis([item, ...sekarang]);
}

export function perbaruiNilaiMemory(id, nilai) {
  if (!id || nilai == null) return;
  const sekarang = amanBaca();
  const idx = sekarang.findIndex((m) => m.id === id);
  if (idx === -1 || sekarang[idx].nilai === nilai) return;
  const diperbarui = [...sekarang];
  diperbarui[idx] = { ...diperbarui[idx], nilai };
  amanTulis(diperbarui);
}

export function perbaruiBorderMemory(id, border) {
  if (!id || !border) return;
  const sekarang = amanBaca();
  const idx = sekarang.findIndex((m) => m.id === id);
  if (idx === -1) return;
  const borderBersih = bersihTeks(border, 20) || 'klasik';
  if (sekarang[idx].border === borderBersih) return;
  const diperbarui = [...sekarang];
  diperbarui[idx] = { ...diperbarui[idx], border: borderBersih };
  amanTulis(diperbarui);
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
