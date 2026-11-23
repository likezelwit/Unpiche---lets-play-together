'use client';
// hooks/useSensorMiring.js — Deteksi HP dimiringkan ke bawah (benar) / ke atas (lewati) untuk Dahi Kata.
// Menggunakan sudut elevasi layar (derajat −90°..+90° dari cos(beta)·cos(gamma)) agar akurat
// di orientasi potret maupun landscape, anti-lockout saat kalibrasi, serta mendukung deviceorientationabsolute.
import { useCallback, useEffect, useRef, useState } from 'react';
import { volumeSfx } from '@/lib/pengaturan.js';
import { getar } from '@/lib/efek.js';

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

const BATAS_NETRAL_DEG = 20;    // netral dikunci di ±20° agar miring ke atas/bawah tak pernah terkunci
const AMBANG_DEG = 26;          // selisih miring relatif dari netral untuk memicu jawaban
const AMBANG_MUTLAK_DEG = 38;   // sudut mutlak dari posisi tegak yang pasti memicu jawaban
const AMBANG_CEPAT_POS_DEG = 18;// posisi minimal saat gerakan cepat terdeteksi
const AMBANG_CEPAT_VEL_DEG = 10;// perubahan sudut dalam ~75ms untuk gerakan tegas cepat
const AMBANG_KEMBALI_DEG = 13;  // harus kembali dekat posisi tegak/netral sebelum pemicu berikutnya
const KALIBRASI_MULAI_MS = 120;
const KALIBRASI_AKHIR_MS = 600;
const JEDA_MS = 850;

const jepit = (v, min, max) => Math.max(min, Math.min(max, v));

