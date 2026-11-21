'use client';
// components/game/Budget100.jsx — Buat dengan Budget 100 (Online, 2 pemain):
// Card Bagian di atas, lalu layout terbagi dua: Kamu | Lawan (bagian yang berhasil dibeli + sisa budget).
// Di bawah: Tombol Tawar dengan padnumber langsung di game (mendukung desimal seperti 13.5) + tombol Berikan di bawahnya.
import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Kartu, Tombol, Pesan } from '@/components/ui';
import { putarSuara } from '@/lib/efek';

const LABEL_PERAN = {
  struktur: '🧱 Struktur',
  utilitas: '⚡ Utilitas',
  inti: '💻 Alat Inti',
  tim: '👥 Tim/SDM',
};

const fmt = (n) => {
  const num = Number(n) || 0;
  return Number.isInteger(num) ? num.toLocaleString('id-ID') : num.toLocaleString('id-ID', { maximumFractionDigits: 2 });
};

export default function Budget100({ s, meta }) {
  const { aksi } = usePermainan();
  const [ketik, setKetik] = useState('');
  const [infoGalat, setInfoGalat] = useState('');

  // Reset pad saat bagian berubah atau harga berubah
  useEffect(() => {
    setKetik('');
    setInfoGalat('');
  }, [s.bagian?.kode, s.hargaSekarang]);

  useEffect(() => {
    if (s.fase === 'selesai' && s.evaluasiAkhir) {
      putarSuara('dingFinal', { volume: 0.85 });
    }
  }, [s.fase, s.evaluasiAkhir]);

  if (s.fase === 'selesai' && s.evaluasiAkhir) {
    const eSaya = s.evaluasiAkhir[s.saya.id];
    const eLawan = s.evaluasiAkhir[s.lawan.id];
    return (
      <Layar warna={meta.warna}>
        <Pesan
          emoji={s.pemenangId ? '🏆' : '🤝'}
          judul={s.pemenangId ? `${s.pemenangNama} Menang!` : 'Hasil Imbang!'}
          isi={`Evaluasi pintar proyek ${s.proyekIkon} ${s.proyekNama}`}
        />
        <div className="grid grid-cols-2 gap-2.5">
          {[
            { label: `${s.saya.nama} (Kamu)`, data: s.saya, ev: eSaya, menang: s.pemenangId === s.saya.id },
            { label: s.lawan.nama, data: s.lawan, ev: eLawan, menang: s.pemenangId === s.lawan.id },
          ].map((k, idx) => (
            <Kartu key={idx} className={`flex flex-col gap-1.5 !p-3 ${k.menang ? '!bg-[#FFE14D]' : ''}`}>
              <p className="truncate text-sm font-black">{k.menang ? '👑 ' : ''}{k.label}</p>
              <p className="text-2xl font-black tabular-nums text-[#5B2EFF]">Skor {k.ev?.totalSkor ?? 0}</p>
              <p className="text-xs font-bold tabular-nums">🧩 Pilar: {k.ev?.jmlPilar ?? 0}/4</p>
              <p className="text-xs font-bold tabular-nums">⭐ Bagian penting: {k.ev?.jmlPenting ?? 0}</p>
              <p className="text-xs font-bold tabular-nums">📦 Total bagian: {k.ev?.jmlBagian ?? 0}</p>
              <p className="text-xs font-bold tabular-nums">💰 Sisa budget: {fmt(k.ev?.sisaBudget)}</p>
              <p className="mt-1 rounded-xl border-2 border-[#1A1033] bg-white p-2 text-[11px] font-bold leading-snug">
                {k.ev?.catatan}
              </p>
            </Kartu>
          ))}
        </div>
      </Layar>
    );
  }

  const bagian = s.bagian;
  const minTawar = s.hargaBerubah ? s.hargaSekarang + 0.1 : (bagian?.hargaAwal ?? 1);
  const angkaTawar = Math.round((parseFloat(ketik) || 0) * 100) / 100;

  const tekanKey = (k) => {
    setInfoGalat('');
    putarSuara(k === '⌫' || k === '.' ? 'button2' : 'button1', { volume: 0.55 });
    if (k === '⌫') return setKetik((v) => v.slice(0, -1));
    if (k === 'C') return setKetik('');
    if (k === '.') {
      setKetik((v) => (v.includes('.') ? v : (v ? `${v}.` : '0.')));
      return;
    }
    setKetik((v) => {
      if (v.includes('.') && v.split('.')[1].length >= 2) return v;
      if (v === '0' && k !== '.') return k;
      if (v.length >= 10) return v;
      return `${v}${k}`;
    });
  };

  const kirimTawar = () => {
    if (!bagian || s.penonton) return;
    if (s.sayaPenawarTerakhir) {
      setInfoGalat('Tawaran terakhirmu masih memimpin! Tunggu lawan.');
      return;
    }
    if (!Number.isFinite(angkaTawar) || angkaTawar <= 0) {
      setInfoGalat('Masukkan angka tawaran lewat pad di bawah.');
      return;
    }
    if (angkaTawar > s.saya.uang) {
      setInfoGalat(`Budget tidak cukup! Sisa budgetmu ${fmt(s.saya.uang)}.`);
      return;
    }
    if (!s.hargaBerubah && angkaTawar < bagian.hargaAwal) {
      setInfoGalat(`Tawaran awal minimal ${fmt(bagian.hargaAwal)}.`);
      return;
    }
    if (s.hargaBerubah && angkaTawar <= s.hargaSekarang) {
      setInfoGalat(`Harus lebih tinggi dari ${fmt(s.hargaSekarang)}.`);
      return;
    }
    setInfoGalat('');
    putarSuara('diceSpin', { volume: 0.7 });
    aksi('tawar', { harga: angkaTawar });
  };

  const bisaBerikan = Boolean(s.hargaBerubah && s.penawarTerakhirId && !s.sayaPenawarTerakhir && !s.penonton);
  const sudahLewati = Array.isArray(s.siapLewati) && s.siapLewati.includes(s.saya.id);

  return (
    <Layar warna={meta.warna} className="!gap-2.5 !py-3">
      {/* Header Proyek */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border-4 border-[#1A1033] bg-[#FFF8E7] px-3 py-2 shadow-[3px_3px_0_#1A1033]">
        <div className="min-w-0">
          <span className="text-[10px] font-black uppercase tabular-nums opacity-65">Proyek ({s.bagianKe}/{s.totalBagian})</span>
          <p className="truncate text-base font-black">{s.proyekIkon} {s.proyekNama}</p>
        </div>
        <span className="shrink-0 whitespace-nowrap rounded-full border-2 border-[#1A1033] bg-[#FFE14D] px-2.5 py-0.5 text-xs font-black tabular-nums">
          Budget Awal {fmt(s.budgetAwal)}
        </span>
      </div>

      {s.lawanTerputus && (
        <div role="status" className="flex items-center gap-2 rounded-xl border-2 border-[#1A1033] bg-[#FFE14D] px-3 py-2 text-xs font-black text-[#1A1033]">
          <AlertTriangle className="h-4 w-4 shrink-0 text-[#D97706]" />
          <span>Lawan terputus — proyek otomatis dievaluasi dalam 15 dtk jika tidak kembali.</span>
        </div>
      )}

      {/* 1. CARD BAGIAN */}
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
              <span className="block text-[10px] font-bold opacity-85">
                {s.hargaBerubah ? 'Harga Tawar' : 'Harga Awal'}
              </span>
              <span className="text-xl font-black tabular-nums">{fmt(s.hargaSekarang)}</span>
            </div>
          </div>
          <p className="text-xs font-bold opacity-80">
            {s.penawarTerakhirId
              ? `🙋 Penawar terakhir: ${s.penawarTerakhirNama}${s.sayaPenawarTerakhir ? ' (kamu)' : ''}`
              : `💡 ${s.catatanAksi || 'Belum ada tawaran — tawar mulai dari harga awal!'}`}
          </p>
        </Kartu>
      )}

      {/* 2. LAYOUT DIBAGI DUA: Kamu | Lawan (Bagian yang berhasil dibeli) */}
      <div className="grid grid-cols-2 divide-x-4 divide-[#1A1033] overflow-hidden rounded-2xl border-4 border-[#1A1033] bg-white shadow-[4px_4px_0_#1A1033]">
        {[
          { nama: 'Kamu', sub: s.saya.nama, uang: s.saya.uang, milik: s.saya.milik, aktif: s.sayaPenawarTerakhir },
          { nama: s.lawan.nama, sub: 'Teman', uang: s.lawan.uang, milik: s.lawan.milik, aktif: s.hargaBerubah && !s.sayaPenawarTerakhir },
        ].map((kol, idx) => (
          <div key={idx} className={`flex min-h-[115px] max-h-36 flex-col gap-1 p-2.5 ${kol.aktif ? 'bg-[#FEF9C3]' : ''}`}>
            <div className="flex items-center justify-between gap-1 border-b-2 border-[#1A1033]/15 pb-1">
              <span className="truncate text-sm font-black">{kol.nama}</span>
              <span className="shrink-0 rounded-full border-2 border-[#1A1033] bg-[#2EE6A6] px-2 py-0.5 text-[11px] font-black tabular-nums">
                💰 {fmt(kol.uang)}
              </span>
            </div>
            <div className="flex flex-1 flex-col gap-1 overflow-y-auto pr-0.5">
              {kol.milik.length === 0 ? (
                <p className="my-auto text-center text-[11px] font-bold opacity-45">Belum beli bagian</p>
              ) : (
                kol.milik.map((m, i) => (
                  <div key={i} className="flex items-center justify-between gap-1 rounded-lg border border-[#1A1033]/25 bg-[#FFF8E7] px-1.5 py-0.5 text-[11px] font-bold">
                    <span className="truncate">{m.penting ? '⭐ ' : ''}{m.nama}</span>
                    <span className="shrink-0 font-black tabular-nums">{fmt(m.hargaBeli)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      {/* 3. PADNUMBER & TOMBOL TAWAR + BERIKAN */}
      {!s.penonton && bagian && (
        <Kartu className="mt-auto flex flex-col gap-2 !p-3">
          {/* Layar input angka tawar */}
          <div className="flex items-center justify-between gap-2 rounded-xl border-4 border-[#1A1033] bg-[#FFF8E7] px-3 py-2">
            <span className="text-xs font-black uppercase opacity-70">Angka Tawar</span>
            <span className="text-2xl font-black tabular-nums text-[#5B2EFF]">
              {ketik || <span className="opacity-35">{fmt(minTawar)}</span>}
            </span>
          </div>

          {infoGalat && (
            <p role="alert" className="rounded-xl border-2 border-[#1A1033] bg-[#FF5CA8] px-2.5 py-1 text-center text-xs font-black text-white">
              {infoGalat}
            </p>
          )}

          {/* Padnumber built-in (termasuk desimal . mis. 13.5) */}
          <div className="grid grid-cols-3 gap-1.5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => tekanKey(k)}
                className="min-h-[42px] rounded-xl border-2 border-[#1A1033] bg-white text-lg font-black text-[#1A1033] shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
              >
                {k}
              </button>
            ))}
          </div>

          {/* Tombol Tawar */}
          <Tombol
            kecil
            tanpaSuara
            warna="#FFE14D"
            terang={false}
            disabled={s.sayaPenawarTerakhir || s.saya.uang < (s.hargaBerubah ? s.hargaSekarang + 0.01 : bagian.hargaAwal)}
            onClick={kirimTawar}
          >
            {s.sayaPenawarTerakhir
              ? '⏳ Tawaranmu paling tinggi'
              : `🔨 Tawar ${ketik ? ketik : ''}`}
          </Tombol>

          {/* Tombol Berikan (di bawah Tawar — terbuka setelah harga berubah oleh tawaran lawan!) */}
          <Tombol
            kecil
            tanpaSuara
            warna="#2EE6A6"
            terang={false}
            disabled={!bisaBerikan}
            onClick={() => { putarSuara('takeClose', { volume: 0.8 }); aksi('berikan'); }}
          >
            {bisaBerikan
              ? `🤝 Berikan ke ${s.penawarTerakhirNama} (${fmt(s.hargaSekarang)})`
              : '🔒 Berikan (terbuka jika harga berubah)'}
          </Tombol>

          {/* Opsi lewati jika belum ada tawaran */}
          {!s.hargaBerubah && (
            <button
              type="button"
              onClick={() => { putarSuara('poof', { volume: 0.65 }); aksi('lewati'); }}
              disabled={sudahLewati}
              className="text-center text-xs font-black underline opacity-75 disabled:opacity-40"
            >
              {sudahLewati ? 'Menunggu lawan ikut lewati bagian ini…' : 'Lewati bagian ini'}
            </button>
          )}
        </Kartu>
      )}
    </Layar>
  );
}
