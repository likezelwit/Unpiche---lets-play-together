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
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-slate-900">
      <button
        type="button"
        onClick={() => { getar(10, 'impactLight'); putarSuara('panelTap', { volume: 0.55 }); setBuka((v) => !v); }}
        className="flex w-full items-center justify-between gap-2 text-left"
        aria-expanded={buka}
      >
        <span className="inline-flex items-center gap-1.5 text-sm font-extrabold">
          <PenLine className="h-4 w-4 shrink-0 text-[#2563EB]" />
          <span>Kata &amp; Kartu Kustom ({list.length})</span>
        </span>
        <span className="inline-flex items-center gap-1 rounded-xl bg-white px-2.5 py-1 text-xs font-bold text-slate-700 shadow-sm">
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
                    className={`rounded-xl py-2 text-xs font-extrabold transition ${tipeJB === 'jujur' ? 'bg-[#2563EB] text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-700'}`}
                  >
                    🗣️ Jujur
                  </button>
                  <button
                    type="button"
                    onClick={() => { getar(10, 'impactLight'); setTipeJB('berani'); }}
                    className={`rounded-xl py-2 text-xs font-extrabold transition ${tipeJB === 'berani' ? 'bg-rose-500 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-700'}`}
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
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-[#2563EB]"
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
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-[#2563EB]"
                />
              )}

              <button
                type="submit"
                disabled={!teks1.trim() || list.length >= MAKS_KUSTOM}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-extrabold text-white shadow-sm active:scale-[0.98] disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
                <span>{list.length >= MAKS_KUSTOM ? 'Maksimal 25 kata tercapai' : 'Tambahkan ke dek'}</span>
              </button>
            </form>
          ) : (
            <p className="text-xs font-semibold text-slate-500">Hanya host yang dapat menambah atau menghapus kata kustom.</p>
          )}

          {list.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {list.map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className="inline-flex max-w-full items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold shadow-sm"
                >
                  <span className="truncate">{item}</span>
                  {!disabled && (
                    <button
                      type="button"
                      onClick={() => hapusItem(idx)}
                      aria-label={`Hapus ${item}`}
                      className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-rose-100 text-rose-600 hover:bg-rose-500 hover:text-white"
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
