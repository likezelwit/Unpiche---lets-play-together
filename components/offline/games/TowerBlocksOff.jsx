'use client';
// components/offline/games/TowerBlocksOff.jsx — Tower Blocks 3D (Uno Balok 3D) versi Offline 1 HP (2–10 pemain).
import { useEffect, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import TowerBlocks3D from '@/components/game/TowerBlocks3D';
import {
  batasTarikLapisan,
  blokCocok,
  buatMenaraAwal,
  evaluasiTarikMenara,
} from '@/engine/games/towerBlocks.js';
import { acak, useTimer } from '../kit';
import { putarSuara } from '@/lib/efek';

export default function TowerBlocksOff({ pemain, opsi, tambah, selesai, arenaKontrol }) {
  const [antrean] = useState(() => acak(pemain.map((p) => p.id)));
  const [idxGiliran, setIdxGiliran] = useState(0);
  const [arah, setArah] = useState(1);
  const tinggiAwal = Math.max(6, Math.min(24, Number(opsi.tinggiBalok) || 12));
  const [menara, setMenara] = useState(() => buatMenaraAwal(tinggiAwal));
  const [targetBlok, setTargetBlok] = useState(null);
  const [goyang, setGoyang] = useState(6);
  const [ketat, setKetat] = useState(false);
  const [fase, setFase] = useState('main'); // 'main' | 'roboh'
  const [terakhirAksi, setTerakhirAksi] = useState('Putar menara 3D & cabut balok sesuai warna atau angka!');
  const [robohInfo, setRobohInfo] = useState({ nama: '', alasan: '' });

  const t = useTimer();
  const durasiMs = 120000; // Default 2 menit (tidak diatur & tidak ditampilkan)
  const tingkat = 'normal';
  const aktifId = antrean[idxGiliran] || antrean[0];
  const pemainAktif = pemain.find((p) => p.id === aktifId) || pemain[0];

  const kandidatUntuk = (m, trg) => {
    const maxT = batasTarikLapisan(m);
    const semua = [];
    const cocok = [];
    for (let ti = 0; ti < maxT; ti++) {
      for (let si = 0; si < 3; si++) {
        const b = m[ti]?.blok?.[si];
        if (!b) continue;
        semua.push({ t: ti, slot: si, b });
        if (blokCocok(b, trg)) cocok.push({ t: ti, slot: si, b });
      }
    }
    return { semua, cocok, bebas: cocok.length === 0 };
  };

  const { bebas } = kandidatUntuk(menara, targetBlok);

  const prosesTarik = ({ tingkat: tIdx, slot: sIdx, pid = aktifId }) => {
    if (fase !== 'main') return;
    const ev = evaluasiTarikMenara({
      menara,
      tIdx,
      sIdx,
      goyangSekarang: goyang,
      tingkat,
      ketat,
    });
    if (!ev.sah) return;

    setMenara(ev.menaraBaru);
    setGoyang(ev.goyangBaru);

    if (ev.roboh) {
      t.henti();
      putarSuara('takeEject', { volume: 0.9 });
      const pelaku = pemain.find((p) => p.id === pid)?.nama || 'Pemain';
      setRobohInfo({ nama: pelaku, alasan: ev.alasan || '' });
      setFase('roboh');
      pemain.forEach((p) => {
        if (p.id !== pid) tambah(p.id, 4);
      });
      setTimeout(() => {
        selesai(`💥 Menara 3D roboh oleh ${pelaku}! Semua pemain lain mendapat +4 poin.`);
      }, 3200);
      return;
    }

    const b = ev.blokDiambil;
    tambah(pid, b.aksi ? 3 : 2);
    setTargetBlok(b);
    setKetat(b.aksi === 'tarik2');
    const pelakuNama = pemain.find((p) => p.id === pid)?.nama || 'Pemain';

    let nextArah = arah;
    let lompat = 1;
    if (b.aksi === 'reverse') {
      nextArah = -arah;
      setArah(nextArah);
      if (antrean.length === 2) lompat = 2;
      setTerakhirAksi(`⇄ ${pelakuNama} membalik arah giliran!`);
    } else if (b.aksi === 'skip') {
      lompat = 2;
      setTerakhirAksi(`⊘ ${pelakuNama} men-skip pemain berikutnya!`);
    } else if (b.aksi === 'tarik2') {
      setTerakhirAksi(`⚡ ${pelakuNama} pasang +2! Hati-hati makin goyang!`);
    } else if (b.aksi === 'wild') {
      setTerakhirAksi(`★ ${pelakuNama} pasang Wild! Pemain berikutnya bebas warna!`);
    } else {
      setTerakhirAksi(`🧱 ${pelakuNama} menyusun balok ${b.warna} ${b.angka}`);
    }

    const nextIdx = ((idxGiliran + nextArah * lompat) % antrean.length + antrean.length) % antrean.length;
    setIdxGiliran(nextIdx);
  };

  useEffect(() => {
    if (fase !== 'main') return undefined;
    t.mulai(durasiMs, () => {
      const { semua, cocok } = kandidatUntuk(menara, targetBlok);
      const pool = cocok.length ? cocok : semua;
      if (pool.length === 0) {
        selesai('🧱 Menara 3D selesai disusun!');
        return;
      }
      const acakPick = pool[Math.floor(Math.random() * pool.length)];
      prosesTarik({ tingkat: acakPick.t, slot: acakPick.slot, pid: aktifId });
    });
    return () => {
      t.henti();
    };
  }, [idxGiliran, fase]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0E1628] text-white">
      <TowerBlocks3D
        fase={fase}
        menara={menara}
        targetBlok={targetBlok}
        bebasPilih={bebas}
        goyang={goyang}
        ketat={ketat}
        giliranSaya={fase === 'main'}
        penonton={false}
        terakhirAksi={terakhirAksi}
        robohOlehNama={robohInfo.nama}
        alasanRoboh={robohInfo.alasan}
        onTarik={({ tingkat: ti, slot: si }) => prosesTarik({ tingkat: ti, slot: si })}
      />

      {arenaKontrol?.onKeluar && (
        <button
          type="button"
          onClick={arenaKontrol.onKeluar}
          aria-label="Keluar dari game"
          style={{ background: 'rgba(15, 23, 42, 0.9)' }}
          className="absolute left-3 top-3 z-30 grid h-10 w-10 place-items-center rounded-2xl border border-white/20 text-white shadow-lg active:scale-95"
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={2.75} />
        </button>
      )}

      <div
        style={{ background: 'rgba(15, 23, 42, 0.88)' }}
        className="pointer-events-none absolute left-1/2 top-3 z-20 flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-white/15 px-3.5 py-1.5 text-xs font-extrabold shadow"
      >
        <span>{pemainAktif?.avatar || '🧱'} Giliran {pemainAktif?.nama || 'Pemain'}</span>
        <span className="opacity-40">·</span>
        <span className="text-sky-300">Tinggi {menara.length} · {arah > 0 ? '↻' : '↺'}</span>
      </div>
    </div>
  );
}
