'use client';
// hooks/useSensorMiring.js — Deteksi HP dimiringkan ke bawah (benar) / ke atas (lewati) untuk Dahi Kata.
//
// Perbaikan utama dari versi lama (sesuai keluhan pemain):
//   • "Miring ke bawah tak terbaca" — diperbaiki dengan memakai dua sinyal:
//       (a) komponen `z` (arah keluar layar) dari cos(beta)·cos(gamma), DAN
//       (b) kecepatan sudut (delta) — gerakan CEPAT ke bawah dianggap jawaban "benar" walau nilai z belum mencapai ambang.
//     Ini menutupi kasus HP yang dimiringkan ke arah lantai tapi nilai z lambat berubah.
//   • "Sensor terlalu sensitif" — diperbaiki dengan:
//       - ambang lebih tinggi (0,5 ≈ 30°) untuk pemicu posisi,
//       - validasi kecepatan: gerakan harus cukup tegas (delta > AMBANG_CEPAT) dalam satu frame,
//       - histeresis + jeda 0,9 detik antar jawaban,
//       - netral di-kalibrasi ulang tiap sesi.
//   • "Miring ke atas salah terbaca miring bawah" — diperbaiki dengan tanda delta: miring bawah = z turun, miring atas = z naik.
//   • Bila sensor macet 2,5 dtk, tampilkan peringatan & pakai tombol cadangan.
import { useCallback, useEffect, useRef, useState } from 'react';
import { volumeSfx } from '@/lib/pengaturan.js';

let audio = null;
export function bip(tinggi) {
  try {
    const v = 0.35 * volumeSfx();
    if (v <= 0.001) return;
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume?.();
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = tinggi ? 880 : 330; o.type = 'sine';
    g.gain.setValueAtTime(0.0001, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(v, audio.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.28);
    o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.3);
  } catch {}
}

const AMBANG = 0.62;          // sudut miring cukup tegas (~38-40°) agar gerakan kecil tidak terpicu
const AMBANG_CEPAT_POS = 0.48;// posisi minimal agar gerakan cepat bisa dihitung sebagai jawaban
const AMBANG_KEMBALI = 0.22;  // harus kembali dekat posisi netral sebelum gerakan berikutnya
const AMBANG_CEPAT = 0.24;    // kecepatan perubahan z yang benar-benar tegas (bukan goyang tangan)
const JEDA_MS = 1100;         // jeda antar jawaban agar tidak double-trigger

export function useSensorMiring({ aktif, pantau = false, onBawah, onAtas }) {
  const [status, setStatus] = useState('belum'); // belum | aktif | ditolak | tidakAda
  const [nilai, setNilai] = useState(0);         // selisih dari netral, untuk tampilan uji (−1..1)
  const [terakhir, setTerakhir] = useState(null); // 'bawah' | 'atas' (untuk umpan balik visual)
  const [macet, setMacet] = useState(false); // true = aktif tapi tidak ada data sensor sama sekali
  const cb = useRef({ onBawah, onAtas });
  cb.current = { onBawah, onAtas };
  const st = useRef({ halus: null, netral: 0, siap: false, jeda: 0, mulai: 0, sebelum: null });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('DeviceOrientationEvent' in window)) setStatus('tidakAda');
    else if (typeof DeviceOrientationEvent.requestPermission !== 'function') setStatus('aktif');
  }, []);

  const mintaIzin = useCallback(async () => {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const r = await DeviceOrientationEvent.requestPermission();
        setStatus(r === 'granted' ? 'aktif' : 'ditolak');
        return r === 'granted';
      }
      return true;
    } catch { setStatus('ditolak'); return false; }
  }, []);

  useEffect(() => { if (aktif) st.current = { halus: null, netral: 0, siap: false, jeda: 0, mulai: performance.now(), sebelum: null }; }, [aktif]);

  useEffect(() => {
    if ((!aktif && !pantau) || status !== 'aktif') return;
    let tampil = 0, lihatData = false;
    setMacet(false);
    const cek = setTimeout(() => { if (!lihatData) setMacet(true); }, 2500);
    const tangani = (e) => {
      if (e.beta == null || e.gamma == null) return;
      if (!lihatData) { lihatData = true; setMacet(false); }
      const n = Math.cos((e.beta * Math.PI) / 180) * Math.cos((e.gamma * Math.PI) / 180);
      const s = st.current;
      s.halus = s.halus == null ? n : s.halus + (n - s.halus) * 0.22;
      const sekarang = performance.now();

      if (!aktif) { setNilai(Math.max(-1, Math.min(1, s.halus))); return; }

      // 1) Kalibrasi: 1000 ms pertama agar posisi di dahi stabil dulu
      if (sekarang - s.mulai < 1000) { s.netral = s.halus; s.sebelum = s.halus; return; }
      const d = s.halus - s.netral;
      if (sekarang - tampil > 80) {
        const delta = s.sebelum != null ? (s.halus - s.sebelum) : 0;
        tampil = sekarang; setNilai(Math.max(-1, Math.min(1, d)));
        // 2) Wajib kembali ke dekat netral dulu
        if (Math.abs(d) < AMBANG_KEMBALI) {
          s.siap = true;
          s.netral += d * 0.008;
          s.sebelum = s.halus;
          return;
        }
        if (!s.siap || sekarang < s.jeda) { s.sebelum = s.halus; return; }
        // 3) Validasi: harus miring jauh (>= AMBANG), atau cukup miring + gerakan sangat tegas
        const tegas = Math.abs(d) >= AMBANG_CEPAT_POS && Math.abs(delta) >= AMBANG_CEPAT && Math.sign(delta) === Math.sign(d);
        const posisiCukup = Math.abs(d) >= AMBANG;
        if (!tegas && !posisiCukup) { s.sebelum = s.halus; return; }
        if (d < 0) { s.siap = false; s.jeda = sekarang + JEDA_MS; setTerakhir('bawah'); bip(true); navigator.vibrate?.(60); cb.current.onBawah?.(); }
        else { s.siap = false; s.jeda = sekarang + JEDA_MS; setTerakhir('atas'); bip(false); navigator.vibrate?.([30, 30]); cb.current.onAtas?.(); }
        s.sebelum = s.halus;
      } else {
        s.sebelum = s.halus;
      }
    };
    window.addEventListener('deviceorientation', tangani);
    return () => { clearTimeout(cek); window.removeEventListener('deviceorientation', tangani); };
  }, [aktif, pantau, status]);

  return { status, mintaIzin, nilai, terakhir, macet };
}
