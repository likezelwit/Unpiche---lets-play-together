// games/memori.js — Ingat urutan warna (gaya Simon). Salah = tersingkir; terakhir bertahan menang.
//
// Versi revisi ("Memories" / tak pakai ronde, makin lama makin susah):
//   • Mode default sekarang "marathon": tak ada batas ronde (maks 50), urutan terus memanjang.
//   • Tiap ronde +1 langkah (bukan tetap). Mulai dari 2 langkah.
//   • Untuk hindari game fast-win (terlalu cepat selesai), durasi ulang diperpanjang & ambang eliminasi longgar di ronde awal.
import { antara, sisa, buatPengatur } from '../util.js';

export default {
  id: 'memori', nama: 'Memori', emoji: '🧠', warna: '#81C784',
  deskripsi: 'Perhatikan urutan warna yang menyala, lalu ulangi persis sama. Urutan makin panjang, yang salah tersingkir!',
  minPemain: 2, maksPemain: 20,
  // ronde: stepper 1–50 (marathon). singkat: untuk mode campur (sub-game pendek).
  opsi: { ronde: { min: 1, maks: 50 } }, bawaan: { ronde: 20 },

  buat(ctx) {
    let seq = [], hidup = [], jawab = {}, ronde = 0;
    const s = { fase: 'tonton', berakhir: 0, langkahMs: 700, eliminasi: [], pemenangIds: [] };
    const { atur } = buatPengatur(ctx, s);
    // Marathon: tak ada batas ronde rendah; maks dari pengaturan (bisa 50). Mode Campur (`singkat`): 3 ronde singkat.
    const maks = () => (ctx.pengaturan.singkat ? 3 : Math.max(20, Number(ctx.pengaturan.ronde) || 20));
    // Bonus langkah: makin lama makin cepat memanjang (ronde >=3 → +2 langkah). Bikin makin susah.
    const langkahRonde = (r) => (r >= 3 ? 2 : 1);
    // Warna bertambah progresif: ronde 1–2 = 4 warna, ronde 3 = 5, ..., sampai 9 warna.
    const jumlahWarna = (r) => Math.min(9, 4 + Math.max(0, r - 2));

    function mulaiRonde() {
      ronde++;
      const nWarna = jumlahWarna(ronde);
      s.langkahMs = Math.max(340, 700 - (ronde - 1) * 45);
      // Tambah langkah sesuai fungsi langkahRonde (makin lama makin cepat memanjang).
      for (let i = 0; i < langkahRonde(ronde); i++) seq.push(antara(0, nWarna - 1));
      jawab = {}; s.eliminasi = [];
      // Durasi tonton & ulang diperpanjang proporsional dengan panjang urutan (menghindari game fast-win).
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
      mulai() { hidup = ctx.aktif().map((p) => p.id); seq = [antara(0, 3), antara(0, 3)]; mulaiRonde(); },
      tangani(id, aksi, data) {
        if (aksi !== 'kirim' || s.fase !== 'ulang' || !hidup.includes(id) || id in jawab) return;
        const u = data.urutan;
        jawab[id] = Array.isArray(u) && u.length === seq.length && u.every((v, i) => v === seq[i]);
        const hidupAktif = hidup.filter((h) => ctx.terhubung(h));
        if (hidupAktif.length > 0 && hidupAktif.every((h) => h in jawab)) akhiriRonde();
      },
      lihat(id) {
        return {
          fase: s.fase, ronde, panjang: seq.length, jumlahWarna: jumlahWarna(ronde),
          urutan: s.fase === 'tonton' ? seq : null, langkahMs: s.langkahMs,
          sayaHidup: hidup.includes(id), sudahKirim: Object.keys(jawab), hidupJumlah: hidup.length,
          eliminasi: s.eliminasi.map((e) => ({ id: e, nama: ctx.nama(e) })),
          pemenang: s.pemenangIds.map((e) => ({ id: e, nama: ctx.nama(e) })), sisaMs: sisa(s.berakhir),
        };
      },
      onPemainBerubah() {
        if (s.fase !== 'ulang') return;
        const hidupAktif = hidup.filter((h) => ctx.terhubung(h));
        if (hidupAktif.length > 0 && hidupAktif.every((h) => h in jawab)) akhiriRonde();
      },
    };
  },
};
