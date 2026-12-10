// engine/games/typingRace.js — Typing Race: Lomba Panjat Lava (Online Only, 2–10 pemain):
// Semakin tinggi posisi pemain, semakin panjang kata/kalimat yang harus diketik, dan semakin cepat lava mengejar dari bawah!
import { normal, pilih, sisa, sahkanDurasi } from '../util.js';

const BANK_KATA = {
  // Tier 1 (0–24m): 3–5 huruf
  1: ['api', 'batu', 'awan', 'lari', 'kopi', 'bola', 'roti', 'kayu', 'daun', 'biru', 'mata', 'laut', 'susu', 'topi', 'buku', 'paku'],
  // Tier 2 (25–59m): 6–8 huruf
  2: ['gunung', 'pelangi', 'bintang', 'kompor', 'selamat', 'kencang', 'pesawat', 'sahabat', 'bermain', 'terbang', 'cahaya', 'pendaki', 'semangat'],
  // Tier 3 (60–104m): 9–12 huruf
  3: ['petualang', 'pegunungan', 'keberanian', 'kecepatan', 'perjalanan', 'ketangkasan', 'kemenangan', 'perlombaan', 'menyala', 'keseimbangan'],
  // Tier 4 (105–159m): Frasa 2 kata
  4: ['panjat tebing', 'awan panas', 'lari kencang', 'api membara', 'puncak tinggi', 'melompat jauh', 'kilat menyambar', 'cahaya terang', 'angin kencang'],
  // Tier 5 (160m+): Frasa 3–4 kata menantang
  5: [
    'ketik cepat sampai puncak',
    'jangan sampai tersentuh lava',
    'lari lebih tinggi lagi',
    'gas pol menuju garis finis',
    'terus menanjak tanpa ragu',
    'gunung berapi mulai meletus',
  ],
};

export function tierUntukTinggi(tinggi = 0) {
  if (tinggi >= 160) return 5;
  if (tinggi >= 105) return 4;
  if (tinggi >= 60) return 3;
  if (tinggi >= 25) return 2;
  return 1;
}

export function kataUntukTinggi(tinggi = 0, sebelum = '') {
  const tier = tierUntukTinggi(tinggi);
  const kolam = BANK_KATA[tier].filter((w) => w !== sebelum);
  return pilih(kolam.length ? kolam : BANK_KATA[tier]);
}

const WARNA_CLIMBER = [
  '#3B82F6', '#10B981', '#F59E0B', '#EC4899', '#8B5CF6',
  '#06B6D4', '#EF4444', '#84CC16', '#F97316', '#14B8A6',
];

