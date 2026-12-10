// engine/games/bomberman.js — Bomberman Bomb Tag (3–10 pemain Online, <= 4 pemain Offline 1 HP):
// Salah satu pemain diberikan bom aktif yang terus berhitung mundur & harus mengejar serta MENGOPER bom ke pemain lain
// sebelum waktunya habis meledak! Dilengkapi pilihan 4 Map arena, kamera drone 2.5D, minimap radar, & joystick besar.
import { acak, sisa, sahkanDurasi } from '../util.js';

export const MAP_W = 16;
export const MAP_H = 11;

export const WARNA_KARAKTER = [
  '#EF4444', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6',
  '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#14B8A6',
];

export const SPAWN_TITIK = [
  [1.5, 1.5],
  [MAP_W - 1.5, MAP_H - 1.5],
  [MAP_W - 1.5, 1.5],
  [1.5, MAP_H - 1.5],
  [8.0, 1.5],
  [8.0, MAP_H - 1.5],
  [1.5, 5.5],
  [MAP_W - 1.5, 5.5],
  [5.5, 5.5],
  [MAP_W - 5.5, 5.5],
];

export const PETA_LIST = {
  klasik: {
    id: 'klasik',
    nama: 'Arena Klasik',
    theme: 'klasik',
    bgA: '#070E1D',
    bgB: '#12213B',
    floorA: '#1E2C44',
    floorB: '#19263B',
    accentA: '#233858',
    accentB: '#1D304D',
    grout: 'rgba(56, 189, 248, 0.08)',
    trimColor: 'rgba(56, 189, 248, 0.35)',
    emblemColor: '#38BDF8',
    wallTop: '#5B6E8C',
    wallTopBevel: '#94A3B8',
    wallSide: '#27364F',
    wallBorder: '#CBD5E1',
    particleColor: 'rgba(125, 211, 252, 0.45)',
    boostPads: [
      { x: 4.5, y: 2.5 },
      { x: MAP_W - 4.5, y: 2.5 },
      { x: 4.5, y: MAP_H - 2.5 },
      { x: MAP_W - 4.5, y: MAP_H - 2.5 },
      { x: 8.0, y: 5.5 },
    ],
  },
  labirin: {
    id: 'labirin',
    nama: 'Labirin Kota',
    theme: 'labirin',
    bgA: '#14110F',
    bgB: '#251D17',
    floorA: '#2B2623',
    floorB: '#24201D',
    accentA: '#3A3127',
    accentB: '#312921',
    grout: 'rgba(251, 191, 36, 0.07)',
    trimColor: 'rgba(245, 158, 11, 0.48)',
    emblemColor: '#F59E0B',
    wallTop: '#D97706',
    wallTopBevel: '#FBBF24',
    wallSide: '#78350F',
    wallBorder: '#FDE68A',
    particleColor: 'rgba(251, 191, 36, 0.4)',
    boostPads: [
      { x: 8.0, y: 2.5 },
      { x: 8.0, y: MAP_H - 2.5 },
      { x: 3.5, y: 5.5 },
      { x: MAP_W - 3.5, y: 5.5 },
    ],
  },
  koloseum: {
    id: 'koloseum',
    nama: 'Koloseum Terbuka',
    theme: 'koloseum',
    bgA: '#1D120E',
    bgB: '#331D15',
    floorA: '#6D4C3D',
    floorB: '#5E4033',
    accentA: '#881337',
    accentB: '#70112E',
    grout: 'rgba(253, 224, 71, 0.1)',
    trimColor: 'rgba(250, 204, 21, 0.5)',
    emblemColor: '#FACC15',
    wallTop: '#D6B88A',
    wallTopBevel: '#FEF3C7',
    wallSide: '#785A3A',
    wallBorder: '#FDE68A',
    particleColor: 'rgba(253, 224, 71, 0.5)',
    boostPads: [
      { x: 3.5, y: 2.5 },
      { x: MAP_W - 3.5, y: 2.5 },
      { x: 3.5, y: MAP_H - 2.5 },
      { x: MAP_W - 3.5, y: MAP_H - 2.5 },
      { x: 8.0, y: 3.5 },
      { x: 8.0, y: MAP_H - 3.5 },
    ],
  },
  pulau_es: {
    id: 'pulau_es',
    nama: 'Pulau Es Licin',
    theme: 'pulau_es',
    bgA: '#041C32',
    bgB: '#083358',
    floorA: '#1E3A5F',
    floorB: '#183152',
    accentA: '#274C77',
    accentB: '#214268',
    iceA: '#BAE6FD',
    iceB: '#7DD3FC',
    grout: 'rgba(224, 242, 254, 0.18)',
    trimColor: 'rgba(125, 211, 252, 0.55)',
    emblemColor: '#E0F2FE',
    wallTop: '#E0F2FE',
    wallTopBevel: '#FFFFFF',
    wallSide: '#0284C7',
    wallBorder: '#FFFFFF',
    particleColor: 'rgba(255, 255, 255, 0.65)',
    boostPads: [
      { x: 5.5, y: 2.5 },
      { x: MAP_W - 5.5, y: 2.5 },
      { x: 5.5, y: MAP_H - 2.5 },
      { x: MAP_W - 5.5, y: MAP_H - 2.5 },
    ],
  },
};

