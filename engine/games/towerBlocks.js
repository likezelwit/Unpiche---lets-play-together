// engine/games/towerBlocks.js — Tower Blocks (mirip Uno Balok, 2–10 pemain, Online & Offline):
// Susunan menara 3 balok per tingkat warna-warni (Merah, Biru, Hijau, Kuning) + angka & kartu aksi (Skip, Reverse, +2, Wild).
// Pemain menarik balok yang cocok warna/angka lalu meletakkannya di puncak. Bila balok miring atau tumpuan kosong -> menara ROBOH!
import { acak, sisa, buatPengatur } from '../util.js';

export const WARNA_BALOK = [
  { id: 'merah', nama: 'Merah', hex: '#EF4444', teks: '#FFFFFF' },
  { id: 'biru', nama: 'Biru', hex: '#2563EB', teks: '#FFFFFF' },
  { id: 'hijau', nama: 'Hijau', hex: '#10B981', teks: '#FFFFFF' },
  { id: 'kuning', nama: 'Kuning', hex: '#FACC15', teks: '#0F172A' },
];

export const MAP_WARNA_BALOK = Object.fromEntries(WARNA_BALOK.map((w) => [w.id, w]));

export function buatBlok(seq) {
  const w = WARNA_BALOK[Math.floor(Math.random() * WARNA_BALOK.length)].id;
  const r = Math.random();
  let angka = null;
  let aksi = null;
  if (r < 0.08) {
    aksi = 'wild';
  } else if (r < 0.24) {
    const pilih = ['skip', 'reverse', 'tarik2'];
    aksi = pilih[Math.floor(Math.random() * pilih.length)];
  } else {
    angka = 1 + Math.floor(Math.random() * 4);
  }
  return { id: `b_${seq}`, warna: aksi === 'wild' ? 'ungu' : w, angka, aksi };
}

export function buatMenaraAwal(tinggi = 12) {
  let seq = 1;
  return Array.from({ length: tinggi }, (_, t) => ({
    tingkat: t,
    blok: [buatBlok(seq++), buatBlok(seq++), buatBlok(seq++)],
  }));
}

export function labelBlok(blok) {
  if (!blok) return '?';
  if (blok.aksi === 'skip') return '⊘';
  if (blok.aksi === 'reverse') return '⇄';
  if (blok.aksi === 'tarik2') return '+2';
  if (blok.aksi === 'wild') return '★';
  return String(blok.angka ?? '1');
}

export function blokCocok(blok, target) {
  if (!blok) return false;
  if (!target || target.aksi === 'wild' || blok.aksi === 'wild') return true;
  if (blok.warna === target.warna) return true;
  if (blok.angka && target.angka && blok.angka === target.angka) return true;
  if (blok.aksi && target.aksi && blok.aksi === target.aksi) return true;
  return false;
}

export function batasTarikLapisan(menara) {
  return menara.length;
}

export function bolehTarikSlot(menara, tIdx, sIdx) {
  if (tIdx < 0 || tIdx >= menara.length) return false;
  const row = menara[tIdx]?.blok;
  if (!row || !row[sIdx]) return false;
  return true;
}

export function apakahLapisanRoboh(row) {
  const kiri = Boolean(row?.[0]);
  const tengah = Boolean(row?.[1]);
  const kanan = Boolean(row?.[2]);
  if (!kiri && !tengah && !kanan) return true;
  // Hanya tersisa 1 sisi tanpa penopang tengah atau sisi seberang -> roboh!
  if (!tengah && (!kiri || !kanan)) return true;
  return false;
}

export function taruhKePuncak(menara, blok) {
  const baru = menara.map((l) => ({ tingkat: l.tingkat, blok: [...l.blok] }));
  if (baru.length === 0) {
    return [{ tingkat: 0, blok: [blok, null, null] }];
  }
  const puncak = baru[baru.length - 1];
  const kosong = puncak.blok.findIndex((x) => !x);
  if (kosong >= 0) {
    puncak.blok[kosong] = blok;
  } else {
    baru.push({ tingkat: baru.length, blok: [blok, null, null] });
  }
  return baru;
}

