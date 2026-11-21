'use client';
import { useEffect, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, BarWaktu, Pesan, Kartu, TombolJuri } from '@/components/ui';
import { putarSuara } from '@/lib/efek';

export default function SebutTiga({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const [hitung, setHitung] = useState(0);
  const sayaGiliran = s.pemainId === idPemain;
  const n = Math.max(1, Number(s.sebutan) || 3);
  const kategori = String(s.kategori || '').replace(/^sebut\s+\d+/i, `Sebut ${n}`);

  useEffect(() => { setHitung(0); }, [s.giliran, s.fase]);

  useEffect(() => {
    if (s.fase === 'main') putarSuara('startTimer', { volume: 0.75 });
    else if (s.fase === 'periksa') putarSuara('stopTimer', { volume: 0.7 });
    else if (s.fase === 'hasil') putarSuara(s.lolos ? 'ding' : 'fart', { volume: 0.8 });
  }, [s.fase, s.giliran, s.lolos]);

  if (s.fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="🎉" judul="Semua giliran selesai!" /></Layar>;

  if (s.fase === 'hasil') {
    return <Layar warna={meta.warna}><Pesan emoji={s.lolos ? '✅' : '❌'} judul={s.lolos ? `${s.pemainNama} berhasil! +1` : `${s.pemainNama} gagal`} /></Layar>;
  }

  return (
    <Layar warna={meta.warna}>
      <p className="font-bold">Giliran {s.giliran} dari {s.total}</p>
      <Kartu key={kategori} className="anim-pop text-center"><p className="text-3xl font-black leading-tight">{kategori}</p></Kartu>

      {s.fase === 'bersiap' && (
        <>
          <BarWaktu sisaMs={s.sisaMs} totalMs={10000} versi={s._n} />
          {sayaGiliran ? (
            <>
              <Pesan emoji="🗣️" judul="Siap-siap!" isi={`Kamu punya ${s.durasi} detik untuk menyebut ${n} jawaban dengan suara lantang.`} />
              <Tombol warna="#1A1033" onClick={() => aksi('mulai')}>Mulai!</Tombol>
            </>
          ) : (
            <Pesan emoji="👂" judul={`${s.pemainNama} akan menjawab`} isi={`Hitung ${n} jawabannya, jadilah juri yang adil.`} />
          )}
        </>
      )}

      {s.fase === 'main' && (
        <>
          <BarWaktu sisaMs={s.sisaMs} totalMs={s.durasi * 1000} versi={s._n} />
          {sayaGiliran ? (
            <>
              <Pesan emoji="📣" judul={`Sebut ${n} jawaban sekarang!`} anim={false} />
              <button
                type="button"
                onClick={() => { putarSuara('plus', { volume: 0.65 }); setHitung((c) => Math.min(n, c + 1)); }}
                className="mx-auto rounded-2xl border-4 border-[#1A1033] bg-white px-6 py-3 text-2xl font-black tabular-nums shadow-[4px_4px_0_#1A1033] active:translate-y-[2px]"
              >
                ✋ Hitung: {hitung} / {n}
              </button>
              <Tombol tanpaSuara warna="#1A1033" onClick={() => { putarSuara('whistle', { volume: 0.7 }); aksi('sudah'); }}>Sudah {n}! ✋</Tombol>
            </>
          ) : (
            <Pesan emoji="⏱️" judul={`${s.pemainNama} sedang menyebut…`} isi={`Hitung: harus ${n} jawaban yang sesuai kategori.`} anim={false} />
          )}
        </>
      )}

      {s.fase === 'periksa' && (
        <>
          <BarWaktu sisaMs={s.sisaMs} totalMs={12000} versi={s._n} />
          {sayaGiliran ? (
            <Pesan emoji="🧑‍⚖️" judul="Juri sedang menilai…" />
          ) : (
            <>
              <Pesan emoji="🧑‍⚖️" judul={`Apakah ${s.pemainNama} berhasil?`} isi={`${n} jawaban benar & sesuai kategori?`} anim={false} />
              <TombolJuri suaraSaya={s.suaraSaya} onNilai={(sah) => aksi('nilai', { sah })} />
            </>
          )}
          <p className="text-center font-bold">{s.sudahMenilai} dari {s.jumlahJuri} juri sudah menilai</p>
        </>
      )}
    </Layar>
  );
}
