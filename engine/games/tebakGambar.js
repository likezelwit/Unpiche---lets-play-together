// games/tebakGambar.js — Tebak Gambar (Online): 1 pemain menggambar kata pilihan sistem, pemain lain menebak via chat.
// Rotasi penggambar acak merata (setiap pemain tepat 1 kali sebelum selesai, tanpa mengulang pemain yang sama 2x).
import { acak, normal, sisa, buatPengatur, sahkanDurasi } from '../util.js';

const POIN_PENEBANG = [6, 5, 4, 2, 2, 1];

export default {
  id: 'tebak_gambar',
  nama: 'Tebak Gambar',
  emoji: '🎨',
  gambar: '/images/games/tebak_gambar.jpg',
  warna: '#64B5F6',
  deskripsi: 'Satu pemain menggambar kata rahasia sistem, yang lain menebak lewat chat! Penebak ke-1, ke-2, ke-3 dapat poin tertinggi; makin banyak yang menebak, penggambar makin panen poin.',
  minPemain: 2,
  maksPemain: 20,
  bukanCampur: true,
  opsi: {
    kategori: ['campur', 'hewan', 'makanan', 'benda', 'tempat', 'aktivitas', 'profesi'],
    durasi: { min: 20, maks: 180 },
  },
  bawaan: { kategori: 'campur', durasi: 60 },

  buat(ctx) {
    let daftarKata = [];
    let urutan = [];
    let gi = -1;
    let total = 0;

    const s = {
      fase: 'gambar',
      penggambarId: null,
      kata: '',
      berakhir: 0,
      strokes: [],
      chatTebak: [],
      sudahTebak: [], // berurutan dari penebak tercepat
    };
    const { atur, batal } = buatPengatur(ctx, s);

    const msDurasi = () => sahkanDurasi(ctx.pengaturan.durasi ?? 60) * 1000;

    function bersihStroke(raw) {
      if (!raw || !Array.isArray(raw.titik) || raw.titik.length === 0) return null;
      const titik = raw.titik
        .slice(0, 600)
        .map((pt) => (Array.isArray(pt) ? [Math.round(Number(pt[0]) || 0), Math.round(Number(pt[1]) || 0)] : [0, 0]));
      return {
        sid: String(raw.sid || `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
        warna: typeof raw.warna === 'string' ? raw.warna.slice(0, 20) : '#1A1033',
        ukuran: Math.max(1, Math.min(48, Math.round(Number(raw.ukuran) || 6))),
        tipe: ['spidol', 'pensil', 'kuas', 'penghapus'].includes(raw.tipe) ? raw.tipe : 'spidol',
        titik,
      };
    }

    let putusTimer = null;
    const batalPutusTimer = () => { if (putusTimer) { ctx.batalTimer(putusTimer); putusTimer = null; } };

    function berikut() {
      batalPutusTimer();
      gi++;
      while (gi < total && ctx.aktif().length > 0 && !ctx.terhubung(urutan[gi])) {
        gi++;
      }
      if (gi >= total) {
        batal();
        s.fase = 'selesai';
        ctx.sinkron();
        return ctx.timer(2500, () => ctx.selesai());
      }
      s.penggambarId = urutan[gi];
      s.kata = daftarKata.pop() || 'Kucing';
      s.strokes = [];
      s.chatTebak = [];
      s.sudahTebak = [];
      atur('gambar', msDurasi(), keHasil);
    }

    function keHasil() {
      batalPutusTimer();
      if (s.fase !== 'gambar') return;
      atur('hasil', 5500, berikut);
    }

    return {
      async mulai() {
        const kat = ctx.pengaturan.kategori;
        daftarKata = await ctx.konten('kata_gambar', 120, kat && kat !== 'campur' ? { kategori: kat } : {});
        // Acak urutan seluruh pemain aktif tanpa pengulangan (masing-masing menggambar tepat 1 kali).
        urutan = acak(ctx.aktif().map((p) => p.id));
        total = urutan.length;
        berikut();
      },

      tangani(id, aksi, data) {
        if (s.fase !== 'gambar') return;

        // Aksi khusus penggambar: coret, undo, bersih
        if (id === s.penggambarId) {
          if (aksi === 'coret') {
            const st = bersihStroke(data.stroke);
            if (!st) return;
            const idx = s.strokes.findIndex((x) => x.sid === st.sid);
            if (idx >= 0) s.strokes[idx] = st;
            else {
              s.strokes.push(st);
              if (s.strokes.length > 220) s.strokes = s.strokes.slice(-220);
            }
          } else if (aksi === 'undo') {
            if (s.strokes.length > 0) s.strokes.pop();
          } else if (aksi === 'bersih') {
            s.strokes = [];
          }
          return;
        }

        // Aksi penebak: kirim tebakan di chat (maks. 15 kata)
        if (aksi === 'tebak' && !s.sudahTebak.includes(id)) {
          const kataList = String(data.teks ?? data.kata ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 15);
          const teks = kataList.join(' ').slice(0, 140);
          if (!teks) return;

          if (normal(teks) === normal(s.kata)) {
            s.sudahTebak.push(id);
            const urutKe = s.sudahTebak.length;
            const poinPenebak = POIN_PENEBANG[Math.min(urutKe - 1, POIN_PENEBANG.length - 1)] ?? 1;
            const poinPenggambar = urutKe === 1 ? 2 : 1; // makin banyak penebak, poin penggambar makin banyak
            ctx.tambahSkor(id, poinPenebak);
            ctx.tambahSkor(s.penggambarId, poinPenggambar);

            const namaPenebak = ctx.nama(id);
            s.chatTebak.push({
              id: `ok_${Date.now()}_${urutKe}`,
              pengirimId: id,
              nama: namaPenebak,
              teks: `${namaPenebak} berhasil menebak gambar`,
              benar: true,
              urutan: urutKe,
              poin: poinPenebak,
            });
            if (s.chatTebak.length > 60) s.chatTebak = s.chatTebak.slice(-60);

            // Tetap lanjut berjalan sampai waktu habis; percepat hanya jika 100% semua penebak aktif sudah berhasil menebak.
            const penebakAktif = ctx.aktif().filter((p) => p.id !== s.penggambarId);
            if (penebakAktif.length > 0 && penebakAktif.every((p) => s.sudahTebak.includes(p.id))) {
              atur('gambar', 1800, keHasil);
            }
          } else {
            s.chatTebak.push({
              id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              pengirimId: id,
              nama: ctx.nama(id),
              teks,
              benar: false,
            });
            if (s.chatTebak.length > 60) s.chatTebak = s.chatTebak.slice(-60);
          }
        }
      },

      lihat(id) {
        const sayaPenggambar = id === s.penggambarId;
        const sayaSudahTebak = s.sudahTebak.includes(id);
        return {
          fase: s.fase,
          penggambarId: s.penggambarId,
          penggambarNama: ctx.nama(s.penggambarId),
          sayaPenggambar,
          sayaSudahTebak,
          kata: sayaPenggambar || sayaSudahTebak || s.fase === 'hasil' ? s.kata : null,
          giliran: gi + 1,
          total,
          sisaMs: sisa(s.berakhir),
          totalMs: msDurasi(),
          strokes: s.strokes,
          chatTebak: s.chatTebak,
          sudahTebak: s.sudahTebak,
        };
      },

      onPemainBerubah() {
        if (s.fase !== 'gambar') return;
        const penebakAktif = ctx.aktif().filter((p) => p.id !== s.penggambarId);
        if (penebakAktif.length > 0 && penebakAktif.every((p) => s.sudahTebak.includes(p.id))) {
          batalPutusTimer();
          return atur('gambar', 1500, keHasil);
        }
        if (s.penggambarId && !ctx.terhubung(s.penggambarId)) {
          if (!putusTimer) {
            putusTimer = ctx.timer(10000, () => {
              putusTimer = null;
              if (s.fase === 'gambar' && !ctx.terhubung(s.penggambarId)) keHasil();
            });
          }
        } else {
          batalPutusTimer();
        }
      },
    };
  },
};