export const BOOST_TITIK = PETA_LIST.klasik.boostPads;

/** Buat peta arena 16x11 berdasarkan pilihan map: 0=lantai, 1=tembok/pilar, 2=es licin, 3=jalur aksen */
export function buatPetaBomberman(petaId = 'klasik') {
  const id = PETA_LIST[petaId] ? petaId : 'klasik';
  const grid = Array.from({ length: MAP_H }, (_, y) =>
    Array.from({ length: MAP_W }, (_, x) => {
      if (x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1) return 1;

      if (id === 'labirin') {
        if ((x === 4 || x === MAP_W - 5) && (y === 2 || y === 3 || y === MAP_H - 3 || y === MAP_H - 4)) return 1;
        if (y === 5 && (x === 2 || x === 6 || x === MAP_W - 7 || x === MAP_W - 3)) return 1;
        if ((x === 7 || x === 8) && (y === 4 || y === 6)) return 1;
        if (y === 5 || x === 7 || x === 8) return 3;
        return 0;
      }

      if (id === 'koloseum') {
        if ((x === 5 || x === MAP_W - 6) && (y === 3 || y === MAP_H - 4)) return 1;
        if ((x === 3 || x === MAP_W - 4) && y === 5) return 1;
        if (y === 5 || x === 7 || x === 8) return 3;
        return 0;
      }

      if (id === 'pulau_es') {
        if ((x === 4 || x === MAP_W - 5) && y === 5) return 1;
        if ((x === 7 || x === 8) && (y === 3 || y === MAP_H - 4)) return 1;
        // Lantai tengah berupa es licin (lebih cepat!)
        if (x >= 3 && x <= MAP_W - 4 && y >= 2 && y <= MAP_H - 3) return 2;
        return 0;
      }

      // Klasik: ring tempur bercahaya di tengah
      if ((x === 3 || x === MAP_W - 4) && (y === 3 || y === MAP_H - 4)) return 1;
      if ((x === 6 || x === MAP_W - 7) && y === 5) return 1;
      if (x >= 4 && x <= MAP_W - 5 && y >= 2 && y <= MAP_H - 3 && (x === 4 || x === MAP_W - 5 || y === 2 || y === MAP_H - 3)) return 3;
      return 0;
    })
  );
  return grid;
}

function bisaLewatTitik(grid, px, py) {
  const r = 0.3;
  const pts = [
    [px - r, py - r],
    [px + r, py - r],
    [px - r, py + r],
    [px + r, py + r],
  ];
  return pts.every(([cx, cy]) => {
    const tx = Math.floor(cx);
    const ty = Math.floor(cy);
    if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return false;
    const t = grid[ty]?.[tx];
    return t === 0 || t === 2 || t === 3;
  });
}

