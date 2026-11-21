'use client';
// Suara Terbalik (online) — alur revisi:
//   pembicara rekam → animasi "Lagi dibalik…" → card VN muncul (bisa diklik berulang untuk putar suara terbalik) →
//   pemain lain klik "tiru" → rekam tiruan → animasi balik → card VN tiruan → pembicara nilai benar/salah.
import { useEffect, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, BarWaktu, Pesan, Kartu } from '@/components/ui';
import { usePerekamTerbalik } from '@/hooks/usePerekamTerbalik';
import { putarSuara } from '@/lib/efek';

// Komponen card VN (mirip voice note WhatsApp): lingkaran besar yang bisa diklik untuk putar.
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

export default function SuaraTerbalik({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const sayaPembicara = s.pembicaraId === idPemain;
  const rekam = usePerekamTerbalik(6);
  const rekamTiruan = usePerekamTerbalik(6); // perekam terpisah untuk tiruan pemain lain

  // Pembicara selesai rekam → kirim sinyal siap. (Engine lalu masuk fase membalik → vn.)
  useEffect(() => {
    if (sayaPembicara && s.fase === 'rekam' && rekam.status === 'siap') aksi('rekaman_siap');
  }, [rekam.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // Peniru selesai rekam tiruan → kirim sinyal tiruan_siap.
  useEffect(() => {
    if (s.sayaPeniru && s.fase === 'tiru' && rekamTiruan.status === 'siap') aksi('tiruan_siap');
  }, [rekamTiruan.status]); // eslint-disable-line react-hooks/exhaustive-deps

  // Bunyi kaset berputar balik saat animasi membalik.
  useEffect(() => {
    if (s.fase === 'membalik' || s.fase === 'membalik_tiruan') {
      const h = putarSuara('flippingRewind', { volume: 0.85, loop: true });
      return () => h.stop();
    }
    if (s.fase === 'hasil') {
      putarSuara(s.pemenangId ? 'ding' : 'poof', { volume: 0.8 });
    }
  }, [s.fase, s.pemenangId]);

  if (s.fase === 'selesai') return <Layar warna={meta.warna}><Pesan emoji="🎉" judul="Semua giliran selesai!" /></Layar>;
  if (s.fase === 'hasil') {
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji={s.pemenangId ? '🎯' : '🤷'} judul={s.pemenangId ? `${s.pemenangNama} menebak benar!` : 'Tidak ada yang berhasil'} />
        <Kartu className="text-center"><p className="text-sm font-black">Kalimat aslinya</p><p className="text-3xl font-black">{s.frasa}</p></Kartu>
      </Layar>
    );
  }

  // Fase animasi "Lagi dibalik…"
  if (s.fase === 'membalik' || s.fase === 'membalik_tiruan') {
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

  // Fase VN: card voice-note muncul, bisa diklik putar. Pembicara menunggu; pemain lain bisa tekan "tiru".
  if (s.fase === 'vn') {
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Giliran {s.giliran} dari {s.total}</p>
        {sayaPembicara ? (
          <>
            <Pesan emoji="🧑‍⚖️" judul="Tunggu peniru…" isi="Pemain lain akan menirukan suara terbalikmu. Kamu menilai nanti." anim={false} />
            {s.vnSiap && <CardVN onPutar={() => rekam.putar()} label="Putar suara terbalikmu" warna="#7986CB" />}
          </>
        ) : s.penonton ? (
          <>
            <Pesan emoji="👁️" judul="Mode Menonton" isi={`Menonton giliran ${s.pembicaraNama}.`} anim={false} />
            {s.vnSiap && <CardVN onPutar={() => rekam.putar()} label="Putar suara terbalik" warna="#7986CB" />}
          </>
        ) : (
          <>
            <Pesan emoji="🔊" judul="Dengarkan & tirukan!" isi={`Suara terbalik dari ${s.pembicaraNama}. Putar berulang, lalu tekan tiru & rekam suaramu.`} anim={false} />
            {s.vnSiap && <CardVN onPutar={() => rekam.putar()} label="Putar suara terbalik" warna="#7986CB" animasi />}
            <Tombol warna="#1A1033" className="!py-8 !text-2xl" onClick={() => aksi('tiru')}>🎙️ Tiru & rekam</Tombol>
          </>
        )}
        <BarWaktu sisaMs={s.sisaMs} totalMs={60000} versi={s._n} />
      </Layar>
    );
  }

  // Fase tiru: pemain lain merekam tiruan.
  if (s.fase === 'tiru') {
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Giliran {s.giliran} dari {s.total}</p>
        {s.sayaPeniru ? (
          <>
            <Pesan emoji="🎙️" judul="Tirukan suara terbaliknya!" isi="Rekam suaramu meniru persis seperti suara terbalik tadi." anim={false} />
            {rekamTiruan.status === 'galat' && <p className="rounded-xl bg-[#FF5CA8] p-3 font-bold">Mikrofon gagal merekam. Coba rekam ulang atau tunggu waktu habis.</p>}
            {rekamTiruan.status === 'merekam'
              ? <Tombol tanpaSuara warna="#FF3B3B" className="!py-8" onClick={() => { putarSuara('cassetteClose', { volume: 0.75 }); rekamTiruan.berhenti(); }}>⏹ Selesai merekam</Tombol>
              : <Tombol tanpaSuara warna="#1A1033" className="!py-8" disabled={rekamTiruan.status === 'siap'} onClick={() => { putarSuara('cassetteOpen', { volume: 0.75 }); rekamTiruan.mulaiRekam(); }}>🎙️ Rekam tiruan (maks. 6 dtk)</Tombol>}
          </>
        ) : (
          <Pesan emoji="👂" judul={`${s.peniruNama} sedang meniru…`} isi="Tunggu sampai selesai, nanti pembicara menilai." />
        )}
        <BarWaktu sisaMs={s.sisaMs} totalMs={12000} versi={s._n} />
      </Layar>
    );
  }

  // Fase VN tiruan: card VN tiruan muncul. Pembicara nilai benar/salah.
  if (s.fase === 'vn_tiruan') {
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Giliran {s.giliran} dari {s.total}</p>
        {sayaPembicara ? (
          <>
            <Pesan emoji="🧑‍⚖️" judul={`${s.peniruNama} menirukan suaramu`} isi="Putar tiruannya. Kalau mirip → Benar, kalau tak mirip → Salah." anim={false} />
            {s.vnTiruanSiap && <CardVN onPutar={() => rekamTiruan.putar()} label="Putar tiruan" warna="#2EE6A6" />}
            {/* Pembicara pakai rekamTiruan pemain lain? Tidak — tiruan direkam di HP peniru, bukan pembicara.
                Untuk online, tiruan tidak dikirim ke pembicara (audio besar). Maka pembicara hanya menilai berdasar
                pengakuan peniru / suara lisan. Beri tombol benar/salah. */}
            <div className="grid grid-cols-2 gap-3">
              <Tombol tanpaSuara warna="#FF5CA8" terang={false} onClick={() => { putarSuara('fart', { volume: 0.75 }); aksi('nilai', { benar: false }); }}>❌ Salah</Tombol>
              <Tombol tanpaSuara warna="#2EE6A6" terang={false} onClick={() => { putarSuara('ding', { volume: 0.85 }); aksi('nilai', { benar: true }); }}>✅ Benar</Tombol>
            </div>
          </>
        ) : s.sayaPeniru ? (
          <>
            <Pesan emoji="🙏" judul="Tunggu pembicara menilai…" isi={`${s.pembicaraNama} akan mendengarkan tiruanmu.`} />
            {s.vnTiruanSiap && <CardVN onPutar={() => rekamTiruan.putar()} label="Putar tiruanmu" warna="#2EE6A6" />}
          </>
        ) : (
          <Pesan emoji="👀" judul={`${s.peniruNama} meniru suara ${s.pembicaraNama}`} isi="Tunggu pembicara menilai." />
        )}
        <BarWaktu sisaMs={s.sisaMs} totalMs={30000} versi={s._n} />
      </Layar>
    );
  }

  // Fase rekam (default awal).
  return (
    <Layar warna={meta.warna}>
      <p className="font-bold">Giliran {s.giliran} dari {s.total}</p>
      {sayaPembicara ? (
        <>
          <Kartu className="text-center"><p className="text-sm font-black">Ucapkan kalimat ini</p><p className="text-3xl font-black">{s.frasa}</p></Kartu>
          {rekam.status === 'galat' && <p className="rounded-xl bg-[#FF5CA8] p-3 font-bold">Mikrofon gagal merekam. Coba rekam ulang atau lewati giliran.</p>}
          {rekam.status === 'merekam'
            ? <Tombol tanpaSuara warna="#FF3B3B" className="!py-8" onClick={() => { putarSuara('cassetteClose', { volume: 0.75 }); rekam.berhenti(); }}>⏹ Selesai merekam</Tombol>
            : <Tombol tanpaSuara warna="#1A1033" className="!py-8" disabled={rekam.status === 'siap'} onClick={() => { putarSuara('cassetteOpen', { volume: 0.75 }); rekam.mulaiRekam(); }}>🎙️ Rekam (maks. 6 detik)</Tombol>}
          <Tombol warna="#FFFFFF" terang={false} kecil onClick={() => aksi('lewati')}>Lewati giliran</Tombol>
        </>
      ) : (
        <Pesan emoji="🎙️" judul={`${s.pembicaraNama} sedang merekam…`} isi="Siapkan telingamu!" />
      )}
      <BarWaktu sisaMs={s.sisaMs} totalMs={40000} versi={s._n} />
    </Layar>
  );
}
