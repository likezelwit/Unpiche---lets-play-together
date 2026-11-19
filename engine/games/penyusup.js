// games/penyusup.js — Inspirasi: Undercover. Peran: Warga, Penyusup (kata mirip), Mr. White (tanpa kata).
//
// Sistem (sesuai permintaan revisi):
//   • Siklus petunjuk → voting berulang otomatis sampai penyusup/mr white tereliminasi.
//     (Sebelumnya dibatasi 6 putaran; sekarang tak ada pengecualian — tetap jalan sampai musuh habis.)
//   • Setiap fase petunjuk & voting punya timer hitung mundur; jika habis, ganti otomatis ke fase berikutnya.
//   • Daftar pasangan kata tak terulang: riwayat pasangan dipakai agar game berikutnya tak dapat kata yang sama.
//   • Pemain dibagi otomatis jadi warga/penyusup/mr white (lewat susunKomposisi); host bisa ubah manual.
//   • Jika tak ada penyusup sama sekali (opsi penyusup=0, mrWhite>0), layar akhir tak menampilkan kata "Penyusup".
import { acak, normal, sisa, buatPengatur, sahkanDurasi } from '../util.js';

/** Batas penyusup + Mr. White: warga harus tetap lebih banyak dari mereka. */
export const batasMusuh = (jumlah) => Math.max(1, Math.floor((jumlah - 1) / 2));

/** Susun jumlah peran yang aman untuk `jumlah` pemain: total musuh minimal 1, dan warga selalu lebih banyak. */
export function susunKomposisi(jumlah, penyusup, mrWhite) {
  let p = Math.max(0, Number(penyusup) || 0), m = Math.max(0, Number(mrWhite) || 0);
  if (p + m < 1) p = 1;
  while (p + m > batasMusuh(jumlah) && p + m > 1) { if (p >= m && p > 0) p--; else m--; }
  return { penyusup: p, mrWhite: m, warga: jumlah - p - m };
}

export function validasiPeran(pengaturan, jumlah) {
  const peny = Number(pengaturan.penyusup) || 0, mr = Number(pengaturan.mrWhite) || 0;
  if (peny + mr < 1) return 'Minimal harus ada 1 Penyusup atau Mr. White.';
  if (peny + mr > batasMusuh(jumlah)) return `Untuk ${jumlah} pemain, Penyusup + Mr. White maksimal ${batasMusuh(jumlah)}.`;
  return null;
}

