'use client';
import { useEffect, useState } from 'react';
import { Check, Hand } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Pesan } from '@/components/ui';
import { ArenaHUD, ArenaJuriDock, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import { bacakanTeks, putarSuara } from '@/lib/efek';

export default function SebutTiga({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const [hitung, setHitung] = useState(0);
  const sayaGiliran = s.pemainId === idPemain;
  const n = Math.max(1, Number(s.sebutan) || 3);
  const kategori = String(s.kategori || '').replace(/^sebut\s+\d+/i, `Sebut ${n}`);

  useEffect(() => { setHitung(0); }, [s.giliran, s.fase]);

  useEffect(() => {
    if (s.fase === 'main') {
      putarSuara('startTimer', { volume: 0.75 });
      if (kategori) bacakanTeks(kategori);
    }
    else if (s.fase === 'periksa') putarSuara('stopTimer', { volume: 0.7 });
    else if (s.fase === 'hasil') putarSuara(s.lolos ? 'ding' : 'fart', { volume: 0.8 });
  }, [s.fase, s.giliran, s.lolos, kategori]);

  if (s.fase === 'selesai') {
    return (
      <ArenaLayar tema="pesta">
        <Pesan emoji="🎉" judul="Semua giliran selesai!" />
      </ArenaLayar>
    );
  }

  if (s.fase === 'hasil') {
    return (
      <ArenaLayar tema="pesta">
        <Pesan emoji={s.lolos ? '✅' : '❌'} judul={s.lolos ? `${s.pemainNama} berhasil! +1` : `${s.pemainNama} gagal`} />
      </ArenaLayar>
    );
  }

  const totalTimer = s.fase === 'bersiap' ? 10000 : s.fase === 'main' ? s.durasi * 1000 : 12000;

  return (
    <ArenaLayar tema="pesta">
      <ArenaHUD
        ikon="🗣️"
        judul={meta?.nama || 'Sebut Cepat'}
        sub={`Giliran ${s.giliran} dari ${s.total}`}
        sisaMs={s.sisaMs}
        totalMs={totalTimer}
        versi={s._n}
      />

      <ArenaKartu varian="kacaTerang" key={kategori} className="anim-pop shrink-0 !p-4 text-center">
        <span className="inline-block rounded-full bg-indigo-100 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">
          Tantangan
        </span>
        <p className="mt-1 font-display text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl">
          {kategori}
        </p>
      </ArenaKartu>

      {s.fase === 'bersiap' && (
        <div className="flex min-h-0 flex-1 flex-col justify-between gap-3">
          <div className="flex min-h-0 flex-1 items-center justify-center">
            <ArenaKartu varian="kaca" className="w-full text-center">
              <div className="anim-pop text-5xl">{sayaGiliran ? '🗣️' : '👂'}</div>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-white">
                {sayaGiliran ? 'Giliranmu Bersiap!' : `${s.pemainNama} Akan Menjawab`}
              </h2>
              <p className="mt-1.5 text-sm font-semibold text-white/75">
                {sayaGiliran
                  ? `Kamu punya ${s.durasi} detik untuk menyebut ${n} jawaban lantang.`
                  : `Hitung ${n} jawabannya dan jadilah juri yang adil.`}
              </p>
            </ArenaKartu>
          </div>
          {sayaGiliran && (
            <button
              type="button"
              onClick={() => aksi('mulai')}
              className="inline-flex min-h-[54px] shrink-0 items-center justify-center rounded-2xl bg-amber-400 px-5 py-3 font-display text-lg font-extrabold text-slate-950 shadow-lg transition hover:bg-amber-300 active:scale-[0.97]"
            >
              Mulai Sekarang!
            </button>
          )}
        </div>
      )}

      {s.fase === 'main' && (
        <div className="flex min-h-0 flex-1 flex-col justify-between gap-3">
          {sayaGiliran ? (
            <>
              <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center">
                <button
                  type="button"
                  onClick={() => { putarSuara('plus', { volume: 0.65 }); setHitung((c) => Math.min(n, c + 1)); }}
                  className="flex h-36 w-36 flex-col items-center justify-center rounded-full border-4 border-amber-300/80 bg-white/15 text-white shadow-[0_0_40px_rgba(251,191,36,0.28)] backdrop-blur-md transition active:scale-95"
                >
                  <Hand className="h-6 w-6 text-amber-300" />
                  <span className="mt-1 font-display text-4xl font-black tabular-nums">{hitung}/{n}</span>
                  <span className="text-[11px] font-bold text-white/80">Ketuk Hitung</span>
                </button>
                <p className="text-sm font-extrabold text-white/85">Sebut {n} jawaban dengan lantang!</p>
              </div>
              <button
                type="button"
                onClick={() => { putarSuara('whistle', { volume: 0.7 }); aksi('sudah'); }}
                className="inline-flex min-h-[54px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 font-display text-lg font-extrabold text-white shadow-lg transition hover:bg-emerald-400 active:scale-[0.97]"
              >
                <Check className="h-5 w-5" />
                <span>Sudah {n}!</span>
              </button>
            </>
          ) : (
            <div className="flex min-h-0 flex-1 items-center justify-center">
              <ArenaKartu varian="kaca" className="w-full text-center">
                <div className="text-5xl">⏱️</div>
                <h2 className="mt-2 font-display text-2xl font-extrabold text-white">
                  {s.pemainNama} Sedang Menyebut…
                </h2>
                <p className="mt-1.5 text-sm font-semibold text-white/75">
                  Pastikan dia menyebut {n} jawaban yang benar & sesuai kategori.
                </p>
              </ArenaKartu>
            </div>
          )}
        </div>
      )}

      {s.fase === 'periksa' && (
        <div className="flex min-h-0 flex-1 flex-col justify-between gap-3">
          <div className="flex min-h-0 flex-1 items-center justify-center">
            <ArenaKartu varian="kaca" className="w-full text-center">
              <div className="text-5xl">🧑‍⚖️</div>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-white">
                {sayaGiliran ? 'Juri Sedang Menilai…' : `Apakah ${s.pemainNama} Berhasil?`}
              </h2>
              <p className="mt-1.5 text-sm font-semibold text-white/75">
                {sayaGiliran
                  ? 'Tunggu teman-teman memutuskan jawabanmu.'
                  : `${n} jawaban benar & sesuai kategori?`}
              </p>
            </ArenaKartu>
          </div>
          {!sayaGiliran && (
            <ArenaJuriDock
              suaraSaya={s.suaraSaya}
              onNilai={(sah) => aksi('nilai', { sah })}
              infoSuara={`${s.sudahMenilai} dari ${s.jumlahJuri} juri sudah menilai`}
            />
          )}
          {sayaGiliran && (
            <p className="shrink-0 text-center text-xs font-extrabold text-white/75">
              {s.sudahMenilai} dari {s.jumlahJuri} juri sudah menilai
            </p>
          )}
        </div>
      )}
    </ArenaLayar>
  );
}