export function evaluasiTarikMenara({ menara, tIdx, sIdx, goyangSekarang = 0, tingkat = 'normal', ketat = false }) {
  if (!bolehTarikSlot(menara, tIdx, sIdx)) return { sah: false };
  const blokDiambil = menara[tIdx].blok[sIdx];
  const salinan = menara.map((l, i) => ({
    tingkat: l.tingkat,
    blok: i === tIdx ? l.blok.map((b, j) => (j === sIdx ? null : b)) : [...l.blok],
  }));

  const adalahPuncak = tIdx === salinan.length - 1;
  const rowSesudah = salinan[tIdx].blok;
  if (!adalahPuncak && apakahLapisanRoboh(rowSesudah)) {
    return { sah: true, roboh: true, alasan: 'Tumpuan balok kehilangan keseimbangan!', blokDiambil, menaraBaru: salinan, goyangBaru: 100 };
  }

  if (adalahPuncak && !rowSesudah.some(Boolean)) {
    salinan.pop();
  }

  const faktor = tingkat === 'rush' ? 1.35 : tingkat === 'santai' ? 0.65 : 1;
  const penaltiKetat = ketat ? 12 : 0;
  // Tarikan yang meninggalkan beban berat sebelah menambah goyangan lebih besar dibanding tarikan simetris
  const beratSebelah = !adalahPuncak && (Boolean(rowSesudah[0]) !== Boolean(rowSesudah[2]));
  const tambahanGoyang = Math.round(((beratSebelah ? 15 : 6) + penaltiKetat) * faktor);
  const goyangBaru = Math.min(100, Math.max(0, Math.round(goyangSekarang * 0.72 + tambahanGoyang)));

  if (goyangBaru >= 100) {
    return { sah: true, roboh: true, alasan: 'Menara terlalu miring dan roboh!', blokDiambil, menaraBaru: salinan, goyangBaru: 100 };
  }

  let menaraBaru;
  if (adalahPuncak && salinan.length === menara.length && rowSesudah.filter(Boolean).length >= 2) {
    menaraBaru = salinan.map((l) => ({ tingkat: l.tingkat, blok: [...l.blok] }));
    menaraBaru.push({ tingkat: menaraBaru.length, blok: [blokDiambil, null, null] });
  } else {
    menaraBaru = taruhKePuncak(salinan, blokDiambil);
  }
  return { sah: true, roboh: false, blokDiambil, menaraBaru, goyangBaru };
}

