// games/cocokkanWarna.js — Cocokkan Warna: hitung mundur 3-2-1 → sistem "gacha" satu warna dari palet pilihan →
// semua pemain berburu benda berwarna itu & memotretnya → setelah semua selesai sistem MENGECEK → baru hasil (% kemiripan) muncul.
// Klien mengirim warna rata-rata di titik bidik foto (`hex`); persen dihitung host dengan fungsi yang sama untuk semua.
import { pilih, sisa, buatPengatur } from '../util.js';
import { kemiripan, hexSah, SKALA_FOTO, warnaPalet, PALET } from '../warna.js';

export const MS_HITUNG = 3000, MS_GACHA = 4200, MS_CEK = 3000, MS_HASIL = 7000;

const fotoSah = (f) => (typeof f === 'string' && f.startsWith('data:image/') && f.length <= 90000 ? f : null);

export default {
  id: 'cocokkan_warna', nama: 'Cocokkan Warna', emoji: '📸', warna: '#BA68C8', butuhKamera: true,
  deskripsi: 'Sistem mengacak satu warna dari palet pilihanmu. Cari benda berwarna sama, foto, lalu sistem mengecek berapa persen cocoknya!',
  minPemain: 2, maksPemain: 20,
  opsi: { palet: Object.keys(PALET), ronde: [3, 5, 8], durasi: [30, 45, 60] }, bawaan: { palet: 'klasik', ronde: 5, durasi: 45 },

  buat(ctx) {
    let daftar = [], rondeKe = 0;
    const s = { fase: 'hitung', target: null, berakhir: 0, kirim: {}, foto: {}, hasil: [] };
    const { atur, batal } = buatPengatur(ctx, s);

    function mulaiRonde() {
      rondeKe++;
      if (rondeKe > ctx.pengaturan.ronde) {
        batal(); s.fase = 'selesai'; ctx.sinkron();
        return ctx.timer(2500, () => ctx.selesai());
      }
      if (!daftar.length) daftar = warnaPalet(ctx.pengaturan.palet).sort(() => Math.random() - 0.5);
      s.target = daftar.pop(); s.kirim = {}; s.foto = {}; s.hasil = [];
      atur('hitung', MS_HITUNG, () => atur('gacha', MS_GACHA, () => atur('foto', ctx.pengaturan.durasi * 1000, mulaiCek)));
    }
    function mulaiCek() {
      atur('cek', MS_CEK, akhiriRonde);
    }
    function akhiriRonde() {
      s.hasil = ctx.aktif().map((p) => {
        const hex = s.kirim[p.id] ?? null;
        const pct = hex ? kemiripan(hex, s.target.hex, SKALA_FOTO) : 0;
        ctx.tambahSkor(p.id, Math.round(pct / 10)); // 0–10 poin per ronde
        return { id: p.id, nama: p.nama, hex, pct, foto: s.foto[p.id] || null };
      }).sort((a, b) => b.pct - a.pct);
      atur('hasil', MS_HASIL, mulaiRonde);
    }

    return {
      async mulai() { mulaiRonde(); },
      tangani(id, aksi, data) {
        if (aksi !== 'foto' || s.fase !== 'foto' || s.kirim[id] || !hexSah(data.hex)) return;
        s.kirim[id] = data.hex.toUpperCase();
        const f = fotoSah(data.foto);
        if (f) s.foto[id] = f;
        if (ctx.aktif().every((p) => s.kirim[p.id])) mulaiCek(); // semua sudah foto → sistem mengecek
      },
      lihat(id) {
        const paletWarna = warnaPalet(ctx.pengaturan.palet);
        return {
          fase: s.fase, sisaMs: sisa(s.berakhir), durasi: ctx.pengaturan.durasi,
          target: ['gacha', 'foto', 'cek', 'hasil'].includes(s.fase) ? s.target : null,
          palet: paletWarna.map((c) => ({ nama: c.nama, hex: c.hex })),
          warnaPalet: paletWarna[0]?.hex ?? '#BA68C8',
          sayaSudah: Boolean(s.kirim[id]), sudahKirim: Object.keys(s.kirim).length, jumlah: ctx.aktif().length,
          progresPemain: ctx.aktif().map((p) => ({
            id: p.id, nama: p.nama, avatar: p.avatar, sudah: Boolean(s.kirim[p.id]),
            ...(s.kirim[id] && s.kirim[p.id] ? { hex: s.kirim[p.id] } : {}),
          })),
          hasil: s.fase === 'hasil' ? s.hasil : [],
          rondeKe: Math.min(rondeKe, ctx.pengaturan.ronde), total: ctx.pengaturan.ronde,
        };
      },
      onPemainBerubah() {
        const aktif = ctx.aktif();
        if (s.fase === 'foto' && aktif.length > 0 && aktif.every((p) => s.kirim[p.id])) {
          mulaiCek();
        }
      },
    };
  },
};
