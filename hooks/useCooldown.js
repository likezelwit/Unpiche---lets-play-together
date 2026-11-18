'use client';
// hooks/useCooldown.js — Cooldown 0,5 detik untuk SETIAP tombol (permintaan revisi):
// sesudah ditekan, tombol terkunci sebentar supaya tidak ketuk ganda / dobel aksi.
import { useCallback, useRef, useState } from 'react';
import { DURASI_COOLDOWN } from '@/lib/efek';

export function useCooldown(ms = DURASI_COOLDOWN) {
  const [dingin, setDingin] = useState(false);
  const sampai = useRef(0);
  const waktu = useRef(null);
  const jalankan = useCallback((fn) => {
    if (Date.now() < sampai.current) return;
    sampai.current = Date.now() + ms;
    setDingin(true);
    clearTimeout(waktu.current);
    waktu.current = setTimeout(() => setDingin(false), ms);
    return fn?.();
  }, [ms]);
  const bungkus = useCallback((fn) => (e) => jalankan(() => fn?.(e)), [jalankan]);
  return { dingin, jalankan, bungkus };
}