export default {
  id: 'typing_race',
  nama: 'Typing Race',
  emoji: '🌋',
  gambar: '/images/games/typing_race.jpg',
  warna: '#F97316',
  deskripsi: 'Ketik kata untuk memanjat keluar dari kepungan lava! Semakin tinggi posisimu, semakin panjang katanya dan semakin cepat lavanya naik!',
  minPemain: 2,
  maksPemain: 10,
  bukanOffline: true,
  bukanCampur: true,
  opsi: {
    durasi: { min: 30, maks: 120 },
    kecepatan: ['santai', 'normal', 'cepat'],
  },
  bawaan: { durasi: 60, kecepatan: 'normal' },

  buat(ctx) {
    let pendaki = {}; // idPemain -> { id, nama, avatar, warna, tinggi, kata, kataSelesai, kombo, hidup, skor }
    let tickTimer = null;
    const TICK_MS = 250;

    const s = {
      fase: 'main', // 'main' | 'selesai'
      lavaTinggi: -8, // mulai di bawah 0m supaya ada masa aman ~2.5 detik awal
      kecepatanLava: 1.5, // meter/detik
      mulaiMs: 0,
      berakhir: 0,
      totalMs: 60000,
      pemenangNama: null,
    };

    const msDurasi = () => sahkanDurasi(ctx.pengaturan.durasi ?? 60) * 1000;
    const faktorKecepatan = () => {
      const k = ctx.pengaturan.kecepatan;
      if (k === 'cepat') return 1.35;
      if (k === 'santai') return 0.78;
      return 1;
    };

    function akhiri() {
      if (s.fase === 'selesai') return;
      ctx.batalTimer(tickTimer);
      tickTimer = null;
      const hidup = Object.values(pendaki).filter((p) => p.hidup);
      if (hidup.length === 1) {
        ctx.tambahSkor(hidup[0].id, 5);
        hidup[0].skor += 5;
      }
      const urut = Object.values(pendaki).sort((a, b) => b.tinggi - a.tinggi || b.skor - a.skor);
      s.pemenangNama = urut[0]?.nama || null;
      s.fase = 'selesai';
      ctx.sinkron();
      ctx.timer(3200, () => ctx.selesai());
    }

    function loopTick() {
      if (s.fase !== 'main') return;
      const now = Date.now();
      if (now >= s.berakhir) {
        akhiri();
        return;
      }

      const daftar = Object.values(pendaki);
      const maxTinggi = daftar.reduce((m, p) => Math.max(m, p.tinggi), 0);
      const detikBerjalan = (now - s.mulaiMs) / 1000;

      // Semakin tinggi & semakin lama -> laju lava makin cepat!
      const laju = (1.6 + maxTinggi * 0.036 + detikBerjalan * 0.095) * faktorKecepatan();
      s.kecepatanLava = Number(laju.toFixed(2));
      s.lavaTinggi = Number((s.lavaTinggi + laju * (TICK_MS / 1000)).toFixed(2));

      for (const p of daftar) {
        if (p.hidup && p.tinggi <= s.lavaTinggi) {
          p.hidup = false;
        }
      }

      const masihHidup = daftar.filter((p) => p.hidup);
      if (masihHidup.length <= 1 && daftar.length >= 2) {
        akhiri();
        return;
      }

      ctx.sinkron();
      tickTimer = ctx.timer(TICK_MS, loopTick);
    }

    return {
      mulai() {
        const aktif = ctx.aktif();
        pendaki = {};
        aktif.forEach((p, idx) => {
          const tinggiAwal = 12;
          pendaki[p.id] = {
            id: p.id,
            nama: p.nama,
            avatar: p.avatar,
            warna: WARNA_CLIMBER[idx % WARNA_CLIMBER.length],
            tinggi: tinggiAwal,
            kata: kataUntukTinggi(tinggiAwal),
            kataSelesai: 0,
            kombo: 0,
            hidup: true,
            skor: 0,
          };
        });
        s.lavaTinggi = -4;
        s.kecepatanLava = 1.6 * faktorKecepatan();
        s.mulaiMs = Date.now();
        s.totalMs = msDurasi();
        s.berakhir = s.mulaiMs + s.totalMs;
        s.fase = 'main';
        s.pemenangNama = null;
        ctx.sinkron();
        tickTimer = ctx.timer(TICK_MS, loopTick);
      },

      tangani(id, aksi, data) {
        if (s.fase !== 'main') return;
        const p = pendaki[id];
        if (!p || !p.hidup) return;
        if (aksi !== 'ketik' && aksi !== 'tebak' && aksi !== 'kirim') return;

        const diketik = normal(data.teks);
        const target = normal(p.kata);
        if (!diketik) return;

        if (diketik === target) {
          const tier = tierUntukTinggi(p.tinggi);
          const naik = 8 + Math.min(18, Math.round(p.kata.length * 1.15));
          const poin = tier + (p.kombo >= 3 ? 2 : 1);
          p.tinggi = Math.round(p.tinggi + naik);
          p.kataSelesai += 1;
          p.kombo += 1;
          p.skor += poin;
          ctx.tambahSkor(id, poin);
          p.kata = kataUntukTinggi(p.tinggi, p.kata);
          ctx.sinkron();
        } else {
          p.kombo = 0;
        }
      },

      lihat(id) {
        const list = Object.values(pendaki)
          .map((p) => ({
            id: p.id,
            nama: p.nama,
            avatar: p.avatar,
            warna: p.warna,
            tinggi: p.tinggi,
            hidup: p.hidup,
            skor: p.skor,
            kataSelesai: p.kataSelesai,
            tier: tierUntukTinggi(p.tinggi),
          }))
          .sort((a, b) => b.tinggi - a.tinggi || b.skor - a.skor);
        const saya = pendaki[id];
        return {
          fase: s.fase,
          lavaTinggi: s.lavaTinggi,
          kecepatanLava: s.kecepatanLava,
          pendaki: list,
          saya: saya ? {
            tinggi: saya.tinggi,
            kata: saya.kata,
            tier: tierUntukTinggi(saya.tinggi),
            kombo: saya.kombo,
            hidup: saya.hidup,
            kataSelesai: saya.kataSelesai,
          } : null,
          sayaHidup: saya ? saya.hidup : false,
          hidup: list.filter((p) => p.hidup).map((p) => p.id),
          pemenangNama: s.pemenangNama,
          sisaMs: sisa(s.berakhir),
          totalMs: s.totalMs,
        };
      },

      ringkasan() {
        const urut = Object.values(pendaki).sort((a, b) => b.tinggi - a.tinggi || b.skor - a.skor);
        const top = urut[0];
        if (!top) return null;
        return `Pendaki tertinggi: ${top.nama} (${top.tinggi}m · ${top.kataSelesai} kata!)`;
      },

      onPemainBerubah() {
        const aktifIds = new Set(ctx.aktif().map((p) => p.id));
        Object.values(pendaki).forEach((p) => {
          if (p.hidup && !aktifIds.has(p.id)) p.hidup = false;
        });
        if (Object.values(pendaki).filter((p) => p.hidup).length <= 1 && Object.keys(pendaki).length >= 2) {
          akhiri();
        }
      },
    };
  },
};
