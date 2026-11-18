'use client';
// Suara Terbalik (online) — tampilan disamakan dengan versi 1 HP:
// setelah merekam ada animasi "Lagi dibalik…", lalu rekaman tampil sebagai pesan suara (VN) ala WhatsApp.
import { useEffect, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, BarWaktu, Pesan, Kartu } from '@/components/ui';
import KartuVN from '@/components/ui/KartuVN';
import { usePerekamTerbalik } from '@/hooks/usePerekamTerbalik';

export default function SuaraTerbalik({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const sayaPembicara = s.pembicaraId === idPemain;
  const rekam = usePerekamTerbalik(6);
  const [balik, setBalik] = useState(false); // animasi pembalikan sebelum rekaman siap disiarkan

  // Setelah selesai merekam: animasi "Lagi dibalik…" ±1 dtk → baru umumkan siap + putar
  useEffect(() => {
    if (sayaPembicara && s.fase === 'rekam' && rekam.status === 'siap' && !balik) {
      setBalik(true);
      const t = setTimeout(() => { setBalik(false); aksi('rekaman_siap'); rekam.putar(); }, 1100);
      return () => clearTimeout(t);
    }
  }, [rekam.status]); // eslint-disable-line react-hooks/exhaustive-deps

  if (s.fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="🎉" judul="Semua giliran selesai!" /></Layar>;
  if (s.fase === 'hasil') {
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji={s.pemenangId ? '🎯' : '🤷'} judul={s.pemenangId ? `${s.pemenangNama} menebak benar!` : 'Tidak ada yang berhasil'} />
        <Kartu className="text-center"><p className="text-sm font-black">Kalimat aslinya</p><p className="text-3xl font-black">{s.frasa}</p></Kartu>
      </Layar>
    );
  }

  return (
    <Layar warna={meta.warna}>
      <p className="font-bold">Giliran {s.giliran} dari {s.total}</p>

      {sayaPembicara ? (<>
        <Kartu className="text-center"><p className="text-sm font-black">Ucapkan kalimat ini</p><p className="text-3xl font-black">{s.frasa}</p></Kartu>
        {s.fase === 'rekam' && (<>
          {balik ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
              <div className="anim-goyang text-8xl">🔄</div>
              <p className="text-3xl font-black">Lagi dibalik…</p>
            </div>
          ) : (<>
            {rekam.status === 'galat' && <p className="rounded-xl bg-[#FF5CA8] p-3 font-bold">Mikrofon tidak bisa dipakai (butuh izin & HTTPS). Lewati giliran ini.</p>}
            {rekam.status === 'merekam'
              ? <Tombol cepat warna="#FF3B3B" className="!py-8" onClick={rekam.berhenti}>⏹ Selesai merekam</Tombol>
              : <Tombol cepat warna="#1A1033" className="!py-8" onClick={() => rekam.mulaiRekam('asli')}>🎙️ Rekam (maks. 6 detik)</Tombol>}
          </>)}
          <Tombol warna="#FFFFFF" terang={false} kecil onClick={() => aksi('lewati')}>Lewati giliran</Tombol>
        </>)}
        {s.fase === 'tebak' && (<>
          <Pesan emoji="🔊" judul="Pesan suara terbalikmu siap!" isi="Ketuk kartu untuk memutar (boleh berulang), lalu tunggu ada yang menebak." anim={false} />
          <KartuVN nama={s.pembicaraNama} label="terbalik" durasiMs={rekam.durasi('asli')} onPutar={() => rekam.putar('asli')} sedangPutar={rekam.sedangPutar} />
        </>)}
        {s.fase === 'jawab' && (<>
          <Pesan emoji="🧑‍⚖️" judul={`${s.penebakNama} menjawab`} isi="Dengarkan jawabannya. Benar atau salah?" anim={false} />
          <div className="grid grid-cols-2 gap-3">
            <Tombol warna="#FF5CA8" terang={false} onClick={() => aksi('nilai', { benar: false })}>❌ Salah</Tombol>
            <Tombol warna="#2EE6A6" terang={false} onClick={() => aksi('nilai', { benar: true })}>✅ Benar</Tombol>
          </div>
        </>)}
      </>) : (<>
        {s.fase === 'rekam' && <Pesan emoji="🎙️" judul={`${s.pembicaraNama} sedang merekam…`} isi="Siapkan telingamu!" />}
        {s.fase === 'tebak' && (<>
          <Pesan emoji="👂" judul="Dengarkan suara terbaliknya!" isi={`Dari HP ${s.pembicaraNama}. Sudah tahu? Tekan tombolnya lalu ucapkan jawabannya.`} anim={false} />
          {s.terkunci
            ? <Kartu className="text-center font-black">Tebakanmu salah. Tunggu yang lain!</Kartu>
            : <Tombol warna="#1A1033" className="!py-8 !text-3xl" onClick={() => aksi('tahu')}>AKU TAHU! 🙋</Tombol>}
        </>)}
        {s.fase === 'jawab' && <Pesan emoji="🗣️" judul={s.penebakId === idPemain ? 'Ucapkan jawabanmu!' : `${s.penebakNama} sedang menjawab`} isi={s.penebakId === idPemain ? `${s.pembicaraNama} akan menilainya.` : 'Tahan dulu tebakanmu…'} />}
      </>)}
      {['tebak', 'jawab', 'rekam'].includes(s.fase) && <BarWaktu sisaMs={s.sisaMs} totalMs={s.fase === 'tebak' ? 45000 : s.fase === 'jawab' ? 20000 : 40000} versi={s._n} />}
    </Layar>
  );
}
