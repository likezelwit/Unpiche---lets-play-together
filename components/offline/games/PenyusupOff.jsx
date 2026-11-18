'use client';
// Siapa Penyusup? versi 1 HP: HP dioper satu per satu untuk melihat kata (kartu geser), lalu diskusi lisan & voting bersama.
// Revisi: ada timer untuk tiap pemain saat memberi petunjuk (habis → ganti orang) dan timer voting (habis → tidak ada
// yang diusir). Setelah voting, permainan lanjut lagi (petunjuk → voting …) sampai penyusup/Mr. White tereliminasi.
// Kata dipilih dari cadangan yang belum pernah keluar (tersimpan di HP) supaya tidak berulang. Bila pengaturan
// tanpa Penyusup (hanya Mr. White), kata "penyusup" tidak muncul di layar mana pun.
import { useEffect, useRef, useState } from 'react';
import { Layar, Tombol, Kartu, Pesan, BarWaktu } from '@/components/ui';
import { KartuLayarPenuh, IsiKataBesar, LembarKata } from '@/components/ui/interaksi';
import { OperHP, PilihPemain, acak, useTimer } from '../kit';
import { ambilKonten, kataTerpakai, tandaiKata } from '@/engine/konten.js';
import { normal } from '@/engine/util.js';
import { susunKomposisi } from '@/engine/games/penyusup.js';

const NAMA_PERAN = { warga: 'Warga', penyusup: 'Penyusup', mrwhite: 'Mr. White' };
const EMOJI_PERAN = { warga: '👤', penyusup: '🕵️', mrwhite: '🤫' };

function bagi(pemain, opsi) {
  // Pilih pasangan kata yang BELUM pernah keluar sebelumnya (anti kata berulang)
  const [pas] = ambilKonten('pasangan_kata', 1, { hindari: kataTerpakai() });
  tandaiKata([pas.kataWarga, pas.kataPenyusup]);
  const tukar = Math.random() < 0.5;
  const kataWarga = tukar ? pas.kataPenyusup : pas.kataWarga, kataPenyusup = tukar ? pas.kataWarga : pas.kataPenyusup;
  const ids = acak(pemain.map((p) => p.id));
  const k = susunKomposisi(ids.length, opsi.penyusup, opsi.mrWhite);
  const peran = {};
  ids.forEach((id, i) => { peran[id] = i < k.penyusup ? 'penyusup' : i < k.penyusup + k.mrWhite ? 'mrwhite' : 'warga'; });
  return {
    fase: 'bagi', langkah: 'oper', idx: 0, urutBagi: acak(pemain.map((p) => p.id)), peran, kataWarga, kataPenyusup, komposisi: k,
    hidup: [...ids], putaran: 1, urutBicara: [], bicara: 0, petunjuk: [], pilihan: null, diusir: null, pemenang: null, alasan: '', tebakan: '', salah: false,
  };
}

