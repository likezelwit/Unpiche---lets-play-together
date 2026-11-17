// lib/util.js — Fungsi bantu umum untuk semua game
const FAKTOR = Number(process.env.FAKTOR_WAKTU || 1); // < 1 = percepat semua timer (khusus pengujian)

const acak = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const pilih = (arr) => arr[Math.floor(Math.random() * arr.length)];
const antara = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const normal = (s) => String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
const sisa = (akhir) => Math.max(0, (akhir || 0) - Date.now());

// Pengelola timer: semua timer sebuah game bisa dibersihkan sekaligus saat game berakhir
function buatTimer() {
  const aktif = new Set();
  const jalankan = (fn) => {
    try {
      const hasil = fn();
      if (hasil && hasil.catch) hasil.catch((e) => console.error('Galat timer:', e));
    } catch (e) {
      console.error('Galat timer:', e);
    }
  };
  return {
    timer(ms, fn) {
      const t = setTimeout(() => { aktif.delete(t); jalankan(fn); }, ms * FAKTOR);
      aktif.add(t);
      return t;
    },
    batalTimer(t) { if (t) { clearTimeout(t); aktif.delete(t); } },
    bersihTimer() { aktif.forEach(clearTimeout); aktif.clear(); },
  };
}

// Pengatur fase: set fase + tenggat + timer otomatis lalu sinkronkan ke semua pemain
function buatPengatur(ctx, s) {
  let t = null;
  return {
    atur(fase, ms, fn) {
      ctx.batalTimer(t);
      s.fase = fase;
      s.berakhir = Date.now() + ms;
      t = ctx.timer(ms, fn);
      ctx.sinkron();
    },
    batal() { ctx.batalTimer(t); t = null; },
  };
}

// Hitung suara juri (sah / tidak sah)
function hitungJuri(suara, jumlahJuri) {
  const v = Object.values(suara);
  const sah = v.filter(Boolean).length;
  return { sah, tidak: v.length - sah, selesai: v.length >= jumlahJuri, lolos: sah > v.length - sah };
}

module.exports = { FAKTOR, acak, pilih, antara, normal, sisa, buatTimer, buatPengatur, hitungJuri };
