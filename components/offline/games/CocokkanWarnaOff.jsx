'use client';
// Cocokkan Warna 1 HP: 3-2-1 → gacha warna → hitung mundur cari dimulai otomatis tanpa klik →
// setelah waktu habis, foto satu per satu (seluruh gambar ikut terfoto) → sistem mengecek → hasil + simpan Memories.
import { useMemo, useRef, useState } from 'react';
import { Layar, Tombol } from '@/components/ui';
import ComboStreak, { hitungKelipatanCombo } from '@/components/ui/ComboStreak';
import PengambilFoto from '@/components/warna/PengambilFoto';
import PapanRonde from '@/components/warna/PapanRonde';
import Gacha from '@/components/warna/Gacha';
import TangkiWarna from '@/components/warna/TangkiWarna';
import Mengecek from '@/components/warna/Mengecek';
import HitungMundur3 from '@/components/efek/HitungMundur3';
import { useTimer, acak, tukarGiliranAntrean } from '../kit';
import { kemiripan, warnaPalet, SKALA_FOTO } from '@/engine/warna.js';
import { MS_CEK } from '@/engine/games/cocokkanWarna.js';
import { simpanFotoMemory } from '@/lib/memories';
import { getar, putarSuara } from '@/lib/efek';

export default function CocokkanWarnaOff({ pemain, opsi, meta, tambah, selesai }) {
  const [urutanIds, setUrutanIds] = useState(() => acak(pemain).map((p) => p.id));
  const urutan = useMemo(() => urutanIds.map((id) => pemain.find((p) => p.id === id)).filter(Boolean), [urutanIds, pemain]);
  const palet = useMemo(() => warnaPalet(opsi.palet), []); // eslint-disable-line react-hooks/exhaustive-deps
  const daftar = useRef(acak(palet));
  const [ronde, setRonde] = useState(1);
  const [target, setTarget] = useState(() => daftar.current.pop());
  const [i, setI] = useState(0);
  const [fase, setFase] = useState('hitung'); // hitung | gacha | cari | foto | cek | papan
  const [fotos, setFotos] = useState([]);     // { id, nama, hex, foto }
  const [hasil, setHasil] = useState([]);
  const [topCombo, setTopCombo] = useState(0);
  const streakRef = useRef({});
  const t = useTimer();
  const durasi = (Number(opsi.durasi) || 45) * 1000;
  const cur = urutan[i] || pemain[0];
  const warnaLatar = palet[0]?.hex ?? meta.warna;
  const dxRef = useRef(0);
  const awalX = useRef(null);

  function mulaiCari() {
    putarSuara('startTimer', { volume: 0.7 });
    setFase('cari');
    t.mulai(durasi, () => {
      getar([35, 25, 45], 'impactMedium');
      putarSuara('stopTimer', { volume: 0.8 });
      setI(0);
      setFase('foto');
    });
  }

  function simpan(data) {
    const baru = [...fotos, { id: cur.id, nama: cur.nama || 'Pemain', avatar: cur.avatar, hex: data?.hex ?? null, foto: data?.foto ?? null }];
    setFotos(baru);
    if (i + 1 < urutan.length) {
      setI(i + 1);
    } else {
      mulaiCek(baru);
    }
  }

  function mulaiCek(daftarFoto) {
    t.henti();
    setFase('cek');
    setTimeout(() => {
      let maxStreakRonde = 0;
      const h = daftarFoto
        .map((f) => {
          const pct = f.hex ? kemiripan(f.hex, target.hex, SKALA_FOTO) : 0;
          const base = Math.round(pct / 10);
          let bonus = 0;
          if (pct >= 70) {
            const ns = (streakRef.current[f.id] || 0) + 1;
            streakRef.current[f.id] = ns;
            if (ns > maxStreakRonde) maxStreakRonde = ns;
            const mult = hitungKelipatanCombo(ns);
            if (mult > 1) bonus = mult;
          } else {
            streakRef.current[f.id] = 0;
          }
          tambah(f.id, base + bonus);
          if (f.foto) {
            simpanFotoMemory({
              gameId: 'cocokkan_warna',
              gameNama: meta.nama,
              pemainNama: f.nama,
              avatar: f.avatar || '📸',
              target: target.nama.toUpperCase(),
              foto: f.foto,
              hex: f.hex,
              nilai: `${pct}%`,
              mode: 'offline',
            });
          }
          return { ...f, pct };
        })
        .sort((a, b) => b.pct - a.pct);
      setTopCombo(maxStreakRonde);
      getar(maxStreakRonde >= 2 ? [25, 25, 45] : 25, 'impactMedium');
      setHasil(h);
      setFase('papan');
    }, MS_CEK);
  }

  function berikut() {
    t.henti();
    if (ronde >= opsi.ronde) return selesai();
    setRonde(ronde + 1);
    setTarget(daftar.current.pop() ?? palet[0]);
    setI(0);
    setFotos([]);
    setHasil([]);
    setFase('hitung');
  }

  if (fase === 'hitung') {
    return <HitungMundur3 warna={warnaLatar} judul={`Ronde ${ronde} dari ${opsi.ronde} — sistem akan mengacak warna!`} onSelesai={() => setFase('gacha')} />;
  }
  if (fase === 'gacha') {
    return (
      <Layar warna={warnaLatar}>
        <p className="font-bold">Ronde {ronde} dari {opsi.ronde}</p>
        <Gacha key={ronde} palet={palet} target={target} onSelesai={mulaiCari} />
      </Layar>
    );
  }
  if (fase === 'cari') {
    return (
      <Layar warna={warnaLatar}>
        <p className="font-bold">Ronde {ronde} dari {opsi.ronde}</p>
        <TangkiWarna target={target} sisaMs={t.sisa} totalMs={durasi} angka={Math.ceil(t.sisa / 1000)} />
        <div className="my-auto flex flex-col items-center gap-3 rounded-3xl border-4 border-[#1A1033] bg-white p-6 text-center shadow-[6px_6px_0_#1A1033]">
          <p className="text-3xl font-black">🏃 Cari warna {target.nama.toUpperCase()}!</p>
          <p className="text-base font-bold opacity-80">
            Hitung mundur berjalan otomatis. Setelah waktu habis, setiap pemain langsung memotret bendanya satu per satu!
          </p>
        </div>
        <Tombol kecil warna="#FFE14D" terang={false} onClick={() => { t.henti(); setI(0); setFase('foto'); }}>
          📸 Semua sudah ketemu? Foto sekarang
        </Tombol>
      </Layar>
    );
  }
  if (fase === 'cek') return <Layar warna={warnaLatar}><Mengecek hex={target.hex} /></Layar>;
  if (fase === 'papan') {
    return (
      <Layar warna={warnaLatar}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-bold">Ronde {ronde} dari {opsi.ronde}</p>
          <ComboStreak streak={topCombo} compact labelBonus="Bonus" />
        </div>
        <PapanRonde targetHex={target.hex} targetNama={target.nama} hasil={hasil} />
        <Tombol warna="#1A1033" onClick={berikut}>{ronde >= opsi.ronde ? 'Lihat poin akhir 🏆' : 'Ronde berikutnya ➜'}</Tombol>
      </Layar>
    );
  }

  return (
    <Layar warna={warnaLatar}>
      <div
        onPointerDown={(e) => { awalX.current = e.clientX ?? null; dxRef.current = 0; }}
        onPointerMove={(e) => { if (awalX.current !== null && e.clientX != null) dxRef.current = e.clientX - awalX.current; }}
        onPointerUp={() => {
          const d = dxRef.current;
          awalX.current = null; dxRef.current = 0;
          if (Math.abs(d) >= 40) setUrutanIds((u) => tukarGiliranAntrean(u, i, pemain, d > 0 ? 1 : -1));
        }}
        style={{ touchAction: 'pan-y' }}
        className="flex cursor-grab items-center justify-between gap-2 rounded-2xl border-4 border-[#1A1033] bg-white px-3 py-2 active:cursor-grabbing"
      >
        <div className="min-w-0">
          <p className="text-xs font-black opacity-60">Foto {i + 1}/{urutan.length} · ↔ geser ganti giliran</p>
          <p className="truncate text-lg font-black">{cur.avatar} {cur.nama || 'Pemain'} — Target: {target.nama.toUpperCase()}</p>
        </div>
        <span className="h-9 w-9 shrink-0 rounded-xl border-2 border-[#1A1033]" style={{ background: target.hex }} />
      </div>
      <PengambilFoto key={`${ronde}-${cur.id}`} onKirim={(h) => simpan(h)} kirimLabel="Kunci & lanjut ✅" warnaTarget={target.hex} />
      <Tombol kecil warna="#FFFFFF" terang={false} onClick={() => simpan(null)}>🚫 Lewati pemain ini</Tombol>
    </Layar>
  );
}
