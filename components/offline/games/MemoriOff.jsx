'use client';
// Memories versi 1 HP: ingat urutan warna (gaya Simon). Tak pakai ronde — terus berjalan, makin lama makin susah.
// Salah = tersingkir; terakhir bertahan menang. Satu HP dipakai bersama (oper saat putar urutan).
import { useEffect, useState } from 'react';
import { Layar, Tombol, Pesan, Kartu } from '@/components/ui';
import ComboStreak, { hitungKelipatanCombo } from '@/components/ui/ComboStreak';
import { antara } from '@/engine/util.js';
import { getar, putarSuara } from '@/lib/efek';

const PAD = [
  { warna: '#E53935', nama: 'Merah' },
  { warna: '#1E88E5', nama: 'Biru' },
  { warna: '#FDD835', nama: 'Kuning' },
  { warna: '#43A047', nama: 'Hijau' },
  { warna: '#8E24AA', nama: 'Ungu' },
  { warna: '#FB8C00', nama: 'Oranye' },
  { warna: '#EC407A', nama: 'Pink' },
  { warna: '#00ACC1', nama: 'Cyan' },
  { warna: '#795548', nama: 'Cokelat' },
];

export default function MemoriOff({ pemain, meta, tambah, selesai }) {
  const [seq, setSeq] = useState(() => [antara(0, 3), antara(0, 3)]);
  const [hidup, setHidup] = useState(() => pemain.map((p) => p.id));
  const [giliran, setGiliran] = useState(0); // index pemain yang sedang menjawab
  const [fase, setFase] = useState('tonton'); // tonton | jawab | selesai
  const [nyala, setNyala] = useState(null);
  const [masukan, setMasukan] = useState([]);
  const [ronde, setRonde] = useState(1);
  const [eliminasi, setEliminasi] = useState([]);
  const [streakMap, setStreakMap] = useState({});
  const p = (id) => pemain.find((x) => x.id === id);
  const pemainSekarang = p(hidup[giliran]);

  // Warna aktif bertambah tiap ronde (4 -> 5 -> 6 ... sampai 9) dan tempo makin cepat
  const jumlahWarna = Math.min(PAD.length, 4 + Math.max(0, ronde - 2));
  const langkahMs = Math.max(340, 700 - (ronde - 1) * 45);
  const padsAktif = PAD.slice(0, jumlahWarna);

  // Animasikan urutan: tiap langkah menyala langkahMs.
  useEffect(() => {
    if (fase !== 'tonton') return;
    setMasukan([]);
    setNyala(null);
    const timer = [];
    seq.forEach((pad, i) => {
      timer.push(setTimeout(() => {
        setNyala(pad);
        putarSuara('button2', { volume: 0.65, rate: 0.85 + pad * 0.08 });
      }, 600 + i * langkahMs));
      timer.push(setTimeout(() => setNyala(null), 600 + i * langkahMs + langkahMs * 0.6));
    });
    const selesaiTonton = 600 + seq.length * langkahMs + 400;
    timer.push(setTimeout(() => setFase('jawab'), selesaiTonton));
    return () => timer.forEach(clearTimeout);
  }, [seq, ronde, giliran, fase, langkahMs]);

  function tekan(i) {
    if (fase !== 'jawab') return;
    getar(20, 'impactLight');
    putarSuara('button2', { volume: 0.7, rate: 0.85 + i * 0.08 });
    setNyala(i); setTimeout(() => setNyala(null), 180);
    const baru = [...masukan, i];
    setMasukan(baru);
    if (baru.length === seq.length) {
      const benar = baru.every((v, idx) => v === seq[idx]);
      if (benar) {
        putarSuara('ding', { volume: 0.8 });
        const nextStreak = (streakMap[pemainSekarang.id] || 0) + 1;
        const mult = hitungKelipatanCombo(nextStreak);
        setStreakMap((m) => ({ ...m, [pemainSekarang.id]: nextStreak }));
        getar(nextStreak >= 2 ? [20, 20, 40] : 25, 'impactMedium');
        tambah(pemainSekarang.id, mult);
        const next = (giliran + 1) % hidup.length;
        if (next === 0) {
          const rondeBerikut = ronde + 1;
          const warnaBerikut = Math.min(PAD.length, 4 + Math.max(0, rondeBerikut - 2));
          setRonde(rondeBerikut);
          setSeq((s) => {
            const tambahan = ronde >= 3 ? 2 : 1;
            const baru2 = [...s];
            for (let k = 0; k < tambahan; k++) baru2.push(antara(0, warnaBerikut - 1));
            return baru2;
          });
          setGiliran(0);
        } else {
          setGiliran(next);
        }
        setFase('tonton');
      } else {
        setStreakMap((m) => ({ ...m, [pemainSekarang.id]: 0 }));
        setEliminasi((e) => [...e, pemainSekarang.id]);
        const hidupBaru = hidup.filter((id) => id !== pemainSekarang.id);
        if (hidupBaru.length <= 1) {
          getar([40, 30, 80], 'impactHeavy');
          putarSuara('dingFinal', { volume: 0.85 });
          hidupBaru.forEach((id) => tambah(id, 3));
          setHidup(hidupBaru); setFase('selesai');
          return;
        }
        getar([55, 30, 55], 'impactHeavy');
        putarSuara('fart', { volume: 0.75 });
        setHidup(hidupBaru);
        setGiliran((g) => (g >= hidupBaru.length ? 0 : g));
        setFase('tonton');
      }
    }
  }

  if (fase === 'selesai') {
    const pemenang = hidup.map(p);
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji="🏆" judul={`${pemenang.map((x) => x.nama || 'Pemain').join(', ')} menang!`} isi="Bertahan sampai akhir dengan ingatan terbaik." />
        <Kartu className="text-center">
          <p className="text-sm font-black">Tersingkir:</p>
          <p className="font-bold">{eliminasi.map((id) => p(id)?.nama || 'Pemain').join(', ') || 'Tak ada'}</p>
        </Kartu>
        <Tombol warna="#1A1033" className="mt-auto" onClick={() => selesai()}>Lihat hasil akhir 🏆</Tombol>
      </Layar>
    );
  }

  const judul = fase === 'tonton' ? 'Perhatikan urutannya…' : `Ulangi! ${masukan.length}/${seq.length}`;
  return (
    <Layar warna={meta.warna}>
      <p className="font-bold">Ronde {ronde} · {seq.length} langkah · {jumlahWarna} warna · {hidup.length} pemain bertahan</p>
      <h2 className="text-center text-3xl font-black leading-tight">{judul}</h2>
      {fase === 'jawab' && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <p className="text-center font-bold">Giliran: {pemainSekarang.avatar} {pemainSekarang.nama}</p>
          <ComboStreak streak={streakMap[pemainSekarang.id] || 0} compact />
        </div>
      )}
      <div className={`grid flex-1 gap-3 ${jumlahWarna > 6 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {padsAktif.map((pad, i) => (
          <button key={pad.nama} onClick={() => tekan(i)} aria-label={pad.nama} disabled={fase !== 'jawab'}
            style={{ background: pad.warna, opacity: nyala === i ? 1 : 0.45, transform: nyala === i ? 'scale(1.04)' : 'scale(1)' }}
            className="min-h-24 rounded-3xl border-4 border-[#1A1033] shadow-[5px_5px_0_#1A1033] transition-all duration-100" />
        ))}
      </div>
      {fase === 'tonton' && <p className="text-center font-bold">👀 Semua perhatikan urutan yang menyala.</p>}
    </Layar>
  );
}
