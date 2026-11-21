// games/gambarCepat.js — Gambar Cepat! (Online): semua pemain menggambar kata yang sama serentak (fullscreen landscape),
// tombol submit terbuka setelah setengah waktu berjalan, lalu semua karya dinilai bintang 0–5 bergiliran (10 dtk per gambar).
import { acak, FAKTOR, sisa, buatPengatur, sahkanDurasi } from '../util.js';

const DURASI_NILAI_MS = 10000;

export default {
  id: 'gambar_cepat',
  nama: 'Gambar Cepat!',
  emoji: '⚡',
  gambar: '/images/games/gambar_cepat.jpg',
  warna: '#FF8A65',
  deskripsi: 'Semua pemain menggambar kata yang sama serentak dalam mode layar penuh! Submit terbuka di paruh waktu, lalu tiap karya dinilai 0–5 bintang oleh temanmu (gambar sendiri tak bisa dinilai sendiri).',
  minPemain: 2,
  maksPemain: 20,
  bukanCampur: true,
  opsi: {
    kategori: ['campur', 'hewan', 'makanan', 'benda', 'tempat', 'aktivitas', 'profesi'],
    durasi: { min: 20, maks: 180 },
  },
  bawaan: { kategori: 'campur', durasi: 60 },

  buat(ctx) {
    let lukisan = {}; // idPemain -> strokes[]
    let urutanNilai = [];
    let idxNilai = -1;
    let rataBintang = {}; // idPemain -> { rata, pemilih }

    const s = {
      fase: 'gambar', // 'gambar' | 'nilai' | 'selesai'
      kata: '',
      berakhir: 0,
      mulaiGambarMs: 0,
      totalMs: 60000,
      sudahKirim: [],
      targetId: null,
      suara: {}, // idPenilai -> 0..5
    };
    const { atur, batal } = buatPengatur(ctx, s);

    const msDurasi = () => sahkanDurasi(ctx.pengaturan.durasi ?? 60) * 1000;

    function bersihStrokes(arr) {
      if (!Array.isArray(arr)) return [];
      return arr.slice(-180).map((raw) => {
        if (!raw || !Array.isArray(raw.titik) || raw.titik.length === 0) return null;
        return {
          sid: String(raw.sid || `${Date.now()}_${Math.random().toString(36).slice(2, 5)}`),
          warna: typeof raw.warna === 'string' ? raw.warna.slice(0, 20) : '#1A1033',
          ukuran: Math.max(1, Math.min(48, Math.round(Number(raw.ukuran) || 6))),
          tipe: ['spidol', 'pensil', 'kuas', 'penghapus'].includes(raw.tipe) ? raw.tipe : 'spidol',
          titik: raw.titik.slice(0, 500).map((pt) => (Array.isArray(pt) ? [Math.round(Number(pt[0]) || 0), Math.round(Number(pt[1]) || 0)] : [0, 0])),
        };
      }).filter(Boolean);
    }

    function mulaiMenilai() {
      if (s.fase !== 'gambar') return;
      urutanNilai = acak(ctx.aktif().map((p) => p.id));
      idxNilai = -1;
      nilaiBerikutnya();
    }

    function rekapTarget() {
      if (!s.targetId) return;
      const nilaiList = Object.values(s.suara).map((n) => Number(n)).filter((n) => Number.isFinite(n) && n >= 0 && n <= 5);
      const totalBintang = nilaiList.reduce((a, b) => a + b, 0);
      const rata = nilaiList.length ? Math.round((totalBintang / nilaiList.length) * 10) / 10 : 0;
      rataBintang[s.targetId] = { rata, jumlah: nilaiList.length, total: totalBintang };
      // Tambah skor proporsional (rata-rata * 2 agar adil walau jumlah penilai berbeda; 0-10 poin)
      ctx.tambahSkor(s.targetId, Math.round(rata * 2));
    }

    function nilaiBerikutnya() {
      if (s.targetId && s.fase === 'nilai') rekapTarget();
      idxNilai++;
      if (idxNilai >= urutanNilai.length) {
        batal();
        s.targetId = null;
        s.fase = 'selesai';
        ctx.sinkron();
        return ctx.timer(4500, () => ctx.selesai());
      }
      s.targetId = urutanNilai[idxNilai];
      s.suara = {};
      atur('nilai', DURASI_NILAI_MS, nilaiBerikutnya);
    }

    return {
      async mulai() {
        const kat = ctx.pengaturan.kategori;
        const daftar = await ctx.konten('kata_gambar', 50, kat && kat !== 'campur' ? { kategori: kat } : {});
        s.kata = daftar[0] || 'Kucing';
        s.totalMs = msDurasi();
        s.mulaiGambarMs = Date.now();
        s.sudahKirim = [];
        lukisan = {};
        rataBintang = {};
        ctx.aktif().forEach((p) => { lukisan[p.id] = []; });
        atur('gambar', s.totalMs, mulaiMenilai);
      },

      tangani(id, aksi, data) {
        if (s.fase === 'gambar') {
          if (aksi === 'sync_gambar' && Array.isArray(data.strokes)) {
            lukisan[id] = bersihStrokes(data.strokes);
            return;
          }
          if ((aksi === 'kirim' || aksi === 'submit') && !s.sudahKirim.includes(id)) {
            const lewatMs = Date.now() - s.mulaiGambarMs;
            const ambangMs = (s.totalMs * FAKTOR) / 2;
            if (lewatMs < ambangMs) return; // terkunci sebelum setengah waktu
            if (Array.isArray(data.strokes)) lukisan[id] = bersihStrokes(data.strokes);
            s.sudahKirim.push(id);
            const aktif = ctx.aktif();
            if (aktif.length > 0 && aktif.every((p) => s.sudahKirim.includes(p.id))) {
              mulaiMenilai();
            }
          }
          return;
        }

        if (s.fase === 'nilai' && aksi === 'nilai') {
          // Gambar sendiri tidak bisa dinilai sendiri
          if (id === s.targetId) return;
          const bintang = Math.round(Number(data.bintang));
          if (!Number.isFinite(bintang) || bintang < 0 || bintang > 5) return;
          s.suara[id] = bintang;
          const penilaiAktif = ctx.aktif().filter((p) => p.id !== s.targetId);
          if (penilaiAktif.length > 0 && penilaiAktif.every((p) => s.suara[p.id] !== undefined)) {
            nilaiBerikutnya();
          }
        }
      },

      lihat(id) {
        const targetPemilik = s.targetId === id;
        const lewatMs = Date.now() - s.mulaiGambarMs;
        const kunciMs = Math.max(0, Math.round(s.totalMs / 2 - lewatMs / Math.max(0.001, FAKTOR)));
        return {
          fase: s.fase,
          kata: s.kata,
          sisaMs: sisa(s.berakhir),
          totalMs: s.totalMs,
          kunciMs,
          sudahKirim: s.sudahKirim,
          sayaKirim: s.sudahKirim.includes(id),
          targetId: s.targetId,
          targetNama: s.targetId ? ctx.nama(s.targetId) : null,
          targetPemilik,
          targetStrokes: s.targetId ? (lukisan[s.targetId] || []) : [],
          urutanKe: idxNilai + 1,
          totalGambar: urutanNilai.length,
          suaraSaya: targetPemilik ? null : (s.suara[id] ?? null),
          sudahNilai: Object.keys(s.suara).length,
          totalPenilai: Math.max(0, ctx.aktif().length - 1),
          rekap: s.fase === 'selesai'
            ? urutanNilai.map((uid) => ({ id: uid, nama: ctx.nama(uid), ...(rataBintang[uid] || { rata: 0, jumlah: 0 }) }))
            : null,
        };
      },

      ringkasan() {
        const terbaik = Object.entries(rataBintang).sort((a, b) => b[1].rata - a[1].rata)[0];
        if (!terbaik) return null;
        return `Karya terbaik: ${ctx.nama(terbaik[0])} (⭐ ${terbaik[1].rata}/5) untuk kata "${s.kata}"`;
      },

      onPemainBerubah() {
        const aktif = ctx.aktif();
        if (s.fase === 'gambar' && aktif.length > 0 && aktif.every((p) => s.sudahKirim.includes(p.id))) {
          mulaiMenilai();
        } else if (s.fase === 'nilai') {
          const penilaiAktif = aktif.filter((p) => p.id !== s.targetId);
          if (penilaiAktif.length === 0 || penilaiAktif.every((p) => s.suara[p.id] !== undefined)) {
            nilaiBerikutnya();
          }
        }
      },
    };
  },
};
