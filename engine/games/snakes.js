// engine/games/snakes.js — Snakes Arena (Online Only, 3–8 pemain):
// Arena ular multipemain real-time! Kumpulkan bola energi agar ular makin panjang,
// potong jalur lawan untuk menyingkirkannya dan merebut poin bonus.
import { acak, sisa, sahkanDurasi } from '../util.js';

export const GRID_W = 28;
export const GRID_H = 20;

const WARNA_ULAR = [
  '#10B981', '#3B82F6', '#F43F5E', '#F59E0B',
  '#8B5CF6', '#06B6D4', '#EC4899', '#84CC16',
];

const DIR_VEC = {
  U: [0, -1],
  D: [0, 1],
  L: [-1, 0],
  R: [1, 0],
};

const LAWAN_ARAH = { U: 'D', D: 'U', L: 'R', R: 'L' };

export default {
  id: 'snakes',
  nama: 'Snakes Arena',
  emoji: '🐍',
  gambar: '/images/games/snakes.jpg',
  warna: '#10B981',
  deskripsi: 'Arena ular 3–8 pemain! Kumpulkan orb cahaya untuk memanjang dan potong jalan ular lawan sebelum waktu habis.',
  minPemain: 3,
  maksPemain: 8,
  bukanOffline: true,
  bukanCampur: true,
  opsi: {
    durasi: { min: 30, maks: 120 },
    kecepatan: ['santai', 'normal', 'cepat'],
  },
  bawaan: { durasi: 60, kecepatan: 'normal' },

  buat(ctx) {
    let ular = {}; // idPemain -> { id, nama, avatar, warna, tubuh: [[x,y],...], dir, antreDir, tumbuh, hidup, skor, eliminasi }
    let makanan = []; // [{ x, y, tipe: 'normal'|'emas', nilai }]
    let tickTimer = null;

    const s = {
      fase: 'main', // 'main' | 'selesai'
      berakhir: 0,
      totalMs: 60000,
      pemenangNama: null,
    };

    const msDurasi = () => sahkanDurasi(ctx.pengaturan.durasi ?? 60) * 1000;
    const tickMs = () => {
      const k = ctx.pengaturan.kecepatan;
      if (k === 'cepat') return 115;
      if (k === 'santai') return 195;
      return 150;
    };

    function selTerisiSet() {
      const set = new Set();
      Object.values(ular).forEach((u) => {
        if (!u.hidup) return;
        u.tubuh.forEach(([x, y]) => set.add(`${x},${y}`));
      });
      return set;
    }

    function tambahMakanan(jumlah = 1, tipe = 'normal') {
      const terisi = selTerisiSet();
      makanan.forEach((m) => terisi.add(`${m.x},${m.y}`));
      for (let i = 0; i < jumlah; i++) {
        for (let coba = 0; coba < 40; coba++) {
          const x = 1 + Math.floor(Math.random() * (GRID_W - 2));
          const y = 1 + Math.floor(Math.random() * (GRID_H - 2));
          const key = `${x},${y}`;
          if (!terisi.has(key)) {
            terisi.add(key);
            const isEmas = tipe === 'emas' || Math.random() < 0.14;
            makanan.push({ x, y, tipe: isEmas ? 'emas' : 'normal', nilai: isEmas ? 3 : 1 });
            break;
          }
        }
      }
    }

    function akhiri() {
      if (s.fase === 'selesai') return;
      ctx.batalTimer(tickTimer);
      tickTimer = null;
      const hidupList = Object.values(ular).filter((u) => u.hidup);
      if (hidupList.length === 1) {
        ctx.tambahSkor(hidupList[0].id, 5);
        hidupList[0].skor += 5;
        s.pemenangNama = hidupList[0].nama;
      } else {
        const top = ctx.pemain().slice().sort((a, b) => b.skor - a.skor)[0];
        s.pemenangNama = top?.nama || null;
      }
      s.fase = 'selesai';
      ctx.sinkron();
      ctx.timer(3200, () => ctx.selesai());
    }

    function langkahTick() {
      if (s.fase !== 'main') return;
      if (Date.now() >= s.berakhir) {
        akhiri();
        return;
      }

      const daftarHidup = Object.values(ular).filter((u) => u.hidup);
      if (daftarHidup.length <= 1) {
        akhiri();
        return;
      }

      // 1. Tentukan kepala baru tiap ular
      const kepalaBaru = {};
      for (const u of daftarHidup) {
        if (u.antreDir && LAWAN_ARAH[u.dir] !== u.antreDir) {
          u.dir = u.antreDir;
        }
        u.antreDir = null;
        const [dx, dy] = DIR_VEC[u.dir] || [1, 0];
        const [hx, hy] = u.tubuh[0];
        kepalaBaru[u.id] = [hx + dx, hy + dy];
      }

      // 2. Cek tabrakan dinding, badan sendiri, badan lawan, atau kepala-ke-kepala
      const matiIds = new Set();
      const pembunuh = {}; // korbanId -> killerId
      for (const u of daftarHidup) {
        const [nx, ny] = kepalaBaru[u.id];
        if (nx < 0 || nx >= GRID_W || ny < 0 || ny >= GRID_H) {
          matiIds.add(u.id);
          continue;
        }
        // Tabrak sesama kepala
        for (const lain of daftarHidup) {
          if (lain.id === u.id) continue;
          const [lx, ly] = kepalaBaru[lain.id];
          if (lx === nx && ly === ny) {
            matiIds.add(u.id);
            matiIds.add(lain.id);
          }
        }
        // Tabrak badan (sendiri atau lawan)
        for (const target of daftarHidup) {
          const limit = target.tumbuh > 0 ? target.tubuh.length : target.tubuh.length - 1;
          const start = target.id === u.id ? 0 : 0;
          for (let idx = start; idx < limit; idx++) {
            const [bx, by] = target.tubuh[idx];
            if (bx === nx && by === ny) {
              matiIds.add(u.id);
              if (target.id !== u.id) pembunuh[u.id] = target.id;
              break;
            }
          }
          if (matiIds.has(u.id)) break;
        }
      }

      // 3. Terapkan kematian -> tebar orb di posisi tubuhnya
      for (const idMati of matiIds) {
        const u = ular[idMati];
        if (!u || !u.hidup) continue;
        u.hidup = false;
        u.tubuh.forEach(([x, y], idx) => {
          if (idx % 2 === 0 && x >= 0 && x < GRID_W && y >= 0 && y < GRID_H) {
            makanan.push({ x, y, tipe: 'emas', nilai: 2 });
          }
        });
        const idKiller = pembunuh[idMati];
        if (idKiller && ular[idKiller]?.hidup) {
          ular[idKiller].eliminasi += 1;
          ular[idKiller].skor += 3;
          ctx.tambahSkor(idKiller, 3);
        }
      }

      // 4. Majukan ular yang masih selamat & cek makan orb
      for (const u of daftarHidup) {
        if (!u.hidup) continue;
        const [nx, ny] = kepalaBaru[u.id];
        u.tubuh.unshift([nx, ny]);
        const idxFood = makanan.findIndex((m) => m.x === nx && m.y === ny);
        if (idxFood >= 0) {
          const m = makanan[idxFood];
          makanan.splice(idxFood, 1);
          u.tumbuh += m.nilai;
          u.skor += m.nilai;
          ctx.tambahSkor(u.id, m.nilai);
        }
        if (u.tumbuh > 0) {
          u.tumbuh -= 1;
        } else {
          u.tubuh.pop();
        }
      }

      // Pastikan stok makanan cukup
      const targetOrb = Math.max(8, daftarHidup.length * 2 + 2);
      if (makanan.length < targetOrb) {
        tambahMakanan(targetOrb - makanan.length);
      }

      const sisaHidup = Object.values(ular).filter((u) => u.hidup);
      if (sisaHidup.length <= 1) {
        akhiri();
        return;
      }

      ctx.sinkron();
      tickTimer = ctx.timer(tickMs(), langkahTick);
    }

    return {
      mulai() {
        const pemain = acak(ctx.aktif());
        ular = {};
        makanan = [];

        const slotSpawn = [
          { x: 4, y: 4, dir: 'R' },
          { x: GRID_W - 5, y: GRID_H - 5, dir: 'L' },
          { x: GRID_W - 5, y: 4, dir: 'D' },
          { x: 4, y: GRID_H - 5, dir: 'U' },
          { x: Math.floor(GRID_W / 2), y: 3, dir: 'D' },
          { x: Math.floor(GRID_W / 2), y: GRID_H - 4, dir: 'U' },
          { x: 3, y: Math.floor(GRID_H / 2), dir: 'R' },
          { x: GRID_W - 4, y: Math.floor(GRID_H / 2), dir: 'L' },
        ];

        pemain.forEach((p, idx) => {
          const sp = slotSpawn[idx % slotSpawn.length];
          const [vx, vy] = DIR_VEC[sp.dir];
          const tubuh = [
            [sp.x, sp.y],
            [sp.x - vx, sp.y - vy],
            [sp.x - vx * 2, sp.y - vy * 2],
          ];
          ular[p.id] = {
            id: p.id,
            nama: p.nama,
            avatar: p.avatar,
            warna: WARNA_ULAR[idx % WARNA_ULAR.length],
            tubuh,
            dir: sp.dir,
            antreDir: null,
            tumbuh: 0,
            hidup: true,
            skor: 0,
            eliminasi: 0,
          };
        });

        tambahMakanan(pemain.length * 3 + 4);
        s.totalMs = msDurasi();
        s.berakhir = Date.now() + s.totalMs;
        s.fase = 'main';
        ctx.sinkron();
        tickTimer = ctx.timer(tickMs(), langkahTick);
      },

      tangani(id, aksi, data) {
        if (s.fase !== 'main') return;
        const u = ular[id];
        if (!u || !u.hidup) return;

        let arah = null;
        if (aksi === 'arah' || aksi === 'gerak') {
          if (['U', 'D', 'L', 'R'].includes(data.dir)) {
            arah = data.dir;
          } else if (typeof data.dx === 'number' && typeof data.dy === 'number') {
            if (Math.hypot(data.dx, data.dy) > 0.28) {
              arah = Math.abs(data.dx) > Math.abs(data.dy)
                ? (data.dx > 0 ? 'R' : 'L')
                : (data.dy > 0 ? 'D' : 'U');
            }
          }
        }
        if (arah && LAWAN_ARAH[u.dir] !== arah) {
          u.antreDir = arah;
        }
      },

      lihat(id) {
        const listUlar = Object.values(ular).map((u) => ({
          id: u.id,
          nama: u.nama,
          avatar: u.avatar,
          warna: u.warna,
          tubuh: u.tubuh,
          dir: u.dir,
          hidup: u.hidup,
          skor: u.skor,
          panjang: u.tubuh.length,
        }));
        const saya = ular[id];
        return {
          fase: s.fase,
          gridW: GRID_W,
          gridH: GRID_H,
          ular: listUlar,
          makanan,
          sayaHidup: saya ? saya.hidup : false,
          hidup: listUlar.filter((u) => u.hidup).map((u) => u.id),
          pemenangNama: s.pemenangNama,
          sisaMs: sisa(s.berakhir),
          totalMs: s.totalMs,
        };
      },

      ringkasan() {
        const top = ctx.pemain().slice().sort((a, b) => b.skor - a.skor)[0];
        if (!top) return null;
        return `Raja Ular: ${top.nama} (${top.skor} poin)`;
      },

      onPemainBerubah() {
        const aktifIds = new Set(ctx.aktif().map((p) => p.id));
        Object.values(ular).forEach((u) => {
          if (u.hidup && !aktifIds.has(u.id)) u.hidup = false;
        });
        if (Object.values(ular).filter((u) => u.hidup).length <= 1) {
          akhiri();
        }
      },
    };
  },
};
