'use client';
// Memories versi 1 HP: ingat urutan warna (gaya Simon). Tak pakai ronde — terus berjalan, makin lama makin susah.
// Salah = tersingkir; terakhir bertahan menang. Satu HP dipakai bersama (oper saat putar urutan).
import { useEffect, useMemo, useState } from 'react';
import { Layar, Pesan, Kartu } from '@/components/ui';
import { OperHP } from '../kit';
import { antara } from '@/engine/util.js';

const PAD = [
  { warna: '#E53935', nama: 'Merah' }, { warna: '#1E88E5', nama: 'Biru' },
  { warna: '#FDD835', nama: 'Kuning' }, { warna: '#43A047', nama: 'Hijau' },
];
const LANGKAH_MS = 700;

export default function MemoriOff({ pemain, opsi, meta, tambah, selesai }) {
  const [seq, setSeq] = useState(() => [antara(0, 3), antara(0, 3)]);
  const [hidup, setHidup] = useState(() => pemain.map((p) => p.id));
  const [giliran, setGiliran] = useState(0); // index pemain yang sedang menjawab
  const [fase, setFase] = useState('tonton'); // tonton | jawab | hasil | selesai
  const [nyala, setNyala] = useState(null);
  const [masukan, setMasukan] = useState([]);
  const [ronde, setRonde] = useState(1);
  const [eliminasi, setEliminasi] = useState([]);
  const p = (id) => pemain.find((x) => x.id === id);
  const pemainSekarang = p(hidup[giliran]);

  // Animasikan urutan: tiap langkah menyala LANGKAH_MS.
  useEffect(() => {
    setMasukan([]);
    setNyala(null);
    const timer = [];
    seq.forEach((pad, i) => {
      timer.push(setTimeout(() => setNyala(pad), 600 + i * LANGKAH_MS));
      timer.push(setTimeout(() => setNyala(null), 600 + i * LANGKAH_MS + LANGKAH_MS * 0.6));
    });
    // Setelah urutan selesai → masuk fase jawab.
    const selesaiTonton = 600 + seq.length * LANGKAH_MS + 400;
    timer.push(setTimeout(() => setFase('jawab'), selesaiTonton));
    return () => timer.forEach(clearTimeout);
  }, [seq, ronde]); // eslint-disable-line react-hooks/exhaustive-deps

  function tekan(i) {
    if (fase !== 'jawab') return;
    navigator.vibrate?.(30);
    setNyala(i); setTimeout(() => setNyala(null), 180);
    const baru = [...masukan, i];
    setMasukan(baru);
    if (baru.length === seq.length) {
      // Cek jawaban pemain ini.
      const benar = baru.every((v, idx) => v === seq[idx]);
      if (benar) {
        tambah(pemainSekarang.id, 1);
        // Lanjut ke pemain berikutnya (urut hidup).
        const next = (giliran + 1) % hidup.length;
        if (next === 0) {
          // Semua sudah jawab di ronde ini → naik level (tambah 1-2 langkah).
          setRonde((r) => r + 1);
          setSeq((s) => {
            const tambahan = ronde >= 3 ? 2 : 1; // makin lama makin cepat memanjang
            const baru2 = [...s];
            for (let k = 0; k < tambahan; k++) baru2.push(antara(0, 3));
            return baru2;
          });
          setGiliran(0);
        } else {
          setGiliran(next);
        }
        setFase('tonton');
      } else {
        // Salah → tersingkir.
        setEliminasi((e) => [...e, pemainSekarang.id]);
        const hidupBaru = hidup.filter((id) => id !== pemainSekarang.id);
        if (hidupBaru.length <= 1) {
          hidupBaru.forEach((id) => tambah(id, 3));
          setHidup(hidupBaru); setFase('selesai');
          return;
        }
        setHidup(hidupBaru);
        // Posisi giliran: jika giliran terakhir tersingkir, reset ke 0.
        setGiliran((g) => g >= hidupBaru.length ? 0 : g);
        setFase('tonton');
      }
    }
  }

  if (fase === 'selesai') {
    const pemenang = hidup.map(p);
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji="🏆" judul={`${pemenang.map((p) => p.nama).join(', ')} menang!`} isi="Bertahan sampai akhir dengan ingatan terbaik." />
        <Kartu className="text-center">
          <p className="text-sm font-black">Tersingkir:</p>
          <p className="font-bold">{eliminasi.map((id) => p(id).nama).join(', ') || 'Tak ada'}</p>
        </Kartu>
      </Layar>
    );
  }

  const judul = fase === 'tonton' ? 'Perhatikan urutannya…' : `Ulangi! ${masukan.length}/${seq.length}`;
  return (
    <Layar warna={meta.warna}>
      <p className="font-bold">Ronde {ronde} · {seq.length} langkah · {hidup.length} pemain bertahan</p>
      <h2 className="text-center text-3xl font-black leading-tight">{judul}</h2>
      {fase === 'jawab' && (
        <p className="text-center font-bold">Giliran: {pemainSekarang.avatar} {pemainSekarang.nama}</p>
      )}
      <div className="grid flex-1 grid-cols-2 gap-3">
        {PAD.map((pad, i) => (
          <button key={i} onClick={() => tekan(i)} aria-label={pad.nama} disabled={fase !== 'jawab'}
            style={{ background: pad.warna, opacity: nyala === i ? 1 : 0.45, transform: nyala === i ? 'scale(1.04)' : 'scale(1)' }}
            className="min-h-32 rounded-3xl border-4 border-[#1A1033] shadow-[5px_5px_0_#1A1033] transition-all duration-100" />
        ))}
      </div>
      {fase === 'tonton' && <p className="text-center font-bold">👀 Semua perhatikan urutan yang menyala.</p>}
    </Layar>
  );
}
