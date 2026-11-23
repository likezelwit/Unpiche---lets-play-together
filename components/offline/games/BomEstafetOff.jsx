'use client';
// Bom Estafet versi 1 HP: sebut sesuatu dari kategori lalu oper HP. Saat meledak, pilih siapa yang memegang → tersingkir.
// Revisi: tambah sfx "tik tik" selama bom aktif; ganti kata (oper) pakai TAHAN LAYAR 0,5 DETIK (bukan tombol biasa).
import { useEffect, useRef, useState } from 'react';
import { Layar, Tombol, Kartu, Pesan } from '@/components/ui';
import { TahanLayar } from '@/components/ui/interaksi';
import { PilihPemain } from '../kit';
import { acak, antara } from '@/engine/util.js';
import { ambilKonten } from '@/engine/konten.js';
import { getar, mulaiTikTik, hentiTikTik, putarSuara } from '@/lib/efek';

export default function BomEstafetOff({ pemain, meta, tambah, selesai }) {
  const kat = useRef(ambilKonten('kategori_estafet', 100));
  const timerBom = useRef(null);
  const [hidup, setHidup] = useState(() => acak(pemain.map((p) => p.id)));
  const [tersingkir, setTersingkir] = useState([]);
  const [fase, setFase] = useState('main'); // main | meledak | hasil | selesai
  const [kategori, setKategori] = useState(() => kat.current.pop());
  const [oper, setOper] = useState(0);
  const p = (id) => pemain.find((x) => x.id === id);

  function nyalakan(n) { clearTimeout(timerBom.current); timerBom.current = setTimeout(() => setFase('meledak'), antara(8, Math.max(14, 8 + n * 3)) * 1000); }
  useEffect(() => { nyalakan(hidup.length); return () => clearTimeout(timerBom.current); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (fase === 'meledak') {
      getar([200, 80, 200], 'impactHeavy');
      putarSuara('explosion', { volume: 0.95 });
    } else if (fase === 'selesai') {
      putarSuara('whistle', { volume: 0.75 });
    }
  }, [fase]);

  // Sfx "tik tik tik" selama fase main (bom aktif).
  useEffect(() => {
    if (fase === 'main') { const henti = mulaiTikTik(); return henti; }
    hentiTikTik();
  }, [fase, kategori]);
  useEffect(() => () => hentiTikTik(), []);

  function singkirkan(id) {
    const sisa = hidup.filter((h) => h !== id), urutKeluar = [...tersingkir, id];
    tambah(id, urutKeluar.length); setTersingkir(urutKeluar); setHidup(sisa);
    if (sisa.length <= 1) { sisa.forEach((h) => tambah(h, pemain.length)); setFase('selesai'); return; }
    setFase('hasil');
  }
  function lagi() { setKategori(kat.current.pop() ?? 'Apa saja!'); setOper(0); setFase('main'); nyalakan(hidup.length); }

  if (fase === 'selesai') {
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji="🏆" judul={`${hidup.map((h) => p(h).nama).join(', ')} bertahan!`} isi="Pemenang terakhir yang tidak kena ledakan." />
        <Tombol warna="#1A1033" onClick={() => selesai()}>Lihat hasil akhir 🏆</Tombol>
      </Layar>
    );
  }
  if (fase === 'hasil') {
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji="🚪" judul={`${p(tersingkir[tersingkir.length - 1]).nama} tersingkir!`} isi={`Sisa ${hidup.length} pemain: ${hidup.map((h) => p(h).nama).join(', ')}`} />
        <Tombol warna="#1A1033" onClick={lagi}>Ronde berikutnya ➜</Tombol>
      </Layar>
    );
  }
  if (fase === 'meledak') {
    return (
      <Layar warna="#FF3B3B" className="text-white">
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <div className="anim-ledak text-[8rem] leading-none">💥</div>
          <h2 className="text-4xl font-black">BOOM!</h2>
          <p className="text-xl font-bold">Siapa yang sedang memegang HP?</p>
        </div>
        <div className="rounded-2xl border-4 border-[#1A1033] bg-[#FFF8E7] p-3 text-[#1A1033]"><PilihPemain daftar={hidup.map(p)} onPilih={singkirkan} /></div>
      </Layar>
    );
  }
  // Fase main: oper pakai TAHAN LAYAR 0,5 DETIK (sebelumnya tombol biasa).
  return (
    <TahanLayar ms={500} label="Tahan 0,5 detik: ganti kategori & oper" className="min-h-dvh"
      onSelesai={() => { putarSuara('whoosh', { volume: 0.8 }); setKategori(kat.current.pop() ?? 'Apa saja!'); setOper((o) => o + 1); }}>
      <Layar warna={meta.warna}>
        <p className="font-bold">Masih main: {hidup.length} pemain</p>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <div className="anim-goyang text-8xl" style={{ animationDuration: `${Math.max(0.12, 0.3 - oper * 0.015)}s` }}>🧨</div>
          <p className="text-lg font-bold">Sebut sesuatu dari kategori, lalu tahan layar 0,5 detik untuk oper!</p>
          <Kartu key={kategori} className="anim-pop w-full"><p className="text-4xl font-black leading-tight">{kategori}</p></Kartu>
          <p className="text-sm font-bold">Tidak boleh mengoper balik ke orang yang baru mengopermu. Tik tik tik… cepat!</p>
        </div>
      </Layar>
    </TahanLayar>
  );
}
