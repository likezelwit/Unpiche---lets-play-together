'use client';
// Cocokkan Warna (online): 3-2-1 → gacha warna → foto (warna target turun seiring waktu) → sistem mengecek → hasil.
import { useEffect } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Kartu, Layar, Pesan, Detik } from '@/components/ui';
import PengambilFoto from '@/components/warna/PengambilFoto';
import PapanRonde from '@/components/warna/PapanRonde';
import Gacha from '@/components/warna/Gacha';
import TangkiWarna from '@/components/warna/TangkiWarna';
import Mengecek from '@/components/warna/Mengecek';
import { putarSuara, getar } from '@/lib/efek';
import { simpanFotoMemory } from '@/lib/memories';

export default function CocokkanWarna({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const warnaLatar = s.warnaPalet ?? meta.warna;
  const detik = Math.ceil(s.sisaMs / 1000);
  useEffect(() => {
    if (s.fase === 'hitung' && detik > 0) {
      putarSuara(detik >= 3 ? 'tick' : detik === 2 ? 'tick2' : 'tick3', { volume: 0.75 });
      getar(25);
    }
  }, [detik, s.fase, s.rondeKe]);

  useEffect(() => {
    if (s.fase === 'foto') putarSuara('startTimer', { volume: 0.7 });
  }, [s.fase, s.rondeKe]);

  useEffect(() => {
    if (s.fase !== 'hasil' || !Array.isArray(s.hasil)) return;
    s.hasil.forEach((h) => {
      if (h.foto) {
        simpanFotoMemory({
          id: `cw_${s.rondeKe}_${h.id}_${s.target?.hex || ''}`,
          gameId: 'cocokkan_warna',
          gameNama: meta?.nama || 'Cocokkan Warna',
          pemainNama: h.nama,
          avatar: '📸',
          target: s.target?.nama?.toUpperCase() || '',
          foto: h.foto,
          hex: h.hex,
          nilai: `${h.pct}%`,
          mode: 'online',
        });
      }
    });
  }, [s.fase, s.rondeKe, s.hasil, s.target, meta?.nama]);

  if (s.fase === 'selesai') return <Layar warna={warnaLatar}><Pesan emoji="🎉" judul="Semua ronde selesai!" isi="Papan poin muncul sebentar lagi." /></Layar>;

  if (s.fase === 'hitung') {
    return (
      <Layar warna={warnaLatar}>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-2xl font-black">Ronde {s.rondeKe} dari {s.total}</p>
          <div key={detik} className="anim-pop text-[10rem] font-black leading-none [text-shadow:0_8px_0_#1A1033]"><Detik sisaMs={s.sisaMs} versi={s._n} /></div>
          <p className="text-xl font-bold">Siap-siap, sistem akan mengacak warna!</p>
        </div>
      </Layar>
    );
  }
  if (s.fase === 'gacha') return <Layar warna={warnaLatar}><p className="font-bold">Ronde {s.rondeKe} dari {s.total}</p><Gacha key={s.rondeKe} palet={s.palet} target={s.target} /></Layar>;
  if (s.fase === 'cek') return <Layar warna={warnaLatar}><Mengecek hex={s.target.hex} /></Layar>;
  if (s.fase === 'hasil') return <Layar warna={warnaLatar}><PapanRonde targetHex={s.target.hex} targetNama={s.target.nama} hasil={s.hasil} idSaya={idPemain} /></Layar>;

  const tangki = <TangkiWarna target={s.target} sisaMs={s.sisaMs} totalMs={s.durasi * 1000} versi={s._n} />;
  if (s.sayaSudah || s.penonton) {
    return (
      <Layar warna={warnaLatar}>
        {tangki}
        <Pesan
          emoji={s.penonton ? '👁️' : '📨'}
          judul={s.penonton ? 'Menonton pemain lain' : 'Fotomu terkirim!'}
          isi={`${s.sudahKirim} dari ${s.jumlah} pemain sudah kirim. Hasil muncul setelah semua selesai & dicek.`}
        />
        {Array.isArray(s.progresPemain) && s.progresPemain.length > 0 && (
          <Kartu className="flex flex-col gap-2">
            <p className="text-xs font-black uppercase opacity-70">Progres Pemain</p>
            {s.progresPemain.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 text-sm font-bold">
                <span className="truncate">{p.avatar} {p.nama}</span>
                <div className="flex items-center gap-2">
                  {p.hex && <span className="h-5 w-8 rounded border-2 border-[#1A1033]" style={{ background: p.hex }} />}
                  <span className="text-xs font-black">{p.sudah ? '✔ Sudah' : '📷 Mencari…'}</span>
                </div>
              </div>
            ))}
          </Kartu>
        )}
      </Layar>
    );
  }
  return (
    <Layar warna={warnaLatar}>
      {tangki}
      <p className="font-bold">Ronde {s.rondeKe} dari {s.total} · {s.sudahKirim}/{s.jumlah} sudah kirim</p>
      <PengambilFoto key={s.rondeKe} onKirim={(h) => aksi('foto', { hex: h.hex, foto: h.foto })} warnaTarget={s.target?.hex} />
    </Layar>
  );
}

