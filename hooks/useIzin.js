'use client';
// hooks/useIzin.js — Cek & minta izin kamera, mikrofon, sensor orientasi, notifikasi.
// Status tersimpan di lib/pengaturan (cache), supaya pop-up "izin belum diberikan" tak muncul ulang.

import { useEffect, useState } from 'react';
import { PENGATURAN_BAWAAN, bacaPengaturan, tulisPengaturan, langgananPengaturan } from '@/lib/pengaturan.js';

/** Cek status izin sebuah fitur lewat Permissions API (bila didukung). */
async function cekNama(nama) {
  try {
    if (!navigator.permissions || !navigator.permissions.query) return null;
    const r = await navigator.permissions.query({ name: nama });
    return r.state; // 'granted' | 'denied' | 'prompt'
  } catch { return null; }
}

/** Minta izin kamera saja. */
export async function mintaIzinKamera() {
  let status = 'tidakAda';
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('tidakAda');
    const v = await navigator.mediaDevices.getUserMedia({ video: true });
    v.getTracks().forEach((t) => t.stop());
    status = 'diberikan';
  } catch (e) {
    status = e?.name === 'NotFoundError' ? 'tidakAda' : 'ditolak';
  }
  tulisPengaturan({ izinKamera: status, izinkanKamera: status === 'diberikan' });
  return status;
}

/** Minta izin mikrofon saja. */
export async function mintaIzinMikrofon() {
  let status = 'tidakAda';
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('tidakAda');
    const a = await navigator.mediaDevices.getUserMedia({ audio: true });
    a.getTracks().forEach((t) => t.stop());
    status = 'diberikan';
  } catch (e) {
    status = e?.name === 'NotFoundError' ? 'tidakAda' : 'ditolak';
  }
  tulisPengaturan({ izinMikrofon: status, izinkanMikrofon: status === 'diberikan' });
  return status;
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
    if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError' || e.name === 'NotFoundError')) {
      hasil.mikrofon = await mintaIzinMikrofon();
      hasil.kamera = await mintaIzinKamera();
    } else { hasil.kamera = 'ditolak'; hasil.mikrofon = 'ditolak'; }
  }
  tulisPengaturan({
    izinKamera: hasil.kamera,
    izinMikrofon: hasil.mikrofon,
    izinkanKamera: hasil.kamera === 'diberikan',
    izinkanMikrofon: hasil.mikrofon === 'diberikan',
  });
  return hasil;
}

/** Minta izin sensor orientasi (iOS perlu requestPermission). */
export async function mintaIzinSensor() {
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      const r = await DeviceOrientationEvent.requestPermission();
      const s = r === 'granted' ? 'diberikan' : 'ditolak';
      tulisPengaturan({ izinSensor: s, izinkanSensor: s === 'diberikan' });
      return s;
    }
    tulisPengaturan({ izinSensor: 'diberikan', izinkanSensor: true });
    return 'diberikan';
  } catch { tulisPengaturan({ izinSensor: 'ditolak', izinkanSensor: false }); return 'ditolak'; }
}

/** Minta izin notifikasi. */
export async function mintaIzinNotifikasi() {
  try {
    if (!('Notification' in window)) { tulisPengaturan({ izinNotifikasi: 'tidakAda' }); return 'tidakAda'; }
    if (Notification.permission === 'granted') { tulisPengaturan({ izinNotifikasi: 'diberikan', izinkanNotifikasi: true }); return 'diberikan'; }
    const r = await Notification.requestPermission();
    const s = r === 'granted' ? 'diberikan' : 'ditolak';
    tulisPengaturan({ izinNotifikasi: s, izinkanNotifikasi: s === 'diberikan' });
    return s;
  } catch { tulisPengaturan({ izinNotifikasi: 'ditolak', izinkanNotifikasi: false }); return 'ditolak'; }
}

/** Toggle izinkan/tidak diizinkan di level aplikasi untuk kategori izin. */
export async function aturIzinKategori(kategori, izinkan) {
  if (!izinkan) {
    if (kategori === 'kamera') tulisPengaturan({ izinkanKamera: false, izinKamera: 'ditolak' });
    if (kategori === 'mikrofon') tulisPengaturan({ izinkanMikrofon: false, izinMikrofon: 'ditolak' });
    if (kategori === 'sensor') tulisPengaturan({ izinkanSensor: false, izinSensor: 'ditolak' });
    if (kategori === 'notifikasi') tulisPengaturan({ izinkanNotifikasi: false, izinNotifikasi: 'ditolak' });
    return 'ditolak';
  }
  if (kategori === 'kamera') return mintaIzinKamera();
  if (kategori === 'mikrofon') return mintaIzinMikrofon();
  if (kategori === 'sensor') return mintaIzinSensor();
  if (kategori === 'notifikasi') return mintaIzinNotifikasi();
  return 'belum';
}

/** Cek status izin saat ini (tanpa memicu prompt) lewat Permissions API + cache pengaturan. */
export async function cekIzinSemua() {
  const p = bacaPengaturan();
  const hasil = {
    kamera: p.izinKamera, mikrofon: p.izinMikrofon, sensor: p.izinSensor, notifikasi: p.izinNotifikasi,
  };
  const [cam, mic, notif] = await Promise.all([cekNama('camera'), cekNama('microphone'), cekNama('notifications')]);
  const map = (s) => (s === 'granted' ? 'diberikan' : s === 'denied' ? 'ditolak' : 'belum');
  if (cam && p.izinkanKamera !== false) hasil.kamera = map(cam);
  if (mic && p.izinkanMikrofon !== false) hasil.mikrofon = map(mic);
  if (notif && p.izinkanNotifikasi !== false) hasil.notifikasi = map(notif);
  tulisPengaturan({ izinKamera: hasil.kamera, izinMikrofon: hasil.mikrofon, izinNotifikasi: hasil.notifikasi });
  return hasil;
}

/** Hook: berlangganan status pengaturan (reaktif). */
export function usePengaturan() {
  const [p, setP] = useState(PENGATURAN_BAWAAN);
  useEffect(() => langgananPengaturan(setP), []);
  return p;
}
