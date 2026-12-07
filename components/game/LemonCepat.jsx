'use client';
// components/game/LemonCepat.jsx — Make The Lemon Quickly (Online + ArenaLemon reusable).
// Pesanan bervariasi tiap cup, tombol teracak di level lebih tinggi, dan cup tumpah bila salah tekan!
import { useEffect, useRef, useState } from 'react';
import { Check, Citrus, CupSoda, Droplets, Flame, Hand, Shuffle, Snowflake, Sparkles } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Detik } from '@/components/ui';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import ComboStreak from '@/components/ui/ComboStreak';
import { RESEP_LEMON, STASIUN_LEMON, URUTAN_BAKU } from '@/engine/games/lemonCepat.js';
import { getar, putarSuara } from '@/lib/efek';

const MAP_STASIUN = Object.fromEntries(STASIUN_LEMON.map((s) => [s.id, s]));

function ikonStasiun(id, className = 'h-5 w-5') {
  if (id === 'ambil') return <CupSoda className={className} />;
  if (id === 'es') return <Snowflake className={className} />;
  if (id === 'taruh') return <Citrus className={className} />;
  if (id === 'peras') return <Hand className={className} />;
  if (id === 'madu') return <Droplets className={className} />;
  return <Check className={className} />;
}

export function ArenaLemon({
  resep = RESEP_LEMON[0],
  tahap = 0,
  ketuk = 0,
  cup = 0,
  streak = 0,
  urutanTombol = URUTAN_BAKU,
  tingkat = 'normal',
  goyang = false,
  tumpah = false,
  baruSelesai = false,
  disabled = false,
  onLangkah,
}) {
  const daftarLangkah = resep?.langkah || RESEP_LEMON[0].langkah;
  const langkahSekarang = daftarLangkah[tahap] || daftarLangkah[0];

  // Hitung isi cup untuk visualisasi dinamis
  let sudahCup = false;
  let jumlahEs = 0;
  let jumlahJeruk = 0;
  let progresPeras = 0;
  let targetPeras = 3;
  let jumlahMadu = 0;
  let sudahTutup = false;

  daftarLangkah.forEach((l, idx) => {
    const selesai = idx < tahap;
    const jumlah = selesai ? l.target : idx === tahap ? ketuk : 0;
    if (l.id === 'ambil' && selesai) sudahCup = true;
    if (l.id === 'es') jumlahEs += jumlah;
    if (l.id === 'taruh') jumlahJeruk += jumlah;
    if (l.id === 'peras') {
      progresPeras = jumlah;
      targetPeras = l.target;
    }
    if (l.id === 'madu') jumlahMadu += jumlah;
    if (l.id === 'tutup' && selesai) sudahTutup = true;
  });

  const persenJus = sudahTutup
    ? 92
    : progresPeras > 0
      ? Math.round((progresPeras / Math.max(1, targetPeras)) * 84)
      : jumlahMadu > 0
        ? 88
        : 0;

  const diacak = urutanTombol.some((id, idx) => id !== URUTAN_BAKU[idx]);

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between gap-2">
      {/* Tiket Pesanan Dinamis */}
      <div className="shrink-0 rounded-2xl border border-slate-200 bg-white/95 p-2.5 text-slate-900 shadow-sm backdrop-blur-md">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="text-base">{resep?.ikon || '🍋'}</span>
            <p className="truncate text-xs font-extrabold sm:text-sm">
              Order #{cup + 1}: {resep?.nama || 'Es Lemon'}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {diacak && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-extrabold text-white">
                <Shuffle className="h-3 w-3" />
                <span>Acak!</span>
              </span>
            )}
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
              +{resep?.poin || 2} pts
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1" aria-label="Urutan langkah pesanan">
          {daftarLangkah.map((l, idx) => {
            const selesai = idx < tahap;
            const aktif = idx === tahap;
            return (
              <div
                key={`${l.id}_${idx}`}
                className={`inline-flex items-center gap-1 rounded-xl px-2 py-0.5 text-[10px] font-extrabold tabular-nums transition sm:text-[11px] ${
                  aktif
                    ? 'bg-amber-300 text-slate-950 shadow-sm ring-1 ring-amber-400'
                    : selesai
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-100 text-slate-500'
                }`}
              >
                <span>{selesai ? '✓' : `${idx + 1}.`}</span>
                <span>{l.label}</span>
                {l.target > 1 && (
                  <span className="rounded bg-black/10 px-1 text-[9px]">
                    {selesai ? `${l.target}/${l.target}` : aktif ? `${ketuk}/${l.target}` : `×${l.target}`}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Meja Racik Visual */}
      <div className={`relative flex min-h-0 flex-1 flex-col items-center justify-between gap-1.5 overflow-hidden rounded-3xl border border-slate-200/90 bg-white/95 p-3 text-slate-900 shadow-lg ${goyang ? 'anim-goyang' : ''}`}>
        <div className="flex w-full shrink-0 items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums text-amber-900">
            <CupSoda className="h-3.5 w-3.5" />
            <span>{cup} Cup Jadi</span>
          </span>
          {tingkat === 'rush' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-extrabold text-white">
              <Flame className="h-3 w-3" />
              <span>RUSH</span>
            </span>
          )}
          <ComboStreak streak={streak} compact labelBonus="Cepat" />
        </div>

        {/* Ilustrasi Cup Dinamis */}
        <div className="relative flex h-28 w-full flex-col items-center justify-end sm:h-32">
          {baruSelesai && (
            <div className="anim-naik pointer-events-none absolute top-0 z-20 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-1 text-xs font-extrabold text-white shadow-md">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Pesanan Selesai!</span>
            </div>
          )}

          {tumpah && (
            <div className="anim-pop pointer-events-none absolute top-0 z-20 rounded-full bg-rose-500 px-3 py-1 text-xs font-extrabold text-white shadow-md">
              💦 Tumpah! Ulangi cup ini dari awal!
            </div>
          )}

          {!sudahCup ? (
            <div className="flex h-24 w-24 flex-col items-center justify-center rounded-b-3xl rounded-t-xl border-2 border-dashed border-slate-300 bg-slate-50 text-center">
              <CupSoda className="h-6 w-6 text-slate-400" />
              <span className="mt-1 px-1 text-[10px] font-extrabold text-slate-500">1. Ambil Cup</span>
            </div>
          ) : (
            <div className="relative flex flex-col items-center">
              {sudahTutup ? (
                <div className="anim-pop relative -mb-1 flex flex-col items-center">
                  <div className="h-4 w-2.5 -rotate-12 rounded-t-full border-2 border-slate-800 bg-rose-400" />
                  <div className="h-5 w-24 rounded-t-full border-2 border-slate-800 bg-sky-100" />
                </div>
              ) : (
                <div className="h-2.5 w-24 rounded-full border-2 border-slate-700 bg-white" />
              )}

              <div className="relative h-24 w-24 overflow-hidden rounded-b-3xl border-2 border-slate-800 bg-slate-50 shadow-md">
                <div
                  className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-amber-400 to-yellow-200 transition-all duration-150"
                  style={{ height: `${persenJus}%` }}
                />
                {jumlahMadu > 0 && (
                  <div
                    className="absolute inset-x-0 bottom-0 bg-amber-500/65 transition-all duration-150"
                    style={{ height: `${Math.min(35, jumlahMadu * 16)}%` }}
                  />
                )}
                <div className="relative z-10 flex h-full flex-col items-center justify-center gap-0.5 text-lg leading-none">
                  {jumlahEs > 0 && <span>{'🧊'.repeat(Math.min(2, jumlahEs))}</span>}
                  {jumlahJeruk > 0 && <span>{'🍋'.repeat(Math.min(2, jumlahJeruk))}</span>}
                  {jumlahMadu > 0 && <span className="text-sm">🍯</span>}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="w-full rounded-xl bg-amber-100/90 px-3 py-1.5 text-center text-xs font-extrabold text-amber-950">
          Berikutnya: {MAP_STASIUN[langkahSekarang.id]?.ikon} {MAP_STASIUN[langkahSekarang.id]?.label}
          {langkahSekarang.target > 1 ? ` (${ketuk}/${langkahSekarang.target})` : ''}
        </div>
      </div>

      {/* 6 Stasiun Bahan */}
      <div className="grid shrink-0 grid-cols-3 gap-2">
        {urutanTombol.map((id) => {
          const st = MAP_STASIUN[id];
          if (!st) return null;
          const adalahAktif = langkahSekarang?.id === id;
          return (
            <button
              key={id}
              type="button"
              disabled={disabled}
              onClick={() => onLangkah?.(id)}
              className={`flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-2xl border px-1.5 py-1.5 text-center font-extrabold transition active:scale-95 sm:min-h-[64px] ${
                adalahAktif
                  ? 'border-emerald-400 bg-emerald-500 text-white shadow-[0_8px_18px_-4px_rgba(16,185,129,0.5)]'
                  : 'border-slate-200 bg-white text-slate-900 shadow-sm hover:bg-slate-50'
              }`}
            >
              <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-xl ${adalahAktif ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'}`}>
                {ikonStasiun(id, 'h-4 w-4')}
              </span>
              <span className="w-full truncate text-[11px] leading-tight sm:text-xs">{st.label}</span>
              {adalahAktif && langkahSekarang.target > 1 && (
                <span className={`text-[10px] font-extrabold tabular-nums ${adalahAktif ? 'text-white/95' : 'text-slate-600'}`}>
                  {ketuk}/{langkahSekarang.target}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function LemonCepat({ s, meta }) {
  const { aksi } = usePermainan();
  const [goyang, setGoyang] = useState(false);
  const [tumpah, setTumpah] = useState(false);
  const [baruSelesai, setBaruSelesai] = useState(false);
  const timerEfekRef = useRef(null);
  const cupSebelumRef = useRef(0);
  const salahSebelumRef = useRef(0);

  const saya = s.saya || {
    resep: RESEP_LEMON[0],
    tahap: 0,
    ketuk: 0,
    cup: 0,
    streak: 0,
    salah: 0,
    urutanTombol: URUTAN_BAKU,
  };

  useEffect(() => {
    if (s.fase === 'main') {
      putarSuara('startTimer', { volume: 0.7 });
    } else if (s.fase === 'selesai') {
      putarSuara('ding', { volume: 0.85 });
    }
  }, [s.fase]);

  useEffect(() => {
    if (saya.cup > cupSebelumRef.current) {
      setBaruSelesai(true);
      clearTimeout(timerEfekRef.current);
      timerEfekRef.current = setTimeout(() => setBaruSelesai(false), 650);
    }
    cupSebelumRef.current = saya.cup;
  }, [saya.cup]);

  useEffect(() => {
    if (saya.salah > salahSebelumRef.current) {
      setGoyang(true);
      if (s.tingkat !== 'santai') setTumpah(true);
      const t = setTimeout(() => {
        setGoyang(false);
        setTumpah(false);
      }, 750);
      salahSebelumRef.current = saya.salah;
      return () => clearTimeout(t);
    }
    salahSebelumRef.current = saya.salah;
  }, [saya.salah, s.tingkat]);

  useEffect(() => () => clearTimeout(timerEfekRef.current), []);

  const tanganiLangkah = (idAksi) => {
    if (s.penonton || s.fase !== 'main') return;
    const langkah = saya.resep?.langkah?.[saya.tahap];
    if (langkah && idAksi === langkah.id) {
      const selesaiLangkah = saya.ketuk + 1 >= langkah.target;
      const selesaiCup = selesaiLangkah && saya.tahap + 1 >= saya.resep.langkah.length;
      if (selesaiCup) {
        getar([25, 20, 35], 'success');
        putarSuara('ding', { volume: 0.85 });
      } else {
        getar(14, 'impactLight');
        putarSuara('pop', { volume: 0.65, rate: idAksi === 'peras' ? 1.05 + saya.ketuk * 0.1 : 1 });
      }
    } else {
      getar(40, 'error');
      putarSuara('fart', { volume: 0.6 });
    }
    aksi(idAksi);
  };

  if (s.fase === 'selesai') {
    return (
      <ArenaLayar warnaKustom="linear-gradient(180deg, #FEF9C3 0%, #FDE047 100%)" gelap={false}>
        <ArenaHUD gelap={false} ikon="🍋" judul="Waktu Habis!" sub="Rekap cup es lemon tercepat" />
        <ArenaKartu className="no-scrollbar flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto !p-3.5">
          {(s.papanRace || []).map((p, idx) => (
            <div
              key={p.id}
              className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-extrabold ${
                idx === 0 ? 'bg-amber-50 text-amber-950 ring-1 ring-amber-200' : 'bg-slate-50 text-slate-900'
              }`}
            >
              <span>{idx + 1}. {p.avatar} {p.nama}</span>
              <span className="tabular-nums text-[#2563EB]">🥤 {p.cup} cup · {p.skor} pts</span>
            </div>
          ))}
        </ArenaKartu>
      </ArenaLayar>
    );
  }

  return (
    <ArenaLayar warnaKustom="linear-gradient(180deg, #FEF9C3 0%, #FDE047 100%)" gelap={false}>
      <ArenaHUD
        gelap={false}
        ikon="🍋"
        judul={meta?.nama || 'Make The Lemon Quickly'}
        sisaMs={s.sisaMs}
        totalMs={s.totalMs || 40000}
        versi={s._n}
      />

      {s.penonton ? (
        <ArenaKartu className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="text-lg font-extrabold text-slate-900">👁️ Mode Pengamat</p>
          <p className="mt-1 text-xs font-semibold text-slate-500">Pantau balapan barista meracik pesanan es lemon!</p>
        </ArenaKartu>
      ) : (
        <ArenaLemon
          resep={saya.resep}
          tahap={saya.tahap}
          ketuk={saya.ketuk}
          cup={saya.cup}
          streak={saya.streak}
          urutanTombol={saya.urutanTombol}
          tingkat={s.tingkat || 'normal'}
          goyang={goyang}
          tumpah={tumpah}
          baruSelesai={baruSelesai}
          onLangkah={tanganiLangkah}
        />
      )}

      {Array.isArray(s.papanRace) && s.papanRace.length > 0 && (
        <div className="no-scrollbar flex shrink-0 items-center gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white/90 px-2.5 py-1.5 shadow-sm">
          <span className="shrink-0 text-xs font-extrabold">🏁</span>
          {s.papanRace.slice(0, 6).map((p) => (
            <span key={p.id} className="shrink-0 whitespace-nowrap rounded-xl bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums text-amber-950">
              {p.avatar} {p.nama}: {p.cup}🥤
            </span>
          ))}
        </div>
      )}
    </ArenaLayar>
  );
}
