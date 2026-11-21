'use client';
// Papan poin akhir permainan: podium animasi, +poin permainan ini, dan TOTAL yang terus bertambah tiap "Main lagi".
import { useEffect } from 'react';
import Konfeti from './Konfeti';
import AngkaNaik from './AngkaNaik';
import { nadaMenang, getar } from '@/lib/efek';

const MEDALI = ['🥇', '🥈', '🥉'];

export default function PapanHasil({ papan, idSaya, judul = 'Hasil permainan', ringkasan }) {
  // papan: [{ id, nama, avatar?, skor (poin permainan ini), total (poin kumulatif) }] — urut menurut skor permainan ini, lalu total
  const urut = [...papan].sort((a, b) => b.skor - a.skor || b.total - a.total);
  const tertinggi = urut[0]?.skor ?? 0;
  const adaPoin = papan.some((p) => p.skor !== 0 || p.total !== 0);
  useEffect(() => { nadaMenang(); getar([80, 50, 120]); }, []);
  const podium = urut.slice(0, 3);
  const susun = podium.length === 3 ? [podium[1], podium[0], podium[2]] : podium.length === 2 ? [podium[1], podium[0]] : podium;
  const tinggi = (p) => (p === podium[0] ? 120 : p === podium[1] ? 88 : 64);
  return (
    <div className="flex flex-col gap-4">
      {adaPoin && <Konfeti />}
      <div className="text-center">
        <div className="anim-pop text-6xl">🏆</div>
        <h1 className="text-4xl font-black leading-tight">{judul}</h1>
        {ringkasan && <p className="mt-1 text-lg font-bold">{ringkasan}</p>}
      </div>

      {adaPoin && urut.length >= 2 && (
        <div className="flex items-end justify-center gap-2 pt-2" aria-label="Podium">
          {susun.map((p) => {
            const rank = urut.indexOf(p);
            return (
              <div key={p.id} className="flex w-[30%] flex-col items-center">
                <span className="text-3xl">{p.avatar ?? ''}</span>
                <span className="w-full truncate text-center text-sm font-black">{p.nama}</span>
                <div className="anim-tumbuh mt-1 flex w-full flex-col items-center justify-start rounded-t-xl border-4 border-b-0 border-[#1A1033] pt-1" style={{ height: tinggi(p), background: rank === 0 ? '#FFE14D' : rank === 1 ? '#E8EEF2' : '#F0B27A', animationDelay: `${(2 - rank) * 220}ms` }}>
                  <span className="text-2xl">{MEDALI[rank]}</span>
                  <span className="text-xl font-black tabular-nums">+{p.skor}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex flex-col gap-1.5 rounded-2xl border-4 border-[#1A1033] bg-[#FFF8E7] p-3 shadow-[5px_5px_0_#1A1033]">
        <div className="flex px-3 text-xs font-black uppercase tracking-wide opacity-65"><span className="flex-1">Pemain</span><span className="w-14 text-right">Ronde</span><span className="w-14 text-right">Total</span></div>
        {urut.map((p, i) => (
          <div key={p.id} className={`anim-naik flex items-center gap-2 rounded-xl border-2 border-[#1A1033] px-3 py-2 ${p.skor === tertinggi && tertinggi > 0 ? 'bg-[#FFE14D]' : p.id === idSaya ? 'bg-[#DDF7EE]' : 'bg-white'}`} style={{ animationDelay: `${300 + i * 90}ms` }}>
            <span className="w-7 text-lg font-black tabular-nums">{MEDALI[i] ?? `${i + 1}.`}</span>
            <span className="flex-1 truncate text-sm font-black sm:text-base">{p.avatar ? `${p.avatar} ` : ''}{p.nama}{p.id === idSaya ? ' (kamu)' : ''}{p.skor === tertinggi && tertinggi > 0 ? ' 👑' : ''}</span>
            <span className="w-14 text-right text-base font-black tabular-nums text-[#1B8F63] sm:text-lg">+<AngkaNaik ke={p.skor} tunda={500 + i * 90} /></span>
            <span className="w-14 text-right text-xl font-black tabular-nums sm:text-2xl"><AngkaNaik dari={Math.max(0, p.total - p.skor)} ke={p.total} tunda={700 + i * 90} /></span>
          </div>
        ))}
      </div>
    </div>
  );
}
