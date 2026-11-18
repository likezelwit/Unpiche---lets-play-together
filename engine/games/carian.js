// games/carian.js — Pabrik game "cari di dunia nyata": target muncul, pemain berlomba menemukan, juri memvoting.
import { sisa, hitungJuri, buatPengatur } from '../util.js';

export default function buatCarian(meta, jenisKonten) {
  return {
    ...meta, minPemain: 2, maksPemain: 20,
    opsi: { ronde: [3, 5, 8, 10], durasi: [10, 20, 30, 45, 60, 90, 120, 180] }, bawaan: { ronde: 5, durasi: 45 },

    buat(ctx) {
      let items = [], rondeKe = 0, sisaCari = 0;
      const s = { fase: 'cari', target: null, berakhir: 0, penantangId: null, suara: {}, terkunci: [], pemenangId: null, alasan: '' };
      const { atur, batal } = buatPengatur(ctx, s);
      const juri = () => ctx.aktif().filter((p) => p.id !== s.penantangId).map((p) => p.id);

      function mulaiRonde() {
        rondeKe++;
        if (rondeKe > ctx.pengaturan.ronde) {
          batal(); s.fase = 'selesai'; ctx.sinkron();
          return ctx.timer(2500, () => ctx.selesai());
        }
        s.target = items.pop(); s.terkunci = []; s.penantangId = null; s.pemenangId = null; s.alasan = '';
        // Gacha dulu: target berganti-ganti lalu berhenti (tanpa timer), BARU timer pencarian berjalan
        atur('gacha', 4200, () => atur('cari', ctx.pengaturan.durasi * 1000, () => akhiriRonde(null, 'Waktu habis, belum ada yang menemukan.')));
      }
      function akhiriRonde(pemenang, alasan) { s.pemenangId = pemenang; s.alasan = alasan; atur('hasil', 4000, mulaiRonde); }
      function tuntas() {
        const h = hitungJuri(s.suara, juri().length);
        if (h.lolos && h.sah > 0) {
          ctx.tambahSkor(s.penantangId, 2);
          return akhiriRonde(s.penantangId, `${ctx.nama(s.penantangId)} dapat 2 poin!`);
        }
        s.terkunci.push(s.penantangId); s.penantangId = null;
        if (sisaCari > 4000 && ctx.aktif().some((p) => !s.terkunci.includes(p.id))) {
          atur('cari', sisaCari, () => akhiriRonde(null, 'Waktu habis, belum ada yang menemukan.'));
        } else akhiriRonde(null, 'Tidak ada yang berhasil.');
      }

      return {
        async mulai() { items = await ctx.konten(jenisKonten, 50); mulaiRonde(); },
        tangani(id, aksi, data) {
          if (aksi === 'ketemu' && s.fase === 'cari' && !s.terkunci.includes(id)) {
            sisaCari = sisa(s.berakhir); s.penantangId = id; s.suara = {};
            atur('periksa', 12000, tuntas);
          } else if (aksi === 'nilai' && s.fase === 'periksa' && id !== s.penantangId) {
            s.suara[id] = Boolean(data.sah);
            if (Object.keys(s.suara).length >= juri().length) tuntas();
          }
        },
      lihat(id) {
        return {
          fase: s.fase, target: s.fase === 'selesai' ? null : s.target, sisaMs: sisa(s.berakhir),
          // kandidat gacha: beberapa item lain + target asli (urutan acak sudah dari konten)
          kandidat: [s.target, ...items.slice(0, 7)],
          penantangId: s.penantangId, penantangNama: s.penantangId ? ctx.nama(s.penantangId) : null,
          terkunci: s.terkunci.includes(id), suaraSaya: s.suara[id] ?? null,
          sudahMenilai: Object.keys(s.suara).length, jumlahJuri: juri().length,
          rondeKe: Math.min(rondeKe, ctx.pengaturan.ronde), total: ctx.pengaturan.ronde,
          pemenangId: s.pemenangId, pemenangNama: s.pemenangId ? ctx.nama(s.pemenangId) : null, alasan: s.alasan,
        };
      },
      };
    },
  };
};
