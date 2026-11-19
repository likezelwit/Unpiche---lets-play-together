'use client';
import { useEffect, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, BarWaktu, Pesan, Kartu } from '@/components/ui';

// Pool warna; komponen memakai `s.jumlahWarna` buah pertama (makin lama makin banyak).
const SEMUA_PAD = [
  { warna: '#E53935', nama: 'Merah' }, { warna: '#1E88E5', nama: 'Biru' },
  { warna: '#FDD835', nama: 'Kuning' }, { warna: '#43A047', nama: 'Hijau' },
  { warna: '#FF7043', nama: 'Oranye' }, { warna: '#8E24AA', nama: 'Ungu' },
];

export default function Memori({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const [nyala, setNyala] = useState(null);
  const [masukan, setMasukan] = useState([]);
  const sudahKirim = s.sudahKirim.includes(idPemain);
  const pad = SEMUA_PAD.slice(0, s.jumlahWarna || 4);

  // Animasikan urutan dari server: tiap langkah menyala `langkahMs`
  useEffect(() => {
    setMasukan([]);
    if (s.fase !== 'tonton' || !s.urutan) return;
    const timer = [];
    s.urutan.forEach((p, i) => {
      timer.push(setTimeout(() => setNyala(p), 600 + i * s.langkahMs));
      timer.push(setTimeout(() => setNyala(null), 600 + i * s.langkahMs + s.langkahMs * 0.6));
    });
    return () => timer.forEach(clearTimeout);
  }, [s.fase, s.ronde]); // eslint-disable-line react-hooks/exhaustive-deps

  function tekan(i) {
    if (s.fase !== 'ulang' || !s.sayaHidup || sudahKirim) return;
    navigator.vibrate?.(30);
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
    ? (!s.sayaHidup ? '👻 Kamu tersingkir — menonton' : sudahKirim ? 'Menunggu pemain lain…' : `Ulangi! ${masukan.length}/${s.panjang}`)
    : s.eliminasi.length ? `Tersingkir: ${s.eliminasi.map((e) => e.nama).join(', ')}` : 'Semua benar! 🎉';

  return (
    <Layar warna={meta.warna}>
      <p className="font-bold">Level {s.ronde} · {s.panjang} langkah · {pad.length} warna · {s.hidupJumlah} pemain bertahan</p>
      <h2 className="text-center text-3xl font-black leading-tight">{judul}</h2>
      <div className="grid flex-1 grid-cols-2 gap-3">
        {pad.map((p, i) => (
          <button key={i} onClick={() => tekan(i)} aria-label={p.nama} disabled={s.fase !== 'ulang' || !s.sayaHidup || sudahKirim}
            style={{ background: p.warna, opacity: nyala === i ? 1 : 0.45, transform: nyala === i ? 'scale(1.04)' : 'scale(1)' }}
            className="min-h-32 rounded-3xl border-4 border-[#1A1033] shadow-[5px_5px_0_#1A1033] transition-all duration-100" />
        ))}
      </div>
      {s.fase === 'ulang' && <BarWaktu sisaMs={s.sisaMs} totalMs={6000 + s.panjang * 1500} versi={s._n} />}
      {s.fase === 'tonton' && <p className="text-center font-bold">👀 Makin lama makin cepat & warna bertambah!</p>}
    </Layar>
  );
}
