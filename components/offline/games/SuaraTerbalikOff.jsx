'use client';
// Suara Terbalik versi 1 HP — alur revisi:
//   pembicara rekam kalimat → animasi "Lagi dibalik…" → card VN muncul (bisa diklik putar berulang) →
//   pemain lain klik "tiru" → rekam tiruan → animasi balik → card VN tiruan → pembicara nilai benar/salah.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Layar, Tombol, Kartu, Pesan } from '@/components/ui';
import { usePerekamTerbalik } from '@/hooks/usePerekamTerbalik';
import { OperHP, PilihPemain, acak, buatAntrean, tukarGiliranAntrean } from '../kit';
import { ambilKonten } from '@/engine/konten.js';
import { putarSuara } from '@/lib/efek';

// Card VN (mirip voice note WhatsApp): lingkaran besar yang bisa diklik untuk putar.
function CardVN({ onPutar, label = 'Putar suara', warna = '#5B2EFF', animasi = false }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <button onClick={() => { putarSuara('panelTap2', { volume: 0.55 }); onPutar?.(); }} aria-label={label}
        className={`grid h-28 w-28 place-items-center rounded-full border-4 border-[#1A1033] shadow-[5px_5px_0_#1A1033] active:translate-y-[2px] ${animasi ? 'anim-denyut' : ''}`}
        style={{ background: warna }}>
        <span className="text-5xl">🔊</span>
      </button>
      <p className="font-bold">Ketuk untuk memutar · bisa berkali-kali</p>
    </div>
  );
}

