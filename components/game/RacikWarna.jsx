'use client';
// Racik Warna (online): tiru warna target dengan slider; host menghitung persen kemiripan.
import { useEffect, useRef, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Kartu, Layar, Tombol, BarWaktu, Pesan } from '@/components/ui';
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

  if (s.fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="🎉" judul="Semua ronde selesai!" isi="Cek papan skor di atas." /></Layar>;
  if (s.fase === 'hasil') return <Layar warna={meta.warna}><PapanRonde targetHex={s.target} hasil={s.hasil} idSaya={idPemain} /></Layar>;

  return (
    <Layar warna={meta.warna}>
      <p className="font-bold">Ronde {s.rondeKe} dari {s.total} · {s.sudahKunci}/{s.jumlah} sudah kunci</p>
      <BarWaktu sisaMs={s.sisaMs} totalMs={null} versi={s._n} />
      <div className="grid flex-1 grid-rows-2 overflow-hidden rounded-2xl border-4 border-[#1A1033]">
        <div style={{ background: s.target }} className="grid place-items-center text-sm font-black text-white mix-blend-normal"><span className="rounded-lg bg-[#1A1033]/70 px-2 py-1">TARGET</span></div>
        <div style={{ background: hex }} className="grid place-items-center text-sm font-black text-white"><span className="rounded-lg bg-[#1A1033]/70 px-2 py-1">{s.penonton ? 'MODE MENONTON' : 'RACIKANMU'}</span></div>
      </div>

      {(s.sayaKunci || s.penonton) && Array.isArray(s.progresPemain) && s.progresPemain.length > 0 && (
        <Kartu className="flex flex-col gap-1.5 !p-3">
          <p className="text-xs font-black uppercase opacity-70">👁️ Progres Pemain Lain</p>
          {s.progresPemain.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-2 text-xs font-bold">
              <span className="truncate">{p.avatar} {p.nama}</span>
              <div className="flex items-center gap-2">
                {p.hex && <span className="h-5 w-8 rounded border-2 border-[#1A1033]" style={{ background: p.hex }} />}
                <span className="font-black">{p.sudah ? '🔒 Terkunci' : '🎨 Meracik…'}</span>
              </div>
            </div>
          ))}
        </Kartu>
      )}

      {!s.penonton && (
        <>
          <PenyetelWarna hsl={hsl} disabled={s.sayaKunci} onUbah={(b) => { sudahUbah.current = true; setHsl(b); }} />
          <Tombol tanpaSuara warna="#1A1033" disabled={s.sayaKunci} onClick={() => { putarSuara('takeClose', { volume: 0.8 }); aksi('racik', { hex, kunci: true }); }}>
            {s.sayaKunci ? 'Terkunci ✔ menunggu yang lain' : '🔒 Kunci jawaban'}
          </Tombol>
        </>
      )}
    </Layar>
  );
}

