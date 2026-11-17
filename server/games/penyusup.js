// games/penyusup.js — Inspirasi: Undercover. Peran: Warga, Penyusup (kata mirip), Mr. White (tanpa kata).
const { acak, normal, sisa, buatPengatur } = require('../lib/util');

module.exports = {
  id: 'penyusup', nama: 'Siapa Penyusup?', emoji: '🕵️', warna: '#2EE6A6',
  deskripsi: 'Semua dapat kata yang sama, kecuali Penyusup yang katanya mirip. Ada juga Mr. White yang tidak punya kata! Beri petunjuk, lalu voting.',
  minPemain: 3, maksPemain: 12,
  opsi: { mrWhite: true }, bawaan: { mrWhite: true },

  buat(ctx) {
    const s = {
      fase: 'peran', berakhir: 0, putaran: 0, petunjuk: [], urutanBicara: [], idx: 0, giliranId: null,
      suara: {}, tally: [], diusir: null, pemenang: null, alasan: '',
    };
    const peran = {};
    let kataWarga = '', kataPenyusup = '', hidup = [];
    const { atur } = buatPengatur(ctx, s);
    const jumlahWarga = () => hidup.filter((id) => peran[id] === 'warga').length;

    function mulaiPutaran() { s.putaran++; s.urutanBicara = acak(hidup); s.idx = -1; giliranBicara(); }
    function giliranBicara() {
      s.idx++;
      if (s.idx >= s.urutanBicara.length) return mulaiVoting();
      s.giliranId = s.urutanBicara[s.idx];
      atur('petunjuk', 25000, () => { s.petunjuk.push({ id: s.giliranId, putaran: s.putaran, kata: '…' }); giliranBicara(); });
    }
    function mulaiVoting() { s.suara = {}; s.giliranId = null; atur('voting', 45000, hitungVote); }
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
      if (s.putaran >= 6) return akhiri('musuh', 'Penyusup selamat sampai batas putaran!');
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
        const nPeny = ids.length >= 8 ? 2 : 1;
        const pakaiMr = ctx.pengaturan.mrWhite && ids.length >= 4;
        ids.forEach((id, i) => { peran[id] = i < nPeny ? 'penyusup' : pakaiMr && i === nPeny ? 'mrwhite' : 'warga'; });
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
          fase: s.fase, putaran: s.putaran, sisaMs: sisa(s.berakhir),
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
      ringkasan: () => (s.pemenang ? `${s.pemenang === 'warga' ? 'Warga' : 'Penyusup'} menang. ${s.alasan}` : null),
    };
  },
};
