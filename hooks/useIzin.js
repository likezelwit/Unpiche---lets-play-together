'use client';
// hooks/useIzin.js — Cek & minta izin kamera, mikrofon, sensor orientasi, notifikasi.
// Status tersimpan di lib/pengaturan (cache), supaya pop-up "izin belum diberikan" tak muncul ulang.

import { useEffect, useState } from 'react';
import { bacaPengaturan, tulisPengaturan, langgananPengaturan } from '@/lib/pengaturan.js';

/** Cek status izin sebuah fitur lewat Permissions API (bila didukung). */
async function cekNama(nama) {
  try {
    if (!navigator.permissions || !navigator.permissions.query) return null;
    const r = await navigator.permissions.query({ name: nama });
    return r.state; // 'granted' | 'denied' | 'prompt'
  } catch { return null; }
}

/** Minta izin kamera + mikrofon sekaligus dengan getUserMedia (memicu prompt native).
    Mengembalikan { kamera, mikrofon } dengan nilai 'diberikan' | 'ditolak' | 'tidakAda'. */
export async function mintaIzinKameraMikrofon() {
  const hasil = { kamera: 'tidakAda', mikrofon: 'tidakAda' };
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    stream.getTracks().forEach((t) => t.stop());
    hasil.kamera = 'diberikan'; hasil.mikrofon = 'diberikan';
  } catch (e) {
    if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) {
      // Coba tahu mana yang ditolak: minta audio saja lalu video saja.
      try {
        const a = await navigator.mediaDevices.getUserMedia({ audio: true });
        a.getTracks().forEach((t) => t.stop()); hasil.mikrofon = 'diberikan';
      } catch { hasil.mikrofon = 'ditolak'; }
      try {
        const v = await navigator.mediaDevices.getUserMedia({ video: true });
        v.getTracks().forEach((t) => t.stop()); hasil.kamera = 'diberikan';
      } catch { hasil.kamera = 'ditolak'; }
    } else if (e && e.name === 'NotFoundError') {
      hasil.kamera = 'tidakAda'; hasil.mikrofon = 'tidakAda';
    } else { hasil.kamera = 'ditolak'; hasil.mikrofon = 'ditolak'; }
  }
  tulisPengaturan({ izinKamera: hasil.kamera, izinMikrofon: hasil.mikrofon });
  return hasil;
}

/** Minta izin sensor orientasi (iOS perlu requestPermission). */
export async function mintaIzinSensor() {
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      const r = await DeviceOrientationEvent.requestPermission();
      const s = r === 'granted' ? 'diberikan' : 'ditolak';
      tulisPengaturan({ izinSensor: s });
      return s;
    }
    // Android: tidak butuh izin eksplisit.
    tulisPengaturan({ izinSensor: 'diberikan' });
    return 'diberikan';
  } catch { tulisPengaturan({ izinSensor: 'ditolak' }); return 'ditolak'; }
}

/** Minta izin notifikasi. */
export async function mintaIzinNotifikasi() {
  try {
    if (!('Notification' in window)) { tulisPengaturan({ izinNotifikasi: 'tidakAda' }); return 'tidakAda'; }
    if (Notification.permission === 'granted') { tulisPengaturan({ izinNotifikasi: 'diberikan' }); return 'diberikan'; }
    const r = await Notification.requestPermission();
    const s = r === 'granted' ? 'diberikan' : 'ditolak';
    tulisPengaturan({ izinNotifikasi: s });
    return s;
  } catch { tulisPengaturan({ izinNotifikasi: 'ditolak' }); return 'ditolak'; }
}

/** Cek status izin saat ini (tanpa memicu prompt) lewat Permissions API + cache pengaturan. */
export async function cekIzinSemua() {
  const p = bacaPengaturan();
  const hasil = {
    kamera: p.izinKamera, mikrofon: p.izinMikrofon, sensor: p.izinSensor, notifikasi: p.izinNotifikasi,
  };
  // Coba segarkan via Permissions API.
  const [cam, mic, notif] = await Promise.all([cekNama('camera'), cekNama('microphone'), cekNama('notifications')]);
  const map = (s) => (s === 'granted' ? 'diberikan' : s === 'denied' ? 'ditolak' : 'belum');
  if (cam) hasil.kamera = map(cam);
  if (mic) hasil.mikrofon = map(mic);
  if (notif) hasil.notifikasi = map(notif);
  tulisPengaturan({ izinKamera: hasil.kamera, izinMikrofon: hasil.mikrofon, izinNotifikasi: hasil.notifikasi });
  return hasil;
}

/** Hook: berlangganan status pengaturan (reaktif). */
export function usePengaturan() {
  const [p, setP] = useState(() => bacaPengaturan());
  useEffect(() => langgananPengaturan(setP), []);
  return p;
}
