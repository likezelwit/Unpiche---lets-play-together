'use client';
// Layar "Cari Barangnya!" (target berupa teks, juri memvoting).
// Revisi: target muncul lewat animasi "gacha" dulu (3 detik), baru kemudian timer cari dimulai.
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, BarWaktu, Pesan, Kartu, TombolJuri } from '@/components/ui';
import Gacha from '@/components/warna/Gacha';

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

  // Fase GACHA: target "dikocok" dulu (3 detik) lewat animasi gacha. Timer cari belum mulai.
  if (s.fase === 'gacha') {
    // Buat palet sederhana dari target warna (bila ada) supaya animasi gacha punya variasi warna.
    const palet = warna
      ? [{ nama: warna.nama, hex: warna.hex }, { nama: 'Lain', hex: '#FFFFFF' }]
      : [{ nama: teksTarget || 'Target', hex: bg }, { nama: 'Lain', hex: '#FFFFFF' }];
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Ronde {s.rondeKe} dari {s.total}</p>
        <Gacha key={`${s.rondeKe}-${teksTarget}`} palet={palet} target={palet[0]} onSelesai={() => {}} />
        <p className="text-center text-lg font-bold">🎰 Mengundi target… siap-siap mencari!</p>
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
