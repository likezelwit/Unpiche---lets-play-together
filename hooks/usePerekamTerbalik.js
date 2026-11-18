'use client';
// Rekam suara (MediaRecorder) lalu balik buffer-nya (WebAudio) dan putar. Butuh HTTPS atau localhost.
// Revisi: mendukung DUA slot rekaman (asli & tiruan) + durasi rekaman + status pemutaran,
// untuk alur baru "pesan suara (VN) ala WhatsApp".
import { useEffect, useRef, useState } from 'react';

export function usePerekamTerbalik(batasDetik = 6) {
  const [status, setStatus] = useState('diam'); // diam | merekam | siap | galat
  const [sedangPutar, setSedangPutar] = useState(false);
  const ref = useRef({ rec: null, chunks: [], ctx: null, buffer: {}, durasi: {}, sumber: null, slot: 'asli' });

  async function mulaiRekam(slot = 'asli') {
    try {
      const r = ref.current;
      r.ctx = r.ctx || new (window.AudioContext || window.webkitAudioContext)(); // dibuat saat klik agar tidak di-suspend
      await r.ctx.resume();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      r.chunks = []; r.slot = slot;
      rec.ondataavailable = (e) => r.chunks.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        try {
          const ab = await new Blob(r.chunks, { type: rec.mimeType }).arrayBuffer();
          const buf = await r.ctx.decodeAudioData(ab);
          for (let c = 0; c < buf.numberOfChannels; c++) buf.getChannelData(c).reverse(); // ← inti permainan
          r.buffer[slot] = buf;
          r.durasi[slot] = Math.round(buf.duration * 1000);
          setStatus('siap');
        } catch { setStatus('galat'); }
      };
      r.rec = rec;
      rec.start();
      setStatus('merekam');
      setTimeout(() => rec.state === 'recording' && rec.stop(), batasDetik * 1000);
    } catch { setStatus('galat'); }
  }
  const berhenti = () => ref.current.rec?.state === 'recording' && ref.current.rec.stop();
  function putar(slot) {
    const { ctx, buffer } = ref.current;
    const buf = buffer[slot ?? ref.current.slot];
    if (!buf) return;
    ctx.resume?.();
    try { ref.current.sumber?.stop(); } catch {}
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.onended = () => setSedangPutar(false);
    src.start();
    ref.current.sumber = src;
    setSedangPutar(true);
  }
  const durasi = (slot) => ref.current.durasi[slot] || 0;
  const ada = (slot) => Boolean(ref.current.buffer[slot]);
  const hapus = (slot) => { delete ref.current.buffer[slot]; delete ref.current.durasi[slot]; };
  useEffect(() => () => { try { ref.current.sumber?.stop(); } catch {} }, []);
  return { status, mulaiRekam, berhenti, putar, durasi, ada, hapus, sedangPutar };
}
