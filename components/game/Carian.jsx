'use client';
// Layar "Cari Barangnya!" (online): gacha target -> hitung mundur cari -> foto barangnya & tunggu yang lain -> cek foto bertahap (Foto X -> Sah / Tidak).
import { useEffect } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, BarWaktu, Pesan, Kartu, TombolJuri } from '@/components/ui';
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

  if (s.fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="🎉" judul="Semua ronde selesai!" /></Layar>;

  if (s.fase === 'hasil') {
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji={s.pemenangId ? '🏅' : '⌛'} judul={s.pemenangId ? `${s.pemenangNama} sah!` : 'Ronde selesai'} isi={s.alasan} />
        {Array.isArray(s.ringkasanRonde) && s.ringkasanRonde.length > 0 && (
          <Kartu className="flex flex-col gap-2">
            {s.ringkasanRonde.map((r) => (
              <div key={r.id} className="flex items-center justify-between text-sm font-black">
                <span>{r.nama}</span>
                <span>{r.lolos ? '✅ Sah (+2)' : '❌ Tidak sah'}</span>
              </div>
            ))}
          </Kartu>
        )}
      </Layar>
    );
  }

  if (s.fase === 'gacha') {
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Ronde {s.rondeKe} dari {s.total}</p>
        <GachaTeks key={s.rondeKe} kandidat={s.kandidat || [teksTarget || 'Target']} target={teksTarget || 'Target'} warna={meta.warna} onSelesai={() => {}} />
        <p className="text-center text-lg font-bold">🎰 Mengundi target… siap-siap mencari!</p>
      </Layar>
    );
  }

  if (s.fase === 'cari') {
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Ronde {s.rondeKe} dari {s.total}</p>
        <BarWaktu sisaMs={s.sisaMs} totalMs={(s.durasi || 45) * 1000} versi={s._n} />
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-lg font-black">Cari secepatnya!</p>
          <div key={teksTarget} className="anim-pop text-4xl font-black leading-tight sm:text-5xl">{teksTarget}</div>
          <p className="text-sm font-bold opacity-80">Setelah waktu habis, langsung foto barang yang kamu temukan!</p>
        </div>
      </Layar>
    );
  }

  if (s.fase === 'foto') {
    if (s.sayaSudah || s.penonton) {
      return (
        <Layar warna={meta.warna}>
          <BarWaktu sisaMs={s.sisaMs} totalMs={40000} versi={s._n} />
          <Pesan
            emoji={s.penonton ? '👁️' : '📸'}
            judul={s.penonton ? 'Menonton pemain memotret' : 'Foto terkirim!'}
            isi={`Tunggu pemain lain (${s.sudahKirim}/${s.jumlahAktif}). Setelah semua siap, foto akan dicek satu per satu!`}
          />
          {Array.isArray(s.progresFoto) && s.progresFoto.length > 0 && (
            <Kartu className="flex flex-col gap-2">
              {s.progresFoto.map((p) => (
                <div key={p.id} className="flex items-center justify-between text-sm font-black">
                  <span>{p.avatar} {p.nama}</span>
                  <span>{p.sudah ? (p.adaFoto ? '📸 Siap dicek' : '🚫 Lewat') : '⏳ Memotret…'}</span>
                </div>
              ))}
            </Kartu>
          )}
        </Layar>
      );
    }
    return (
      <Layar warna={meta.warna}>
        <BarWaktu sisaMs={s.sisaMs} totalMs={40000} versi={s._n} />
        <p className="rounded-xl border-2 border-[#1A1033] bg-white px-3 py-1.5 text-center text-sm font-black">
          📸 Foto: {teksTarget} ({s.sudahKirim}/{s.jumlahAktif})
        </p>
        <PengambilFoto key={s.rondeKe} tanpaBidik onKirim={(h) => aksi('foto', { foto: h.foto })} kirimLabel="Kirim foto 📸" />
        <Tombol kecil tanpaSuara warna="#FFFFFF" terang={false} onClick={() => { putarSuara('poof', { volume: 0.65 }); aksi('tidak_ketemu'); }}>🚫 Tidak ketemu</Tombol>
      </Layar>
    );
  }

  // fase 'periksa' — satu per satu foto pemain dicek
  return (
    <Layar warna={meta.warna}>
      <BarWaktu sisaMs={s.sisaMs} totalMs={15000} versi={s._n} />
      <div className="flex items-center justify-between gap-2 text-xs font-black">
        <span className="rounded-xl border-2 border-[#1A1033] bg-white px-3 py-1">Foto {s.indeksFoto} / {s.totalFoto}</span>
        <span>Target: {teksTarget}</span>
      </div>
      <Kartu className="flex flex-col gap-3 text-center">
        <h2 className="text-2xl font-black">📸 Foto {s.pemilikNama}</h2>
        {fotoDataUrlSah(s.fotoSaatIni, 200000) && (
          <div className="mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-2xl border-4 border-[#1A1033] bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={fotoDataUrlSah(s.fotoSaatIni, 200000)} alt={`Foto ${s.pemilikNama}`} className="h-full w-full object-contain" />
          </div>
        )}
      </Kartu>
      {!sayaPemilik && !s.penonton ? (
        <TombolJuri suaraSaya={s.suaraSaya} onNilai={(sah) => aksi('nilai', { sah })} />
      ) : (
        <p className="text-center font-black">
          {s.penonton ? 'Menunggu juri menilai foto ini…' : 'Fotomu sedang diperiksa teman-teman!'}
        </p>
      )}
      <p className="text-center text-sm font-bold">{s.sudahMenilai} dari {s.jumlahJuri} juri sudah menilai</p>
    </Layar>
  );
}

