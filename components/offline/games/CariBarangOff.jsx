'use client';
// Cari Barangnya! versi 1 HP: gacha target -> hitung mundur cari otomatis ->
// setelah waktu habis foto satu per satu -> cek foto bertahap (Foto X -> Sah / Tidak).
import { useRef, useState } from 'react';
import { Layar, Tombol, Kartu, Pesan } from '@/components/ui';
import ComboStreak, { hitungKelipatanCombo } from '@/components/ui/ComboStreak';
import { BarSisa, useTimer } from '../kit';
import GachaTeks from '@/components/warna/GachaTeks';
import PengambilFoto from '@/components/warna/PengambilFoto';
import { ambilKonten } from '@/engine/konten.js';
import { simpanFotoMemory } from '@/lib/memories';
import { getar, putarSuara } from '@/lib/efek';

export default function CariBarangOff({ pemain, opsi, meta, tambah, selesai }) {
  const items = useRef(ambilKonten('cari_barang', 50));
  const kandidat = useRef(ambilKonten('cari_barang', 24));
  const [ronde, setRonde] = useState(1);
  const [target, setTarget] = useState(() => items.current.pop() ?? 'Benda berwarna biru');
  const [fase, setFase] = useState('gacha'); // gacha | cari | foto | nilai | hasil
  const [iFoto, setIFoto] = useState(0);
  const [fotos, setFotos] = useState([]); // { id, nama, avatar, foto }
  const [iNilai, setINilai] = useState(0);
  const [sahList, setSahList] = useState([]);
  const [topCombo, setTopCombo] = useState(0);
  const streakRef = useRef({});
  const t = useTimer();
  const durasi = (Number(opsi.durasi) || 45) * 1000;

  function mulaiCari() {
    setFase('cari');
    putarSuara('startTimer', { volume: 0.75 });
    t.mulai(durasi, () => {
      getar([35, 25, 45], 'impactMedium');
      putarSuara('stopTimer', { volume: 0.7 });
      setIFoto(0);
      setFotos([]);
      setFase('foto');
    });
  }

  function simpanFoto(fotoData) {
    const cur = pemain[iFoto];
    const baru = fotoData
      ? [...fotos, { id: cur.id, nama: cur.nama || 'Pemain', avatar: cur.avatar, foto: fotoData }]
      : fotos;
    setFotos(baru);
    if (iFoto + 1 < pemain.length) {
      setIFoto(iFoto + 1);
    } else if (baru.length === 0) {
      setSahList([]);
      setFase('hasil');
    } else {
      setINilai(0);
      setSahList([]);
      setTopCombo(0);
      setFase('nilai');
    }
  }

  function beriNilai(isSah) {
    putarSuara(isSah ? 'ding' : 'fart', { volume: 0.75 });
    const item = fotos[iNilai];
    let poin = 2;
    if (isSah) {
      const ns = (streakRef.current[item.id] || 0) + 1;
      streakRef.current[item.id] = ns;
      setTopCombo((prev) => Math.max(prev, ns));
      poin = 2 + (hitungKelipatanCombo(ns) - 1);
      tambah(item.id, poin);
      getar(ns >= 2 ? [25, 20, 45] : 25, 'impactMedium');
    } else {
      streakRef.current[item.id] = 0;
      getar(35, 'impactLight');
    }
    if (item?.foto) {
      simpanFotoMemory({
        gameId: 'cari_barang',
        gameNama: meta.nama,
        pemainNama: item.nama,
        avatar: item.avatar || '🔎',
        target,
        foto: item.foto,
        nilai: isSah ? `Sah (+${poin})` : 'Tidak sah',
        mode: 'offline',
      });
    }
    const baruSah = isSah ? [...sahList, item] : sahList;
    setSahList(baruSah);
    if (iNilai + 1 < fotos.length) {
      setINilai(iNilai + 1);
    } else {
      setFase('hasil');
    }
  }

  function berikut() {
    t.henti();
    if (ronde >= opsi.ronde) return selesai();
    setRonde((r) => r + 1);
    setTarget(items.current.pop() ?? 'Benda apa saja yang berwarna biru');
    setIFoto(0);
    setFotos([]);
    setINilai(0);
    setSahList([]);
    setTopCombo(0);
    setFase('gacha');
  }

  if (fase === 'gacha') {
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Ronde {ronde} dari {opsi.ronde}</p>
        <GachaTeks key={ronde} kandidat={kandidat.current} target={target} onSelesai={mulaiCari} />
      </Layar>
    );
  }

  if (fase === 'cari') {
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Ronde {ronde} dari {opsi.ronde}</p>
        <BarSisa sisa={t.sisa} total={durasi} />
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-lg font-black">Cari secepatnya!</p>
          <div key={target} className="anim-pop text-4xl font-black leading-tight sm:text-5xl">{target}</div>
          <p className="text-sm font-bold opacity-80">Setelah waktu habis, semua pemain memotret barang temuannya!</p>
        </div>
        <Tombol kecil tanpaSuara warna="#FFE14D" terang={false} onClick={() => { t.henti(); putarSuara('stopTimer', { volume: 0.7 }); setIFoto(0); setFotos([]); setFase('foto'); }}>
          📸 Semua siap? Langsung foto
        </Tombol>
      </Layar>
    );
  }

  if (fase === 'foto') {
    const cur = pemain[iFoto] || pemain[0];
    return (
      <Layar warna={meta.warna}>
        <div className="rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-2 text-center">
          <p className="text-xs font-black opacity-65">Foto {iFoto + 1} dari {pemain.length}</p>
          <p className="text-lg font-black">{cur.avatar} {cur.nama || 'Pemain'} — Foto: {target}</p>
        </div>
        <PengambilFoto key={`${ronde}-${cur.id}`} tanpaBidik onKirim={(h) => simpanFoto(h.foto)} kirimLabel="Kirim foto 📸" />
        <Tombol kecil tanpaSuara warna="#FFFFFF" terang={false} onClick={() => { putarSuara('poof', { volume: 0.65 }); simpanFoto(null); }}>🚫 Tidak ketemu (lewat)</Tombol>
      </Layar>
    );
  }

  if (fase === 'nilai') {
    const item = fotos[iNilai];
    const curStreak = streakRef.current[item?.id] || 0;
    const potensi = 2 + (hitungKelipatanCombo(curStreak + 1) - 1);
    return (
      <Layar warna={meta.warna}>
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-xl border-2 border-[#1A1033] bg-white px-3 py-1 text-xs font-black">Pengecekan {iNilai + 1} / {fotos.length}</span>
          <span className="text-sm font-black">Target: {target}</span>
        </div>
        <Kartu className="flex flex-col gap-3 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <h2 className="text-2xl font-black">📸 Foto {item.avatar} {item.nama}</h2>
            <ComboStreak streak={curStreak} compact />
          </div>
          <div className="mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-2xl border-4 border-[#1A1033] bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.foto} alt={`Foto ${item.nama}`} className="h-full w-full object-contain" />
          </div>
          <p className="text-sm font-bold opacity-80">Apakah benda di foto sesuai dengan &ldquo;{target}&rdquo;?</p>
        </Kartu>
        <div className="mt-auto grid grid-cols-2 gap-3">
          <Tombol tanpaSuara warna="#FF5CA8" terang={false} onClick={() => beriNilai(false)}>👎 Tidak</Tombol>
          <Tombol tanpaSuara warna="#2EE6A6" terang={false} onClick={() => beriNilai(true)}>👍 Sah (+{potensi})</Tombol>
        </div>
      </Layar>
    );
  }

  return (
    <Layar warna={meta.warna}>
      <div className="flex justify-center">
        <ComboStreak streak={topCombo} compact labelBonus="Bonus" />
      </div>
      <Pesan
        emoji={sahList.length ? '🏅' : '⌛'}
        judul={sahList.length ? `${sahList.map((s) => s.nama).join(', ')} sah!` : 'Tidak ada foto yang sah'}
        isi={sahList.length ? 'Poin +2 (ditambah bonus kombo bila beruntun).' : 'Ayo lebih cepat di ronde berikutnya!'}
      />
      <Tombol warna="#1A1033" onClick={berikut}>{ronde >= opsi.ronde ? 'Lihat hasil akhir 🏆' : 'Ronde berikutnya ➜'}</Tombol>
    </Layar>
  );
}
