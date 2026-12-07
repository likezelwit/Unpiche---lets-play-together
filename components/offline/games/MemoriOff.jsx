'use client';
// Memories versi 1 HP: ingat urutan warna (gaya Simon). Tak pakai ronde — terus berjalan, makin lama makin susah.
// Salah = tersingkir; terakhir bertahan menang. Satu HP dipakai bersama (oper saat putar urutan).
import { useEffect, useState } from 'react';
import { Tombol } from '@/components/ui';
import ComboStreak, { hitungKelipatanCombo } from '@/components/ui/ComboStreak';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import { antara } from '@/engine/util.js';
import { getar, putarSuara } from '@/lib/efek';

const PAD = [
  { warna: '#EF4444', glow: 'rgba(239,68,68,0.65)', nama: 'Merah' },
  { warna: '#3B82F6', glow: 'rgba(59,130,246,0.65)', nama: 'Biru' },
  { warna: '#FACC15', glow: 'rgba(250,204,21,0.65)', nama: 'Kuning' },
  { warna: '#22C55E', glow: 'rgba(34,197,94,0.65)', nama: 'Hijau' },
  { warna: '#A855F7', glow: 'rgba(168,85,247,0.65)', nama: 'Ungu' },
  { warna: '#FB923C', glow: 'rgba(251,146,60,0.65)', nama: 'Oranye' },
  { warna: '#EC4899', glow: 'rgba(236,72,153,0.65)', nama: 'Pink' },
  { warna: '#06B6D4', glow: 'rgba(6,182,212,0.65)', nama: 'Cyan' },
  { warna: '#A16207', glow: 'rgba(161,98,7,0.65)', nama: 'Cokelat' },
];

