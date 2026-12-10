'use client';
import { useEffect } from 'react';
import { CheckCircle2, Flame, MessageCircle, SkipForward } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Pesan } from '@/components/ui';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import { bacakanTeks, putarSuara } from '@/lib/efek';

export default function JujurBerani({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const sayaGiliran = s.pemainId === idPemain;

  useEffect(() => {
    if (s.fase === 'jalan') {
      putarSuara('paper', { volume: 0.7 });
      if (s.isi) bacakanTeks(s.isi);
    }
    else if (s.fase === 'hasil') putarSuara(s.hasil === 'selesai' ? 'ding' : 'fart', { volume: 0.75 });
  }, [s.fase, s.giliran, s.hasil, s.isi]);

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
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <ArenaKartu varian="kaca" className="w-full text-center">
            <div className="anim-pop text-6xl">{s.hasil === 'selesai' ? '✅' : '⏭️'}</div>
            <h2 className="mt-3 font-display text-2xl font-extrabold text-white sm:text-3xl">
              {s.hasil === 'selesai'
                ? `${s.pemainNama} Menyelesaikannya!`
                : `${s.pemainNama} Melewati`}
            </h2>
            <p className={`mt-2 inline-flex rounded-full px-3.5 py-1 text-sm font-extrabold ${
              s.hasil === 'selesai' ? 'bg-emerald-500/25 text-emerald-200' : 'bg-rose-500/25 text-rose-200'
            }`}>
              {s.hasil === 'selesai' ? '+1 poin' : '−1 poin'}
            </p>
          </ArenaKartu>
        </div>
      </ArenaLayar>
    );
  }

  return (
    <ArenaLayar tema="pesta">
      <ArenaHUD
        ikon="🔥"
        judul={meta?.nama || 'Jujur / Berani'}
        sub={`Giliran ${s.giliran} dari ${s.total}`}
        sisaMs={s.sisaMs}
        totalMs={s.fase === 'pilih' ? 20000 : 60000}
        versi={s._n}
      />

      {s.fase === 'pilih' && (
        sayaGiliran ? (
          <div className="flex min-h-0 flex-1 flex-col justify-between gap-3">
            <div className="flex min-h-0 flex-1 items-center justify-center">
              <ArenaKartu varian="kaca" className="w-full text-center">
                <div className="anim-pop text-5xl">🎭</div>
                <h2 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
                  Giliranmu Memilih!
                </h2>
                <p className="mt-1.5 text-sm font-semibold text-white/75">
                  Pilih jujur menjawab pertanyaan atau berani lakukan tantangan.
                </p>
              </ArenaKartu>
            </div>
            <div className="grid shrink-0 grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => aksi('pilih', { tipe: 'jujur' })}
                className="flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-3xl border border-cyan-300/40 bg-gradient-to-br from-cyan-400 to-sky-600 p-4 text-white shadow-lg transition hover:brightness-105 active:scale-[0.97]"
              >
                <MessageCircle className="h-8 w-8" />
                <span className="font-display text-xl font-extrabold">Jujur</span>
              </button>
              <button
                type="button"
                onClick={() => aksi('pilih', { tipe: 'berani' })}
                className="flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-3xl border border-rose-300/40 bg-gradient-to-br from-rose-500 to-orange-500 p-4 text-white shadow-lg transition hover:brightness-105 active:scale-[0.97]"
              >
                <Flame className="h-8 w-8" />
                <span className="font-display text-xl font-extrabold">Berani</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 items-center justify-center">
            <ArenaKartu varian="kaca" className="w-full text-center">
              <div className="text-5xl">🤔</div>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-white">
                {s.pemainNama} Sedang Memilih…
              </h2>
              <p className="mt-1.5 text-sm font-semibold text-white/75">Jujur atau Berani?</p>
            </ArenaKartu>
          </div>
        )
      )}

      {s.fase === 'jalan' && (
        <div className="flex min-h-0 flex-1 flex-col justify-between gap-3">
          <div className="flex shrink-0 items-center justify-center">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs font-extrabold uppercase tracking-wider shadow-sm ${
              s.tipe === 'jujur' ? 'bg-cyan-400 text-slate-950' : 'bg-rose-500 text-white'
            }`}>
              {s.tipe === 'jujur' ? '💬 JUJUR' : '🔥 BERANI'} · {s.pemainNama}
            </span>
          </div>

          <div className="flex min-h-0 flex-1 items-center justify-center">
            <ArenaKartu
              key={s.isi}
              varian="kacaTerang"
              className="anim-pop max-h-full w-full overflow-y-auto !p-6 text-center"
            >
              <p className="font-display text-2xl font-extrabold leading-snug text-slate-900 sm:text-3xl">
                {s.isi}
              </p>
            </ArenaKartu>
          </div>

          <div className="mt-auto shrink-0 pt-1">
            {sayaGiliran ? (
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => aksi('lewati')}
                  className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/12 px-4 py-3 font-display text-base font-extrabold text-white transition hover:bg-white/20 active:scale-[0.97]"
                >
                  <SkipForward className="h-4 w-4" />
                  <span>Lewati (−1)</span>
                </button>
                <button
                  type="button"
                  onClick={() => aksi('selesai')}
                  className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 font-display text-base font-extrabold text-white shadow-lg transition hover:bg-emerald-400 active:scale-[0.97]"
                >
                  <CheckCircle2 className="h-5 w-5" />
                  <span>Selesai (+1)</span>
                </button>
              </div>
            ) : (
              <ArenaKartu varian="kaca" className="!py-3 text-center">
                <p className="text-sm font-extrabold text-white/90">
                  📣 Tonton dan sorakin {s.pemainNama}!
                </p>
              </ArenaKartu>
            )}
          </div>
        </div>
      )}
    </ArenaLayar>
  );
}
