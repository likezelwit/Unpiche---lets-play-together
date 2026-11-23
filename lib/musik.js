'use client';
// lib/musik.js — Mesin musik latar Lo-Fi Web Audio API (100% offline, lembut, menenangkan, mengikuti volumeMusik & toggle).
import { bacaPengaturan, langgananPengaturan, tulisPengaturan, volumeMusik } from './pengaturan.js';

// Progresi akor Lo-Fi hangat (Fmaj7 -> Em7 -> Dm9 -> Cmaj7) dalam Hz
const PROGRESI_AKOR = [
  { bass: 87.31, nada: [174.61, 220.0, 261.63, 329.63], melodi: [523.25, 440.0, 392.0, null] },
  { bass: 82.41, nada: [164.81, 196.0, 246.94, 293.66], melodi: [493.88, null, 392.0, 329.63] },
  { bass: 73.42, nada: [146.83, 174.61, 220.0, 329.63], melodi: [440.0, 392.0, 349.23, null] },
  { bass: 65.41, nada: [130.81, 164.81, 196.0, 246.94], melodi: [392.0, null, 329.63, 293.66] },
];

const BPM = 72;
const LANGKAH_MS = Math.round((60 / BPM / 2) * 1000); // ~416ms per ketukan kedelapan (8 langkah = 1 bar)

let ctx = null;
let masterGain = null;
let filterLP = null;
let timerLoop = null;
let langkah = 0;
let akorIdx = 0;
let sedangJalan = false;
let terhubungListener = false;

function targetGain() {
  if (typeof document !== 'undefined' && document.hidden) return 0;
  const vol = volumeMusik();
  // Skala lembut (maks ~0.26) agar tetap nyaman & menenangkan di balik SFX game
  return Math.max(0, Math.min(0.28, vol * 0.28));
}

function pastikanAudio() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    ctx = new AudioCtor();
    filterLP = ctx.createBiquadFilter();
    filterLP.type = 'lowpass';
    filterLP.frequency.value = 1150;
    filterLP.Q.value = 0.7;

    masterGain = ctx.createGain();
    masterGain.gain.value = 0;

    filterLP.connect(masterGain);
    masterGain.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') {
    ctx.resume?.().catch?.(() => {});
  }
  return ctx;
}

function mainkanNot(frek, mulai, durasi, tipe = 'sine', level = 0.14) {
  if (!ctx || !filterLP || !frek) return;
  try {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = tipe;
    // Sedikit detune hangat khas kaset lo-fi
    o.frequency.setValueAtTime(frek, mulai);
    o.detune.setValueAtTime((Math.random() - 0.5) * 7, mulai);

    g.gain.setValueAtTime(0.0001, mulai);
    g.gain.linearRampToValueAtTime(level, mulai + 0.045);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, level * 0.42), mulai + durasi * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, mulai + durasi);

    o.connect(g);
    g.connect(filterLP);
    o.start(mulai);
    o.stop(mulai + durasi + 0.04);
  } catch {}
}

function mainkanBrush(mulai, aksen = false) {
  if (!ctx || !masterGain) return;
  try {
    // Suara ketukan lo-fi sangat halus (soft thump atau brushed hi-hat)
    if (aksen) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(88, mulai);
      o.frequency.exponentialRampToValueAtTime(42, mulai + 0.11);
      g.gain.setValueAtTime(0.0001, mulai);
      g.gain.linearRampToValueAtTime(0.11, mulai + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, mulai + 0.13);
      o.connect(g);
      g.connect(masterGain);
      o.start(mulai);
      o.stop(mulai + 0.15);
    } else {
      const len = Math.floor(ctx.sampleRate * 0.04);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
      const src = ctx.createBufferSource();
      const bp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      src.buffer = buf;
      bp.type = 'bandpass';
      bp.frequency.value = 3400;
      bp.Q.value = 1.2;
      g.gain.setValueAtTime(0.022, mulai);
      g.gain.exponentialRampToValueAtTime(0.0001, mulai + 0.04);
      src.connect(bp);
      bp.connect(g);
      g.connect(masterGain);
      src.start(mulai);
    }
  } catch {}
}

