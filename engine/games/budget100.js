// games/budget100.js — Buat dengan Budget 100 (Online, khusus tepat 2 pemain):
// Lelang/tawar-menawar bagian proyek dengan budget masing-masing (default 100, langkah +50 s/d 1.000.000).
// Pemenang dievaluasi dengan sistem pintar (kelengkapan 4 pilar proyek, bagian penting, sinergi, + jumlah & efisiensi).
import { acak, jepit, buatPengatur, sisa } from '../util.js';
import KONTEN from '../data/konten.js';

const BULAT = (n) => Math.round((Number(n) || 0) * 100) / 100;

/** Evaluasi pintar pemenang pembangunan proyek dari daftar bagian yang dibeli pemain. */
export function evaluasiProyekPintar(milik = [], sisaBudget = 0, semuaBagian = []) {
  const pilarDimiliki = new Set(milik.map((b) => b.peran));
  const jmlPilar = pilarDimiliki.size; // struktur, utilitas, inti, tim (maks 4)
  const skorPilar = jmlPilar * 9 + (jmlPilar === 4 ? 14 : 0);

  const skorBagianPenting = milik.reduce((acc, b) => acc + (b.penting ? b.bobot : Math.round(b.bobot * 0.6)), 0);
  const jmlPenting = milik.filter((b) => b.penting).length;
  const totalPentingProyek = Math.max(1, semuaBagian.filter((b) => b.penting).length);

  // Sinergi utama: harus ada bangunan/struktur + alat inti + tim penggerak agar proyek benar-benar berfungsi!
  const siapOperasi = pilarDimiliki.has('struktur') && pilarDimiliki.has('inti') && pilarDimiliki.has('tim');
  const skorSinergi = siapOperasi ? 16 : (pilarDimiliki.has('inti') && pilarDimiliki.has('tim') ? 8 : 0);

  const skorJumlah = milik.length * 3;
  const bonusEfisiensi = Math.min(5, Math.round((sisaBudget / Math.max(1, semuaBagian.length)) * 0.25));
  const totalSkor = BULAT(skorPilar + skorBagianPenting + skorSinergi + skorJumlah + bonusEfisiensi);

  let catatan = 'Belum seimbang — masih butuh tim & alat inti.';
  if (siapOperasi && jmlPilar === 4) catatan = 'Proyek lengkap & siap beroperasi penuh!';
  else if (siapOperasi) catatan = 'Siap jalan! Struktur, alat inti, dan tim terpenuhi.';
  else if (pilarDimiliki.has('struktur') && !pilarDimiliki.has('tim') && !pilarDimiliki.has('inti')) {
    catatan = 'Banyak fisik bangunan, tapi kosong tanpa alat inti & SDM!';
  } else if (jmlPenting >= Math.ceil(totalPentingProyek / 2)) {
    catatan = 'Mengamankan banyak komponen penting proyek.';
  }

  return {
    totalSkor,
    jmlBagian: milik.length,
    jmlPenting,
    jmlPilar,
    pilar: [...pilarDimiliki],
    siapOperasi,
    skorPilar,
    skorBagianPenting,
    skorSinergi,
    sisaBudget: BULAT(sisaBudget),
    catatan,
  };
}

