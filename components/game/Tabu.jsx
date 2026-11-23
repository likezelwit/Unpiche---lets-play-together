'use client';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, BarWaktu, Pesan, Kartu } from '@/components/ui';
import { getar } from '@/lib/efek';

export default function Tabu({ s, meta }) {
  const { aksi } = usePermainan();
  if (s.fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="🎉" judul="Semua giliran selesai!" /></Layar>;

  if (s.fase === 'bersiap') {
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Giliran {s.giliran} dari {s.total}</p>
        {s.peran === 'pemberi' && (<>
          <Pesan emoji="🗣️" judul="Kamu pemberi petunjuk!" isi="Jelaskan kata tanpa menyebut kata terlarang. Tim lawan akan menekan TABU kalau kamu salah." />
          <Tombol warna="#1A1033" onClick={() => aksi('mulai')}>Mulai!</Tombol>
        </>)}
        {s.peran === 'penebak' && <Pesan emoji="👂" judul={`Dengarkan ${s.giverNama}`} isi="Tebak kata dari petunjuk timmu!" />}
        {s.peran === 'pengawas' && <Pesan emoji="👀" judul="Kamu pengawas" isi={`Perhatikan ${s.giverNama}. Tekan TABU kalau ia menyebut kata terlarang!`} />}
        <BarWaktu sisaMs={s.sisaMs} totalMs={15000} versi={s._n} />
      </Layar>
    );
  }

  if (s.fase === 'jeda') {
    return <Layar warna={meta.warna}><Pesan emoji="⏰" judul="Waktu habis!" isi={`Benar ${s.benar} · Tabu ${s.tabu} · Lewati ${s.lewat}`} /></Layar>;
  }

  return (
    <Layar warna={meta.warna}>
      <BarWaktu sisaMs={s.sisaMs} totalMs={s.durasi * 1000} versi={s._n} />
      {s.peran === 'penebak' ? (
        <Pesan emoji="🤔" judul={`Tebak kata dari ${s.giverNama}!`} isi={`✅ ${s.benar} benar`} anim={false} />
      ) : (
        <>
          <Kartu key={s.nomor} className="anim-pop flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <p className="text-sm font-black uppercase">{s.peran === 'pemberi' ? 'Jelaskan kata ini' : 'Awasi kata ini'}</p>
            <p className="text-5xl font-black">{s.kartu?.kata}</p>
            <ul className="mt-2 flex flex-col gap-1">
              {s.kartu?.terlarang.map((k) => <li key={k} className="rounded-lg bg-[#FF5C5C] px-4 py-1 text-xl font-black text-white">🚫 {k}</li>)}
            </ul>
          </Kartu>
          {s.peran === 'pemberi' ? (
            <div className="grid grid-cols-2 gap-3">
              <Tombol warna="#FFFFFF" terang={false} onClick={() => aksi('lewat')}>Lewati</Tombol>
              <Tombol warna="#2EE6A6" terang={false} onClick={() => aksi('benar')}>Benar ✅</Tombol>
            </div>
          ) : (
            <Tombol warna="#FF3B3B" className="!py-8 !text-4xl" onClick={() => { getar(45, 'impactHeavy'); aksi('tabu', { nomor: s.nomor }); }}>🚫 TABU!</Tombol>
          )}
        </>
      )}
    </Layar>
  );
}
