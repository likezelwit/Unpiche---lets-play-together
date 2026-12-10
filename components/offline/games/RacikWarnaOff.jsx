'use client';
// Cocokkan Warna versi 1 HP: satu warna acak per ronde; main sendiri atau bergiliran mencocokkan warna serupa lewat slider.
import { useMemo, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import { Tombol } from '@/components/ui';
import ComboStreak, { hitungKelipatanCombo } from '@/components/ui/ComboStreak';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import PenyetelWarna, { RACIK_AWAL } from '@/components/warna/PenyetelWarna';
import PapanRonde from '@/components/warna/PapanRonde';
import { OperHP, useTimer, acak, tukarGiliranAntrean } from '../kit';
import { hslKeHex, kemiripan, warnaAcak, SKALA_RACIK } from '@/engine/warna.js';
import { getar, putarSuara } from '@/lib/efek';

export default function RacikWarnaOff({ pemain, opsi, meta, tambah, selesai }) {
  const [urutanIds, setUrutanIds] = useState(() => acak(pemain).map((p) => p.id));
  const urutan = useMemo(() => urutanIds.map((id) => pemain.find((p) => p.id === id)).filter(Boolean), [urutanIds, pemain]);
  const [ronde, setRonde] = useState(1);
  const [target, setTarget] = useState(() => warnaAcak());
  const [i, setI] = useState(0);
  const [fase, setFase] = useState('oper'); // oper | racik | papan
  const [hasil, setHasil] = useState([]);
  const [hsl, setHsl] = useState(RACIK_AWAL);
  const [topCombo, setTopCombo] = useState(0);
  const streakRef = useRef({});
  const hslRef = useRef(hsl); hslRef.current = hsl;
  const t = useTimer();
  const cur = urutan[i];
  const durasi = opsi.durasi * 1000;
  const hex = hslKeHex(...hsl);

  function kunci() {
    t.henti();
    putarSuara('takeClose', { volume: 0.8 });
    const h = hslKeHex(...hslRef.current), pct = kemiripan(h, target, SKALA_RACIK);
    const base = Math.round(pct / 10);
    let bonus = 0;
    if (pct >= 70) {
      const ns = (streakRef.current[cur.id] || 0) + 1;
      streakRef.current[cur.id] = ns;
      setTopCombo((prev) => Math.max(prev, ns));
      const mult = hitungKelipatanCombo(ns);
      if (mult > 1) bonus = mult;
      getar(ns >= 2 ? [20, 20, 40] : 22, 'impactMedium');
    } else {
      streakRef.current[cur.id] = 0;
      getar(18, 'impactLight');
    }
    tambah(cur.id, base + bonus);
    setHasil((x) => [...x, { id: cur.id, nama: cur.nama, hex: h, pct }]);
    if (i + 1 < urutan.length) { setI(i + 1); setFase('oper'); } else setFase('papan');
  }

  function berikut() {
    if (ronde >= opsi.ronde) return selesai();
    setRonde(ronde + 1); setTarget(warnaAcak()); setI(0); setHasil([]); setTopCombo(0); setFase('oper');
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
        <PapanRonde targetHex={target} hasil={[...hasil].sort((a, b) => b.pct - a.pct)} />
        <Tombol warna="#2563EB" className="shrink-0" onClick={berikut}>
          {ronde >= opsi.ronde ? 'Lihat Hasil Akhir 🏆' : 'Ronde Berikutnya ➜'}
        </Tombol>
      </ArenaLayar>
    );
  }

  if (fase === 'oper') {
    return (
      <OperHP
        pemain={cur}
        warna={meta.warna}
        kecilNomor={`Ronde ${ronde} dari ${opsi.ronde} · giliran ${i + 1} dari ${urutan.length}`}
        isi={`Kamu punya ${opsi.durasi} detik untuk meracik warna yang mirip target.`}
        tombol="Aku siap — mulai racik"
        onGantiPemain={(arah) => setUrutanIds((u) => tukarGiliranAntrean(u, i, pemain, arah))}
        onSiap={() => { putarSuara('startTimer', { volume: 0.7 }); setHsl(RACIK_AWAL); setFase('racik'); t.mulai(durasi, kunci); }}
      />
    );
  }

  const detik = Math.ceil(t.sisa / 1000);
  const persen = durasi ? Math.min(100, (t.sisa / durasi) * 100) : 0;
  const mepet = detik <= 3;

  return (
    <ArenaLayar tema="lab">
      <ArenaHUD
        ikon={cur.avatar}
        judul={`${cur.nama}`}
        sub={`Ronde ${ronde} dari ${opsi.ronde}`}
        kanan={
          <span className={`rounded-2xl px-3 py-1.5 text-sm font-black tabular-nums ${mepet ? 'anim-denyut bg-rose-500 text-white' : 'border border-white/15 bg-white/12 text-white'}`}>
            {detik}d
          </span>
        }
      />
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15 p-0.5">
        <div className="h-full rounded-full transition-[width] duration-100 ease-linear" style={{ width: `${persen}%`, background: mepet ? '#FB7185' : '#38BDF8' }} />
      </div>

      <div className="relative grid min-h-[120px] flex-1 grid-rows-2 overflow-hidden rounded-3xl border border-white/25 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.55)]">
        <div style={{ background: target }} className="relative flex items-center justify-center">
          <span className="rounded-full bg-slate-950/65 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-white backdrop-blur-sm">
            Target Warna
          </span>
        </div>
        <div style={{ background: hex }} className="relative flex items-center justify-center border-t border-white/25">
          <span className="rounded-full bg-slate-950/65 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-white backdrop-blur-sm">
            Racikanmu
          </span>
        </div>
      </div>

      <ArenaKartu varian="kaca" className="flex shrink-0 flex-col gap-3 !p-3.5">
        <PenyetelWarna hsl={hsl} onUbah={setHsl} />
        <button
          type="button"
          onClick={kunci}
          className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#2563EB] px-4 py-2.5 font-display text-base font-extrabold text-white shadow-[0_8px_20px_-4px_rgba(37,99,235,0.55)] transition hover:bg-blue-500 active:scale-[0.97]"
        >
          <Lock className="h-4 w-4" />
          <span>Kunci Jawaban</span>
        </button>
      </ArenaKartu>
    </ArenaLayar>
  );
}
