'use client';
// Siapa Dalangnya? versi 1 HP: HP dioper satu per satu untuk melihat peran/kata (kartu geser), lalu diskusi lisan & voting.
// Dukung mode: klasik (ada kata + Mr. White opsional) & aturPeranku (hanya label peran, tak ada kata, tak ada Mr. White).
import { useEffect, useState } from 'react';
import { Layar, Tombol, Kartu, Pesan } from '@/components/ui';
import { KartuLayarPenuh, IsiKataBesar, LembarKata } from '@/components/ui/interaksi';
import { OperHP, PilihPemain, acak } from '../kit';
import { ambilKonten } from '@/engine/konten.js';
import { normal } from '@/engine/util.js';
import { susunKomposisi } from '@/engine/games/penyusup.js';
import { bacakan, hentikanBacakan } from '@/lib/efek';

const NAMA_PERAN = { warga: 'Warga', penyusup: 'Dalang', mrwhite: 'Mr. White' };
const EMOJI_PERAN = { warga: '👤', penyusup: '🎭', mrwhite: '🤫' };

// Riwayat pasangan kata yang sudah dipakai sesi ini (modul-level, bertahan selama tab terbuka).
// Memastikan kata tak terulang antar permainan, supaya game tidak gampang ditebak / bosan.
const riwayatPasangan = new Set();
const kunciPasangan = (a, b) => `${a}|${b}`;

function bagi(pemain, opsi) {
  const aturPeranku = opsi.mode === 'aturPeranku';
  // Ambil beberapa pasangan, lalu pilih yang belum terpakai di riwayat (hanya mode klasik yang butuh kata).
  const kandidat = ambilKonten('pasangan_kata', 200);
  const belumTerpakai = kandidat.filter((p) => !riwayatPasangan.has(kunciPasangan(p.kataWarga, p.kataPenyusup)));
  const pas = (belumTerpakai.length ? belumTerpakai : kandidat)[0] ?? { kataWarga: 'Kucing', kataPenyusup: 'Lemari' };
  riwayatPasangan.add(kunciPasangan(pas.kataWarga, pas.kataPenyusup));
  const tukar = Math.random() < 0.5;
  const kataWarga = aturPeranku ? '' : (tukar ? pas.kataPenyusup : pas.kataWarga);
  const kataPenyusup = aturPeranku ? '' : (tukar ? pas.kataWarga : pas.kataPenyusup);
  const ids = acak(pemain.map((p) => p.id));
  const k = susunKomposisi(ids.length, opsi.penyusup, aturPeranku ? 0 : opsi.mrWhite);
  const peran = {};
  ids.forEach((id, i) => { peran[id] = i < k.penyusup ? 'penyusup' : i < k.penyusup + k.mrWhite ? 'mrwhite' : 'warga'; });
  return {
    aturPeranku, fase: 'bagi', langkah: 'oper', idx: 0, urutBagi: acak(pemain.map((p) => p.id)), peran, kataWarga, kataPenyusup, komposisi: k,
    hidup: [...ids], putaran: 1, urutBicara: acak(ids), pilihan: null, diusir: null, pemenang: null, alasan: '', tebakan: '', salah: false,
  };
}

