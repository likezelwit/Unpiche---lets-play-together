'use client';
import { useEffect, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Pesan } from '@/components/ui';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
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

export default function Memori({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const [nyala, setNyala] = useState(null);
  const [masukan, setMasukan] = useState([]);
  const sudahKirim = s.sudahKirim.includes(idPemain);
  const jumlahWarna = Math.min(PAD.length, s.jumlahWarna || 4);
  const padsAktif = PAD.slice(0, jumlahWarna);

  useEffect(() => {
    setMasukan([]);
    if (s.fase !== 'tonton' || !s.urutan) return;
    const timer = [];
    s.urutan.forEach((p, i) => {
      timer.push(setTimeout(() => {
        setNyala(p);
        putarSuara('button2', { volume: 0.65, rate: 0.85 + p * 0.08 });
      }, 600 + i * s.langkahMs));
      timer.push(setTimeout(() => setNyala(null), 600 + i * s.langkahMs + s.langkahMs * 0.6));
    });
    return () => timer.forEach(clearTimeout);
  }, [s.fase, s.ronde]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (s.fase === 'jeda') {
      putarSuara((s.eliminasi || []).length === 0 ? 'ding' : 'fart', { volume: 0.75 });
    } else if (s.fase === 'selesai') {
      putarSuara('dingFinal', { volume: 0.85 });
    }
  }, [s.fase, s.ronde]); // eslint-disable-line react-hooks/exhaustive-deps

  function tekan(i) {
    if (s.penonton || s.fase !== 'ulang' || !s.sayaHidup || sudahKirim) return;
    getar(22, 'impactLight');
    putarSuara('button2', { volume: 0.7, rate: 0.85 + i * 0.08 });
    setNyala(i);
    setTimeout(() => setNyala(null), 180);
    const baru = [...masukan, i];
    setMasukan(baru);
    if (baru.length === s.panjang) aksi('kirim', { urutan: baru });
  }

  if (s.fase === 'selesai') {
    const menang = s.pemenang.some((p) => p.id === idPemain);
    return (
      <ArenaLayar tema="neon">
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <ArenaKartu varian="kaca" className="w-full text-center">
            <div className="anim-pop text-6xl">{menang ? '🏆' : '🧠'}</div>
            <h2 className="mt-3 font-display text-2xl font-extrabold text-white sm:text-3xl">
              {menang ? 'Ingatanmu Tajam!' : 'Permainan Selesai'}
            </h2>
            <p className="mt-1.5 text-sm font-bold text-white/80">
              Pemenang: {s.pemenang.map((p) => p.nama).join(', ') || '—'}
            </p>
          </ArenaKartu>
        </div>
      </ArenaLayar>
    );
  }

  const judul = s.fase === 'tonton'
    ? '👀 Perhatikan urutannya…'
    : s.fase === 'ulang'
      ? (s.penonton
        ? '👁️ Mode Menonton'
        : !s.sayaHidup
          ? '👻 Kamu tersingkir — menonton'
          : sudahKirim
            ? '⏳ Menunggu pemain lain…'
            : `⚡ Ulangi! ${masukan.length}/${s.panjang}`)
      : s.eliminasi.length
        ? `💥 Tersingkir: ${s.eliminasi.map((e) => e.nama).join(', ')}`
        : '🎉 Semua benar!';

  const bisaTekan = !s.penonton && s.fase === 'ulang' && s.sayaHidup && !sudahKirim;

  return (
    <ArenaLayar tema="neon">
      <ArenaHUD
        ikon="🧠"
        judul={meta?.nama || 'Memori Warna'}
        sub={`Ronde ${s.ronde} · ${jumlahWarna} warna · ${s.hidupJumlah} bertahan`}
        sisaMs={s.fase === 'ulang' ? s.sisaMs : 0}
        totalMs={s.fase === 'ulang' ? 6000 + s.panjang * 1800 : 0}
        versi={s._n}
      />

      <div className="shrink-0 rounded-2xl border border-white/12 bg-white/8 px-4 py-2 text-center backdrop-blur-md">
        <h2 className="font-display text-lg font-extrabold leading-tight text-white sm:text-xl">
          {judul}
        </h2>
      </div>

      <div className={`grid min-h-0 flex-1 gap-3 ${jumlahWarna > 6 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {padsAktif.map((p, i) => {
          const aktif = nyala === i;
          return (
            <button
              key={p.nama}
              type="button"
              onClick={() => tekan(i)}
              aria-label={p.nama}
              disabled={!bisaTekan}
              style={{
                background: p.warna,
                opacity: aktif ? 1 : 0.42,
                transform: aktif ? 'scale(1.03)' : 'scale(1)',
                boxShadow: aktif
                  ? `0 0 36px ${p.glow}, inset 0 0 18px rgba(255,255,255,0.55)`
                  : 'inset 0 2px 10px rgba(255,255,255,0.2)',
              }}
              className="min-h-0 rounded-3xl border border-white/25 transition-all duration-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60 disabled:cursor-default"
            />
          );
        })}
      </div>

      {s.fase === 'tonton' && (
        <p className="shrink-0 text-center text-xs font-bold text-white/65">
          Fokus pada urutan cahaya & nada sebelum giliran mengulang!
        </p>
      )}
    </ArenaLayar>
  );
}
