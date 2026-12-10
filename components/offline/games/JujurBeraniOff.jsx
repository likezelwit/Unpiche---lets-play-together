'use client';
// Jujur atau Berani versi 1 HP.
import { useRef, useState } from 'react';
import { CheckCircle2, Flame, MessageCircle, SkipForward } from 'lucide-react';
import ComboStreak, { hitungKelipatanCombo } from '@/components/ui/ComboStreak';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import { OperHP, acak, buatAntrean, tukarGiliranAntrean } from '../kit';
import { ambilKonten } from '@/engine/konten.js';
import { bacakanTeks, getar, putarSuara } from '@/lib/efek';

export default function JujurBeraniOff({ pemain, opsi, meta, tambah, selesai }) {
  const [antrean, setAntrean] = useState(() => buatAntrean(pemain, opsi.ronde, acak));
  const jujur = useRef(ambilKonten('jujur', 100, { kategori: opsi.kategori, kataKustom: opsi.kataKustom }));
  const berani = useRef(ambilKonten('berani', 100, { kategori: opsi.kategori, kataKustom: opsi.kataKustom }));
  const [gi, setGi] = useState(0);
  const [fase, setFase] = useState('oper'); // oper | pilih | jalan
  const [tipe, setTipe] = useState(null);
  const [isi, setIsi] = useState('');
  const skor = useRef({});
  const streakRef = useRef({});
  const pemainIni = pemain.find((p) => p.id === antrean[gi]);
  const curStreak = streakRef.current[pemainIni?.id] || 0;
  const potensiPoin = hitungKelipatanCombo(curStreak + 1);

  const berikut = () => {
    if (gi + 1 >= antrean.length) return selesai();
    setGi(gi + 1);
    setFase('oper');
  };
  const pilih = (j) => {
    getar(18, 'impactLight');
    putarSuara('paper', { volume: 0.7 });
    const teks = (j === 'jujur' ? jujur : berani).current.pop() ?? 'Bebas! Ceritakan hal paling memalukanmu.';
    setTipe(j);
    setIsi(teks);
    setFase('jalan');
    bacakanTeks(teks);
  };
  const tugas = (ok) => {
    putarSuara(ok ? 'ding' : 'fart', { volume: 0.75 });
    const id = pemainIni.id;
    skor.current[id] = skor.current[id] || 0;
    if (ok) {
      const nextStreak = (streakRef.current[id] || 0) + 1;
      streakRef.current[id] = nextStreak;
      const mult = hitungKelipatanCombo(nextStreak);
      skor.current[id] += mult;
      tambah(id, mult);
      getar(nextStreak >= 2 ? [25, 25, 45] : 25, 'impactMedium');
    } else {
      streakRef.current[id] = 0;
      if (skor.current[id] > 0) {
        skor.current[id]--;
        tambah(id, -1);
      }
      getar(35, 'impactLight');
    }
    berikut();
  };

  if (fase === 'oper') {
    return (
      <OperHP
        pemain={pemainIni}
        warna={meta.warna}
        kecilNomor={`Giliran ${gi + 1} dari ${antrean.length}`}
        judul="Giliran:"
        tombol="Aku siap!"
        onGantiPemain={(arah) => setAntrean((a) => tukarGiliranAntrean(a, gi, pemain, arah))}
        onSiap={() => setFase('pilih')}
      />
    );
  }

  if (fase === 'pilih') {
    return (
      <ArenaLayar tema="pesta">
        <ArenaHUD
          ikon={pemainIni.avatar}
          judul={pemainIni.nama}
          sub={`Giliran ${gi + 1} dari ${antrean.length}`}
          kanan={<ComboStreak streak={curStreak} compact />}
        />

        <div className="flex min-h-0 flex-1 items-center justify-center">
          <ArenaKartu varian="kaca" className="w-full text-center">
            <div className="anim-pop text-5xl">🔥</div>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
              {pemainIni.nama}, Pilih!
            </h2>
            <p className="mt-1.5 text-sm font-semibold text-white/75">
              Jujur menjawab pertanyaan atau Berani menjalankan tantangan?
            </p>
          </ArenaKartu>
        </div>

        <div className="grid shrink-0 gap-3">
          <button
            type="button"
            onClick={() => pilih('jujur')}
            className="flex min-h-[92px] items-center justify-center gap-3 rounded-3xl border border-cyan-300/40 bg-gradient-to-r from-cyan-400 to-sky-600 px-6 py-5 text-white shadow-lg transition hover:brightness-105 active:scale-[0.97]"
          >
            <MessageCircle className="h-8 w-8" />
            <span className="font-display text-3xl font-extrabold">Jujur</span>
          </button>
          <button
            type="button"
            onClick={() => pilih('berani')}
            className="flex min-h-[92px] items-center justify-center gap-3 rounded-3xl border border-rose-300/40 bg-gradient-to-r from-rose-500 to-orange-500 px-6 py-5 text-white shadow-lg transition hover:brightness-105 active:scale-[0.97]"
          >
            <Flame className="h-8 w-8" />
            <span className="font-display text-3xl font-extrabold">Berani</span>
          </button>
        </div>
      </ArenaLayar>
    );
  }

  return (
    <ArenaLayar tema="pesta">
      <ArenaHUD
        ikon={pemainIni.avatar}
        judul={pemainIni.nama}
        sub={tipe === 'jujur' ? '💬 Mode Jujur' : '🔥 Mode Berani'}
        kanan={<ComboStreak streak={curStreak} compact />}
      />

      <div className="flex shrink-0 items-center justify-center">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs font-extrabold uppercase tracking-wider shadow-sm ${
          tipe === 'jujur' ? 'bg-cyan-400 text-slate-950' : 'bg-rose-500 text-white'
        }`}>
          {tipe === 'jujur' ? '🗣️ JUJUR' : '⚡ BERANI'}
        </span>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center">
        <ArenaKartu varian="kacaTerang" className="anim-pop max-h-full w-full overflow-y-auto !p-6 text-center">
          <p className="font-display text-2xl font-extrabold leading-snug text-slate-900 sm:text-3xl">
            {isi}
          </p>
        </ArenaKartu>
      </div>

      <div className="grid shrink-0 grid-cols-2 gap-3 pt-1">
        <button
          type="button"
          onClick={() => tugas(false)}
          className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/12 px-4 py-3 font-display text-base font-extrabold text-white transition hover:bg-white/20 active:scale-[0.97]"
        >
          <SkipForward className="h-4 w-4" />
          <span>Lewati (−1)</span>
        </button>
        <button
          type="button"
          onClick={() => tugas(true)}
          className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 font-display text-base font-extrabold text-white shadow-lg transition hover:bg-emerald-400 active:scale-[0.97]"
        >
          <CheckCircle2 className="h-5 w-5" />
          <span>Selesai (+{potensiPoin})</span>
        </button>
      </div>
    </ArenaLayar>
  );
}