function tickLoFi() {
  if (!sedangJalan || !ctx) return;
  if (ctx.state === 'suspended' || targetGain() <= 0.0005) return;

  const now = ctx.currentTime + 0.03;
  const barStep = langkah % 8;
  const akor = PROGRESI_AKOR[akorIdx % PROGRESI_AKOR.length];
  const durBar = (LANGKAH_MS / 1000) * 7.6;

  if (barStep === 0) {
    // Mainkan akor Rhodes hangat + bass dasar
    akor.nada.forEach((f, idx) => {
      mainkanNot(f, now + idx * 0.028, durBar, idx === 0 ? 'triangle' : 'sine', 0.085);
    });
    mainkanNot(akor.bass, now, durBar * 0.7, 'sine', 0.15);
    mainkanBrush(now, true);
  } else if (barStep === 4) {
    mainkanNot(akor.bass * 1.5, now, (LANGKAH_MS / 1000) * 2.5, 'sine', 0.09);
    mainkanBrush(now, true);
  } else if (barStep === 2 || barStep === 6) {
    mainkanBrush(now, false);
  }

  // Melodi lembut setiap langkah genap
  if (barStep % 2 === 0) {
    const note = akor.melodi[barStep / 2];
    if (note) mainkanNot(note, now + 0.02, (LANGKAH_MS / 1000) * 1.85, 'sine', 0.065);
  }

  langkah++;
  if (langkah % 8 === 0) akorIdx = (akorIdx + 1) % PROGRESI_AKOR.length;
}

function sinkronGain() {
  if (!ctx || !masterGain) return;
  try {
    masterGain.gain.setTargetAtTime(targetGain(), ctx.currentTime, 0.18);
  } catch {}
}

export function mulaiMusikLatar() {
  if (typeof window === 'undefined') return;
  const audio = pastikanAudio();
  if (!audio) return;

  if (!terhubungListener) {
    terhubungListener = true;
    langgananPengaturan(() => {
      sinkronGain();
      const p = bacaPengaturan();
      if (p.musikAktif !== false && (p.masterVolume ?? 1) > 0 && (p.musikVolume ?? 0.6) > 0 && !sedangJalan) {
        sedangJalan = true;
        clearInterval(timerLoop);
        timerLoop = setInterval(tickLoFi, LANGKAH_MS);
        tickLoFi();
      }
    });
    document.addEventListener('visibilitychange', sinkronGain);
  }

  sinkronGain();
  if (!sedangJalan && volumeMusik() > 0) {
    sedangJalan = true;
    clearInterval(timerLoop);
    timerLoop = setInterval(tickLoFi, LANGKAH_MS);
    tickLoFi();
  }
}

export function hentiMusikLatar() {
  sedangJalan = false;
  clearInterval(timerLoop);
  timerLoop = null;
  if (ctx && masterGain) {
    try { masterGain.gain.setTargetAtTime(0, ctx.currentTime, 0.12); } catch {}
  }
}

export function toggleMusikLatar() {
  const p = bacaPengaturan();
  const baruAktif = p.musikAktif === false;
  tulisPengaturan({ musikAktif: baruAktif });
  if (baruAktif) mulaiMusikLatar();
  else sinkronGain();
  return baruAktif;
}

// Otomatis aktifkan konteks audio saat interaksi pengguna pertama bila musikAktif = true
if (typeof window !== 'undefined') {
  const unlock = () => {
    const p = bacaPengaturan();
    if (p.musikAktif !== false) mulaiMusikLatar();
  };
  window.addEventListener('pointerdown', unlock, { once: true, passive: true });
  window.addEventListener('keydown', unlock, { once: true, passive: true });
}
