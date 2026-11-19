// games/dahiKata.js — Inspirasi: Heads Up! Penebak menaruh HP di dahi, teman-teman memberi petunjuk.
import { acak, sisa, buatPengatur, sahkanDurasi } from '../util.js';

export default {
  id: 'dahi_kata', nama: 'Kata di dahi', emoji: '🤳', warna: '#FFE14D',
  deskripsi: 'Taruh HP di dahi, teman memberi petunjuk. Miringkan HP ke bawah kalau benar, ke atas untuk lewati!',
  minPemain: 2, maksPemain: 20,
  // ronde & durasi: STEPPER fleksibel. ronde 1–5 (maks 5, sesuai permintaan). durasi 10–300 dtk (5 menit maks).
  opsi: { ronde: { min: 1, maks: 5 }, durasi: { min: 10, maks: 300 }, kategori: ['semua', 'hewan', 'makanan', 'tempat', 'benda', 'aktivitas', 'budaya', 'profesi', 'olahraga'] },
  bawaan: { ronde: 1, durasi: 60, kategori: 'semua' },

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
      atur('bersiap', 15000, mulaiHitung);
    }
    // Hitung mundur 3 detik: waktu menaruh HP di dahi sebelum sensor aktif
    const mulaiHitung = () => atur('hitung', 3000, mulaiMain);
    function mulaiMain() {
      kataBerikut();
      // durasi dijepit ke [10, 300] dtk (5 menit) sebagai pengaman, walau host sudah memvalidasi.
      atur('main', sahkanDurasi(ctx.pengaturan.durasi) * 1000, () => atur('jeda', 5000, giliranBerikut));
    }

    return {
      async mulai() {
        daftar = await ctx.konten('kata_dahi', 200, { kategori: ctx.pengaturan.kategori });
        urutan = acak(ctx.aktif().map((p) => p.id));
        total = Math.min(urutan.length * ctx.pengaturan.ronde, ctx.pengaturan.maksGiliran ?? Infinity);
        giliranBerikut();
      },
      tangani(id, aksi) {
        if (id !== s.penebakId) return;
        if (aksi === 'mulai' && s.fase === 'bersiap') return mulaiHitung();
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
