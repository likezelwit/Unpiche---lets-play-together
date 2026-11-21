'use client';
import { useEffect, useRef, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, BarWaktu, Pesan, Kartu } from '@/components/ui';
import { putarSuara } from '@/lib/efek';

const IKON = { naik: '⬆️ lebih tinggi', turun: '⬇️ lebih rendah', benar: '🎯 TEPAT!', lewat: '⏭️ lewat' };

export default function TebakAngka({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const [angka, setAngka] = useState('');
  const sayaGiliran = s.giliranId === idPemain;
  const prevLenRef = useRef(0);
  const riwLen = s.riwayat?.length ?? 0;

  useEffect(() => {
    prevLenRef.current = 0;
  }, [s.rondeKe]);

  useEffect(() => {
    if (riwLen > prevLenRef.current && riwLen > 0) {
      const akhir = s.riwayat[riwLen - 1];
      if (akhir?.petunjuk === 'naik') putarSuara('button1', { volume: 0.65 });
      else if (akhir?.petunjuk === 'turun') putarSuara('minus', { volume: 0.65 });
      else if (akhir?.petunjuk === 'lewat') putarSuara('clockChime', { volume: 0.65 });
    }
    prevLenRef.current = riwLen;
  }, [riwLen]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (s.fase === 'hasil') putarSuara('ding', { volume: 0.85 });
  }, [s.fase, s.rondeKe]);

  if (s.fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="🎉" judul="Semua ronde selesai!" /></Layar>;
  if (s.fase === 'hasil') {
    return <Layar warna={meta.warna}><Pesan emoji="🎯" judul={`${s.pemenangNama} menebak angka ${s.rahasia}!`} isi="+3 poin" /></Layar>;
  }

  return (
    <Layar warna={meta.warna}>
      <p className="font-bold">Ronde {s.rondeKe} dari {s.total}</p>
      <Kartu className="text-center">
        <p className="text-sm font-black">Angka rahasia ada di antara</p>
        <p className="text-6xl font-black tabular-nums">{s.min} – {s.max}</p>
      </Kartu>
      <ul className="flex flex-col gap-1">
        {s.riwayat.map((r, i) => (
          <li key={i} className="anim-naik flex justify-between rounded-lg border-2 border-[#1A1033] bg-white px-3 py-1 font-bold">
            <span>{r.nama}: {r.angka ?? '—'}</span><span>{IKON[r.petunjuk]}</span>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-col gap-3">
        {sayaGiliran ? (
          <form onSubmit={(e) => { e.preventDefault(); aksi('tebak', { angka: Number(angka) }); setAngka(''); }} className="flex flex-col gap-3">
            <p className="text-2xl font-black">Giliranmu menebak!</p>
            <input type="number" inputMode="numeric" min={s.min} max={s.max} value={angka} onChange={(e) => setAngka(e.target.value)} autoFocus
              className="rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-3 text-center text-4xl font-black outline-none" />
            <Tombol type="submit" warna="#1A1033" disabled={angka === '' || Number(angka) < s.min || Number(angka) > s.max}>Tebak!</Tombol>
          </form>
        ) : <p className="text-center text-xl font-black">Giliran {s.giliranNama}…</p>}
        <BarWaktu sisaMs={s.sisaMs} totalMs={20000} versi={s._n} />
      </div>
    </Layar>
  );
}
