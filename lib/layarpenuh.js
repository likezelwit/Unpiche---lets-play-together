'use client';
// lib/layarpenuh.js — Buka/tutup mode fullscreen + landscape (untuk Dahi Kata).
// Bisa jadi browser tidak mendukung (mis. iOS Safari belum mendukung lock orientation) — aman diabaikan.
export async function bukaLayarPenuhLandscape() {
  try { await document.documentElement.requestFullscreen?.(); } catch {}
  try { await screen.orientation.lock('landscape'); } catch {}
}
export function tutupLayarPenuhLandscape() {
  try { screen.orientation.unlock?.(); } catch {}
  try { if (document.fullscreenElement) document.exitFullscreen?.(); } catch {}
}
