// games/sebutTiga.js — Sebut N: sebutkan beberapa hal (jumlah bisa diatur sampai 50) dari kategori sebelum waktu habis.
import { acak, sisa, hitungJuri, buatPengatur } from '../util.js';

export default {
  id: 'sebut_3', nama: 'Sebut 3', emoji: '🗣️', warna: '#AED581',
  deskripsi: 'Sebutkan hal-hal dari kategori sebelum waktu habis (jumlahnya bisa diatur sampai 50!). Teman-teman memvoting sah atau tidak!',
  minPemain: 2, maksPemain: 20,
  opsi: { ronde: [1, 2, 3, 5, 8, 10], durasi: [10, 15, 20, 30, 45, 60, 90, 120, 180], jumlah: { min: 1, maks: 50 } }, bawaan: { ronde: 2, durasi: 15, jumlah: 3 },

  buat(ctx) {
    let daftar = [], urutan = [], gi = -1, total = 0;
    const s = { fase: 'bersiap', pemainId: null, kategori: '', berakhir: 0, suara: {}, lolos: null };
    const { atur, batal } = buatPengatur(ctx, s);
    const juri = () => ctx.aktif().filter((p) => p.id !== s.pemainId).map((p) => p.id);

    function berikut() {
      gi++;
      if (gi >= total) {
        batal(); s.fase = 'selesai'; ctx.sinkron();
        return ctx.timer(2500, () => ctx.selesai());
      }
      s.pemainId = urutan[gi % urutan.length]; s.kategori = daftar.pop() ?? `Sebut ${ctx.pengaturan.jumlah || 3} benda di sekitarmu`;
      s.suara = {}; s.lolos = null;
      atur('bersiap', 10000, mulaiMain);
    }
    const mulaiMain = () => atur('main', ctx.pengaturan.durasi * 1000, periksa);
    const periksa = () => { s.suara = {}; atur('periksa', 12000, tuntas); };
    function tuntas() {
      const h = hitungJuri(s.suara, juri().length);
      s.lolos = h.lolos && h.sah > 0;
      if (s.lolos) ctx.tambahSkor(s.pemainId, 1);
      atur('hasil', 3500, berikut);
    }

    return {
      async mulai() {
        daftar = await ctx.konten('sebut_3', 100);
        urutan = acak(ctx.aktif().map((p) => p.id));
        total = Math.min(urutan.length * ctx.pengaturan.ronde, ctx.pengaturan.maksGiliran ?? Infinity);
        berikut();
      },
      tangani(id, aksi, data) {
        if (id === s.pemainId && aksi === 'mulai' && s.fase === 'bersiap') mulaiMain();
        else if (id === s.pemainId && aksi === 'sudah' && s.fase === 'main') periksa();
        else if (aksi === 'nilai' && s.fase === 'periksa' && id !== s.pemainId) {
          s.suara[id] = Boolean(data.sah);
          if (Object.keys(s.suara).length >= juri().length) tuntas();
        }
      },
      lihat(id) {
        return {
          fase: s.fase, pemainId: s.pemainId, pemainNama: ctx.nama(s.pemainId), kategori: s.kategori,
          jumlah: Math.max(1, Number(ctx.pengaturan.jumlah) || 3),
          sisaMs: sisa(s.berakhir), durasi: ctx.pengaturan.durasi, suaraSaya: s.suara[id] ?? null,
          sudahMenilai: Object.keys(s.suara).length, jumlahJuri: juri().length, lolos: s.lolos,
          giliran: gi + 1, total,
        };
      },
    };
  },
};