export default {
  id: 'tower_blocks',
  nama: 'Tower Blocks',
  emoji: '🧱',
  gambar: '/images/games/tower_blocks.jpg',
  warna: '#F59E0B',
  deskripsi: 'Mirip Uno Balok! Cabut balok sesuai warna atau angka/ikon aksi lalu susun ke puncak menara. Jangan sampai menara roboh di giliranmu!',
  minPemain: 2,
  maksPemain: 10,
  bukanCampur: true,
  opsi: {
    tinggiBalok: [8, 12, 16, 20],
  },
  bawaan: { tinggiBalok: 12 },

  buat(ctx) {
    let menara = [];
    let urutan = [];
    let idxGiliran = 0;
    let arah = 1; // 1 | -1

    const s = {
      fase: 'main', // 'main' | 'roboh' | 'selesai'
      giliranId: null,
      targetBlok: null,
      goyang: 0,
      ketat: false,
      langkahKe: 0,
      terakhirAksi: '',
      robohOlehNama: null,
      alasanRoboh: '',
      berakhir: 0,
      totalMs: 120000,
    };
    const { atur, batal } = buatPengatur(ctx, s);

    // Durasi default dikunci 2 menit (120.000 ms), tidak diatur dan tidak ditampilkan ke pemain
    const msDurasi = () => 120000;
    const tinggiAwal = () => {
      const val = Number(ctx.pengaturan.tinggiBalok) || 12;
      return Math.max(6, Math.min(24, val));
    };

    function daftarAktifUrut() {
      const aktifSet = new Set(ctx.aktif().map((p) => p.id));
      urutan = urutan.filter((id) => aktifSet.has(id));
      return urutan;
    }

    function geserGiliran(langkah = 1) {
      const u = daftarAktifUrut();
      if (u.length === 0) return null;
      idxGiliran = ((idxGiliran + arah * langkah) % u.length + u.length) % u.length;
      s.giliranId = u[idxGiliran];
      return s.giliranId;
    }

    function kandidatSahUntuk(target) {
      const maxT = batasTarikLapisan(menara);
      const semua = [];
      const cocok = [];
      for (let t = 0; t < maxT; t++) {
        for (let slot = 0; slot < 3; slot++) {
          const b = menara[t]?.blok?.[slot];
          if (!b) continue;
          semua.push({ t, slot, b });
          if (blokCocok(b, target)) cocok.push({ t, slot, b });
        }
      }
      return { semua, cocok, bebas: cocok.length === 0 };
    }

    function mulaiGiliran(langkah = 1) {
      const pid = geserGiliran(langkah);
      if (!pid) {
        batal();
        s.fase = 'selesai';
        ctx.sinkron();
        return ctx.timer(2200, () => ctx.selesai());
      }
      s.totalMs = msDurasi();
      atur('main', s.totalMs, () => {
        // Waktu habis: otomatis tarik sembarangan dengan presisi rendah -> berisiko tinggi roboh!
        const { semua, cocok } = kandidatSahUntuk(s.targetBlok);
        const pilihPool = cocok.length ? cocok : semua;
        if (pilihPool.length === 0) {
          batal();
          s.fase = 'selesai';
          ctx.sinkron();
          return ctx.timer(2500, () => ctx.selesai());
        }
        const acakPilihan = pilihPool[Math.floor(Math.random() * pilihPool.length)];
        eksekusiTarik(pid, acakPilihan.t, acakPilihan.slot, 22);
      });
    }

    function eksekusiTarik(id, tIdx, sIdx, presisi) {
      const ev = evaluasiTarikMenara({
        menara,
        tIdx,
        sIdx,
        presisi,
        goyangSekarang: s.goyang,
        tingkat: 'normal',
        ketat: s.ketat,
      });
      if (!ev.sah) return;

      menara = ev.menaraBaru;
      s.goyang = ev.goyangBaru;

      if (ev.roboh) {
        batal();
        s.robohOlehNama = ctx.nama(id);
        s.alasanRoboh = ev.alasan || 'Menara roboh!';
        s.terakhirAksi = `💥 ${s.robohOlehNama} merobohkan menara!`;
        ctx.aktif().forEach((p) => {
          if (p.id !== id) ctx.tambahSkor(p.id, 4);
        });
        atur('roboh', 3800, () => {
          s.fase = 'selesai';
          ctx.sinkron();
          ctx.timer(1200, () => ctx.selesai());
        });
        return;
      }

      const b = ev.blokDiambil;
      const poin = b.aksi ? 3 : 2;
      ctx.tambahSkor(id, poin);
      s.langkahKe += 1;
      s.targetBlok = b;
      s.ketat = b.aksi === 'tarik2';

      let lompat = 1;
      if (b.aksi === 'reverse') {
        arah = -arah;
        if (daftarAktifUrut().length === 2) lompat = 2;
        s.terakhirAksi = `⇄ ${ctx.nama(id)} balik arah giliran!`;
      } else if (b.aksi === 'skip') {
        lompat = 2;
        s.terakhirAksi = `⊘ ${ctx.nama(id)} skip pemain berikutnya!`;
      } else if (b.aksi === 'tarik2') {
        s.terakhirAksi = `⚡ ${ctx.nama(id)} pasang +2! Giliran berikut makin goyang!`;
      } else if (b.aksi === 'wild') {
        s.terakhirAksi = `★ ${ctx.nama(id)} pasang Wild! Warna bebas berikutnya!`;
      } else {
        s.terakhirAksi = `🧱 ${ctx.nama(id)} menyusun balok ${b.warna} ${b.angka}`;
      }

      mulaiGiliran(lompat);
    }

    return {
      mulai() {
        menara = buatMenaraAwal(tinggiAwal());
        urutan = acak(ctx.aktif().map((p) => p.id));
        idxGiliran = -1;
        arah = 1;
        s.goyang = 6;
        s.ketat = false;
        s.langkahKe = 0;
        s.targetBlok = null;
        s.robohOlehNama = null;
        s.alasanRoboh = '';
        s.terakhirAksi = 'Tarik balok yang warnanya atau angkanya sama!';
        mulaiGiliran(1);
      },

      tangani(id, aksi, data) {
        if (s.fase !== 'main' || id !== s.giliranId) return;
        if (aksi !== 'tarik' && aksi !== 'pilih') return;

        const { semua, cocok, bebas } = kandidatSahUntuk(s.targetBlok);
        if (semua.length === 0) return;

        let tIdx = Number(data.tingkat);
        let sIdx = Number(data.slot);
        const blok = Number.isInteger(tIdx) && Number.isInteger(sIdx) ? menara[tIdx]?.blok?.[sIdx] : null;
        const sahLangsung = blok && bolehTarikSlot(menara, tIdx, sIdx);

        if (!sahLangsung) {
          // Untuk bot acak / fuzz tanpa koordinat
          if (!Number.isInteger(tIdx) || !Number.isInteger(sIdx)) {
            const pool = semua;
            const pick = pool[Math.floor(Math.random() * pool.length)];
            tIdx = pick.t;
            sIdx = pick.slot;
          } else {
            return;
          }
        }

        const presisi = Number.isFinite(Number(data.presisi)) ? Number(data.presisi) : 76;
        eksekusiTarik(id, tIdx, sIdx, presisi);
      },

      lihat(id) {
        const { bebas } = kandidatSahUntuk(s.targetBlok);
        return {
          fase: s.fase,
          menara,
          tinggi: menara.length,
          giliranId: s.giliranId,
          giliranNama: s.giliranId ? ctx.nama(s.giliranId) : '—',
          giliranSaya: id === s.giliranId,
          targetBlok: s.targetBlok,
          bebasPilih: bebas,
          goyang: s.goyang,
          arah,
          ketat: s.ketat,
          langkahKe: s.langkahKe,
          terakhirAksi: s.terakhirAksi,
          robohOlehNama: s.robohOlehNama,
          alasanRoboh: s.alasanRoboh,
          sisaMs: sisa(s.berakhir),
          totalMs: s.totalMs,
        };
      },

      ringkasan() {
        const top = ctx.pemain().slice().sort((a, b) => b.skor - a.skor)[0];
        if (!top) return null;
        return `Arsitek terkuat: ${top.nama} (${top.skor} poin · tinggi ${menara.length} tingkat)`;
      },

      onPemainBerubah() {
        const u = daftarAktifUrut();
        if (u.length === 0) {
          batal();
          s.fase = 'selesai';
          ctx.sinkron();
          ctx.timer(1500, () => ctx.selesai());
        } else if (s.fase === 'main' && !u.includes(s.giliranId)) {
          mulaiGiliran(1);
        }
      },
    };
  },
};
