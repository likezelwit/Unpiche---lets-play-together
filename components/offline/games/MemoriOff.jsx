'use client';
// Memori versi 1 HP: urutan warna yang makin PANJANG & makin CEPAT.
// Tidak pakai ronde yang terus bergulir (permintaan revisi): tanpa batas ronde, makin jalan makin susah,
// dan begitu ada yang salah menekan, permainan langsung berakhir → poin per level yang berhasil.
import { useEffect, useRef, useState } from 'react';
import { Layar, Tombol, Pesan, Kartu } from '@/components/ui';
import { OperHP, acak } from '../kit';
import { antara } from '@/engine/util.js';

const PAD = [
  { warna: '#E53935', nama: 'Merah' }, { warna: '#1E88E5', nama: 'Biru' },
  { warna: '#FDD835', nama: 'Kuning' }, { warna: '#43A047', nama: 'Hijau' },
];

export default function MemoriOff({ pemain, meta, tambah, selesai }) {
  const urutanPemain = useRef(acak(pemain.map((p) => p.id)));
  const [gi, setGi] = useState(0);
  const [fase, setFase] = useState('oper'); // oper | tonton | ulang | gagal
  const [urutan, setUrutan] = useState([]);
  const [nyala, setNyala] = useState(null);
  const [masukan, setMasukan] = useState([]);
  const pemainIni = pemain.find((p) => p.id === urutanPemain.current[gi % urutanPemain.current.length]);

  // Animasikan urutan: makin panjang urutannya, makin cepat menyala
  useEffect(() => {
    if (fase !== 'tonton' || !urutan.length) return;
    setMasukan([]);
    const cepat = Math.max(280, 700 - urutan.length * 28);
    const timer = [];
    urutan.forEach((p, i) => {
      timer.push(setTimeout(() => { setNyala(p); navigator.vibrate?.(20); }, 500 + i * cepat));
      timer.push(setTimeout(() => setNyala(null), 500 + i * cepat + cepat * 0.6));
    });
    timer.push(setTimeout(() => setFase('ulang'), 500 + urutan.length * cepat + 250));
    return () => timer.forEach(clearTimeout);
  }, [fase, urutan]); // eslint-disable-line react-hooks/exhaustive-deps

  const mulaiBaru = () => { setUrutan([antara(0, 3), antara(0, 3), antara(0, 3)]); setFase('tonton'); };

  function tekan(i) {
    if (fase !== 'ulang') return;
    navigator.vibrate?.(25);
    setNyala(i); setTimeout(() => setNyala(null), 160);
    const baru = [...masukan, i];
    setMasukan(baru);
    if (urutan[baru.length - 1] !== i) return setFase('gagal'); // salah → berakhir
    if (baru.length === urutan.length) {
      // Berhasil! +1 poin untuk pemain ini, urutan ditambah 1, giliran pindah
      tambah(pemainIni.id, 1);
      setUrutan((u) => [...u, antara(0, 3)]);
      setGi((g) => g + 1);
      setTimeout(() => setFase('tonton'), 450);
    }
  }

  if (fase === 'oper') {
    return (
      <OperHP pemain={pemainIni} warna={meta.warna} kecilNomor="Tanpa batas ronde — makin jalan makin susah!"
        judul="Mulai dari:" isi="Urutan warna akan makin panjang & makin cepat. Salah menekan sekali saja → permainan berakhir!"
        tombol="Aku siap!" onSiap={mulaiBaru} />
    );
  }

  if (fase === 'gagal') {
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji="💥" judul={`Salah di urutan ke-${urutan.length}!`} isi={`Poin sudah masuk untuk tiap level yang berhasil dilewati.`} />
        <Kartu className="text-center font-bold">Level tercapai: {urutan.length} · poin terakhir untuk: {pemainIni.nama}</Kartu>
        <Tombol warna="#1A1033" className="mt-auto" onClick={() => selesai(`Memori berakhir di level ${urutan.length}.`)}>Lihat poin 🏆</Tombol>
      </Layar>
    );
  }

  const judul = fase === 'tonton'
    ? `Perhatikan urutan ke-${urutan.length}…`
    : fase === 'ulang' ? `${pemainIni.nama}, ulangi! (${masukan.length}/${urutan.length})` : 'Siap-siap…';
  return (
    <Layar warna={meta.warna}>
      <p className="font-bold">Level {urutan.length} · giliran {pemainIni.avatar} {pemainIni.nama}</p>
      <h2 className="text-center text-3xl font-black leading-tight">{judul}</h2>
      <div className="grid flex-1 grid-cols-2 gap-3">
        {PAD.map((p, i) => (
          <button key={i} onClick={() => tekan(i)} aria-label={p.nama} disabled={fase !== 'ulang'}
            style={{ background: p.warna, opacity: nyala === i ? 1 : 0.45, transform: nyala === i ? 'scale(1.04)' : 'scale(1)' }}
            className="min-h-32 rounded-3xl border-4 border-[#1A1033] shadow-[5px_5px_0_#1A1033] transition-all duration-100" />
        ))}
      </div>
    </Layar>
  );
}