export default {
  id: 'penyusup', nama: 'Siapa Dalangnya?', emoji: '🎭', warna: '#2EE6A6',
  deskripsi: 'Semua dapat kata yang sama, kecuali Dalang yang katanya berbeda. Beri petunjuk, lalu voting siapa paling janggal!',
  minPemain: 3, maksPemain: 20,
  // mode: 'klasik' (warga & dalang dapat kata, ada Mr. White opsional) | 'aturPeranku' (hanya label peran, tak ada kata, tak ada Mr. White)
  // Opsi:
  //   penyusup/mrWhite : stepper jumlah peran (diisi 0 untuk meniadakan, total minimal 1) — hanya mode klasik
  //   durasiPetunjuk  : durasi (detik) tiap orang memberi petunjuk (default 25)
  //   durasiVoting   : durasi (detik) fase voting (default 45)
  //   durasiPeran    : durasi (detik) fase lihat peran/kata di awal (default 15)
  opsi: {
    mode: ['klasik', 'aturPeranku'],
    penyusup: { min: 0, maks: 9 }, mrWhite: { min: 0, maks: 9 },
    durasiPetunjuk: { min: 10, maks: 180 }, durasiVoting: { min: 10, maks: 180 }, durasiPeran: { min: 10, maks: 180 },
  },
  bawaan: { mode: 'klasik', penyusup: 1, mrWhite: 0, durasiPetunjuk: 25, durasiVoting: 45, durasiPeran: 15 },
  validasi: (pengaturan, jumlah) => {
    if (pengaturan.mode === 'aturPeranku') {
      const peny = Number(pengaturan.penyusup) || 1;
      if (peny < 1) return 'Minimal 1 Dalang.';
      if (peny > batasMusuh(jumlah)) return `Untuk ${jumlah} pemain, Dalang maksimal ${batasMusuh(jumlah)}.`;
      return null;
    }
    return validasiPeran(pengaturan, jumlah);
  },

  buat(ctx) {
    const s = {
      fase: 'peran', berakhir: 0, putaran: 0, petunjuk: [], urutanBicara: [], idx: 0, giliranId: null,
      suara: {}, tally: [], diusir: null, pemenang: null, alasan: '',
    };
    const peran = {};
    let kataWarga = '', kataPenyusup = '', hidup = [], komposisi = { penyusup: 0, mrWhite: 0, warga: 0 };
    // Riwayat pasangan kata yang sudah dipakai sesi ini (dan dipertahankan lewat ctx.konten jika tersedia).
    const riwayat = [];
    const { atur } = buatPengatur(ctx, s);
    const jumlahWarga = () => hidup.filter((id) => peran[id] === 'warga').length;
    const adaPenyusup = () => komposisi.penyusup > 0;

    // Timer tiap fase mengikuti pengaturan host; dijepit ke [10, 180] dtk.
    const msPetunjuk = () => sahkanDurasi(ctx.pengaturan.durasiPetunjuk ?? 25) * 1000;
    const msVoting = () => sahkanDurasi(ctx.pengaturan.durasiVoting ?? 45) * 1000;
    const msPeran = () => sahkanDurasi(ctx.pengaturan.durasiPeran ?? 15) * 1000;

    function mulaiPutaran() {
      s.putaran++;
      s.urutanBicara = acak(hidup); s.idx = -1; giliranBicara();
    }
    function giliranBicara() {
      s.idx++;
      if (s.idx >= s.urutanBicara.length) return mulaiVoting();
      s.giliranId = s.urutanBicara[s.idx];
      // Timer habis → anggap diam (catat "…") lalu lanjut ke orang berikutnya. Otomatis ganti.
      atur('petunjuk', msPetunjuk(), () => { s.petunjuk.push({ id: s.giliranId, putaran: s.putaran, kata: '…' }); giliranBicara(); });
    }
    function mulaiVoting() { s.suara = {}; s.giliranId = null; atur('voting', msVoting(), hitungVote); }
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
    function cekMenang() {
      const warga = jumlahWarga(), musuh = hidup.length - warga;
      if (musuh === 0) return akhiri('warga', 'Semua penyusup berhasil diusir!');
      if (musuh >= warga) return akhiri('musuh', 'Penyusup bertahan sampai akhir!');
      // Siklus berulang: kasih petunjuk lagi, lalu voting lagi. Tak ada batas putaran — sampai penyusup tereliminasi.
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
        const mode = ctx.pengaturan.mode || 'klasik';
        // Mode aturPeranku: tak ada kata, tak ada Mr. White. Warga/Dalang hanya lihat label perannya.
        const paksaMr0 = mode === 'aturPeranku';
        // Ambil pasangan kata yang belum dipakai di sesi ini (riwayat).
        const semua = await ctx.konten('pasangan_kata', 200);
        const belumTerpakai = semua.filter((p) => !riwayat.some((r) => r.kataWarga === p.kataWarga && r.kataPenyusup === p.kataPenyusup));
        const pasangan = (belumTerpakai.length ? belumTerpakai : semua)[0] ?? { kataWarga: 'Kucing', kataPenyusup: 'Lemari' };
        riwayat.push({ kataWarga: pasangan.kataWarga, kataPenyusup: pasangan.kataPenyusup });
        const tukar = Math.random() < 0.5;
        kataWarga = tukar ? pasangan.kataPenyusup : pasangan.kataWarga;
        kataPenyusup = tukar ? pasangan.kataWarga : pasangan.kataPenyusup;
        const ids = acak(ctx.aktif().map((p) => p.id));
        hidup = [...ids];
        komposisi = susunKomposisi(ids.length, ctx.pengaturan.penyusup, paksaMr0 ? 0 : ctx.pengaturan.mrWhite);
        const nPeny = komposisi.penyusup, nMr = komposisi.mrWhite;
        ids.forEach((id, i) => { peran[id] = i < nPeny ? 'penyusup' : i < nPeny + nMr ? 'mrwhite' : 'warga'; });
        atur('peran', msPeran(), mulaiPutaran);
      },
      tangani(id, aksi, data) {
        if (aksi === 'petunjuk' && s.fase === 'petunjuk' && id === s.giliranId) {
          const kata = String(data.kata || '').trim().slice(0, 24);
          if (!kata) return;
          s.petunjuk.push({ id, putaran: s.putaran, kata });
          giliranBicara();
        } else if (aksi === 'vote' && s.fase === 'voting' && hidup.includes(id) && hidup.includes(data.id) && data.id !== id) {
          s.suara[id] = data.id;
          // Semua sudah vote → hitung segera (tak tunggu timer).
          if (hidup.every((h) => s.suara[h])) hitungVote();
        } else if (aksi === 'tebak' && s.fase === 'tebak_mrwhite' && id === s.diusir?.id) {
          if (normal(data.kata) === normal(kataWarga)) akhiri('musuh', 'Mr. White berhasil menebak kata warga!');
          else cekMenang();
        }
      },
      lihat(id) {
        const r = peran[id];
        const tampilDiusir = s.diusir && ['hasil_vote', 'tebak_mrwhite', 'selesai'].includes(s.fase);
        const mode = ctx.pengaturan.mode || 'klasik';
        const aturPeranku = mode === 'aturPeranku';
        // Mode aturPeranku: tak ada kata & tak ada Mr. White. Warga/Dalang hanya lihat label perannya.
        const kataSaya = aturPeranku ? null : (r === 'mrwhite' ? null : r === 'penyusup' ? kataPenyusup : kataWarga);
        return {
          fase: s.fase, putaran: s.putaran, sisaMs: sisa(s.berakhir), komposisi,
          mode, aturPeranku,
          adaPenyusup: adaPenyusup(), // false → UI tak menampilkan "Penyusup" sama sekali
          petunjuk: s.petunjuk.map((p) => ({ ...p, nama: ctx.nama(p.id) })),
          pemain: ctx.pemain().map((p) => ({ id: p.id, nama: p.nama, avatar: p.avatar })),
          hidup, giliranId: s.giliranId, giliranNama: s.giliranId ? ctx.nama(s.giliranId) : null,
          kataSaya, mrWhite: !aturPeranku && r === 'mrwhite', sayaHidup: hidup.includes(id),
          peranSaya: r, // label peran: 'warga' | 'penyusup' | 'mrwhite' (dipakai mode aturPeranku)
          sudahVote: Object.keys(s.suara), suaraSaya: s.suara[id] || null,
          suaraDetail: s.fase === 'hasil_vote' ? s.suara : null, tally: s.fase === 'hasil_vote' ? s.tally : [],
          diusir: tampilDiusir ? { ...s.diusir, nama: ctx.nama(s.diusir.id) } : null,
          sayaDiusir: s.diusir?.id === id, pemenang: s.pemenang, alasan: s.alasan,
          ungkap: s.fase === 'selesai' ? { kataWarga: aturPeranku ? null : kataWarga, kataPenyusup: aturPeranku ? null : kataPenyusup, peran, adaPenyusup: adaPenyusup(), aturPeranku } : null,
        };
      },
      ringkasan: () => (s.pemenang ? `${s.pemenang === 'warga' ? 'Warga' : 'Penyusup'} menang. ${s.alasan}` : null),
    };
  },
};
