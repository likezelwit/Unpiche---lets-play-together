'use client';
// Siapa Dalangnya? versi 1 HP: HP dioper satu per satu untuk melihat kata/peran (kartu geser), lalu diskusi lisan & voting bersama.
import { useState } from 'react';
import { Layar, Tombol, Kartu, Pesan } from '@/components/ui';
import { KartuLayarPenuh, IsiKataBesar, LembarKata } from '@/components/ui/interaksi';
import { OperHP, PilihPemain, acak, tukarGiliranAntrean } from '../kit';
import { ambilKonten } from '@/engine/konten.js';
import { normal } from '@/engine/util.js';
import { susunKomposisi } from '@/engine/games/penyusup.js';

const EMOJI_PERAN = { warga: '👤', penyusup: '🕵️', mrwhite: '🤫' };

// Riwayat pasangan kata yang sudah dipakai sesi ini (modul-level, bertahan selama tab terbuka).
const riwayatPasangan = new Set();
const kunciPasangan = (a, b) => `${a}|${b}`;

function bagi(pemain, opsi) {
  const modePeran = opsi.modePeran === 'atur_peran' ? 'atur_peran' : 'klasik';
  const ids = acak(pemain.map((p) => p.id));
  const peran = {};

  if (modePeran === 'atur_peran') {
    const k = susunKomposisi(ids.length, Math.max(1, Number(opsi.penyusup) || 1), 0);
    ids.forEach((id, i) => { peran[id] = i < k.penyusup ? 'penyusup' : 'warga'; });
    return {
      modePeran, fase: 'bagi', langkah: 'oper', idx: 0, urutBagi: acak(pemain.map((p) => p.id)),
      peran, kataWarga: '', kataPenyusup: '', komposisi: k,
      hidup: [...ids], putaran: 1, urutBicara: acak(ids), pilihan: null, diusir: null, pemenang: null, alasan: '', tebakan: '', salah: false,
    };
  }

  // Mode Klasik: ambil pasangan kata yang belum terpakai di riwayat.
  const kandidat = ambilKonten('pasangan_kata', 200);
  const belumTerpakai = kandidat.filter((p) => !riwayatPasangan.has(kunciPasangan(p.kataWarga, p.kataPenyusup)));
  const pas = (belumTerpakai.length ? belumTerpakai : kandidat)[0] ?? { kataWarga: 'Kucing', kataPenyusup: 'Lemari' };
  riwayatPasangan.add(kunciPasangan(pas.kataWarga, pas.kataPenyusup));
  const tukar = Math.random() < 0.5;
  const kataWarga = tukar ? pas.kataPenyusup : pas.kataWarga, kataPenyusup = tukar ? pas.kataWarga : pas.kataPenyusup;
  const k = susunKomposisi(ids.length, opsi.penyusup, opsi.mrWhite);
  ids.forEach((id, i) => { peran[id] = i < k.penyusup ? 'penyusup' : i < k.penyusup + k.mrWhite ? 'mrwhite' : 'warga'; });
  return {
    modePeran, fase: 'bagi', langkah: 'oper', idx: 0, urutBagi: acak(pemain.map((p) => p.id)),
    peran, kataWarga, kataPenyusup, komposisi: k,
    hidup: [...ids], putaran: 1, urutBicara: acak(ids), pilihan: null, diusir: null, pemenang: null, alasan: '', tebakan: '', salah: false,
  };
}

