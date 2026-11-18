'use client';
// components/ui/Popup.jsx — Popup buatan sendiri (neo-brutalis) pengganti alert()/confirm() bawaan browser.
// Pemakaian: const { tanya, info } = usePopup();
//   if (await tanya('Keluar dari permainan?', { ya: 'Keluar' })) …
import { createContext, useCallback, useContext, useState } from 'react';

const Konteks = createContext({ tanya: async () => true, info: async () => {} });
export const usePopup = () => useContext(Konteks);

export function PopupProvider({ children }) {
  const [tampil, setTampil] = useState(null); // { judul, isi, ya, tidak, bahaya, selesaikan }

  const tanya = useCallback((isi, o = {}) => new Promise((selesaikan) => {
    setTampil({
      isi, judul: o.judul ?? 'Yakin?', ya: o.ya ?? 'Ya, lanjut', tidak: o.tidak ?? 'Batal',
      bahaya: o.bahaya ?? true, selesaikan,
    });
  }), []);
  const info = useCallback((isi, o = {}) => new Promise((selesaikan) => {
    setTampil({ isi, judul: o.judul ?? 'Info', ya: o.ya ?? 'Oke', tidak: null, bahaya: false, selesaikan });
  }), []);
  const tutup = (hasil) => { if (tampil?.selesaikan) tampil.selesaikan(hasil); setTampil(null); };

  const tombol = 'min-h-[56px] rounded-2xl border-4 border-[#1A1033] px-4 text-lg font-black shadow-[4px_4px_0_#1A1033] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#1A1033]';
  return (
    <Konteks.Provider value={{ tanya, info }}>
      {children}
      {tampil && (
        <div className="fixed inset-0 z-[110] grid place-items-center bg-[#1A1033]/70 p-5 backdrop-blur-[2px]" role="alertdialog" aria-modal="true" aria-label={tampil.judul}>
          <div className="anim-pop w-full max-w-sm rounded-3xl border-4 border-[#1A1033] bg-[#FFF8E7] p-5 shadow-[8px_8px_0_#1A1033]">
            <p className="text-2xl font-black leading-tight">{tampil.judul}</p>
            <p className="mt-2 text-lg font-medium">{tampil.isi}</p>
            <div className={`mt-5 grid gap-3 ${tampil.tidak ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {tampil.tidak && (
                <button onClick={() => tutup(false)} autoFocus className={`${tombol} bg-white text-[#1A1033]`}>{tampil.tidak}</button>
              )}
              <button onClick={() => tutup(true)}
                className={`${tombol} ${tampil.bahaya ? 'bg-[#FF5CA8] text-white' : 'bg-[#5B2EFF] text-white'}`}>{tampil.ya}</button>
            </div>
          </div>
        </div>
      )}
    </Konteks.Provider>
  );
}
