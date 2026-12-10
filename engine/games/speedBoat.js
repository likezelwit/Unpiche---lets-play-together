// engine/games/speedBoat.js — Speed Boat Race (2–4 pemain, Online & Offline 1 HP):
// Balapan speed boat sistem TAP CEPAT! Tekan tombol secepat mungkin untuk memacu kecepatan perahu melewati gerbang pelampung.
// Mode Offline 1 HP memakai 4 tombol tap besar di setiap sudut gadget sekaligus!
import { acak, sisa, sahkanDurasi } from '../util.js';

export const TRACK_W = 1000;
export const TRACK_H = 620;

export const WARNA_BOAT = ['#EF4444', '#2563EB', '#10B981', '#F59E0B'];

// Rintangan pulau tengah & karang
export const PULAU_LIST = [
  { x: 500, y: 310, rx: 195, ry: 110, nama: 'Pulau Tengah' },
  { x: 120, y: 120, rx: 40, ry: 40, nama: 'Karang Barat Laut' },
  { x: 880, y: 500, rx: 40, ry: 40, nama: 'Karang Tenggara' },
];

// 6 gerbang pelampung searah jarum jam mengelilingi Pulau Tengah
export const GERBANG_LIST = [
  { id: 0, x: 500, y: 108, r: 64, label: 'START / 1' },
  { id: 1, x: 850, y: 175, r: 66, label: '2' },
  { id: 2, x: 850, y: 450, r: 66, label: '3' },
  { id: 3, x: 500, y: 518, r: 64, label: '4' },
  { id: 4, x: 150, y: 450, r: 66, label: '5' },
  { id: 5, x: 150, y: 175, r: 66, label: '6' },
];

// Pad turbo air di lintasan
export const BOOST_PADS = [
  { x: 675, y: 118, r: 36 },
  { x: 325, y: 512, r: 36 },
];

export function buatSimulasiSpeedBoat(daftarPemain = [], targetPutaran = 3, onEvent = () => {}) {
  const perahu = {};
  daftarPemain.slice(0, 4).forEach((p, idx) => {
    // Tiap perahu punya jalur sedikit berbeda supaya tidak bertumpuk satu titik
    const laneOffset = (idx - 1.5) * 16;
    perahu[p.id] = {
      id: p.id,
      nama: p.nama,
      avatar: p.avatar,
      warna: WARNA_BOAT[idx % WARNA_BOAT.length],
      x: 420 - idx * 36,
      y: 78 + (idx % 2) * 44,
      vx: 0,
      vy: 0,
      laju: 0, // kecepatan maju skalar akibat ketukan (px/detik)
      ketukCount: 0,
      laneOffset,
      sudut: 0,
      boostMs: 0,
      lap: 1,
      gateBerikut: 0,
      selesaiLap: false,
      progresTotal: 0,
      skor: 0,
    };
  });

  function ketuk(id, kekuatan = 1) {
    const b = perahu[id];
    if (!b || b.selesaiLap) return false;
    const faktor = Math.max(0.5, Math.min(1.5, Number(kekuatan) || 1));
    // Setiap ketukan menambah kecepatan perahu — semakin cepat ditekan, semakin kencang!
    const maksLaju = b.boostMs > 0 ? 480 : 390;
    b.laju = Math.min(maksLaju, b.laju + 54 * faktor);
    b.ketukCount += 1;
    onEvent('tap', id);
    return true;
  }

  function step(dtMs) {
    const dt = Math.min(0.08, dtMs / 1000);
    const list = Object.values(perahu);

    for (const b of list) {
      if (b.selesaiLap) continue;
      if (b.boostMs > 0) b.boostMs = Math.max(0, b.boostMs - dtMs);

      // Kemudi otomatis mulus mengarah ke gerbang pelampung berikutnya mengelilingi pulau tengah
      const g = GERBANG_LIST[b.gateBerikut] || GERBANG_LIST[0];
      const cxPulau = 500;
      const cyPulau = 310;
      const angGate = Math.atan2(g.y - cyPulau, g.x - cxPulau);
      const targetX = g.x + Math.cos(angGate) * b.laneOffset;
      const targetY = g.y + Math.sin(angGate) * b.laneOffset;

      let angTarget = Math.atan2(targetY - b.y, targetX - b.x);
      // Hindari memotong Pulau Tengah
      const dxP = b.x - cxPulau;
      const dyP = b.y - cyPulau;
      const dElips = Math.hypot(dxP / 235, dyP / 145);
      if (dElips < 1.05) {
        // Mengikuti garis singgung searah jarum jam
        angTarget = Math.atan2(dyP, dxP) + Math.PI / 2;
      }

      // Putar haluan perlahan agar terlihat alami
      let diff = angTarget - b.sudut;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      b.sudut += diff * Math.min(1, dt * 8.5);

      // Jika sedang turbo air, laju minimum dijaga tinggi
      if (b.boostMs > 0) {
        b.laju = Math.max(b.laju, 360);
      }

      b.vx = Math.cos(b.sudut) * b.laju;
      b.vy = Math.sin(b.sudut) * b.laju;

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Redaman air: bila berhenti mengetuk, perahu perlahan melambat hingga berhenti
      b.laju *= Math.pow(0.28, dt);
      if (b.laju < 3) b.laju = 0;

      // Batas tepi lintasan
      const pad = 26;
      b.x = Math.max(pad, Math.min(TRACK_W - pad, b.x));
      b.y = Math.max(pad, Math.min(TRACK_H - pad, b.y));

      // Pantulan pulau / karang elips
      for (const pl of PULAU_LIST) {
        const ex = (b.x - pl.x) / (pl.rx + 18);
        const ey = (b.y - pl.y) / (pl.ry + 18);
        const d = Math.hypot(ex, ey);
        if (d < 1 && d > 0.001) {
          b.x = pl.x + (ex / d) * (pl.rx + 19);
          b.y = pl.y + (ey / d) * (pl.ry + 19);
        }
      }

      // Cek boost pad di air
      for (const padBoost of BOOST_PADS) {
        if (Math.hypot(b.x - padBoost.x, b.y - padBoost.y) <= padBoost.r + 16) {
          if (b.boostMs <= 120) {
            b.boostMs = 1100;
            onEvent('boost', b.id);
          }
        }
      }

      // Cek gerbang pelampung
      if (g && Math.hypot(b.x - g.x, b.y - g.y) <= g.r + 22) {
        b.gateBerikut += 1;
        b.progresTotal += 1;
        b.skor += 1;
        onEvent('gate', b.id, 1);

        if (b.gateBerikut >= GERBANG_LIST.length) {
          b.gateBerikut = 0;
          b.skor += 3;
          onEvent('lap', b.id, 3);
          if (b.lap >= targetPutaran) {
            b.selesaiLap = true;
            b.skor += 6;
            onEvent('finis', b.id, 6);
          } else {
            b.lap += 1;
          }
        }
      }
    }
  }

  return { perahu, step, ketuk };
}

