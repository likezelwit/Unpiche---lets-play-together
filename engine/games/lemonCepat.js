// games/lemonCepat.js — Make The Lemon Quickly:
// Pesanan bervariasi tiap cup (Ambil Cup, Es Batu, Jeruk, Peras, Madu, Tutup Cup), posisi tombol teracak & tumpah bila salah tekan!
import { acak, sisa, buatPengatur, sahkanDurasi } from '../util.js';

export const STASIUN_LEMON = [
  { id: 'ambil', label: 'Ambil Cup', ikon: '🥤', sub: 'Gelas baru' },
  { id: 'es', label: 'Es Batu', ikon: '🧊', sub: 'Tambah es' },
  { id: 'taruh', label: 'Taruh Jeruk', ikon: '🍋', sub: 'Irisan lemon' },
  { id: 'peras', label: 'Peras Jeruk', ikon: '✊', sub: 'Peras kuat!' },
  { id: 'madu', label: 'Tuang Madu', ikon: '🍯', sub: 'Pemanis alami' },
  { id: 'tutup', label: 'Tutup Cup', ikon: '🧋', sub: 'Sajikan!' },
];

export const URUTAN_BAKU = STASIUN_LEMON.map((s) => s.id);

export const RESEP_LEMON = [
  {
    id: 'klasik',
    nama: 'Es Lemon Klasik',
    ikon: '🍋',
    poin: 2,
    minLevel: 1,
    langkah: [
      { id: 'ambil', label: 'Cup', target: 1 },
      { id: 'taruh', label: 'Jeruk', target: 1 },
      { id: 'peras', label: 'Peras', target: 3 },
      { id: 'tutup', label: 'Tutup', target: 1 },
    ],
  },
  {
    id: 'es_segar',
    nama: 'Lemon Es Segar',
    ikon: '🧊',
    poin: 3,
    minLevel: 1,
    langkah: [
      { id: 'ambil', label: 'Cup', target: 1 },
      { id: 'es', label: 'Es', target: 1 },
      { id: 'taruh', label: 'Jeruk', target: 1 },
      { id: 'peras', label: 'Peras', target: 3 },
      { id: 'tutup', label: 'Tutup', target: 1 },
    ],
  },
  {
    id: 'madu_manis',
    nama: 'Lemon Madu Manis',
    ikon: '🍯',
    poin: 3,
    minLevel: 1,
    langkah: [
      { id: 'ambil', label: 'Cup', target: 1 },
      { id: 'taruh', label: 'Jeruk', target: 1 },
      { id: 'peras', label: 'Peras', target: 4 },
      { id: 'madu', label: 'Madu', target: 1 },
      { id: 'tutup', label: 'Tutup', target: 1 },
    ],
  },
  {
    id: 'double_es_madu',
    nama: 'Double Es Madu',
    ikon: '❄️',
    poin: 4,
    minLevel: 2,
    langkah: [
      { id: 'ambil', label: 'Cup', target: 1 },
      { id: 'es', label: 'Es', target: 2 },
      { id: 'taruh', label: 'Jeruk', target: 1 },
      { id: 'peras', label: 'Peras', target: 4 },
      { id: 'madu', label: 'Madu', target: 1 },
      { id: 'tutup', label: 'Tutup', target: 1 },
    ],
  },
  {
    id: 'double_jeruk',
    nama: 'Double Jeruk Asam',
    ikon: '🍋',
    poin: 4,
    minLevel: 2,
    langkah: [
      { id: 'ambil', label: 'Cup', target: 1 },
      { id: 'es', label: 'Es', target: 1 },
      { id: 'taruh', label: 'Jeruk', target: 2 },
      { id: 'peras', label: 'Peras', target: 5 },
      { id: 'tutup', label: 'Tutup', target: 1 },
    ],
  },
  {
    id: 'mega_spesial',
    nama: 'Mega Lemon Rush',
    ikon: '⚡',
    poin: 5,
    minLevel: 3,
    langkah: [
      { id: 'ambil', label: 'Cup', target: 1 },
      { id: 'es', label: 'Es', target: 2 },
      { id: 'taruh', label: 'Jeruk', target: 2 },
      { id: 'peras', label: 'Peras', target: 6 },
      { id: 'madu', label: 'Madu', target: 2 },
      { id: 'tutup', label: 'Tutup', target: 1 },
    ],
  },
];

export function pilihResepBerikut(cupKe = 0, tingkat = 'normal', sebelumId = null) {
  if (tingkat === 'santai') {
    const kolam = RESEP_LEMON.filter((r) => r.minLevel === 1 && r.id !== sebelumId);
    return kolam[Math.floor(Math.random() * kolam.length)] || RESEP_LEMON[0];
  }
  if (tingkat === 'rush') {
    const kolam = RESEP_LEMON.filter((r) => r.minLevel >= 2 && r.id !== sebelumId);
    return kolam[Math.floor(Math.random() * kolam.length)] || RESEP_LEMON[3];
  }
  // normal: cup 0 klasik/es ringan, cup >= 2 makin bervariasi & menantang
  if (cupKe === 0) return RESEP_LEMON[0];
  const level = cupKe >= 4 ? 3 : cupKe >= 2 ? 2 : 1;
  const kolam = RESEP_LEMON.filter((r) => r.minLevel <= level && r.id !== sebelumId);
  return kolam[Math.floor(Math.random() * kolam.length)] || RESEP_LEMON[1];
}

