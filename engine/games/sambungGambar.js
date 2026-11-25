// games/sambungGambar.js — Sambung Gambar (mirip Gartic Phone Relay):
// Minimal 5 pemain. Tiap pemain memulai/melanjutkan kanvas selama durasi waktu tertentu,
// lalu kanvas dioper ke pemain berikutnya sesuai imajinasi masing-masing sampai orang terakhir!
import { acak, sisa, buatPengatur, sahkanDurasi } from '../util.js';

const DURASI_PAMERAN_MS = 12000;

export default {
  id: 'sambung_gambar',
  nama: 'Sambung Gambar',
  emoji: '🔗',
  gambar: '/images/games/sambung_gambar.jpg',
  warna: '#A78BFA',
  deskripsi: 'Mirip Gartic Phone! Gambar sesuai imajinasimu sebelum waktu habis, lalu kanvas terus dioper ke pemain berikutnya untuk dilanjutkan hingga orang terakhir. Minimal 5 pemain!',
  minPemain: 5,
  maksPemain: 20,
  bukanCampur: true,
  opsi: {
    durasi: { min: 15, maks: 120 },
  },
  bawaan: { durasi: 25 },

  buat(ctx) {
    let urutan = [];      // daftar idPemain pengisi estafet (N pemain)
    let rantaiList = [];  // [{ id, pemantik, strokes, baseCount, baseSids, jejak: [...] }]
    let babak = 0;        // 0 .. urutan.length - 1
    let idxPameran = -1;
    let totalBabak = 0;

    const s = {
      fase: 'gambar', // 'gambar' | 'pameran' | 'selesai'
      berakhir: 0,
      totalMs: 25000,
      sudahKirim: [],
      favoritSuara: {}, // `${idxPameran}:${idPemilih}` -> idKontributor
      totalFavorit: {}, // idKontributor -> jumlah suara favorit
    };
    const { atur, batal } = buatPengatur(ctx, s);

    const msDurasi = () => sahkanDurasi(ctx.pengaturan.durasi ?? 25) * 1000;

    function bersihStrokes(arr, maks = 320) {
      if (!Array.isArray(arr)) return [];
      return arr.slice(-maks).map((raw) => {
        if (!raw || !Array.isArray(raw.titik) || raw.titik.length === 0) return null;
        const warna = typeof raw.warna === 'string' && /^#[0-9A-Fa-f]{3,8}$/.test(raw.warna) ? raw.warna : '#1A1033';
        const tipe = ['spidol', 'pensil', 'kuas', 'penghapus'].includes(raw.tipe) ? raw.tipe : 'spidol';
        const ukuran = Math.max(1, Math.min(48, Number(raw.ukuran) || 6));
        const sid = typeof raw.sid === 'string' ? raw.sid.slice(0, 32) : `s_${Math.random().toString(36).slice(2, 8)}`;
        const titik = raw.titik
          .slice(0, 240)
          .map((pt) => (Array.isArray(pt) && pt.length >= 2 ? [Math.round(Number(pt[0]) || 0), Math.round(Number(pt[1]) || 0)] : null))
          .filter(Boolean);
        return titik.length > 0 ? { sid, warna, tipe, ukuran, titik } : null;
      }).filter(Boolean);
    }

    function infoPemain(id) {
      const p = ctx.pemain().find((x) => x.id === id);
      return p ? { id: p.id, nama: p.nama, avatar: p.avatar } : { id, nama: 'Pemain', avatar: '🎨' };
    }

    function rantaiUntuk(idPemain) {
      const pos = urutan.indexOf(idPemain);
      if (pos < 0 || rantaiList.length === 0) return null;
      const chainIdx = ((pos - babak) % rantaiList.length + rantaiList.length) % rantaiList.length;
      return rantaiList[chainIdx];
    }

    function mulaiBabak() {
      s.sudahKirim = [];
      s.totalMs = msDurasi();
      for (const r of rantaiList) {
        r.baseCount = r.strokes.length;
        r.baseSids = new Set(r.strokes.map((st) => st.sid));
      }
      atur('gambar', s.totalMs, selesaikanBabak);
    }

    function selesaikanBabak() {
      batal();
      for (let ci = 0; ci < rantaiList.length; ci++) {
        const r = rantaiList[ci];
        const pos = (ci + babak) % urutan.length;
        const pelukis = infoPemain(urutan[pos]);
        const tambah = Math.max(0, r.strokes.length - r.baseCount);
        r.jejak.push({
          tahap: babak + 1,
          id: pelukis.id,
          nama: pelukis.nama,
          avatar: pelukis.avatar,
          strokes: r.strokes.map((st) => ({ ...st })),
          tambah,
        });
        if (tambah > 0) ctx.tambahSkor(pelukis.id, 1);
      }

      babak += 1;
      if (babak < totalBabak) {
        mulaiBabak();
      } else {
        idxPameran = 0;
        tampilPameran();
      }
    }

    function tampilPameran() {
      if (idxPameran >= rantaiList.length) {
        s.fase = 'selesai';
        ctx.sinkron();
        return ctx.timer(2500, () => ctx.selesai());
      }
      atur('pameran', DURASI_PAMERAN_MS, () => {
        idxPameran += 1;
        tampilPameran();
      });
    }

    return {
      mulai() {
        const aktif = ctx.aktif();
        urutan = acak(aktif.map((p) => p.id));
        totalBabak = urutan.length;
        babak = 0;
        idxPameran = -1;
        rantaiList = urutan.map((id, i) => {
          const pem = infoPemain(id);
          return {
            id: `chain_${i}_${id}`,
            pemantik: pem,
            strokes: [],
            baseCount: 0,
            baseSids: new Set(),
            jejak: [],
          };
        });
        mulaiBabak();
      },

      tangani(id, aksi, d) {
        if (s.fase === 'gambar') {
          const r = rantaiUntuk(id);
          if (!r) return;

          if (aksi === 'sync_gambar' || aksi === 'coret') {
            if (s.sudahKirim.includes(id)) return;
            const masuk = Array.isArray(d?.strokes) ? bersihStrokes(d.strokes) : [];
            const dasar = r.strokes.slice(0, r.baseCount);
            const tambahan = masuk.filter((st) => !r.baseSids.has(st.sid));
            r.strokes = [...dasar, ...tambahan];
            return;
          }

          if (aksi === 'kirim' || aksi === 'selesai' || aksi === 'oper') {
            if (!s.sudahKirim.includes(id)) {
              if (Array.isArray(d?.strokes)) {
                const masuk = bersihStrokes(d.strokes);
                const dasar = r.strokes.slice(0, r.baseCount);
                const tambahan = masuk.filter((st) => !r.baseSids.has(st.sid));
                r.strokes = [...dasar, ...tambahan];
              }
              s.sudahKirim.push(id);
              ctx.sinkron();
              if (s.sudahKirim.length >= urutan.length) {
                selesaikanBabak();
              }
            }
          }
          return;
        }

        if (s.fase === 'pameran' && aksi === 'pilih_favorit') {
          const r = rantaiList[idxPameran];
          if (!r || !d?.id) return;
          const kontributorSah = r.jejak.some((j) => j.id === d.id);
          if (!kontributorSah) return;
          const kunciVote = `${idxPameran}:${id}`;
          if (s.favoritSuara[kunciVote]) return;
          s.favoritSuara[kunciVote] = d.id;
          s.totalFavorit[d.id] = (s.totalFavorit[d.id] || 0) + 1;
          ctx.tambahSkor(d.id, 3);
        }
      },

      lihat(id) {
        if (s.fase === 'gambar') {
          const r = rantaiUntuk(id);
          const pos = urutan.indexOf(id);
          const dariPos = ((pos - 1) % urutan.length + urutan.length) % urutan.length;
          const kePos = (pos + 1) % urutan.length;
          const pengirim = babak > 0 ? infoPemain(urutan[dariPos]) : null;
          const penerima = babak + 1 < totalBabak ? infoPemain(urutan[kePos]) : null;
          const baseStrokes = r ? r.strokes.slice(0, r.baseCount) : [];
          return {
            fase: s.fase,
            babakKe: babak + 1,
            totalBabak,
            sisaMs: sisa(s.berakhir),
            totalMs: s.totalMs,
            sudahKirim: s.sudahKirim,
            sayaKirim: s.sudahKirim.includes(id),
            pemantikNama: r?.pemantik?.nama || '',
            pengirimNama: pengirim?.nama || null,
            penerimaNama: penerima?.nama || null,
            strokesAwal: baseStrokes,
            strokesSekarang: r ? r.strokes : [],
          };
        }

        if (s.fase === 'pameran') {
          const r = rantaiList[idxPameran];
          const kunciVote = `${idxPameran}:${id}`;
          return {
            fase: s.fase,
            sisaMs: sisa(s.berakhir),
            totalMs: DURASI_PAMERAN_MS,
            pameranKe: idxPameran + 1,
            totalPameran: rantaiList.length,
            rantai: r
              ? {
                  id: r.id,
                  pemantik: r.pemantik,
                  strokesAkhir: r.strokes,
                  jejak: r.jejak,
                }
              : null,
            favoritSaya: s.favoritSuara[kunciVote] || null,
            totalFavorit: s.totalFavorit,
          };
        }

        const top = ctx.pemain()
          .map((p) => ({ id: p.id, nama: p.nama, avatar: p.avatar, skor: p.skor, fav: s.totalFavorit[p.id] || 0 }))
          .sort((a, b) => b.skor - a.skor);
        return {
          fase: 'selesai',
          totalPameran: rantaiList.length,
          totalFavorit: s.totalFavorit,
          rekap: top,
        };
      },

      ringkasan() {
        const top = ctx.pemain().slice().sort((a, b) => b.skor - a.skor)[0];
        if (!top) return null;
        return `${rantaiList.length} karya estafet tercipta! Bintang imajinasi: ${top.nama}`;
      },
    };
  },
};
