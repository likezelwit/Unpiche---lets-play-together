'use client';
import { useEffect, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, BarWaktu, Pesan, Kartu } from '@/components/ui';

export default function CocokkanWarna({ s, meta }) {
  const { aksi } = usePermainan();
  const [kunci, setKunci] = useState(false);

  // Server menahan jawaban selama masa penalti; klien ikut menonaktifkan tombol agar terasa jelas
  useEffect(() => {
    if (!s.kunciMs) return setKunci(false);
    setKunci(true);
    const t = setTimeout(() => setKunci(false), s.kunciMs);
    return () => clearTimeout(t);
  }, [s.kunciMs, s._n]);

  if (s.fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="⏱️" judul="Waktu habis!" isi="Cek papan skor di atas." /></Layar>;

  return (
    <Layar warna={kunci ? '#FF9A9A' : meta.warna} className="transition-colors">
      <BarWaktu sisaMs={s.sisaMs} totalMs={null} versi={s._n} />
      <p className="text-center text-lg font-black">Tekan warna TINTA-nya, bukan tulisannya!</p>
      <Kartu className="flex flex-1 items-center justify-center">
        <div key={s._n} className="anim-pop text-7xl font-black" style={{ color: s.soal.hex, WebkitTextStroke: s.soal.hex === '#FDD835' ? '2px #1A1033' : 0 }}>{s.soal.kata}</div>
      </Kartu>
      <div className="grid grid-cols-3 gap-3">
        {s.warna.map((w) => (
          <button key={w.kunci} disabled={kunci} aria-label={w.nama} onClick={() => aksi('jawab', { warna: w.kunci })}
            style={{ background: w.hex }}
            className="h-20 rounded-2xl border-4 border-[#1A1033] shadow-[4px_4px_0_#1A1033] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#1A1033] disabled:opacity-40" />
        ))}
      </div>
    </Layar>
  );
}
