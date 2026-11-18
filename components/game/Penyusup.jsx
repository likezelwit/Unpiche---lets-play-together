'use client';
import { useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, BarWaktu, Pesan, Kartu } from '@/components/ui';
import { CekKata, KartuLayarPenuh, IsiKataBesar } from '@/components/ui/interaksi';

const NAMA_PERAN = { warga: 'Warga', penyusup: 'Penyusup', mrwhite: 'Mr. White' };

// Cek kata: kartu rahasia yang digeser ke atas (lihat components/ui/interaksi.jsx)
function KataSaya({ s }) { return <CekKata kata={s.kataSaya} mrWhite={s.mrWhite} />; }

function Komposisi({ k }) {
  if (!k) return null;
  // Hanya tampilkan "Penyusup" bila memang ada penyusup di komposisi (penyusup > 0).
  const bagian = [`👤 Warga ${k.warga}`];
  if (k.penyusup > 0) bagian.push(`🕵️ Penyusup ${k.penyusup}`);
  if (k.mrWhite > 0) bagian.push(`🤫 Mr. White ${k.mrWhite}`);
  return <p className="rounded-xl border-4 border-[#1A1033] bg-white px-3 py-2 text-center text-sm font-black">{bagian.join(' · ')}</p>;
}

function DaftarPetunjuk({ s }) {
  if (!s.petunjuk.length) return null;
  const grup = {};
  s.petunjuk.forEach((p) => { (grup[p.putaran] ||= []).push(p); });
  return (
    <Kartu className="flex flex-col gap-2">
      {Object.entries(grup).map(([putaran, daftar]) => (
        <div key={putaran}>
          <p className="text-xs font-black uppercase opacity-60">Putaran {putaran}</p>
          <div className="flex flex-wrap gap-2">
            {daftar.map((p, i) => <span key={i} className="rounded-lg border-2 border-[#1A1033] bg-[#FFE14D] px-2 py-1 font-black">{p.nama}: {p.kata}</span>)}
          </div>
        </div>
      ))}
    </Kartu>
  );
}

