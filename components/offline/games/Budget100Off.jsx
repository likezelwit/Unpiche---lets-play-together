'use client';
// components/offline/games/Budget100Off.jsx — Buat dengan Budget versi 1 HP (khusus 2 pemain):
// Bila pemain di daftar > 2, pilih dulu 2 pemain yang bertanding; bila tepat 2 pemain, langsung mulai.
// Mendukung padnumber desimal (mis. 13.5), tombol Berikan terbuka setelah harga berubah, dan evaluasi proyek pintar.
import { useEffect, useMemo, useState } from 'react';
import { Layar, Tombol, Kartu, Pesan } from '@/components/ui';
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
  const [giliranIdx, setGiliranIdx] = useState(0); // 0 = p1, 1 = p2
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

  // Pastikan state uang terisi jika langsung start dengan 2 pemain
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
      <Layar warna={meta.warna}>
        <Pesan emoji="🏗️" judul="Pilih 2 Pemain" isi="Game Buat dengan Budget dimainkan oleh tepat 2 pemain. Pilih 2 pemain yang akan berduel!" anim={false} />
        <div className="grid grid-cols-2 gap-2.5">
          {pemain.map((p) => {
            const aktif = pasangan.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => pilihPemain(p.id)}
                className={`min-h-[56px] rounded-2xl border-4 border-[#1A1033] px-3 py-2 text-left text-base font-black transition ${
                  aktif ? 'bg-[#FFE14D] shadow-[4px_4px_0_#1A1033]' : 'bg-white opacity-75'
                }`}
              >
                {aktif ? '✅ ' : ''}{p.avatar} {p.nama || 'Pemain'}
              </button>
            );
          })}
        </div>
        <Tombol warna="#1A1033" className="mt-auto" disabled={pasangan.length !== 2} onClick={() => inisialisasiDuel(pasangan)}>
          🚀 Mulai Duel 2 Pemain!
        </Tombol>
      </Layar>
    );
  }

  if (hasilAkhir) {
    const { e1, e2, pemenangId } = hasilAkhir;
    const pemenang = pemenangId === p1.id ? p1 : pemenangId === p2.id ? p2 : null;
    return (
      <Layar warna={meta.warna}>
        <Pesan
          emoji={pemenang ? '🏆' : '🤝'}
          judul={pemenang ? `${pemenang.nama || 'Pemain'} Menang!` : 'Hasil Imbang!'}
          isi={`Evaluasi pintar proyek ${proyekData.ikon} ${proyekData.nama}`}
        />
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { p: p1, ev: e1, menang: pemenangId === p1.id },
            { p: p2, ev: e2, menang: pemenangId === p2.id },
          ].map((k) => (
            <Kartu key={k.p.id} className={`flex flex-col gap-1.5 !p-3 ${k.menang ? '!bg-[#FFE14D]' : ''}`}>
              <p className="truncate text-sm font-black">{k.menang ? '👑 ' : ''}{k.p.avatar} {k.p.nama || 'Pemain'}</p>
              <p className="text-2xl font-black text-[#5B2EFF]">Skor {k.ev.totalSkor}</p>
              <p className="text-xs font-bold">🧩 Pilar: {k.ev.jmlPilar}/4</p>
              <p className="text-xs font-bold">⭐ Bagian penting: {k.ev.jmlPenting}</p>
              <p className="text-xs font-bold">📦 Total bagian: {k.ev.jmlBagian}</p>
              <p className="text-xs font-bold">💰 Sisa budget: {fmt(k.ev.sisaBudget)}</p>
              <p className="mt-1 rounded-xl border-2 border-[#1A1033] bg-white p-2 text-[11px] font-bold leading-snug">
                {k.ev.catatan}
              </p>
            </Kartu>
          ))}
        </div>
        <Tombol
          warna="#1A1033"
          className="mt-auto"
          onClick={() => {
            if (pemenangId === p1.id) { tambah(p1.id, 10); tambah(p2.id, 2); }
            else if (pemenangId === p2.id) { tambah(p2.id, 10); tambah(p1.id, 2); }
            else { tambah(p1.id, 6); tambah(p2.id, 6); }
            selesai(pemenang ? `Arsitek terbaik ${proyekData.nama}: ${pemenang.nama || 'Pemain'}` : `Imbang membangun ${proyekData.nama}!`);
          }}
        >
          🏆 Simpan ke Papan Skor
        </Tombol>
      </Layar>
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

  return (
    <Layar warna={meta.warna} className="!gap-2.5 !py-3">
      <div className="flex items-center justify-between gap-2 rounded-2xl border-4 border-[#1A1033] bg-[#FFF8E7] px-3 py-2 shadow-[3px_3px_0_#1A1033]">
        <div className="min-w-0">
          <span className="text-[10px] font-black uppercase opacity-65">Proyek ({idxBagian + 1}/{proyekData.bagian.length})</span>
          <p className="truncate text-base font-black">{proyekData.ikon} {proyekData.nama}</p>
        </div>
        <span className="shrink-0 rounded-full border-2 border-[#1A1033] bg-[#FFE14D] px-2.5 py-0.5 text-xs font-black">
          Giliran: {pemainSekarang.avatar} {pemainSekarang.nama || 'Pemain'}
        </span>
      </div>

      {/* Card Bagian */}
      {bagian && (
        <Kartu className="flex flex-col gap-1.5 !p-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-lg border-2 border-[#1A1033] bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-black">
                  {LABEL_PERAN[bagian.peran] || bagian.peran}
                </span>
                {bagian.penting && (
                  <span className="rounded-lg border-2 border-[#1A1033] bg-[#FFE14D] px-2 py-0.5 text-[11px] font-black">
                    ⭐ Bagian Penting
                  </span>
                )}
              </div>
              <h2 className="mt-1 text-2xl font-black leading-tight">{bagian.nama}</h2>
            </div>
            <div className="shrink-0 rounded-xl border-4 border-[#1A1033] bg-[#5B2EFF] px-3 py-1.5 text-right text-white">
              <span className="block text-[10px] font-bold opacity-85">{hargaBerubah ? 'Harga Tawar' : 'Harga Awal'}</span>
              <span className="text-xl font-black tabular-nums">{fmt(hargaSekarang)}</span>
            </div>
          </div>
          <p className="text-xs font-bold opacity-80">
            {penawarTerakhir
              ? `🙋 Tawaran terakhir oleh ${penawarTerakhir.nama || 'Pemain'} — ${pemainSekarang.nama || 'Lawan'} bisa Tawar lebih tinggi atau klik Berikan!`
              : 'Belum ada tawaran — tawar mulai dari harga awal!'}
          </p>
        </Kartu>
      )}

      {/* Layout terbagi dua: Pemain 1 | Pemain 2 */}
      <div className="grid grid-cols-2 divide-x-4 divide-[#1A1033] overflow-hidden rounded-2xl border-4 border-[#1A1033] bg-white shadow-[4px_4px_0_#1A1033]">
        {[
          { p: p1, u: uangP1, m: milikP1, aktif: pemainSekarang.id === p1.id },
          { p: p2, u: uangP2, m: milikP2, aktif: pemainSekarang.id === p2.id },
        ].map((kol) => (
          <div key={kol.p.id} className={`flex min-h-[110px] max-h-32 flex-col gap-1 p-2.5 ${kol.aktif ? 'bg-[#FEF9C3]' : ''}`}>
            <div className="flex items-center justify-between gap-1 border-b-2 border-[#1A1033]/15 pb-1">
              <span className="truncate text-sm font-black">{kol.p.avatar} {kol.p.nama || 'Pemain'}</span>
              <span className="shrink-0 rounded-full border-2 border-[#1A1033] bg-[#2EE6A6] px-2 py-0.5 text-[11px] font-black tabular-nums">
                💰 {fmt(kol.u)}
              </span>
            </div>
            <div className="flex flex-1 flex-col gap-1 overflow-y-auto pr-0.5">
              {kol.m.length === 0 ? (
                <p className="my-auto text-center text-[11px] font-bold opacity-45">Belum beli bagian</p>
              ) : (
                kol.m.map((item, i) => (
                  <div key={i} className="flex items-center justify-between gap-1 rounded-lg border border-[#1A1033]/25 bg-[#FFF8E7] px-1.5 py-0.5 text-[11px] font-bold">
                    <span className="truncate">{item.penting ? '⭐ ' : ''}{item.nama}</span>
                    <span className="shrink-0 font-black tabular-nums">{fmt(item.hargaBeli)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Padnumber + Tawar + Berikan */}
      <Kartu className="mt-auto flex flex-col gap-2 !p-3">
        <div className="flex items-center justify-between gap-2 rounded-xl border-4 border-[#1A1033] bg-[#FFF8E7] px-3 py-1.5">
          <span className="text-xs font-black uppercase opacity-70">Tawaran {pemainSekarang.nama || 'Pemain'}</span>
          <span className="text-2xl font-black tabular-nums text-[#5B2EFF]">
            {ketik || <span className="opacity-35">{fmt(minTawar)}</span>}
          </span>
        </div>

        {galat && (
          <p role="alert" className="rounded-xl border-2 border-[#1A1033] bg-[#FF5CA8] px-2.5 py-1 text-center text-xs font-black text-white">
            {galat}
          </p>
        )}

        <div className="grid grid-cols-3 gap-1.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'].map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => tekanKey(k)}
              className="min-h-[40px] rounded-xl border-2 border-[#1A1033] bg-white text-lg font-black text-[#1A1033] shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
            >
              {k}
            </button>
          ))}
        </div>

        <Tombol
          kecil
          tanpaSuara
          warna="#FFE14D"
          terang={false}
          disabled={uangSekarang < (hargaBerubah ? hargaSekarang + 0.01 : (bagian?.hargaAwal ?? 1))}
          onClick={kirimTawar}
        >
          🔨 Tawar ({pemainSekarang.nama || 'Pemain'}) {ketik}
        </Tombol>

        <Tombol
          kecil
          tanpaSuara
          warna="#2EE6A6"
          terang={false}
          disabled={!hargaBerubah || !penawarTerakhirId}
          onClick={berikanPart}
        >
          {hargaBerubah && penawarTerakhir
            ? `🤝 Berikan ke ${penawarTerakhir.nama || 'Pemain'} (${fmt(hargaSekarang)})`
            : '🔒 Berikan (terbuka jika harga berubah)'}
        </Tombol>

        {!hargaBerubah && (
          <button type="button" onClick={lewatiPart} className="text-center text-xs font-black underline opacity-75">
            Lewati bagian ini
          </button>
        )}
      </Kartu>
    </Layar>
  );
}