export default function PenyusupOff({ pemain, opsi, meta, tambah, selesai }) {
  const [g, setG] = useState(() => bagi(pemain, opsi));
  const [cek, setCek] = useState(null); // id pemain yang sedang cek kata
  const t = useTimer();
  const p = (id) => pemain.find((x) => x.id === id);
  const ubah = (x) => setG((a) => ({ ...a, ...x }));
  const kataDari = (id) => (g.peran[id] === 'mrwhite' ? null : g.peran[id] === 'penyusup' ? g.kataPenyusup : g.kataWarga);
  const K = g.komposisi;
  const adaPenyusup = K.penyusup > 0;
  const durPetunjuk = Math.max(10, Number(opsi.waktuPetunjuk) || 20) * 1000;
  const durVote = Math.max(10, Number(opsi.waktuVote) || 45) * 1000;
  const info = <p className="rounded-xl border-4 border-[#1A1033] bg-white px-3 py-2 text-center text-sm font-black">
    👤 Warga {K.warga}{adaPenyusup ? ` · 🕵️ Penyusup ${K.penyusup}` : ''}{K.mrWhite > 0 ? ` · 🤫 Mr. White ${K.mrWhite}` : ''}
  </p>;

  // Poin: warga menang → tiap warga +2 · penyusup/Mr. White menang → tiap penyusup/Mr. White +3
  function akhiri(pemenang, alasan, hidup = g.hidup) {
    pemain.forEach((x) => {
      const warga = g.peran[x.id] === 'warga';
      if (pemenang === 'warga' && warga) tambah(x.id, 2);
      if (pemenang === 'musuh' && !warga) tambah(x.id, 3);
    });
    ubah({ fase: 'akhir', hidup, pemenang, alasan });
  }
  function mulaiDiskusi(hidup, putaran) {
    ubah({ fase: 'diskusi', hidup, putaran, urutBicara: acak(hidup), bicara: 0, petunjuk: [], pilihan: null, diusir: null });
  }
  function cekMenang(hidup, putaran) {
    const warga = hidup.filter((id) => g.peran[id] === 'warga').length, musuh = hidup.length - warga;
    if (musuh === 0) return akhiri('warga', adaPenyusup ? 'Semua penyusup berhasil diusir!' : 'Mr. White berhasil diusir!', hidup);
    if (musuh >= warga) return akhiri('musuh', adaPenyusup ? 'Penyusup bertahan sampai akhir!' : 'Mr. White bertahan sampai akhir!', hidup);
    mulaiDiskusi(hidup, putaran); // siklus: petunjuk lagi → voting lagi, sampai musuh tereliminasi
  }

  // ───── Timer petunjuk per orang & timer voting ─────
  const majuRef = useRef(() => {});
  useEffect(() => {
    if (g.fase === 'diskusi') {
      t.mulai(durPetunjuk, () => majuRef.current('…')); // waktu habis → tandai "…" dan ganti pemain
    } else if (g.fase === 'vote') {
      t.mulai(durVote, () => ubah({ fase: 'hasilVote', diusir: null })); // waktu voting habis → tidak ada yang diusir
    }
    return () => t.henti(); // eslint-disable-line react-hooks/exhaustive-deps
  }, [g.fase, g.bicara]); // eslint-disable-line react-hooks/exhaustive-deps

  function majuBicara(kata) {
    const id = g.urutBicara[g.bicara];
    const petunjukBaru = [...g.petunjuk, { id, kata: kata || '✓' }];
    if (g.bicara + 1 >= g.urutBicara.length) ubah({ petunjuk: petunjukBaru, fase: 'vote', pilihan: null });
    else ubah({ petunjuk: petunjukBaru, bicara: g.bicara + 1 });
  }
  majuRef.current = majuBicara;

  // ───── 1) Bagi kata satu per satu ─────
  if (g.fase === 'bagi') {
    const cur = p(g.urutBagi[g.idx]);
    if (g.langkah === 'oper') {
      return <OperHP pemain={cur} warna={meta.warna} kecilNomor={`Pemain ${g.idx + 1} dari ${pemain.length}`} judul="Oper HP ke" isi="Pemain lain jangan mengintip ya!" tombol={`Aku ${cur.nama} — lihat kataku`} tengah={g.idx === 0 ? info : null} onSiap={() => ubah({ langkah: 'lihat' })} />;
    }
    const mr = g.peran[cur.id] === 'mrwhite';
    const lanjut = g.idx + 1 < pemain.length;
    // LAYAR PENUH + ATURAN BARU: tombol "Sudah hafal…" BARU MUNCUL setelah kartu ditarik (kata dilihat),
    // tombolnya menempel pada kartu: ikut naik & hilang saat kartu ditarik, muncul lagi saat dilepas.
    return (
      <KartuLayarPenuh tungguIntip
        judul={`KARTU ${cur.nama.toUpperCase()}`} petunjuk="Tarik kartu ke atas untuk melihat katamu. Lepas = kartu menutup lagi."
        atas={<IsiKataBesar kata={kataDari(cur.id)} mrWhite={mr} />}
        bawah={<Tombol warna="#1A1033" onClick={() => (lanjut ? ubah({ idx: g.idx + 1, langkah: 'oper' }) : mulaiDiskusi(g.hidup, g.putaran))}>
          {lanjut ? 'Sudah hafal — sembunyikan & oper ➜' : 'Sudah hafal — mulai diskusi ➜'}
        </Tombol>} />
    );
  }

  // ───── 2) Diskusi + timer petunjuk per orang ─────
  if (g.fase === 'diskusi') {
    const bicara = p(g.urutBicara[g.bicara]);
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Putaran {g.putaran} · petunjuk {g.bicara + 1} dari {g.urutBicara.length}</p>
        <h2 className="text-3xl font-black">Beri petunjuk satu per satu!</h2>
        <p className="font-medium">Yang giliran menyebut 1 kata petunjuk (lisan). Waktunya {opsi.waktuPetunjuk || 20} detik — habis otomatis ganti orang.</p>
        {info}
        <BarWaktu sisaMs={t.sisa} totalMs={durPetunjuk} />
        <Kartu className="flex flex-col gap-1">
          {g.urutBicara.map((id, i) => (
            <p key={id} className={`font-black ${i === g.bicara ? 'text-xl' : 'text-base opacity-70'}`}>
              {i === g.bicara ? '🗣️' : i < g.bicara ? '✅' : '⏳'} {i + 1}. {p(id).avatar} {p(id).nama}
              {g.petunjuk[i] ? ` — ${g.petunjuk[i].kata === '…' ? 'waktu habis' : 'sudah memberi petunjuk'}` : ''}
            </p>
          ))}
        </Kartu>
        <div className="grid grid-cols-2 gap-3">
          <Tombol warna="#1A1033" onClick={() => majuBicara(null)}>Sudah beri petunjuk ➜</Tombol>
          <Tombol warna="#FFFFFF" terang={false} disabled={g.bicara === 0 && g.petunjuk.length === 0} onClick={() => ubah({ petunjuk: g.urutBicara.map((id, i) => g.petunjuk[i] ?? { id, kata: '✓' }), fase: 'vote', pilihan: null })}>Lompat ke voting 🗳️</Tombol>
        </div>
        <div>
          <p className="mb-2 text-sm font-black">🔒 Lupa katamu? Ketuk namamu, lalu geser kartu:</p>
          <div className="flex flex-wrap gap-2">
            {g.hidup.map((id) => <button key={id} onClick={() => setCek(id)} className="rounded-full border-4 border-[#1A1033] bg-white px-3 py-1 font-black active:translate-y-[2px]">{p(id).avatar} {p(id).nama}</button>)}
          </div>
        </div>
        {cek && <LembarKata nama={p(cek).nama} kata={kataDari(cek)} mrWhite={g.peran[cek] === 'mrwhite'} onTutup={() => setCek(null)} />}
      </Layar>
    );
  }

  // ───── 3) Voting bersama + timer ─────
  if (g.fase === 'vote') {
    return (
      <Layar warna={meta.warna}>
        <h2 className="text-3xl font-black">Siapa yang diusir?</h2>
        <p className="font-medium">Hitung suara bersama (acungkan jari serentak), lalu ketuk orang yang paling banyak dipilih. Waktu {opsi.waktuVote || 45} detik — habis = tidak ada yang diusir.</p>
        {info}
        <BarWaktu sisaMs={t.sisa} totalMs={durVote} />
        <PilihPemain daftar={g.hidup.map(p)} pilihan={g.pilihan} onPilih={(id) => ubah({ pilihan: id })} />
        <div className="mt-auto flex flex-col gap-3">
          <Tombol warna="#FF5CA8" terang={false} disabled={!g.pilihan} onClick={() => {
            const peran = g.peran[g.pilihan], hidup = g.hidup.filter((x) => x !== g.pilihan);
            ubah({ fase: 'hasilVote', diusir: { id: g.pilihan, peran }, hidup });
          }}>🚪 Usir {g.pilihan ? p(g.pilihan).nama : '…'}</Tombol>
          <Tombol warna="#FFFFFF" terang={false} kecil onClick={() => ubah({ fase: 'hasilVote', diusir: null })}>🤝 Suara seri — tidak ada yang diusir</Tombol>
        </div>
      </Layar>
    );
  }

  // ───── 4) Hasil voting → siklus lanjut: petunjuk lagi → voting lagi ─────
  if (g.fase === 'hasilVote') {
    const d = g.diusir;
    return (
      <Layar warna={meta.warna}>
        {d ? (
          <>
            <Pesan emoji={EMOJI_PERAN[d.peran]} judul={`${p(d.id).nama} diusir!`} isi={`Ternyata dia ${adaPenyusup || d.peran !== 'penyusup' ? NAMA_PERAN[d.peran] : 'Warga'}.`} />
            {d.peran === 'mrwhite'
              ? <Tombol warna="#1A1033" onClick={() => ubah({ fase: 'tebak', tebakan: '', salah: false })}>🎯 Mr. White menebak kata warga</Tombol>
              : <Tombol warna="#1A1033" onClick={() => cekMenang(g.hidup, g.putaran)}>Lanjut: beri petunjuk lagi ➜</Tombol>}
          </>
        ) : (
          <>
            <Pesan emoji="🤝" judul="Tidak ada yang diusir" isi="Waktu habis / suara seri. Lanjut putaran berikutnya — beri petunjuk lagi!" />
            <Tombol warna="#1A1033" onClick={() => cekMenang(g.hidup, g.putaran)}>Lanjut: beri petunjuk lagi ➜</Tombol>
          </>
        )}
        {d && <p className="text-center font-bold">Sisa pemain: {g.hidup.length}</p>}
      </Layar>
    );
  }

  // ───── 5) Mr. White menebak ─────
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

  // ───── 6) Akhir ─────
  const sebutMusuh = adaPenyusup ? 'Penyusup' : 'Mr. White';
  return (
    <Layar warna={meta.warna}>
      <Pesan emoji={g.pemenang === 'warga' ? '🎉' : adaPenyusup ? '🕵️' : '🤫'} judul={g.pemenang === 'warga' ? 'Warga menang!' : `${sebutMusuh} menang!`} isi={g.alasan} />
      <Kartu className="flex flex-col gap-2">
        <p className="font-black">Kata warga: {g.kataWarga}{adaPenyusup ? ` · Kata penyusup: ${g.kataPenyusup}` : ''}</p>
        {pemain.map((x) => <p key={x.id} className="font-bold">{x.avatar} {x.nama}: {EMOJI_PERAN[g.peran[x.id]]} {NAMA_PERAN[g.peran[x.id]]}</p>)}
      </Kartu>
      <p className="text-center font-black">🎯 Poin: warga menang +2 · {sebutMusuh.toLowerCase()} menang +3 (tiap orang)</p>
      <Tombol warna="#1A1033" className="mt-auto" onClick={() => selesai(`${g.pemenang === 'warga' ? 'Warga' : sebutMusuh} menang. ${g.alasan}`)}>Lihat poin 🏆</Tombol>
    </Layar>
  );
}
