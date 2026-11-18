'use client';
// Deteksi HP dimiringkan ke bawah (benar) / ke atas (lewati) untuk Dahi Kata — versi perbaikan.
//
// Besaran dasar: n = cos(beta)·cos(gamma) = komponen vertikal "arah keluar layar".
//   +1 = layar menghadap langit, −1 = layar menghadap lantai, 0 = layar tegak (HP di dahi, portrait MAUPUN landscape).
// Yang diperbaiki dari versi lama:
//   • Kalibrasi: nilai netral diambil dari posisi HP saat hitung mundur (bukan harus persis 0), jadi tahan untuk
//     berbagai cara memegang di dahi. Gerakan dihitung RELATIF terhadap netral itu.
//   • Penghalusan (EMA) supaya getar tangan tidak memicu jawaban palsu.
//   • Histeresis + jeda: harus kembali ke netral dulu & ada jeda ±0,8 detik antar jawaban.
//   • Mode uji (`pantau`): nilai sensor ditampilkan langsung sebelum mulai, jadi ketahuan bila sensor tidak jalan.
//   • Umpan balik suara pendek (bip tinggi = benar, rendah = lewati) karena penebak tidak melihat layar.
import { useCallback, useEffect, useRef, useState } from 'react';

let audio = null;
export function bip(tinggi) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume?.();
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = tinggi ? 880 : 330; o.type = 'sine';
    g.gain.setValueAtTime(0.0001, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.35, audio.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.28);
    o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.3);
  } catch {}
}

const AMBANG = 0.42;       // seberapa jauh dari netral (≈ 25° miring) agar dihitung
const AMBANG_KEMBALI = 0.2; // harus kembali sedekat ini ke netral sebelum gerakan berikutnya
const JEDA_MS = 800;

export function useSensorMiring({ aktif, pantau = false, onBawah, onAtas }) {
  const [status, setStatus] = useState('belum'); // belum | aktif | ditolak | tidakAda
  const [nilai, setNilai] = useState(0);         // selisih dari netral, untuk tampilan uji (−1..1)
  const [terakhir, setTerakhir] = useState(null); // 'bawah' | 'atas' (untuk umpan balik visual)
  const [macet, setMacet] = useState(false); // true = aktif tapi tidak ada data sensor sama sekali
  const cb = useRef({ onBawah, onAtas });
  cb.current = { onBawah, onAtas };
  const st = useRef({ halus: null, netral: 0, siap: false, jeda: 0, mulai: 0 });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('DeviceOrientationEvent' in window)) setStatus('tidakAda');
    else if (typeof DeviceOrientationEvent.requestPermission !== 'function') setStatus('aktif'); // Android: tanpa izin
  }, []);

  // Harus dipanggil dari klik pengguna (syarat iOS)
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

  // Atur ulang tiap kali sesi tebak dimulai: netral akan dikalibrasi ulang
  useEffect(() => { if (aktif) st.current = { halus: null, netral: 0, siap: false, jeda: 0, mulai: performance.now() }; }, [aktif]);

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
      s.halus = s.halus == null ? n : s.halus + (n - s.halus) * 0.35;
      const sekarang = performance.now();

      if (!aktif) { setNilai(Math.max(-1, Math.min(1, s.halus))); return; } // mode uji: hanya tampilkan

      // 1) Kalibrasi: 700 ms pertama — netral mengikuti posisi HP, belum ada pemicu
      if (sekarang - s.mulai < 700) { s.netral = s.halus; return; }
      const d = s.halus - s.netral;
      if (sekarang - tampil > 80) { tampil = sekarang; setNilai(Math.max(-1, Math.min(1, d))); }

      // 2) Wajib kembali ke dekat netral dulu
      if (Math.abs(d) < AMBANG_KEMBALI) {
        s.siap = true;
        s.netral += d * 0.01; // netral ikut bergeser pelan bila kepala/tangan berubah posisi
        return;
      }
      if (!s.siap || sekarang < s.jeda) return;
      if (d < -AMBANG) { s.siap = false; s.jeda = sekarang + JEDA_MS; setTerakhir('bawah'); bip(true); navigator.vibrate?.(60); cb.current.onBawah?.(); }
      else if (d > AMBANG) { s.siap = false; s.jeda = sekarang + JEDA_MS; setTerakhir('atas'); bip(false); navigator.vibrate?.([30, 30]); cb.current.onAtas?.(); }
    };
    window.addEventListener('deviceorientation', tangani);
    return () => { clearTimeout(cek); window.removeEventListener('deviceorientation', tangani); };
  }, [aktif, pantau, status]);

  return { status, mintaIzin, nilai, terakhir, macet };
}
