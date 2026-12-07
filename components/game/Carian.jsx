'use client';
// Layar "Cari Barangnya!" (online): gacha target -> hitung mundur cari -> foto full layar & tunggu yang lain -> cek foto bertahap.
import { useEffect } from 'react';
import { Radar, SkipForward } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Detik, Pesan } from '@/components/ui';
import {
  ArenaHUD,
  ArenaJuriDock,
  ArenaKartu,
  ArenaLayar,
  ArenaPemainStrip,
} from '@/components/game/ArenaKit';
import GachaTeks from '@/components/warna/GachaTeks';
import PengambilFoto from '@/components/warna/PengambilFoto';
import { simpanFotoMemory } from '@/lib/memories';
import { fotoDataUrlSah } from '@/lib/validasi';
import { putarSuara } from '@/lib/efek';

export default function Carian({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const teksTarget = s.target && typeof s.target === 'object' ? s.target.nama.toUpperCase() : s.target;
  const sayaPemilik = s.pemilikId === idPemain;

  useEffect(() => {
    if (s.fase === 'cari') putarSuara('startTimer', { volume: 0.75 });
    else if (s.fase === 'foto') putarSuara('stopTimer', { volume: 0.7 });
    else if (s.fase === 'hasil') putarSuara(s.pemenangId ? 'ding' : 'poof', { volume: 0.75 });
  }, [s.fase, s.rondeKe, s.pemenangId]);

  useEffect(() => {
    if (s.fase === 'periksa' && s.fotoSaatIni && s.pemilikNama) {
      simpanFotoMemory({
        id: `cb_${s.rondeKe}_${s.pemilikId}_${s.indeksFoto}`,
        gameId: 'cari_barang',
        gameNama: meta?.nama || 'Cari Barangnya!',
        pemainNama: s.pemilikNama,
        avatar: '🔎',
        target: teksTarget || '',
        foto: s.fotoSaatIni,
        mode: 'online',
      });
    }
  }, [s.fase, s.rondeKe, s.pemilikId, s.pemilikNama, s.indeksFoto, s.fotoSaatIni, teksTarget, meta?.nama]);

  if (s.fase === 'selesai') {
    return (
      <ArenaLayar tema="radar">
        <Pesan emoji="🎉" judul="Semua ronde selesai!" />
      </ArenaLayar>
    );
  }

  if (s.fase === 'hasil') {
    return (
      <ArenaLayar tema="radar">
        <ArenaHUD ikon="🔎" judul={meta?.nama || 'Cari Barangnya!'} sub={`Ronde ${s.rondeKe} dari ${s.total}`} />
        <div className="flex min-h-0 flex-1 flex-col justify-center gap-3 overflow-y-auto no-scrollbar">
          <ArenaKartu varian="kaca" className="text-center">
            <div className="anim-pop text-5xl">{s.pemenangId ? '🏅' : '⌛'}</div>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-white">
              {s.pemenangId ? `${s.pemenangNama} Sah!` : 'Ronde Selesai'}
            </h2>
            {s.alasan && <p className="mt-1 text-base font-semibold text-white/80">{s.alasan}</p>}
          </ArenaKartu>
          {Array.isArray(s.ringkasanRonde) && s.ringkasanRonde.length > 0 && (
            <ArenaKartu varian="kaca" className="flex shrink-0 flex-col gap-2 !p-4">
              {s.ringkasanRonde.map((r) => (
                <div
                  key={r.id}
                  className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-extrabold sm:text-base ${
                    r.lolos ? 'bg-emerald-500/20 text-emerald-100' : 'bg-white/8 text-white/75'
                  }`}
                >
                  <span className="truncate">{r.nama}</span>
                  <span>{r.lolos ? '✅ Sah (+2)' : '❌ Tidak sah'}</span>
                </div>
              ))}
            </ArenaKartu>
          )}
        </div>
      </ArenaLayar>
    );
  }

  if (s.fase === 'gacha') {
    return (
      <ArenaLayar tema="radar">
        <ArenaHUD ikon="🔎" judul={meta?.nama || 'Cari Barangnya!'} sub={`Ronde ${s.rondeKe} dari ${s.total}`} />
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <GachaTeks
            key={s.rondeKe}
            kandidat={s.kandidat || [teksTarget || 'Target']}
            target={teksTarget || 'Target'}
            onSelesai={() => {}}
          />
        </div>
      </ArenaLayar>
    );
  }

  if (s.fase === 'cari') {
    return (
      <ArenaLayar tema="radar">
        <ArenaHUD
          ikon="🔎"
          judul="Misi Pencarian"
          sub={`Ronde ${s.rondeKe} dari ${s.total}`}
          sisaMs={s.sisaMs}
          totalMs={(s.durasi || 45) * 1000}
          versi={s._n}
        />
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 text-center">
          <div className="relative flex w-full flex-col items-center overflow-hidden rounded-3xl border border-emerald-300/35 bg-gradient-to-b from-emerald-500/25 to-slate-950/60 px-6 py-10 shadow-[0_20px_50px_-14px_rgba(0,0,0,0.5)] backdrop-blur-md">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/20 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-200">
              <Radar className="h-4 w-4 animate-pulse" />
              <span>Cari Secepatnya!</span>
            </span>
            <div key={teksTarget} className="anim-pop mt-4 break-words font-display text-4xl font-extrabold leading-tight text-white sm:text-5xl">
              {teksTarget}
            </div>
            <p className="mt-4 max-w-xs text-sm font-semibold text-white/80">
              Begitu waktu habis, langsung jepret benda yang kamu temukan!
            </p>
          </div>
        </div>
      </ArenaLayar>
    );
  }

  if (s.fase === 'foto') {
    const progresList = Array.isArray(s.progresFoto) ? s.progresFoto : [];
    const statusMap = Object.fromEntries(progresList.map((p) => [p.id, p.sudah ? (p.adaFoto ? '📸' : '⏭️') : '⏳']));
    const selesaiIds = progresList.filter((p) => p.sudah).map((p) => p.id);

    if (s.sayaSudah || s.penonton) {
      return (
        <ArenaLayar tema="radar">
          <ArenaHUD
            ikon="📸"
            judul={s.penonton ? 'Mode Pengamat' : 'Foto Terkirim'}
            sub={`Target: ${teksTarget}`}
            sisaMs={s.sisaMs}
            totalMs={40000}
            versi={s._n}
          />
          <ArenaPemainStrip pemain={progresList} idPemain={idPemain} selesaiIds={selesaiIds} statusMap={statusMap} />
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center">
            <ArenaKartu varian="kaca" className="w-full text-center">
              <div className="anim-pop text-5xl">{s.penonton ? '👁️' : '✅'}</div>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-white">
                {s.penonton ? 'Menonton Pemain Memotret' : 'Fotomu Sudah Masuk!'}
              </h2>
              <p className="mt-1.5 text-base font-semibold text-white/80">
                {s.sudahKirim} dari {s.jumlahAktif} pemain siap. Penilaian juri dimulai setelah semua selesai.
              </p>
            </ArenaKartu>
          </div>
        </ArenaLayar>
      );
    }

    return (
      <div className="h-full w-full overflow-hidden">
        <PengambilFoto
          key={s.rondeKe}
          tanpaBidik
          warnaTarget="#2EE6A6"
          onKirim={(h) => aksi('foto', { foto: h.foto })}
          kirimLabel="Kirim Foto"
          overlayAtas={(
            <div className="rounded-2xl border border-white/25 bg-slate-950/75 px-3.5 py-2 text-right text-white shadow-lg backdrop-blur-md">
              <p className="max-w-[200px] truncate font-display text-sm font-extrabold leading-tight">
                📸 {teksTarget}
              </p>
              <p className="text-xs font-bold tabular-nums text-emerald-300">
                {s.sudahKirim}/{s.jumlahAktif} terkirim · <Detik sisaMs={s.sisaMs} versi={s._n} />d
              </p>
            </div>
          )}
          batas={(
            <button
              type="button"
              onClick={() => { putarSuara('poof', { volume: 0.65 }); aksi('tidak_ketemu'); }}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/15 px-4 py-2.5 text-sm font-extrabold text-white backdrop-blur-md transition hover:bg-white/25 active:scale-95"
            >
              <SkipForward className="h-4 w-4" />
              <span>Tidak Ketemu (Lewati)</span>
            </button>
          )}
        />
      </div>
    );
  }

  // fase 'periksa' — satu per satu foto pemain dicek
  const urlFoto = fotoDataUrlSah(s.fotoSaatIni, 200000);
  return (
    <ArenaLayar tema="radar">
      <ArenaHUD
        ikon="⚖️"
        judul={`Meja Juri · Foto ${s.indeksFoto}/${s.totalFoto}`}
        sub={`Target: ${teksTarget}`}
        sisaMs={s.sisaMs}
        totalMs={15000}
        versi={s._n}
      />

      <ArenaKartu varian="kaca" className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 !p-4 text-center">
        <span className="shrink-0 rounded-full bg-white/15 px-4 py-1 text-sm font-extrabold text-emerald-200">
          📸 Bukti {s.pemilikNama}
        </span>
        {urlFoto && (
          <div className="relative min-h-0 w-full flex-1 overflow-hidden rounded-2xl border border-white/20 bg-slate-950 shadow-inner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={urlFoto} alt={`Foto ${s.pemilikNama}`} className="h-full w-full object-contain" />
          </div>
        )}
      </ArenaKartu>

      {!sayaPemilik && !s.penonton ? (
        <ArenaJuriDock
          suaraSaya={s.suaraSaya}
          onNilai={(sah) => aksi('nilai', { sah })}
          infoSuara={`${s.sudahMenilai} dari ${s.jumlahJuri} juri sudah menilai`}
        />
      ) : (
        <div className="shrink-0 rounded-2xl border border-white/15 bg-white/10 px-4 py-3.5 text-center backdrop-blur-sm">
          <p className="text-base font-extrabold text-white">
            {s.penonton ? 'Menunggu juri menilai foto ini…' : 'Fotomu sedang dinilai teman-teman!'}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-white/75">
            {s.sudahMenilai} dari {s.jumlahJuri} juri sudah menilai
          </p>
        </div>
      )}
    </ArenaLayar>
  );
}