export default function PenyusupOff({ pemain, opsi, meta, tambah, selesai }) {
  const [g, setG] = useState(() => bagi(pemain, opsi));
  const [cek, setCek] = useState(null);
  const p = (id) => pemain.find((x) => x.id === id);
  const ubah = (x) => setG((a) => ({ ...a, ...x }));
  const isAturPeran = g.modePeran === 'atur_peran';
  const NAMA_PERAN = { warga: 'Warga', penyusup: isAturPeran ? 'Impostor' : 'Penyusup', mrwhite: 'Mr. White' };
  const kataDari = (id) => (isAturPeran || g.peran[id] === 'mrwhite' ? null : g.peran[id] === 'penyusup' ? g.kataPenyusup : g.kataWarga);
  const bacakanDari = (id) => {
    const peranId = g.peran[id];
    if (isAturPeran) return `Peranmu adalah ${peranId === 'warga' ? 'Warga' : 'Impostor'}`;
    if (peranId === 'mrwhite') return 'Kamu Mister White, kamu tidak punya kata';
    return `Katamu adalah ${kataDari(id)}`;
  };
  const K = g.komposisi;
  const bagianInfo = [`👤 Warga ${K.warga}`];
  if (K.penyusup > 0) bagianInfo.push(`🕵️ ${isAturPeran ? 'Impostor' : 'Penyusup'} ${K.penyusup}`);
  if (!isAturPeran && K.mrWhite > 0) bagianInfo.push(`🤫 Mr. White ${K.mrWhite}`);
  const info = <p className="rounded-xl border-4 border-[#1A1033] bg-white px-3 py-2 text-center text-sm font-black">{bagianInfo.join(' · ')}</p>;

  function akhiri(pemenang, alasan, hidup = g.hidup) {
    pemain.forEach((x) => {
      const warga = g.peran[x.id] === 'warga';
      if (pemenang === 'warga' && warga) tambah(x.id, 2);
      if (pemenang === 'musuh' && !warga) tambah(x.id, 3);
    });
    ubah({ fase: 'akhir', hidup, pemenang, alasan });
  }
  function cekMenang(hidup, putaran) {
    const warga = hidup.filter((id) => g.peran[id] === 'warga').length, musuh = hidup.length - warga;
    if (musuh === 0) return akhiri('warga', isAturPeran ? 'Semua Impostor berhasil ditemukan!' : 'Semua penyusup berhasil diusir!', hidup);
    if (musuh >= warga) return akhiri('musuh', isAturPeran ? 'Impostor bertahan sampai akhir!' : 'Penyusup bertahan sampai akhir!', hidup);
    ubah({ fase: 'diskusi', hidup, putaran: putaran + 1, urutBicara: acak(hidup), pilihan: null, diusir: null });
  }

  // ───── 1) Bagi kata/peran satu per satu
  if (g.fase === 'bagi') {
    const cur = p(g.urutBagi[g.idx]);
    if (g.langkah === 'oper') {
      return (
        <OperHP
          pemain={cur}
          warna={meta.warna}
          kecilNomor={`Pemain ${g.idx + 1} dari ${pemain.length}`}
          judul="Oper HP ke"
          isi="Pemain lain jangan mengintip ya!"
          tombol={`Aku ${cur.nama || 'pemain ini'} — ${isAturPeran ? 'lihat peranku' : 'lihat kataku'}`}
          tengah={g.idx === 0 ? info : null}
          onGantiPemain={(arah) => ubah({ urutBagi: tukarGiliranAntrean(g.urutBagi, g.idx, pemain, arah) })}
          onSiap={() => ubah({ langkah: 'lihat' })}
        />
      );
    }
    const mr = !isAturPeran && g.peran[cur.id] === 'mrwhite';
    const lanjut = g.idx + 1 < pemain.length;
    return (
      <KartuLayarPenuh
        key={cur.id}
        judul={`KARTU ${(cur.nama || 'PEMAIN').toUpperCase()}`}
        petunjuk={isAturPeran ? 'Tarik kartu ke atas untuk melihat peranmu. Lepas = kartu menutup lagi.' : 'Tarik kartu ke atas untuk melihat katamu. Lepas = kartu menutup lagi.'}
        teksBacakan={bacakanDari(cur.id)}
        atas={<IsiKataBesar kata={kataDari(cur.id)} mrWhite={mr} modePeran={g.modePeran} peran={g.peran[cur.id]} />}
        bawah={<Tombol warna="#1A1033" onClick={() => (lanjut ? ubah({ idx: g.idx + 1, langkah: 'oper' }) : ubah({ fase: 'diskusi' }))}>
          {lanjut ? 'Sudah hafal — sembunyikan & oper ➜' : 'Sudah hafal — mulai diskusi ➜'}
        </Tombol>} />
    );
  }

  // ───── 2) Diskusi
  if (g.fase === 'diskusi') {
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Putaran {g.putaran}</p>
        <h2 className="text-3xl font-black">{isAturPeran ? 'Diskusi & tebak Impostor!' : 'Beri petunjuk satu per satu!'}</h2>
        <p className="font-medium">
          {isAturPeran
            ? 'Mode Atur Peranku aktif (tanpa kata rahasia). Diskusikan & cari siapa Impostornya!'
            : 'Tiap orang menyebut 1 kata petunjuk (lisan) sesuai urutan, lalu diskusikan siapa yang janggal.'}
        </p>
        {info}
        <Kartu className="flex flex-col gap-2">
          {g.urutBicara.map((id, i) => <p key={id} className="font-black">{i + 1}. {p(id).avatar} {p(id).nama}</p>)}
        </Kartu>
        <div>
          <p className="mb-2 text-sm font-black">🔒 {isAturPeran ? 'Lupa peranmu? Ketuk namamu, lalu geser kartu:' : 'Lupa katamu? Ketuk namamu, lalu geser kartu:'}</p>
          <div className="flex flex-wrap gap-2">
            {g.hidup.map((id) => <button key={id} onClick={() => setCek(id)} className="rounded-full border-4 border-[#1A1033] bg-white px-3 py-1 font-black active:translate-y-[2px]">{p(id).avatar} {p(id).nama}</button>)}
          </div>
        </div>
        {cek && <LembarKata nama={p(cek).nama} kata={kataDari(cek)} mrWhite={!isAturPeran && g.peran[cek] === 'mrwhite'} modePeran={g.modePeran} peran={g.peran[cek]} teksBacakan={bacakanDari(cek)} onTutup={() => setCek(null)} />}
        <Tombol warna="#1A1033" className="mt-auto" onClick={() => ubah({ fase: 'vote', pilihan: null })}>🗳️ Mulai voting</Tombol>
      </Layar>
    );
  }

  // ───── 3) Voting bersama
  if (g.fase === 'vote') {
    return (
      <Layar warna={meta.warna}>
        <h2 className="text-3xl font-black">Siapa yang diusir?</h2>
        <p className="font-medium">Hitung suara bersama (acungkan jari serentak), lalu ketuk orang yang paling banyak dipilih.</p>
        <PilihPemain daftar={g.hidup.map(p)} pilihan={g.pilihan} onPilih={(id) => ubah({ pilihan: id })} />
        <div className="mt-auto flex flex-col gap-3">
          <Tombol warna="#FF5CA8" terang={false} disabled={!g.pilihan} onClick={() => {
            const peran = g.peran[g.pilihan], hidup = g.hidup.filter((x) => x !== g.pilihan);
            ubah({ fase: 'hasilVote', diusir: { id: g.pilihan, peran }, hidup });
          }}>🚪 Usir {g.pilihan ? p(g.pilihan).nama : '…'}</Tombol>
          <Tombol warna="#FFFFFF" terang={false} kecil onClick={() => cekMenang(g.hidup, g.putaran)}>🤝 Suara seri — tidak ada yang diusir</Tombol>
        </div>
      </Layar>
    );
  }

  // ───── 4) Hasil voting
  if (g.fase === 'hasilVote') {
    const d = g.diusir;
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji={EMOJI_PERAN[d.peran]} judul={`${p(d.id).nama} diusir!`} isi={`Ternyata dia ${NAMA_PERAN[d.peran]}.`} />
        {!isAturPeran && d.peran === 'mrwhite'
          ? <Tombol warna="#1A1033" onClick={() => ubah({ fase: 'tebak', tebakan: '', salah: false })}>🎯 Mr. White menebak kata warga</Tombol>
          : <Tombol warna="#1A1033" onClick={() => cekMenang(g.hidup, g.putaran)}>Lanjut ➜</Tombol>}
      </Layar>
    );
  }

  // ───── 5) Mr. White menebak
  if (g.fase === 'tebak') {
    return (
      <Layar warna={meta.warna}>
        <form className="flex flex-1 flex-col justify-center gap-3" onSubmit={(e) => {
          e.preventDefault();
          if (normal(g.tebakan) === normal(g.kataWarga)) akhiri('musuh', 'Mr. White berhasil menebak kata warga!');
          else cekMenang(g.hidup, g.putaran);
        }}>
          <Pesan emoji="🎯" judul={`Kesempatan terakhir, ${p(g.diusir.id).nama}!`} isi="Tebak kata yang dipegang para warga. Benar = pihakmu menang!" />
          <input value={g.tebakan} onChange={(e) => ubah({ tebakan: e.target.value })} placeholder="Tebakanmu…" autoFocus
            className="rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-3 text-2xl font-bold outline-none" />
          <Tombol cepat type="submit" warna="#1A1033" disabled={!g.tebakan.trim()}>Tebak!</Tombol>
        </form>
      </Layar>
    );
  }

  // ───── 6) Akhir
  const adaPenyusup = g.komposisi.penyusup > 0;
  const judulAkhir = !adaPenyusup && g.pemenang !== 'warga'
    ? 'Mr. White menang!'
    : (g.pemenang === 'warga' ? 'Warga menang!' : isAturPeran ? 'Impostor menang!' : 'Penyusup menang!');
  const emojiAkhir = !adaPenyusup && g.pemenang !== 'warga' ? '🤫' : (g.pemenang === 'warga' ? '🎉' : '🕵️');
  return (
    <Layar warna={meta.warna}>
      <Pesan emoji={emojiAkhir} judul={judulAkhir} isi={g.alasan} />
      <Kartu className="flex flex-col gap-2">
        {!isAturPeran && <p className="font-black">Kata warga: {g.kataWarga}{adaPenyusup ? ` · Kata penyusup: ${g.kataPenyusup}` : ''}</p>}
        {pemain.map((x) => <p key={x.id} className="font-bold">{x.avatar} {x.nama}: {EMOJI_PERAN[g.peran[x.id]]} {NAMA_PERAN[g.peran[x.id]]}</p>)}
      </Kartu>
      <p className="text-center font-black">🎯 Poin: warga menang +2 · {isAturPeran ? 'impostor' : 'penyusup/Mr. White'} menang +3 (tiap orang)</p>
      <Tombol warna="#1A1033" className="mt-auto" onClick={() => selesai(`${judulAkhir} ${g.alasan}`)}>Lihat poin 🏆</Tombol>
    </Layar>
  );
}
