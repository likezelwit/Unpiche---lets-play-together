// games/jujurBerani.js — Truth or Dare versi Indonesia.
import { acak, pilih, sisa, buatPengatur } from '../util.js';

export default {
  id: 'jujur_berani', nama: 'Jujur atau Berani', emoji: '🔥', warna: '#FFB74D',
  deskripsi: 'Pilih Jujur atau Berani! Selesaikan untuk dapat poin, lewati kehilangan poin.',
  minPemain: 2, maksPemain: 20, opsi: { ronde: [1, 2, 3], kategori: ['semua', 'tongkrongan', 'keluarga', 'nostalgia', 'umum'] }, bawaan: { ronde: 2, kategori: 'semua' },

  buat(ctx) {
    let jujur = [], berani = [], urutan = [], gi = -1, total = 0;
    const s = { fase: 'pilih', pemainId: null, jenis: null, isi: '', berakhir: 0, hasil: null };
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
      s.pemainId = urutan[gi % urutan.length]; s.jenis = null; s.isi = ''; s.hasil = null;
      atur('pilih', 20000, () => pilihJenis(pilih(['jujur', 'berani'])));
    }
    function pilihJenis(j) {
      s.jenis = j;
      s.isi = (j === 'jujur' ? jujur : berani).pop() ?? 'Bebas! Ceritakan hal paling memalukanmu.';
      atur('jalan', 60000, () => tugas(false));
    }
    function tugas(berhasil) {
      s.hasil = berhasil ? 'selesai' : 'lewat';
      if (berhasil) ctx.tambahSkor(s.pemainId, 1);
      else if (ctx.skor(s.pemainId) > 0) ctx.tambahSkor(s.pemainId, -1);
      atur('hasil', 3000, berikut);
    }

    return {
      async mulai() {
        [jujur, berani] = await Promise.all([
          ctx.konten('jujur', 100, { kategori: ctx.pengaturan.kategori, kataKustom: ctx.pengaturan.kataKustom }),
          ctx.konten('berani', 100, { kategori: ctx.pengaturan.kategori, kataKustom: ctx.pengaturan.kataKustom }),
        ]);
        urutan = acak(ctx.aktif().map((p) => p.id));
        total = Math.min(urutan.length * ctx.pengaturan.ronde, ctx.pengaturan.maksGiliran ?? Infinity);
        berikut();
      },
      tangani(id, aksi, data) {
        if (id !== s.pemainId) return;
        if (aksi === 'pilih' && s.fase === 'pilih' && ['jujur', 'berani'].includes(data.tipe)) pilihJenis(data.tipe);
        else if (aksi === 'selesai' && s.fase === 'jalan') tugas(true);
        else if (aksi === 'lewati' && s.fase === 'jalan') tugas(false);
      },
      lihat() {
        return {
          fase: s.fase, pemainId: s.pemainId, pemainNama: ctx.nama(s.pemainId), tipe: s.jenis, isi: s.isi,
          hasil: s.hasil, sisaMs: sisa(s.berakhir), giliran: gi + 1, total,
        };
      },
    };
  },
};