export function buatSimulasiBomberman(daftarPemain = [], tingkat = 'normal', onEvent = () => {}, petaId = 'klasik') {
  const petaKey = PETA_LIST[petaId] ? petaId : 'klasik';
  const petaCfg = PETA_LIST[petaKey];
  const grid = buatPetaBomberman(petaKey);
  const boostPads = petaCfg.boostPads;
  const kecepatanDasar = tingkat === 'rush' ? 4.9 : tingkat === 'santai' ? 3.8 : 4.35;
  const durasiBomDasar = tingkat === 'rush' ? 6800 : tingkat === 'santai' ? 10500 : 8500;

  let seqBom = 1;
  let rondeBom = 1;
  let jedaRondeMs = 0;

  const karakter = {};
  daftarPemain.forEach((p, idx) => {
    const [sx, sy] = SPAWN_TITIK[idx % SPAWN_TITIK.length];
    karakter[p.id] = {
      id: p.id,
      nama: p.nama,
      avatar: p.avatar,
      warna: WARNA_KARAKTER[idx % WARNA_KARAKTER.length],
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      arah: 'D',
      hidup: true,
      kebalOperMs: 0,
      dashMs: 0,
      dashCooldownMs: 0,
      boostMs: 0,
      skor: 0,
      operSukses: 0,
    };
  });

  const bomAktif = [];
  const ledakan = [];
  const efekOper = [];

  function pilihPemegangAwal(jumlahBom = 1) {
    const hidup = Object.values(karakter).filter((k) => k.hidup);
    if (hidup.length <= 1) return;
    const kandidat = acak(hidup);
    const fuseMs = Math.max(4600, durasiBomDasar - (rondeBom - 1) * 550);
    for (let i = 0; i < Math.min(jumlahBom, Math.max(1, hidup.length - 1)); i++) {
      const target = kandidat[i];
      bomAktif.push({
        id: `b_${seqBom++}`,
        pemegangId: target.id,
        sisaMs: fuseMs,
        totalMs: fuseMs,
      });
      onEvent('dapat_bom', target.id);
    }
  }

  pilihPemegangAwal(daftarPemain.length >= 7 ? 2 : 1);

  function operKePemain(bomObj, dariId, keId) {
    const dari = karakter[dariId];
    const ke = karakter[keId];
    if (!dari || !ke || !ke.hidup) return false;
    bomObj.pemegangId = keId;
    dari.kebalOperMs = 850;
    dari.skor += 2;
    dari.operSukses += 1;
    if (bomObj.sisaMs < 1200) bomObj.sisaMs = Math.min(bomObj.totalMs, bomObj.sisaMs + 650);
    efekOper.push({ x: ke.x, y: ke.y, sisaMs: 550 });
    onEvent('oper', dariId, keId);
    return true;
  }

  function dashAtauOper(id) {
    const k = karakter[id];
    if (!k || !k.hidup) return false;
    if (k.dashCooldownMs > 0) return false;
    k.dashMs = 340;
    k.dashCooldownMs = 1500;
    onEvent('dash', id);
    return true;
  }

  function step(dtMs) {
    const dtSec = Math.min(0.18, dtMs / 1000);

    for (const k of Object.values(karakter)) {
      if (!k.hidup) continue;
      if (k.kebalOperMs > 0) k.kebalOperMs = Math.max(0, k.kebalOperMs - dtMs);
      if (k.dashMs > 0) k.dashMs = Math.max(0, k.dashMs - dtMs);
      if (k.dashCooldownMs > 0) k.dashCooldownMs = Math.max(0, k.dashCooldownMs - dtMs);
      if (k.boostMs > 0) k.boostMs = Math.max(0, k.boostMs - dtMs);

      const diEs = grid[Math.floor(k.y)]?.[Math.floor(k.x)] === 2;
      const bawaBom = bomAktif.some((b) => b.pemegangId === k.id);
      const faktorBom = bawaBom ? 1.2 : 1.0;
      const faktorDash = k.dashMs > 0 ? 1.85 : 1.0;
      const faktorPad = k.boostMs > 0 ? 1.38 : 1.0;
      const faktorEs = diEs ? 1.24 : 1.0;
      const speed = kecepatanDasar * faktorBom * faktorDash * faktorPad * faktorEs;

      const mag = Math.hypot(k.vx, k.vy);
      if (mag > 0.06 || k.dashMs > 0) {
        const dirX = mag > 0.06 ? k.vx / mag : k.arah === 'L' ? -1 : k.arah === 'R' ? 1 : 0;
        const dirY = mag > 0.06 ? k.vy / mag : k.arah === 'U' ? -1 : k.arah === 'D' ? 1 : 0;
        const skala = mag > 0.06 ? Math.min(1, mag) : 1;

        if (Math.abs(dirX) > Math.abs(dirY)) k.arah = dirX > 0 ? 'R' : 'L';
        else if (Math.abs(dirY) > 0.01) k.arah = dirY > 0 ? 'D' : 'U';

        const nx = k.x + dirX * speed * skala * dtSec;
        const ny = k.y + dirY * speed * skala * dtSec;
        if (bisaLewatTitik(grid, nx, k.y)) k.x = nx;
        if (bisaLewatTitik(grid, k.x, ny)) k.y = ny;

        for (const pad of boostPads) {
          if (Math.hypot(k.x - pad.x, k.y - pad.y) < 0.72 && k.boostMs <= 0) {
            k.boostMs = 1500;
            onEvent('powerup', k.id);
          }
        }
      }
    }

    const daftarHidup = Object.values(karakter).filter((k) => k.hidup);
    for (const b of bomAktif) {
      const pembawa = karakter[b.pemegangId];
      if (!pembawa || !pembawa.hidup) continue;
      const jarakOper = pembawa.dashMs > 0 ? 1.25 : 0.96;

      let kandidatTerdekat = null;
      let jarakMin = Infinity;
      for (const lain of daftarHidup) {
        if (lain.id === pembawa.id || lain.kebalOperMs > 0) continue;
        if (bomAktif.some((ob) => ob !== b && ob.pemegangId === lain.id)) continue;
        const d = Math.hypot(pembawa.x - lain.x, pembawa.y - lain.y);
        if (d <= jarakOper && d < jarakMin) {
          jarakMin = d;
          kandidatTerdekat = lain;
        }
      }
      if (kandidatTerdekat) {
        operKePemain(b, pembawa.id, kandidatTerdekat.id);
      }
    }

    let adaYangMeledak = false;
    for (let i = bomAktif.length - 1; i >= 0; i--) {
      const b = bomAktif[i];
      b.sisaMs -= dtMs;
      const pemegang = karakter[b.pemegangId];
      if (!pemegang || !pemegang.hidup || b.sisaMs <= 0) {
        bomAktif.splice(i, 1);
        adaYangMeledak = true;
        if (pemegang) {
          pemegang.hidup = false;
          ledakan.push({ x: pemegang.x, y: pemegang.y, r: 2.3, sisaMs: 900 });
          onEvent('ledak', pemegang.id);
        }
        for (const k of Object.values(karakter)) {
          if (k.hidup) {
            k.skor += 3;
            onEvent('selamat', k.id, 3);
          }
        }
      }
    }

    if (adaYangMeledak) {
      jedaRondeMs = 1250;
      rondeBom += 1;
    }

    if (bomAktif.length === 0) {
      const sisaHidup = Object.values(karakter).filter((k) => k.hidup);
      if (sisaHidup.length > 1) {
        jedaRondeMs -= dtMs;
        if (jedaRondeMs <= 0) {
          pilihPemegangAwal(sisaHidup.length >= 7 ? 2 : 1);
        }
      }
    }

    for (let i = ledakan.length - 1; i >= 0; i--) {
      ledakan[i].sisaMs -= dtMs;
      if (ledakan[i].sisaMs <= 0) ledakan.splice(i, 1);
    }
    for (let i = efekOper.length - 1; i >= 0; i--) {
      efekOper[i].sisaMs -= dtMs;
      if (efekOper[i].sisaMs <= 0) efekOper.splice(i, 1);
    }
  }

  return { peta: petaKey, petaCfg, grid, boostPads, bomAktif, ledakan, efekOper, karakter, dashAtauOper, step };
}

