// games/tebakAngka.js — Tebak angka rahasia 1–100 bergiliran, dengan petunjuk naik/turun.
import { acak, antara, sisa, buatPengatur } from '../util.js';

export default {
  id: 'tebak_angka', nama: 'Tebak Angka', emoji: '🔢', warna: '#4FC3F7',
  deskripsi: 'Ada angka rahasia 1–100. Tebak bergiliran, dapat petunjuk lebih tinggi atau lebih rendah. Yang tepat menebak dapat 3 poin!',
  minPemain: 2, maksPemain: 20, opsi: { ronde: [1, 3, 5] }, bawaan: { ronde: 3 },

  buat(ctx) {
    let rondeKe = 0, urutan = [], gi = 0, rahasia = 0;
    const s = { fase: 'main', min: 1, max: 100, giliranId: null, riwayat: [], berakhir: 0, pemenangId: null };
    const { atur, batal } = buatPengatur(ctx, s);

    let putusTimer = null;
    const batalPutusTimer = () => { if (putusTimer) { ctx.batalTimer(putusTimer); putusTimer = null; } };

    function mulaiRonde() {
      batalPutusTimer();
      rondeKe++;
      if (rondeKe > ctx.pengaturan.ronde) {
        batal(); s.fase = 'selesai'; ctx.sinkron();
        return ctx.timer(2500, () => ctx.selesai());
      }
      rahasia = antara(1, 100); s.min = 1; s.max = 100; s.riwayat = []; s.pemenangId = null;
      const aktifIds = ctx.aktif().map((p) => p.id);
      urutan = acak(aktifIds.length ? aktifIds : ctx.pemain().map((p) => p.id)); gi = 0;
      giliran();
    }
    function giliran() {
      batalPutusTimer();
      let langkah = 0;
      while (langkah < urutan.length && ctx.aktif().length > 0 && !ctx.terhubung(urutan[gi % urutan.length])) {
        gi++;
        langkah++;
      }
      s.giliranId = urutan[gi % urutan.length];
      atur('main', 20000, () => { s.riwayat.push({ id: s.giliranId, angka: null, petunjuk: 'lewat' }); gi++; giliran(); });
    }

    return {
      mulai() { mulaiRonde(); },
      tangani(id, aksi, data) {
        if (aksi !== 'tebak' || s.fase !== 'main' || id !== s.giliranId) return;
        const n = Number(data.angka);
        if (!Number.isInteger(n) || n < s.min || n > s.max) return;
        if (n === rahasia) {
          batalPutusTimer();
          s.pemenangId = id; ctx.tambahSkor(id, 3);
          s.riwayat.push({ id, angka: n, petunjuk: 'benar' });
          return atur('hasil', 4000, mulaiRonde);
        }
        if (n < rahasia) s.min = n + 1; else s.max = n - 1;
        s.riwayat.push({ id, angka: n, petunjuk: n < rahasia ? 'naik' : 'turun' });
        gi++; giliran();
      },
      lihat() {
        return {
          fase: s.fase, min: s.min, max: s.max, giliranId: s.giliranId, giliranNama: ctx.nama(s.giliranId),
          riwayat: s.riwayat.slice(-8).map((r) => ({ ...r, nama: ctx.nama(r.id) })), sisaMs: sisa(s.berakhir),
          rahasia: s.fase === 'hasil' ? rahasia : null, pemenangId: s.pemenangId,
          pemenangNama: s.pemenangId ? ctx.nama(s.pemenangId) : null,
          rondeKe: Math.min(rondeKe, ctx.pengaturan.ronde), total: ctx.pengaturan.ronde,
        };
      },
      onPemainBerubah() {
        if (s.fase !== 'main' || !s.giliranId) return;
        if (!ctx.terhubung(s.giliranId)) {
          if (!putusTimer) {
            putusTimer = ctx.timer(6000, () => {
              putusTimer = null;
              if (s.fase === 'main' && s.giliranId && !ctx.terhubung(s.giliranId)) {
                s.riwayat.push({ id: s.giliranId, angka: null, petunjuk: 'lewat' });
                gi++;
                giliran();
              }
            });
          }
        } else {
          batalPutusTimer();
        }
      },
    };
  },
};
