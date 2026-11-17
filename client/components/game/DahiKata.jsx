'use client';
import { useEffect, useRef, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, BarWaktu, Pesan, Kartu } from '@/components/ui';
import { useSensorMiring } from '@/hooks/useSensorMiring';

export default function DahiKata({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const sayaPenebak = s.penebakId === idPemain;
  const [kilat, setKilat] = useState(null);
  const awal = useRef({ benar: 0, lewat: 0 });

  const { status, mintaIzin } = useSensorMiring({
    aktif: sayaPenebak && s.fase === 'main',
    onBawah: () => aksi('benar'),
    onAtas: () => aksi('lewat'),
  });

  // Kilatan hijau/merah + getar saat benar/lewat (penebak tidak melihat layar, jadi pakai getar & suara dari teman)
  useEffect(() => {
    if (s.benar.length > awal.current.benar) { setKilat('#2EE6A6'); navigator.vibrate?.(80); }
    else if (s.lewat.length > awal.current.lewat) setKilat('#FF5C5C');
    awal.current = { benar: s.benar.length, lewat: s.lewat.length };
    const t = setTimeout(() => setKilat(null), 450);
    return () => clearTimeout(t);
  }, [s.benar.length, s.lewat.length]);

  if (s.fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="🎉" judul="Semua giliran selesai!" /></Layar>;

  if (s.fase === 'bersiap') {
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Giliran {s.giliran} dari {s.total}</p>
        {sayaPenebak ? (
          <>
            <Pesan emoji="🤳" judul="Giliranmu menebak!" isi="Taruh HP di dahi, layar menghadap teman-temanmu. Miringkan ke bawah = benar, ke atas = lewati." />
            <Tombol warna="#1A1033" onClick={async () => { await mintaIzin(); aksi('mulai'); }}>Mulai!</Tombol>
            {status === 'ditolak' && <p className="text-center font-bold">Izin sensor ditolak — pakai tombol di layar.</p>}
          </>
        ) : (
          <Pesan emoji="🗣️" judul={`${s.penebakNama} akan menebak`} isi="Kamu akan melihat katanya. Beri petunjuk TANPA menyebut kata itu!" />
        )}
        <BarWaktu sisaMs={s.sisaMs} totalMs={15000} versi={s._n} />
      </Layar>
    );
  }

  if (s.fase === 'jeda') {
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji="⏰" judul="Waktu habis!" isi={`${s.penebakNama} menjawab benar ${s.benar.length} kata`} />
        <Kartu className="text-center font-bold">{s.benar.length ? s.benar.join(' · ') : 'Belum ada yang benar 😅'}</Kartu>
      </Layar>
    );
  }

  // fase 'main'
  return (
    <Layar warna={kilat ?? meta.warna} className="transition-colors duration-200">
      <BarWaktu sisaMs={s.sisaMs} totalMs={s.durasi * 1000} versi={s._n} />
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <p className="text-lg font-bold">{sayaPenebak ? 'Kamu menebak — jangan lihat layar!' : `Beri petunjuk ke ${s.penebakNama}`}</p>
        <div key={s.kata} className="anim-pop break-words text-6xl font-black leading-tight">{s.kata}</div>
        <p className="text-xl font-black">✅ {s.benar.length} &nbsp; ⏭️ {s.lewat.length}</p>
      </div>
      {sayaPenebak && (
        <div className="grid grid-cols-2 gap-3">
          <Tombol warna="#FF5C5C" onClick={() => aksi('lewat')}>⬆ Lewati</Tombol>
          <Tombol warna="#2EE6A6" terang={false} onClick={() => aksi('benar')}>⬇ Benar</Tombol>
        </div>
      )}
    </Layar>
  );
}
