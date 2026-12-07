'use client';
// Tabu versi 1 HP: pemberi petunjuk memegang HP (layar menghadap dirinya), yang lain menebak & berteriak TABU.
import { useEffect, useRef, useState } from 'react';
import { Ban, Check, Clock, SkipForward } from 'lucide-react';
import { Tombol } from '@/components/ui';
import ComboStreak, { hitungKelipatanCombo } from '@/components/ui/ComboStreak';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import { OperHP, useTimer, acak, buatAntrean, tukarGiliranAntrean } from '../kit';
import { ambilKonten } from '@/engine/konten.js';
import { getar, putarSuara } from '@/lib/efek';

export default function TabuOff({ pemain, opsi, meta, tambah, selesai }) {
  const [antrean, setAntrean] = useState(() => buatAntrean(pemain, opsi.ronde, acak));
  const kartu = useRef(ambilKonten('tabu', 100, { kategori: opsi.kategori, kataKustom: opsi.kataKustom }));
  const [gi, setGi] = useState(0);
  const [fase, setFase] = useState('oper'); // oper | siap | main | jeda
  const [k, setK] = useState(null);
  const [h, setH] = useState({ benar: 0, tabu: 0, lewat: 0 });
  const [streak, setStreak] = useState(0);
  const t = useTimer();
  const giver = pemain.find((p) => p.id === antrean[gi]);
  const durasi = opsi.durasi * 1000;

  const berikutnya = () => setK(kartu.current.pop() ?? { kata: 'Kartu habis', terlarang: [] });
  const catat = (jenis) => {
    putarSuara(jenis === 'benar' ? 'ding' : jenis === 'tabu' ? 'fart' : 'poof', { volume: 0.75 });
    setH((x) => ({ ...x, [jenis]: x[jenis] + 1 }));
    if (jenis === 'benar') {
      const nextStreak = streak + 1;
      const mult = hitungKelipatanCombo(nextStreak);
      setStreak(nextStreak);
      getar(nextStreak >= 2 ? [20, 20, 40] : 20, nextStreak >= 2 ? 'impactMedium' : 'impactLight');
      tambah(giver.id, mult);
    } else if (jenis === 'tabu') {
      setStreak(0);
      getar([50, 30, 50], 'impactHeavy');
      tambah(giver.id, -1);
    } else {
      setStreak(0);
      getar(15, 'impactLight');
    }
    berikutnya();
  };

  function mulaiMain() {
    setStreak(0);
    berikutnya();
    setFase('main');
    putarSuara('startTimer', { volume: 0.75 });
    t.mulai(durasi, () => {
      getar([35, 25, 45], 'impactMedium');
      putarSuara('whistle', { volume: 0.75 });
      setFase('jeda');
    });
  }

  function berikut() {
    if (gi + 1 >= antrean.length) return selesai();
    setGi(gi + 1);
    setH({ benar: 0, tabu: 0, lewat: 0 });
    setStreak(0);
    setFase('oper');
  }
  useEffect(() => () => t.henti(), []); // eslint-disable-line react-hooks/exhaustive-deps

  if (fase === 'oper') {
    return (
      <OperHP
        pemain={giver}
        warna={meta.warna}
        kecilNomor={`Giliran ${gi + 1} dari ${antrean.length}`}
        judul="Pemberi petunjuk:"
        isi="Pegang HP agar layar tidak terlihat penebak. Jelaskan kata tanpa menyebut kata terlarang!"
        tombol="Aku siap — mulai!"
        onGantiPemain={(arah) => setAntrean((a) => tukarGiliranAntrean(a, gi, pemain, arah))}
        onSiap={() => { setFase('siap'); mulaiMain(); }}
      />
    );
  }

  if (fase === 'jeda') {
    return (
      <ArenaLayar tema="tabu">
        <ArenaHUD ikon="🚫" judul={meta.nama} sub={`${giver.avatar} ${giver.nama}`} />
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <ArenaKartu varian="kaca" className="w-full text-center">
            <div className="anim-pop text-5xl">⏰</div>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">Waktu Habis!</h2>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm font-extrabold">
              <span className="rounded-xl bg-emerald-500/25 px-3 py-1 text-emerald-200">✅ Benar {h.benar}</span>
              <span className="rounded-xl bg-rose-500/25 px-3 py-1 text-rose-200">🚫 Tabu {h.tabu}</span>
              <span className="rounded-xl bg-white/12 px-3 py-1 text-white/85">⏭️ Lewati {h.lewat}</span>
            </div>
          </ArenaKartu>
        </div>
        <Tombol warna="#2563EB" className="shrink-0" onClick={berikut}>
          {gi + 1 >= antrean.length ? 'Lihat hasil akhir 🏆' : 'Giliran berikutnya ➜'}
        </Tombol>
      </ArenaLayar>
    );
  }

  const detik = Math.ceil(t.sisa / 1000);
  const persen = durasi ? Math.min(100, (t.sisa / durasi) * 100) : 0;
  const mepet = detik <= 3;

  return (
    <ArenaLayar tema="tabu">
      <ArenaHUD
        ikon={giver.avatar}
        judul={giver.nama}
        sub={`✅ ${h.benar} · 🚫 ${h.tabu} · ⏭️ ${h.lewat}`}
        kanan={
          <div className="flex items-center gap-1.5">
            <ComboStreak streak={streak} compact />
            <span className={`inline-flex items-center gap-1 rounded-2xl px-3 py-1.5 text-sm font-extrabold tabular-nums ${mepet ? 'anim-denyut bg-rose-500 text-white' : 'border border-white/15 bg-white/12 text-white'}`}>
              <Clock className="h-3.5 w-3.5" />
              {detik}d
            </span>
          </div>
        }
      />
      <div className="h-2 w-full shrink-0 overflow-hidden rounded-full bg-white/15 p-0.5">
        <div
          className="h-full rounded-full transition-[width] duration-100 ease-linear"
          style={{ width: `${persen}%`, background: mepet ? '#FB7185' : '#FBBF24' }}
        />
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center">
        <ArenaKartu
          key={k?.kata}
          varian="kacaTerang"
          className="anim-pop flex max-h-full w-full flex-col items-center justify-center gap-3 overflow-y-auto !p-5 text-center"
        >
          <span className="inline-block rounded-full bg-rose-100 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-rose-700">
            Jelaskan Kata Ini
          </span>
          <p className="font-display text-4xl font-black leading-tight text-slate-900 sm:text-5xl">
            {k?.kata}
          </p>
          <div className="mt-1 flex w-full flex-col gap-1.5">
            {k?.terlarang.map((x) => (
              <div
                key={x}
                className="rounded-2xl bg-gradient-to-r from-rose-600 to-rose-500 px-4 py-2 font-display text-base font-extrabold text-white shadow-sm sm:text-lg"
              >
                🚫 {x}
              </div>
            ))}
          </div>
        </ArenaKartu>
      </div>

      <div className="grid shrink-0 grid-cols-3 gap-2 pt-1">
        <button
          type="button"
          onClick={() => catat('lewat')}
          className="inline-flex min-h-[52px] items-center justify-center gap-1 rounded-2xl border border-white/20 bg-white/12 px-2 py-3 font-display text-sm font-extrabold text-white transition hover:bg-white/20 active:scale-[0.97] sm:text-base"
        >
          <SkipForward className="h-4 w-4 shrink-0" />
          <span>Lewati</span>
        </button>
        <button
          type="button"
          onClick={() => catat('tabu')}
          className="inline-flex min-h-[52px] items-center justify-center gap-1 rounded-2xl bg-rose-600 px-2 py-3 font-display text-sm font-extrabold text-white shadow-lg transition hover:bg-rose-500 active:scale-[0.97] sm:text-base"
        >
          <Ban className="h-4 w-4 shrink-0" />
          <span>Tabu!</span>
        </button>
        <button
          type="button"
          onClick={() => catat('benar')}
          className="inline-flex min-h-[52px] items-center justify-center gap-1 rounded-2xl bg-emerald-500 px-2 py-3 font-display text-sm font-extrabold text-white shadow-lg transition hover:bg-emerald-400 active:scale-[0.97] sm:text-base"
        >
          <Check className="h-4 w-4 shrink-0" />
          <span>Benar</span>
        </button>
      </div>
      <p className="shrink-0 text-center text-[11px] font-bold text-white/65">
        Teman yang mendengar kata terlarang teriak “TABU!” → tekan 🚫 Tabu (−1 poin).
      </p>
    </ArenaLayar>
  );
}
