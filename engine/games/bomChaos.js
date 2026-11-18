// games/bomChaos.js — Inspirasi: Picoboom. Lakukan tantangan konyol, oper HP sebelum bom meledak.
import { acak, antara, sisa } from '../util.js';

export default {
  id: 'bom_chaos', nama: 'Bom Chaos', emoji: '💣', warna: '#FF5CA8',
  deskripsi: 'Pilih gaya: klasik, kacau, atau santai. Lakukan tantangannya, tahan layar 1 detik untuk oper sebelum bom (timer acak 10–40 detik) meledak!',
  minPemain: 2, maksPemain: 20,
  opsi: { kategori: ['klasik', 'kacau', 'santai'], ronde: [3, 5, 8, 10] }, bawaan: { kategori: 'klasik', ronde: 5 },

  buat(ctx) {
    let daftar = [], urutan = [], pos = 0, rondeKe = 0, timerBom = null;
    const s = { fase: 'main', pemegangId: null, tantangan: '', korbanId: null, jumlahOper: 0, berakhir: 0 };

    const tantanganBaru = () => daftar.pop() ?? 'Bebas! Joget 5 detik!';
    function berikutnya() {
      for (let i = 1; i <= urutan.length; i++) {
        const id = urutan[(pos + i) % urutan.length];
        if (ctx.aktif().some((p) => p.id === id)) return id;
      }
      return urutan[pos];
    }
    function mulaiRonde(pemegang) {
      rondeKe++;
      if (rondeKe > ctx.pengaturan.ronde) {
        s.fase = 'selesai'; ctx.sinkron();
        return ctx.timer(2500, () => ctx.selesai());
      }
      s.fase = 'main'; s.pemegangId = pemegang; s.tantangan = tantanganBaru(); s.jumlahOper = 0; s.korbanId = null;
      pos = urutan.indexOf(pemegang);
      ctx.batalTimer(timerBom);
      timerBom = ctx.timer(antara(10, 40) * 1000, meledak); // durasi bom dirahasiakan dari klien
      ctx.sinkron();
    }
    function meledak() {
      s.fase = 'meledak'; s.korbanId = s.pemegangId;
      ctx.aktif().forEach((p) => { if (p.id !== s.korbanId) ctx.tambahSkor(p.id, 1); });
      s.berakhir = Date.now() + 5000; ctx.sinkron();
      ctx.timer(5000, () => mulaiRonde(s.korbanId));
    }

    return {
      async mulai() {
        daftar = await ctx.konten('tantangan_bom', 100, { kategori: ctx.pengaturan.kategori });
        urutan = acak(ctx.aktif().map((p) => p.id));
        mulaiRonde(urutan[0]);
      },
      tangani(id, aksi) {
        if (aksi !== 'oper' || s.fase !== 'main' || id !== s.pemegangId) return;
        s.pemegangId = berikutnya(); pos = urutan.indexOf(s.pemegangId);
        s.tantangan = tantanganBaru(); s.jumlahOper++;
      },
      lihat() {
        return {
          fase: s.fase, pemegangId: s.pemegangId, pemegangNama: ctx.nama(s.pemegangId),
          berikutNama: s.fase === 'main' ? ctx.nama(berikutnya()) : null, tantangan: s.tantangan,
          korbanId: s.korbanId, korbanNama: s.korbanId ? ctx.nama(s.korbanId) : null,
          jumlahOper: s.jumlahOper, rondeKe: Math.min(rondeKe, ctx.pengaturan.ronde), total: ctx.pengaturan.ronde,
          sisaMs: sisa(s.berakhir), kategori: ctx.pengaturan.kategori,
          bomAktif: s.fase === 'main', // komponen pakai ini untuk mulai/hentikan loop suara "tik tik tik"
        };
      },
    };
  },
};
