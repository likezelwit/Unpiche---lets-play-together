// engine/games/drawIt.js — Draw It! (Online Only, 2–5 pemain):
// Bergiliran 1 orang menjadi Penggambar Utama (menggambar bebas / ikut ide kata) dan semua pemain lain
// berusaha meniru gambarnya secara bersamaan! Sistem menilai kemiripan goresan & menampilkan perbandingan.
import { acak, sisa, buatPengatur, sahkanDurasi, sahkanRonde } from '../util.js';

const DURASI_BANDING_MS = 8500;
const GRID_W = 24;
const GRID_H = 15;
const LOGICAL_W = 800;
const LOGICAL_H = 500;

function bersihStrokes(arr, maks = 180) {
  if (!Array.isArray(arr)) return [];
  return arr.slice(-maks).map((raw) => {
    if (!raw || !Array.isArray(raw.titik) || raw.titik.length === 0) return null;
    const warna = typeof raw.warna === 'string' && /^#[0-9A-Fa-f]{3,8}$/.test(raw.warna) ? raw.warna : '#1A1033';
    const tipe = ['spidol', 'pensil', 'kuas', 'penghapus'].includes(raw.tipe) ? raw.tipe : 'spidol';
    const ukuran = Math.max(1, Math.min(48, Math.round(Number(raw.ukuran) || 6)));
    const sid = String(raw.sid || `${Date.now()}_${Math.random().toString(36).slice(2, 5)}`).slice(0, 32);
    const titik = raw.titik
      .slice(0, 320)
      .map((pt) => (Array.isArray(pt) && pt.length >= 2 ? [Math.round(Number(pt[0]) || 0), Math.round(Number(pt[1]) || 0)] : null))
      .filter(Boolean);
    return titik.length > 0 ? { sid, warna, tipe, ukuran, titik } : null;
  }).filter(Boolean);
}

/** Rasterisasi kasar strokes ke grid biner 24x15 (dilate 1 sel untuk toleransi gambar tangan). */
function rasterGrid(strokes = []) {
  const exact = new Uint8Array(GRID_W * GRID_H);
  const dilate = new Uint8Array(GRID_W * GRID_H);
  let adaGoresan = false;

  const tandai = (gx, gy) => {
    if (gx < 0 || gx >= GRID_W || gy < 0 || gy >= GRID_H) return;
    exact[gy * GRID_W + gx] = 1;
    adaGoresan = true;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = gx + dx;
        const ny = gy + dy;
        if (nx >= 0 && nx < GRID_W && ny >= 0 && ny < GRID_H) {
          dilate[ny * GRID_W + nx] = 1;
        }
      }
    }
  };

  for (const st of strokes) {
    if (!st || st.tipe === 'penghapus' || !Array.isArray(st.titik)) continue;
    const pts = st.titik;
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i];
      if (i === 0) {
        tandai(Math.floor((x1 / LOGICAL_W) * GRID_W), Math.floor((y1 / LOGICAL_H) * GRID_H));
      } else {
        const [x0, y0] = pts[i - 1];
        const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 18));
        for (let t = 0; t <= steps; t++) {
          const px = x0 + ((x1 - x0) * t) / steps;
          const py = y0 + ((y1 - y0) * t) / steps;
          tandai(Math.floor((px / LOGICAL_W) * GRID_W), Math.floor((py / LOGICAL_H) * GRID_H));
        }
      }
    }
  }
  return { exact, dilate, adaGoresan };
}

