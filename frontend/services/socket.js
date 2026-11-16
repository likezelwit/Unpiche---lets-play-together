// ============================================================
// services/socket.js — Koneksi Socket.io singleton untuk frontend
// Semua komponen memakai instance ini agar hemat koneksi.
// ============================================================
import { io } from 'socket.io-client';

const URL_SERVER = process.env.NEXT_PUBLIC_URL_SERVER || 'http://localhost:4000';

// Satu socket global untuk seluruh aplikasi
export const soket = io(URL_SERVER, {
  transports: ['websocket', 'polling'],
  reconnectionAttempts: 5,      // coba sambungkan lagi saat koneksi putus
  reconnectionDelay: 1000,
});

// Helper emit + tunggu ack dari server (promise)
export function emitTungguAck(namaEvent, data) {
  return new Promise((selesai) => {
    soket.emit(namaEvent, data, (respons) => selesai(respons ?? { ok: false }));
  });
}
