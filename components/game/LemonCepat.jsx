'use client';
// components/game/LemonCepat.jsx — Make The Lemon Quickly (Online + ArenaLemon reusable).
// Pesanan bervariasi tiap cup, tombol teracak di level lebih tinggi, dan cup tumpah bila salah tekan!
import { useEffect, useRef, useState } from 'react';
import { Check, Citrus, CupSoda, Droplets, Flame, Hand, Shuffle, Snowflake, Sparkles } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, BarWaktu, Kartu, Pesan, Detik } from '@/components/ui';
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
    <div className="flex flex-col gap-2.5">
      {/* Tiket Pesanan Dinamis */}
      <div className="rounded-2xl border-4 border-[#1A1033] bg-white p-2.5 shadow-[4px_4px_0_#1A1033]">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="text-lg">{resep?.ikon || '🍋'}</span>
            <p className="truncate text-xs font-black sm:text-sm">
              Order #{cup + 1}: {resep?.nama || 'Es Lemon'}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {diacak && (
              <span className="inline-flex items-center gap-0.5 rounded-full border-2 border-[#1A1033] bg-[#FF5CA8] px-2 py-0.5 text-[10px] font-black text-white">
                <Shuffle className="h-3 w-3" />
                <span>Acak!</span>
              </span>
            )}
            <span className="rounded-full border-2 border-[#1A1033] bg-[#FFE14D] px-2 py-0.5 text-[10px] font-black">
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
                className={`inline-flex items-center gap-1 rounded-xl border-2 border-[#1A1033] px-2 py-1 text-[11px] font-black tabular-nums transition ${
                  aktif
                    ? 'bg-[#FFE14D] text-[#1A1033] shadow-[2px_2px_0_#1A1033]'
                    : selesai
                      ? 'bg-[#2EE6A6] text-[#1A1033]'
                      : 'bg-[#FFF8E7] text-[#1A1033]/55'
                }`}
              >
                <span>{selesai ? '✓' : `${idx + 1}.`}</span>
                <span>{l.label}</span>
                {l.target > 1 && (
                  <span className="rounded bg-white/80 px-1 text-[10px]">
                    {selesai ? `${l.target}/${l.target}` : aktif ? `${ketuk}/${l.target}` : `×${l.target}`}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Meja Racik Visual */}
      <Kartu className={`relative flex flex-col items-center gap-2.5 overflow-hidden !bg-[#FFFDF5] py-3 ${goyang ? 'anim-goyang' : ''}`}>
        <div className="flex w-full items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#1A1033] bg-[#FFE14D] px-3 py-1 text-xs font-black tabular-nums">
            <CupSoda className="h-3.5 w-3.5" />
            <span>{cup} Cup Jadi</span>
          </span>
          {tingkat === 'rush' && (
            <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#1A1033] bg-[#FF5CA8] px-2.5 py-0.5 text-[11px] font-black text-white">
              <Flame className="h-3 w-3" />
              <span>RUSH</span>
            </span>
          )}
          <ComboStreak streak={streak} compact labelBonus="Cepat" />
        </div>

        {/* Ilustrasi Cup Dinamis */}
        <div className="relative my-0.5 flex h-36 w-full flex-col items-center justify-end">
          {baruSelesai && (
            <div className="anim-naik pointer-events-none absolute top-0 z-20 inline-flex items-center gap-1 rounded-full border-2 border-[#1A1033] bg-[#2EE6A6] px-3 py-1 text-xs font-black text-[#1A1033] shadow-[2px_2px_0_#1A1033]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Pesanan Selesai!</span>
            </div>
          )}

          {tumpah && (
            <div className="anim-pop pointer-events-none absolute top-0 z-20 rounded-full border-2 border-[#1A1033] bg-[#FF5CA8] px-3 py-1 text-xs font-black text-white shadow-[2px_2px_0_#1A1033]">
              💦 Tumpah! Ulangi cup ini dari awal!
            </div>
          )}

          {!sudahCup ? (
            <div className="flex h-24 w-24 flex-col items-center justify-center rounded-b-3xl rounded-t-xl border-4 border-dashed border-[#1A1033]/40 bg-[#FFF8E7] text-center">
              <CupSoda className="h-6 w-6 opacity-45" />
              <span className="mt-1 px-1 text-[10px] font-black opacity-60">1. Ambil Cup</span>
            </div>
          ) : (
            <div className="relative flex flex-col items-center">
              {sudahTutup ? (
                <div className="anim-pop relative -mb-1 flex flex-col items-center">
                  <div className="h-4 w-2.5 -rotate-12 rounded-t-full border-2 border-[#1A1033] bg-[#FF5CA8]" />
                  <div className="h-5 w-24 rounded-t-full border-4 border-[#1A1033] bg-[#E0F2FE]" />
                </div>
              ) : (
                <div className="h-2.5 w-24 rounded-full border-[3px] border-[#1A1033] bg-white" />
              )}

              <div className="relative h-24 w-24 overflow-hidden rounded-b-3xl border-4 border-[#1A1033] bg-white shadow-[4px_4px_0_#1A1033]">
                {/* Lapisan Jus Lemon + Madu */}
                <div
                  className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#FACC15] to-[#FEF08A] transition-all duration-150"
                  style={{ height: `${persenJus}%` }}
                />
                {jumlahMadu > 0 && (
                  <div
                    className="absolute inset-x-0 bottom-0 bg-[#F59E0B]/65 transition-all duration-150"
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

        <div className="w-full rounded-xl border-2 border-[#1A1033] bg-[#FFE14D]/65 px-3 py-1 text-center text-xs font-black">
          Berikutnya: {MAP_STASIUN[langkahSekarang.id]?.ikon} {MAP_STASIUN[langkahSekarang.id]?.label}
          {langkahSekarang.target > 1 ? ` (${ketuk}/${langkahSekarang.target})` : ''}
        </div>
      </Kartu>

      {/* 6 Stasiun Bahan (Teracak pada Level Tinggi!) */}
      <div className="grid grid-cols-2 gap-2">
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
              className={`flex min-h-[62px] items-center gap-2.5 rounded-2xl border-4 border-[#1A1033] px-3 py-2 text-left font-black transition active:translate-y-[2px] ${
                adalahAktif
                  ? 'bg-[#2EE6A6] text-[#1A1033] shadow-[4px_4px_0_#1A1033] ring-4 ring-[#1A1033]/15'
                  : 'bg-white text-[#1A1033]'
              }`}
            >
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-[#1A1033] ${adalahAktif ? 'bg-white' : 'bg-[#FFF8E7]'}`}>
                {ikonStasiun(id, 'h-5 w-5')}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm leading-tight">{st.label}</span>
                <span className="block truncate text-[11px] font-bold opacity-75">
                  {adalahAktif && langkahSekarang.target > 1 ? `Ketuk ${ketuk}/${langkahSekarang.target}` : st.sub}
                </span>
              </span>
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
      <Layar warna={meta.warna}>
        <Pesan emoji="🍋" judul="Waktu Habis!" isi="Rekap cup es lemon tercepat:" />
        <Kartu className="flex flex-col gap-2">
          {(s.papanRace || []).map((p, idx) => (
            <div key={p.id} className="flex items-center justify-between rounded-xl border-2 border-[#1A1033] bg-[#FFF8E7] px-3 py-2 text-sm font-black">
              <span>{idx + 1}. {p.avatar} {p.nama}</span>
              <span className="tabular-nums">🥤 {p.cup} cup · {p.skor} pts</span>
            </div>
          ))}
        </Kartu>
      </Layar>
    );
  }

  return (
    <Layar warna={meta.warna}>
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full border-2 border-[#1A1033] bg-white px-3 py-1 text-xs font-black">
          🍋 Make The Lemon Quickly
        </span>
        <span className="rounded-full border-2 border-[#1A1033] bg-[#FFE14D] px-3 py-1 text-xs font-black tabular-nums">
          ⏱️ <Detik sisaMs={s.sisaMs} versi={s._n} />d
        </span>
      </div>

      <BarWaktu sisaMs={s.sisaMs} totalMs={s.totalMs || 40000} versi={s._n} />

      {s.penonton ? (
        <Kartu className="text-center">
          <p className="text-base font-black">👁️ Mode Pengamat</p>
          <p className="mt-1 text-xs font-bold opacity-75">Pantau balapan barista meracik pesanan es lemon!</p>
        </Kartu>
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
        <Kartu className="flex flex-col gap-1.5 !p-3">
          <p className="text-xs font-black uppercase opacity-75">🏁 Papan Balap Barista</p>
          <div className="flex flex-wrap gap-1.5">
            {s.papanRace.slice(0, 5).map((p) => (
              <span key={p.id} className="rounded-full border-2 border-[#1A1033] bg-white px-2.5 py-0.5 text-xs font-black tabular-nums">
                {p.avatar} {p.nama}: {p.cup}🥤
              </span>
            ))}
          </div>
        </Kartu>
      )}
    </Layar>
  );
}
