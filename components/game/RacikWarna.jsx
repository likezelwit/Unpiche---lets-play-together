'use client';
// Cocokkan Warna (online): tiru warna target dengan slider; host menghitung persen kemiripan.
import { useEffect, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Pesan } from '@/components/ui';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import PenyetelWarna, { RACIK_AWAL } from '@/components/warna/PenyetelWarna';
import PapanRonde from '@/components/warna/PapanRonde';
import { hslKeHex } from '@/engine/warna.js';
import { putarSuara } from '@/lib/efek';

export default function RacikWarna({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const [hsl, setHsl] = useState(RACIK_AWAL);
  const sudahUbah = useRef(false);
  const hex = hslKeHex(...hsl);

  useEffect(() => { setHsl(RACIK_AWAL); sudahUbah.current = false; }, [s.rondeKe]);
  useEffect(() => {
    if (s.penonton || s.fase !== 'main' || s.sayaKunci || !sudahUbah.current) return;
    const t = setTimeout(() => aksi('racik', { hex }), 500);
    return () => clearTimeout(t);
  }, [hex]); // eslint-disable-line react-hooks/exhaustive-deps

  if (s.fase === 'selesai') {
    return (
      <ArenaLayar tema="lab">
        <Pesan emoji="🎉" judul="Semua ronde selesai!" isi="Cek papan skor di atas." />
      </ArenaLayar>
    );
  }

  if (s.fase === 'hasil') {
    return (
      <ArenaLayar tema="lab">
        <ArenaHUD ikon="🎨" judul={`Hasil Ronde ${s.rondeKe}/${s.total}`} sub={meta?.nama || 'Cocokkan Warna'} />
        <PapanRonde targetHex={s.target} hasil={s.hasil} idSaya={idPemain} />
      </ArenaLayar>
    );
  }

  return (
    <ArenaLayar tema="lab">
      <ArenaHUD
        ikon="🧪"
        judul={meta?.nama || 'Cocokkan Warna'}
        sub={`Ronde ${s.rondeKe}/${s.total} · ${s.sudahKunci}/${s.jumlah} kunci`}
        sisaMs={s.sisaMs}
        totalMs={(s.durasi || 30) * 1000}
        versi={s._n}
      />

      {/* Studio Dual Swatch Comparison */}
      <div className="relative grid min-h-[120px] flex-1 grid-rows-2 overflow-hidden rounded-3xl border border-white/25 shadow-[0_18px_40px_-14px_rgba(0,0,0,0.55)]">
        <div style={{ background: s.target }} className="relative flex items-center justify-center">
          <span className="rounded-full bg-slate-950/65 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-white backdrop-blur-sm">
            Target Warna
          </span>
        </div>
        <div style={{ background: hex }} className="relative flex items-center justify-center border-t border-white/25">
          <span className="rounded-full bg-slate-950/65 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-white backdrop-blur-sm">
            {s.penonton ? 'Mode Menonton' : 'Racikanmu'}
          </span>
        </div>
      </div>

      {(s.sayaKunci || s.penonton) && Array.isArray(s.progresPemain) && s.progresPemain.length > 0 && (
        <div className="no-scrollbar flex shrink-0 items-center gap-2 overflow-x-auto py-0.5">
          {s.progresPemain.map((p) => (
            <div
              key={p.id}
              className="flex shrink-0 items-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-2.5 py-1.5 backdrop-blur-sm"
            >
              <span className="text-base leading-none">{p.avatar}</span>
              <span className="max-w-[70px] truncate text-xs font-extrabold text-white">{p.nama}</span>
              {p.hex && <span className="h-5 w-7 rounded-lg border border-white/30" style={{ background: p.hex }} />}
              <span className="text-[10px] font-black text-white/80">{p.sudah ? '🔒' : '🎨'}</span>
            </div>
          ))}
        </div>
      )}

      {!s.penonton && (
        <ArenaKartu varian="kaca" className="flex shrink-0 flex-col gap-3 !p-3.5">
          <PenyetelWarna hsl={hsl} disabled={s.sayaKunci} onUbah={(b) => { sudahUbah.current = true; setHsl(b); }} />
          <button
            type="button"
            disabled={s.sayaKunci}
            onClick={() => { putarSuara('takeClose', { volume: 0.8 }); aksi('racik', { hex, kunci: true }); }}
            className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#2563EB] px-4 py-2.5 font-display text-base font-extrabold text-white shadow-[0_8px_20px_-4px_rgba(37,99,235,0.55)] transition hover:bg-blue-500 active:scale-[0.97] disabled:bg-emerald-600 disabled:opacity-90"
          >
            <Lock className="h-4 w-4" />
            <span>{s.sayaKunci ? 'Terkunci · Menunggu Lainnya' : 'Kunci Racikan'}</span>
          </button>
        </ArenaKartu>
      )}
    </ArenaLayar>
  );
}
