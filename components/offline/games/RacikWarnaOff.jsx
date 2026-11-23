'use client';
// Racik Warna versi 1 HP: satu warna acak per ronde; tiap pemain bergiliran meracik warna serupa lewat slider.
import { useMemo, useRef, useState } from 'react';
import { Layar, Tombol } from '@/components/ui';
import ComboStreak, { hitungKelipatanCombo } from '@/components/ui/ComboStreak';
import PenyetelWarna, { RACIK_AWAL } from '@/components/warna/PenyetelWarna';
import PapanRonde from '@/components/warna/PapanRonde';
import { BarSisa, OperHP, useTimer, acak, tukarGiliranAntrean } from '../kit';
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
      <Layar warna={meta.warna}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-bold">Ronde {ronde} dari {opsi.ronde}</p>
          <ComboStreak streak={topCombo} compact labelBonus="Bonus" />
        </div>
        <PapanRonde targetHex={target} hasil={[...hasil].sort((a, b) => b.pct - a.pct)} />
        <Tombol warna="#1A1033" onClick={berikut}>{ronde >= opsi.ronde ? 'Lihat hasil akhir 🏆' : 'Ronde berikutnya ➜'}</Tombol>
      </Layar>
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
  return (
    <Layar warna={meta.warna}>
      <p className="font-bold">{cur.avatar} {cur.nama} · ronde {ronde} dari {opsi.ronde}</p>
      <BarSisa sisa={t.sisa} total={durasi} />
      <div className="grid flex-1 grid-rows-2 overflow-hidden rounded-2xl border-4 border-[#1A1033]">
        <div style={{ background: target }} className="grid place-items-center"><span className="rounded-lg bg-[#1A1033]/70 px-2 py-1 text-sm font-black text-white">TARGET</span></div>
        <div style={{ background: hex }} className="grid place-items-center"><span className="rounded-lg bg-[#1A1033]/70 px-2 py-1 text-sm font-black text-white">RACIKANMU</span></div>
      </div>
      <PenyetelWarna hsl={hsl} onUbah={setHsl} />
      <Tombol cepat tanpaSuara warna="#1A1033" onClick={kunci}>🔒 Kunci jawaban</Tombol>
    </Layar>
  );
}
