'use client';
// Bom Estafet versi 1 HP: sebut sesuatu dari kategori lalu oper HP. Saat meledak, pilih siapa yang memegang → tersingkir.
import { useEffect, useRef, useState } from 'react';
import { Tombol, Pesan } from '@/components/ui';
import { TahanLayar } from '@/components/ui/interaksi';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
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
      <ArenaLayar tema="bom">
        <div className="flex min-h-0 flex-1 flex-col justify-center">
          <Pesan emoji="🏆" judul={`${hidup.map((h) => p(h).nama).join(', ')} bertahan!`} isi="Pemenang terakhir yang selamat dari ledakan." />
        </div>
        <Tombol warna="#2563EB" className="shrink-0" onClick={() => selesai()}>Lihat Hasil Akhir 🏆</Tombol>
      </ArenaLayar>
    );
  }

  if (fase === 'hasil') {
    return (
      <ArenaLayar tema="bom">
        <div className="flex min-h-0 flex-1 flex-col justify-center">
          <Pesan emoji="🚪" judul={`${p(tersingkir[tersingkir.length - 1]).nama} tersingkir!`} isi={`Sisa ${hidup.length} pemain: ${hidup.map((h) => p(h).nama).join(', ')}`} />
        </div>
        <Tombol warna="#2563EB" className="shrink-0" onClick={lagi}>Ronde Berikutnya ➜</Tombol>
      </ArenaLayar>
    );
  }

  if (fase === 'meledak') {
    return (
      <ArenaLayar tema="bomKritis">
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 text-center">
          <div className="anim-ledak text-[6.5rem] leading-none sm:text-[8rem]">💥</div>
          <h2 className="font-display text-3xl font-extrabold text-white sm:text-4xl">BOOM!</h2>
          <p className="text-base font-bold text-rose-100 sm:text-lg">Siapa yang sedang memegang HP saat meledak?</p>
        </div>
        <ArenaKartu varian="kacaTerang" className="no-scrollbar max-h-[38dvh] shrink-0 overflow-y-auto !p-3">
          <PilihPemain daftar={hidup.map(p)} onPilih={singkirkan} />
        </ArenaKartu>
      </ArenaLayar>
    );
  }

  return (
    <TahanLayar
      ms={500}
      label="Tahan layar 0,5 detik: ganti kategori & oper HP"
      className="h-full"
      onSelesai={() => { putarSuara('whoosh', { volume: 0.8 }); setKategori(kat.current.pop() ?? 'Apa saja!'); setOper((o) => o + 1); }}
    >
      <ArenaLayar tema="bom">
        <ArenaHUD ikon="🧨" judul={meta.nama} sub={`Masih main: ${hidup.length} pemain`} />
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 pb-16 text-center">
          <div className="relative grid h-28 w-28 place-items-center rounded-full bg-rose-500/25 ring-4 ring-rose-400/35">
            <div className="anim-goyang text-6xl sm:text-7xl" style={{ animationDuration: `${Math.max(0.12, 0.3 - oper * 0.015)}s` }}>🧨</div>
          </div>
          <p className="max-w-xs text-sm font-extrabold text-rose-100 sm:text-base">
            Sebut 1 jawaban, lalu tahan layar 0,5 detik untuk oper HP!
          </p>
          <ArenaKartu varian="kacaTerang" key={kategori} className="anim-pop w-full !p-4">
            <span className="inline-block rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-rose-700">
              Kategori
            </span>
            <p className="mt-1 font-display text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl">{kategori}</p>
          </ArenaKartu>
          <p className="text-xs font-semibold text-white/70">Dilarang oper balik ke orang yang baru mengopermu!</p>
        </div>
      </ArenaLayar>
    </TahanLayar>
  );
}
