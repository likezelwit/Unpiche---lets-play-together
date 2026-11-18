// games/campur.js — Mode Campur: playlist acak mini-game dari semua game lain, masing-masing 1 ronde singkat.
import { acak, sisa, buatTimer } from '../util.js';

export default {
  id: 'campur', nama: 'Campur', emoji: '🎲', warna: '#FFD54F',
  deskripsi: 'Rangkaian acak mini-game dari semua mode. Tiap game singkat, skor dijumlahkan. Siap-siap kaget!',
  minPemain: 2, maksPemain: 20, opsi: { ronde: [3, 5, 8, 10] }, bawaan: { ronde: 5 },

  buat(ctx) {
    let playlist = [], i = 0, sub = null, subMeta = null, subCtx = null;
    const s = { berakhir: 0 };

    function berikut() {
      sub = null;
      if (i >= playlist.length) { s.fase = 'selesai'; ctx.sinkron(); return ctx.timer(2500, () => ctx.selesai()); }
      subMeta = playlist[i++];
      s.berakhir = Date.now() + 6000; s.fase = 'jeda';
      ctx.sinkron();
      ctx.timer(6000, mulaiSub);
    }
    async function mulaiSub() {
      const tm = buatTimer();
      const bawaan = subMeta.bawaan || {};
      const instance = { ref: null };
      subCtx = {
        ...ctx, ...tm,
        pengaturan: { ...ctx.pengaturan, ...bawaan, ronde: 1, maksGiliran: 2, singkat: true, durasi: Math.min(bawaan.durasi ?? 30, 30) },
        selesai: () => { if (sub !== instance.ref) return; tm.bersihTimer(); berikut(); },
      };
      instance.ref = subMeta.buat(subCtx);
      sub = instance.ref;
      await sub.mulai();
      ctx.sinkron();
    }

    return {
      mulai() {
        const n = ctx.aktif().length;
        const layak = ctx.registri().filter((g) => g.id !== 'campur' && !g.butuhKamera && g.minPemain <= n);
        const jumlah = ctx.pengaturan.ronde;
        const acakan = acak(layak);
        for (let k = 0; k < jumlah; k++) playlist.push(acakan[k % acakan.length]);
        berikut();
      },
      tangani(id, aksi, data) { sub?.tangani(id, aksi, data); },
      lihat(id) {
        const info = { ke: Math.min(i, playlist.length), dari: playlist.length };
        if (sub) return { ...sub.lihat(id), jenis: subMeta.id, campur: info };
        return {
          jenis: 'campur', fase: s.fase, campur: info, sisaMs: sisa(s.berakhir),
          berikutnya: subMeta && s.fase === 'jeda' ? { id: subMeta.id, nama: subMeta.nama, emoji: subMeta.emoji, deskripsi: subMeta.deskripsi, warna: subMeta.warna } : null,
        };
      },
    };
  },
};
