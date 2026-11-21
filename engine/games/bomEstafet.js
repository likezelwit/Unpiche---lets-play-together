// games/bomEstafet.js — Hot potato: oper bom ke siapa saja. Yang meledak tersingkir; terakhir bertahan menang.
import { acak, antara, pilih, sisa } from '../util.js';

export default {
  id: 'bom_estafet', nama: 'Bom Estafet', emoji: '🧨', warna: '#FF7043', bukanOnline: true,
  deskripsi: 'Sebut sesuatu dari kategori, lalu oper bom ke siapa saja (tidak boleh balik ke pengoper). Yang kena ledakan tersingkir!',
  minPemain: 3, maksPemain: 20, opsi: {}, bawaan: {},

  buat(ctx) {
    let kategori = [], hidup = [], tersingkir = [], timerBom = null, awal = 0;
    const s = { fase: 'main', pemegangId: null, pengoperId: null, kategori: '', korbanId: null, berakhir: 0, pemenangIds: [] };
    const kat = () => kategori.pop() ?? 'Apa saja!';

    function mulaiRonde(pemegang) {
      s.fase = 'main'; s.pemegangId = pemegang; s.pengoperId = null; s.kategori = kat(); s.korbanId = null;
      ctx.batalTimer(timerBom);
      timerBom = ctx.timer(antara(8, Math.max(14, 8 + hidup.length * 3)) * 1000, meledak);
      ctx.sinkron();
    }
    function meledak() {
      const korban = s.pemegangId;
      s.korbanId = korban; hidup = hidup.filter((h) => h !== korban); tersingkir.push(korban);
      ctx.tambahSkor(korban, tersingkir.length);
      const akhir = hidup.length <= 1 || ctx.pengaturan.singkat;
      s.fase = 'meledak'; s.berakhir = Date.now() + 4000; ctx.sinkron();
      ctx.timer(4000, () => {
        if (!akhir) return mulaiRonde(pilih(hidup));
        hidup.forEach((h) => ctx.tambahSkor(h, awal));
        s.pemenangIds = [...hidup]; s.fase = 'selesai'; ctx.sinkron();
        ctx.timer(3500, () => ctx.selesai());
      });
    }

    return {
      async mulai() {
        kategori = await ctx.konten('kategori_estafet', 100);
        hidup = acak(ctx.aktif().map((p) => p.id)); awal = hidup.length;
        mulaiRonde(hidup[0]);
      },
      tangani(id, aksi, data) {
        if (aksi !== 'oper' || s.fase !== 'main' || id !== s.pemegangId) return;
        if (!hidup.includes(data.id) || data.id === id) return;
        if (data.id === s.pengoperId && hidup.length > 2) return; // tidak boleh balik ke pengoper
        s.pengoperId = id; s.pemegangId = data.id; s.kategori = kat();
      },
      lihat() {
        return {
          fase: s.fase, pemegangId: s.pemegangId, pemegangNama: ctx.nama(s.pemegangId), pengoperId: s.pengoperId,
          kategori: s.kategori, korbanId: s.korbanId, korbanNama: s.korbanId ? ctx.nama(s.korbanId) : null,
          hidup: hidup.map((id) => ({ id, nama: ctx.nama(id) })), tersingkir, sisaMs: sisa(s.berakhir),
          pemenangIds: s.pemenangIds,
          bomAktif: s.fase === 'main', // komponen pakai ini untuk mulai/hentikan loop suara "tik tik tik"
        };
      },
    };
  },
};
