'use client';
// Tebak Angka versi 1 HP: giliran tiap pemain menebak angka rahasia 1–100 sebelum waktu habis.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Layar, Tombol, Kartu, Pesan } from '@/components/ui';
import { BarSisa, useTimer, acak, tukarGiliranAntrean } from '../kit';
import { putarSuara } from '@/lib/efek';

const IKON = { naik: '⬆️ lebih tinggi', turun: '⬇️ lebih rendah', benar: '🎯 TEPAT!', lewat: '⏭️ lewat' };
const DURASI_GILIRAN_MS = 20000;

export default function TebakAngkaOff({ pemain, opsi, meta, tambah, selesai }) {
  const totalRonde = Math.max(1, Math.min(10, Number(opsi.ronde) || 3));
  const [ronde, setRonde] = useState(1);
  const [urutanIds, setUrutanIds] = useState(() => acak(pemain.map((p) => p.id)));
  const [idx, setIdx] = useState(0);
  const [rahasia, setRahasia] = useState(() => Math.floor(Math.random() * 100) + 1);
  const [batas, setBatas] = useState({ min: 1, max: 100 });
  const [riwayat, setRiwayat] = useState([]);
  const [angka, setAngka] = useState('');
  const [fase, setFase] = useState('main'); // main | hasil
  const [pemenang, setPemenang] = useState(null);
  const t = useTimer();
  const dxRef = useRef(0);
  const awalX = useRef(null);

  const curId = urutanIds[idx % urutanIds.length];
  const cur = useMemo(() => pemain.find((p) => p.id === curId) || pemain[0], [pemain, curId]);

  useEffect(() => () => t.henti(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const mulaiTimerGiliran = (nextIdx, curUrutan) => {
    t.mulai(DURASI_GILIRAN_MS, () => {
      putarSuara('clockChime', { volume: 0.65 });
      const siapaId = curUrutan[nextIdx % curUrutan.length];
      const siapa = pemain.find((p) => p.id === siapaId);
      setRiwayat((r) => [...r, { nama: siapa?.nama || 'Pemain', angka: null, petunjuk: 'lewat' }].slice(-8));
      const lanjutIdx = (nextIdx + 1) % curUrutan.length;
      setIdx(lanjutIdx);
      setAngka('');
      mulaiTimerGiliran(lanjutIdx, curUrutan);
    });
  };

  // Mulai timer pada awal komponen / ronde baru lewat ref guard
  const sudahMulaiRef = useRef(false);
  if (!sudahMulaiRef.current && fase === 'main') {
    sudahMulaiRef.current = true;
    setTimeout(() => mulaiTimerGiliran(0, urutanIds), 0);
  }

  function tebak(e) {
    e?.preventDefault();
    const val = Math.round(Number(angka));
    if (!Number.isFinite(val) || val < batas.min || val > batas.max) return;
    t.henti();

    if (val === rahasia) {
      putarSuara('ding', { volume: 0.85 });
      tambah(cur.id, 3);
      setPemenang(cur);
      setFase('hasil');
      setAngka('');
      return;
    }

    const petunjuk = val < rahasia ? 'naik' : 'turun';
    putarSuara(petunjuk === 'naik' ? 'button1' : 'minus', { volume: 0.65 });
    const baruBatas = val < rahasia
      ? { min: Math.max(batas.min, val + 1), max: batas.max }
      : { min: batas.min, max: Math.min(batas.max, val - 1) };
    setBatas(baruBatas);
    setRiwayat((r) => [...r, { nama: cur.nama || 'Pemain', angka: val, petunjuk }].slice(-8));
    setAngka('');

    const nextIdx = (idx + 1) % urutanIds.length;
    setIdx(nextIdx);
    mulaiTimerGiliran(nextIdx, urutanIds);
  }

  function rondeBerikutnya() {
    if (ronde >= totalRonde) return selesai();
    const urutBaru = acak(pemain.map((p) => p.id));
    setRonde((r) => r + 1);
    setUrutanIds(urutBaru);
    setIdx(0);
    setRahasia(Math.floor(Math.random() * 100) + 1);
    setBatas({ min: 1, max: 100 });
    setRiwayat([]);
    setAngka('');
    setPemenang(null);
    setFase('main');
    mulaiTimerGiliran(0, urutBaru);
  }

  const geserMulai = (e) => {
    awalX.current = e.clientX ?? e.touches?.[0]?.clientX ?? null;
    dxRef.current = 0;
  };
  const geserGerak = (e) => {
    if (awalX.current === null) return;
    const x = e.clientX ?? e.touches?.[0]?.clientX ?? awalX.current;
    dxRef.current = x - awalX.current;
  };
  const geserSelesai = () => {
    if (awalX.current === null) return;
    const d = dxRef.current;
    awalX.current = null;
    dxRef.current = 0;
    if (Math.abs(d) >= 40) {
      setUrutanIds((u) => tukarGiliranAntrean(u, idx, pemain, d > 0 ? 1 : -1));
    }
  };

  if (fase === 'hasil') {
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji="🎯" judul={`${pemenang?.nama || 'Pemain'} menebak angka ${rahasia}!`} isi="+3 poin untuk penebak tepat" />
        <Tombol warna="#1A1033" onClick={rondeBerikutnya}>
          {ronde >= totalRonde ? 'Lihat hasil akhir 🏆' : 'Ronde berikutnya ➜'}
        </Tombol>
      </Layar>
    );
  }

  const valNum = Number(angka);
  const sah = angka !== '' && Number.isFinite(valNum) && valNum >= batas.min && valNum <= batas.max;

  return (
    <Layar warna={meta.warna}>
      <p className="font-bold">Ronde {ronde} dari {totalRonde}</p>
      <Kartu className="text-center">
        <p className="text-sm font-black">Angka rahasia ada di antara</p>
        <p className="text-6xl font-black tabular-nums">{batas.min} – {batas.max}</p>
      </Kartu>

      {riwayat.length > 0 && (
        <ul className="flex flex-col gap-1">
          {riwayat.map((r, i) => (
            <li key={i} className="anim-naik flex justify-between rounded-lg border-2 border-[#1A1033] bg-white px-3 py-1 text-sm font-bold">
              <span>{r.nama}: {r.angka ?? '—'}</span>
              <span>{IKON[r.petunjuk]}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto flex flex-col gap-3">
        <div
          onPointerDown={geserMulai}
          onPointerMove={geserGerak}
          onPointerUp={geserSelesai}
          onPointerCancel={geserSelesai}
          style={{ touchAction: 'pan-y' }}
          className="cursor-grab select-none rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-3 text-center shadow-[4px_4px_0_#1A1033] active:cursor-grabbing"
        >
          <p className="text-xs font-black opacity-60">↔ Geser kanan/kiri untuk ganti giliran pemain</p>
          <p className="text-2xl font-black">{cur.avatar} Giliran {cur.nama || 'Pemain'} menebak!</p>
        </div>

        <form onSubmit={tebak} className="flex flex-col gap-3">
          <input
            type="number"
            inputMode="numeric"
            min={batas.min}
            max={batas.max}
            value={angka}
            onChange={(e) => setAngka(e.target.value)}
            placeholder={`${batas.min}–${batas.max}`}
            className="rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-3 text-center text-4xl font-black outline-none"
          />
          <Tombol type="submit" warna="#1A1033" disabled={!sah}>Tebak!</Tombol>
        </form>
        <BarSisa sisa={t.sisa} total={DURASI_GILIRAN_MS} />
      </div>
    </Layar>
  );
}
