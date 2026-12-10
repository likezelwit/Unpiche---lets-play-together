'use client';
// lib/efek.js — Mesin audio SFX UnpicHe (50 aset suara resmi), getar, TTS (bacakan), dan pengukur kecepatan loading.
import { bacaPengaturan, haptikAktif, volumeSfx, volumeVoice } from './pengaturan.js';
import { ambilInfoBahasa } from './bahasa.js';

export const getar = (pola = 15, jenisMedian = 'impactLight') => {
  try {
    if (!haptikAktif() || typeof window === 'undefined') return;
    if (window.median?.haptics?.trigger) {
      window.median.haptics.trigger(jenisMedian);
    }
    navigator.vibrate?.(pola);
  } catch {}
};

/* ───────────── Peta 50 Aset Suara Resmi UnpicHe ───────────── */
export const SUARA = {
  // Kamera & Timer
  camera: '/assets/aistudio/camera-shutter_04189876.mp3',
  explosion: '/assets/aistudio/explosion_8e487048.mp3',
  tick: '/assets/aistudio/tick_b7839787.mp3',
  tick2: '/assets/aistudio/tick2_37c9ebf4.mp3',
  tick3: '/assets/aistudio/tick3_90994e56.mp3',
  whistle: '/assets/aistudio/whistle_d1ffd4d7.mp3',
  startTimer: '/assets/aistudio/start_the_timer_3bb8dae1.mp3',
  stopTimer: '/assets/aistudio/stop_the_timer_f7191e75.mp3',
  clockChime: '/assets/aistudio/clock_chime_3ea523a9.mp3',

  // Siapa Dalangnya? / Impostor
  imposterVote: '/assets/aistudio/imposter_vote_93d57bff.mp3',
  revealCivilian: '/assets/aistudio/reveal_civilian_bfe876f4.mp3',
  revealImposter: '/assets/aistudio/reveal_imposter_5cd514e9.mp3',
  imposterTimer: '/assets/aistudio/imposter_timer_abfb1de9.mp3',

  // Skor, Hasil & Efek Momen
  score95: '/assets/aistudio/95_plus_fa0e6322.mp3',
  score100: '/assets/aistudio/100_9ad0395e.mp3',
  introJingle: '/assets/aistudio/intro_jingle_e75d14e2.mp3',
  ding: '/assets/aistudio/ding_4d84f369.mp3',
  dingFinal: '/assets/aistudio/ding_final_4bfa337b.mp3',
  poof: '/assets/aistudio/poof_of_smoke_74135de1.mp3',
  fart: '/assets/aistudio/fart_bdf5dd34.mp3',

  // Gacha, Dadu, Kaset, Kartu & Kanvas
  spinningSlots: '/assets/aistudio/spinning_slots_8c06f4d1.mp3',
  diceSpin: '/assets/aistudio/dice_spin_db573c7a.mp3',
  flippingRewind: '/assets/aistudio/flipping_rewind_fd1c83a0.wav',
  inhale: '/assets/aistudio/inhale_86d8e25f.mp3',
  spitOut1: '/assets/aistudio/spit_out_1_5ca1abde.mp3',
  spitOut2: '/assets/aistudio/spit_out_2_c445ec1b.mp3',
  spitOut3: '/assets/aistudio/spit_out_3_bd971e8d.mp3',
  takeClose: '/assets/aistudio/take_close_e15352f1.mp3',
  takeEject: '/assets/aistudio/take_eject_16169ce8.mp3',
  whoosh: '/assets/aistudio/whoosh_71e23744.mp3',
  cassetteOpen: '/assets/aistudio/cassette_open_26bdde69.mp3',
  cassetteClose: '/assets/aistudio/cassette_close_10f5fd66.mp3',
  flickUp: '/assets/aistudio/flick_up_a6a45ad6.mp3',
  paper: '/assets/aistudio/paper_1b0d75ed.mp3',

  // UI & Kontrol
  plus: '/assets/aistudio/plus_a23ca780.mp3',
  minus: '/assets/aistudio/minus_54c85518.mp3',
  remove: '/assets/aistudio/remove_09e4c88d.mp3',
  reset: '/assets/aistudio/reset_47984ba9.mp3',
  selectBlobby: '/assets/aistudio/select_blobby_85c723c3.mp3',
  switchOff: '/assets/aistudio/switch_off_ce174e1b.mp3',
  switchOn: '/assets/aistudio/switch_on_430c9246.mp3',
  button: '/assets/aistudio/button_196896c4.mp3',
  button1: '/assets/aistudio/button1_1aa1fd97.mp3',
  button2: '/assets/aistudio/button2_b6cbf980.mp3',
  panelTap: '/assets/aistudio/panel_tap_345ba251.mp3',
  panelTap1: '/assets/aistudio/panel_tap1_23c4b53f.mp3',
  panelTap2: '/assets/aistudio/panel_tap2_a1e39929.mp3',
};