export function useSensorMiring({ aktif, pantau = false, onBawah, onAtas }) {
  const [status, setStatus] = useState('belum'); // belum | aktif | ditolak | tidakAda
  const [nilai, setNilai] = useState(0);         // nilai terskala −1..1 untuk indikator PanelSensor
  const [terakhir, setTerakhir] = useState(null); // 'bawah' | 'atas'
  const [macet, setMacet] = useState(false);     // true = aktif tapi tidak ada data sensor sama sekali
  const cb = useRef({ onBawah, onAtas });
  cb.current = { onBawah, onAtas };
  const st = useRef({ halus: null, netral: 0, siap: false, jeda: 0, mulai: 0, sebelum: null, waktuSebelum: 0, sampelKalibrasi: [] });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('DeviceOrientationEvent' in window)) setStatus('tidakAda');
    else if (typeof DeviceOrientationEvent.requestPermission !== 'function') setStatus('aktif');
  }, []);

  const mintaIzin = useCallback(async () => {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const r = await DeviceOrientationEvent.requestPermission();
        if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
          try { await DeviceMotionEvent.requestPermission(); } catch {}
        }
        setStatus(r === 'granted' ? 'aktif' : 'ditolak');
        return r === 'granted';
      }
      return true;
    } catch {
      setStatus('ditolak');
      return false;
    }
  }, []);

  useEffect(() => {
    if (aktif) {
      st.current = {
        halus: null,
        netral: 0,
        siap: false,
        jeda: 0,
        mulai: performance.now(),
        sebelum: null,
        waktuSebelum: 0,
        sampelKalibrasi: [],
      };
      setTerakhir(null);
      setNilai(0);
    }
  }, [aktif]);

  useEffect(() => {
    if ((!aktif && !pantau) || status !== 'aktif') return;
    let tampil = 0;
    let lihatData = false;
    let terimaPrimary = false;
    let clearTerakhirTimer = null;
    setMacet(false);

    const cek = setTimeout(() => {
      if (!lihatData) setMacet(true);
    }, 2200);

    const prosesEvent = (e, dariPrimary) => {
      if (e.beta == null || e.gamma == null || !Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) return;
      if (dariPrimary) terimaPrimary = true;
      else if (terimaPrimary) return;

      if (!lihatData) {
        lihatData = true;
        setMacet(false);
      }

      // Komponen Z gravitasi (cos(beta)·cos(gamma)) diubah ke sudut elevasi layar (−90°..+90°).
      // 0° = layar tegak menghadap teman, negatif = miring ke bawah (Benar), positif = ke atas (Lewati).
      const cosZ = jepit(Math.cos((e.beta * Math.PI) / 180) * Math.cos((e.gamma * Math.PI) / 180), -1, 1);
      const deg = (Math.asin(cosZ) * 180) / Math.PI;
      const s = st.current;
      s.halus = s.halus == null ? deg : s.halus + (deg - s.halus) * 0.34;
      const sekarang = performance.now();

      if (!aktif) {
        if (sekarang - tampil > 50) {
          tampil = sekarang;
          setNilai(jepit(s.halus / 42, -1, 1));
        }
        return;
      }

      // 1) Kalibrasi netral singkat (120..600 ms) saat HP ditaruh di dahi, lalu jepit di ±20°
      const umur = sekarang - s.mulai;
      if (umur < KALIBRASI_AKHIR_MS) {
        if (umur >= KALIBRASI_MULAI_MS) s.sampelKalibrasi.push(s.halus);
        const rata = s.sampelKalibrasi.length
          ? s.sampelKalibrasi.reduce((a, b) => a + b, 0) / s.sampelKalibrasi.length
          : s.halus;
        s.netral = jepit(rata, -BATAS_NETRAL_DEG, BATAS_NETRAL_DEG);
        s.sebelum = s.halus;
        s.waktuSebelum = sekarang;
        return;
      }

      const d = s.halus - s.netral;
      if (sekarang - tampil > 50) {
        tampil = sekarang;
        setNilai(jepit(d / 40, -1, 1));
      }

      // Hitung kecepatan sudut dalam jendela ~75 ms (tidak ditimpa tiap frame 16 ms)
      let delta = 0;
      const dt = sekarang - (s.waktuSebelum || sekarang);
      if (s.sebelum != null && dt >= 75) {
        delta = s.halus - s.sebelum;
        s.sebelum = s.halus;
        s.waktuSebelum = sekarang;
      } else if (s.sebelum == null) {
        s.sebelum = s.halus;
        s.waktuSebelum = sekarang;
      }

      // 2) Histeresis: harus kembali dekat netral/tegak sebelum memicu lagi
      if (Math.abs(d) <= AMBANG_KEMBALI_DEG || Math.abs(s.halus) <= 15) {
        s.siap = true;
        s.netral = jepit(s.netral + d * 0.015, -BATAS_NETRAL_DEG, BATAS_NETRAL_DEG);
        return;
      }

      if (!s.siap || sekarang < s.jeda) return;

      // 3) Deteksi miring ke bawah (Benar) atau ke atas (Lewati)
      const picuBawah =
        d <= -AMBANG_DEG ||
        s.halus <= -AMBANG_MUTLAK_DEG ||
        (d <= -AMBANG_CEPAT_POS_DEG && s.halus <= -14 && delta <= -AMBANG_CEPAT_VEL_DEG);
      const picuAtas =
        d >= AMBANG_DEG ||
        s.halus >= AMBANG_MUTLAK_DEG ||
        (d >= AMBANG_CEPAT_POS_DEG && s.halus >= 14 && delta >= AMBANG_CEPAT_VEL_DEG);

      if (!picuBawah && !picuAtas) return;

      s.siap = false;
      s.jeda = sekarang + JEDA_MS;
      clearTimeout(clearTerakhirTimer);

      if (picuBawah) {
        setTerakhir('bawah');
        bip(true);
        getar(50, 'impactMedium');
        cb.current.onBawah?.();
      } else {
        setTerakhir('atas');
        bip(false);
        getar([30, 30], 'impactLight');
        cb.current.onAtas?.();
      }
      clearTerakhirTimer = setTimeout(() => setTerakhir(null), 650);
    };

    const tanganiUtama = (e) => prosesEvent(e, true);
    const tanganiAbs = (e) => prosesEvent(e, false);
    window.addEventListener('deviceorientation', tanganiUtama);
    window.addEventListener('deviceorientationabsolute', tanganiAbs);

    return () => {
      clearTimeout(cek);
      clearTimeout(clearTerakhirTimer);
      window.removeEventListener('deviceorientation', tanganiUtama);
      window.removeEventListener('deviceorientationabsolute', tanganiAbs);
    };
  }, [aktif, pantau, status]);

  return { status, mintaIzin, nilai, terakhir, macet };
}