export default {
  id: 'speed_boat',
  nama: 'Speed Boat',
  emoji: '🚤',
  gambar: '/images/games/speed_boat.jpg',
  warna: '#0EA5E9',
  deskripsi: 'Balapan speed boat tap cepat! Tekan tombol kayuh secepat mungkin — makin cepat mengetuk, makin ngebut perahumu (Offline 1 HP memakai 4 tombol tap di setiap sudut gadget).',
  minPemain: 2,
  maksPemain: 4,
  bukanCampur: true,
  opsi: {
    putaran: { min: 1, maks: 5 },
    durasi: { min: 30, maks: 120 },
  },
  bawaan: { putaran: 3, durasi: 75 },

  buat(ctx) {
    let sim = null;
    let tickTimer = null;
    const TICK_MS = 85;

    const s = {
      fase: 'main', // 'main' | 'selesai'
      targetPutaran: 3,
      juaraNama: null,
      berakhir: 0,
      totalMs: 75000,
    };

    const msDurasi = () => sahkanDurasi(ctx.pengaturan.durasi ?? 75) * 1000;

    function akhiri() {
      if (s.fase === 'selesai') return;
      ctx.batalTimer(tickTimer);
      tickTimer = null;
      const top = Object.values(sim?.perahu || {}).sort((a, b) => b.progresTotal - a.progresTotal || b.skor - a.skor)[0];
      s.juaraNama = top?.nama || null;
      s.fase = 'selesai';
      ctx.sinkron();
      ctx.timer(3200, () => ctx.selesai());
    }

    function loopTick() {
      if (s.fase !== 'main' || !sim) return;
      if (Date.now() >= s.berakhir) {
        akhiri();
        return;
      }
      sim.step(TICK_MS);
      const adaFinis = Object.values(sim.perahu).some((b) => b.selesaiLap);
      if (adaFinis) {
        akhiri();
        return;
      }
      ctx.sinkron();
      tickTimer = ctx.timer(TICK_MS, loopTick);
    }

    return {
      mulai() {
        const aktif = acak(ctx.aktif()).slice(0, 4);
        s.targetPutaran = Math.max(1, Math.min(5, Number(ctx.pengaturan.putaran) || 3));
        s.totalMs = msDurasi();
        s.berakhir = Date.now() + s.totalMs;
        s.fase = 'main';
        s.juaraNama = null;

        sim = buatSimulasiSpeedBoat(aktif, s.targetPutaran, (ev, id, pts) => {
          if (pts && id) ctx.tambahSkor(id, pts);
        });
        ctx.sinkron();
        tickTimer = ctx.timer(TICK_MS, loopTick);
      },

      tangani(id, aksi) {
        if (s.fase !== 'main' || !sim) return;
        const b = sim.perahu[id];
        if (!b || b.selesaiLap) return;
        if (aksi === 'tap' || aksi === 'kayuh' || aksi === 'boost' || aksi === 'gerak') {
          sim.ketuk(id, 1);
        }
      },

      lihat(id) {
        const list = Object.values(sim?.perahu || {}).map((b) => ({
          id: b.id,
          nama: b.nama,
          avatar: b.avatar,
          warna: b.warna,
          x: Math.round(b.x),
          y: Math.round(b.y),
          sudut: Number(b.sudut.toFixed(2)),
          laju: Math.round(b.laju),
          lap: b.lap,
          gateBerikut: b.gateBerikut,
          boost: b.boostMs > 0 || b.laju >= 250,
          progresTotal: b.progresTotal,
          skor: b.skor,
        }));
        const saya = list.find((b) => b.id === id) || null;
        return {
          fase: s.fase,
          trackW: TRACK_W,
          trackH: TRACK_H,
          targetPutaran: s.targetPutaran,
          perahu: list,
          saya,
          juaraNama: s.juaraNama,
          sisaMs: sisa(s.berakhir),
          totalMs: s.totalMs,
        };
      },

      ringkasan() {
        if (!s.juaraNama) return null;
        return `Kapten tercepat: ${s.juaraNama} (${s.targetPutaran} lap selesai!)`;
      },
    };
  },
};
