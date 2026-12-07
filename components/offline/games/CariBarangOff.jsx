'use client';
// Cari Barangnya! versi 1 HP: gacha target -> hitung mundur cari otomatis ->
// setelah waktu habis foto full layar satu per satu -> cek foto bertahap (Foto X -> Sah / Tidak).
import { useRef, useState } from 'react';
import { Camera, Radar, SkipForward, ThumbsDown, ThumbsUp } from 'lucide-react';
import { Tombol } from '@/components/ui';
import ComboStreak, { hitungKelipatanCombo } from '@/components/ui/ComboStreak';
import {
  ArenaHUD,
  ArenaKartu,
  ArenaLayar,
} from '@/components/game/ArenaKit';
import { useTimer } from '../kit';
import GachaTeks from '@/components/warna/GachaTeks';
import PengambilFoto from '@/components/warna/PengambilFoto';
import { ambilKonten } from '@/engine/konten.js';
import { simpanFotoMemory } from '@/lib/memories';
import { getar, putarSuara } from '@/lib/efek';

export default function CariBarangOff({ pemain, opsi, meta, tambah, selesai }) {
  const items = useRef(ambilKonten('cari_barang', 50));
  const kandidat = useRef(ambilKonten('cari_barang', 24));
  const [ronde, setRonde] = useState(1);
  const [target, setTarget] = useState(() => items.current.pop() ?? 'Benda berwarna biru');
  const [fase, setFase] = useState('gacha'); // gacha | cari | foto | nilai | hasil
  const [iFoto, setIFoto] = useState(0);
  const [fotos, setFotos] = useState([]); // { id, nama, avatar, foto }
  const [iNilai, setINilai] = useState(0);
  const [sahList, setSahList] = useState([]);
  const [topCombo, setTopCombo] = useState(0);
  const streakRef = useRef({});
  const t = useTimer();
  const durasi = (Number(opsi.durasi) || 45) * 1000;

  function mulaiCari() {
    setFase('cari');
    putarSuara('startTimer', { volume: 0.75 });
    t.mulai(durasi, () => {
      getar([35, 25, 45], 'impactMedium');
      putarSuara('stopTimer', { volume: 0.7 });
      setIFoto(0);
      setFotos([]);
      setFase('foto');
    });
  }

  function simpanFoto(fotoData) {
    const cur = pemain[iFoto];
    const baru = fotoData
      ? [...fotos, { id: cur.id, nama: cur.nama || 'Pemain', avatar: cur.avatar, foto: fotoData }]
      : fotos;
    setFotos(baru);
    if (iFoto + 1 < pemain.length) {
      setIFoto(iFoto + 1);
    } else if (baru.length === 0) {
      setSahList([]);
      setFase('hasil');
    } else {
      setINilai(0);
      setSahList([]);
      setTopCombo(0);
      setFase('nilai');
    }
  }

  function beriNilai(isSah) {
    putarSuara(isSah ? 'ding' : 'fart', { volume: 0.75 });
    const item = fotos[iNilai];
    let poin = 2;
    if (isSah) {
      const ns = (streakRef.current[item.id] || 0) + 1;
      streakRef.current[item.id] = ns;
      setTopCombo((prev) => Math.max(prev, ns));
      poin = 2 + (hitungKelipatanCombo(ns) - 1);
      tambah(item.id, poin);
      getar(ns >= 2 ? [25, 20, 45] : 25, 'impactMedium');
    } else {
      streakRef.current[item.id] = 0;
      getar(35, 'impactLight');
    }
    if (item?.foto) {
      simpanFotoMemory({
        gameId: 'cari_barang',
        gameNama: meta.nama,
        pemainNama: item.nama,
        avatar: item.avatar || '🔎',
        target,
        foto: item.foto,
        nilai: isSah ? `Sah (+${poin})` : 'Tidak sah',
        mode: 'offline',
      });
    }
    const baruSah = isSah ? [...sahList, item] : sahList;
    setSahList(baruSah);
    if (iNilai + 1 < fotos.length) {
      setINilai(iNilai + 1);
    } else {
      setFase('hasil');
    }
  }

  function berikut() {
    t.henti();
    if (ronde >= opsi.ronde) return selesai();
    setRonde((r) => r + 1);
    setTarget(items.current.pop() ?? 'Benda apa saja yang berwarna biru');
    setIFoto(0);
    setFotos([]);
    setINilai(0);
    setSahList([]);
    setTopCombo(0);
    setFase('gacha');
  }

  if (fase === 'gacha') {
    return (
      <ArenaLayar tema="radar">
        <ArenaHUD ikon="🔎" judul={meta.nama} sub={`Ronde ${ronde} dari ${opsi.ronde}`} />
        <GachaTeks key={ronde} kandidat={kandidat.current} target={target} onSelesai={mulaiCari} />
      </ArenaLayar>
    );
  }

  if (fase === 'cari') {
    const detik = Math.ceil(t.sisa / 1000);
    const persen = durasi ? Math.min(100, (t.sisa / durasi) * 100) : 0;
    const mepet = detik <= 3;
    return (
      <ArenaLayar tema="radar">
        <ArenaHUD
          ikon="🔎"
          judul="Misi Pencarian"
          sub={`Ronde ${ronde} dari ${opsi.ronde}`}
          kanan={
            <span className={`min-h-[44px] inline-flex items-center rounded-2xl px-4 py-2 text-base font-black tabular-nums ${mepet ? 'anim-denyut bg-rose-500 text-white' : 'border border-white/15 bg-white/12 text-white'}`}>
              {detik}d
            </span>
          }
        />
        <div className="h-3 w-full overflow-hidden rounded-full bg-white/15 p-0.5">
          <div className="h-full rounded-full transition-[width] duration-100 ease-linear" style={{ width: `${persen}%`, background: mepet ? '#FB7185' : '#2EE6A6' }} />
        </div>

        <div className="flex min-h-0 flex-1 flex-col items-center justify-center text-center">
          <div className="flex w-full flex-col items-center rounded-3xl border border-emerald-300/35 bg-gradient-to-b from-emerald-500/25 to-slate-950/60 px-6 py-10 shadow-[0_20px_50px_-14px_rgba(0,0,0,0.5)] backdrop-blur-md">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-200">
              <Radar className="h-4 w-4 animate-pulse" />
              <span>Cari Secepatnya!</span>
            </span>
            <div key={target} className="anim-pop mt-4 break-words font-display text-3xl font-extrabold leading-tight text-white sm:text-5xl">
              {target}
            </div>
            <p className="mt-4 max-w-xs text-sm font-semibold text-white/80">
              Begitu waktu habis, setiap pemain memotret barang temuannya satu per satu.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => { t.henti(); putarSuara('stopTimer', { volume: 0.7 }); setIFoto(0); setFotos([]); setFase('foto'); }}
          className="inline-flex min-h-[56px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 font-display text-lg font-extrabold text-slate-950 shadow-lg transition hover:bg-amber-300 active:scale-[0.97]"
        >
          <Camera className="h-5 w-5" />
          <span>Semua Siap? Langsung Foto</span>
        </button>
      </ArenaLayar>
    );
  }

  if (fase === 'foto') {
    const cur = pemain[iFoto] || pemain[0];
    return (
      <div className="h-full w-full overflow-hidden">
        <PengambilFoto
          key={`${ronde}-${cur.id}`}
          tanpaBidik
          warnaTarget="#2EE6A6"
          onKirim={(h) => simpanFoto(h.foto)}
          kirimLabel="Kirim Foto"
          overlayAtas={(
            <div className="rounded-2xl border border-white/25 bg-slate-950/75 px-3.5 py-2 text-right text-white shadow-lg backdrop-blur-md">
              <p className="max-w-[200px] truncate font-display text-sm font-extrabold leading-tight">
                {cur.avatar} {cur.nama || 'Pemain'} ({iFoto + 1}/{pemain.length})
              </p>
              <p className="max-w-[200px] truncate text-xs font-bold text-emerald-300">
                Target: {target}
              </p>
            </div>
          )}
          batas={(
            <button
              type="button"
              onClick={() => { putarSuara('poof', { volume: 0.65 }); simpanFoto(null); }}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/15 px-4 py-2.5 text-sm font-extrabold text-white backdrop-blur-md transition hover:bg-white/25 active:scale-95"
            >
              <SkipForward className="h-4 w-4" />
              <span>Tidak Ketemu (Lewati)</span>
            </button>
          )}
        />
      </div>
    );
  }

  if (fase === 'nilai') {
    const item = fotos[iNilai];
    const curStreak = streakRef.current[item?.id] || 0;
    const potensi = 2 + (hitungKelipatanCombo(curStreak + 1) - 1);
    return (
      <ArenaLayar tema="radar">
        <ArenaHUD
          ikon="⚖️"
          judul={`Meja Juri (${iNilai + 1}/${fotos.length})`}
          sub={`Target: ${target}`}
          kanan={<ComboStreak streak={curStreak} compact />}
        />

        <ArenaKartu varian="kaca" className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 !p-4 text-center">
          <p className="rounded-full bg-white/15 px-4 py-1 text-sm font-extrabold text-emerald-200">
            📸 Foto {item.avatar} {item.nama}
          </p>
          <div className="relative min-h-0 w-full flex-1 overflow-hidden rounded-2xl border border-white/20 bg-slate-950">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.foto} alt={`Foto ${item.nama}`} className="h-full w-full object-contain" />
          </div>
          <p className="shrink-0 text-sm font-semibold text-white/80">
            Apakah sesuai dengan &ldquo;{target}&rdquo;?
          </p>
        </ArenaKartu>

        <div className="grid shrink-0 grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={() => beriNilai(false)}
            className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-rose-500 px-5 py-3 font-display text-lg font-extrabold text-white shadow-lg transition hover:bg-rose-400 active:scale-[0.97]"
          >
            <ThumbsDown className="h-5 w-5" />
            <span>Tidak</span>
          </button>
          <button
            type="button"
            onClick={() => beriNilai(true)}
            className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 font-display text-lg font-extrabold text-white shadow-lg transition hover:bg-emerald-400 active:scale-[0.97]"
          >
            <ThumbsUp className="h-5 w-5" />
            <span>Sah (+{potensi})</span>
          </button>
        </div>
      </ArenaLayar>
    );
  }

  return (
    <ArenaLayar tema="radar">
      <ArenaHUD ikon="🏅" judul={meta.nama} sub={`Ronde ${ronde} dari ${opsi.ronde}`} kanan={<ComboStreak streak={topCombo} compact labelBonus="Bonus" />} />
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
        <ArenaKartu varian="kaca" className="w-full text-center">
          <div className="anim-pop text-5xl">{sahList.length ? '🏅' : '⌛'}</div>
          <h2 className="mt-2 font-display text-2xl font-extrabold text-white">
            {sahList.length ? `${sahList.map((s) => s.nama).join(', ')} Sah!` : 'Tidak Ada Foto yang Sah'}
          </h2>
          <p className="mt-1.5 text-base font-semibold text-white/80">
            {sahList.length ? 'Poin +2 (ditambah bonus kombo bila beruntun).' : 'Ayo lebih cepat di ronde berikutnya!'}
          </p>
        </ArenaKartu>
      </div>
      <Tombol warna="#2563EB" className="shrink-0" onClick={berikut}>
        {ronde >= opsi.ronde ? 'Lihat Hasil Akhir 🏆' : 'Ronde Berikutnya ➜'}
      </Tombol>
    </ArenaLayar>
  );
}
