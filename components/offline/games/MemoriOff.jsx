'use client';
// Memories versi 1 HP: ingat urutan warna (gaya Simon). Tak pakai ronde — terus berjalan, makin lama makin susah.
// Revisi: makin lama makin cepat + jumlah warna bertambah (mulai 3, naik ke 4, 5, 6) seiring naik level.
// Salah = tersingkir; terakhir bertahan menang. Satu HP dipakai bersama (oper saat putar urutan).
import { useEffect, useMemo, useState } from 'react';
import { Layar, Pesan, Kartu } from '@/components/ui';
import { OperHP } from '../kit';
import { antara } from '@/engine/util.js';

// Pool warna yang akan ditambah seiring level. Mulai dengan 3, nanti 4, 5, 6.
const SEMUA_PAD = [
  { warna: '#E53935', nama: 'Merah' }, { warna: '#1E88E5', nama: 'Biru' },
  { warna: '#FDD835', nama: 'Kuning' }, { warna: '#43A047', nama: 'Hijau' },
  { warna: '#FF7043', nama: 'Oranye' }, { warna: '#8E24AA', nama: 'Ungu' },
];
const LANGKAH_MS = 720;
// Jumlah pad aktif per ronde: ronde 1-2 = 3, 3-5 = 4, 6-9 = 5, 10+ = 6.
const jumlahPad = (r) => (r >= 10 ? 6 : r >= 6 ? 5 : r >= 3 ? 4 : 3);

export default function MemoriOff({ pemain, opsi, meta, tambah, selesai }) {
  const padAktif = useMemo(() => SEMUA_PAD.slice(0, jumlahPad(1)), []);
  const [seq, setSeq] = useState(() => [antara(0, 2), antara(0, 2)]); // pakai indeks 0..2 awalnya
  const [hidup, setHidup] = useState(() => pemain.map((p) => p.id));
  const [giliran, setGiliran] = useState(0); // index pemain yang sedang menjawab
  const [fase, setFase] = useState('tonton'); // tonton | jawab | hasil | selesai
  const [nyala, setNyala] = useState(null);
  const [masukan, setMasukan] = useState([]);
  const [ronde, setRonde] = useState(1);
  const [eliminasi, setEliminasi] = useState([]);
  const [pad, setPad] = useState(padAktif);
  const p = (id) => pemain.find((x) => x.id === id);
  const pemainSekarang = p(hidup[giliran]);
  const langkahMs = Math.max(360, LANGKAH_MS - ronde * 18); // makin lama makin cepat

  // Naik level: perbarui jumlah pad aktif sesuai ronde.
  useEffect(() => { setPad(SEMUA_PAD.slice(0, jumlahPad(ronde))); }, [ronde]);

  // Animasikan urutan: tiap langkah menyala langkahMs.
  useEffect(() => {
    setMasukan([]);
    setNyala(null);
    const timer = [];
    seq.forEach((idx, i) => {
      timer.push(setTimeout(() => setNyala(idx), 600 + i * langkahMs));
      timer.push(setTimeout(() => setNyala(null), 600 + i * langkahMs + langkahMs * 0.6));
    });
    const selesaiTonton = 600 + seq.length * langkahMs + 400;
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
      const benar = baru.every((v, idx) => v === seq[idx]);
      if (benar) {
        tambah(pemainSekarang.id, 1);
        const next = (giliran + 1) % hidup.length;
        if (next === 0) {
          // Semua sudah jawab di ronde ini → naik level (tambah 1-2 langkah + mungkin tambah warna baru).
          setRonde((r) => r + 1);
          setSeq((s) => {
            const tambahan = ronde >= 3 ? 2 : 1;
            const maxIdx = jumlahPad(ronde + 1) - 1;
            const baru2 = [...s];
            for (let k = 0; k < tambahan; k++) baru2.push(antara(0, maxIdx));
            return baru2;
          });
          setGiliran(0);
        } else {
          setGiliran(next);
        }
        setFase('tonton');
      } else {
        setEliminasi((e) => [...e, pemainSekarang.id]);
        const hidupBaru = hidup.filter((id) => id !== pemainSekarang.id);
        if (hidupBaru.length <= 1) {
          hidupBaru.forEach((id) => tambah(id, 3));
          setHidup(hidupBaru); setFase('selesai');
          return;
        }
        setHidup(hidupBaru);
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
      <p className="font-bold">Level {ronde} · {seq.length} langkah · {pad.length} warna · {hidup.length} pemain bertahan</p>
      <h2 className="text-center text-3xl font-black leading-tight">{judul}</h2>
      {fase === 'jawab' && (
        <p className="text-center font-bold">Giliran: {pemainSekarang.avatar} {pemainSekarang.nama}</p>
      )}
      <div className="grid flex-1 grid-cols-2 gap-3">
        {pad.map((pd, i) => (
          <button key={i} onClick={() => tekan(i)} aria-label={pd.nama} disabled={fase !== 'jawab'}
            style={{ background: pd.warna, opacity: nyala === i ? 1 : 0.45, transform: nyala === i ? 'scale(1.04)' : 'scale(1)' }}
            className="min-h-32 rounded-3xl border-4 border-[#1A1033] shadow-[5px_5px_0_#1A1033] transition-all duration-100" />
        ))}
      </div>
      {fase === 'tonton' && <p className="text-center font-bold">👀 Semua perhatikan urutan yang menyala. Makin lama makin cepat & warna bertambah!</p>}
    </Layar>
  );
}
