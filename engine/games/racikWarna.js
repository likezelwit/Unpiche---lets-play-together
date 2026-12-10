// games/racikWarna.js — Cocokkan Warna: sistem menampilkan warna acak, pemain mencocokkan warna serupa lewat slider,
// lalu kemiripannya diukur dalam persen. Bisa dimainkan mulai 1 orang.
import { sisa, buatPengatur } from '../util.js';
import { kemiripan, hexSah, warnaAcak, SKALA_RACIK } from '../warna.js';

export default {
  id: 'racik_warna', nama: 'Cocokkan Warna', emoji: '🎨', warna: '#F06292',
  deskripsi: 'Sistem menampilkan warna acak. Cocokkan warna semirip mungkin lewat slider — kemiripannya dihitung dalam persen!',
  minPemain: 1, maksPemain: 20, opsi: { ronde: [3, 5, 8], durasi: [20, 30, 45] }, bawaan: { ronde: 5, durasi: 30 },

  buat(ctx) {
    let rondeKe = 0;
    const s = { fase: 'main', target: null, berakhir: 0, racikan: {}, kunci: {}, hasil: [] };
    const { atur, batal } = buatPengatur(ctx, s);

    function mulaiRonde() {
      rondeKe++;
      if (rondeKe > ctx.pengaturan.ronde) {
        batal(); s.fase = 'selesai'; ctx.sinkron();
        return ctx.timer(2500, () => ctx.selesai());
      }
      s.target = warnaAcak(); s.racikan = {}; s.kunci = {}; s.hasil = [];
      atur('main', ctx.pengaturan.durasi * 1000, akhiriRonde);
    }
    function akhiriRonde() {
      s.hasil = ctx.aktif().map((p) => {
        const hex = s.racikan[p.id] ?? null;
        const pct = hex ? kemiripan(hex, s.target, SKALA_RACIK) : 0;
        ctx.tambahSkor(p.id, Math.round(pct / 10));
        return { id: p.id, nama: p.nama, hex, pct };
      }).sort((a, b) => b.pct - a.pct);
      atur('hasil', 6000, mulaiRonde);
    }

    return {
      mulai() { mulaiRonde(); },
      tangani(id, aksi, data) {
        if (aksi !== 'racik' || s.fase !== 'main' || s.kunci[id] || !hexSah(data.hex)) return;
        s.racikan[id] = data.hex.toUpperCase();
        if (data.kunci) {
          s.kunci[id] = true;
          if (ctx.aktif().every((p) => s.kunci[p.id])) akhiriRonde();
        }
      },
      lihat(id) {
        return {
          fase: s.fase, target: s.target, sisaMs: sisa(s.berakhir), sayaKunci: Boolean(s.kunci[id]),
          sudahKunci: Object.keys(s.kunci).length, jumlah: ctx.aktif().length,
          progresPemain: ctx.aktif().map((p) => ({
            id: p.id, nama: p.nama, avatar: p.avatar, sudah: Boolean(s.kunci[p.id]),
            ...(s.kunci[id] && s.racikan[p.id] ? { hex: s.racikan[p.id] } : {}),
          })),
          hasil: s.fase === 'hasil' ? s.hasil : [],
          rondeKe: Math.min(rondeKe, ctx.pengaturan.ronde), total: ctx.pengaturan.ronde,
        };
      },
      onPemainBerubah() {
        const aktif = ctx.aktif();
        if (s.fase === 'main' && aktif.length > 0 && aktif.every((p) => s.kunci[p.id])) {
          akhiriRonde();
        }
      },
    };
  },
};
