'use client';
// Berburu Warna (online): 3-2-1 → gacha warna layar penuh → warna turun penuh layar + timer tengah →
// setelah 10 detik tombol "Semua Sudah Ada · Lanjut Foto" muncul → foto full layar → sistem mengecek → hasil.
import { useEffect, useState } from 'react';
import { Camera } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { useSisaMs } from '@/hooks/useSisaMs';
import { Pesan, Detik } from '@/components/ui';
import {
  ArenaHUD,
  ArenaKartu,
  ArenaLayar,
  ArenaPemainStrip,
} from '@/components/game/ArenaKit';
import PengambilFoto from '@/components/warna/PengambilFoto';
import PapanRonde from '@/components/warna/PapanRonde';
import Gacha from '@/components/warna/Gacha';
import TangkiWarna from '@/components/warna/TangkiWarna';
import Mengecek from '@/components/warna/Mengecek';
import { putarSuara, getar } from '@/lib/efek';
import { simpanFotoMemory } from '@/lib/memories';

export default function CocokkanWarna({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const [bukaKamera, setBukaKamera] = useState(false);
  const sisaLive = useSisaMs(s.sisaMs, s._n);
  const detik = Math.ceil(sisaLive / 1000);
  const durasiMs = (Number(s.durasi) || 45) * 1000;
  const berlaluMs = Math.max(0, durasiMs - sisaLive);
  const tungguFotoDetik = Math.max(0, Math.ceil((10000 - berlaluMs) / 1000));
  const bisaLanjutFoto = s.fase === 'foto' && berlaluMs >= 10000;

  useEffect(() => {
    setBukaKamera(false);
  }, [s.rondeKe, s.fase]);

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
          gameNama: meta?.nama || 'Berburu Warna',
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

  if (s.fase === 'selesai') {
    return (
      <ArenaLayar tema="lab">
        <Pesan emoji="🎉" judul="Semua ronde selesai!" isi="Papan poin muncul sebentar lagi." />
      </ArenaLayar>
    );
  }

  if (s.fase === 'hitung') {
    return (
      <ArenaLayar tema="lab">
        <ArenaHUD ikon="🎨" judul={meta?.nama || 'Berburu Warna'} sub={`Ronde ${s.rondeKe} dari ${s.total}`} />
        <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
          <div className="grid h-48 w-48 place-items-center rounded-full border-4 border-sky-400/50 bg-sky-500/15 shadow-[0_0_55px_rgba(56,189,248,0.35)]">
            <div key={detik} className="anim-pop font-display text-8xl font-black leading-none text-white">
              <Detik sisaMs={s.sisaMs} versi={s._n} />
            </div>
          </div>
          <p className="text-lg font-extrabold text-white/90">Siap-siap, layar akan mengacak warna target!</p>
        </div>
      </ArenaLayar>
    );
  }

  if (s.fase === 'gacha') {
    return (
      <div className="h-full w-full overflow-hidden">
        <Gacha
          key={s.rondeKe}
          palet={s.palet}
          target={s.target}
          sub={`Ronde ${s.rondeKe}/${s.total}`}
        />
      </div>
    );
  }

  if (s.fase === 'cek') {
    return (
      <ArenaLayar tema="lab">
        <ArenaHUD ikon="🔬" judul="Laboratorium Warna" sub={`Ronde ${s.rondeKe} dari ${s.total}`} />
        <Mengecek hex={s.target.hex} />
      </ArenaLayar>
    );
  }

  if (s.fase === 'hasil') {
    return (
      <ArenaLayar tema="lab">
        <ArenaHUD ikon="🏆" judul={`Hasil Ronde ${s.rondeKe}/${s.total}`} sub={meta?.nama || 'Berburu Warna'} />
        <PapanRonde targetHex={s.target.hex} targetNama={s.target.nama} hasil={s.hasil} idSaya={idPemain} />
      </ArenaLayar>
    );
  }

  if (s.sayaSudah || s.penonton) {
    const progresList = Array.isArray(s.progresPemain) ? s.progresPemain : [];
    const selesaiIds = progresList.filter((p) => p.sudah).map((p) => p.id);
    return (
      <ArenaLayar tema="lab">
        <ArenaHUD
          ikon="🎨"
          judul={`Ronde ${s.rondeKe}/${s.total}`}
          sub={`${s.sudahKirim}/${s.jumlah} terkirim`}
          sisaMs={s.sisaMs}
          totalMs={durasiMs}
          versi={s._n}
        />
        <TangkiWarna target={s.target} sisaMs={s.sisaMs} totalMs={durasiMs} versi={s._n} tinggi={100} />
        <ArenaPemainStrip pemain={progresList} idPemain={idPemain} selesaiIds={selesaiIds} />
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
          <ArenaKartu varian="kaca" className="w-full text-center">
            <div className="anim-pop text-5xl">{s.penonton ? '👁️' : '📨'}</div>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-white">
              {s.penonton ? 'Menonton Pemain Lain' : 'Fotomu Terkirim!'}
            </h2>
            <p className="mt-1.5 text-base font-semibold text-white/80">
              {s.sudahKirim} dari {s.jumlah} pemain sudah kirim. Menunggu pemindaian serentak…
            </p>
          </ArenaKartu>
        </div>
      </ArenaLayar>
    );
  }

  if (!bukaKamera) {
    return (
      <TangkiWarna
        fullScreen
        target={s.target}
        sisaMs={s.sisaMs}
        totalMs={durasiMs}
        versi={s._n}
        sub={`Ronde ${s.rondeKe}/${s.total} · ${s.sudahKirim}/${s.jumlah} foto`}
      >
        {bisaLanjutFoto ? (
          <button
            type="button"
            onClick={() => {
              getar(20, 'impactMedium');
              putarSuara('camera', { volume: 0.55 });
              setBukaKamera(true);
            }}
            className="inline-flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-2xl bg-amber-400 px-6 py-3.5 font-display text-lg font-extrabold text-slate-950 shadow-2xl transition hover:bg-amber-300 active:scale-[0.97]"
          >
            <Camera className="h-6 w-6" />
            <span>Semua Sudah Ada · Lanjut Foto</span>
          </button>
        ) : (
          <div className="rounded-2xl border border-white/25 bg-slate-950/65 px-5 py-3.5 text-center backdrop-blur-md">
            <p className="text-sm font-extrabold text-white">
              🔎 Berburu warna sekarang! Tombol Lanjut Foto terbuka dalam{' '}
              <span className="tabular-nums text-amber-300">{tungguFotoDetik}d</span>
            </p>
          </div>
        )}
      </TangkiWarna>
    );
  }

  return (
    <div className="h-full w-full overflow-hidden">
      <PengambilFoto
        key={s.rondeKe}
        onKirim={(h) => aksi('foto', { hex: h.hex, foto: h.foto })}
        warnaTarget={s.target?.hex}
        overlayAtas={(
          <div className="flex items-center gap-2.5 rounded-2xl border border-white/20 bg-slate-950/75 px-3.5 py-2 text-white shadow-lg backdrop-blur-md">
            <span className="h-7 w-7 shrink-0 rounded-lg border border-white/40" style={{ background: s.target?.hex }} />
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-extrabold leading-tight">
                {s.target?.nama?.toUpperCase()}
              </p>
              <p className="text-xs font-bold tabular-nums text-amber-300">
                Ronde {s.rondeKe}/{s.total} · {detik}d
              </p>
            </div>
          </div>
        )}
      />
    </div>
  );
}
