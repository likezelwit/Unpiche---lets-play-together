'use client';
// Kamera belakang + "jepret": hasilnya foto kecil (dataURL) dan warna rata-rata di titik bidik (tengah foto).
import { useCallback, useEffect, useRef, useState } from 'react';
import { rgbKeHex } from '@/engine/warna.js';

const UKURAN = 480;      // sisi terpanjang foto yang disimpan
const BIDIK = 0.18;      // lebar kotak bidik = 18% sisi terpendek (diperbesar sesuai revisi)

function ambilWarna(kanvas) {
  const w = kanvas.width, h = kanvas.height, k = Math.max(6, Math.round(Math.min(w, h) * BIDIK));
  const x = Math.round((w - k) / 2), y = Math.round((h - k) / 2);
  const d = kanvas.getContext('2d').getImageData(x, y, k, k).data;
  // Median per kanal (lebih tahan terhadap kilau/pantulan daripada rata-rata)
  const kanal = [[], [], []];
  for (let i = 0; i < d.length; i += 4) { kanal[0].push(d[i]); kanal[1].push(d[i + 1]); kanal[2].push(d[i + 2]); }
  return rgbKeHex(kanal.map((a) => { a.sort((p, q) => p - q); return a[Math.floor(a.length / 2)]; }));
}

export function useKamera() {
  const video = useRef(null);
  const stream = useRef(null);
  const [status, setStatus] = useState('mati'); // mati | minta | siap | galat

  const berhenti = useCallback(() => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    setStatus('mati');
  }, []);

  const mulai = useCallback(async () => {
    setStatus('minta');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('tidak didukung');
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 960 } }, audio: false });
      stream.current = s;
      if (video.current) { video.current.srcObject = s; await video.current.play().catch(() => {}); }
      setStatus('siap');
    } catch { setStatus('galat'); }
  }, []);

  // Elemen <video> bisa baru terpasang setelah stream didapat
  const pasangVideo = useCallback((el) => {
    video.current = el;
    if (el && stream.current && el.srcObject !== stream.current) { el.srcObject = stream.current; el.play().catch(() => {}); }
  }, []);

  useEffect(() => () => { stream.current?.getTracks().forEach((t) => t.stop()); }, []);

  /** Warna rata-rata di titik bidik SAAT INI (tanpa memotret) — untuk pantauan warna live. */
  const sampel = useCallback(() => {
    const v = video.current;
    if (!v || !v.videoWidth) return null;
    try {
      const k = document.createElement('canvas');
      k.width = 96; k.height = 96;
      k.getContext('2d').drawImage(v, 0, 0, 96, 96);
      return ambilWarna(k);
    } catch { return null; }
  }, []);

  /** Jepret dari video langsung → { hex, foto } */
  const jepret = useCallback(() => {
    const v = video.current;
    if (!v || !v.videoWidth) return null;
    const skala = Math.min(1, UKURAN / Math.max(v.videoWidth, v.videoHeight));
    const k = document.createElement('canvas');
    k.width = Math.round(v.videoWidth * skala); k.height = Math.round(v.videoHeight * skala);
    k.getContext('2d').drawImage(v, 0, 0, k.width, k.height);
    return { hex: ambilWarna(k), foto: k.toDataURL('image/jpeg', 0.7) };
  }, []);

  /** Cadangan bila kamera langsung tidak bisa: pilih/ambil foto lewat input file → { hex, foto } */
  const dariFile = useCallback((file) => new Promise((res) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const skala = Math.min(1, UKURAN / Math.max(img.width, img.height));
      const k = document.createElement('canvas');
      k.width = Math.round(img.width * skala); k.height = Math.round(img.height * skala);
      k.getContext('2d').drawImage(img, 0, 0, k.width, k.height);
      URL.revokeObjectURL(url);
      res({ hex: ambilWarna(k), foto: k.toDataURL('image/jpeg', 0.7) });
    };
    img.onerror = () => res(null);
    img.src = url;
  }), []);

  return { pasangVideo, status, mulai, berhenti, jepret, dariFile, sampel };
}
