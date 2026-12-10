'use client';
// Sebut N versi 1 HP: sebut N hal dari kategori sebelum waktu habis; teman-teman menilai bersama.
import { useRef, useState } from 'react';
import { Check, Hand, ThumbsDown, ThumbsUp } from 'lucide-react';
import { Tombol } from '@/components/ui';
import ComboStreak, { hitungKelipatanCombo } from '@/components/ui/ComboStreak';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import { OperHP, useTimer, acak, buatAntrean, tukarGiliranAntrean } from '../kit';
import { ambilKonten } from '@/engine/konten.js';
import { bacakanTeks, getar, putarSuara } from '@/lib/efek';

export default function SebutTigaOff({ pemain, opsi, meta, tambah, selesai }) {
  const [antrean, setAntrean] = useState(() => buatAntrean(pemain, opsi.ronde, acak));
  const daftar = useRef(ambilKonten('sebut_3', 100));
  const [gi, setGi] = useState(0);
  const [fase, setFase] = useState('oper'); // oper | main | nilai | hasil
  const [kategori, setKategori] = useState('');
  const [lolos, setLolos] = useState(false);
  const [poinDidapat, setPoinDidapat] = useState(0);
  const [hitung, setHitung] = useState(0);
  const streakRef = useRef({});
  const t = useTimer();
  const pemainIni = pemain.find((p) => p.id === antrean[gi]);
  const curStreak = streakRef.current[pemainIni?.id] || 0;
  const durasi = Math.max(10, Math.min(180, opsi.durasi)) * 1000;
  const sebutan = Math.max(1, Math.min(50, Number(opsi.sebutan) || 3));
  const formatKategori = (teks) => String(teks || '').replace(/^sebut\s+\d+/i, `Sebut ${sebutan}`);

  function berikut() { if (gi + 1 >= antrean.length) return selesai(); setGi(gi + 1); setHitung(0); setFase('oper'); }

  if (fase === 'oper') {
    return (
      <OperHP
        pemain={pemainIni}
        warna={meta.warna}
        kecilNomor={`Giliran ${gi + 1} dari ${antrean.length}`}
        judul="Giliran Menyebut:"
        isi={`Kamu punya ${opsi.durasi} detik untuk menyebut ${sebutan} hal.`}
        tombol="Aku Siap — Tampilkan Kategori"
        onGantiPemain={(arah) => setAntrean((a) => tukarGiliranAntrean(a, gi, pemain, arah))}
        onSiap={() => {
          const raw = daftar.current.pop() ?? `Sebut ${sebutan} benda di sekitarmu`;
          const teks = formatKategori(raw);
          setKategori(teks);
          setHitung(0);
          setFase('main');
          putarSuara('startTimer', { volume: 0.75 });
          bacakanTeks(teks);
          t.mulai(durasi, () => { getar([35, 25, 45], 'impactMedium'); putarSuara('stopTimer', { volume: 0.7 }); setFase('nilai'); });
        }}
      />
    );
  }

  if (fase === 'hasil') {
    return (
      <ArenaLayar tema="pesta">
        <ArenaHUD ikon="🗣️" judul={meta.nama} sub={`Giliran ${gi + 1}/${antrean.length}`} kanan={<ComboStreak streak={curStreak} compact />} />
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <ArenaKartu varian="kaca" className="w-full text-center">
            <div className="anim-pop text-6xl">{lolos ? '✅' : '❌'}</div>
            <h2 className="mt-3 font-display text-2xl font-extrabold text-white">
              {lolos ? `${pemainIni.nama} Dapat ${poinDidapat} Poin!` : 'Belum Berhasil'}
            </h2>
          </ArenaKartu>
        </div>
        <Tombol warna="#2563EB" className="shrink-0" onClick={berikut}>
          {gi + 1 >= antrean.length ? 'Lihat Hasil Akhir 🏆' : 'Giliran Berikutnya ➜'}
        </Tombol>
      </ArenaLayar>
    );
  }

  if (fase === 'nilai') {
    const potensiPoin = hitungKelipatanCombo(curStreak + 1);
    return (
      <ArenaLayar tema="pesta">
        <ArenaHUD ikon="🧑‍⚖️" judul="Penilaian Juri" sub={`${pemainIni.avatar} ${pemainIni.nama}`} kanan={<ComboStreak streak={curStreak} compact />} />
        <ArenaKartu varian="kacaTerang" className="shrink-0 !p-3.5 text-center">
          <p className="font-display text-lg font-extrabold text-slate-900 sm:text-xl">{kategori}</p>
        </ArenaKartu>
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <ArenaKartu varian="kaca" className="w-full text-center">
            <div className="text-5xl">🧑‍⚖️</div>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-white">
              Apakah {pemainIni.nama} Berhasil?
            </h2>
            <p className="mt-1.5 text-sm font-semibold text-white/75">
              Harus {sebutan} jawaban benar & sesuai kategori.
            </p>
          </ArenaKartu>
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => {
              getar(35, 'impactLight');
              putarSuara('fart', { volume: 0.75 });
              streakRef.current[pemainIni.id] = 0;
              setPoinDidapat(0);
              setLolos(false);
              setFase('hasil');
            }}
            className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-rose-500 px-4 py-3 font-display text-base font-extrabold text-white shadow-lg transition hover:bg-rose-400 active:scale-[0.97]"
          >
            <ThumbsDown className="h-5 w-5" />
            <span>Tidak</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const nextStreak = (streakRef.current[pemainIni.id] || 0) + 1;
              streakRef.current[pemainIni.id] = nextStreak;
              const mult = hitungKelipatanCombo(nextStreak);
              getar(nextStreak >= 2 ? [25, 20, 45] : 25, 'impactMedium');
              putarSuara('ding', { volume: 0.8 });
              tambah(pemainIni.id, mult);
              setPoinDidapat(mult);
              setLolos(true);
              setFase('hasil');
            }}
            className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 font-display text-base font-extrabold text-white shadow-lg transition hover:bg-emerald-400 active:scale-[0.97]"
          >
            <ThumbsUp className="h-5 w-5" />
            <span>Sah (+{potensiPoin})</span>
          </button>
        </div>
      </ArenaLayar>
    );
  }

  const detik = Math.ceil(t.sisa / 1000);
  const persen = durasi ? Math.min(100, (t.sisa / durasi) * 100) : 0;
  const mepet = detik <= 3;

  return (
    <ArenaLayar tema="pesta">
      <ArenaHUD
        ikon={pemainIni.avatar}
        judul={pemainIni.nama}
        sub={`Sebut ${sebutan} jawaban!`}
        kanan={
          <span className={`rounded-2xl px-3 py-1.5 text-sm font-black tabular-nums ${mepet ? 'anim-denyut bg-rose-500 text-white' : 'border border-white/15 bg-white/12 text-white'}`}>
            {detik}d
          </span>
        }
      />
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15 p-0.5">
        <div className="h-full rounded-full transition-[width] duration-100 ease-linear" style={{ width: `${persen}%`, background: mepet ? '#FB7185' : '#FBBF24' }} />
      </div>

      <ArenaKartu varian="kacaTerang" key={kategori} className="anim-pop shrink-0 !p-4 text-center">
        <p className="font-display text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl">{kategori}</p>
      </ArenaKartu>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 text-center">
        <button
          type="button"
          onClick={() => { getar(12, 'impactLight'); putarSuara('plus', { volume: 0.65 }); setHitung((c) => Math.min(sebutan, c + 1)); }}
          className="flex h-36 w-36 flex-col items-center justify-center rounded-full border-4 border-amber-300/80 bg-white/15 text-white shadow-[0_0_40px_rgba(251,191,36,0.28)] backdrop-blur-md transition active:scale-95"
        >
          <Hand className="h-6 w-6 text-amber-300" />
          <span className="mt-1 font-display text-4xl font-black tabular-nums">{hitung}/{sebutan}</span>
          <span className="text-[11px] font-bold text-white/80">Ketuk Hitung</span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => { t.henti(); getar(25, 'impactMedium'); putarSuara('whistle', { volume: 0.7 }); setFase('nilai'); }}
        className="inline-flex min-h-[54px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 font-display text-lg font-extrabold text-white shadow-lg transition hover:bg-emerald-400 active:scale-[0.97]"
      >
        <Check className="h-5 w-5" />
        <span>Sudah {sebutan}!</span>
      </button>
    </ArenaLayar>
  );
}
