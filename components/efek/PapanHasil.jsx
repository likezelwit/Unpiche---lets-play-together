'use client';
// Papan poin akhir permainan: podium animasi modern, +poin permainan ini, & foto pemenang ke Card Memories.
import { useEffect, useState } from 'react';
import { Camera, Check, X } from 'lucide-react';
import Konfeti from './Konfeti';
import AngkaNaik from './AngkaNaik';
import PengambilFoto from '@/components/warna/PengambilFoto';
import { simpanFotoMemory } from '@/lib/memories';
import { nadaMenang, getar, putarSuara } from '@/lib/efek';
import { usePengaturan } from '@/hooks/useIzin';

const MEDALI = ['🥇', '🥈', '🥉'];

export default function PapanHasil({ papan, idSaya, judul = 'Hasil permainan', ringkasan, namaGame, modeGame = 'offline' }) {
  const pengaturan = usePengaturan();
  const urut = [...papan].sort((a, b) => b.skor - a.skor || b.total - a.total);
  const tertinggi = urut[0]?.skor ?? 0;
  const adaPoin = papan.some((p) => p.skor !== 0 || p.total !== 0);
  const juaraUtama = urut[0] || null;
  const paraJuara = tertinggi > 0 ? urut.filter((p) => p.skor === tertinggi) : (juaraUtama ? [juaraUtama] : []);
  const namaParaJuara = paraJuara.map((p) => p.nama || 'Juara').join(' & ') || 'Juara';

  const [bukaKamera, setBukaKamera] = useState(false);
  const [tersimpan, setTersimpan] = useState(false);

  useEffect(() => {
    nadaMenang();
    getar([80, 50, 120], 'impactHeavy');
  }, []);

  const podium = urut.slice(0, 3);
  const susun = podium.length === 3 ? [podium[1], podium[0], podium[2]] : podium.length === 2 ? [podium[1], podium[0]] : podium;
  const tinggi = (p) => (p === podium[0] ? 96 : p === podium[1] ? 72 : 56);

  function simpanJuara(data) {
    if (!data?.foto) return;
    const namaGameBersih = namaGame || judul.replace(/^Hasil\s+/i, '').trim() || 'Pesta UnpicHe';
    simpanFotoMemory({
      gameId: 'pemenang',
      gameNama: namaGameBersih,
      pemainNama: namaParaJuara,
      avatar: juaraUtama?.avatar || '🏆',
      target: `Juara ${namaGameBersih}`,
      foto: data.foto,
      nilai: tertinggi > 0 ? `+${tertinggi} poin` : '🏆 Juara',
      border: 'emas',
      mode: modeGame,
    });
    getar([30, 30, 60], 'impactMedium');
    putarSuara('score100', { volume: 0.75 });
    setTersimpan(true);
    setBukaKamera(false);
  }

  return (
    <div className="flex flex-col gap-3">
      {adaPoin && pengaturan.efekVisualAktif !== false && <Konfeti />}
      <div className="text-center">
        <div className="anim-pop text-4xl sm:text-5xl">🏆</div>
        <h1 className="font-display mt-0.5 text-2xl font-extrabold leading-tight sm:text-3xl">{judul}</h1>
        {ringkasan && <p className="mt-0.5 text-sm font-bold opacity-85 sm:text-base">{ringkasan}</p>}
      </div>

      {adaPoin && urut.length >= 2 && (
        <div className="flex items-end justify-center gap-2.5 pt-2" aria-label="Podium">
          {susun.map((p) => {
            const rank = urut.indexOf(p);
            const grad = rank === 0
              ? 'linear-gradient(180deg, #FBBF24, #F59E0B)'
              : rank === 1
                ? 'linear-gradient(180deg, #F1F5F9, #CBD5E1)'
                : 'linear-gradient(180deg, #FDBA74, #EA580C)';
            return (
              <div key={p.id} className="flex w-[30%] flex-col items-center">
                <span className="text-3xl">{p.avatar ?? ''}</span>
                <span className="w-full truncate text-center text-xs font-extrabold sm:text-sm">{p.nama}</span>
                <div
                  className="anim-tumbuh mt-1 flex w-full flex-col items-center justify-start rounded-t-2xl border border-white/40 pt-2 text-slate-900 shadow-lg"
                  style={{ height: tinggi(p), background: grad, animationDelay: `${(2 - rank) * 200}ms` }}
                >
                  <span className="text-2xl">{MEDALI[rank]}</span>
                  <span className="text-lg font-extrabold tabular-nums">+{p.skor}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {juaraUtama && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              getar(15, 'impactLight');
              putarSuara('cassetteOpen', { volume: 0.7 });
              setBukaKamera(true);
            }}
            className={`inline-flex min-h-[46px] items-center gap-2 rounded-2xl px-4 py-2 text-xs font-extrabold shadow-md transition active:scale-95 sm:text-sm ${
              tersimpan ? 'bg-emerald-500 text-white' : 'bg-white text-[#2563EB]'
            }`}
          >
            {tersimpan ? <Check className="h-4 w-4 shrink-0" /> : <Camera className="h-4 w-4 shrink-0" />}
            <span>{tersimpan ? 'Tersimpan di Card Memories!' : 'Foto Pemenang ke Memories'}</span>
          </button>
        </div>
      )}

      <div className="flex flex-col gap-1.5 rounded-3xl border border-slate-200/80 bg-white p-3.5 text-slate-900 shadow-lg">
        <div className="flex px-3 pb-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
          <span className="flex-1">Pemain</span>
          <span className="w-14 text-right">Ronde</span>
          <span className="w-14 text-right">Total</span>
        </div>
        {urut.map((p, i) => (
          <div
            key={p.id}
            className={`anim-naik flex items-center gap-2 rounded-2xl px-3 py-2.5 ${
              p.skor === tertinggi && tertinggi > 0
                ? 'bg-amber-50 ring-1 ring-amber-200'
                : p.id === idSaya
                  ? 'bg-blue-50 ring-1 ring-blue-200'
                  : 'bg-slate-50'
            }`}
            style={{ animationDelay: `${260 + i * 80}ms` }}
          >
            <span className="w-7 text-base font-extrabold tabular-nums">{MEDALI[i] ?? `${i + 1}.`}</span>
            <span className="flex-1 truncate text-sm font-extrabold">
              {p.avatar ? `${p.avatar} ` : ''}{p.nama}{p.id === idSaya ? ' (kamu)' : ''}{p.skor === tertinggi && tertinggi > 0 ? ' 👑' : ''}
            </span>
            <span className="w-14 text-right text-sm font-extrabold tabular-nums text-emerald-600 sm:text-base">
              +<AngkaNaik ke={p.skor} tunda={450 + i * 80} />
            </span>
            <span className="w-14 text-right text-lg font-extrabold tabular-nums text-slate-900 sm:text-xl">
              <AngkaNaik dari={Math.max(0, p.total - p.skor)} ke={p.total} tunda={650 + i * 80} />
            </span>
          </div>
        ))}
      </div>

      {bukaKamera && (
        <div
          className="fixed inset-0 z-[118] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Foto pemenang ke Card Memories"
          onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setBukaKamera(false); }}
        >
          <div
            className="anim-pop flex max-h-[92dvh] w-full max-w-md flex-col gap-3 overflow-y-auto rounded-3xl border border-slate-200 bg-white p-4 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-display truncate text-lg font-extrabold">🏆 Foto Pemenang!</p>
                <p className="truncate text-xs font-semibold text-slate-500">Abadikan selebrasi {namaParaJuara}</p>
              </div>
              <button
                type="button"
                onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setBukaKamera(false); }}
                aria-label="Tutup kamera pemenang"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-rose-500 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <PengambilFoto
              tanpaBidik
              warnaTarget="#FBBF24"
              kirimLabel="Simpan Foto Juara 🏆"
              onKirim={simpanJuara}
            />
          </div>
        </div>
      )}
    </div>
  );
}
