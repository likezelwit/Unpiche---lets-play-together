'use client';
// components/ui/Muat.jsx — Loading untuk setiap tindakan. Durasinya mengikuti kecepatan HP & koneksi pengguna:
// cepat → ±0,2 detik; lambat → lebih lama. Sambil loading layar terkunci (sekaligus jadi "cooldown" anti ketuk ganda).
// Selain itu, ada cooldown universal 0,5 detik untuk SEMUA tombol (termasuk `cepat`/tombol juri) supaya tak kepencet ganda.
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { infoKecepatan, putarSuara } from '@/lib/efek';
import { petakanPesanGalat } from '@/lib/validasi';
import { usePopUp } from './index';

const PESAN = ['Menyiapkan…', 'Mengocok kartu…', 'Memanaskan mesin…', 'Merapikan meja…', 'Sebentar ya…', 'Menyalakan lampu…'];
const EMOJI = ['🎲', '🎯', '🃏', '🎪', '🎨', '🕹️'];

const COOLDOWN_MS = 500; // cooldown anti-ketuk-ganda universal untuk semua tombol

const Konteks = createContext({ jalankan: (fn) => fn?.(), otomatis: false, sibuk: false, cooldown: (fn) => fn });
export const useMuat = () => useContext(Konteks);

export function MuatProvider({ otomatis = false, children }) {
  const [tampil, setTampil] = useState(null); // { pesan, emoji, lambat }
  const [sibuk, setSibuk] = useState(false);
  const sibukRef = useRef(false);
  const dorong = useRef(0);
  const cooldownAktif = useRef(false); // true selama 0,5 detik setelah ketukan tombol apa pun
  const { beritahu } = usePopUp();

  const jalankan = useCallback(async (fn, { pesan } = {}) => {
    if (sibukRef.current) return;
    sibukRef.current = true; setSibuk(true);
    const { durasi, lambat } = infoKecepatan();
    const i = (dorong.current++) % PESAN.length;
    setTampil({ pesan: pesan || PESAN[i], emoji: EMOJI[i], lambat });
    putarSuara('button2', { volume: 0.5 });
    const mulai = performance.now();
    await new Promise((r) => setTimeout(r, durasi));
    let hasil;
    let errorTangkapan = null;
    try {
      hasil = await fn?.();
    } catch (e) {
      errorTangkapan = e;
    }
    const sisa = 200 - (performance.now() - mulai - durasi); // jeda kecil agar transisi layar terlihat
    if (sisa > 0) await new Promise((r) => setTimeout(r, sisa));
    sibukRef.current = false; setSibuk(false);
    setTampil(null);
    if (errorTangkapan) {
      beritahu({
        judul: 'Terjadi Kendala',
        isi: petakanPesanGalat(errorTangkapan, 'bug'),
        emoji: '⚠️',
      });
    }
    return hasil;
  }, [beritahu]);

  // Cooldown 0,5 detik universal: kunci tombol apa pun (termasuk `cepat`) selama 0,5 dtk setelah ditekan.
  // Mencegah ketukan ganda pada tombol sensor/juri/oper yang efeknya berbahaya jika beruntun.
  const cooldown = useCallback((fn) => (...args) => {
    if (sibukRef.current || cooldownAktif.current) return;
    cooldownAktif.current = true;
    setTimeout(() => { cooldownAktif.current = false; }, COOLDOWN_MS);
    return fn?.(...args);
  }, []);

  const nilai = useMemo(() => ({ jalankan, otomatis, sibuk, cooldown }), [jalankan, otomatis, sibuk, cooldown]);
  return (
    <Konteks.Provider value={nilai}>
      {children}
      {tampil && (
        <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/60 backdrop-blur-sm" role="status" aria-live="polite" aria-label="Memuat">
          <div className="anim-pop flex w-[78%] max-w-xs flex-col items-center gap-3 rounded-3xl border border-slate-200 bg-white p-6 text-center text-slate-900 shadow-2xl">
            <div className="relative grid h-20 w-20 place-items-center">
              <div className="absolute inset-0 animate-spin rounded-full border-[6px] border-blue-100 border-t-[#2563EB]" />
              <span className="text-3xl">{tampil.emoji}</span>
            </div>
            <p className="font-display text-lg font-extrabold">{tampil.pesan}</p>
            {tampil.lambat && <p className="text-xs font-semibold text-slate-500">Koneksi / HP-mu agak lambat, tunggu sebentar ya…</p>}
          </div>
        </div>
      )}
    </Konteks.Provider>
  );
}
