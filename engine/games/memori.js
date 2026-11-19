// games/memori.js — Ingat urutan warna (gaya Simon). Salah = tersingkir; terakhir bertahan menang.
//
// Versi revisi ("Memories" / tak pakai ronde, makin lama makin susah):
//   • Mode default "marathon": tak ada batas ronde (maks 50), urutan terus memanjang.
//   • Tiap ronde +1–2 langkah. Makin lama makin cepat (langkahMs turun).
//   • Jumlah warna bertambah seiring level: mulai 3, naik ke 4, 5, 6.
import { antara, sisa, buatPengatur } from '../util.js';

// Jumlah pad aktif per level: 1-2 = 3, 3-5 = 4, 6-9 = 5, 10+ = 6.
const jumlahPad = (r) => (r >= 10 ? 6 : r >= 6 ? 5 : r >= 3 ? 4 : 3);

export default {
  id: 'memori', nama: 'Memori', emoji: '🧠', warna: '#81C784',
  deskripsi: 'Perhatikan urutan warna yang menyala, lalu ulangi persis sama. Urutan makin panjang & warna bertambah — yang salah tersingkir!',
  minPemain: 2, maksPemain: 20,
  opsi: { ronde: { min: 1, maks: 50 } }, bawaan: { ronde: 20 },

  buat(ctx) {
    let seq = [], hidup = [], jawab = {}, ronde = 0;
    const s = { fase: 'tonton', berakhir: 0, langkahMs: 700, eliminasi: [], pemenangIds: [], jumlahWarna: 3 };
    const { atur } = buatPengatur(ctx, s);
    // Marathon: tak ada batas ronde rendah; maks dari pengaturan (bisa 50).
    const maks = () => Math.max(20, Number(ctx.pengaturan.ronde) || 20);

    function mulaiRonde() {
      ronde++;
      s.jumlahWarna = jumlahPad(ronde);
      s.langkahMs = Math.max(360, 720 - ronde * 18); // makin lama makin cepat
      const maksIdx = s.jumlahWarna - 1;
      // Tambah langkah: makin lama makin cepat memanjang.
      const tambahan = ronde >= 3 ? 2 : 1;
      for (let i = 0; i < tambahan; i++) seq.push(antara(0, maksIdx));
      jawab = {}; s.eliminasi = [];
      atur('tonton', seq.length * s.langkahMs + 1800, () => atur('ulang', 6000 + seq.length * 1800, akhiriRonde));
    }
    function akhiriRonde() {
      const lolos = hidup.filter((h) => jawab[h]);
      if (lolos.length === 0) return akhiriGame(hidup); // semua gagal di ronde yang sama → menang bersama
      s.eliminasi = hidup.filter((h) => !jawab[h]);
      lolos.forEach((id) => ctx.tambahSkor(id, 1));
      hidup = lolos;
      if (hidup.length === 1 || ronde >= maks()) return akhiriGame(hidup);
      atur('hasil', 4000, mulaiRonde); // jeda lebih lama (4 dtk) supaya tak terburu-buru
    }
    function akhiriGame(pemenang) {
      pemenang.forEach((id) => ctx.tambahSkor(id, 3));
      s.pemenangIds = [...pemenang];
      atur('selesai', 5000, () => ctx.selesai());
    }

    return {
      mulai() {
        hidup = ctx.aktif().map((p) => p.id);
        s.jumlahWarna = jumlahPad(1);
        seq = [antara(0, 2), antara(0, 2)]; // mulai 2 langkah dari 3 warna
        mulaiRonde();
      },
      tangani(id, aksi, data) {
        if (aksi !== 'kirim' || s.fase !== 'ulang' || !hidup.includes(id) || id in jawab) return;
        const u = data.urutan;
        jawab[id] = Array.isArray(u) && u.length === seq.length && u.every((v, i) => v === seq[i]);
        if (hidup.every((h) => h in jawab)) akhiriRonde();
      },
      lihat(id) {
        return {
          fase: s.fase, ronde, panjang: seq.length, urutan: s.fase === 'tonton' ? seq : null, langkahMs: s.langkahMs,
          jumlahWarna: s.jumlahWarna,
          sayaHidup: hidup.includes(id), sudahKirim: Object.keys(jawab), hidupJumlah: hidup.length,
          eliminasi: s.eliminasi.map((e) => ({ id: e, nama: ctx.nama(e) })),
          pemenang: s.pemenangIds.map((e) => ({ id: e, nama: ctx.nama(e) })), sisaMs: sisa(s.berakhir),
        };
      },
    };
  },
};
