'use client';
// components/ui/Muat.jsx — Loading untuk setiap tindakan. Durasinya mengikuti kecepatan HP & koneksi pengguna:
// cepat → ±0,5 detik; lambat → lebih lama. Sambil loading layar terkunci (sekaligus jadi "cooldown" anti ketuk ganda).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { infoKecepatan, nada } from '@/lib/efek';

const PESAN = ['Menyiapkan…', 'Mengocok kartu…', 'Memanaskan mesin…', 'Merapikan meja…', 'Sebentar ya…', 'Menyalakan lampu…'];
const EMOJI = ['🎲', '🎯', '🃏', '🎪', '🎨', '🕹️'];

const Konteks = createContext({ jalankan: (fn) => fn?.(), otomatis: false });
export const useMuat = () => useContext(Konteks);

export function MuatProvider({ otomatis = false, children }) {
  const [tampil, setTampil] = useState(null); // { pesan, emoji, lambat }
  const sibuk = useRef(false);
  const dorong = useRef(0);

  const jalankan = useCallback(async (fn, { pesan } = {}) => {
    if (sibuk.current) return;
    sibuk.current = true;
    const { durasi, lambat } = infoKecepatan();
    const i = (dorong.current++) % PESAN.length;
    setTampil({ pesan: pesan || PESAN[i], emoji: EMOJI[i], lambat });
    nada(520, 70, 'square', 0.08);
    const mulai = performance.now();
    await new Promise((r) => setTimeout(r, durasi));
    let hasil;
    try { hasil = await fn?.(); } catch (e) { console.error(e); }
    // Bila tindakan async (mis. menyambung ke server) lebih lama dari durasi, overlay ikut bertahan sampai selesai (await di atas)
    const sisa = 200 - (performance.now() - mulai - durasi); // jeda kecil agar transisi layar terlihat
    if (sisa > 0) await new Promise((r) => setTimeout(r, sisa));
    sibuk.current = false;
    setTampil(null);
    return hasil;
  }, []);

  const nilai = useMemo(() => ({ jalankan, otomatis }), [jalankan, otomatis]);
  return (
    <Konteks.Provider value={nilai}>
      {children}
      {tampil && (
        <div className="fixed inset-0 z-[100] grid place-items-center bg-[#1A1033]/75 backdrop-blur-[2px]" role="status" aria-live="polite" aria-label="Memuat">
          <div className="anim-pop flex w-[78%] max-w-xs flex-col items-center gap-3 rounded-3xl border-4 border-[#1A1033] bg-[#FFE14D] p-6 text-center shadow-[6px_6px_0_#1A1033]">
            <div className="relative grid h-20 w-20 place-items-center">
              <div className="absolute inset-0 animate-spin rounded-full border-8 border-[#1A1033]/20 border-t-[#1A1033]" />
              <span className="text-3xl">{tampil.emoji}</span>
            </div>
            <p className="text-xl font-black">{tampil.pesan}</p>
            {tampil.lambat && <p className="text-sm font-bold">Koneksi / HP-mu agak lambat, tunggu sebentar ya…</p>}
          </div>
        </div>
      )}
    </Konteks.Provider>
  );
}
