'use client';
// Suara Terbalik versi 1 HP — alur baru sesuai revisi:
//  1) Pembicara melihat kalimat → rekam → animasi "Lagi dibalik…" → muncul PESAN SUARA (VN) mirip WhatsApp:
//     ketuk untuk memutar (boleh berulang).
//  2) Di bawahnya daftar pemain → klik pemain → klik tombol "Tiru" → pemain itu merekam peniruan suara terbalik
//     → animasi balik → VN peniruan muncul (saat diputar, terdengar seperti ucapan normal).
//  3) Tombol penilaian: "✅ Bener gak?" / "❌ Salah" → benar = poin untuk peniru & pembicara; salah = pemain lain boleh coba.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Layar, Tombol, Kartu, Pesan } from '@/components/ui';
import KartuVN from '@/components/ui/KartuVN';
import { usePerekamTerbalik } from '@/hooks/usePerekamTerbalik';
import { OperHP, acak, buatAntrean } from '../kit';
import { ambilKonten, kataTerpakai } from '@/engine/konten.js';

/* Layar "Lagi dibalik…" — animasi pembalikan suara */
function SedangDibalik({ teks = 'Lagi dibalik…' }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
      <div className="anim-goyang text-8xl">🔄</div>
      <p className="text-3xl font-black">{teks}</p>
      <p className="font-bold opacity-70">Suara tadi dibalik arahnya… 🎧</p>
    </div>
  );
}

