// games/penyusup.js — Inspirasi: Undercover. Peran: Warga, Penyusup (kata mirip), Mr. White (tanpa kata).
// Revisi: durasi fase petunjuk & voting bisa diatur host (10 dtk – 5 mnt), dan bila ditandai "otomatis"
// sistem yang membagi jumlah peran sesuai jumlah pemain (tetap bisa diubah manual).
import { acak, normal, sisa, buatPengatur } from '../util.js';

/** Batas penyusup + Mr. White: warga harus tetap lebih banyak dari mereka. */
export const batasMusuh = (jumlah) => Math.max(1, Math.floor((jumlah - 1) / 2));

/** Susun jumlah peran yang aman untuk `jumlah` pemain: total musuh minimal 1, dan warga selalu lebih banyak. */
export function susunKomposisi(jumlah, penyusup, mrWhite) {
  let p = Math.max(0, Number(penyusup) || 0), m = Math.max(0, Number(mrWhite) || 0);
  if (p + m < 1) p = 1;
  while (p + m > batasMusuh(jumlah) && p + m > 1) { if (p >= m && p > 0) p--; else m--; }
  return { penyusup: p, mrWhite: m, warga: jumlah - p - m };
}

/** Pembagian otomatis yang masuk akal: ±1 penyusup per 4 pemain, Mr. White muncul mulai 5 pemain. */
export function susunOtomatis(jumlah) {
  let p = Math.max(1, Math.floor(jumlah / 4));
  let m = jumlah >= 5 ? 1 : 0;
  while (p + m > batasMusuh(jumlah) && p + m > 1) { if (p > 1) p--; else m--; }
  if (p + m < 1) p = 1;
  return { penyusup: p, mrWhite: m };
}

export function validasiPeran(pengaturan, jumlah) {
  const peny = Number(pengaturan.penyusup) || 0, mr = Number(pengaturan.mrWhite) || 0;
  if (peny + mr < 1) return 'Minimal harus ada 1 Penyusup atau Mr. White.';
  if (peny + mr > batasMusuh(jumlah)) return `Untuk ${jumlah} pemain, Penyusup + Mr. White maksimal ${batasMusuh(jumlah)}.`;
  return null;
}

