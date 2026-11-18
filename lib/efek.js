'use client';
// lib/efek.js — Getar, nada, dan durasi cooldown tombol.
// Cooldown DIPERBAIKI 0,5 detik untuk semua tombol (permintaan revisi), bukan lagi mengikuti kecepatan HP/koneksi.

export const getar = (pola) => { try { navigator.vibrate?.(pola); } catch {} };

let audio = null;
export function nada(frek = 660, ms = 140, tipe = 'sine', vol = 0.25) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume?.();
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = tipe; o.frequency.value = frek;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + ms / 1000 + 0.02);
  } catch {}
}
export const nadaMenang = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => nada(f, 180, 'triangle', 0.22), i * 110));

/** Suara "tik" pendek untuk bom (tik… tik… tik). Makin dekat ledakan, makin tinggi nadanya. */
export const nadaTik = (tinggi = false) => nada(tinggi ? 900 : 650, 45, 'square', 0.12);

/* ───────────── Cooldown tombol (tetap 0,5 detik) ───────────── */
export const DURASI_COOLDOWN = 500;
export function infoKecepatan() { return { durasi: DURASI_COOLDOWN, lambat: false }; }
