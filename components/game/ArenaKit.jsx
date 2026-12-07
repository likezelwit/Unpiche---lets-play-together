'use client';
// components/game/ArenaKit.jsx — Komponen HUD & panggung arena modern untuk seluruh game UnpicHe (Online & 1-HP Offline).
import { Check, Clock } from 'lucide-react';
import { useEffect } from 'react';
import { useSisaMs } from '@/hooks/useSisaMs';
import { getar, getarDetikTerakhir, putarSuara } from '@/lib/efek';

const TEMA_ARENA = {
  radar: {
    bg: 'linear-gradient(180deg, #062823 0%, #0B3B33 52%, #061E1B 100%)',
    glow: 'radial-gradient(circle at 50% 22%, rgba(46,230,166,0.22), transparent 60%)',
    gelap: true,
  },
  lab: {
    bg: 'linear-gradient(180deg, #131B3A 0%, #1D2954 55%, #0F152D 100%)',
    glow: 'radial-gradient(circle at 50% 24%, rgba(96,165,250,0.22), transparent 60%)',
    gelap: true,
  },
  studio: {
    bg: 'linear-gradient(180deg, #EEF3FB 0%, #E3ECF8 100%)',
    glow: 'radial-gradient(circle at 50% 15%, rgba(37,99,235,0.10), transparent 60%)',
    gelap: false,
  },
  bom: {
    bg: 'linear-gradient(180deg, #2C0B16 0%, #4A1121 52%, #1D070F 100%)',
    glow: 'radial-gradient(circle at 50% 35%, rgba(251,113,133,0.25), transparent 62%)',
    gelap: true,
  },
  bomKritis: {
    bg: 'linear-gradient(180deg, #5C0B1E 0%, #8A102A 50%, #3A0712 100%)',
    glow: 'radial-gradient(circle at 50% 38%, rgba(255,92,92,0.42), transparent 62%)',
    gelap: true,
  },
  pesta: {
    bg: 'linear-gradient(180deg, #1E1B4B 0%, #312E81 52%, #16143A 100%)',
    glow: 'radial-gradient(circle at 50% 24%, rgba(250,204,21,0.18), transparent 58%)',
    gelap: true,
  },
  duel: {
    bg: 'linear-gradient(180deg, #0F172A 0%, #1E293B 55%, #0B1120 100%)',
    glow: 'radial-gradient(circle at 50% 24%, rgba(56,189,248,0.18), transparent 60%)',
    gelap: true,
  },
  neon: {
    bg: 'linear-gradient(180deg, #090D1F 0%, #151B3B 55%, #070A17 100%)',
    glow: 'radial-gradient(circle at 50% 30%, rgba(168,85,247,0.22), transparent 60%)',
    gelap: true,
  },
  suara: {
    bg: 'linear-gradient(180deg, #1F1235 0%, #321C54 55%, #140B24 100%)',
    glow: 'radial-gradient(circle at 50% 30%, rgba(192,132,252,0.24), transparent 60%)',
    gelap: true,
  },
  tabu: {
    bg: 'linear-gradient(180deg, #2D1119 0%, #481825 55%, #1E0B11 100%)',
    glow: 'radial-gradient(circle at 50% 26%, rgba(244,63,94,0.22), transparent 60%)',
    gelap: true,
  },
};

export function ArenaLayar({
  tema = 'duel',
  warnaKustom = null,
  gelap: gelapPaksa,
  lebar = 'game',
  className = '',
  children,
}) {
  const cfg = TEMA_ARENA[tema] || TEMA_ARENA.duel;
  const gelap = gelapPaksa ?? (warnaKustom ? false : cfg.gelap);
  const maxW = lebar === 'dashboard' ? 'max-w-5xl' : lebar === 'sedang' ? 'max-w-2xl' : 'max-w-xl';

  return (
    <div
      style={{ background: warnaKustom || cfg.bg }}
      className={`relative flex h-full w-full flex-col overflow-hidden transition-colors duration-300 ${gelap ? 'text-white' : 'text-slate-900'}`}
    >
      {!warnaKustom && (
        <div
          aria-hidden="true"
          style={{ background: cfg.glow }}
          className="pointer-events-none absolute inset-0"
        />
      )}
      <div
        className={`relative z-10 mx-auto flex h-full min-h-0 w-full ${maxW} flex-col gap-3 overflow-hidden px-4 py-3 pb-[max(0.9rem,env(safe-area-inset-bottom))] pt-[max(0.55rem,env(safe-area-inset-top))] sm:px-6 ${className}`}
      >
        {children}
      </div>
    </div>
  );
}

