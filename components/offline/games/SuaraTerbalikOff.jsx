'use client';
// Suara Terbalik versi 1 HP: pembicara merekam kalimat, HP memutarnya terbalik, teman-teman menebak.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Layar, Tombol, Kartu, Pesan } from '@/components/ui';
import { usePerekamTerbalik } from '@/hooks/usePerekamTerbalik';
import { OperHP, PilihPemain, acak, buatAntrean } from '../kit';
import { ambilKonten } from '@/engine/konten.js';

function Giliran({ pembicara, frasa, pemain, meta, onSelesai }) {
  const rekam = usePerekamTerbalik(6);
  const [fase, setFase] = useState('rekam'); // rekam | tebak | pilih
  useEffect(() => { if (rekam.status === 'siap') { setFase('tebak'); rekam.putar(); } }, [rekam.status]); // eslint-disable-line react-hooks/exhaustive-deps

  if (fase === 'pilih') {
    return (
      <Layar warna={meta.warna}>
        <Kartu className="text-center"><p className="text-sm font-black">Kalimat aslinya</p><p className="text-3xl font-black">{frasa}</p></Kartu>
        <h2 className="text-2xl font-black">Siapa yang menebak benar?</h2>
        <PilihPemain daftar={pemain.filter((p) => p.id !== pembicara.id)} onPilih={(id) => onSelesai(id)} />
        <Tombol warna="#FFFFFF" terang={false} kecil className="mt-auto" onClick={() => onSelesai(null)}>Tidak ada yang berhasil</Tombol>
      </Layar>
    );
  }
  if (fase === 'tebak') {
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji="🔊" judul="Dengarkan suara terbaliknya!" isi="Tebak kalimatnya. Boleh diputar lagi." anim={false} />
        <Tombol warna="#1A1033" onClick={rekam.putar}>🔁 Putar terbalik lagi</Tombol>
        <Tombol warna="#2EE6A6" terang={false} onClick={() => setFase('pilih')}>Sudah ada yang menebak ➜</Tombol>
      </Layar>
    );
  }
  return (
    <Layar warna={meta.warna}>
      <Kartu className="text-center"><p className="text-sm font-black">{pembicara.nama}, ucapkan kalimat ini</p><p className="text-3xl font-black">{frasa}</p></Kartu>
      {rekam.status === 'galat' && <p className="rounded-xl bg-[#FF5CA8] p-3 font-bold">Mikrofon tidak bisa dipakai (butuh izin & HTTPS). Lewati giliran ini.</p>}
      <div className="mt-auto flex flex-col gap-3">
        {rekam.status === 'merekam'
          ? <Tombol cepat warna="#FF3B3B" className="!py-8" onClick={rekam.berhenti}>⏹ Selesai merekam</Tombol>
          : <Tombol cepat warna="#1A1033" className="!py-8" disabled={rekam.status === 'siap'} onClick={rekam.mulaiRekam}>🎙️ Rekam (maks. 6 detik)</Tombol>}
        <Tombol warna="#FFFFFF" terang={false} kecil onClick={() => onSelesai(null)}>Lewati giliran</Tombol>
      </div>
    </Layar>
  );
}

export default function SuaraTerbalikOff({ pemain, opsi, meta, tambah, selesai }) {
  const antrean = useMemo(() => buatAntrean(pemain, opsi.ronde, acak), []); // eslint-disable-line react-hooks/exhaustive-deps
  const frasa = useRef(ambilKonten('suara_terbalik', 50));
  const [gi, setGi] = useState(0);
  const [siap, setSiap] = useState(false);
  const [f, setF] = useState(() => frasa.current.pop());
  const pembicara = pemain.find((p) => p.id === antrean[gi]);

  if (!siap) return <OperHP pemain={pembicara} warna={meta.warna} kecilNomor={`Giliran ${gi + 1} dari ${antrean.length}`} judul="Pembicara:" isi="Kamu akan merekam satu kalimat. Teman-teman menebaknya dari suara terbalik." tombol="Aku siap!" onSiap={() => setSiap(true)} />;
  return (
    <Giliran key={gi} pembicara={pembicara} frasa={f} pemain={pemain} meta={meta}
      onSelesai={(penebak) => {
        if (penebak) { tambah(penebak, 1); tambah(pembicara.id, 1); }
        if (gi + 1 >= antrean.length) return selesai();
        setGi(gi + 1); setF(frasa.current.pop() ?? 'Selamat pagi dunia'); setSiap(false);
      }} />
  );
}