export default {
  id: 'penyusup', nama: 'Siapa Penyusup?', emoji: '🕵️', warna: '#2EE6A6',
  deskripsi: 'Semua dapat kata yang sama, kecuali Penyusup yang katanya mirip. Ada juga Mr. White yang tidak punya kata! Beri petunjuk (ada timer per orang), lalu voting.',
  minPemain: 3, maksPemain: 20,
  // Jumlah Penyusup & Mr. White diatur host lewat stepper (atau otomatis). Waktu petunjuk/voting bisa diatur.
  opsi: { penyusup: { min: 0, maks: 9 }, mrWhite: { min: 0, maks: 9 }, otomatis: true, waktuPetunjuk: [10, 20, 30, 45, 60, 120, 300], waktuVote: [15, 30, 45, 60, 120, 300] },
  bawaan: { penyusup: 1, mrWhite: 0, otomatis: true, waktuPetunjuk: 20, waktuVote: 45 },
  validasi: (pengaturan, jumlah) => validasiPeran(pengaturan, jumlah),

  buat(ctx) {
    const s = {
      fase: 'peran', berakhir: 0, putaran: 0, petunjuk: [], urutanBicara: [], idx: 0, giliranId: null,
      suara: {}, tally: [], diusir: null, pemenang: null, alasan: '',
    };
    const peran = {};
    let kataWarga = '', kataPenyusup = '', hidup = [], komposisi = { penyusup: 0, mrWhite: 0, warga: 0 };
    const { atur } = buatPengatur(ctx, s);
    const jumlahWarga = () => hidup.filter((id) => peran[id] === 'warga').length;
    const durPetunjuk = () => Math.max(10, Number(ctx.pengaturan.waktuPetunjuk) || 20) * 1000;
    const durVote = () => Math.max(10, Number(ctx.pengaturan.waktuVote) || 45) * 1000;
    const sebutMusuh = () => (komposisi.penyusup > 0 ? 'Penyusup' : 'Mr. White');

    function mulaiPutaran() { s.putaran++; s.urutanBicara = acak(hidup); s.idx = -1; giliranBicara(); }
    function giliranBicara() {
      s.idx++;
      if (s.idx >= s.urutanBicara.length) return mulaiVoting();
      s.giliranId = s.urutanBicara[s.idx];
      // Timer petunjuk per orang: kalau waktu habis tanpa petunjuk, ganti ke pemain berikutnya
      atur('petunjuk', durPetunjuk(), () => { s.petunjuk.push({ id: s.giliranId, putaran: s.putaran, kata: '…' }); giliranBicara(); });
    }
    function mulaiVoting() { s.suara = {}; s.giliranId = null; atur('voting', durVote(), hitungVote); }
    function hitungVote() {
      const t = {};
      Object.values(s.suara).forEach((x) => { t[x] = (t[x] || 0) + 1; });
      s.tally = Object.entries(t).map(([id, jumlah]) => ({ id, jumlah })).sort((a, b) => b.jumlah - a.jumlah);
      const atas = s.tally[0];
      const seri = !atas || (s.tally[1] && s.tally[1].jumlah === atas.jumlah);
      s.diusir = seri ? null : { id: atas.id, peran: peran[atas.id] };
      if (s.diusir) hidup = hidup.filter((h) => h !== s.diusir.id);
      atur('hasil_vote', 6000, setelahVote);
    }
    function setelahVote() {
      if (s.diusir?.peran === 'mrwhite') return atur('tebak_mrwhite', 30000, cekMenang);
      cekMenang();
    }
    // Siklus: petunjuk → voting → (usir) → petunjuk lagi … sampai penyusup/Mr. White tereliminasi
    // (tanpa batas putaran sesuai revisi; permainan pasti berakhir karena warga habis = musuh menang)
    function cekMenang() {
      const warga = jumlahWarga(), musuh = hidup.length - warga;
      if (musuh === 0) return akhiri('warga', `Semua ${sebutMusuh().toLowerCase()} berhasil diusir!`);
      if (musuh >= warga) return akhiri('musuh', `${sebutMusuh()} bertahan sampai akhir!`);
      mulaiPutaran();
    }
    function akhiri(pemenang, alasan) {
      s.pemenang = pemenang; s.alasan = alasan;
      Object.keys(peran).forEach((id) => {
        const musuh = peran[id] !== 'warga';
        if (pemenang === 'warga' && !musuh) ctx.tambahSkor(id, 2);
        if (pemenang === 'musuh' && musuh) ctx.tambahSkor(id, 3);
      });
      atur('selesai', 9000, () => ctx.selesai());
    }

    return {
      async mulai() {
        const [pasangan] = await ctx.konten('pasangan_kata', 1);
        const tukar = Math.random() < 0.5;
        kataWarga = tukar ? pasangan.kataPenyusup : pasangan.kataWarga;
        kataPenyusup = tukar ? pasangan.kataWarga : pasangan.kataPenyusup;
        const ids = acak(ctx.aktif().map((p) => p.id));
        hidup = [...ids];
        komposisi = susunKomposisi(ids.length, ctx.pengaturan.penyusup, ctx.pengaturan.mrWhite); // pengaman bila pengaturan tak sesuai jumlah pemain
        const nPeny = komposisi.penyusup, nMr = komposisi.mrWhite;
        ids.forEach((id, i) => { peran[id] = i < nPeny ? 'penyusup' : i < nPeny + nMr ? 'mrwhite' : 'warga'; });
        atur('peran', 15000, mulaiPutaran);
      },
      tangani(id, aksi, data) {
        if (aksi === 'petunjuk' && s.fase === 'petunjuk' && id === s.giliranId) {
          const kata = String(data.kata || '').trim().slice(0, 24);
          if (!kata) return;
          s.petunjuk.push({ id, putaran: s.putaran, kata });
          giliranBicara();
        } else if (aksi === 'vote' && s.fase === 'voting' && hidup.includes(id) && hidup.includes(data.id) && data.id !== id) {
          s.suara[id] = data.id;
          if (hidup.every((h) => s.suara[h])) hitungVote();
        } else if (aksi === 'tebak' && s.fase === 'tebak_mrwhite' && id === s.diusir?.id) {
          if (normal(data.kata) === normal(kataWarga)) akhiri('musuh', 'Mr. White berhasil menebak kata warga!');
          else cekMenang();
        }
      },
      lihat(id) {
        const r = peran[id];
        const tampilDiusir = s.diusir && ['hasil_vote', 'tebak_mrwhite', 'selesai'].includes(s.fase);
        return {
          fase: s.fase, putaran: s.putaran, sisaMs: sisa(s.berakhir), komposisi,
          durasiPetunjuk: Math.max(10, Number(ctx.pengaturan.waktuPetunjuk) || 20), durasiVote: Math.max(10, Number(ctx.pengaturan.waktuVote) || 45),
          petunjuk: s.petunjuk.map((p) => ({ ...p, nama: ctx.nama(p.id) })),
          pemain: ctx.pemain().map((p) => ({ id: p.id, nama: p.nama, avatar: p.avatar })),
          hidup, giliranId: s.giliranId, giliranNama: s.giliranId ? ctx.nama(s.giliranId) : null,
          kataSaya: r === 'mrwhite' ? null : r === 'penyusup' ? kataPenyusup : kataWarga,
          mrWhite: r === 'mrwhite', sayaHidup: hidup.includes(id),
          sudahVote: Object.keys(s.suara), suaraSaya: s.suara[id] || null,
          suaraDetail: s.fase === 'hasil_vote' ? s.suara : null, tally: s.fase === 'hasil_vote' ? s.tally : [],
          diusir: tampilDiusir ? { ...s.diusir, nama: ctx.nama(s.diusir.id) } : null,
          sayaDiusir: s.diusir?.id === id, pemenang: s.pemenang, alasan: s.alasan,
          ungkap: s.fase === 'selesai' ? { kataWarga, kataPenyusup, peran } : null,
        };
      },
      ringkasan: () => (s.pemenang ? `${s.pemenang === 'warga' ? 'Warga' : sebutMusuh()} menang. ${s.alasan}` : null),
    };
  },
};
