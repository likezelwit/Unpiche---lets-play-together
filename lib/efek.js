'use client';
// lib/efek.js — Getar, nada, dan pengukur kecepatan perangkat/koneksi untuk durasi loading adaptif.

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

/* ───────────── Kecepatan perangkat & koneksi ─────────────
   Loading tiap tindakan: HP/koneksi cepat → ±0,5 detik, lambat → lebih lama (sampai ±3,5 detik). */
let skorHP = null;
function ukurHP() {
  if (skorHP !== null) return skorHP;
  try {
    const t0 = performance.now(); let x = 0;
    for (let i = 0; i < 2_500_000; i++) x += Math.sqrt(i);
    const ms = performance.now() - t0 + (x < 0 ? 1 : 0);
    skorHP = ms < 15 ? 0 : ms < 40 ? 250 : ms < 90 ? 700 : 1400;
    const mem = navigator.deviceMemory; if (mem && mem <= 2) skorHP += 400;
    if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) skorHP += 300;
  } catch { skorHP = 0; }
  return skorHP;
}
let tambahanLambat = 0; // bertambah bila terdeteksi frame lambat saat berjalan
export function catatFrameLambat() { tambahanLambat = Math.min(1200, tambahanLambat + 150); }

export function infoKecepatan() {
  let jaringan = 0, lambat = false;
  try {
    const c = navigator.connection;
    if (c) {
      const t = c.effectiveType;
      jaringan = t === 'slow-2g' || t === '2g' ? 1800 : t === '3g' ? 800 : 0;
      if (c.saveData) jaringan += 300;
      if (c.rtt && c.rtt > 600) jaringan += 400;
    }
  } catch {}
  const hp = ukurHP();
  const durasi = Math.max(500, Math.min(3500, 500 + hp + jaringan + tambahanLambat));
  lambat = durasi > 1200;
  return { durasi, lambat };
}
