// games/carian.js — Cari Barangnya!: gacha target -> hitung mundur cari -> semua foto barangnya & tunggu yang lain -> cek foto satu per satu (Sah / Tidak).
import { sisa, hitungJuri, buatPengatur, sahkanDurasi } from '../util.js';

const fotoSah = (f) => (typeof f === 'string' && f.startsWith('data:image/') && f.length <= 90000 ? f : null);

export default function buatCarian(meta, jenisKonten) {
  return {
    ...meta, minPemain: 2, maksPemain: 20,
    opsi: { ronde: [3, 5, 8], durasi: [15, 30, 45, 60] }, bawaan: { ronde: 5, durasi: 45 },

    buat(ctx) {
      let items = [], kandidat = [], rondeKe = 0;
      const s = {
        fase: 'gacha', target: null, berakhir: 0,
        respon: {}, foto: {}, antreanFoto: [], idxPeriksa: -1,
        pemilikId: null, suara: {}, ringkasanRonde: [],
        pemenangId: null, alasan: '',
      };
      const { atur, batal } = buatPengatur(ctx, s);
      const juri = () => ctx.aktif().filter((p) => p.id !== s.pemilikId).map((p) => p.id);

      function mulaiRonde() {
        rondeKe++;
        if (rondeKe > ctx.pengaturan.ronde) {
          batal(); s.fase = 'selesai'; ctx.sinkron();
          return ctx.timer(2500, () => ctx.selesai());
        }
        s.target = items.pop() ?? 'Benda unik di sekitarmu';
        s.respon = {}; s.foto = {}; s.antreanFoto = []; s.idxPeriksa = -1;
        s.pemilikId = null; s.suara = {}; s.ringkasanRonde = [];
        s.pemenangId = null; s.alasan = '';
        // Gacha (3 dtk) -> langsung hitung mundur cari -> setelah waktu habis masuk fase foto.
        atur('gacha', 3000, () => atur('cari', sahkanDurasi(ctx.pengaturan.durasi) * 1000, mulaiFoto));
      }

      function mulaiFoto() {
        s.respon = {}; s.foto = {};
        atur('foto', 40000, mulaiPeriksaSemua);
      }

      function mulaiPeriksaSemua() {
        s.antreanFoto = ctx.aktif().filter((p) => s.foto[p.id]).map((p) => p.id);
        s.idxPeriksa = -1;
        s.ringkasanRonde = [];
        if (!s.antreanFoto.length) {
          return akhiriRonde(null, 'Tidak ada foto yang dikirim pada ronde ini.');
        }
        periksaBerikut();
      }

      function periksaBerikut() {
        s.idxPeriksa++;
        if (s.idxPeriksa >= s.antreanFoto.length) {
          const lolosList = s.ringkasanRonde.filter((r) => r.lolos);
          const pem = lolosList[0]?.id ?? null;
          const alasan = lolosList.length
            ? `${lolosList.map((r) => r.nama).join(', ')} sah (+2 poin)!`
            : 'Belum ada foto yang disahkan juri.';
          return akhiriRonde(pem, alasan);
        }
        s.pemilikId = s.antreanFoto[s.idxPeriksa];
        s.suara = {};
        if (juri().length === 0) return tuntasPeriksa();
        atur('periksa', 15000, tuntasPeriksa);
      }

      function tuntasPeriksa() {
        const h = hitungJuri(s.suara, juri().length);
        const lolos = h.lolos && h.sah > 0;
        if (lolos) ctx.tambahSkor(s.pemilikId, 2);
        s.ringkasanRonde.push({
          id: s.pemilikId, nama: ctx.nama(s.pemilikId),
          lolos, sah: h.sah, tidak: h.tidak,
        });
        periksaBerikut();
      }

      function akhiriRonde(pemenang, alasan) {
        s.pemilikId = null;
        s.pemenangId = pemenang;
        s.alasan = alasan;
        atur('hasil', 4500, mulaiRonde);
      }

      return {
        async mulai() {
          items = await ctx.konten(jenisKonten, 50);
          kandidat = items.filter((x) => typeof x === 'string').slice(0, 24);
          mulaiRonde();
        },
        tangani(id, aksi, data) {
          if (s.fase === 'foto') {
            if (s.respon[id]) return;
            if (aksi === 'foto') {
              const f = fotoSah(data?.foto);
              if (!f) return;
              s.respon[id] = 'foto';
              s.foto[id] = f;
            } else if (aksi === 'tidak_ketemu') {
              s.respon[id] = 'tidak';
            } else return;
            if (ctx.aktif().every((p) => s.respon[p.id])) mulaiPeriksaSemua();
          } else if (aksi === 'nilai' && s.fase === 'periksa' && id !== s.pemilikId) {
            s.suara[id] = Boolean(data.sah);
            if (Object.keys(s.suara).length >= juri().length) tuntasPeriksa();
          }
        },
        lihat(id) {
          const aktif = ctx.aktif();
          return {
            fase: s.fase, target: s.target, kandidat, sisaMs: sisa(s.berakhir),
            durasi: sahkanDurasi(ctx.pengaturan.durasi),
            sayaSudah: Boolean(s.respon[id]),
            sudahKirim: Object.keys(s.respon).length,
            jumlahAktif: aktif.length,
            progresFoto: aktif.map((p) => ({
              id: p.id, nama: p.nama, avatar: p.avatar,
              sudah: Boolean(s.respon[p.id]), adaFoto: Boolean(s.foto[p.id]),
            })),
            pemilikId: s.pemilikId,
            pemilikNama: s.pemilikId ? ctx.nama(s.pemilikId) : null,
            fotoSaatIni: s.fase === 'periksa' && s.pemilikId ? (s.foto[s.pemilikId] || null) : null,
            indeksFoto: s.idxPeriksa >= 0 ? s.idxPeriksa + 1 : 0,
            totalFoto: s.antreanFoto.length,
            suaraSaya: s.suara[id] ?? null,
            sudahMenilai: Object.keys(s.suara).length,
            jumlahJuri: juri().length,
            ringkasanRonde: s.fase === 'hasil' ? s.ringkasanRonde : [],
            rondeKe: Math.min(rondeKe, ctx.pengaturan.ronde), total: ctx.pengaturan.ronde,
            pemenangId: s.pemenangId, pemenangNama: s.pemenangId ? ctx.nama(s.pemenangId) : null, alasan: s.alasan,
            targetKunci: s.fase === 'gacha',
          };
        },
        onPemainBerubah() {
          const aktif = ctx.aktif();
          if (s.fase === 'foto' && aktif.length > 0 && aktif.every((p) => s.respon[p.id])) {
            mulaiPeriksaSemua();
          } else if (s.fase === 'periksa') {
            const juriAktif = juri();
            if (juriAktif.length === 0 || juriAktif.every((jid) => s.suara[jid] !== undefined)) {
              tuntasPeriksa();
            }
          }
        },
      };
    },
  };
};
