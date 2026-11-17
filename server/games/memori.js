// games/memori.js — Ingat urutan warna (gaya Simon). Salah = tersingkir; terakhir bertahan menang.
const { antara, sisa, buatPengatur } = require('../lib/util');

module.exports = {
  id: 'memori', nama: 'Memori', emoji: '🧠', warna: '#81C784',
  deskripsi: 'Perhatikan urutan warna yang menyala, lalu ulangi persis sama. Urutan makin panjang, yang salah tersingkir!',
  minPemain: 2, maksPemain: 12, opsi: {}, bawaan: {},

  buat(ctx) {
    let seq = [], hidup = [], jawab = {}, ronde = 0;
    const s = { fase: 'tonton', berakhir: 0, langkahMs: 700, eliminasi: [], pemenangIds: [] };
    const { atur } = buatPengatur(ctx, s);
    const maks = () => (ctx.pengaturan.singkat ? 4 : 20);

    function mulaiRonde() {
      ronde++; seq.push(antara(0, 3)); jawab = {}; s.eliminasi = [];
      atur('tonton', seq.length * s.langkahMs + 1500, () => atur('ulang', 6000 + seq.length * 1500, akhiriRonde));
    }
    function akhiriRonde() {
      const lolos = hidup.filter((h) => jawab[h]);
      if (lolos.length === 0) return akhiriGame(hidup); // semua gagal di ronde yang sama → menang bersama
      s.eliminasi = hidup.filter((h) => !jawab[h]);
      lolos.forEach((id) => ctx.tambahSkor(id, 1));
      hidup = lolos;
      if (hidup.length === 1 || ronde >= maks()) return akhiriGame(hidup);
      atur('hasil', 3500, mulaiRonde);
    }
    function akhiriGame(pemenang) {
      pemenang.forEach((id) => ctx.tambahSkor(id, 3));
      s.pemenangIds = [...pemenang];
      atur('selesai', 5000, () => ctx.selesai());
    }

    return {
      mulai() { hidup = ctx.aktif().map((p) => p.id); seq = [antara(0, 3), antara(0, 3)]; mulaiRonde(); },
      tangani(id, aksi, data) {
        if (aksi !== 'kirim' || s.fase !== 'ulang' || !hidup.includes(id) || id in jawab) return;
        const u = data.urutan;
        jawab[id] = Array.isArray(u) && u.length === seq.length && u.every((v, i) => v === seq[i]);
        if (hidup.every((h) => h in jawab)) akhiriRonde();
      },
      lihat(id) {
        return {
          fase: s.fase, ronde, panjang: seq.length, urutan: s.fase === 'tonton' ? seq : null, langkahMs: s.langkahMs,
          sayaHidup: hidup.includes(id), sudahKirim: Object.keys(jawab), hidupJumlah: hidup.length,
          eliminasi: s.eliminasi.map((e) => ({ id: e, nama: ctx.nama(e) })),
          pemenang: s.pemenangIds.map((e) => ({ id: e, nama: ctx.nama(e) })), sisaMs: sisa(s.berakhir),
        };
      },
    };
  },
};
