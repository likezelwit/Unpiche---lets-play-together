'use client';
import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Pesan } from '@/components/ui';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import { putarSuara } from '@/lib/efek';

const IKON = {
  naik: { teks: '⬆️ Lebih tinggi', cls: 'bg-sky-500/20 text-sky-200 border-sky-400/30' },
  turun: { teks: '⬇️ Lebih rendah', cls: 'bg-amber-500/20 text-amber-200 border-amber-400/30' },
  benar: { teks: '🎯 TEPAT!', cls: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/40' },
  lewat: { teks: '⏭️ Lewat', cls: 'bg-white/10 text-white/70 border-white/15' },
};

export default function TebakAngka({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const [angka, setAngka] = useState('');
  const sayaGiliran = s.giliranId === idPemain;
  const prevLenRef = useRef(0);
  const riwLen = s.riwayat?.length ?? 0;

  useEffect(() => {
    prevLenRef.current = 0;
  }, [s.rondeKe]);

  useEffect(() => {
    if (riwLen > prevLenRef.current && riwLen > 0) {
      const akhir = s.riwayat[riwLen - 1];
      if (akhir?.petunjuk === 'naik') putarSuara('button1', { volume: 0.65 });
      else if (akhir?.petunjuk === 'turun') putarSuara('minus', { volume: 0.65 });
      else if (akhir?.petunjuk === 'lewat') putarSuara('clockChime', { volume: 0.65 });
    }
    prevLenRef.current = riwLen;
  }, [riwLen]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (s.fase === 'hasil') putarSuara('ding', { volume: 0.85 });
  }, [s.fase, s.rondeKe]);

  if (s.fase === 'selesai') {
    return (
      <ArenaLayar tema="duel">
        <Pesan emoji="🎉" judul="Semua ronde selesai!" />
      </ArenaLayar>
    );
  }
  if (s.fase === 'hasil') {
    return (
      <ArenaLayar tema="duel">
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <ArenaKartu varian="kaca" className="w-full text-center">
            <div className="anim-pop text-6xl">🎯</div>
            <h2 className="mt-3 font-display text-2xl font-extrabold text-white sm:text-3xl">
              {s.pemenangNama} menebak angka {s.rahasia}!
            </h2>
            <p className="mt-1.5 inline-flex rounded-full bg-emerald-500/20 px-3 py-1 text-sm font-extrabold text-emerald-200">
              +3 poin
            </p>
          </ArenaKartu>
        </div>
      </ArenaLayar>
    );
  }

  const rentang = Math.max(1, (s.max ?? 100) - (s.min ?? 1) + 1);
  const persenSempit = Math.max(4, Math.min(100, Math.round((rentang / 100) * 100)));
  const angkaNum = Number(angka);
  const sah = angka !== '' && Number.isFinite(angkaNum) && angkaNum >= s.min && angkaNum <= s.max;

  return (
    <ArenaLayar tema="duel">
      <ArenaHUD
        ikon="🔢"
        judul={meta?.nama || 'Tebak Angka'}
        sub={`Ronde ${s.rondeKe} dari ${s.total}`}
        sisaMs={s.sisaMs}
        totalMs={20000}
        versi={s._n}
      />

      <ArenaKartu varian="kacaTerang" className="shrink-0 !p-3.5 text-center">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
          Rentang Angka Rahasia
        </p>
        <p className="mt-0.5 font-display text-4xl font-black tabular-nums tracking-tight text-slate-900 sm:text-5xl">
          {s.min} – {s.max}
        </p>
        <div className="mx-auto mt-2 h-1.5 w-44 overflow-hidden rounded-full bg-slate-900/10">
          <div
            className="h-full rounded-full bg-sky-500 transition-all duration-300"
            style={{ width: `${persenSempit}%` }}
          />
        </div>
      </ArenaKartu>

      <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5">
        {s.riwayat.length === 0 ? (
          <div className="my-auto text-center text-xs font-bold text-white/55">
            Belum ada tebakan di ronde ini. Mulai tebak sekarang!
          </div>
        ) : (
          s.riwayat.map((r, i) => {
            const st = IKON[r.petunjuk] || IKON.lewat;
            return (
              <div
                key={i}
                className="anim-naik flex items-center justify-between gap-2 rounded-2xl border border-white/12 bg-white/8 px-3.5 py-2 text-sm font-bold text-white backdrop-blur-sm"
              >
                <span className="min-w-0 truncate">
                  {r.nama}: <span className="font-black tabular-nums text-amber-300">{r.angka ?? '—'}</span>
                </span>
                <span className={`shrink-0 rounded-xl border px-2.5 py-0.5 text-xs font-extrabold ${st.cls}`}>
                  {st.teks}
                </span>
              </div>
            );
          })
        )}
      </div>

      <div className="mt-auto flex shrink-0 flex-col gap-2 pt-1">
        {sayaGiliran ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!sah) return;
              aksi('tebak', { angka: angkaNum });
              setAngka('');
            }}
            className="flex flex-col gap-2"
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                🎯 Giliranmu Menebak
              </span>
              <span className="text-xs font-bold tabular-nums text-white/70">
                {s.min} – {s.max}
              </span>
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                inputMode="numeric"
                min={s.min}
                max={s.max}
                value={angka}
                onChange={(e) => setAngka(e.target.value)}
                placeholder={`${s.min}–${s.max}`}
                autoFocus
                className="min-h-[54px] min-w-0 flex-1 rounded-2xl border border-white/25 bg-white px-4 text-center font-display text-3xl font-black tabular-nums text-slate-900 shadow-inner outline-none focus-visible:ring-4 focus-visible:ring-sky-400/50"
              />
              <button
                type="submit"
                disabled={!sah}
                className="inline-flex min-h-[54px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-sky-500 px-5 font-display text-base font-extrabold text-white shadow-lg transition hover:bg-sky-400 active:scale-[0.97] disabled:opacity-45"
              >
                <Send className="h-4 w-4" />
                <span>Tebak</span>
              </button>
            </div>
          </form>
        ) : (
          <ArenaKartu varian="kaca" className="!py-3 text-center">
            <p className="text-sm font-extrabold text-white/90">
              ⏳ Menunggu giliran <span className="text-amber-300">{s.giliranNama}</span>…
            </p>
          </ArenaKartu>
        )}
      </div>
    </ArenaLayar>
  );
}
