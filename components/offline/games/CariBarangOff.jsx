'use client';
// Cari Barangnya! versi 1 HP: target DI-GACHA dulu (berganti-ganti lalu berhenti), BARU timer mulai berjalan.
import { useRef, useState } from 'react';
import { Layar, Tombol, Pesan } from '@/components/ui';
import GachaTeks from '@/components/warna/GachaTeks';
import { BarSisa, PilihPemain, useTimer, acak } from '../kit';
import { ambilKonten } from '@/engine/konten.js';

export default function CariBarangOff({ pemain, opsi, meta, tambah, selesai }) {
  const items = useRef(ambilKonten('cari_barang', 50));
  const [ronde, setRonde] = useState(1);
  const [target, setTarget] = useState(() => items.current.pop());
  const [fase, setFase] = useState('siap'); // siap | gacha | cari | pilih | nilai | hasil
  const [penantang, setPenantang] = useState(null);
  const [terkunci, setTerkunci] = useState([]);
  const [info, setInfo] = useState('');
  const sisaCari = useRef(opsi.durasi * 1000);
  const t = useTimer();
  const durasi = opsi.durasi * 1000;
  const p = (id) => pemain.find((x) => x.id === id);
  // kandidat gacha: target asli + beberapa item lain, diacak
  const kandidat = useRef(acak([target, ...items.current.slice(0, 7)]));

  const mulaiCari = (ms) => { setFase('cari'); t.mulai(ms, () => hasil('Waktu habis, belum ada yang menemukan.')); };
  function hasil(pesan) { t.henti(); setInfo(pesan); setFase('hasil'); }
  function berikut() {
    if (ronde >= opsi.ronde) return selesai();
    const baru = items.current.pop() ?? 'Benda apa saja yang berwarna biru';
    setRonde(ronde + 1); setTarget(baru); kandidat.current = acak([baru, ...items.current.slice(0, 7)]);
    setTerkunci([]); setPenantang(null); setFase('siap'); sisaCari.current = durasi;
  }

  if (fase === 'siap') {
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Ronde {ronde} dari {opsi.ronde}</p>
        <Pesan emoji="🎰" judul="Siap mencari?" isi="Saat target digacha dan berhenti, timer langsung berjalan. Berlomba cari bendanya!" />
        <Tombol warna="#1A1033" onClick={() => setFase('gacha')}>Gacha target! 🎰</Tombol>
      </Layar>
    );
  }
  if (fase === 'gacha') {
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Ronde {ronde} dari {opsi.ronde}</p>
        <GachaTeks kandidat={kandidat.current} target={target} onSelesai={() => mulaiCari(durasi)} />
      </Layar>
    );
  }
  if (fase === 'hasil') {
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji={info.includes('poin') ? '🏅' : '⌛'} judul={info.includes('poin') ? 'Ada pemenang!' : 'Ronde selesai'} isi={info} />
        <Tombol warna="#1A1033" onClick={berikut}>{ronde >= opsi.ronde ? 'Lihat hasil akhir 🏆' : 'Ronde berikutnya ➜'}</Tombol>
      </Layar>
    );
  }
  if (fase === 'pilih') {
    return (
      <Layar warna={meta.warna}>
        <h2 className="text-3xl font-black">Siapa yang menemukan?</h2>
        <PilihPemain daftar={pemain.filter((x) => !terkunci.includes(x.id))} onPilih={(id) => { setPenantang(id); setFase('nilai'); }} />
        <Tombol cepat warna="#FFFFFF" terang={false} kecil className="mt-auto" onClick={() => mulaiCari(Math.max(1000, sisaCari.current))}>↩ Batal, lanjut mencari</Tombol>
      </Layar>
    );
  }
  if (fase === 'nilai') {
    return (
      <Layar warna={meta.warna}>
        <p className="text-lg font-black">Mencari: {target}</p>
        <Pesan emoji="🧐" judul={`${p(penantang).nama} bilang sudah ketemu`} isi="Teman-teman, lihat buktinya. Sah atau tidak?" />
        <div className="grid grid-cols-2 gap-3">
          <Tombol warna="#FF5CA8" terang={false} onClick={() => {
            const k = [...terkunci, penantang]; setTerkunci(k); setPenantang(null);
            if (sisaCari.current > 4000 && k.length < pemain.length) mulaiCari(sisaCari.current); else hasil('Tidak ada yang berhasil.');
          }}>👎 Tidak sah</Tombol>
          <Tombol warna="#2EE6A6" terang={false} onClick={() => { tambah(penantang, 2); hasil(`${p(penantang).nama} dapat 2 poin!`); }}>👍 Sah (+2)</Tombol>
        </div>
      </Layar>
    );
  }
  return (
    <Layar warna={meta.warna}>
      <p className="font-bold">Ronde {ronde} dari {opsi.ronde}</p>
      <BarSisa sisa={t.sisa} total={durasi} />
      <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
        <p className="text-lg font-black">Cari secepatnya</p>
        <div key={target} className="anim-pop text-5xl font-black leading-tight">{target}</div>
      </div>
      <Tombol cepat warna="#1A1033" className="!py-6 !text-3xl" onClick={() => { sisaCari.current = t.jeda(); navigator.vibrate?.(50); setFase('pilih'); }}>KETEMU! 🙋</Tombol>
    </Layar>
  );
}
