'use client';
// Sebut N versi 1 HP: sebut N hal dari kategori sebelum waktu habis; teman-teman menilai bersama.
// N (sebutan) bisa diatur host sampai 50. ronde & timer fleksibel.
import { useRef, useState } from 'react';
import { Layar, Tombol, Pesan } from '@/components/ui';
import { BarSisa, OperHP, useTimer, acak, buatAntrean, tukarGiliranAntrean } from '../kit';
import { ambilKonten } from '@/engine/konten.js';
import { putarSuara } from '@/lib/efek';

export default function SebutTigaOff({ pemain, opsi, meta, tambah, selesai }) {
  const [antrean, setAntrean] = useState(() => buatAntrean(pemain, opsi.ronde, acak));
  const daftar = useRef(ambilKonten('sebut_3', 100));
  const [gi, setGi] = useState(0);
  const [fase, setFase] = useState('oper'); // oper | main | nilai | hasil
  const [kategori, setKategori] = useState('');
  const [lolos, setLolos] = useState(false);
  const [hitung, setHitung] = useState(0);
  const t = useTimer();
  const pemainIni = pemain.find((p) => p.id === antrean[gi]);
  const durasi = Math.max(10, Math.min(180, opsi.durasi)) * 1000;
  const sebutan = Math.max(1, Math.min(50, Number(opsi.sebutan) || 3));
  const formatKategori = (teks) => String(teks || '').replace(/^sebut\s+\d+/i, `Sebut ${sebutan}`);

  function berikut() { if (gi + 1 >= antrean.length) return selesai(); setGi(gi + 1); setHitung(0); setFase('oper'); }

  if (fase === 'oper') {
    return (
      <OperHP
        pemain={pemainIni}
        warna={meta.warna}
        kecilNomor={`Giliran ${gi + 1} dari ${antrean.length}`}
        judul="Giliran menyebut:"
        isi={`Kamu punya ${opsi.durasi} detik untuk menyebut ${sebutan} hal.`}
        tombol="Aku siap — tampilkan kategori"
        onGantiPemain={(arah) => setAntrean((a) => tukarGiliranAntrean(a, gi, pemain, arah))}
        onSiap={() => {
          const raw = daftar.current.pop() ?? `Sebut ${sebutan} benda di sekitarmu`;
          setKategori(formatKategori(raw));
          setHitung(0);
          setFase('main');
          putarSuara('startTimer', { volume: 0.75 });
          t.mulai(durasi, () => { putarSuara('stopTimer', { volume: 0.7 }); setFase('nilai'); });
        }}
      />
    );
  }
  if (fase === 'hasil') {
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji={lolos ? '✅' : '❌'} judul={lolos ? `${pemainIni.nama} dapat 1 poin!` : 'Belum berhasil'} />
        <Tombol warna="#1A1033" onClick={berikut}>{gi + 1 >= antrean.length ? 'Lihat hasil akhir 🏆' : 'Giliran berikutnya ➜'}</Tombol>
      </Layar>
    );
  }
  if (fase === 'nilai') {
    return (
      <Layar warna={meta.warna}>
        <p className="text-lg font-black">{kategori}</p>
        <Pesan emoji="🧑‍⚖️" judul={`Apakah ${pemainIni.nama} berhasil?`} isi={`Harus ${sebutan} jawaban benar & sesuai kategori.`} anim={false} />
        <div className="grid grid-cols-2 gap-3">
          <Tombol tanpaSuara warna="#FF5CA8" terang={false} onClick={() => { putarSuara('fart', { volume: 0.75 }); setLolos(false); setFase('hasil'); }}>👎 Tidak</Tombol>
          <Tombol tanpaSuara warna="#2EE6A6" terang={false} onClick={() => { putarSuara('ding', { volume: 0.8 }); tambah(pemainIni.id, 1); setLolos(true); setFase('hasil'); }}>👍 Sah</Tombol>
        </div>
      </Layar>
    );
  }
  return (
    <Layar warna={meta.warna}>
      <BarSisa sisa={t.sisa} total={durasi} />
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <p className="text-lg font-bold">{pemainIni.avatar} {pemainIni.nama}</p>
        <div key={kategori} className="anim-pop text-4xl font-black leading-tight">{kategori}</div>
        <p className="text-xl font-black">Sebut {sebutan} jawaban!</p>
        <button
          type="button"
          onClick={() => { putarSuara('plus', { volume: 0.65 }); setHitung((c) => Math.min(sebutan, c + 1)); }}
          className="mt-1 rounded-2xl border-4 border-[#1A1033] bg-white px-6 py-3 text-2xl font-black tabular-nums shadow-[4px_4px_0_#1A1033] active:translate-y-[2px]"
        >
          ✋ Hitung: {hitung} / {sebutan}
        </button>
      </div>
      <Tombol cepat tanpaSuara warna="#1A1033" onClick={() => { t.henti(); putarSuara('whistle', { volume: 0.7 }); setFase('nilai'); }}>Sudah {sebutan}! ✋</Tombol>
    </Layar>
  );
}
