'use client';
// Tebak Angka versi 1 HP: giliran tiap pemain menebak angka rahasia 1–100 sebelum waktu habis.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Send } from 'lucide-react';
import { Tombol } from '@/components/ui';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import { useTimer, acak, tukarGiliranAntrean } from '../kit';
import { putarSuara } from '@/lib/efek';

const IKON = {
  naik: { teks: '⬆️ Lebih tinggi', cls: 'bg-sky-500/20 text-sky-200 border-sky-400/30' },
  turun: { teks: '⬇️ Lebih rendah', cls: 'bg-amber-500/20 text-amber-200 border-amber-400/30' },
  benar: { teks: '🎯 TEPAT!', cls: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/40' },
  lewat: { teks: '⏭️ Lewat', cls: 'bg-white/10 text-white/70 border-white/15' },
};
const DURASI_GILIRAN_MS = 20000;

export default function TebakAngkaOff({ pemain, opsi, meta, tambah, selesai }) {
  const totalRonde = Math.max(1, Math.min(10, Number(opsi.ronde) || 3));
  const [ronde, setRonde] = useState(1);
  const [urutanIds, setUrutanIds] = useState(() => acak(pemain.map((p) => p.id)));
  const [idx, setIdx] = useState(0);
  const [rahasia, setRahasia] = useState(() => Math.floor(Math.random() * 100) + 1);
  const [batas, setBatas] = useState({ min: 1, max: 100 });
  const [riwayat, setRiwayat] = useState([]);
  const [angka, setAngka] = useState('');
  const [fase, setFase] = useState('main'); // main | hasil
  const [pemenang, setPemenang] = useState(null);
  const t = useTimer();
  const dxRef = useRef(0);
  const awalX = useRef(null);

  const curId = urutanIds[idx % urutanIds.length];
  const cur = useMemo(() => pemain.find((p) => p.id === curId) || pemain[0], [pemain, curId]);

  const pemainRef = useRef(pemain);
  pemainRef.current = pemain;

  const mulaiTimerGiliran = (nextIdx, curUrutan) => {
    t.mulai(DURASI_GILIRAN_MS, () => {
      putarSuara('clockChime', { volume: 0.65 });
      const siapaId = curUrutan[nextIdx % curUrutan.length];
      const siapa = pemainRef.current.find((p) => p.id === siapaId);
      setRiwayat((r) => [...r, { nama: siapa?.nama || 'Pemain', angka: null, petunjuk: 'lewat' }].slice(-8));
      const lanjutIdx = (nextIdx + 1) % curUrutan.length;
      setIdx(lanjutIdx);
      setAngka('');
      mulaiTimerGiliran(lanjutIdx, curUrutan);
    });
  };
  const mulaiRef = useRef(mulaiTimerGiliran);
  mulaiRef.current = mulaiTimerGiliran;

  useEffect(() => {
    mulaiRef.current(0, urutanIds);
    return () => t.henti();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function tebak(e) {
    e?.preventDefault();
    const val = Math.round(Number(angka));
    if (!Number.isFinite(val) || val < batas.min || val > batas.max) return;
    t.henti();

    if (val === rahasia) {
      putarSuara('ding', { volume: 0.85 });
      tambah(cur.id, 3);
      setPemenang(cur);
      setFase('hasil');
      setAngka('');
      return;
    }

    const petunjuk = val < rahasia ? 'naik' : 'turun';
    putarSuara(petunjuk === 'naik' ? 'button1' : 'minus', { volume: 0.65 });
    const baruBatas = val < rahasia
      ? { min: Math.max(batas.min, val + 1), max: batas.max }
      : { min: batas.min, max: Math.min(batas.max, val - 1) };
    setBatas(baruBatas);
    setRiwayat((r) => [...r, { nama: cur.nama || 'Pemain', angka: val, petunjuk }].slice(-8));
    setAngka('');

    const nextIdx = (idx + 1) % urutanIds.length;
    setIdx(nextIdx);
    mulaiTimerGiliran(nextIdx, urutanIds);
  }

  function rondeBerikutnya() {
    if (ronde >= totalRonde) return selesai();
    const urutBaru = acak(pemain.map((p) => p.id));
    setRonde((r) => r + 1);
    setUrutanIds(urutBaru);
    setIdx(0);
    setRahasia(Math.floor(Math.random() * 100) + 1);
    setBatas({ min: 1, max: 100 });
    setRiwayat([]);
    setAngka('');
    setPemenang(null);
    setFase('main');
    mulaiTimerGiliran(0, urutBaru);
  }

  const geserMulai = (e) => {
    awalX.current = e.clientX ?? e.touches?.[0]?.clientX ?? null;
    dxRef.current = 0;
  };
  const geserGerak = (e) => {
    if (awalX.current === null) return;
    const x = e.clientX ?? e.touches?.[0]?.clientX ?? awalX.current;
    dxRef.current = x - awalX.current;
  };
  const geserSelesai = () => {
    if (awalX.current === null) return;
    const d = dxRef.current;
    awalX.current = null;
    dxRef.current = 0;
    if (Math.abs(d) >= 40) {
      setUrutanIds((u) => tukarGiliranAntrean(u, idx, pemain, d > 0 ? 1 : -1));
    }
  };

  if (fase === 'hasil') {
    return (
      <ArenaLayar tema="duel">
        <ArenaHUD ikon="🔢" judul={meta.nama} sub={`Ronde ${ronde} dari ${totalRonde}`} />
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <ArenaKartu varian="kaca" className="w-full text-center">
            <div className="anim-pop text-6xl">🎯</div>
            <h2 className="mt-3 font-display text-2xl font-extrabold text-white sm:text-3xl">
              {pemenang?.nama || 'Pemain'} menebak angka {rahasia}!
            </h2>
            <p className="mt-1.5 inline-flex rounded-full bg-emerald-500/20 px-3 py-1 text-sm font-extrabold text-emerald-200">
              +3 poin untuk penebak tepat
            </p>
          </ArenaKartu>
        </div>
        <Tombol warna="#2563EB" className="shrink-0" onClick={rondeBerikutnya}>
          {ronde >= totalRonde ? 'Lihat hasil akhir 🏆' : 'Ronde berikutnya ➜'}
        </Tombol>
      </ArenaLayar>
    );
  }

  const valNum = Number(angka);
  const sah = angka !== '' && Number.isFinite(valNum) && valNum >= batas.min && valNum <= batas.max;
  const detik = Math.ceil(t.sisa / 1000);
  const persen = DURASI_GILIRAN_MS ? Math.min(100, (t.sisa / DURASI_GILIRAN_MS) * 100) : 0;
  const mepet = detik <= 3;
  const rentang = Math.max(1, batas.max - batas.min + 1);
  const persenSempit = Math.max(4, Math.min(100, Math.round((rentang / 100) * 100)));

  return (
    <ArenaLayar tema="duel">
      <ArenaHUD
        ikon="🔢"
        judul={meta.nama}
        sub={`Ronde ${ronde} dari ${totalRonde}`}
        kanan={
          <span className={`inline-flex items-center gap-1 rounded-2xl px-3 py-1.5 text-sm font-extrabold tabular-nums ${mepet ? 'anim-denyut bg-rose-500 text-white' : 'border border-white/15 bg-white/12 text-white'}`}>
            <Clock className="h-3.5 w-3.5" />
            {detik}d
          </span>
        }
      />
      <div className="h-2 w-full shrink-0 overflow-hidden rounded-full bg-white/15 p-0.5">
        <div
          className="h-full rounded-full transition-[width] duration-100 ease-linear"
          style={{ width: `${persen}%`, background: mepet ? '#FB7185' : '#38BDF8' }}
        />
      </div>

      <ArenaKartu varian="kacaTerang" className="shrink-0 !p-3.5 text-center">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
          Rentang Angka Rahasia
        </p>
        <p className="mt-0.5 font-display text-4xl font-black tabular-nums tracking-tight text-slate-900 sm:text-5xl">
          {batas.min} – {batas.max}
        </p>
        <div className="mx-auto mt-2 h-1.5 w-44 overflow-hidden rounded-full bg-slate-900/10">
          <div
            className="h-full rounded-full bg-sky-500 transition-all duration-300"
            style={{ width: `${persenSempit}%` }}
          />
        </div>
      </ArenaKartu>

      <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5">
        {riwayat.length === 0 ? (
          <div className="my-auto text-center text-xs font-bold text-white/55">
            Belum ada tebakan di ronde ini. Mulai tebak sekarang!
          </div>
        ) : (
          riwayat.map((r, i) => {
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
        <div
          onPointerDown={geserMulai}
          onPointerMove={geserGerak}
          onPointerUp={geserSelesai}
          onPointerCancel={geserSelesai}
          style={{ touchAction: 'pan-y' }}
          className="cursor-grab select-none rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2 text-center backdrop-blur-md active:cursor-grabbing"
        >
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/60">
            ↔ Geser untuk ganti giliran
          </p>
          <p className="truncate font-display text-base font-extrabold text-white sm:text-lg">
            {cur.avatar} Giliran <span className="text-amber-300">{cur.nama || 'Pemain'}</span> menebak!
          </p>
        </div>

        <form onSubmit={tebak} className="flex gap-2">
          <input
            type="number"
            inputMode="numeric"
            min={batas.min}
            max={batas.max}
            value={angka}
            onChange={(e) => setAngka(e.target.value)}
            placeholder={`${batas.min}–${batas.max}`}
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
        </form>
      </div>
    </ArenaLayar>
  );
}
