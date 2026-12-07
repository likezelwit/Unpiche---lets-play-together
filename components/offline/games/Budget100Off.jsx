'use client';
// components/offline/games/Budget100Off.jsx — Buat dengan Budget versi 1 HP (khusus 2 pemain):
// Bila pemain di daftar > 2, pilih dulu 2 pemain yang bertanding; bila tepat 2 pemain, langsung mulai.
// Mendukung padnumber desimal (mis. 13.5), tombol Berikan terbuka setelah harga berubah, dan evaluasi proyek pintar.
import { useEffect, useMemo, useState } from 'react';
import { Gavel, Handshake, Lock } from 'lucide-react';
import { Tombol } from '@/components/ui';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import { acak } from '../kit';
import KONTEN from '@/engine/data/konten.js';
import { evaluasiProyekPintar } from '@/engine/games/budget100.js';
import { putarSuara } from '@/lib/efek';

const BULAT = (n) => Math.round((Number(n) || 0) * 100) / 100;
const fmt = (n) => {
  const num = Number(n) || 0;
  return Number.isInteger(num) ? num.toLocaleString('id-ID') : num.toLocaleString('id-ID', { maximumFractionDigits: 2 });
};

const LABEL_PERAN = {
  struktur: '🧱 Struktur',
  utilitas: '⚡ Utilitas',
  inti: '💻 Alat Inti',
  tim: '👥 Tim/SDM',
};