export default function MemoriOff({ pemain, meta, tambah, selesai }) {
  const [seq, setSeq] = useState(() => [antara(0, 3), antara(0, 3)]);
  const [hidup, setHidup] = useState(() => pemain.map((p) => p.id));
  const [giliran, setGiliran] = useState(0);
  const [fase, setFase] = useState('tonton'); // tonton | jawab | selesai
  const [nyala, setNyala] = useState(null);
  const [masukan, setMasukan] = useState([]);
  const [ronde, setRonde] = useState(1);
  const [eliminasi, setEliminasi] = useState([]);
  const [streakMap, setStreakMap] = useState({});
  const p = (id) => pemain.find((x) => x.id === id);
  const pemainSekarang = p(hidup[giliran]);

  const jumlahWarna = Math.min(PAD.length, 4 + Math.max(0, ronde - 2));
  const langkahMs = Math.max(340, 700 - (ronde - 1) * 45);
  const padsAktif = PAD.slice(0, jumlahWarna);

  useEffect(() => {
    if (fase !== 'tonton') return;
    setMasukan([]);
    setNyala(null);
    const timer = [];
    seq.forEach((pad, i) => {
      timer.push(setTimeout(() => {
        setNyala(pad);
        putarSuara('button2', { volume: 0.65, rate: 0.85 + pad * 0.08 });
      }, 600 + i * langkahMs));
      timer.push(setTimeout(() => setNyala(null), 600 + i * langkahMs + langkahMs * 0.6));
    });
    const selesaiTonton = 600 + seq.length * langkahMs + 400;
    timer.push(setTimeout(() => setFase('jawab'), selesaiTonton));
    return () => timer.forEach(clearTimeout);
  }, [seq, ronde, giliran, fase, langkahMs]);

  function tekan(i) {
    if (fase !== 'jawab') return;
    getar(20, 'impactLight');
    putarSuara('button2', { volume: 0.7, rate: 0.85 + i * 0.08 });
    setNyala(i);
    setTimeout(() => setNyala(null), 180);
    const baru = [...masukan, i];
    setMasukan(baru);
    if (baru.length === seq.length) {
      const benar = baru.every((v, idx) => v === seq[idx]);
      if (benar) {
        putarSuara('ding', { volume: 0.8 });
        const nextStreak = (streakMap[pemainSekarang.id] || 0) + 1;
        const mult = hitungKelipatanCombo(nextStreak);
        setStreakMap((m) => ({ ...m, [pemainSekarang.id]: nextStreak }));
        getar(nextStreak >= 2 ? [20, 20, 40] : 25, 'impactMedium');
        tambah(pemainSekarang.id, mult);
        const next = (giliran + 1) % hidup.length;
        if (next === 0) {
          const rondeBerikut = ronde + 1;
          const warnaBerikut = Math.min(PAD.length, 4 + Math.max(0, rondeBerikut - 2));
          setRonde(rondeBerikut);
          setSeq((s) => {
            const tambahan = ronde >= 3 ? 2 : 1;
            const baru2 = [...s];
            for (let k = 0; k < tambahan; k++) baru2.push(antara(0, warnaBerikut - 1));
            return baru2;
          });
          setGiliran(0);
        } else {
          setGiliran(next);
        }
        setFase('tonton');
      } else {
        setStreakMap((m) => ({ ...m, [pemainSekarang.id]: 0 }));
        setEliminasi((e) => [...e, pemainSekarang.id]);
        const hidupBaru = hidup.filter((id) => id !== pemainSekarang.id);
        if (hidupBaru.length <= 1) {
          getar([40, 30, 80], 'impactHeavy');
          putarSuara('dingFinal', { volume: 0.85 });
          hidupBaru.forEach((id) => tambah(id, 3));
          setHidup(hidupBaru);
          setFase('selesai');
          return;
        }
        getar([55, 30, 55], 'impactHeavy');
        putarSuara('fart', { volume: 0.75 });
        setHidup(hidupBaru);
        setGiliran((g) => (g >= hidupBaru.length ? 0 : g));
        setFase('tonton');
      }
    }
  }

  if (fase === 'selesai') {
    const pemenang = hidup.map(p);
    return (
      <ArenaLayar tema="neon">
        <ArenaHUD ikon="🧠" judul={meta.nama} sub={`Ronde ${ronde}`} />
        <div className="flex min-h-0 flex-1 flex-col justify-center gap-3">
          <ArenaKartu varian="kaca" className="w-full text-center">
            <div className="anim-pop text-6xl">🏆</div>
            <h2 className="mt-3 font-display text-2xl font-extrabold text-white sm:text-3xl">
              {pemenang.map((x) => x.nama || 'Pemain').join(', ')} Menang!
            </h2>
            <p className="mt-1.5 text-sm font-bold text-white/75">
              Bertahan sampai akhir dengan ingatan terbaik.
            </p>
          </ArenaKartu>
          <ArenaKartu varian="kaca" className="!p-3.5 text-center">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-white/60">Tersingkir</p>
            <p className="mt-1 text-sm font-extrabold text-rose-200">
              {eliminasi.map((id) => p(id)?.nama || 'Pemain').join(', ') || 'Tak ada'}
            </p>
          </ArenaKartu>
        </div>
        <Tombol warna="#2563EB" className="shrink-0" onClick={() => selesai()}>
          Lihat hasil akhir 🏆
        </Tombol>
      </ArenaLayar>
    );
  }

  const judul = fase === 'tonton'
    ? '👀 Perhatikan urutannya…'
    : `⚡ Ulangi! ${masukan.length}/${seq.length}`;

  return (
    <ArenaLayar tema="neon">
      <ArenaHUD
        ikon="🧠"
        judul={meta.nama}
        sub={`Ronde ${ronde} · ${seq.length} langkah · ${hidup.length} bertahan`}
        kanan={
          fase === 'jawab' ? (
            <ComboStreak streak={streakMap[pemainSekarang.id] || 0} compact />
          ) : (
            <span className="rounded-2xl border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-extrabold text-white/90">
              {jumlahWarna} warna
            </span>
          )
        }
      />

      <div className="shrink-0 rounded-2xl border border-white/12 bg-white/8 px-4 py-2 text-center backdrop-blur-md">
        <h2 className="font-display text-lg font-extrabold leading-tight text-white sm:text-xl">
          {judul}
        </h2>
        <p className="mt-0.5 text-xs font-bold text-amber-300">
          {fase === 'jawab'
            ? `Giliran: ${pemainSekarang.avatar} ${pemainSekarang.nama}`
            : `Bersiap: ${pemainSekarang.avatar} ${pemainSekarang.nama}`}
        </p>
      </div>

      <div className={`grid min-h-0 flex-1 gap-3 ${jumlahWarna > 6 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {padsAktif.map((pad, i) => {
          const aktif = nyala === i;
          return (
            <button
              key={pad.nama}
              type="button"
              onClick={() => tekan(i)}
              aria-label={pad.nama}
              disabled={fase !== 'jawab'}
              style={{
                background: pad.warna,
                opacity: aktif ? 1 : 0.42,
                transform: aktif ? 'scale(1.03)' : 'scale(1)',
                boxShadow: aktif
                  ? `0 0 36px ${pad.glow}, inset 0 0 18px rgba(255,255,255,0.55)`
                  : 'inset 0 2px 10px rgba(255,255,255,0.2)',
              }}
              className="min-h-0 rounded-3xl border border-white/25 transition-all duration-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60 disabled:cursor-default"
            />
          );
        })}
      </div>

      {fase === 'tonton' && (
        <p className="shrink-0 text-center text-xs font-bold text-white/65">
          👀 Semua perhatikan urutan cahaya sebelum giliran menjawab!
        </p>
      )}
    </ArenaLayar>
  );
}
