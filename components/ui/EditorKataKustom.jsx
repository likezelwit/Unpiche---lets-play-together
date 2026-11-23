'use client';
// components/ui/EditorKataKustom.jsx — Editor kata/kartu kustom untuk Siapa Dalangnya?, Kata di Dahi, Tabu, dan Jujur atau Berani.
import { useState } from 'react';
import { ChevronDown, ChevronUp, PenLine, Plus, X } from 'lucide-react';
import { getar, putarSuara } from '@/lib/efek';
import { bersihTeks } from '@/lib/validasi';

const MAKS_KUSTOM = 25;

export default function EditorKataKustom({ gameId, daftar = [], onUbah, disabled = false }) {
  const list = Array.isArray(daftar) ? daftar : [];
  const [buka, setBuka] = useState(list.length > 0);
  const [teks1, setTeks1] = useState('');
  const [teks2, setTeks2] = useState('');
  const [tipeJB, setTipeJB] = useState('jujur');

  const tambahItem = (e) => {
    e?.preventDefault?.();
    if (disabled || list.length >= MAKS_KUSTOM) return;
    const a = bersihTeks(teks1, 50).replace(/\|/g, ' ');
    if (!a) return;

    let hasil = a;
    if (gameId === 'penyusup') {
      const b = bersihTeks(teks2, 40).replace(/\|/g, ' ');
      if (b && b.toLowerCase() !== a.toLowerCase()) hasil = `${a} | ${b}`;
    } else if (gameId === 'tabu') {
      const b = bersihTeks(teks2, 45).replace(/\|/g, ',');
      if (b) hasil = `${a} | ${b}`;
    } else if (gameId === 'jujur_berani') {
      const isi = bersihTeks(teks1, 78).replace(/^(jujur|berani)\s*:\s*/i, '');
      if (!isi) return;
      hasil = `${tipeJB}: ${isi}`;
    } else {
      hasil = bersihTeks(teks1, 85);
    }

    if (!hasil || list.includes(hasil)) return;
    getar(15, 'impactLight');
    putarSuara('plus', { volume: 0.65 });
    onUbah([...list, hasil.slice(0, 90)]);
    setTeks1('');
    setTeks2('');
  };

  const hapusItem = (idx) => {
    if (disabled) return;
    getar(12, 'impactLight');
    putarSuara('remove', { volume: 0.65 });
    onUbah(list.filter((_, i) => i !== idx));
  };

  return (
    <div className="rounded-2xl border-4 border-[#1A1033] bg-[#FFF8E7] p-3 text-[#1A1033]">
      <button
        type="button"
        onClick={() => { getar(10, 'impactLight'); putarSuara('panelTap', { volume: 0.55 }); setBuka((v) => !v); }}
        className="flex w-full items-center justify-between gap-2 text-left"
        aria-expanded={buka}
      >
        <span className="inline-flex items-center gap-1.5 text-sm font-black">
          <PenLine className="h-4 w-4 shrink-0" />
          <span>Kata &amp; Kartu Kustom ({list.length})</span>
        </span>
        <span className="inline-flex items-center gap-1 rounded-lg border-2 border-[#1A1033] bg-white px-2 py-0.5 text-xs font-black">
          {buka ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          <span>{buka ? 'Tutup' : 'Tambah'}</span>
        </span>
      </button>

      {buka && (
        <div className="mt-3 flex flex-col gap-2.5">
          {!disabled ? (
            <form onSubmit={tambahItem} className="flex flex-col gap-2">
              {gameId === 'jujur_berani' && (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => { getar(10, 'impactLight'); setTipeJB('jujur'); }}
                    className={`rounded-xl border-2 border-[#1A1033] py-1.5 text-xs font-black ${tipeJB === 'jujur' ? 'bg-[#5B2EFF] text-white' : 'bg-white text-[#1A1033]'}`}
                  >
                    🗣️ Jujur
                  </button>
                  <button
                    type="button"
                    onClick={() => { getar(10, 'impactLight'); setTipeJB('berani'); }}
                    className={`rounded-xl border-2 border-[#1A1033] py-1.5 text-xs font-black ${tipeJB === 'berani' ? 'bg-[#FF5C5C] text-white' : 'bg-white text-[#1A1033]'}`}
                  >
                    ⚡ Berani
                  </button>
                </div>
              )}

              <input
                value={teks1}
                onChange={(e) => setTeks1(e.target.value)}
                maxLength={85}
                placeholder={
                  gameId === 'penyusup'
                    ? 'Kata Warga (mis. Kopi Hitam)'
                    : gameId === 'tabu'
                      ? 'Kata Utama (mis. Mie Instan)'
                      : gameId === 'jujur_berani'
                        ? (tipeJB === 'jujur' ? 'Tulis pertanyaan jujur…' : 'Tulis tantangan berani…')
                        : 'Tulis kata tebakan…'
                }
                className="w-full rounded-xl border-2 border-[#1A1033] bg-white px-3 py-2 text-sm font-bold text-[#1A1033] outline-none focus-visible:ring-2 focus-visible:ring-[#5B2EFF]"
              />

              {(gameId === 'penyusup' || gameId === 'tabu') && (
                <input
                  value={teks2}
                  onChange={(e) => setTeks2(e.target.value)}
                  maxLength={45}
                  placeholder={
                    gameId === 'penyusup'
                      ? 'Kata Penyusup (mis. Teh Manis)'
                      : 'Kata terlarang, pisah koma (mis. kuah, telur)'
                  }
                  className="w-full rounded-xl border-2 border-[#1A1033] bg-white px-3 py-2 text-sm font-bold text-[#1A1033] outline-none focus-visible:ring-2 focus-visible:ring-[#5B2EFF]"
                />
              )}

              <button
                type="submit"
                disabled={!teks1.trim() || list.length >= MAKS_KUSTOM}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border-2 border-[#1A1033] bg-[#2EE6A6] px-3 py-2 text-xs font-black text-[#1A1033] shadow-[2px_2px_0_#1A1033] active:translate-y-[1px] disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
                <span>{list.length >= MAKS_KUSTOM ? 'Maksimal 25 kata tercapai' : 'Tambahkan ke dek'}</span>
              </button>
            </form>
          ) : (
            <p className="text-xs font-bold opacity-75">Hanya host yang dapat menambah atau menghapus kata kustom.</p>
          )}

          {list.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {list.map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className="inline-flex max-w-full items-center gap-1 rounded-full border-2 border-[#1A1033] bg-white px-2.5 py-1 text-xs font-black"
                >
                  <span className="truncate">{item}</span>
                  {!disabled && (
                    <button
                      type="button"
                      onClick={() => hapusItem(idx)}
                      aria-label={`Hapus ${item}`}
                      className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[#FF5CA8] text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