export default {
  id: 'bomberman',
  nama: 'Bomberman Arena',
  emoji: '💣',
  gambar: '/images/games/bomberman.jpg',
  warna: '#EF4444',
  deskripsi: 'Bom Estafet Arena dengan 4 pilihan map! Satu pemain diberi bom aktif yang berhitung mundur — kejar dan sentuh pemain lain untuk mengoper bom sebelum meledak!',
  minPemain: 3,
  maksPemain: 10,
  bukanCampur: true,
  opsi: {
    peta: ['klasik', 'labirin', 'koloseum', 'pulau_es'],
    durasi: { min: 45, maks: 150 },
    tingkat: ['santai', 'normal', 'rush'],
  },
  bawaan: { peta: 'klasik', durasi: 90, tingkat: 'normal' },

  buat(ctx) {
    let sim = null;
    let tickTimer = null;
    const TICK_MS = 85;

    const s = {
      fase: 'main',
      peta: 'klasik',
      berakhir: 0,
      totalMs: 90000,
      pemenangNama: null,
      peristiwa: '⚠️ Satu pemain memegang BOM! Oper ke pemain lain sebelum meledak!',
    };

    const msDurasi = () => sahkanDurasi(ctx.pengaturan.durasi ?? 90) * 1000;

    function akhiri() {
      if (s.fase === 'selesai') return;
      ctx.batalTimer(tickTimer);
      tickTimer = null;
      const hidup = Object.values(sim.karakter).filter((k) => k.hidup);
      if (hidup.length === 1) {
        ctx.tambahSkor(hidup[0].id, 6);
        hidup[0].skor += 6;
        s.pemenangNama = hidup[0].nama;
      } else {
        const top = ctx.pemain().slice().sort((a, b) => b.skor - a.skor)[0];
        s.pemenangNama = top?.nama || null;
      }
      s.fase = 'selesai';
      ctx.sinkron();
      ctx.timer(3000, () => ctx.selesai());
    }

    function loopTick() {
      if (s.fase !== 'main' || !sim) return;
      if (Date.now() >= s.berakhir) {
        akhiri();
        return;
      }
      sim.step(TICK_MS);

      const hidup = Object.values(sim.karakter).filter((k) => k.hidup);
      if (hidup.length <= 1) {
        akhiri();
        return;
      }
      ctx.sinkron();
      tickTimer = ctx.timer(TICK_MS, loopTick);
    }

    return {
      mulai() {
        const aktif = acak(ctx.aktif());
        s.totalMs = msDurasi();
        s.berakhir = Date.now() + s.totalMs;
        s.fase = 'main';
        s.peta = PETA_LIST[ctx.pengaturan.peta] ? ctx.pengaturan.peta : 'klasik';
        s.pemenangNama = null;
        s.peristiwa = '💣 Hati-hati! Oper bom ke orang lain sebelum meledak!';

        sim = buatSimulasiBomberman(aktif, ctx.pengaturan.tingkat || 'normal', (ev, a, b) => {
          if (ev === 'oper' && a) {
            ctx.tambahSkor(a, 2);
            s.peristiwa = `🔥 ${ctx.nama(a)} mengoper bom ke ${ctx.nama(b)}!`;
          } else if (ev === 'selamat' && a) {
            ctx.tambahSkor(a, 3);
          } else if (ev === 'ledak' && a) {
            s.peristiwa = `💥 KABOOM! ${ctx.nama(a)} terkena ledakan bom!`;
          } else if (ev === 'dapat_bom' && a) {
            s.peristiwa = `💣 ${ctx.nama(a)} mendapat bom! Cepat oper ke orang lain!`;
          }
        }, s.peta);

        ctx.sinkron();
        tickTimer = ctx.timer(TICK_MS, loopTick);
      },

      tangani(id, aksi, data) {
        if (s.fase !== 'main' || !sim) return;
        const k = sim.karakter[id];
        if (!k || !k.hidup) return;

        if (aksi === 'gerak') {
          const dx = Number(data.dx) || 0;
          const dy = Number(data.dy) || 0;
          k.vx = Math.max(-1, Math.min(1, dx));
          k.vy = Math.max(-1, Math.min(1, dy));
        } else if (aksi === 'bom' || aksi === 'oper' || aksi === 'dash') {
          sim.dashAtauOper(id);
        }
      },

      lihat(id) {
        if (!sim) return { fase: s.fase, sisaMs: sisa(s.berakhir), totalMs: s.totalMs };
        const daftarK = Object.values(sim.karakter).map((k) => ({
          id: k.id,
          nama: k.nama,
          avatar: k.avatar,
          warna: k.warna,
          x: Number(k.x.toFixed(2)),
          y: Number(k.y.toFixed(2)),
          arah: k.arah,
          hidup: k.hidup,
          kebal: k.kebalOperMs > 0,
          dash: k.dashMs > 0,
          dashSiap: k.dashCooldownMs <= 0,
          boost: k.boostMs > 0,
          skor: k.skor,
        }));
        const saya = sim.karakter[id];
        const sayaBawaBom = sim.bomAktif.some((b) => b.pemegangId === id);
        return {
          fase: s.fase,
          peta: sim.peta,
          mapW: MAP_W,
          mapH: MAP_H,
          grid: sim.grid,
          boostPads: sim.boostPads,
          karakter: daftarK,
          bomAktif: sim.bomAktif.map((b) => ({
            id: b.id,
            pemegangId: b.pemegangId,
            sisaMs: Math.max(0, Math.round(b.sisaMs)),
            totalMs: b.totalMs,
          })),
          ledakan: sim.ledakan.map((f) => ({ x: f.x, y: f.y, r: f.r })),
          efekOper: sim.efekOper.map((o) => ({ x: o.x, y: o.y })),
          sayaHidup: saya ? saya.hidup : false,
          sayaBawaBom,
          sayaDashSiap: saya ? saya.dashCooldownMs <= 0 : false,
          hidup: daftarK.filter((k) => k.hidup).map((k) => k.id),
          peristiwa: s.peristiwa,
          pemenangNama: s.pemenangNama,
          sisaMs: sisa(s.berakhir),
          totalMs: s.totalMs,
        };
      },

      ringkasan() {
        const top = ctx.pemain().slice().sort((a, b) => b.skor - a.skor)[0];
        if (!top) return null;
        return `Ahli oper bom: ${top.nama} (${top.skor} poin)`;
      },

      onPemainBerubah() {
        if (!sim) return;
        const aktifIds = new Set(ctx.aktif().map((p) => p.id));
        Object.values(sim.karakter).forEach((k) => {
          if (k.hidup && !aktifIds.has(k.id)) k.hidup = false;
        });
        if (Object.values(sim.karakter).filter((k) => k.hidup).length <= 1) akhiri();
      },
    };
  },
};