export default function PenyusupOff({ pemain, opsi, meta, tambah, selesai }) {
  const [g, setG] = useState(() => bagi(pemain, opsi));
  const [cek, setCek] = useState(null); // id pemain yang sedang cek kata
  const p = (id) => pemain.find((x) => x.id === id);
  const ubah = (x) => setG((a) => ({ ...a, ...x }));
  const kataDari = (id) => g.aturPeranku ? null : (g.peran[id] === 'mrwhite' ? null : g.peran[id] === 'penyusup' ? g.kataPenyusup : g.kataWarga);
  const K = g.komposisi;
  // Hanya tampilkan "Dalang" bila memang ada di komposisi.
  const bagianInfo = [`👤 Warga ${K.warga}`];
  if (K.penyusup > 0) bagianInfo.push(`🎭 Dalang ${K.penyusup}`);
  if (K.mrWhite > 0) bagianInfo.push(`🤫 Mr. White ${K.mrWhite}`);
  const info = <p className="rounded-xl border-4 border-[#1A1033] bg-white px-3 py-2 text-center text-sm font-black">{bagianInfo.join(' · ')}</p>;

  // Hentikan TTS saat keluar fase bagi.
  useEffect(() => { if (g.fase !== 'bagi') hentikanBacakan(); }, [g.fase]);
  useEffect(() => () => hentikanBacakan(), []);

  // Poin: warga menang → tiap warga +2 · penyusup/Mr. White menang → tiap penyusup/Mr. White +3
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
    if (musuh === 0) return akhiri('warga', 'Semua penyusup berhasil diusir!', hidup);
    if (musuh >= warga) return akhiri('musuh', 'Penyusup bertahan sampai akhir!', hidup);
    ubah({ fase: 'diskusi', hidup, putaran: putaran + 1, urutBicara: acak(hidup), pilihan: null, diusir: null });
  }

  // ───── 1) Bagi peran/kata satu per satu
  if (g.fase === 'bagi') {
    const cur = p(g.urutBagi[g.idx]);
    if (g.langkah === 'oper') {
      return <OperHP pemain={cur} warna={meta.warna} kecilNomor={`Pemain ${g.idx + 1} dari ${pemain.length}`} judul="Oper HP ke" isi="Pemain lain jangan mengintip ya!" tombol={`Aku ${cur.nama} — lihat ${g.aturPeranku ? 'peranku' : 'kataku'}`} tengah={g.idx === 0 ? info : null} onSiap={() => ubah({ langkah: 'lihat' })} />;
    }
    const lanjut = g.idx + 1 < pemain.length;
    // Mode aturPeranku: tampilkan label peran saja (Warga/Dalang), tak ada kata.
    if (g.aturPeranku) {
      const peran = g.peran[cur.id];
      const label = NAMA_PERAN[peran];
      const emoji = EMOJI_PERAN[peran];
      return (
        <>
          <KartuLayarPenuh
            judul={`PERAN ${cur.nama.toUpperCase()}`} petunjuk="Tarik kartu ke atas untuk melihat peranmu. Lepas = kartu menutup lagi."
            atas={<><div className="text-8xl">{emoji}</div><p className="text-5xl font-black leading-tight">{label}</p><p className="text-lg font-bold opacity-70">Mode atur peranku — tak ada kata rahasia.</p></>}
            bawah={<Tombol warna="#1A1033" onClick={() => (lanjut ? ubah({ idx: g.idx + 1, langkah: 'oper' }) : ubah({ fase: 'diskusi' }))}>
              {lanjut ? 'Sudah hafal — sembunyikan & oper ➜' : 'Sudah hafal — mulai diskusi ➜'}
            </Tombol>} />
          <button onClick={() => bacakan(`Peranmu ${label}`)} aria-label="Bacakan peran"
            className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-50 grid h-14 w-14 place-items-center rounded-full border-4 border-[#1A1033] bg-[#FFE14D] text-2xl shadow-[4px_4px_0_#1A1033] active:translate-y-[2px]">🔊</button>
        </>
      );
    }
    const mr = g.peran[cur.id] === 'mrwhite';
    // LAYAR PENUH: kartu menutupi seluruh layar, tarik ke atas untuk melihat kata
    return (
      <>
        <KartuLayarPenuh
          judul={`KARTU ${cur.nama.toUpperCase()}`} petunjuk="Tarik kartu ke atas untuk melihat katamu. Lepas = kartu menutup lagi."
          atas={<IsiKataBesar kata={kataDari(cur.id)} mrWhite={mr} />}
          bawah={<Tombol warna="#1A1033" onClick={() => (lanjut ? ubah({ idx: g.idx + 1, langkah: 'oper' }) : ubah({ fase: 'diskusi' }))}>
            {lanjut ? 'Sudah hafal — sembunyikan & oper ➜' : 'Sudah hafal — mulai diskusi ➜'}
          </Tombol>} />
        <button onClick={() => bacakan(mr ? 'Kamu Mr. White, tidak punya kata' : kataDari(cur.id))} aria-label="Bacakan kata"
          className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-50 grid h-14 w-14 place-items-center rounded-full border-4 border-[#1A1033] bg-[#FFE14D] text-2xl shadow-[4px_4px_0_#1A1033] active:translate-y-[2px]">🔊</button>
      </>
    );
  }

  // ───── 2) Diskusi
  if (g.fase === 'diskusi') {
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Putaran {g.putaran}</p>
        <h2 className="text-3xl font-black">Beri petunjuk satu per satu!</h2>
        <p className="font-medium">Tiap orang menyebut 1 kata petunjuk (lisan) sesuai urutan, lalu diskusikan siapa yang janggal.</p>
        {info}
        <Kartu className="flex flex-col gap-2">
          {g.urutBicara.map((id, i) => <p key={id} className="font-black">{i + 1}. {p(id).avatar} {p(id).nama}</p>)}
        </Kartu>
        <div>
          <p className="mb-2 text-sm font-black">🔒 Lupa {g.aturPeranku ? 'peranmu' : 'katamu'}? Ketuk namamu, lalu geser kartu:</p>
          <div className="flex flex-wrap gap-2">
            {g.hidup.map((id) => <button key={id} onClick={() => setCek(id)} className="rounded-full border-4 border-[#1A1033] bg-white px-3 py-1 font-black active:translate-y-[2px]">{p(id).avatar} {p(id).nama}</button>)}
          </div>
        </div>
        {cek && (g.aturPeranku
          ? <Layar warna={meta.warna}><div className="flex flex-1 flex-col items-center justify-center gap-3 text-center"><div className="text-8xl">{EMOJI_PERAN[g.peran[cek]]}</div><p className="text-5xl font-black">{NAMA_PERAN[g.peran[cek]]}</p><button onClick={() => setCek(null)} className="mt-4 min-h-[56px] rounded-xl border-4 border-[#1A1033] bg-[#1A1033] px-5 text-white font-black">✕ Tutup</button></div></Layar>
          : <LembarKata nama={p(cek).nama} kata={kataDari(cek)} mrWhite={g.peran[cek] === 'mrwhite'} onTutup={() => setCek(null)} />)}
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
        {d.peran === 'mrwhite'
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

  // ───── 6) Akhir — jika tak ada penyusup (mr white saja), tak tampilkan kata penyusup & judul sesuaikan.
  const adaPenyusup = g.komposisi.penyusup > 0;
  const judulAkhir = !adaPenyusup && g.pemenang !== 'warga' ? 'Mr. White menang!' : (g.pemenang === 'warga' ? 'Warga menang!' : 'Dalang menang!');
  const emojiAkhir = !adaPenyusup && g.pemenang !== 'warga' ? '🤫' : (g.pemenang === 'warga' ? '🎉' : '🎭');
  return (
    <Layar warna={meta.warna}>
      <Pesan emoji={emojiAkhir} judul={judulAkhir} isi={g.alasan} />
      <Kartu className="flex flex-col gap-2">
        <p className="font-black">{g.aturPeranku ? '' : `Kata warga: ${g.kataWarga}${adaPenyusup ? ` · Kata dalang: ${g.kataPenyusup}` : ''}`}</p>
        {pemain.map((x) => <p key={x.id} className="font-bold">{x.avatar} {x.nama}: {EMOJI_PERAN[g.peran[x.id]]} {NAMA_PERAN[g.peran[x.id]]}</p>)}
      </Kartu>
      <p className="text-center font-black">🎯 Poin: warga menang +2 · dalang/Mr. White menang +3 (tiap orang)</p>
      <Tombol warna="#1A1033" className="mt-auto" onClick={() => selesai(`${judulAkhir} ${g.alasan}`)}>Lihat poin 🏆</Tombol>
    </Layar>
  );
}
