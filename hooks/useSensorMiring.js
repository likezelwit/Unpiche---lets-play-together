'use client';
// Deteksi HP dimiringkan ke BAWAH (benar) / ke ATAS (lewati) untuk Dahi Kata.
// Perbaikan besar (permintaan revisi — sensor lama terlalu sensitif, arah kadang terbalik,
// dan miring ke bawah sering tidak terbaca):
//
//  1) SINYAL ARAH YANG BENAR & TIDAK TERGANTUNG ORIENTASI LAYAR:
//     s = −cos(β)·cos(γ) = komponen gravitasi searah normal layar.
//     s > 0 → layar miring menghadap LANTAI (miring ke bawah = BENAR)
//     s < 0 → layar miring menghadap LANGIT (miring ke atas = LEWATI)
//     Bekerja sama benar di portrait maupun landscape (rumus lama mudah tertukar arah).
//  2) GERAKAN DIVALIDASI DULU, TIDAK LANGSUNG PERCAYA SENSOR:
//     Kemiringan harus bertahan melewati ambang selama ±0,2 detik secara terus-menerus di arah yang SAMA
//     baru dihitung. Goyangan/kejutan singkat diabaikan → tidak sensitif berlebihan.
//  3) KALIBRASI RAATA-RATA (bukan sampel terakhir): posisi netral diambil dari rata-rata posisi HP
//     saat hitung mundur, jadi gerakan dihitung RELATIF terhadap cara memegang tiap orang.
//  4) HISTERESIS + JEDA: setelah menjawab, harus kembali dekat netral dulu + jeda 0,6 detik.
//  5) Umpan balik suara & getar (penebak tidak melihat layar), dan mode uji (`pantau`).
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

const AMBANG = 0.42;        // mulai dihitung (≈ 25° dari netral)
const AMBANG_TAHAN = 0.3;   // harus tetap melewati ini selama gerakan divalidasi
const KEMBALI = 0.15;       // harus kembali sedekat ini ke netral sebelum gerakan berikutnya
const TAHAN_MS = 200;       // kemiringan harus ditahan selama ini (validasi gerakan)
const JEDA_MS = 600;        // jeda antar jawaban
const KALIBRASI_MS = 800;   // lama kalibrasi netral saat mulai aktif

export function useSensorMiring({ aktif, pantau = false, onBawah, onAtas }) {
  const [status, setStatus] = useState('belum'); // belum | aktif | ditolak | tidakAda
  const [nilai, setNilai] = useState(0);         // selisih dari netral, untuk tampilan uji (−1..1)
  const [terakhir, setTerakhir] = useState(null); // 'bawah' | 'atas'
  const [macet, setMacet] = useState(false); // true = aktif tapi tidak ada data sensor sama sekali
  const cb = useRef({ onBawah, onAtas });
  cb.current = { onBawah, onAtas };
  const st = useRef({ halus: null, netral: null, jumlahKal: 0, mulai: 0, siap: false, jeda: 0, arah: 0, sejak: 0 });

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
  useEffect(() => { if (aktif) st.current = { halus: null, netral: null, jumlahKal: 0, mulai: performance.now(), siap: false, jeda: 0, arah: 0, sejak: 0 }; }, [aktif]);

  useEffect(() => {
    if ((!aktif && !pantau) || status !== 'aktif') return;
    let tampil = 0, lihatData = false;
    setMacet(false);
    const cek = setTimeout(() => { if (!lihatData) setMacet(true); }, 2500);
    const tangani = (e) => {
      if (e.beta == null || e.gamma == null) return;
      if (!lihatData) { lihatData = true; setMacet(false); }
      // Sinyal arah: gravitasi searah normal layar (+ = miring ke bawah/lantai, − = ke atas/langit)
      const s0 = -Math.cos((e.beta * Math.PI) / 180) * Math.cos((e.gamma * Math.PI) / 180);
      const s = st.current;
      s.halus = s.halus == null ? s0 : s.halus + (s0 - s.halus) * 0.45;
      const sekarang = performance.now();

      // 1) Kalibrasi: rata-rata posisi HP saat awal (atau selama layar uji) → netral
      if (!aktif || sekarang - s.mulai < KALIBRASI_MS) {
        s.netral = s.netral == null ? s.halus : (s.netral * s.jumlahKal + s.halus) / (s.jumlahKal + 1);
        s.jumlahKal++;
        setNilai(Math.max(-1, Math.min(1, s.halus - (s.netral ?? 0))));
        return;
      }
      const d = s.halus - s.netral;
      if (sekarang - tampil > 80) { tampil = sekarang; setNilai(Math.max(-1, Math.min(1, d))); }

      // 2) Wajib kembali ke dekat netral dulu (re-arm)
      if (Math.abs(d) < KEMBALI) {
        s.siap = true;
        s.arah = 0;
        s.netral += d * 0.02; // netral ikut bergeser pelan bila kepala/tangan berubah posisi
        return;
      }
      if (!s.siap || sekarang < s.jeda) return;

      // 3) Validasi gerakan: arah harus SAMA dan bertahan ≥ TAHAN_MS sebelum dihitung
      const arah = d > 0 ? 1 : -1;
      if (arah !== s.arah) { s.arah = arah; s.sejak = sekarang; return; }
      if (Math.abs(d) < AMBANG_TAHAN) return; // harus tetap cukup miring selama validasi
      if (sekarang - s.sejak < TAHAN_MS) return; // belum cukup lama → dianggap gerakan tidak sengaja
      // Lolos validasi → jawaban sah
      s.siap = false;
      s.jeda = sekarang + JEDA_MS;
      s.arah = 0;
      if (d > 0) { setTerakhir('bawah'); bip(true); navigator.vibrate?.(70); cb.current.onBawah?.(); }
      else { setTerakhir('atas'); bip(false); navigator.vibrate?.([30, 30]); cb.current.onAtas?.(); }
    };
    window.addEventListener('deviceorientation', tangani);
    return () => { clearTimeout(cek); window.removeEventListener('deviceorientation', tangani); };
  }, [aktif, pantau, status]);

  return { status, mintaIzin, nilai, terakhir, macet };
}