let audioCtx = null;
const bufferCache = new Map();
const pendingDecode = new Map();
const aktifHandles = new Set();

function dapatCtx() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume?.().catch?.(() => {});
  }
  return audioCtx;
}

async function muatBuffer(url) {
  if (bufferCache.has(url)) return bufferCache.get(url);
  if (pendingDecode.has(url)) return pendingDecode.get(url);
  const ctx = dapatCtx();
  if (!ctx) return null;
  const p = fetch(url)
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .then((ab) => (ab ? ctx.decodeAudioData(ab) : null))
    .then((buf) => {
      if (buf) bufferCache.set(url, buf);
      pendingDecode.delete(url);
      return buf;
    })
    .catch(() => {
      pendingDecode.delete(url);
      return null;
    });
  pendingDecode.set(url, p);
  return p;
}

// Preload suara UI, kamera & timer yang paling sering dipakai setelah interaksi pengguna pertama
let sudahPreload = false;
if (typeof window !== 'undefined') {
  const awalPreload = () => {
    if (sudahPreload) return;
    sudahPreload = true;
    dapatCtx();
    ['button', 'button1', 'button2', 'tick', 'tick2', 'tick3', 'ding', 'panelTap', 'panelTap1', 'panelTap2', 'selectBlobby', 'switchOff', 'cassetteOpen', 'cassetteClose', 'camera']
      .forEach((k) => { if (SUARA[k]) muatBuffer(SUARA[k]); });
  };
  window.addEventListener('pointerdown', awalPreload, { once: true, passive: true });
}

export function preloadSuara(kunci) {
  if (typeof window === 'undefined') return;
  const url = SUARA[kunci];
  if (url) muatBuffer(url);
}

/**
 * Putar salah satu SFX dari SUARA. Mengikuti pengaturan SFX & Master Volume.
 * Mengembalikan handle `{ stop() }` yang aman dipanggil kapan saja (khususnya untuk `loop: true`).
 */
export function putarSuara(kunci, { volume = 1, loop = false, rate = 1 } = {}) {
  const kosong = { stop: () => {} };
  if (typeof window === 'undefined') return kosong;
  const url = SUARA[kunci] || (typeof kunci === 'string' && kunci.startsWith('/') ? kunci : null);
  if (!url) return kosong;

  const masterSfx = volumeSfx();
  const gainAkhir = Math.max(0, Math.min(1, masterSfx * volume));
  if (gainAkhir <= 0.001) return kosong;

  let dihentikan = false;
  let stopFn = () => {};
  const handle = {
    stop: () => {
      dihentikan = true;
      try { stopFn(); } catch {}
      aktifHandles.delete(handle);
    },
  };
  aktifHandles.add(handle);

  const ctx = dapatCtx();
  const cached = bufferCache.get(url);

  const mainkanBuffer = (buf) => {
    if (dihentikan || !ctx) return;
    try {
      const src = ctx.createBufferSource();
      const g = ctx.createGain();
      src.buffer = buf;
      src.loop = Boolean(loop);
      src.playbackRate.value = rate;
      g.gain.setValueAtTime(gainAkhir, ctx.currentTime);
      src.connect(g);
      g.connect(ctx.destination);
      src.onended = () => { aktifHandles.delete(handle); };
      stopFn = () => {
        try { src.stop(); } catch {}
        try { src.disconnect(); g.disconnect(); } catch {}
      };
      src.start(0);
    } catch {}
  };

  if (cached && ctx) {
    mainkanBuffer(cached);
    return handle;
  }

  // Fallback langsung HTMLAudioElement sembari buffer di-decode agar ketukan pertama pun cepat terdengar
  try {
    const el = new Audio(url);
    el.volume = gainAkhir;
    el.loop = Boolean(loop);
    el.playbackRate = rate;
    stopFn = () => {
      try {
        el.pause();
        el.currentTime = 0;
        el.src = '';
      } catch {}
    };
    el.onended = () => { aktifHandles.delete(handle); };
    el.play?.().catch?.(() => {});
  } catch {}

  if (ctx && !cached) {
    // Decode diam-diam di latar belakang supaya pemutaran berikutnya instan
    muatBuffer(url);
  }

  return handle;
}

