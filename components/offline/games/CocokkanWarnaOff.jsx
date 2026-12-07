'use client';
// Berburu Warna 1 HP: 3-2-1 → gacha warna layar penuh → layar terisi warna penuh & turun mengikuti timer →
// setelah 10 detik muncul tombol "Semua Sudah Ada · Lanjut Foto" → foto full layar satu per satu → sistem mengecek → hasil.
import { useMemo, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { Tombol } from '@/components/ui';
import ComboStreak, { hitungKelipatanCombo } from '@/components/ui/ComboStreak';
import { ArenaHUD, ArenaLayar } from '@/components/game/ArenaKit';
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
    return <HitungMundur3 warna={warnaLatar} judul={`Ronde ${ronde} dari ${opsi.ronde} — layar akan mengacak warna!`} onSelesai={() => setFase('gacha')} />;
  }

  if (fase === 'gacha') {
    return (
      <div className="h-full w-full overflow-hidden">
        <Gacha
          key={ronde}
          palet={palet}
          target={target}
          sub={`Ronde ${ronde}/${opsi.ronde}`}
          onSelesai={mulaiCari}
        />
      </div>
    );
  }

  if (fase === 'cari') {
    const berlalu = Math.max(0, durasi - t.sisa);
    const sudah10Detik = berlalu >= 10000;
    const sisaTunggu = Math.max(1, Math.ceil((10000 - berlalu) / 1000));

    return (
      <TangkiWarna
        fullScreen
        target={target}
        sisaMs={t.sisa}
        totalMs={durasi}
        angka={Math.ceil(t.sisa / 1000)}
        sub={`Ronde ${ronde}/${opsi.ronde}`}
      >
        {sudah10Detik ? (
          <button
            type="button"
            onClick={() => { t.henti(); putarSuara('stopTimer', { volume: 0.7 }); setI(0); setFase('foto'); }}
            className="inline-flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl bg-amber-400 px-6 py-3.5 font-display text-lg font-extrabold text-slate-950 shadow-2xl transition hover:bg-amber-300 active:scale-[0.97]"
          >
            <Camera className="h-6 w-6" />
            <span>Semua Sudah Ada · Lanjut Foto</span>
          </button>
        ) : (
          <div className="rounded-2xl border border-white/25 bg-slate-950/65 px-5 py-3.5 text-center backdrop-blur-md">
            <p className="text-sm font-extrabold text-white">
              🔎 Ayo cari benda warna ini! Tombol Lanjut Foto muncul dalam{' '}
              <span className="tabular-nums text-amber-300">{sisaTunggu}d</span>
            </p>
          </div>
        )}
      </TangkiWarna>
    );
  }

  if (fase === 'cek') {
    return (
      <ArenaLayar tema="lab">
        <ArenaHUD ikon="🔬" judul="Laboratorium Warna" sub={`Ronde ${ronde} dari ${opsi.ronde}`} />
        <Mengecek hex={target.hex} />
      </ArenaLayar>
    );
  }

  if (fase === 'papan') {
    return (
      <ArenaLayar tema="lab">
        <ArenaHUD
          ikon="🏆"
          judul={`Ronde ${ronde} dari ${opsi.ronde}`}
          sub={meta.nama}
          kanan={<ComboStreak streak={topCombo} compact labelBonus="Bonus" />}
        />
        <PapanRonde targetHex={target.hex} targetNama={target.nama} hasil={hasil} />
        <Tombol warna="#2563EB" className="shrink-0" onClick={berikut}>
          {ronde >= opsi.ronde ? 'Lihat Poin Akhir 🏆' : 'Ronde Berikutnya ➜'}
        </Tombol>
      </ArenaLayar>
    );
  }

  return (
    <div className="h-full w-full overflow-hidden">
      <PengambilFoto
        key={`${ronde}-${cur.id}`}
        onKirim={(h) => simpan(h)}
        kirimLabel="Kunci & Lanjut"
        warnaTarget={target.hex}
        overlayAtas={(
          <div
            onPointerDown={(e) => { awalX.current = e.clientX ?? null; dxRef.current = 0; }}
            onPointerMove={(e) => { if (awalX.current !== null && e.clientX != null) dxRef.current = e.clientX - awalX.current; }}
            onPointerUp={() => {
              const d = dxRef.current;
              awalX.current = null; dxRef.current = 0;
              if (Math.abs(d) >= 40) setUrutanIds((u) => tukarGiliranAntrean(u, i, pemain, d > 0 ? 1 : -1));
            }}
            style={{ touchAction: 'pan-y' }}
            className="flex cursor-grab items-center gap-2.5 rounded-2xl border border-white/25 bg-slate-950/75 px-3.5 py-2 text-white shadow-lg backdrop-blur-md active:cursor-grabbing"
          >
            <div className="min-w-0 text-right">
              <p className="text-[11px] font-bold text-white/75">Foto {i + 1}/{urutan.length} · ↔ geser</p>
              <p className="max-w-[160px] truncate font-display text-sm font-extrabold sm:max-w-[220px] sm:text-base">
                {cur.avatar} {cur.nama || 'Pemain'} — {target.nama.toUpperCase()}
              </p>
            </div>
            <span className="h-8 w-8 shrink-0 rounded-xl border border-white/40 shadow-md" style={{ background: target.hex }} />
          </div>
        )}
        batas={(
          <button
            type="button"
            onClick={() => simpan(null)}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl border border-white/25 bg-white/15 px-4 py-2.5 text-sm font-extrabold text-white backdrop-blur-md transition hover:bg-white/25 active:scale-95"
          >
            🚫 Lewati Pemain Ini
          </button>
        )}
      />
    </div>
  );
}