export function susunTombolBerikut(cupKe = 0, tingkat = 'normal') {
  if (tingkat === 'santai') return [...URUTAN_BAKU];
  if (tingkat === 'rush' || cupKe >= 2) return acak([...URUTAN_BAKU]);
  return [...URUTAN_BAKU];
}

export default {
  id: 'lemon_cepat',
  nama: 'Make The Lemon Quickly',
  emoji: '🍋',
  gambar: '/images/games/lemon_cepat.jpg',
  warna: '#FDE047',
  deskripsi: 'Pesanan es lemon tiap cup terus berubah (Es, Jeruk, Peras, Madu)! Posisi tombol ikut teracak dan gelas tumpah kalau salah tekan!',
  minPemain: 2,
  maksPemain: 20,
  opsi: {
    durasi: { min: 15, maks: 120 },
    tingkat: ['santai', 'normal', 'rush'],
  },
  bawaan: { durasi: 40, tingkat: 'normal' },

  buat(ctx) {
    const progres = {}; // idPemain -> { resep, tahap, ketuk, cup, streak, salah, urutanTombol }
    const s = {
      fase: 'main', // 'main' | 'selesai'
      berakhir: 0,
      totalMs: 40000,
    };
    const { atur, batal } = buatPengatur(ctx, s);

    const msDurasi = () => sahkanDurasi(ctx.pengaturan.durasi ?? 40) * 1000;
    const tingkat = () => (['santai', 'normal', 'rush'].includes(ctx.pengaturan.tingkat) ? ctx.pengaturan.tingkat : 'normal');

    const buatStatePemain = (cup = 0, streak = 0, salah = 0, sebelumId = null) => ({
      resep: pilihResepBerikut(cup, tingkat(), sebelumId),
      tahap: 0,
      ketuk: 0,
      cup,
      streak,
      salah,
      urutanTombol: susunTombolBerikut(cup, tingkat()),
    });

    const ambilPemain = (id) => {
      if (!progres[id]) progres[id] = buatStatePemain();
      return progres[id];
    };

    function akhiri() {
      if (s.fase === 'selesai') return;
      batal();
      s.fase = 'selesai';
      ctx.sinkron();
      ctx.timer(2800, () => ctx.selesai());
    }

    return {
      mulai() {
        ctx.aktif().forEach((p) => {
          progres[p.id] = buatStatePemain();
        });
        s.totalMs = msDurasi();
        atur('main', s.totalMs, akhiri);
      },

      tangani(id, aksi) {
        if (s.fase !== 'main') return;
        if (!URUTAN_BAKU.includes(aksi)) return;
        const st = ambilPemain(id);
        const langkah = st.resep.langkah[st.tahap];
        if (!langkah) return;

        if (aksi === langkah.id) {
          st.ketuk += 1;
          if (st.ketuk >= langkah.target) {
            st.tahap += 1;
            st.ketuk = 0;
            if (st.tahap >= st.resep.langkah.length) {
              const cupBaru = st.cup + 1;
              const streakBaru = st.streak + 1;
              const bonus = streakBaru >= 5 ? 2 : streakBaru >= 3 ? 1 : 0;
              const poin = (st.resep.poin || 2) + bonus;
              const resepLamaId = st.resep.id;
              progres[id] = buatStatePemain(cupBaru, streakBaru, st.salah, resepLamaId);
              ctx.tambahSkor(id, poin);
              return;
            }
          }
          ctx.sinkron();
        } else {
          // Penalti tumpah pada Normal & Rush: ulangi cup dari langkah awal & reset combo
          st.streak = 0;
          st.salah += 1;
          if (tingkat() !== 'santai') {
            st.tahap = 0;
            st.ketuk = 0;
          }
          ctx.sinkron();
        }
      },

      lihat(id) {
        const st = ambilPemain(id);
        const aktifLangkah = st.resep.langkah[st.tahap] || st.resep.langkah[0];
        const papanRace = ctx.pemain()
          .map((p) => {
            const pr = progres[p.id] || { cup: 0, streak: 0 };
            return { id: p.id, nama: p.nama, avatar: p.avatar, cup: pr.cup, streak: pr.streak, skor: p.skor };
          })
          .sort((a, b) => b.cup - a.cup || b.skor - a.skor);

        return {
          fase: s.fase,
          tingkat: tingkat(),
          sisaMs: sisa(s.berakhir),
          totalMs: s.totalMs,
          saya: {
            resep: st.resep,
            tahap: st.tahap,
            ketuk: st.ketuk,
            cup: st.cup,
            streak: st.streak,
            salah: st.salah,
            urutanTombol: st.urutanTombol,
            aksiBerikutnya: aktifLangkah?.id || 'ambil',
          },
          papanRace,
        };
      },

      ringkasan() {
        const urut = ctx.pemain()
          .map((p) => ({ nama: p.nama, cup: progres[p.id]?.cup || 0, skor: p.skor }))
          .sort((a, b) => b.cup - a.cup || b.skor - a.skor);
        const top = urut[0];
        if (!top) return null;
        return `Barista tercepat: ${top.nama} (${top.cup} cup es lemon!)`;
      },
    };
  },
};
