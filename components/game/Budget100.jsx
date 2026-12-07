'use client';
// components/game/Budget100.jsx — Buat dengan Budget 100 (Online, 2 pemain):
// Card Bagian di atas, lalu layout terbagi dua: Kamu | Lawan (bagian yang berhasil dibeli + sisa budget).
// Di bawah: Tombol Tawar dengan padnumber langsung di game (mendukung desimal seperti 13.5) + tombol Berikan di bawahnya.
import { useEffect, useState } from 'react';
import { AlertTriangle, Gavel, Handshake, Lock } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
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

export default function Budget100({ s }) {
  const { aksi } = usePermainan();
  const [ketik, setKetik] = useState('');
  const [infoGalat, setInfoGalat] = useState('');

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
      <ArenaLayar tema="duel">
        <div className="shrink-0 text-center">
          <div className="anim-pop text-5xl">{s.pemenangId ? '🏆' : '🤝'}</div>
          <h2 className="mt-1 font-display text-2xl font-extrabold leading-tight text-white sm:text-3xl">
            {s.pemenangId ? `${s.pemenangNama} Menang!` : 'Hasil Imbang!'}
          </h2>
          <p className="mt-0.5 text-xs font-bold text-white/75">
            Evaluasi pintar proyek {s.proyekIkon} {s.proyekNama}
          </p>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-2 gap-2.5 overflow-y-auto pr-0.5">
          {[
            { label: `${s.saya.nama} (Kamu)`, ev: eSaya, menang: s.pemenangId === s.saya.id },
            { label: s.lawan.nama, ev: eLawan, menang: s.pemenangId === s.lawan.id },
          ].map((k, idx) => (
            <ArenaKartu
              key={idx}
              varian={k.menang ? 'kacaTerang' : 'kaca'}
              className={`flex flex-col gap-1.5 !p-3 ${k.menang ? '!bg-amber-300/95 text-slate-950' : ''}`}
            >
              <p className="truncate font-display text-sm font-extrabold">
                {k.menang ? '👑 ' : ''}{k.label}
              </p>
              <p className={`font-display text-2xl font-black tabular-nums ${k.menang ? 'text-indigo-700' : 'text-sky-300'}`}>
                Skor {k.ev?.totalSkor ?? 0}
              </p>
              <div className="flex flex-col gap-0.5 text-xs font-bold tabular-nums opacity-90">
                <span>🧩 Pilar: {k.ev?.jmlPilar ?? 0}/4</span>
                <span>⭐ Penting: {k.ev?.jmlPenting ?? 0}</span>
                <span>📦 Total: {k.ev?.jmlBagian ?? 0}</span>
                <span>💰 Sisa: {fmt(k.ev?.sisaBudget)}</span>
              </div>
              <p className={`mt-1 rounded-xl p-2 text-[11px] font-bold leading-snug ${
                k.menang ? 'bg-white/80 text-slate-900' : 'border border-white/15 bg-black/25 text-white/90'
              }`}>
                {k.ev?.catatan}
              </p>
            </ArenaKartu>
          ))}
        </div>
      </ArenaLayar>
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
    <ArenaLayar tema="duel" className="!gap-2">
      <ArenaHUD
        ikon={s.proyekIkon || '🏗️'}
        judul={s.proyekNama}
        sub={`Bagian ${s.bagianKe} dari ${s.totalBagian}`}
        kanan={
          <span className="shrink-0 whitespace-nowrap rounded-2xl border border-amber-300/40 bg-amber-400/20 px-2.5 py-1 text-xs font-extrabold tabular-nums text-amber-200">
            💰 {fmt(s.budgetAwal)}
          </span>
        }
      />

      {s.lawanTerputus && (
        <div role="status" className="flex shrink-0 items-center gap-2 rounded-2xl border border-amber-300/40 bg-amber-400/20 px-3 py-1.5 text-[11px] font-extrabold text-amber-100">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
          <span>Lawan terputus — proyek otomatis dievaluasi dalam 15 dtk jika tidak kembali.</span>
        </div>
      )}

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
                    ⭐ Penting
                  </span>
                )}
              </div>
              <h2 className="mt-1 truncate font-display text-lg font-extrabold leading-tight text-slate-900 sm:text-xl">
                {bagian.nama}
              </h2>
            </div>
            <div className="shrink-0 rounded-2xl bg-indigo-600 px-3 py-1.5 text-right text-white shadow-sm">
              <span className="block text-[9px] font-bold uppercase tracking-wider text-indigo-100">
                {s.hargaBerubah ? 'Harga Tawar' : 'Harga Awal'}
              </span>
              <span className="font-display text-lg font-black tabular-nums leading-none">
                {fmt(s.hargaSekarang)}
              </span>
            </div>
          </div>
          <p className="truncate text-[11px] font-bold text-slate-600">
            {s.penawarTerakhirId
              ? `🙋 Penawar terakhir: ${s.penawarTerakhirNama}${s.sayaPenawarTerakhir ? ' (kamu)' : ''}`
              : `💡 ${s.catatanAksi || 'Belum ada tawaran — mulai dari harga awal!'}`}
          </p>
        </ArenaKartu>
      )}

      {/* Dual Split Board: Kamu | Lawan */}
      <div className="grid min-h-0 flex-1 grid-cols-2 divide-x divide-white/12 overflow-hidden rounded-3xl border border-white/15 bg-slate-950/45 backdrop-blur-md">
        {[
          { nama: 'Kamu', uang: s.saya.uang, milik: s.saya.milik, aktif: s.sayaPenawarTerakhir },
          { nama: s.lawan.nama, uang: s.lawan.uang, milik: s.lawan.milik, aktif: s.hargaBerubah && !s.sayaPenawarTerakhir },
        ].map((kol, idx) => (
          <div key={idx} className={`flex min-h-0 flex-col gap-1.5 p-2.5 transition ${kol.aktif ? 'bg-amber-400/10' : ''}`}>
            <div className="flex shrink-0 items-center justify-between gap-1 border-b border-white/10 pb-1.5">
              <span className="truncate text-xs font-extrabold text-white sm:text-sm">{kol.nama}</span>
              <span className="shrink-0 rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-black tabular-nums text-emerald-200">
                💰 {fmt(kol.uang)}
              </span>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pr-0.5">
              {kol.milik.length === 0 ? (
                <p className="my-auto text-center text-[11px] font-bold text-white/45">Belum beli bagian</p>
              ) : (
                kol.milik.map((m, i) => (
                  <div key={i} className="flex items-center justify-between gap-1 rounded-xl border border-white/10 bg-white/8 px-2 py-1 text-[10px] font-bold text-white">
                    <span className="truncate">{m.penting ? '⭐ ' : ''}{m.nama}</span>
                    <span className="shrink-0 font-black tabular-nums text-amber-300">{fmt(m.hargaBeli)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Padnumber & Bidding Dock */}
      {!s.penonton && bagian && (
        <ArenaKartu varian="kaca" className="flex shrink-0 flex-col gap-1.5 !p-2.5">
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/15 bg-black/30 px-3 py-1.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-white/65">Angka Tawar</span>
            <span className="font-display text-xl font-black tabular-nums text-sky-300">
              {ketik || <span className="text-white/35">{fmt(minTawar)}</span>}
            </span>
          </div>

          {infoGalat && (
            <p role="alert" className="rounded-xl bg-rose-500/90 px-2.5 py-1 text-center text-[11px] font-extrabold text-white">
              {infoGalat}
            </p>
          )}

          <div className="grid grid-cols-4 gap-1.5">
            {['1', '2', '3', '⌫', '4', '5', '6', 'C', '7', '8', '9', '.'].map((k) => (
              <button
                key={k}
                type="button"
                aria-label={k === '⌫' ? 'Hapus angka' : k === 'C' ? 'Kosongkan' : k}
                onClick={() => tekanKey(k)}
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
              disabled={s.sayaPenawarTerakhir || s.saya.uang < (s.hargaBerubah ? s.hargaSekarang + 0.01 : bagian.hargaAwal)}
              onClick={kirimTawar}
              className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-amber-400 px-2 font-display text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-amber-300 active:scale-95 disabled:opacity-40 sm:text-sm"
            >
              <Gavel className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{s.sayaPenawarTerakhir ? 'Memimpin' : `Tawar ${ketik || ''}`}</span>
            </button>
            <button
              type="button"
              disabled={!bisaBerikan}
              onClick={() => { putarSuara('takeClose', { volume: 0.8 }); aksi('berikan'); }}
              className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl bg-emerald-500 px-2 font-display text-xs font-extrabold text-white shadow-md transition hover:bg-emerald-400 active:scale-95 disabled:opacity-40 sm:text-sm"
            >
              {bisaBerikan ? <Handshake className="h-3.5 w-3.5 shrink-0" /> : <Lock className="h-3.5 w-3.5 shrink-0" />}
              <span>Berikan</span>
            </button>
          </div>

          {!s.hargaBerubah && (
            <button
              type="button"
              onClick={() => { putarSuara('poof', { volume: 0.65 }); aksi('lewati'); }}
              disabled={sudahLewati}
              className="py-0.5 text-center text-[11px] font-bold text-white/70 underline underline-offset-2 transition hover:text-white disabled:opacity-40"
            >
              {sudahLewati ? 'Menunggu lawan ikut lewati bagian ini…' : 'Lewati bagian ini'}
            </button>
          )}
        </ArenaKartu>
      )}
    </ArenaLayar>
  );
}