export function hentiSemuaSuara() {
  for (const h of Array.from(aktifHandles)) {
    h.stop();
  }
}

export function nada(frek = 660, ms = 140, tipe = 'sine', vol = 0.25) {
  try {
    const v = vol * volumeSfx();
    if (v <= 0.001) return;
    const ctx = dapatCtx();
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = tipe; o.frequency.value = frek;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + ms / 1000 + 0.02);
  } catch {}
}

export const nadaMenang = () => {
  putarSuara('dingFinal', { volume: 0.9 });
};

/** Bacakan teks keras-keras memakai Web Speech API (mengikuti pengaturan bacakanPertanyaan, voiceVolume, & bahasa). */
export function bacakanTeks(teks) {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !teks) return false;
    const p = bacaPengaturan();
    if (p.bacakanPertanyaan === false) return false;
    const v = volumeVoice();
    if (v <= 0.001) return false;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(teks));
    u.lang = ambilInfoBahasa(p.bahasa).speechLang || 'id-ID';
    u.volume = Math.max(0, Math.min(1, v));
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
    return true;
  } catch { return false; }
}

/* ───────────── Getaran & suara detik terakhir timer ─────────────
   Dipakai BarWaktu saat sisa ≤ 3 detik. Pola getar & bunyi tick makin intens ke arah nol. */
export function getarDetikTerakhir(sisaMs) {
  const d = Math.ceil(sisaMs / 1000);
  if (d <= 0 || d > 3) return;
  getar(d === 3 ? 30 : d === 2 ? 50 : [40, 30, 80], d === 1 ? 'impactHeavy' : 'impactMedium');
  putarSuara(d === 3 ? 'tick' : d === 2 ? 'tick2' : 'tick3', { volume: d === 1 ? 0.9 : 0.65 });
}

/* ───────────── Loop "tik tik tik" untuk Bom Estafet ─────────────
   Mulai loop bunyi tick makin cepat. Kembalikan fungsi `henti()`. */
let loopTikAktif = null;
export function mulaiTikTik() {
  hentiTikTik();
  let langkah = 0;
  const jadwal = () => {
    if (!loopTikAktif) return;
    const cepat = Math.min(1, langkah / 28);
    const key = cepat < 0.35 ? 'tick' : cepat < 0.7 ? 'tick2' : 'tick3';
    putarSuara(key, { volume: 0.55 + cepat * 0.4, rate: 1 + cepat * 0.2 });
    const selang = Math.max(140, 680 - langkah * 20);
    langkah++;
    loopTikAktif = setTimeout(jadwal, selang);
  };
  loopTikAktif = setTimeout(jadwal, 350);
  return hentiTikTik;
}
export function hentiTikTik() {
  if (loopTikAktif) { clearTimeout(loopTikAktif); loopTikAktif = null; }
}

/* ───────────── Kecepatan perangkat & koneksi ───────────── */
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
let tambahanLambat = 0;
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

/** Deteksi apakah kartu grid beranda/lobi sebaiknya memakai poster statis agar HP menengah tidak lag/panas. */
export function harusHematAnimasi(pengaturan = bacaPengaturan()) {
  if (pengaturan?.efekVisualAktif === false) return true;
  const mode = pengaturan?.hematAnimasi || 'auto';
  if (mode === 'hemat') return true;
  if (mode === 'penuh') return false;
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return true;
    const c = navigator.connection;
    if (c?.saveData || c?.effectiveType === '2g' || c?.effectiveType === 'slow-2g') return true;
    const mem = navigator.deviceMemory;
    if (typeof mem === 'number' && mem <= 4) return true;
    const cores = navigator.hardwareConcurrency;
    if (typeof cores === 'number' && cores <= 4) return true;
    return infoKecepatan().lambat;
  } catch {
    return false;
  }
}
