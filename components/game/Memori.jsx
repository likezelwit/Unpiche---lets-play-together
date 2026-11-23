'use client';
import { useEffect, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, BarWaktu, Pesan } from '@/components/ui';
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

export default function Memori({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const [nyala, setNyala] = useState(null);
  const [masukan, setMasukan] = useState([]);
  const sudahKirim = s.sudahKirim.includes(idPemain);
  const jumlahWarna = Math.min(PAD.length, s.jumlahWarna || 4);
  const padsAktif = PAD.slice(0, jumlahWarna);

  // Animasikan urutan dari server: tiap langkah menyala `langkahMs`
  useEffect(() => {
    setMasukan([]);
    if (s.fase !== 'tonton' || !s.urutan) return;
    const timer = [];
    s.urutan.forEach((p, i) => {
      timer.push(setTimeout(() => {
        setNyala(p);
        putarSuara('button2', { volume: 0.65, rate: 0.85 + p * 0.08 });
      }, 600 + i * s.langkahMs));
      timer.push(setTimeout(() => setNyala(null), 600 + i * s.langkahMs + s.langkahMs * 0.6));
    });
    return () => timer.forEach(clearTimeout);
  }, [s.fase, s.ronde]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (s.fase === 'jeda') {
      putarSuara((s.eliminasi || []).length === 0 ? 'ding' : 'fart', { volume: 0.75 });
    } else if (s.fase === 'selesai') {
      putarSuara('dingFinal', { volume: 0.85 });
    }
  }, [s.fase, s.ronde]); // eslint-disable-line react-hooks/exhaustive-deps

  function tekan(i) {
    if (s.penonton || s.fase !== 'ulang' || !s.sayaHidup || sudahKirim) return;
    getar(22, 'impactLight');
    putarSuara('button2', { volume: 0.7, rate: 0.85 + i * 0.08 });
    setNyala(i); setTimeout(() => setNyala(null), 180);
    const baru = [...masukan, i];
    setMasukan(baru);
    if (baru.length === s.panjang) aksi('kirim', { urutan: baru });
  }

  if (s.fase === 'selesai') {
    const menang = s.pemenang.some((p) => p.id === idPemain);
    return <Layar warna={meta.warna}><Pesan emoji={menang ? '🏆' : '🧠'} judul={menang ? 'Ingatanmu tajam!' : 'Permainan selesai'} isi={`Pemenang: ${s.pemenang.map((p) => p.nama).join(', ')}`} /></Layar>;
  }

  const judul = s.fase === 'tonton' ? 'Perhatikan urutannya…' : s.fase === 'ulang'
    ? (s.penonton ? '👁️ Mode Menonton' : !s.sayaHidup ? '👻 Kamu tersingkir — menonton' : sudahKirim ? 'Menunggu pemain lain…' : `Ulangi! ${masukan.length}/${s.panjang}`)
    : s.eliminasi.length ? `Tersingkir: ${s.eliminasi.map((e) => e.nama).join(', ')}` : 'Semua benar! 🎉';

  return (
    <Layar warna={meta.warna}>
      <p className="font-bold">Ronde {s.ronde} · {jumlahWarna} warna · {s.hidupJumlah} pemain bertahan</p>
      <h2 className="text-center text-3xl font-black leading-tight">{judul}</h2>
      <div className={`grid flex-1 gap-3 ${jumlahWarna > 6 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {padsAktif.map((p, i) => (
          <button key={p.nama} onClick={() => tekan(i)} aria-label={p.nama} disabled={s.penonton || s.fase !== 'ulang' || !s.sayaHidup || sudahKirim}
            style={{ background: p.warna, opacity: nyala === i ? 1 : 0.45, transform: nyala === i ? 'scale(1.04)' : 'scale(1)' }}
            className="min-h-24 rounded-3xl border-4 border-[#1A1033] shadow-[5px_5px_0_#1A1033] transition-all duration-100" />
        ))}
      </div>
      {s.fase === 'ulang' && <BarWaktu sisaMs={s.sisaMs} totalMs={6000 + s.panjang * 1800} versi={s._n} />}
    </Layar>
  );
}