export default function Penyusup({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const [kata, setKata] = useState('');
  const [tebakan, setTebakan] = useState('');

  if (s.fase === 'peran') {
    // Layar penuh: kartu menutupi seluruh layar, tarik ke atas untuk melihat kata
    return (
      <KartuLayarPenuh
        atas={<IsiKataBesar kata={s.kataSaya} mrWhite={s.mrWhite} />}
        bawah={<><Komposisi k={s.komposisi} /><BarWaktu sisaMs={s.sisaMs} totalMs={15000} versi={s._n} /></>} />
    );
  }

  if (s.fase === 'petunjuk') {
    const giliranSaya = s.giliranId === idPemain && s.sayaHidup;
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Putaran {s.putaran}</p>
        <DaftarPetunjuk s={s} />
        {giliranSaya ? (
          <form onSubmit={(e) => { e.preventDefault(); aksi('petunjuk', { kata }); setKata(''); }} className="flex flex-col gap-3">
            <p className="text-2xl font-black">Giliranmu! Beri 1 kata petunjuk</p>
            <input value={kata} onChange={(e) => setKata(e.target.value)} maxLength={24} autoFocus placeholder="Satu kata saja…"
              className="rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-3 text-2xl font-bold outline-none" />
            <Tombol type="submit" warna="#1A1033" disabled={!kata.trim()}>Kirim petunjuk</Tombol>
          </form>
        ) : (
          <Pesan emoji="💭" judul={`Giliran ${s.giliranNama}`} isi="Tunggu petunjuknya, lalu curigai siapa yang janggal." anim={false} />
        )}
        <KataSaya s={s} />
        <BarWaktu sisaMs={s.sisaMs} totalMs={25000} versi={s._n} />
      </Layar>
    );
  }

  if (s.fase === 'voting') {
    const kandidat = s.pemain.filter((p) => s.hidup.includes(p.id) && p.id !== idPemain);
    return (
      <Layar warna={meta.warna}>
        <h2 className="text-3xl font-black">Siapa yang mencurigakan?</h2>
        <Komposisi k={s.komposisi} />
        <DaftarPetunjuk s={s} />
        {s.sayaHidup ? (
          <div className="grid grid-cols-2 gap-3">
            {kandidat.map((p) => (
              <Tombol key={p.id} warna={s.suaraSaya === p.id ? '#1A1033' : '#FFFFFF'} terang={s.suaraSaya === p.id} className="!px-2 !py-3 !text-lg" onClick={() => aksi('vote', { id: p.id })}>
                {p.avatar} {p.nama}{s.sudahVote.includes(p.id) ? ' ✔' : ''}
              </Tombol>
            ))}
          </div>
        ) : <Pesan emoji="👻" judul="Kamu sudah tersingkir" isi="Tonton saja dulu." anim={false} />}
        <p className="text-center font-bold">{s.sudahVote.length} dari {s.hidup.length} sudah memilih</p>
        <BarWaktu sisaMs={s.sisaMs} totalMs={45000} versi={s._n} />
      </Layar>
    );
  }

  if (s.fase === 'hasil_vote') {
    return (
      <Layar warna={meta.warna}>
        {s.diusir
          ? <Pesan emoji="🚪" judul={`${s.diusir.nama} diusir!`} isi={`Ternyata dia ${NAMA_PERAN[s.diusir.peran]}.`} />
          : <Pesan emoji="🤝" judul="Suara seri" isi="Tidak ada yang diusir. Lanjut putaran berikutnya!" />}
        <Kartu className="flex flex-col gap-1">
          {s.tally.map((t) => <p key={t.id} className="font-bold">{s.pemain.find((p) => p.id === t.id)?.nama}: {t.jumlah} suara</p>)}
        </Kartu>
      </Layar>
    );
  }

  if (s.fase === 'tebak_mrwhite') {
    return (
      <Layar warna={meta.warna}>
        {s.sayaDiusir ? (
          <form onSubmit={(e) => { e.preventDefault(); aksi('tebak', { kata: tebakan }); }} className="flex flex-1 flex-col justify-center gap-3">
            <Pesan emoji="🎯" judul="Kesempatan terakhir, Mr. White!" isi="Tebak kata yang dipegang para warga. Benar = kamu menang!" />
            <input value={tebakan} onChange={(e) => setTebakan(e.target.value)} placeholder="Tebakanmu…" autoFocus
              className="rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-3 text-2xl font-bold outline-none" />
            <Tombol type="submit" warna="#1A1033" disabled={!tebakan.trim()}>Tebak!</Tombol>
          </form>
        ) : <Pesan emoji="🤫" judul={`${s.diusir?.nama} (Mr. White) sedang menebak…`} isi="Semoga tebakannya salah!" />}
        <BarWaktu sisaMs={s.sisaMs} totalMs={30000} versi={s._n} />
      </Layar>
    );
  }

  // selesai: jika tak ada penyusup sama sekali (mr white saja), judul "Mr. White menang/kalah" & tak tampilkan kata penyusup.
  const adaPenyusup = s.ungkap?.adaPenyusup !== false;
  const judulAkhir = !adaPenyusup
    ? (s.pemenang === 'warga' ? 'Warga menang!' : 'Mr. White menang!')
    : (s.pemenang === 'warga' ? 'Warga menang!' : 'Penyusup menang!');
  return (
    <Layar warna={meta.warna}>
      <Pesan emoji={!adaPenyusup && s.pemenang !== 'warga' ? '🤫' : (s.pemenang === 'warga' ? '🎉' : '🕵️')} judul={judulAkhir} isi={s.alasan} />
      {s.ungkap && (
        <Kartu className="flex flex-col gap-2">
          <p className="font-black">Kata warga: {s.ungkap.kataWarga}{adaPenyusup ? ` · Kata penyusup: ${s.ungkap.kataPenyusup}` : ''}</p>
          {s.pemain.map((p) => <p key={p.id} className="font-bold">{p.avatar} {p.nama}: {NAMA_PERAN[s.ungkap.peran[p.id]]}</p>)}
        </Kartu>
      )}
    </Layar>
  );
}