export default {
  id: 'budget_100',
  nama: 'Buat dengan Budget',
  emoji: '🏗️',
  gambar: '/images/games/budget_100.jpg',
  warna: '#2EE6A6',
  deskripsi: 'Khusus 2 pemain! Tawar-menawar bagian proyek (Dinding, Lahan, Komputer, Bos, dll) dengan budget terbatas. Klik "Berikan" jika harga lawan sudah terlalu tinggi. Sistem pintar menilai siapa yang membangun proyek paling lengkap & penting!',
  minPemain: 2,
  maksPemain: 2,
  bukanCampur: true,
  opsi: {
    kategori: ['bangunan', 'fasilitas', 'toko', 'campur'],
    budget: { min: 100, maks: 1000000, langkah: 50 },
  },
  bawaan: { kategori: 'bangunan', budget: 100 },
  validasi: (_pengaturan, jumlah) => (jumlah > 2 ? 'Game Buat dengan Budget khusus untuk tepat 2 pemain saja!' : null),

  buat(ctx) {
    let proyekNama = 'Membuat Kantor';
    let proyekIkon = '🏢';
    let bagianDaftar = [];
    let idxBagian = -1;
    let budgetAwal = 100;
    let pemainIds = [];
    let uang = {};
    let milik = {};
    let evaluasiAkhir = null;
    let pemenangId = null;

    const s = {
      fase: 'tawar', // 'tawar' | 'selesai'
      bagian: null,
      hargaSekarang: 0,
      hargaBerubah: false,
      penawarTerakhirId: null,
      siapLewati: [],
      catatanAksi: '',
      berakhir: 0,
    };
    const { atur, batal } = buatPengatur(ctx, s);

    let putusTimer = null;
    const batalPutusTimer = () => { if (putusTimer) { ctx.batalTimer(putusTimer); putusTimer = null; } };

    function bagianBerikut() {
      idxBagian++;
      // Cek apakah masih ada bagian dan setidaknya 1 pemain sanggup menawar bagian berikutnya
      while (idxBagian < bagianDaftar.length) {
        const b = bagianDaftar[idxBagian];
        const adaYangSanggup = pemainIds.some((pid) => uang[pid] >= b.hargaAwal);
        if (adaYangSanggup) {
          s.bagian = b;
          s.hargaSekarang = b.hargaAwal;
          s.hargaBerubah = false;
          s.penawarTerakhirId = null;
          s.siapLewati = [];
          s.catatanAksi = `Bagian ke-${idxBagian + 1} dari ${bagianDaftar.length}: ${b.nama}`;
          ctx.sinkron();
          return;
        }
        // Tak ada yang sanggup membayar harga awal bagian ini, lewati otomatis ke bagian lebih murah jika ada
        idxBagian++;
      }

      // Semua bagian sudah selesai! Jalankan evaluasi pintar
      selesaiEvaluasi();
    }

    function selesaiEvaluasi() {
      batalPutusTimer();
      batal();
      const [p1, p2] = pemainIds;
      const e1 = evaluasiProyekPintar(milik[p1], uang[p1], bagianDaftar);
      const e2 = evaluasiProyekPintar(milik[p2], uang[p2], bagianDaftar);
      evaluasiAkhir = { [p1]: e1, [p2]: e2 };

      if (e1.totalSkor > e2.totalSkor) {
        pemenangId = p1;
        ctx.tambahSkor(p1, 10);
        ctx.tambahSkor(p2, 2);
      } else if (e2.totalSkor > e1.totalSkor) {
        pemenangId = p2;
        ctx.tambahSkor(p2, 10);
        ctx.tambahSkor(p1, 2);
      } else {
        pemenangId = null;
        ctx.tambahSkor(p1, 6);
        ctx.tambahSkor(p2, 6);
      }

      s.bagian = null;
      atur('selesai', 9000, () => ctx.selesai());
    }

    return {
      async mulai() {
        const aktif = ctx.aktif().slice(0, 2);
        pemainIds = aktif.map((p) => p.id);
        budgetAwal = jepit(Math.round(Number(ctx.pengaturan.budget) || 100), 100, 1000000);
        pemainIds.forEach((pid) => {
          uang[pid] = budgetAwal;
          milik[pid] = [];
        });

        const grup = KONTEN.proyek_budget || {};
        const kat = ctx.pengaturan.kategori;
        const daftarProyek = kat && kat !== 'campur' && grup[kat]
          ? grup[kat]
          : Object.values(grup).flat();
        const terpilih = acak(daftarProyek)[0] || {
          proyek: 'Membuat Kantor',
          ikon: '🏢',
          bagian: [{ nama: 'Dinding', hargaAwal: 13, peran: 'struktur', penting: true, bobot: 13 }],
        };

        proyekNama = terpilih.proyek;
        proyekIkon = terpilih.ikon || '🏗️';
        const skala = budgetAwal / 100;
        bagianDaftar = acak(terpilih.bagian).map((b, idx) => ({
          ...b,
          kode: `part_${idx}`,
          hargaAwal: skala === 1 ? b.hargaAwal : Math.max(1, Math.round(b.hargaAwal * skala)),
        }));

        idxBagian = -1;
        s.fase = 'tawar';
        bagianBerikut();
      },

      tangani(id, aksi, data) {
        if (s.fase !== 'tawar' || !s.bagian || !pemainIds.includes(id)) return;

        if (aksi === 'tawar') {
          const angka = BULAT(data.harga);
          if (!Number.isFinite(angka) || angka <= 0) return;
          // Tidak boleh menawar melebihi sisa budget sendiri
          if (angka > uang[id]) return;
          // Tidak boleh menimpa tawaran sendiri saat lawan belum menawar / memberi
          if (s.penawarTerakhirId === id) return;

          if (!s.hargaBerubah) {
            // Tawaran pembuka: minimal >= hargaAwal
            if (angka < s.bagian.hargaAwal) return;
          } else {
            // Lawan menaikkan harga: harus strictly lebih tinggi dari harga sekarang
            if (angka <= s.hargaSekarang) return;
          }

          s.hargaSekarang = angka;
          s.hargaBerubah = true;
          s.penawarTerakhirId = id;
          s.siapLewati = [];
          s.catatanAksi = `${ctx.nama(id)} menawar ${angka}`;
          return;
        }

        if (aksi === 'berikan') {
          // Hanya terbuka setelah harga berubah / ada penawar terakhir, dan diklik oleh teman yang tidak memegang tawaran terakhir
          if (!s.hargaBerubah || !s.penawarTerakhirId || s.penawarTerakhirId === id) return;
          const pembeliId = s.penawarTerakhirId;
          const hargaBayar = s.hargaSekarang;
          if (uang[pembeliId] < hargaBayar) return;

          uang[pembeliId] = BULAT(uang[pembeliId] - hargaBayar);
          milik[pembeliId].push({ ...s.bagian, hargaBeli: hargaBayar });
          s.catatanAksi = `${s.bagian.nama} diberikan ke ${ctx.nama(pembeliId)} seharga ${hargaBayar}!`;
          bagianBerikut();
          return;
        }

        if (aksi === 'lewati' && !s.hargaBerubah) {
          if (!s.siapLewati.includes(id)) s.siapLewati.push(id);
          if (s.siapLewati.length >= pemainIds.length) {
            s.catatanAksi = `${s.bagian.nama} dilewati.`;
            bagianBerikut();
          }
        }
      },

      lihat(id) {
        const lawanId = pemainIds.find((pid) => pid !== id) || id;
        return {
          fase: s.fase,
          proyekNama,
          proyekIkon,
          budgetAwal,
          bagianKe: Math.min(idxBagian + 1, bagianDaftar.length),
          totalBagian: bagianDaftar.length,
          bagian: s.bagian,
          hargaSekarang: s.hargaSekarang,
          hargaBerubah: s.hargaBerubah,
          penawarTerakhirId: s.penawarTerakhirId,
          penawarTerakhirNama: s.penawarTerakhirId ? ctx.nama(s.penawarTerakhirId) : null,
          sayaPenawarTerakhir: s.penawarTerakhirId === id,
          siapLewati: s.siapLewati,
          catatanAksi: s.catatanAksi,
          lawanTerputus: !ctx.terhubung(lawanId),
          saya: {
            id,
            nama: ctx.nama(id),
            uang: uang[id] ?? 0,
            milik: milik[id] ?? [],
          },
          lawan: {
            id: lawanId,
            nama: ctx.nama(lawanId),
            uang: uang[lawanId] ?? 0,
            milik: milik[lawanId] ?? [],
          },
          pemenangId,
          pemenangNama: pemenangId ? ctx.nama(pemenangId) : null,
          evaluasiAkhir,
          sisaMs: sisa(s.berakhir),
        };
      },

      onPemainBerubah() {
        if (s.fase !== 'tawar') return;
        const adaIds = new Set(ctx.pemain().map((p) => p.id));
        if (pemainIds.some((pid) => !adaIds.has(pid))) {
          return selesaiEvaluasi();
        }
        const adaPutus = pemainIds.some((pid) => !ctx.terhubung(pid));
        if (adaPutus) {
          if (!putusTimer) {
            putusTimer = ctx.timer(15000, () => {
              putusTimer = null;
              if (s.fase === 'tawar' && pemainIds.some((pid) => !ctx.terhubung(pid))) {
                s.catatanAksi = 'Lawan terputus — proyek langsung dievaluasi.';
                selesaiEvaluasi();
              }
            });
          }
        } else {
          batalPutusTimer();
        }
      },

      ringkasan() {
        if (!evaluasiAkhir) return null;
        return pemenangId
          ? `Arsitek terbaik ${proyekNama}: ${ctx.nama(pemenangId)} (Skor ${evaluasiAkhir[pemenangId]?.totalSkor})!`
          : `Imbang sempurna membangun ${proyekNama}!`;
      },
    };
  },
};
