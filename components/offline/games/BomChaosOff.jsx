'use client';
// Bom Chaos versi 1 HP: tantangan muncul, selesai → TAHAN LAYAR 1 DETIK untuk oper ke pemain berikutnya & ganti tantangan.
// Revisi: tambah sound effect "tik tik tik" makin cepat selama bom aktif.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Layar, Tombol, Kartu, Pesan } from '@/components/ui';
import { TahanLayar } from '@/components/ui/interaksi';
import { acak, antara } from '@/engine/util.js';
import { ambilKonten } from '@/engine/konten.js';
import { mulaiTikTik, hentiTikTik } from '@/lib/efek';

export default function BomChaosOff({ pemain, opsi, meta, tambah, selesai }) {
  const urutan = useMemo(() => acak(pemain), []); // eslint-disable-line react-hooks/exhaustive-deps
  const daftar = useRef(ambilKonten('tantangan_bom', 100, { kategori: opsi.kategori }));
  const timerBom = useRef(null);
  const [fase, setFase] = useState('main'); // main | meledak | selesai
  const [pos, setPos] = useState(0);
  const [ronde, setRonde] = useState(1);
  const [oper, setOper] = useState(0);
  const [tantangan, setTantangan] = useState(() => daftar.current.pop());
  const baru = () => daftar.current.pop() ?? 'Bebas! Joget 5 detik!';

  function nyalakan() { clearTimeout(timerBom.current); timerBom.current = setTimeout(() => setFase('meledak'), antara(10, 40) * 1000); }
  useEffect(() => { nyalakan(); return () => clearTimeout(timerBom.current); }, []);
  useEffect(() => { if (fase === 'meledak') { navigator.vibrate?.([200, 80, 200]); urutan.forEach((p, i) => { if (i !== pos) tambah(p.id, 1); }); } }, [fase]); // eslint-disable-line react-hooks/exhaustive-deps

  // Loop suara "tik tik tik" makin cepat selama fase main (bom aktif).
  useEffect(() => {
    if (fase === 'main') { const henti = mulaiTikTik(); return henti; }
    hentiTikTik();
  }, [fase, ronde]);
  useEffect(() => () => hentiTikTik(), []);

  const pegang = urutan[pos], berikut = urutan[(pos + 1) % urutan.length];
  const kelanjutan = () => { if (ronde >= opsi.ronde) { setFase('selesai'); return; } setRonde(ronde + 1); setOper(0); setTantangan(baru()); setFase('main'); nyalakan(); };

  if (fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="🎉" judul="Semua ronde selesai!" /><Tombol warna="#1A1033" onClick={() => selesai()}>Lihat hasil akhir 🏆</Tombol></Layar>;
  if (fase === 'meledak') {
    return (
      <Layar warna="#FF3B3B" className="text-white">
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <div className="anim-ledak text-[9rem] leading-none">💥</div>
          <h2 className="text-4xl font-black">Bom meledak di {pegang.nama}!</h2>
          <p className="text-xl font-bold">{pegang.nama} tidak dapat poin. Yang lain +1 poin. {pegang.nama} mulai ronde berikutnya.</p>
        </div>
        <Tombol warna="#1A1033" onClick={kelanjutan}>{ronde >= opsi.ronde ? 'Lihat hasil 🏆' : 'Ronde berikutnya ➜'}</Tombol>
      </Layar>
    );
  }
  return (
    <TahanLayar ms={1000} label={`Tahan 1 detik: oper ke ${berikut.nama}`} className="min-h-dvh"
      onSelesai={() => { setPos((pos + 1) % urutan.length); setTantangan(baru()); setOper((o) => o + 1); }}>
      <Layar warna="#FFE14D">
        <p className="font-bold">Ronde {ronde} dari {opsi.ronde} · gaya {opsi.kategori}</p>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <div className="anim-goyang text-8xl" style={{ animationDuration: `${Math.max(0.12, 0.3 - oper * 0.02)}s` }}>💣</div>
          <p className="text-lg font-bold">Bom ada di {pegang.avatar} <span className="text-2xl font-black">{pegang.nama}</span></p>
          <Kartu key={tantangan} className="anim-pop w-full"><p className="text-3xl font-black leading-tight">{tantangan}</p></Kartu>
        </div>
        <p className="pb-16 text-center text-lg font-bold">Selesai tantangan? Tahan layar 1 detik → oper ke {berikut.nama}</p>
      </Layar>
    </TahanLayar>
  );
}
