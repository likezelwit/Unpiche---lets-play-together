// games/cocokkanWarna.js — Cocokkan Warna: sistem memilih satu warna, semua pemain berburu benda berwarna itu,
// memotretnya, lalu sistem menghitung seberapa mirip warna benda dengan warna target (dalam persen).
// Klien mengirim warna rata-rata di titik bidik foto (`hex`); persen dihitung host dengan fungsi yang sama untuk semua.
import { pilih, sisa, buatPengatur } from '../util.js';
import { kemiripan, hexSah, SKALA_FOTO } from '../warna.js';

export default {
  id: 'cocokkan_warna', nama: 'Cocokkan Warna', emoji: '📸', warna: '#BA68C8', butuhKamera: true,
  deskripsi: 'Sistem memilih warna. Cari benda berwarna sama, foto, dan lihat seberapa persen warnanya cocok!',
  minPemain: 2, maksPemain: 20, opsi: { ronde: [3, 5, 8], durasi: [30, 45, 60] }, bawaan: { ronde: 5, durasi: 45 },

  buat(ctx) {
    let daftar = [], rondeKe = 0;
    const s = { fase: 'foto', target: null, berakhir: 0, kirim: {}, hasil: [] };
    const { atur, batal } = buatPengatur(ctx, s);

    function mulaiRonde() {
      rondeKe++;
      if (rondeKe > ctx.pengaturan.ronde) {
        batal(); s.fase = 'selesai'; ctx.sinkron();
        return ctx.timer(2500, () => ctx.selesai());
      }
      s.target = daftar.pop() ?? pilih(daftar); s.kirim = {}; s.hasil = [];
      atur('foto', ctx.pengaturan.durasi * 1000, akhiriRonde);
    }
    function akhiriRonde() {
      s.hasil = ctx.aktif().map((p) => {
        const hex = s.kirim[p.id] ?? null;
        const pct = hex ? kemiripan(hex, s.target.hex, SKALA_FOTO) : 0;
        ctx.tambahSkor(p.id, Math.round(pct / 10)); // 0–10 poin per ronde
        return { id: p.id, nama: p.nama, hex, pct };
      }).sort((a, b) => b.pct - a.pct);
      atur('hasil', 6000, mulaiRonde);
    }

    return {
      async mulai() { daftar = await ctx.konten('cari_warna', 50); mulaiRonde(); },
      tangani(id, aksi, data) {
        if (aksi !== 'foto' || s.fase !== 'foto' || s.kirim[id] || !hexSah(data.hex)) return;
        s.kirim[id] = data.hex.toUpperCase();
        if (ctx.aktif().every((p) => s.kirim[p.id])) akhiriRonde();
      },
      lihat(id) {
        const saya = s.kirim[id] ?? null;
        return {
          fase: s.fase, target: s.target, sisaMs: sisa(s.berakhir),
          sayaSudah: Boolean(saya), sayaPct: saya ? kemiripan(saya, s.target.hex, SKALA_FOTO) : null, sayaHex: saya,
          sudahKirim: Object.keys(s.kirim).length, jumlah: ctx.aktif().length,
          hasil: s.fase === 'hasil' ? s.hasil : [],
          rondeKe: Math.min(rondeKe, ctx.pengaturan.ronde), total: ctx.pengaturan.ronde,
        };
      },
    };
  },
};
