'use client';
// Deteksi HP dimiringkan ke bawah (benar) / ke atas (lewati) untuk mode Dahi Kata.
// Memakai komponen gravitasi pada sumbu layar: cos(beta)·cos(gamma)  (+1 = layar menghadap langit, −1 = menghadap lantai).
// HP di dahi → layar menghadap depan ≈ 0. Aman untuk posisi portrait maupun landscape, iOS maupun Android.
import { useEffect, useRef, useState } from 'react';

export function useSensorMiring({ aktif, onBawah, onAtas, ambang = 0.6 }) {
  const [status, setStatus] = useState('belum'); // belum | aktif | ditolak | tidakAda
  const cb = useRef({ onBawah, onAtas });
  cb.current = { onBawah, onAtas };
  const siap = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('DeviceOrientationEvent' in window)) setStatus('tidakAda');
    else if (typeof DeviceOrientationEvent.requestPermission !== 'function') setStatus('aktif'); // Android: tanpa izin
  }, []);

  // Harus dipanggil dari klik pengguna (syarat iOS)
  async function mintaIzin() {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const r = await DeviceOrientationEvent.requestPermission();
        setStatus(r === 'granted' ? 'aktif' : 'ditolak');
        return r === 'granted';
      }
      return status === 'aktif';
    } catch { setStatus('ditolak'); return false; }
  }

  useEffect(() => {
    if (!aktif || status !== 'aktif') return;
    siap.current = false; // harus kembali ke posisi netral dulu sebelum gerakan pertama
    const tangani = (e) => {
      if (e.beta == null || e.gamma == null) return;
      const n = Math.cos((e.beta * Math.PI) / 180) * Math.cos((e.gamma * Math.PI) / 180);
      if (Math.abs(n) < 0.35) { siap.current = true; return; }
      if (!siap.current) return;
      if (n < -ambang) { siap.current = false; navigator.vibrate?.(60); cb.current.onBawah(); }
      else if (n > ambang) { siap.current = false; navigator.vibrate?.([30, 30]); cb.current.onAtas(); }
    };
    window.addEventListener('deviceorientation', tangani);
    return () => window.removeEventListener('deviceorientation', tangani);
  }, [aktif, status, ambang]);

  return { status, mintaIzin };
}
