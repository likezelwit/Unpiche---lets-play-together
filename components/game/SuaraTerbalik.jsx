'use client';
// Suara Terbalik (online):
// pembicara rekam → animasi "Lagi dibalik…" → card VN → pemain lain "tiru" → rekam tiruan → balik → card VN tiruan → pembicara nilai.
import { useEffect } from 'react';
import { Mic, RotateCcw, Square, Volume2 } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Pesan } from '@/components/ui';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import { usePerekamTerbalik } from '@/hooks/usePerekamTerbalik';
import { putarSuara } from '@/lib/efek';

function CardVN({ onPutar, label = 'Putar suara', warna = '#7C3AED', animasi = false }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <button
        type="button"
        onClick={() => { putarSuara('panelTap2', { volume: 0.55 }); onPutar?.(); }}
        aria-label={label}
        className={`grid h-28 w-28 place-items-center rounded-full border-4 border-white/40 text-white shadow-[0_14px_35px_rgba(0,0,0,0.45)] transition hover:scale-105 active:scale-95 ${animasi ? 'anim-denyut' : ''}`}
        style={{ background: warna }}
      >
        <Volume2 className="h-12 w-12" />
      </button>
      <p className="rounded-full bg-white/12 px-3 py-1 text-xs font-bold text-white/85 backdrop-blur-sm">
        Ketuk untuk memutar · bisa berkali-kali
      </p>
    </div>
  );
}