function Giliran({ pembicara, frasa, pemain, meta, onSelesai }) {
  const rekam = usePerekamTerbalik(6);
  // fase: perintah → balik → vnAsli → tiru → balikTiru → vnTiru → (nilai di vnTiru)
  const [fase, setFase] = useState('perintah');
  const [pilihan, setPilihan] = useState(null); // id pemain yang akan meniru
  const [terkunci, setTerkunci] = useState([]);
  const [hasilAkhir, setHasilAkhir] = useState(null); // { penebakId, benar }

  // Animasi pembalikan: tunggu ±1,2 dtk di layar "Lagi dibalik…" sebelum kartu VN muncul
  useEffect(() => {
    if (fase === 'balik' && rekam.status === 'siap') {
      const t = setTimeout(() => setFase('vnAsli'), 1200);
      return () => clearTimeout(t);
    }
    if (fase === 'balikTiru' && rekam.status === 'siap') {
      const t = setTimeout(() => setFase('vnTiru'), 1200);
      return () => clearTimeout(t);
    }
  }, [fase, rekam.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const kandidat = pemain.filter((p) => p.id !== pembicara.id);
  const pilih = pemain.find((p) => p.id === pilihan);
  const sudahAda = terkunci.length + (hasilAkhir?.benar ? 1 : 0) >= kandidat.length;

  function selesaiGiliran(penebakId) {
    onSelesai(penebakId); // null = tidak ada yang berhasil
  }

  // 1) Perintah merekam kalimat asli
  if (fase === 'perintah') {
    return (
      <Layar warna={meta.warna}>
        <Kartu className="text-center"><p className="text-sm font-black">{pembicara.nama}, ucapkan kalimat ini</p><p className="text-3xl font-black">{frasa}</p></Kartu>
        {rekam.status === 'galat' && <p className="rounded-xl bg-[#FF5CA8] p-3 font-bold">Mikrofon tidak bisa dipakai (butuh izin & HTTPS). Lewati giliran ini.</p>}
        <div className="mt-auto flex flex-col gap-3">
          {rekam.status === 'merekam'
            ? <Tombol cepat warna="#FF3B3B" className="!py-8" onClick={rekam.berhenti}>⏹ Selesai merekam</Tombol>
            : <Tombol cepat warna="#1A1033" className="!py-8" onClick={() => rekam.mulaiRekam('asli')}>🎙️ Rekam (maks. 6 detik)</Tombol>}
          <Tombol warna="#FFFFFF" terang={false} kecil onClick={() => selesaiGiliran(null)}>Lewati giliran</Tombol>
        </div>
      </Layar>
    );
  }
  // 2) Animasi pembalikan rekaman asli (transisi diatur useEffect di atas)
  if (fase === 'balik') {
    return (
      <Layar warna={meta.warna}>
        {rekam.status === 'galat'
          ? <><Pesan emoji="⚠️" judul="Rekaman gagal dibalik" isi="Coba rekam lagi." /><Tombol warna="#1A1033" onClick={() => setFase('perintah')}>Rekam lagi</Tombol></>
          : <SedangDibalik />}
      </Layar>
    );
  }
  // 3) VN asli + pilih pemain yang akan meniru
  if (fase === 'vnAsli') {
    const habis = sudahAda;
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">🔊 Pesan suara terbalik dari {pembicara.nama} — ketuk untuk memutar (boleh berulang)</p>
        <KartuVN nama={pembicara.nama} label="terbalik" durasiMs={rekam.durasi('asli')} onPutar={() => rekam.putar('asli')} sedangPutar={rekam.sedangPutar} />
        {!habis && (
          <>
            <h2 className="text-xl font-black">Siapa yang mau meniru? Klik namanya, lalu tombol Tiru.</h2>
            <div className="grid grid-cols-2 gap-2">
              {kandidat.map((p) => (
                <button key={p.id} onClick={() => !terkunci.includes(p.id) && setPilihan(p.id)} disabled={terkunci.includes(p.id)}
                  className={`min-h-[52px] rounded-xl border-4 border-[#1A1033] px-2 py-2 font-black ${pilihan === p.id ? 'bg-[#1A1033] text-white' : terkunci.includes(p.id) ? 'bg-white opacity-40' : 'bg-white'}`}>
                  {p.avatar} {p.nama}{terkunci.includes(p.id) ? ' ❌' : ''}
                </button>
              ))}
            </div>
            <Tombol warna="#2EE6A6" terang={false} disabled={!pilihan} onClick={() => setFase('tiru')}>🎙️ Tiru suaranya, {pilih?.nama ?? '…'}!</Tombol>
          </>
        )}
        {habis && <Pesan emoji="🤷" judul="Semua sudah mencoba" anim={false} />}
        <div className="mt-auto grid grid-cols-2 gap-3">
          <Tombol warna="#FFFFFF" terang={false} kecil onClick={() => selesaiGiliran(null)}>Tidak ada yang berhasil</Tombol>
          <Tombol warna="#1A1033" kecil onClick={() => selesaiGiliran(hasilAkhir?.benar ? hasilAkhir.penebakId : null)}>Giliran berikutnya ➜</Tombol>
        </div>
      </Layar>
    );
  }
  // 4) Peniru merekam peniruan suara terbalik
  if (fase === 'tiru') {
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji="🎧" judul={`${pilih.nama}, tirukan suaranya!`} isi="Dengarkan pesan suara terbaliknya dulu, lalu tirukan bunyinya persis sama." anim={false} />
        <KartuVN nama={pembicara.nama} label="terbalik" durasiMs={rekam.durasi('asli')} onPutar={() => rekam.putar('asli')} sedangPutar={rekam.sedangPutar} />
        {rekam.status === 'merekam'
          ? <Tombol cepat warna="#FF3B3B" className="!py-8" onClick={rekam.berhenti}>⏹ Selesai meniru</Tombol>
          : <Tombol cepat warna="#1A1033" className="!py-8" onClick={() => rekam.mulaiRekam('tiruan')}>🎙️ Rekam peniruan (maks. 6 detik)</Tombol>}
        <Tombol warna="#FFFFFF" terang={false} kecil onClick={() => setFase('vnAsli')}>↩ Batal</Tombol>
      </Layar>
    );
  }
  // 5) Animasi pembalikan peniruan (transisi diatur useEffect di atas)
  if (fase === 'balikTiru') {
    return (
      <Layar warna={meta.warna}>
        {rekam.status === 'galat'
          ? <><Pesan emoji="⚠️" judul="Rekaman gagal dibalik" isi="Coba meniru lagi." /><Tombol warna="#1A1033" onClick={() => setFase('tiru')}>Rekam lagi</Tombol></>
          : <SedangDibalik teks="Lagi dibalik…" />}
      </Layar>
    );
  }
  // 6) VN peniruan + penilaian "Bener gak?" / "Salah"
  if (fase === 'vnTiru') {
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">🎙️ Peniruan {pilih.nama} sudah dibalik — ketuk untuk memutar. Kalau tiruannya mirip, terdengar seperti kalimat aslinya!</p>
        <KartuVN nama={pilih.nama} label="dibalik" durasiMs={rekam.durasi('tiruan')} onPutar={() => rekam.putar('tiruan')} sedangPutar={rekam.sedangPutar} />
        <Kartu className="text-center"><p className="text-sm font-black">Kalimat aslinya (rahasia)</p><p className="text-2xl font-black">{frasa}</p></Kartu>
        <div className="mt-auto grid grid-cols-2 gap-3">
          <Tombol warna="#FF5CA8" terang={false} onClick={() => { setTerkunci((t) => [...t, pilih.id]); setHasilAkhir({ penebakId: pilih.id, benar: false }); setPilihan(null); setFase('vnAsli'); }}>❌ Salah</Tombol>
          <Tombol warna="#2EE6A6" terang={false} onClick={() => { setHasilAkhir({ penebakId: pilih.id, benar: true }); setFase('vnAsli'); }}>✅ Bener gak?</Tombol>
        </div>
        <Tombol warna="#FFFFFF" terang={false} kecil onClick={() => setFase('tiru')}>🔁 Peniruan ulang</Tombol>
      </Layar>
    );
  }
  return null;
}

export default function SuaraTerbalikOff({ pemain, opsi, meta, tambah, selesai }) {
  const antrean = useMemo(() => buatAntrean(pemain, opsi.ronde, acak), []); // eslint-disable-line react-hooks/exhaustive-deps
  const frasa = useRef(ambilKonten('suara_terbalik', 50, { hindari: kataTerpakai() }));
  const [gi, setGi] = useState(0);
  const [siap, setSiap] = useState(false);
  const [f, setF] = useState(() => frasa.current.pop());
  const pembicara = pemain.find((p) => p.id === antrean[gi]);

  if (!siap) return <OperHP pemain={pembicara} warna={meta.warna} kecilNomor={`Giliran ${gi + 1} dari ${antrean.length}`} judul="Pembicara:" isi="Kamu akan merekam satu kalimat. HP membaliknya jadi pesan suara — teman-teman meniru lalu kita putar balik lagi!" tombol="Aku siap!" onSiap={() => setSiap(true)} />;
  return (
    <Giliran key={gi} pembicara={pembicara} frasa={f} pemain={pemain} meta={meta}
      onSelesai={(penebak) => {
        if (penebak) { tambah(penebak, 1); tambah(pembicara.id, 1); }
        if (gi + 1 >= antrean.length) return selesai();
        setGi(gi + 1); setF(frasa.current.pop() ?? 'Selamat pagi dunia'); setSiap(false);
      }} />
  );
}
