'use client';
import { Ban, Check, SkipForward } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Pesan } from '@/components/ui';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import { getar } from '@/lib/efek';

export default function Tabu({ s, meta }) {
  const { aksi } = usePermainan();

  if (s.fase === 'selesai') {
    return (
      <ArenaLayar tema="tabu">
        <Pesan emoji="🎉" judul="Semua giliran selesai!" />
      </ArenaLayar>
    );
  }

  if (s.fase === 'bersiap') {
    const infoPeran = s.peran === 'pemberi'
      ? {
          emoji: '🗣️',
          judul: 'Kamu Pemberi Petunjuk!',
          isi: 'Jelaskan kata tanpa menyebut kata terlarang. Tim lawan akan menekan TABU kalau kamu salah.',
        }
      : s.peran === 'penebak'
        ? {
            emoji: '👂',
            judul: `Dengarkan ${s.giverNama}`,
            isi: 'Tebak kata secepat mungkin dari petunjuk timmu!',
          }
        : {
            emoji: '👀',
            judul: 'Kamu Pengawas!',
            isi: `Perhatikan ${s.giverNama}. Tekan tombol TABU kalau ia menyebut kata terlarang!`,
          };

    return (
      <ArenaLayar tema="tabu">
        <ArenaHUD
          ikon="🚫"
          judul={meta?.nama || 'Tabu'}
          sub={`Giliran ${s.giliran} dari ${s.total}`}
          sisaMs={s.sisaMs}
          totalMs={15000}
          versi={s._n}
        />

        <div className="flex min-h-0 flex-1 items-center justify-center">
          <ArenaKartu varian="kaca" className="w-full text-center">
            <div className="anim-pop text-5xl">{infoPeran.emoji}</div>
            <h2 className="mt-2.5 font-display text-2xl font-extrabold text-white sm:text-3xl">
              {infoPeran.judul}
            </h2>
            <p className="mt-2 text-sm font-semibold text-white/80">{infoPeran.isi}</p>
          </ArenaKartu>
        </div>

        {s.peran === 'pemberi' && (
          <button
            type="button"
            onClick={() => aksi('mulai')}
            className="inline-flex min-h-[54px] shrink-0 items-center justify-center rounded-2xl bg-amber-400 px-5 py-3 font-display text-lg font-extrabold text-slate-950 shadow-lg transition hover:bg-amber-300 active:scale-[0.97]"
          >
            Mulai Giliran!
          </button>
        )}
      </ArenaLayar>
    );
  }

  if (s.fase === 'jeda') {
    return (
      <ArenaLayar tema="tabu">
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <ArenaKartu varian="kaca" className="w-full text-center">
            <div className="anim-pop text-5xl">⏰</div>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">Waktu Habis!</h2>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm font-extrabold">
              <span className="rounded-xl bg-emerald-500/25 px-3 py-1 text-emerald-200">✅ Benar {s.benar}</span>
              <span className="rounded-xl bg-rose-500/25 px-3 py-1 text-rose-200">🚫 Tabu {s.tabu}</span>
              <span className="rounded-xl bg-white/12 px-3 py-1 text-white/85">⏭️ Lewati {s.lewat}</span>
            </div>
          </ArenaKartu>
        </div>
      </ArenaLayar>
    );
  }

  return (
    <ArenaLayar tema="tabu">
      <ArenaHUD
        ikon="🚫"
        judul={meta?.nama || 'Tabu'}
        sub={`✅ ${s.benar} · 🚫 ${s.tabu} · ⏭️ ${s.lewat}`}
        sisaMs={s.sisaMs}
        totalMs={s.durasi * 1000}
        versi={s._n}
      />

      {s.peran === 'penebak' ? (
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <ArenaKartu varian="kaca" className="w-full text-center">
            <div className="text-5xl">🤔</div>
            <h2 className="mt-2.5 font-display text-2xl font-extrabold text-white sm:text-3xl">
              Tebak Kata dari {s.giverNama}!
            </h2>
            <p className="mt-2 inline-flex rounded-full bg-emerald-500/25 px-3.5 py-1 text-sm font-extrabold text-emerald-200">
              ✅ {s.benar} benar sejauh ini
            </p>
          </ArenaKartu>
        </div>
      ) : (
        <>
          <div className="flex min-h-0 flex-1 items-center justify-center">
            <ArenaKartu
              key={s.nomor}
              varian="kacaTerang"
              className="anim-pop flex max-h-full w-full flex-col items-center justify-center gap-3 overflow-y-auto !p-5 text-center"
            >
              <span className="inline-block rounded-full bg-rose-100 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-rose-700">
                {s.peran === 'pemberi' ? 'Jelaskan Kata Ini' : 'Awasi Kata Ini'}
              </span>
              <p className="font-display text-4xl font-black leading-tight text-slate-900 sm:text-5xl">
                {s.kartu?.kata}
              </p>
              <div className="mt-1 flex w-full flex-col gap-1.5">
                {s.kartu?.terlarang.map((k) => (
                  <div
                    key={k}
                    className="rounded-2xl bg-gradient-to-r from-rose-600 to-rose-500 px-4 py-2 font-display text-lg font-extrabold text-white shadow-sm sm:text-xl"
                  >
                    🚫 {k}
                  </div>
                ))}
              </div>
            </ArenaKartu>
          </div>

          <div className="mt-auto shrink-0 pt-1">
            {s.peran === 'pemberi' ? (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => aksi('lewat')}
                  className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/12 px-4 py-3 font-display text-base font-extrabold text-white transition hover:bg-white/20 active:scale-[0.97]"
                >
                  <SkipForward className="h-4 w-4" />
                  <span>Lewati</span>
                </button>
                <button
                  type="button"
                  onClick={() => aksi('benar')}
                  className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 font-display text-base font-extrabold text-white shadow-lg transition hover:bg-emerald-400 active:scale-[0.97]"
                >
                  <Check className="h-5 w-5" />
                  <span>Benar</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => { getar(45, 'impactHeavy'); aksi('tabu', { nomor: s.nomor }); }}
                className="inline-flex min-h-[68px] w-full items-center justify-center gap-2.5 rounded-3xl bg-gradient-to-r from-rose-600 to-red-500 px-6 py-4 font-display text-2xl font-black text-white shadow-[0_12px_28px_-6px_rgba(244,63,94,0.6)] transition hover:brightness-105 active:scale-[0.96] sm:text-3xl"
              >
                <Ban className="h-7 w-7" strokeWidth={2.75} />
                <span>TABU!</span>
              </button>
            )}
          </div>
        </>
      )}
    </ArenaLayar>
  );
}
