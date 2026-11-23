// games/tabu.js — Jelaskan kata tanpa menyebut kata terlarang. Tim lawan menjaga dengan tombol TABU.
import { acak, sisa, buatPengatur, sahkanDurasi } from '../util.js';

export default {
  id: 'tabu', nama: 'Tabu', emoji: '🚫', warna: '#FF8A5B', bukanOnline: true,
  deskripsi: 'Jelaskan kata tanpa menyebut kata terlarang! Tim lawan siap menekan tombol TABU. Butuh 2 tim.',
  minPemain: 4, maksPemain: 20,
  // ronde 1–5 (maks 5), durasi 10–180 dtk (90 dtk / 3 menit maks, sesuai permintaan).
  opsi: { ronde: { min: 1, maks: 5 }, durasi: { min: 10, maks: 180 }, kategori: ['semua', 'tongkrongan', 'keluarga', 'nostalgia', 'umum'] }, bawaan: { ronde: 1, durasi: 60, kategori: 'semua' },

  buat(ctx) {
    let kartu = [], antrean = [], gi = -1;
    const tim = {};
    const s = { fase: 'bersiap', giverId: null, kartu: null, nomor: 0, berakhir: 0, benar: 0, tabu: 0, lewat: 0 };
    const { atur, batal } = buatPengatur(ctx, s);

    const kartuBerikut = () => { s.kartu = kartu.pop() ?? { kata: 'Kartu habis', terlarang: [] }; s.nomor++; };
    function berikut() {
      gi++;
      if (gi >= antrean.length) {
        batal(); s.fase = 'selesai'; ctx.sinkron();
        return ctx.timer(2500, () => ctx.selesai());
      }
      s.giverId = antrean[gi]; s.benar = s.tabu = s.lewat = 0; s.kartu = null;
      atur('bersiap', 15000, mulaiMain);
    }
    function mulaiMain() {
      kartuBerikut();
      atur('main', sahkanDurasi(ctx.pengaturan.durasi) * 1000, () => atur('jeda', 4000, berikut));
    }

    return {
      async mulai() {
        kartu = await ctx.konten('tabu', 100, { kategori: ctx.pengaturan.kategori, kataKustom: ctx.pengaturan.kataKustom });
        const ids = acak(ctx.aktif().map((p) => p.id));
        const A = [], B = [];
        ids.forEach((id, i) => { (i % 2 ? B : A).push(id); tim[id] = i % 2; });
        const putaran = Math.max(A.length, B.length) * ctx.pengaturan.ronde;
        for (let i = 0; i < putaran; i++) antrean.push(A[i % A.length], B[i % B.length]);
        antrean = antrean.slice(0, ctx.pengaturan.maksGiliran ?? Infinity);
        berikut();
      },
      tangani(id, aksi, data) {
        if (id === s.giverId && aksi === 'mulai' && s.fase === 'bersiap') return mulaiMain();
        if (s.fase !== 'main') return;
        if (id === s.giverId && aksi === 'benar') {
          s.benar++;
          ctx.aktif().filter((p) => tim[p.id] === tim[s.giverId]).forEach((p) => ctx.tambahSkor(p.id, 1));
          kartuBerikut();
        } else if (id === s.giverId && aksi === 'lewat') { s.lewat++; kartuBerikut(); }
        else if (aksi === 'tabu' && tim[id] !== undefined && tim[id] !== tim[s.giverId] && data.nomor === s.nomor) {
          s.tabu++; ctx.tambahSkor(s.giverId, -1); kartuBerikut();
        }
      },
      lihat(id) {
        const peran = id === s.giverId ? 'pemberi' : tim[id] === tim[s.giverId] ? 'penebak' : 'pengawas';
        return {
          fase: s.fase, peran, giverId: s.giverId, giverNama: ctx.nama(s.giverId),
          kartu: s.fase === 'main' && peran !== 'penebak' ? s.kartu : null, nomor: s.nomor,
          sisaMs: sisa(s.berakhir), durasi: ctx.pengaturan.durasi, benar: s.benar, tabu: s.tabu, lewat: s.lewat,
          giliran: gi + 1, total: antrean.length,
        };
      },
    };
  },
};
