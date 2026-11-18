'use client';
// Dahi Kata versi 1 HP: HP ditaruh di dahi penebak, teman memberi petunjuk.
// Revisi: saat "Mulai" → layar otomatis jadi LANDSCAPE + fullscreen, hanya ada kata besar + tombol keluar +
// bar waktu (tombol Benar/Lewati DIHAPUS karena memakai sensor; tombol cadangan hanya muncul bila sensor mati).
// Sensor miring sudah diperbaiki: gerakan divalidasi dulu (harus ditahan ±0,2 dtk), arah benar di portrait & landscape.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Tombol, Pesan, Kartu } from '@/components/ui';
import { usePopup } from '@/components/ui/Popup';
import { useSensorMiring } from '@/hooks/useSensorMiring';
import PanelSensor from '@/components/game/PanelSensor';
import { BarSisa, OperHP, useTimer, acak, buatAntrean } from '../kit';
import { ambilKonten, kataTerpakai, tandaiKata } from '@/engine/konten.js';
import { bukaLayarPenuhLandscape, tutupLayarPenuhLandscape } from '@/lib/layarpenuh.js';

export default function DahiKataOff({ pemain, opsi, meta, tambah, selesai, keluar }) {
  const antrean = useMemo(() => buatAntrean(pemain, opsi.ronde, acak), []); // eslint-disable-line react-hooks/exhaustive-deps
  // Kata yang ditaruh dulu pernah keluar (tersimpan di HP) dihindari; kata yang tampil ditandai biar tak terulang
  const daftar = useRef(ambilKonten('kata_dahi', 200, { kategori: opsi.kategori, hindari: kataTerpakai() }));
  const popup = usePopup();
  const [gi, setGi] = useState(0);
  const [fase, setFase] = useState('oper'); // oper | siap | hitung | main | jeda
  const [kata, setKata] = useState('');
  const [benar, setBenar] = useState([]);
  const [lewat, setLewat] = useState([]);
  const [kilat, setKilat] = useState(null);
  const t = useTimer();
  const pernahPenuh = useRef(false);
  const penebak = pemain.find((p) => p.id === antrean[gi]);
  const durasi = opsi.durasi * 1000;

  const kataBaru = () => {
    const k = daftar.current.pop() ?? 'Kata habis!';
    tandaiKata([k]);
    setKata(k);
  };
  const jawab = (ok) => {
    if (fase !== 'main') return;
    if (ok) { setBenar((b) => [...b, kata]); setKilat('#2EE6A6'); } else { setLewat((b) => [...b, kata]); setKilat('#FF5C5C'); }
    setTimeout(() => setKilat(null), 400);
    kataBaru();
  };
  const sensor = useSensorMiring({
    aktif: fase === 'main',
    pantau: fase === 'siap' || fase === 'hitung', // kalibrasi netral selagi HP ditata di dahi
    onBawah: () => jawab(true),
    onAtas: () => jawab(false),
  });

  function mulaiMain() { kataBaru(); setFase('main'); t.mulai(durasi, () => setFase('jeda')); }
  function berikut() {
    if (gi + 1 >= antrean.length) return selesai();
    setGi(gi + 1); setBenar([]); setLewat([]); setFase('oper');
  }
  const benarRef = useRef(0); benarRef.current = benar.length;
  useEffect(() => { if (fase === 'jeda' && penebak) tambah(penebak.id, benarRef.current); }, [fase]); // eslint-disable-line react-hooks/exhaustive-deps
  // Keluar dari fullscreen/landscape saat bukan lagi di layar main & saat komponen dibongkar
  useEffect(() => { if (pernahPenuh.current && fase !== 'main' && fase !== 'hitung') tutupLayarPenuhLandscape(); }, [fase]);
  useEffect(() => () => tutupLayarPenuhLandscape(), []);

  const keluarDariGame = async () => {
    if (await popup.tanya('Keluar dari Dahi Kata? Poin giliran ini tidak dihitung.', { ya: 'Keluar', judul: 'Keluar permainan' })) {
      tutupLayarPenuhLandscape();
      keluar?.();
    }
  };

  if (fase === 'oper') return <OperHP pemain={penebak} warna={meta.warna} kecilNomor={`Giliran ${gi + 1} dari ${antrean.length}`} judul="Giliran menebak:" isi="Ambil HP, teman-temanmu akan memberi petunjuk." tombol="Aku siap!" onSiap={() => setFase('siap')} />;

  if (fase === 'siap') {
    return (
      <Layar2 warna={meta.warna}>
        <p className="font-bold">{penebak.avatar} {penebak.nama} · giliran {gi + 1} dari {antrean.length}</p>
        <Pesan emoji="🤳" judul="Taruh HP di dahi" isi="Setelah tekan Mulai: layar otomatis jadi landscape + fullscreen, lalu hitung mundur 3 detik untuk menaruh HP. Miring ke bawah = benar, ke atas = lewati." />
        <PanelSensor {...sensor} />
        <Tombol warna="#1A1033" onClick={async () => { await sensor.mintaIzin(); pernahPenuh.current = true; await bukaLayarPenuhLandscape(); setFase('hitung'); t.mulai(3000, mulaiMain); }}>Mulai!</Tombol>
      </Layar2>
    );
  }

  if (fase === 'hitung') {
    return (
      <div className="fixed inset-0 z-[60] grid place-items-center text-white" style={{ background: meta.warna }}>
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-2xl font-black">Taruh HP di dahimu — layar menghadap teman!</p>
          <div key={Math.ceil(t.sisa / 1000)} className="anim-pop text-[9rem] font-black leading-none">{Math.max(1, Math.ceil(t.sisa / 1000))}</div>
        </div>
        <TombolKeluar onClick={keluarDariGame} />
      </div>
    );
  }

  if (fase === 'jeda') {
    return (
      <Layar2 warna={meta.warna}>
        <Pesan emoji="⏰" judul="Waktu habis!" isi={`${penebak.nama} menjawab benar ${benar.length} kata`} />
        <Kartu className="text-center font-bold">{benar.length ? benar.join(' · ') : 'Belum ada yang benar 😅'}</Kartu>
        <Tombol warna="#1A1033" onClick={berikut}>{gi + 1 >= antrean.length ? 'Lihat hasil akhir 🏆' : 'Giliran berikutnya ➜'}</Tombol>
      </Layar2>
    );
  }

  // ───── MAIN: fullscreen + landscape, hanya kata + keluar + timer ─────
  const sensorMati = sensor.macet || ['ditolak', 'tidakAda'].includes(sensor.status);
  return (
    <div className="fixed inset-0 z-[60] flex flex-col transition-colors duration-200" style={{ background: kilat ?? meta.warna }}>
      <div className="flex items-center gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <BarSisa sisa={t.sisa} total={durasi} />
      </div>
      <div className="relative flex flex-1 flex-col items-center justify-center gap-2 overflow-hidden px-6 text-center">
        <p className="text-lg font-bold">Beri petunjuk ke {penebak.nama}</p>
        <div key={kata} className="anim-pop break-words font-black leading-tight" style={{ fontSize: 'clamp(3.5rem, 16vw, 10rem)' }}>{kata}</div>
        <p className="text-2xl font-black">✅ {benar.length}</p>
        {sensorMati && <p className="rounded-xl bg-white px-3 py-1 text-sm font-bold">Sensor tidak aktif — tombol cadangan muncul di bawah</p>}
      </div>
      {/* Tombol Benar/Lewati DIHAPUS — hanya sensor. Cadangan hanya bila perangkat tidak punya/izin sensor. */}
      {sensorMati && (
        <div className="grid grid-cols-2 gap-3 px-5 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Tombol cepat warna="#FF5C5C" onClick={() => jawab(false)}>⬆ Lewati</Tombol>
          <Tombol cepat warna="#2EE6A6" terang={false} onClick={() => jawab(true)}>⬇ Benar</Tombol>
        </div>
      )}
      <TombolKeluar onClick={keluarDariGame} />
    </div>
  );
}

function Layar2({ warna, children }) {
  return (
    <div style={{ background: warna }} className="min-h-dvh w-full text-[#1A1033]">
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))]">{children}</main>
    </div>
  );
}

function TombolKeluar({ onClick }) {
  return (
    <button onClick={onClick} aria-label="Keluar permainan"
      className="absolute right-3 top-3 z-10 min-h-[44px] rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-3 py-1 text-base font-black text-white shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]">
      ✕
    </button>
  );
}
