'use client';
// lib/efek.js — Getar, nada, TTS (bacakan), dan pengukur kecepatan perangkat/koneksi.
//
// Volume global (master/sfx/voice) dibaca dari lib/pengaturan.js lewat getarVolume(). Fungsi nada/tts otomatis
// mengalikan vol dengan master*sfx (nada) atau master*voice (tts).

import { bacaPengaturan } from './pengaturan.js';

export const getar = (pola) => { try { navigator.vibrate?.(pola); } catch {} };

let audio = null;
function ctxAudio() {
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  audio.resume?.();
  return audio;
}
function nadaPure(frek = 660, ms = 140, tipe = 'sine', vol = 0.25) {
  try {
    const a = ctxAudio(); const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = tipe; o.frequency.value = frek;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + ms / 1000 + 0.02);
  } catch {}
}
// `nada` sadar volume: dikalikan master*sfx dari pengaturan.
export function nada(frek = 660, ms = 140, tipe = 'sine', vol = 0.25) {
  const p = bacaPengaturan();
  const v = Math.max(0, Math.min(1, (p.masterVolume ?? 1) * (p.sfxVolume ?? 1) * (vol ?? 0.25)));
  nadaPure(frek, ms, tipe, v);
}
export const nadaMenang = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => nada(f, 180, 'triangle', 0.22), i * 110));

/* ───────────── Getaran & suara detik terakhir timer ─────────────
   Dipakai BarWaktu saat sisa ≤ 3 detik. Pola getar makin cepat ke arah nol. */
export function getarDetikTerakhir(sisaMs) {
  const d = Math.ceil(sisaMs / 1000);
  if (d <= 0 || d > 3) return;
  try { navigator.vibrate?.(d === 3 ? 30 : d === 2 ? 50 : [40, 30, 80]); } catch {}
}

/* ───────────── Loop "tik tik tik" untuk Bom Chaos / Bom Estafet ─────────────
   Mulai loop bunyi tik makin cepat. Kembalikan fungsi `henti()`. */
let loopTikAktif = null;
export function mulaiTikTik() {
  hentiTikTik();
  let langkah = 0;
  const jadwal = () => {
    if (!loopTikAktif) return;
    const cepat = Math.min(1, langkah / 30);
    nada(680 + langkah * 12, 40, 'square', 0.05 + cepat * 0.05);
    const selang = Math.max(120, 700 - langkah * 22);
    langkah++;
    loopTikAktif = setTimeout(jadwal, selang);
  };
  loopTikAktif = setTimeout(jadwal, 400);
  return hentiTikTik;
}
export function hentiTikTik() {
  if (loopTikAktif) { clearTimeout(loopTikAktif); loopTikAktif = null; }
}

/* ───────────── Kecepatan perangkat & koneksi ─────────────
   Loading tiap tindakan: HP/koneksi cepat → ±0,2 detik, lambat → lebih lama (maks 1,8 detik).
   Sebelumnya minimum 500ms; sekarang minimum 180ms agar loading tak terasa berat di HP cepat. */
let skorHP = null;
function ukurHP() {
  if (skorHP !== null) return skorHP;
  try {
    const t0 = performance.now(); let x = 0;
    for (let i = 0; i < 2_500_000; i++) x += Math.sqrt(i);
    const ms = performance.now() - t0 + (x < 0 ? 1 : 0);
    skorHP = ms < 15 ? 0 : ms < 40 ? 100 : ms < 90 ? 320 : 700;
    const mem = navigator.deviceMemory; if (mem && mem <= 2) skorHP += 200;
    if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) skorHP += 150;
  } catch { skorHP = 0; }
  return skorHP;
}
let tambahanLambat = 0; // bertambah bila terdeteksi frame lambat saat berjalan
export function catatFrameLambat() { tambahanLambat = Math.min(800, tambahanLambat + 150); }

export function infoKecepatan() {
  let jaringan = 0, lambat = false;
  try {
    const c = navigator.connection;
    if (c) {
      const t = c.effectiveType;
      jaringan = t === 'slow-2g' || t === '2g' ? 900 : t === '3g' ? 400 : 0;
      if (c.saveData) jaringan += 200;
      if (c.rtt && c.rtt > 600) jaringan += 250;
    }
  } catch {}
  const hp = ukurHP();
  const durasi = Math.max(180, Math.min(1800, 180 + hp + jaringan + tambahanLambat));
  lambat = durasi > 900;
  return { durasi, lambat };
}

/* ───────────── Text-to-Speech (bacakan kata untuk yang tak bisa baca) ─────────────
   Pakai Web Speech API. Volume = master * voice. Bahasa ikut pengaturan (id/en). */
export function bacakan(teks, { bahasa, langkah } = {}) {
  try {
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(String(teks || ''));
    const p = bacaPengaturan();
    u.lang = bahasa || (p.bahasa === 'en' ? 'en-US' : 'id-ID');
    u.rate = langkah === 'lambat' ? 0.7 : 0.95;
    u.pitch = 1;
    u.volume = Math.max(0, Math.min(1, (p.masterVolume ?? 1) * (p.voiceVolume ?? 1)));
    // Pilih voice yang cocok bahasa jika ada.
    const voices = window.speechSynthesis.getVoices?.() || [];
    const cocok = voices.find((v) => v.lang?.startsWith(u.lang.slice(0, 2)));
    if (cocok) u.voice = cocok;
    window.speechSynthesis.cancel(); // hentikan yang sedang jalan
    window.speechSynthesis.speak(u);
  } catch {}
}
export function hentikanBacakan() { try { window.speechSynthesis?.cancel(); } catch {} }