export default function Budget100Off({ pemain, opsi, meta, tambah, selesai }) {
  const [pasangan, setPasangan] = useState(() => (pemain.length === 2 ? [pemain[0].id, pemain[1].id] : pemain.slice(0, 2).map((p) => p.id)));
  const [siapDuel, setSiapDuel] = useState(() => pemain.length === 2);

  const budgetAwal = Math.max(100, Math.min(1000000, Math.round(Number(opsi.budget) || 100)));

  const proyekData = useMemo(() => {
    const grup = KONTEN.proyek_budget || {};
    const kat = opsi.kategori;
    const daftar = kat && kat !== 'campur' && grup[kat] ? grup[kat] : Object.values(grup).flat();
    const terpilih = acak(daftar)[0] || {
      proyek: 'Membuat Kantor',
      ikon: '🏢',
      bagian: [{ nama: 'Dinding', hargaAwal: 13, peran: 'struktur', penting: true, bobot: 13 }],
    };
    const skala = budgetAwal / 100;
    const bagian = acak(terpilih.bagian).map((b, idx) => ({
      ...b,
      kode: `part_${idx}`,
      hargaAwal: skala === 1 ? b.hargaAwal : Math.max(1, Math.round(b.hargaAwal * skala)),
    }));
    return { nama: terpilih.proyek, ikon: terpilih.ikon || '🏗️', bagian };
  }, [opsi.kategori, budgetAwal]);

  const p1 = pemain.find((p) => p.id === pasangan[0]) || pemain[0];
  const p2 = pemain.find((p) => p.id === pasangan[1]) || pemain[1];

  const [idxBagian, setIdxBagian] = useState(0);
  const [uang, setUang] = useState(() => ({}));
  const [milik, setMilik] = useState(() => ({}));
  const [giliranIdx, setGiliranIdx] = useState(0);
  const [hargaSekarang, setHargaSekarang] = useState(() => proyekData.bagian[0]?.hargaAwal ?? 10);
  const [hargaBerubah, setHargaBerubah] = useState(false);
  const [penawarTerakhirId, setPenawarTerakhirId] = useState(null);
  const [ketik, setKetik] = useState('');
  const [galat, setGalat] = useState('');
  const [hasilAkhir, setHasilAkhir] = useState(null);

  useEffect(() => {
    if (hasilAkhir) putarSuara('dingFinal', { volume: 0.85 });
  }, [Boolean(hasilAkhir)]); // eslint-disable-line react-hooks/exhaustive-deps

  const inisialisasiDuel = (ids) => {
    setPasangan(ids);
    setUang({ [ids[0]]: budgetAwal, [ids[1]]: budgetAwal });
    setMilik({ [ids[0]]: [], [ids[1]]: [] });
    setIdxBagian(0);
    setGiliranIdx(0);
    setHargaSekarang(proyekData.bagian[0]?.hargaAwal ?? 10);
    setHargaBerubah(false);
    setPenawarTerakhirId(null);
    setKetik('');
    setGalat('');
    setSiapDuel(true);
  };

  const uangP1 = uang[p1.id] ?? budgetAwal;
  const uangP2 = uang[p2.id] ?? budgetAwal;
  const milikP1 = milik[p1.id] ?? [];
  const milikP2 = milik[p2.id] ?? [];

  if (!siapDuel) {
    const pilihPemain = (id) => {
      putarSuara('selectBlobby', { volume: 0.65 });
      setPasangan((prev) => {
        if (prev.includes(id)) return prev.filter((x) => x !== id);
        if (prev.length >= 2) return [prev[1], id];
        return [...prev, id];
      });
    };
    return (
      <ArenaLayar tema="duel">
        <ArenaHUD ikon="🏗️" judul={meta.nama} sub="Mode Duel 2 Pemain" />
        <ArenaKartu varian="kaca" className="shrink-0 text-center">
          <div className="text-4xl">🏗️</div>
          <h2 className="mt-1 font-display text-xl font-extrabold text-white">Pilih 2 Pemain Duel</h2>
          <p className="mt-1 text-xs font-semibold text-white/75">
            Ketuk tepat 2 pemain yang akan saling menawar bagian proyek!
          </p>
        </ArenaKartu>
        <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
          <div className="grid grid-cols-2 gap-2.5">
            {pemain.map((p) => {
              const aktif = pasangan.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => pilihPemain(p.id)}
                  className={`flex min-h-[54px] items-center gap-2 rounded-2xl border px-3 py-2 text-left text-sm font-extrabold transition active:scale-[0.97] sm:text-base ${
                    aktif
                      ? 'border-amber-300 bg-amber-400 text-slate-950 shadow-lg'
                      : 'border-white/15 bg-white/10 text-white hover:bg-white/15'
                  }`}
                >
                  <span className="text-xl leading-none">{aktif ? '✅' : p.avatar}</span>
                  <span className="truncate">{p.nama || 'Pemain'}</span>
                </button>
              );
            })}
          </div>
        </div>
        <Tombol warna="#2563EB" className="mt-auto shrink-0" disabled={pasangan.length !== 2} onClick={() => inisialisasiDuel(pasangan)}>
          🚀 Mulai Duel 2 Pemain!
        </Tombol>
      </ArenaLayar>
    );
  }

  if (hasilAkhir) {
    const { e1, e2, pemenangId } = hasilAkhir;
    const pemenang = pemenangId === p1.id ? p1 : pemenangId === p2.id ? p2 : null;
    return (
      <ArenaLayar tema="duel">
        <div className="shrink-0 text-center">
          <div className="anim-pop text-5xl">{pemenang ? '🏆' : '🤝'}</div>
          <h2 className="mt-1 font-display text-2xl font-extrabold leading-tight text-white sm:text-3xl">
            {pemenang ? `${pemenang.nama || 'Pemain'} Menang!` : 'Hasil Imbang!'}
          </h2>
          <p className="mt-0.5 text-xs font-bold text-white/75">
            Evaluasi pintar proyek {proyekData.ikon} {proyekData.nama}
          </p>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-2 gap-2.5 overflow-y-auto pr-0.5">
          {[
            { p: p1, ev: e1, menang: pemenangId === p1.id },
            { p: p2, ev: e2, menang: pemenangId === p2.id },
          ].map((k) => (
            <ArenaKartu
              key={k.p.id}
              varian={k.menang ? 'kacaTerang' : 'kaca'}
              className={`flex flex-col gap-1.5 !p-3 ${k.menang ? '!bg-amber-300/95 text-slate-950' : ''}`}
            >
              <p className="truncate font-display text-sm font-extrabold">
                {k.menang ? '👑 ' : ''}{k.p.avatar} {k.p.nama || 'Pemain'}
              </p>
              <p className={`font-display text-2xl font-black tabular-nums ${k.menang ? 'text-indigo-700' : 'text-sky-300'}`}>
                Skor {k.ev.totalSkor}
              </p>
              <div className="flex flex-col gap-0.5 text-xs font-bold tabular-nums opacity-90">
                <span>🧩 Pilar: {k.ev.jmlPilar}/4</span>
                <span>⭐ Penting: {k.ev.jmlPenting}</span>
                <span>📦 Total: {k.ev.jmlBagian}</span>
                <span>💰 Sisa: {fmt(k.ev.sisaBudget)}</span>
              </div>
              <p className={`mt-1 rounded-xl p-2 text-[11px] font-bold leading-snug ${
                k.menang ? 'bg-white/80 text-slate-900' : 'border border-white/15 bg-black/25 text-white/90'
              }`}>
                {k.ev.catatan}
              </p>
            </ArenaKartu>
          ))}
        </div>

        <Tombol
          warna="#2563EB"
          className="mt-auto shrink-0"
          onClick={() => {
            if (pemenangId === p1.id) { tambah(p1.id, 10); tambah(p2.id, 2); }
            else if (pemenangId === p2.id) { tambah(p2.id, 10); tambah(p1.id, 2); }
            else { tambah(p1.id, 6); tambah(p2.id, 6); }
            selesai(pemenang ? `Arsitek terbaik ${proyekData.nama}: ${pemenang.nama || 'Pemain'}` : `Imbang membangun ${proyekData.nama}!`);
          }}
        >
          🏆 Simpan ke Papan Skor
        </Tombol>
      </ArenaLayar>
    );
  }

  const bagian = proyekData.bagian[idxBagian];
  const pemainSekarang = giliranIdx === 0 ? p1 : p2;
  const uangSekarang = pemainSekarang.id === p1.id ? uangP1 : uangP2;
  const penawarTerakhir = penawarTerakhirId === p1.id ? p1 : penawarTerakhirId === p2.id ? p2 : null;

  function majuBagian(nextUangMap, nextMilikMap) {
    let cari = idxBagian + 1;
    while (cari < proyekData.bagian.length) {
      const b = proyekData.bagian[cari];
      const u1 = nextUangMap[p1.id] ?? budgetAwal;
      const u2 = nextUangMap[p2.id] ?? budgetAwal;
      if (u1 >= b.hargaAwal || u2 >= b.hargaAwal) {
        setIdxBagian(cari);
        setHargaSekarang(b.hargaAwal);
        setHargaBerubah(false);
        setPenawarTerakhirId(null);
        setGiliranIdx(cari % 2);
        setKetik('');
        setGalat('');
        return;
      }
      cari++;
    }
    const e1 = evaluasiProyekPintar(nextMilikMap[p1.id] ?? [], nextUangMap[p1.id] ?? budgetAwal, proyekData.bagian);
    const e2 = evaluasiProyekPintar(nextMilikMap[p2.id] ?? [], nextUangMap[p2.id] ?? budgetAwal, proyekData.bagian);
    const pemenangId = e1.totalSkor > e2.totalSkor ? p1.id : e2.totalSkor > e1.totalSkor ? p2.id : null;
    setHasilAkhir({ e1, e2, pemenangId });
  }

  const tekanKey = (k) => {
    setGalat('');
    putarSuara(k === '⌫' || k === '.' ? 'button2' : 'button1', { volume: 0.55 });
    if (k === '⌫') return setKetik((v) => v.slice(0, -1));
    if (k === '.') return setKetik((v) => (v.includes('.') ? v : (v ? `${v}.` : '0.')));
    setKetik((v) => {
      if (v.includes('.') && v.split('.')[1].length >= 2) return v;
      if (v === '0') return k;
      if (v.length >= 10) return v;
      return `${v}${k}`;
    });
  };

  const kirimTawar = () => {
    if (!bagian) return;
    const angka = BULAT(parseFloat(ketik) || 0);
    if (!Number.isFinite(angka) || angka <= 0) return setGalat('Masukkan angka tawaran lewat pad di bawah.');
    if (angka > uangSekarang) return setGalat(`Budget ${pemainSekarang.nama || 'pemain'} tak cukup (sisa ${fmt(uangSekarang)}).`);
    if (!hargaBerubah && angka < bagian.hargaAwal) return setGalat(`Tawaran awal minimal ${fmt(bagian.hargaAwal)}.`);
    if (hargaBerubah && angka <= hargaSekarang) return setGalat(`Harus lebih tinggi dari ${fmt(hargaSekarang)}.`);

    putarSuara('diceSpin', { volume: 0.7 });
    setHargaSekarang(angka);
    setHargaBerubah(true);
    setPenawarTerakhirId(pemainSekarang.id);
    setGiliranIdx((g) => (g === 0 ? 1 : 0));
    setKetik('');
    setGalat('');
  };

  const berikanPart = () => {
    if (!hargaBerubah || !penawarTerakhirId) return;
    putarSuara('takeClose', { volume: 0.8 });
    const uMap = { [p1.id]: uangP1, [p2.id]: uangP2 };
    const mMap = { [p1.id]: [...milikP1], [p2.id]: [...milikP2] };
    uMap[penawarTerakhirId] = BULAT(uMap[penawarTerakhirId] - hargaSekarang);
    mMap[penawarTerakhirId].push({ ...bagian, hargaBeli: hargaSekarang });
    setUang(uMap);
    setMilik(mMap);
    majuBagian(uMap, mMap);
  };

  const lewatiPart = () => {
    if (hargaBerubah) return;
    putarSuara('poof', { volume: 0.65 });
    majuBagian({ [p1.id]: uangP1, [p2.id]: uangP2 }, { [p1.id]: milikP1, [p2.id]: milikP2 });
  };

  const minTawar = hargaBerubah ? hargaSekarang + 0.1 : (bagian?.hargaAwal ?? 1);

  const tekanClear = () => {
    setGalat('');
    putarSuara('button2', { volume: 0.55 });
    setKetik('');
  };

  return (
    <ArenaLayar tema="duel" className="!gap-2">
      <ArenaHUD
        ikon={proyekData.ikon || '🏗️'}
        judul={proyekData.nama}
        sub={`Bagian ${idxBagian + 1} dari ${proyekData.bagian.length}`}
        kanan={
          <span className="shrink-0 whitespace-nowrap rounded-2xl border border-amber-300/40 bg-amber-400/20 px-2.5 py-1 text-xs font-extrabold text-amber-200">
            {pemainSekarang.avatar} {pemainSekarang.nama || 'Pemain'}
          </span>
        }
      />

      {bagian && (
        <ArenaKartu varian="kacaTerang" className="flex shrink-0 flex-col gap-1 !p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1">
                <span className="rounded-lg bg-slate-900/8 px-2 py-0.5 text-[10px] font-extrabold text-slate-700">
                  {LABEL_PERAN[bagian.peran] || bagian.peran}
                </span>
                {bagian.penting && (
                  <span className="rounded-lg bg-amber-300 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                    ⭐ Bagian Penting
                  </span>
                )}
              </div>
              <h2 className="mt-1 truncate font-display text-lg font-extrabold leading-tight text-slate-900 sm:text-xl">
                {bagian.nama}
              </h2>
            </div>
            <div className="shrink-0 rounded-2xl bg-indigo-600 px-3 py-1.5 text-right text-white shadow-sm">
              <span className="block text-[9px] font-bold uppercase tracking-wider text-indigo-100">
                {hargaBerubah ? 'Harga Tawar' : 'Harga Awal'}
              </span>
              <span className="font-display text-lg font-black tabular-nums leading-none">
                {fmt(hargaSekarang)}
              </span>
            </div>
          </div>
          <p className="line-clamp-1 text-[11px] font-bold text-slate-600">
            {penawarTerakhir
              ? `🙋 Tawaran ${penawarTerakhir.nama || 'Pemain'} — ${pemainSekarang.nama || 'Lawan'} bisa Tawar atau Berikan!`
              : 'Belum ada tawaran — tawar mulai dari harga awal!'}
          </p>
        </ArenaKartu>
      )}

      {/* Dual Split Board: Pemain 1 | Pemain 2 */}
      <div className="grid min-h-0 flex-1 grid-cols-2 divide-x divide-white/12 overflow-hidden rounded-3xl border border-white/15 bg-slate-950/45 backdrop-blur-md">
        {[
          { p: p1, u: uangP1, m: milikP1, aktif: pemainSekarang.id === p1.id },
          { p: p2, u: uangP2, m: milikP2, aktif: pemainSekarang.id === p2.id },
        ].map((kol) => (
          <div key={kol.p.id} className={`flex min-h-0 flex-col gap-1.5 p-2.5 transition ${kol.aktif ? 'bg-amber-400/10' : ''}`}>
            <div className="flex shrink-0 items-center justify-between gap-1 border-b border-white/10 pb-1.5">
              <span className="truncate text-xs font-extrabold text-white sm:text-sm">
                {kol.p.avatar} {kol.p.nama || 'Pemain'}
              </span>
              <span className="shrink-0 rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-black tabular-nums text-emerald-200">
                💰 {fmt(kol.u)}
              </span>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pr-0.5">
              {kol.m.length === 0 ? (
                <p className="my-auto text-center text-[11px] font-bold text-white/45">Belum beli bagian</p>
              ) : (
                kol.m.map((item, i) => (
                  <div key={i} className="flex items-center justify-between gap-1 rounded-xl border border-white/10 bg-white/8 px-2 py-1 text-[10px] font-bold text-white">
                    <span className="truncate">{item.penting ? '⭐ ' : ''}{item.nama}</span>
                    <span className="shrink-0 font-black tabular-nums text-amber-300">{fmt(item.hargaBeli)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Numpad & Bidding Dock */}
      <ArenaKartu varian="kaca" className="mt-auto flex shrink-0 flex-col gap-1.5 !p-2.5">
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/15 bg-black/30 px-3 py-1.5">
          <span className="truncate text-[11px] font-extrabold uppercase tracking-wider text-white/65">
            Tawaran {pemainSekarang.nama || 'Pemain'}
          </span>
          <span className="font-display text-xl font-black tabular-nums text-sky-300">
            {ketik || <span className="text-white/35">{fmt(minTawar)}</span>}
          </span>
        </div>

        {galat && (
          <p role="alert" className="rounded-xl bg-rose-500/90 px-2.5 py-1 text-center text-[11px] font-extrabold text-white">
            {galat}
          </p>
        )}

        <div className="grid grid-cols-4 gap-1.5">
          {['1', '2', '3', '⌫', '4', '5', '6', 'C', '7', '8', '9', '.'].map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => (k === 'C' ? tekanClear() : tekanKey(k))}
              className={`min-h-[38px] rounded-xl border text-base font-black transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                k === '⌫' || k === 'C'
                  ? 'border-rose-400/30 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
                  : 'border-white/15 bg-white/12 text-white hover:bg-white/20'
              }`}
            >
              {k}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => tekanKey('0')}
            className="min-h-[44px] rounded-xl border border-white/15 bg-white/12 text-base font-black text-white transition hover:bg-white/20 active:scale-95"
          >
            0
          </button>
          <button
            type="button"
            disabled={uangSekarang < (hargaBerubah ? hargaSekarang + 0.01 : (bagian?.hargaAwal ?? 1))}
            onClick={kirimTawar}
            className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-amber-400 px-2 font-display text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-amber-300 active:scale-95 disabled:opacity-40 sm:text-sm"
          >
            <Gavel className="h-3.5 w-3.5 shrink-0" />
            <span>Tawar</span>
          </button>
          <button
            type="button"
            disabled={!hargaBerubah || !penawarTerakhirId}
            onClick={berikanPart}
            className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-emerald-500 px-2 font-display text-xs font-extrabold text-white shadow-md transition hover:bg-emerald-400 active:scale-95 disabled:opacity-40 sm:text-sm"
          >
            {hargaBerubah && penawarTerakhir ? <Handshake className="h-3.5 w-3.5 shrink-0" /> : <Lock className="h-3.5 w-3.5 shrink-0" />}
            <span>Berikan</span>
          </button>
        </div>

        {!hargaBerubah && (
          <button
            type="button"
            onClick={lewatiPart}
            className="py-0.5 text-center text-[11px] font-bold text-white/70 underline underline-offset-2 transition hover:text-white"
          >
            Lewati bagian ini
          </button>
        )}
      </ArenaKartu>
    </ArenaLayar>
  );
}
