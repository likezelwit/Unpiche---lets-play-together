'use client';
// Layar "Cari Barangnya!" (target berupa teks, juri memvoting).
// Revisi: target DI-GACHA dulu (berganti-ganti lalu berhenti), baru timer pencarian berjalan.
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, BarWaktu, Pesan, Kartu, TombolJuri } from '@/components/ui';
import GachaTeks from '@/components/warna/GachaTeks';

export default function Carian({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const warna = s.target && typeof s.target === 'object' ? s.target : null;
  const teksTarget = warna ? warna.nama.toUpperCase() : s.target;
  const bg = warna ? warna.hex : meta.warna;
  const fg = warna ? warna.teks : '#1A1033';
  const sayaPenantang = s.penantangId === idPemain;

  if (s.fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="🎉" judul="Semua ronde selesai!" /></Layar>;

  if (s.fase === 'hasil') {
    return <Layar warna={meta.warna}><Pesan emoji={s.pemenangId ? '🏅' : '⌛'} judul={s.pemenangId ? `${s.pemenangNama} menang ronde ini!` : 'Tidak ada pemenang'} isi={s.alasan} /></Layar>;
  }

  // Gacha target: timer pencarian baru berjalan setelah gacha selesai
  if (s.fase === 'gacha') {
    const kandidat = (s.kandidat ?? []).map((k) => (typeof k === 'object' && k ? k.nama : String(k ?? '…')));
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Ronde {s.rondeKe} dari {s.total}</p>
        <GachaTeks kandidat={kandidat.length ? kandidat : ['…']} target={teksTarget} />
      </Layar>
    );
  }

  if (s.fase === 'periksa') {
    return (
      <Layar warna={bg} className="" >
        <div style={{ color: fg }} className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <p className="text-xl font-black">Mencari: {teksTarget}</p>
          {sayaPenantang
            ? <Pesan emoji="🙌" judul="Tunjukkan ke teman-temanmu!" isi="Tunggu juri memutuskan." />
            : <Pesan emoji="🧐" judul={`${s.penantangNama} bilang sudah ketemu`} isi="Lihat buktinya, lalu nilai!" />}
        </div>
        {!sayaPenantang && <TombolJuri suaraSaya={s.suaraSaya} onNilai={(sah) => aksi('nilai', { sah })} />}
        <p className="text-center font-bold" style={{ color: fg }}>{s.sudahMenilai} dari {s.jumlahJuri} juri sudah menilai</p>
      </Layar>
    );
  }

  // fase 'cari'
  return (
    <Layar warna={bg}>
      <div style={{ color: fg }} className="flex flex-1 flex-col gap-4">
        <p className="font-bold">Ronde {s.rondeKe} dari {s.total}</p>
        <BarWaktu sisaMs={s.sisaMs} totalMs={null} versi={s._n} />
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <p className="text-lg font-black">{warna ? 'Cari benda berwarna' : 'Cari secepatnya'}</p>
          <div key={teksTarget} className="anim-pop text-5xl font-black leading-tight">{teksTarget}</div>
        </div>
      </div>
      {s.terkunci
        ? <Kartu className="text-center font-black">Klaimmu ditolak juri. Tunggu ronde berikutnya!</Kartu>
        : <Tombol warna="#1A1033" className="!py-6 !text-3xl" onClick={() => { navigator.vibrate?.(50); aksi('ketemu'); }}>KETEMU! 🙋</Tombol>}
    </Layar>
  );
}
