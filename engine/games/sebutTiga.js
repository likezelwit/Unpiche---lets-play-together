// games/sebutTiga.js — Sebut N: sebutkan N hal dari kategori sebelum waktu habis. Teman-teman jadi juri.
// "Sebut 3" sekarang bisa diatur jumlahnya (sebutan) hingga 50, ronde & timer fleksibel.
import { acak, sisa, hitungJuri, buatPengatur, sahkanDurasi } from '../util.js';

export default {
  id: 'sebut_3', nama: 'Sebut 3', emoji: '🗣️', warna: '#AED581',
  deskripsi: 'Sebutkan 3 hal dari kategori sebelum waktu habis. Teman-teman memvoting sah atau tidak! Jumlah sebutan bisa diatur sampai 50.',
  minPemain: 2, maksPemain: 20,
  // ronde: 1–10 (MAKS_RONDE). durasi: 10–180 dtk. sebutan: 1–50 (default 3).
  opsi: { ronde: { min: 1, maks: 10 }, durasi: { min: 10, maks: 180 }, sebutan: { min: 1, maks: 50 } },
  bawaan: { ronde: 2, durasi: 15, sebutan: 3 },

  buat(ctx) {
    let daftar = [], urutan = [], gi = -1, total = 0;
    const s = { fase: 'bersiap', pemainId: null, kategori: '', berakhir: 0, suara: {}, lolos: null };
    const { atur, batal } = buatPengatur(ctx, s);
    const juri = () => ctx.aktif().filter((p) => p.id !== s.pemainId).map((p) => p.id);
    const jumlahSebutan = () => Math.max(1, Math.min(50, Number(ctx.pengaturan.sebutan) || 3));
    const formatKategori = (teks, n) => String(teks || '').replace(/^sebut\s+\d+/i, `Sebut ${n}`);

    function berikut() {
      gi++;
      while (gi < total && ctx.aktif().length > 0 && !ctx.terhubung(urutan[gi % urutan.length])) {
        gi++;
      }
      if (gi >= total) {
        batal(); s.fase = 'selesai'; ctx.sinkron();
        return ctx.timer(2500, () => ctx.selesai());
      }
      const n = jumlahSebutan();
      const raw = daftar.pop() ?? `Sebut ${n} benda di sekitarmu`;
      s.pemainId = urutan[gi % urutan.length]; s.kategori = formatKategori(raw, n);
      s.suara = {}; s.lolos = null;
      atur('bersiap', 10000, mulaiMain);
    }
    const mulaiMain = () => atur('main', sahkanDurasi(ctx.pengaturan.durasi) * 1000, periksa);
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
          sisaMs: sisa(s.berakhir), durasi: sahkanDurasi(ctx.pengaturan.durasi), sebutan: jumlahSebutan(),
          suaraSaya: s.suara[id] ?? null, sudahMenilai: Object.keys(s.suara).length, jumlahJuri: juri().length, lolos: s.lolos,
          giliran: gi + 1, total,
        };
      },
      onPemainBerubah() {
        if (s.fase === 'periksa') {
          const juriAktif = juri();
          if (juriAktif.length === 0 || juriAktif.every((jid) => s.suara[jid] !== undefined)) tuntas();
        }
      },
    };
  },
};
