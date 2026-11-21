// games/suaraTerbalik.js — Satu pemain (pembicara) merekam kalimat, HP memutarnya TERBALIK. Lainnya menirukan suara
// terbalik itu (mereka dengar, lalu rekam tiruan). Pembicara memutar tiruan → sistem balik lagi → bandingkan: benar/salah.
//
// Alur baru (sesuai permintaan revisi):
//   rekam(40dtk) → membalik(animasi "Lagi dibalik…", 2,5dtk) → vn(card VN muncul, bisa diklik berulang) →
//   pemain lain klik "tiru" → tiru(rekam 6dtk) → membalikTiruan(2,5dtk) → vnTiruan(card VN tiruan) →
//   pembicara nilai: benar/salah.
import { acak, sisa, buatPengatur } from '../util.js';

export default {
  id: 'suara_terbalik', nama: 'Suara Terbalik', emoji: '🔁', warna: '#7986CB',
  deskripsi: 'Rekam kalimat, HP memutarnya terbalik. Tirukan suaranya — sistem membalik tiruanmu & pembicara menilai benar/salah!',
  minPemain: 2, maksPemain: 20,
  opsi: { ronde: { min: 1, maks: 10 } }, bawaan: { ronde: 1 },

  buat(ctx) {
    let daftar = [], urutan = [], gi = -1, total = 0;
    const s = {
      fase: 'rekam', pembicaraId: null, frasa: '', berakhir: 0,
      penebakId: null, terkunci: [], pemenangId: null,
      // Status VN (card "voice note"): siap = true berarti card sudah muncul & bisa diputar.
      vnSiap: false, vnTiruanSiap: false,
      // Siapa yang sedang meniru (penebak yang menekan "tiru").
      peniruId: null,
    };
    const { atur, batal } = buatPengatur(ctx, s);

    function berikut() {
      gi++;
      while (gi < total && ctx.aktif().length > 0 && !ctx.terhubung(urutan[gi % urutan.length])) {
        gi++;
      }
      if (gi >= total) {
        batal(); s.fase = 'selesai'; ctx.sinkron();
        return ctx.timer(2500, () => ctx.selesai());
      }
      s.pembicaraId = urutan[gi % urutan.length]; s.frasa = daftar.pop() ?? 'Selamat pagi dunia';
      s.terkunci = []; s.penebakId = null; s.pemenangId = null; s.vnSiap = false; s.vnTiruanSiap = false; s.peniruId = null;
      atur('rekam', 40000, () => hasil(null));
    }
    const hasil = (pemenangId) => { s.pemenangId = pemenangId; atur('hasil', 5000, berikut); };
    function salah() {
      s.terkunci.push(s.peniruId); s.peniruId = null; s.vnTiruanSiap = false; s.penebakId = null;
      const masihAda = ctx.aktif().some((p) => p.id !== s.pembicaraId && !s.terkunci.includes(p.id));
      if (masihAda) atur('vn', 60000, () => hasil(null)); // kembali ke card VN, tunggu peniru lain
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
        // Pembicara selesai rekam → masuk fase membalik (animasi) lalu VN.
        if (id === s.pembicaraId && aksi === 'rekaman_siap' && s.fase === 'rekam') {
          atur('membalik', 2500, () => { s.vnSiap = true; atur('vn', 60000, () => hasil(null)); });
          return;
        }
        // Pemain lain menekan "tiru" → masuk fase tiru (rekam tiruan).
        if (id !== s.pembicaraId && aksi === 'tiru' && s.fase === 'vn' && !s.terkunci.includes(id)) {
          s.peniruId = id; s.vnTiruanSiap = false;
          atur('tiru', 12000, () => { s.penebakId = s.peniruId; atur('membalik_tiruan', 2500, () => { s.vnTiruanSiap = true; atur('vn_tiruan', 30000, salah); }); });
          return;
        }
        // Peniru selesai rekam tiruan → langsung lompat ke membalik_tiruan (tak tunggu timer).
        if (id === s.peniruId && aksi === 'tiruan_siap' && s.fase === 'tiru') {
          s.penebakId = s.peniruId;
          atur('membalik_tiruan', 2500, () => { s.vnTiruanSiap = true; atur('vn_tiruan', 30000, salah); });
          return;
        }
        // Pembicara menilai: benar/salah.
        if (id === s.pembicaraId && aksi === 'nilai' && s.fase === 'vn_tiruan') {
          if (data.benar) { ctx.tambahSkor(s.penebakId, 2); ctx.tambahSkor(s.pembicaraId, 1); hasil(s.penebakId); }
          else salah();
          return;
        }
        // Pembicara lewati (bila tak ada yang bisa meniru).
        if (id === s.pembicaraId && aksi === 'lewati' && s.fase === 'rekam') hasil(null);
      },
      lihat(id) {
        const sayaPembicara = id === s.pembicaraId;
        return {
          fase: s.fase, pembicaraId: s.pembicaraId, pembicaraNama: ctx.nama(s.pembicaraId),
          frasa: sayaPembicara || s.fase === 'hasil' ? s.frasa : null, sisaMs: sisa(s.berakhir),
          penebakId: s.penebakId, penebakNama: s.penebakId ? ctx.nama(s.penebakId) : null,
          peniruId: s.peniruId, peniruNama: s.peniruId ? ctx.nama(s.peniruId) : null,
          terkunci: s.terkunci.includes(id), pemenangId: s.pemenangId,
          pemenangNama: s.pemenangId ? ctx.nama(s.pemenangId) : null, giliran: gi + 1, total,
          vnSiap: s.vnSiap, vnTiruanSiap: s.vnTiruanSiap,
          sayaPembicara, sayaPeniru: id === s.peniruId,
        };
      },
    };
  },
};