export function hitungKemiripan(strokesKetua = [], strokesPeniru = []) {
  const ref = rasterGrid(strokesKetua);
  const tir = rasterGrid(strokesPeniru);
  if (!ref.adaGoresan || !tir.adaGoresan) return 0;

  let refTotal = 0;
  let refCocok = 0;
  let tirTotal = 0;
  let tirCocok = 0;
  for (let i = 0; i < ref.exact.length; i++) {
    if (ref.exact[i]) {
      refTotal++;
      if (tir.dilate[i]) refCocok++;
    }
    if (tir.exact[i]) {
      tirTotal++;
      if (ref.dilate[i]) tirCocok++;
    }
  }
  if (!refTotal || !tirTotal) return 0;
  const recall = refCocok / refTotal;
  const precision = tirCocok / tirTotal;
  const f1 = (2 * recall * precision) / Math.max(0.001, recall + precision);
  return Math.max(5, Math.min(100, Math.round(f1 * 100)));
}

export default {
  id: 'draw_it',
  nama: 'Draw It!',
  emoji: '✏️',
  gambar: '/images/games/draw_it.jpg',
  warna: '#6366F1',
  deskripsi: '1 orang jadi penggambar utama, pemain lain serentak meniru gambarnya sebelum waktu habis — bergiliran sampai semua kebagian!',
  minPemain: 2,
  maksPemain: 5,
  bukanOffline: true,
  bukanCampur: true,
  opsi: {
    ronde: { min: 1, maks: 3 },
    durasi: { min: 20, maks: 90 },
  },
  bawaan: { ronde: 1, durasi: 35 },

  buat(ctx) {
    let antrean = [];
    let kataIde = [];
    let giliranIdx = -1;
    let lukisanKetua = [];
    let tiruan = {}; // idPemain -> strokes[]
    let hasilRonde = [];
    let rekapSemua = [];

    const s = {
      fase: 'gambar', // 'gambar' | 'banding' | 'selesai'
      ketuaId: null,
      ideKata: '',
      ketuaKunci: false,
      sudahKirim: [],
      berakhir: 0,
      totalMs: 35000,
    };
    const { atur, batal } = buatPengatur(ctx, s);
    const msDurasi = () => sahkanDurasi(ctx.pengaturan.durasi ?? 35) * 1000;

    function mulaiGiliranBerikut() {
      giliranIdx += 1;
      if (giliranIdx >= antrean.length) {
        batal();
        s.fase = 'selesai';
        ctx.sinkron();
        return ctx.timer(3500, () => ctx.selesai());
      }
      s.ketuaId = antrean[giliranIdx];
      s.ideKata = kataIde[giliranIdx % kataIde.length] || 'Rumah';
      s.ketuaKunci = false;
      s.sudahKirim = [];
      lukisanKetua = [];
      tiruan = {};
      hasilRonde = [];
      ctx.aktif().forEach((p) => {
        if (p.id !== s.ketuaId) tiruan[p.id] = [];
      });
      s.totalMs = msDurasi();
      atur('gambar', s.totalMs, selesaikanGambar);
    }

    function selesaikanGambar() {
      if (s.fase !== 'gambar') return;
      batal();
      const peniru = ctx.pemain().filter((p) => p.id !== s.ketuaId);
      let jumlahKemiripan = 0;
      hasilRonde = peniru.map((p) => {
        const st = tiruan[p.id] || [];
        const mirip = hitungKemiripan(lukisanKetua, st);
        jumlahKemiripan += mirip;
        let poin = 0;
        if (mirip >= 75) poin = 4;
        else if (mirip >= 50) poin = 3;
        else if (mirip >= 25) poin = 2;
        else if (st.length > 0) poin = 1;
        if (poin > 0) ctx.tambahSkor(p.id, poin);
        return {
          id: p.id,
          nama: p.nama,
          avatar: p.avatar,
          mirip,
          poin,
          strokes: st,
        };
      }).sort((a, b) => b.mirip - a.mirip);

      const rataMirip = peniru.length ? Math.round(jumlahKemiripan / peniru.length) : 0;
      if (lukisanKetua.length > 0) {
        ctx.tambahSkor(s.ketuaId, rataMirip >= 45 ? 3 : 1);
      }

      if (hasilRonde[0]) {
        rekapSemua.push({
          ketuaNama: ctx.nama(s.ketuaId),
          pemenangNama: hasilRonde[0].nama,
          mirip: hasilRonde[0].mirip,
          kata: s.ideKata,
        });
      }

      atur('banding', DURASI_BANDING_MS, mulaiGiliranBerikut);
    }

    function cekSemuaSelesai() {
      if (s.fase !== 'gambar') return;
      const peniruAktif = ctx.aktif().filter((p) => p.id !== s.ketuaId);
      const ketuaSiap = s.ketuaKunci || !ctx.terhubung(s.ketuaId);
      if (ketuaSiap && peniruAktif.length > 0 && peniruAktif.every((p) => s.sudahKirim.includes(p.id))) {
        selesaikanGambar();
      }
    }

    return {
      async mulai() {
        const ronde = Math.min(3, sahkanRonde(ctx.pengaturan.ronde ?? 1));
        const aktif = acak(ctx.aktif().map((p) => p.id));
        antrean = [];
        for (let r = 0; r < ronde; r++) antrean.push(...acak(aktif));
        const kata = await ctx.konten('kata_gambar', Math.max(12, antrean.length));
        kataIde = acak(kata.length ? kata : ['Kucing', 'Rumah', 'Bunga', 'Roket', 'Pohon', 'Pizza']);
        giliranIdx = -1;
        rekapSemua = [];
        mulaiGiliranBerikut();
      },

      tangani(id, aksi, data) {
        if (s.fase !== 'gambar') return;
        const isKetua = id === s.ketuaId;

        if (isKetua) {
          if (aksi === 'sync_gambar' && Array.isArray(data.strokes)) {
            lukisanKetua = bersihStrokes(data.strokes);
            return;
          }
          if (aksi === 'kunci' || aksi === 'kirim' || aksi === 'selesai') {
            if (Array.isArray(data.strokes)) lukisanKetua = bersihStrokes(data.strokes);
            s.ketuaKunci = true;
            cekSemuaSelesai();
          }
          return;
        }

        if ((aksi === 'sync_gambar' || aksi === 'sync_tiruan') && Array.isArray(data.strokes)) {
          tiruan[id] = bersihStrokes(data.strokes);
          return;
        }
        if ((aksi === 'kirim' || aksi === 'kunci' || aksi === 'selesai') && !s.sudahKirim.includes(id)) {
          if (Array.isArray(data.strokes)) tiruan[id] = bersihStrokes(data.strokes);
          s.sudahKirim.push(id);
          cekSemuaSelesai();
        }
      },

      lihat(id) {
        const sayaKetua = id === s.ketuaId;
        return {
          fase: s.fase,
          giliran: giliranIdx + 1,
          total: antrean.length,
          ketuaId: s.ketuaId,
          ketuaNama: s.ketuaId ? ctx.nama(s.ketuaId) : '—',
          sayaKetua,
          ideKata: sayaKetua ? s.ideKata : '',
          ketuaKunci: s.ketuaKunci,
          lukisanKetua,
          strokesSaya: sayaKetua ? lukisanKetua : (tiruan[id] || []),
          sayaKirim: sayaKetua ? s.ketuaKunci : s.sudahKirim.includes(id),
          sudahKirim: s.sudahKirim,
          hasilRonde: s.fase === 'banding' ? hasilRonde : [],
          sisaMs: sisa(s.berakhir),
          totalMs: s.fase === 'banding' ? DURASI_BANDING_MS : s.totalMs,
          rekapSemua: s.fase === 'selesai' ? rekapSemua : [],
        };
      },

      ringkasan() {
        const top = rekapSemua.slice().sort((a, b) => b.mirip - a.mirip)[0];
        if (!top) return null;
        return `Peniru terjitu: ${top.pemenangNama} (${top.mirip}% mirip gambar ${top.ketuaNama})`;
      },

      onPemainBerubah() {
        cekSemuaSelesai();
      },
    };
  },
};