export function ArenaTimerPil({ sisaMs = 0, totalMs = 0, versi = 0, label = 'd', gelap = true }) {
  const sisa = useSisaMs(sisaMs, versi);
  const detik = Math.ceil(sisa / 1000);
  const mepet = totalMs > 0 && detik > 0 && detik <= 3;

  useEffect(() => {
    if (detik > 0 && detik <= 3 && totalMs) getarDetikTerakhir(sisa);
  }, [detik, totalMs]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      role="timer"
      aria-label={`${Math.max(0, detik)} detik tersisa`}
      className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-2xl px-3.5 py-2 text-base font-extrabold tabular-nums shadow-sm transition ${
        mepet
          ? 'anim-denyut bg-rose-500 text-white shadow-rose-500/30'
          : gelap
            ? 'border border-white/15 bg-white/12 text-white backdrop-blur-md'
            : 'border border-slate-200 bg-white text-slate-900'
      }`}
    >
      <Clock className="h-4 w-4 shrink-0 opacity-85" />
      <span>{totalMs > 0 ? `${Math.max(0, detik)}${label}` : '--'}</span>
    </div>
  );
}

export function ArenaBarWaktu({ sisaMs = 0, totalMs = 0, versi = 0, gelap = true }) {
  const s = useSisaMs(sisaMs, versi);
  const persen = totalMs ? Math.min(100, (s / totalMs) * 100) : 0;
  const detik = Math.ceil(s / 1000);
  const mepet = detik <= 3 && totalMs > 0;

  useEffect(() => {
    if (detik > 0 && detik <= 3 && totalMs) getarDetikTerakhir(s);
  }, [detik, totalMs]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`flex items-center gap-3 ${mepet ? 'anim-denyut' : ''}`} role="timer" aria-label={`${detik} detik tersisa`}>
      <div
        className={`h-3 flex-1 overflow-hidden rounded-full p-0.5 ${
          gelap ? 'bg-white/15 ring-1 ring-white/15' : 'bg-slate-900/10 ring-1 ring-slate-900/10'
        }`}
      >
        <div
          className="h-full rounded-full transition-[width] duration-100 ease-linear"
          style={{
            width: `${persen}%`,
            background: mepet ? '#FB7185' : gelap ? '#38BDF8' : '#2563EB',
          }}
        />
      </div>
      <span
        className={`min-w-[2.5rem] text-right text-base font-black tabular-nums ${
          mepet ? 'text-rose-400' : gelap ? 'text-white/95' : 'text-slate-800'
        }`}
      >
        {detik}d
      </span>
    </div>
  );
}

export function ArenaHUD({
  judul,
  sub,
  ikon,
  kanan,
  sisaMs,
  totalMs,
  versi,
  gelap = true,
}) {
  return (
    <header className="flex shrink-0 flex-col gap-2 pl-14">
      <div className="flex items-center justify-between gap-2.5">
        <div
          className={`inline-flex min-h-[44px] min-w-0 items-center gap-2.5 rounded-2xl px-3.5 py-2 backdrop-blur-md ${
            gelap
              ? 'border border-white/15 bg-white/10 text-white'
              : 'border border-slate-200/90 bg-white/90 text-slate-900 shadow-sm'
          }`}
        >
          {ikon && <span className="shrink-0 text-lg leading-none">{ikon}</span>}
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-extrabold tracking-tight sm:text-base">{judul}</p>
            {sub && (
              <p className={`truncate text-xs font-bold ${gelap ? 'text-white/75' : 'text-slate-500'}`}>
                {sub}
              </p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {kanan}
          {totalMs > 0 && <ArenaTimerPil sisaMs={sisaMs} totalMs={totalMs} versi={versi} gelap={gelap} />}
        </div>
      </div>
      {totalMs > 0 && <ArenaBarWaktu sisaMs={sisaMs} totalMs={totalMs} versi={versi} gelap={gelap} />}
    </header>
  );
}

export function ArenaKartu({ varian = 'terang', className = '', style, children }) {
  const gaya =
    varian === 'kaca'
      ? 'border border-white/15 bg-slate-950/45 text-white shadow-[0_14px_32px_-10px_rgba(0,0,0,0.45)] backdrop-blur-md'
      : varian === 'kacaTerang'
        ? 'border border-white/60 bg-white/90 text-slate-900 shadow-[0_14px_32px_-10px_rgba(15,23,42,0.18)] backdrop-blur-md'
        : 'border border-slate-200/80 bg-white text-slate-900 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.14)]';

  return (
    <div style={style} className={`rounded-3xl p-5 ${gaya} ${className}`}>
      {children}
    </div>
  );
}

export function ArenaPemainStrip({
  pemain = [],
  idPemain = null,
  aktifId = null,
  selesaiIds = [],
  statusMap = {},
  gelap = true,
}) {
  const selesaiSet = new Set(selesaiIds);
  if (!pemain.length) return null;

  return (
    <div
      className="no-scrollbar flex shrink-0 items-center gap-2 overflow-x-auto px-0.5 py-1"
      aria-label="Status pemain"
    >
      {pemain.map((p) => {
        const isSaya = p.id === idPemain;
        const isAktif = p.id === aktifId;
        const isSelesai = selesaiSet.has(p.id);
        const subStatus = statusMap[p.id];
        return (
          <div
            key={p.id}
            className={`flex min-h-[40px] shrink-0 items-center gap-2 rounded-2xl px-3 py-1.5 transition ${
              isAktif
                ? 'border border-amber-300/70 bg-amber-400/20 text-white ring-2 ring-amber-300/40'
                : isSelesai
                  ? gelap
                    ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-100'
                    : 'border border-emerald-200 bg-emerald-50 text-emerald-900'
                  : gelap
                    ? 'border border-white/12 bg-white/10 text-white/90'
                    : 'border border-slate-200 bg-white/90 text-slate-800 shadow-sm'
            }`}
          >
            <span className="text-lg leading-none">{p.avatar || '😎'}</span>
            <span className="max-w-[90px] truncate text-xs font-extrabold sm:text-sm">
              {p.nama}{isSaya ? ' (Kamu)' : ''}
            </span>
            {subStatus && (
              <span className={`rounded-lg px-2 py-0.5 text-xs font-black tabular-nums ${
                gelap ? 'bg-black/30 text-white/95' : 'bg-slate-900/8 text-slate-700'
              }`}>
                {subStatus}
              </span>
            )}
            {isSelesai && (
              <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-500 text-white">
                <Check className="h-3 w-3" strokeWidth={3} />
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function ArenaJuriDock({ suaraSaya, onNilai, infoSuara }) {
  const sudah = suaraSaya !== null && suaraSaya !== undefined;
  return (
    <div className="flex shrink-0 flex-col gap-2 pt-1">
      {infoSuara && (
        <p className="text-center text-sm font-extrabold opacity-85">{infoSuara}</p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={sudah}
          onClick={() => {
            getar([20, 25, 35], 'impactMedium');
            putarSuara('ding', { volume: 0.8 });
            onNilai(true);
          }}
          className={`inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 font-display text-lg font-extrabold text-white shadow-[0_8px_20px_-4px_rgba(16,185,129,0.5)] transition active:scale-[0.97] disabled:opacity-50 ${
            suaraSaya === true ? 'ring-4 ring-emerald-200' : 'hover:bg-emerald-400'
          }`}
        >
          <span>👍</span>
          <span>Sah</span>
        </button>
        <button
          type="button"
          disabled={sudah}
          onClick={() => {
            getar([45, 30, 45], 'impactMedium');
            putarSuara('fart', { volume: 0.75 });
            onNilai(false);
          }}
          className={`inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-rose-500 px-5 py-3 font-display text-lg font-extrabold text-white shadow-[0_8px_20px_-4px_rgba(244,63,94,0.5)] transition active:scale-[0.97] disabled:opacity-50 ${
            suaraSaya === false ? 'ring-4 ring-rose-200' : 'hover:bg-rose-400'
          }`}
        >
          <span>👎</span>
          <span>Tidak</span>
        </button>
      </div>
    </div>
  );
}
