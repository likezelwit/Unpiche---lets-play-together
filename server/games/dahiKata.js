// games/dahiKata.js — Inspirasi: Heads Up! Penebak menaruh HP di dahi, teman-teman memberi petunjuk.
const { acak, sisa, buatPengatur } = require('../lib/util');

module.exports = {
  id: 'dahi_kata', nama: 'Dahi Kata', emoji: '🤳', warna: '#FFE14D',
  deskripsi: 'Taruh HP di dahi, teman memberi petunjuk. Miringkan HP ke bawah kalau benar, ke atas untuk lewati!',
  minPemain: 2, maksPemain: 12,
  opsi: { ronde: [1, 2, 3], durasi: [30, 60, 90] }, bawaan: { ronde: 1, durasi: 60 },

  buat(ctx) {
    let daftar = [], urutan = [], giliran = -1, total = 0;
    const s = { fase: 'bersiap', penebakId: null, kata: null, berakhir: 0, benar: [], lewat: [] };
    const { atur, batal } = buatPengatur(ctx, s);

    const kataBerikut = () => { s.kata = daftar.pop() ?? 'Kata habis!'; };
    function giliranBerikut() {
      giliran++;
      if (giliran >= total) {
        batal(); s.fase = 'selesai'; ctx.sinkron();
        return ctx.timer(2500, () => ctx.selesai());
      }
      s.penebakId = urutan[giliran % urutan.length];
      s.benar = []; s.lewat = []; s.kata = null;
      atur('bersiap', 15000, mulaiMain);
    }
    function mulaiMain() {
      kataBerikut();
      atur('main', ctx.pengaturan.durasi * 1000, () => atur('jeda', 5000, giliranBerikut));
    }

    return {
      async mulai() {
        daftar = await ctx.konten('kata_dahi', 200);
        urutan = acak(ctx.aktif().map((p) => p.id));
        total = Math.min(urutan.length * ctx.pengaturan.ronde, ctx.pengaturan.maksGiliran ?? Infinity);
        giliranBerikut();
      },
      tangani(id, aksi) {
        if (id !== s.penebakId) return;
        if (aksi === 'mulai' && s.fase === 'bersiap') return mulaiMain();
        if (s.fase !== 'main') return;
        if (aksi === 'benar') { s.benar.push(s.kata); ctx.tambahSkor(id, 1); kataBerikut(); }
        else if (aksi === 'lewat') { s.lewat.push(s.kata); kataBerikut(); }
      },
      lihat() {
        return {
          fase: s.fase, penebakId: s.penebakId, penebakNama: ctx.nama(s.penebakId),
          kata: s.fase === 'main' ? s.kata : null, sisaMs: sisa(s.berakhir), durasi: ctx.pengaturan.durasi,
          benar: s.benar, lewat: s.lewat, giliran: giliran + 1, total,
        };
      },
    };
  },
};