export default function SuaraTerbalik({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const sayaPembicara = s.pembicaraId === idPemain;
  const rekam = usePerekamTerbalik(6);
  const rekamTiruan = usePerekamTerbalik(6);

  useEffect(() => {
    if (sayaPembicara && s.fase === 'rekam' && rekam.status === 'siap') aksi('rekaman_siap');
  }, [rekam.status]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (s.sayaPeniru && s.fase === 'tiru' && rekamTiruan.status === 'siap') aksi('tiruan_siap');
  }, [rekamTiruan.status]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (s.fase === 'membalik' || s.fase === 'membalik_tiruan') {
      const h = putarSuara('flippingRewind', { volume: 0.85, loop: true });
      return () => h.stop();
    }
    if (s.fase === 'hasil') {
      putarSuara(s.pemenangId ? 'ding' : 'poof', { volume: 0.8 });
    }
  }, [s.fase, s.pemenangId]);

  if (s.fase === 'selesai') {
    return (
      <ArenaLayar tema="suara">
        <Pesan emoji="🎉" judul="Semua giliran selesai!" />
      </ArenaLayar>
    );
  }

  if (s.fase === 'hasil') {
    return (
      <ArenaLayar tema="suara">
        <ArenaHUD ikon="⏪" judul={meta?.nama || 'Suara Terbalik'} sub={`Giliran ${s.giliran}/${s.total}`} />
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4">
          <ArenaKartu varian="kaca" className="w-full text-center">
            <div className="anim-pop text-5xl">{s.pemenangId ? '🎯' : '🤷'}</div>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-white">
              {s.pemenangId ? `${s.pemenangNama} Berhasil!` : 'Belum Ada yang Berhasil'}
            </h2>
          </ArenaKartu>
          <ArenaKartu varian="kacaTerang" className="w-full text-center">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Kalimat Asli</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">{s.frasa}</p>
          </ArenaKartu>
        </div>
      </ArenaLayar>
    );
  }

  if (s.fase === 'membalik' || s.fase === 'membalik_tiruan') {
    return (
      <ArenaLayar tema="suara">
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <div className="grid h-28 w-28 place-items-center rounded-full bg-purple-500/25 ring-4 ring-purple-300/40">
            <RotateCcw className="h-14 w-14 animate-spin text-purple-200" style={{ animationDirection: 'reverse' }} />
          </div>
          <h2 className="font-display text-3xl font-extrabold text-white">Lagi Dibalik…</h2>
          <p className="text-sm font-semibold text-white/75">Kaset audio sedang diputar terbalik, tunggu sebentar.</p>
        </div>
      </ArenaLayar>
    );
  }

  if (s.fase === 'vn') {
    return (
      <ArenaLayar tema="suara">
        <ArenaHUD ikon="🔊" judul={meta?.nama || 'Suara Terbalik'} sub={`Giliran ${s.giliran}/${s.total}`} sisaMs={s.sisaMs} totalMs={60000} versi={s._n} />
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5 text-center">
          <ArenaKartu varian="kaca" className="w-full">
            <h2 className="font-display text-xl font-extrabold text-white sm:text-2xl">
              {sayaPembicara
                ? 'Tunggu Peniru…'
                : s.penonton
                  ? `Menonton Giliran ${s.pembicaraNama}`
                  : 'Dengarkan & Tirukan!'}
            </h2>
            <p className="mt-1 text-xs font-semibold text-white/75 sm:text-sm">
              {sayaPembicara
                ? 'Pemain lain akan menirukan suara terbalikmu.'
                : s.penonton
                  ? 'Putar suara terbalik yang direkam.'
                  : `Suara terbalik dari ${s.pembicaraNama}. Putar ulang lalu tiru!`}
            </p>
          </ArenaKartu>
          {s.vnSiap && (
            <CardVN
              onPutar={() => rekam.putar()}
              label={sayaPembicara ? 'Putar suara terbalikmu' : 'Putar suara terbalik'}
              warna="#7C3AED"
              animasi={!sayaPembicara && !s.penonton}
            />
          )}
        </div>
        {!sayaPembicara && !s.penonton && (
          <button
            type="button"
            onClick={() => aksi('tiru')}
            className="inline-flex min-h-[56px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 font-display text-lg font-extrabold text-slate-950 shadow-lg transition hover:bg-amber-300 active:scale-[0.97]"
          >
            <Mic className="h-5 w-5" />
            <span>Tiru & Rekam</span>
          </button>
        )}
      </ArenaLayar>
    );
  }

  if (s.fase === 'tiru') {
    return (
      <ArenaLayar tema="suara">
        <ArenaHUD ikon="🎙️" judul="Rekam Tiruan" sub={`Giliran ${s.giliran}/${s.total}`} sisaMs={s.sisaMs} totalMs={12000} versi={s._n} />
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center">
          <ArenaKartu varian="kaca" className="w-full">
            <div className="text-5xl">{s.sayaPeniru ? '🎙️' : '👂'}</div>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-white">
              {s.sayaPeniru ? 'Tirukan Suara Terbaliknya!' : `${s.peniruNama} Sedang Meniru…`}
            </h2>
            <p className="mt-1.5 text-sm font-semibold text-white/75">
              {s.sayaPeniru ? 'Rekam suaramu meniru persis suara terbalik tadi.' : 'Tunggu selesai, pembicara akan menilai.'}
            </p>
          </ArenaKartu>
          {s.sayaPeniru && rekamTiruan.status === 'galat' && (
            <p className="rounded-2xl bg-rose-500/85 p-3 text-xs font-extrabold text-white">
              Mikrofon gagal merekam. Coba ulang atau tunggu waktu habis.
            </p>
          )}
        </div>
        {s.sayaPeniru && (
          rekamTiruan.status === 'merekam' ? (
            <button
              type="button"
              onClick={() => { putarSuara('cassetteClose', { volume: 0.75 }); rekamTiruan.berhenti(); }}
              className="inline-flex min-h-[56px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-rose-500 px-5 py-3 font-display text-lg font-extrabold text-white shadow-lg active:scale-[0.97]"
            >
              <Square className="h-5 w-5 fill-current" />
              <span>Selesai Merekam</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={rekamTiruan.status === 'siap'}
              onClick={() => { putarSuara('cassetteOpen', { volume: 0.75 }); rekamTiruan.mulaiRekam(); }}
              className="inline-flex min-h-[56px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#2563EB] px-5 py-3 font-display text-lg font-extrabold text-white shadow-lg active:scale-[0.97] disabled:opacity-50"
            >
              <Mic className="h-5 w-5" />
              <span>Rekam Tiruan (Maks. 6 dtk)</span>
            </button>
          )
        )}
      </ArenaLayar>
    );
  }

  if (s.fase === 'vn_tiruan') {
    return (
      <ArenaLayar tema="suara">
        <ArenaHUD ikon="🧑‍⚖️" judul="Putar & Nilai Tiruan" sub={`Giliran ${s.giliran}/${s.total}`} sisaMs={s.sisaMs} totalMs={30000} versi={s._n} />
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 text-center">
          <ArenaKartu varian="kaca" className="w-full">
            <h2 className="font-display text-xl font-extrabold text-white sm:text-2xl">
              {sayaPembicara
                ? `${s.peniruNama} Menirukan Suaramu`
                : s.sayaPeniru
                  ? 'Tunggu Pembicara Menilai…'
                  : `${s.peniruNama} Meniru ${s.pembicaraNama}`}
            </h2>
            <p className="mt-1 text-xs font-semibold text-white/75 sm:text-sm">
              {sayaPembicara
                ? 'Putar tiruannya. Jika mirip = Benar, jika meleset = Salah.'
                : 'Hasil penilaian segera diumumkan.'}
            </p>
          </ArenaKartu>
          {sayaPembicara && s.vnTiruanSiap && <CardVN onPutar={() => rekamTiruan.putar()} label="Putar tiruan" warna="#10B981" animasi />}
          {s.sayaPeniru && s.vnTiruanSiap && <CardVN onPutar={() => rekamTiruan.putar()} label="Putar tiruanmu" warna="#10B981" />}
        </div>
        {sayaPembicara && (
          <div className="grid shrink-0 grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => { putarSuara('fart', { volume: 0.75 }); aksi('nilai', { benar: false }); }}
              className="min-h-[54px] rounded-2xl bg-rose-500 px-4 py-3 font-display text-base font-extrabold text-white shadow-lg active:scale-[0.97]"
            >
              ❌ Salah
            </button>
            <button
              type="button"
              onClick={() => { putarSuara('ding', { volume: 0.85 }); aksi('nilai', { benar: true }); }}
              className="min-h-[54px] rounded-2xl bg-emerald-500 px-4 py-3 font-display text-base font-extrabold text-white shadow-lg active:scale-[0.97]"
            >
              ✅ Benar
            </button>
          </div>
        )}
      </ArenaLayar>
    );
  }

  // Fase rekam awal
  return (
    <ArenaLayar tema="suara">
      <ArenaHUD ikon="🎙️" judul={meta?.nama || 'Suara Terbalik'} sub={`Giliran ${s.giliran}/${s.total}`} sisaMs={s.sisaMs} totalMs={40000} versi={s._n} />
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center">
        {sayaPembicara ? (
          <>
            <ArenaKartu varian="kacaTerang" className="w-full !p-5">
              <span className="inline-block rounded-full bg-purple-100 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-purple-700">
                Ucapkan Kalimat Ini
              </span>
              <p className="mt-2 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">{s.frasa}</p>
            </ArenaKartu>
            {rekam.status === 'galat' && (
              <p className="rounded-2xl bg-rose-500/90 p-3 text-xs font-extrabold text-white">
                Mikrofon gagal merekam. Coba ulang atau lewati giliran.
              </p>
            )}
          </>
        ) : (
          <ArenaKartu varian="kaca" className="w-full">
            <div className="text-5xl">🎙️</div>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-white">
              {s.pembicaraNama} Sedang Merekam…
            </h2>
            <p className="mt-1.5 text-sm font-semibold text-white/75">Siapkan telingamu!</p>
          </ArenaKartu>
        )}
      </div>
      {sayaPembicara && (
        <div className="flex shrink-0 flex-col gap-2">
          {rekam.status === 'merekam' ? (
            <button
              type="button"
              onClick={() => { putarSuara('cassetteClose', { volume: 0.75 }); rekam.berhenti(); }}
              className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-rose-500 px-5 py-3 font-display text-lg font-extrabold text-white shadow-lg active:scale-[0.97]"
            >
              <Square className="h-5 w-5 fill-current" />
              <span>Selesai Merekam</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={rekam.status === 'siap'}
              onClick={() => { putarSuara('cassetteOpen', { volume: 0.75 }); rekam.mulaiRekam(); }}
              className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 font-display text-lg font-extrabold text-slate-950 shadow-lg active:scale-[0.97] disabled:opacity-50"
            >
              <Mic className="h-5 w-5" />
              <span>Rekam (Maks. 6 dtk)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => aksi('lewati')}
            className="min-h-[44px] rounded-2xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-extrabold text-white/90 hover:bg-white/20"
          >
            Lewati Giliran
          </button>
        </div>
      )}
    </ArenaLayar>
  );
}
