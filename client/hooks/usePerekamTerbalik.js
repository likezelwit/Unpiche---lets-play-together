'use client';
// Rekam suara (MediaRecorder) lalu balik buffer-nya (WebAudio) dan putar. Butuh HTTPS atau localhost.
import { useEffect, useRef, useState } from 'react';

export function usePerekamTerbalik(batasDetik = 6) {
  const [status, setStatus] = useState('diam'); // diam | merekam | siap | galat
  const ref = useRef({ rec: null, chunks: [], ctx: null, buffer: null, sumber: null });

  async function mulaiRekam() {
    try {
      const r = ref.current;
      r.ctx = r.ctx || new (window.AudioContext || window.webkitAudioContext)(); // dibuat saat klik agar tidak di-suspend
      await r.ctx.resume();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      r.chunks = [];
      rec.ondataavailable = (e) => r.chunks.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        try {
          const ab = await new Blob(r.chunks, { type: rec.mimeType }).arrayBuffer();
          const buf = await r.ctx.decodeAudioData(ab);
          for (let c = 0; c < buf.numberOfChannels; c++) buf.getChannelData(c).reverse(); // ← inti permainan
          r.buffer = buf;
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
  function putar() {
    const { ctx, buffer } = ref.current;
    if (!buffer) return;
    ctx.resume?.();
    try { ref.current.sumber?.stop(); } catch {}
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    src.start();
    ref.current.sumber = src;
  }
  useEffect(() => () => { try { ref.current.sumber?.stop(); } catch {} }, []);

  return { status, mulaiRekam, berhenti, putar };
}