function Giliran({ pembicara, frasa, pemain, meta, onSelesai }) {
  const rekam = usePerekamTerbalik(6);        // perekam pembicara
  const rekamTiruan = usePerekamTerbalik(6);  // perekam peniru
  const [fase, setFase] = useState('rekam'); // rekam | membalik | vn | tiru | membalikTiruan | vnTiruan | nilai | selesai
  const [peniruId, setPeniruId] = useState(null);

  // Pembicara selesai rekam → masuk animasi membalik.
  useEffect(() => {
    if (rekam.status === 'siap' && fase === 'rekam') {
      setFase('membalik');
      setTimeout(() => setFase('vn'), 2500);
    }
  }, [rekam.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // Peniru selesai rekam tiruan → masuk animasi membalik tiruan.
  useEffect(() => {
    if (rekamTiruan.status === 'siap' && fase === 'tiru') {
      setFase('membalikTiruan');
      setTimeout(() => setFase('vnTiruan'), 2500);
    }
  }, [rekamTiruan.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // Bunyi kaset berputar balik saat animasi membalik.
  useEffect(() => {
    if (fase === 'membalik' || fase === 'membalikTiruan') {
      const h = putarSuara('flippingRewind', { volume: 0.85, loop: true });
      return () => h.stop();
    }
  }, [fase]);

  if (fase === 'membalik' || fase === 'membalikTiruan') {
    return (
      <Layar warna={meta.warna}>
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <div className="anim-goyang text-8xl">🔄</div>
          <h2 className="text-3xl font-black">Lagi dibalik…</h2>
          <p className="text-lg font-bold">Suara sedang diputar balik, tunggu sebentar.</p>
        </div>
      </Layar>
    );
  }

  if (fase === 'rekam') {
    return (
      <Layar warna={meta.warna}>
        <Kartu className="text-center"><p className="text-sm font-black">{pembicara.nama}, ucapkan kalimat ini</p><p className="text-3xl font-black">{frasa}</p></Kartu>
        {rekam.status === 'galat' && <p className="rounded-xl border-2 border-[#1A1033] bg-[#FF5CA8] p-3 font-bold">Mikrofon gagal merekam. Coba ketuk Rekam lagi atau lewati giliran.</p>}
        <div className="mt-auto flex flex-col gap-3">
          {rekam.status === 'merekam'
            ? <Tombol cepat tanpaSuara warna="#FF3B3B" className="!py-8" onClick={() => { putarSuara('cassetteClose', { volume: 0.75 }); rekam.berhenti(); }}>⏹ Selesai merekam</Tombol>
            : <Tombol cepat tanpaSuara warna="#1A1033" className="!py-8" disabled={rekam.status === 'siap'} onClick={() => { putarSuara('cassetteOpen', { volume: 0.75 }); rekam.mulaiRekam(); }}>🎙️ Rekam (maks. 6 detik)</Tombol>}
          <Tombol warna="#FFFFFF" terang={false} kecil onClick={() => onSelesai(null)}>Lewati giliran</Tombol>
        </div>
      </Layar>
    );
  }

  if (fase === 'vn') {
    // Card VN muncul; pemain lain bisa tekan "tiru" untuk mulai merekam tiruan.
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji="🔊" judul="Dengarkan suara terbaliknya!" isi={`Putar berkali-kali, lalu tekan "tiru & rekam" suaramu.`} anim={false} />
        <CardVN onPutar={() => rekam.putar()} label="Putar suara terbalik" warna="#7986CB" animasi />
        <Tombol warna="#1A1033" className="!py-8 !text-2xl" onClick={() => { setPeniruId(null); setFase('pilihPeniru'); }}>🎙️ Tiru & rekam</Tombol>
      </Layar>
    );
  }

  if (fase === 'pilihPeniru') {
    return (
      <Layar warna={meta.warna}>
        <h2 className="text-2xl font-black">Siapa yang mau menirukan?</h2>
        <PilihPemain daftar={pemain.filter((p) => p.id !== pembicara.id)} onPilih={(id) => { setPeniruId(id); setFase('tiru'); }} />
        <Tombol warna="#FFFFFF" terang={false} kecil className="mt-auto" onClick={() => onSelesai(null)}>Tidak ada yang meniru</Tombol>
      </Layar>
    );
  }

  if (fase === 'tiru') {
    const peniru = pemain.find((p) => p.id === peniruId);
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji="🎙️" judul={`${peniru.nama}, tirukan suara terbalik!`} isi="Rekam suaramu meniru persis seperti suara terbalik tadi." anim={false} />
        {rekamTiruan.status === 'galat' && <p className="rounded-xl bg-[#FF5CA8] p-3 font-bold">Mikrofon tidak bisa dipakai. Lewati.</p>}
        {rekamTiruan.status === 'merekam'
          ? <Tombol cepat tanpaSuara warna="#FF3B3B" className="!py-8" onClick={() => { putarSuara('cassetteClose', { volume: 0.75 }); rekamTiruan.berhenti(); }}>⏹ Selesai merekam</Tombol>
          : <Tombol cepat tanpaSuara warna="#1A1033" className="!py-8" disabled={rekamTiruan.status === 'siap'} onClick={() => { putarSuara('cassetteOpen', { volume: 0.75 }); rekamTiruan.mulaiRekam(); }}>🎙️ Rekam tiruan (maks. 6 dtk)</Tombol>}
        <Tombol warna="#FFFFFF" terang={false} kecil onClick={() => onSelesai(null)}>Lewati</Tombol>
      </Layar>
    );
  }

  if (fase === 'vnTiruan') {
    const peniru = pemain.find((p) => p.id === peniruId);
    return (
      <Layar warna={meta.warna}>
        <Kartu className="text-center"><p className="text-sm font-black">Kalimat aslinya</p><p className="text-3xl font-black">{frasa}</p></Kartu>
        <Pesan emoji="🧑‍⚖️" judul={`${pembicara.nama}, nilai tiruan ${peniru.nama}`} isi="Putar tiruannya. Mirip = Benar, tak mirip = Salah." anim={false} />
        <CardVN onPutar={() => rekamTiruan.putar()} label="Putar tiruan" warna="#2EE6A6" />
        <div className="grid grid-cols-2 gap-3">
          <Tombol tanpaSuara warna="#FF5CA8" terang={false} onClick={() => { putarSuara('fart', { volume: 0.75 }); onSelesai({ penebak: peniruId, benar: false }); }}>❌ Salah</Tombol>
          <Tombol tanpaSuara warna="#2EE6A6" terang={false} onClick={() => { putarSuara('ding', { volume: 0.85 }); onSelesai({ penebak: peniruId, benar: true }); }}>✅ Benar</Tombol>
        </div>
      </Layar>
    );
  }
  return null;
}

export default function SuaraTerbalikOff({ pemain, opsi, meta, tambah, selesai }) {
  const [antrean, setAntrean] = useState(() => buatAntrean(pemain, opsi.ronde, acak));
  const frasa = useRef(ambilKonten('suara_terbalik', 50));
  const [gi, setGi] = useState(0);
  const [siap, setSiap] = useState(false);
  const [f, setF] = useState(() => frasa.current.pop());
  const pembicara = pemain.find((p) => p.id === antrean[gi]);

  if (!siap) {
    return (
      <OperHP
        pemain={pembicara}
        warna={meta.warna}
        kecilNomor={`Giliran ${gi + 1} dari ${antrean.length}`}
        judul="Pembicara:"
        isi="Kamu akan merekam satu kalimat. Teman-teman menirukan suara terbaliknya."
        tombol="Aku siap!"
        onGantiPemain={(arah) => setAntrean((a) => tukarGiliranAntrean(a, gi, pemain, arah))}
        onSiap={() => setSiap(true)}
      />
    );
  }
  return (
    <Giliran key={gi} pembicara={pembicara} frasa={f} pemain={pemain} meta={meta}
      onSelesai={(hasil) => {
        if (hasil && hasil.penebak && hasil.benar) { tambah(hasil.penebak, 1); tambah(pembicara.id, 1); }
        if (gi + 1 >= antrean.length) return selesai();
        setGi(gi + 1); setF(frasa.current.pop() ?? 'Selamat pagi dunia'); setSiap(false);
      }} />
  );
}
