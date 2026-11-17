// games/suaraTerbalik.js — Satu pemain merekam kalimat, HP memutarnya TERBALIK. Lainnya menebak.
// Rekaman & pembalikan audio terjadi di perangkat pembicara (WebAudio); server hanya mengatur alur.
const { acak, sisa, buatPengatur } = require('../lib/util');

module.exports = {
  id: 'suara_terbalik', nama: 'Suara Terbalik', emoji: '🔁', warna: '#7986CB',
  deskripsi: 'Rekam kalimat, HP memutarnya terbalik. Tebak kalimat aslinya! Butuh izin mikrofon.',
  minPemain: 2, maksPemain: 12, opsi: { ronde: [1, 2] }, bawaan: { ronde: 1 },

  buat(ctx) {
    let daftar = [], urutan = [], gi = -1, total = 0, sisaTebak = 0;
    const s = { fase: 'rekam', pembicaraId: null, frasa: '', berakhir: 0, penebakId: null, terkunci: [], pemenangId: null };
    const { atur, batal } = buatPengatur(ctx, s);

    function berikut() {
      gi++;
      if (gi >= total) {
        batal(); s.fase = 'selesai'; ctx.sinkron();
        return ctx.timer(2500, () => ctx.selesai());
      }
      s.pembicaraId = urutan[gi % urutan.length]; s.frasa = daftar.pop() ?? 'Selamat pagi dunia';
      s.terkunci = []; s.penebakId = null; s.pemenangId = null;
      atur('rekam', 40000, () => hasil(null));
    }
    const hasil = (pemenangId) => { s.pemenangId = pemenangId; atur('hasil', 5000, berikut); };
    function salah() {
      s.terkunci.push(s.penebakId); s.penebakId = null;
      const masihAda = ctx.aktif().some((p) => p.id !== s.pembicaraId && !s.terkunci.includes(p.id));
      if (sisaTebak > 5000 && masihAda) atur('tebak', sisaTebak, () => hasil(null));
      else hasil(null);
    }

    return {
      async mulai() {
        daftar = await ctx.konten('suara_terbalik', 100);
        urutan = acak(ctx.aktif().map((p) => p.id));
        total = Math.min(urutan.length * ctx.pengaturan.ronde, ctx.pengaturan.maksGiliran ?? Infinity);
        berikut();
      },
      tangani(id, aksi, data) {
        if (id === s.pembicaraId && aksi === 'rekaman_siap' && s.fase === 'rekam') atur('tebak', 45000, () => hasil(null));
        else if (id !== s.pembicaraId && aksi === 'tahu' && s.fase === 'tebak' && !s.terkunci.includes(id)) {
          sisaTebak = sisa(s.berakhir); s.penebakId = id; atur('jawab', 20000, salah);
        } else if (id === s.pembicaraId && aksi === 'nilai' && s.fase === 'jawab') {
          if (data.benar) { ctx.tambahSkor(s.penebakId, 2); ctx.tambahSkor(s.pembicaraId, 1); hasil(s.penebakId); }
          else salah();
        } else if (id === s.pembicaraId && aksi === 'lewati' && s.fase === 'rekam') hasil(null);
      },
      lihat(id) {
        return {
          fase: s.fase, pembicaraId: s.pembicaraId, pembicaraNama: ctx.nama(s.pembicaraId),
          frasa: id === s.pembicaraId || s.fase === 'hasil' ? s.frasa : null, sisaMs: sisa(s.berakhir),
          penebakId: s.penebakId, penebakNama: s.penebakId ? ctx.nama(s.penebakId) : null,
          terkunci: s.terkunci.includes(id), pemenangId: s.pemenangId,
          pemenangNama: s.pemenangId ? ctx.nama(s.pemenangId) : null, giliran: gi + 1, total,
        };
      },
    };
  },
};
