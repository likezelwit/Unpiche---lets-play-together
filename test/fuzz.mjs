// test/fuzz.mjs — Uji asap tanpa Firebase: jalankan SEMUA game lewat MesinHost + transport palsu, dengan bot acak
// (timer dipercepat 50x). Tiap game harus sampai HASIL tanpa galat. Jalankan: npm test
import { MesinHost } from '../engine/host.js';
import GAME from '../engine/games/index.js';
import { setFaktorWaktu } from '../engine/util.js';

setFaktorWaktu(0.02);
const AKSI = ['mulai', 'benar', 'lewat', 'tabu', 'oper', 'petunjuk', 'vote', 'tebak', 'nilai', 'ketemu', 'sudah', 'tahu',
  'rekaman_siap', 'jawab', 'pilih', 'selesai', 'lewati', 'kirim', 'foto', 'tidak_ketemu', 'racik', 'coret', 'sync_gambar', 'sync_tiruan', 'kunci', 'tawar', 'berikan',
  'ambil', 'es', 'taruh', 'peras', 'madu', 'tutup', 'pilih_favorit', 'arah', 'tarik', 'gerak', 'bom', 'dash', 'ketik', 'boost', 'tap'];
const WARNA = ['merah', 'biru', 'hijau', 'kuning', 'ungu', 'oranye'];
const ARAH = ['U', 'D', 'L', 'R'];
const acak = (a) => a[Math.floor(Math.random() * a.length)];

let galatKonsol = 0;
const asliError = console.error;
console.error = (...a) => { galatKonsol++; asliError(...a); };

function uji(idGame, jumlah) {
  return new Promise((selesai, gagal) => {
    const ids = Array.from({ length: jumlah }, (_, i) => `bot-${idGame}-${i}`);
    const states = new Map(), meta = {}, jenis = new Set();
    let skorAkhir = '', mesin;
    const transport = {
      tulisMeta: (p) => {
        Object.assign(meta, JSON.parse(JSON.stringify(p))); // pastikan bisa diserialisasi
        if (p.status === 'HASIL') { clearInterval(loop); mesin.hancurkan(); selesai({ jenis: [...jenis].join(','), papan: JSON.parse(meta.hasil).papanSkor.map((x) => x.skor).join('/') }); }
      },
      tulisSkor: () => {},
      tulisState: (peta) => { for (const [id, json] of Object.entries(peta)) { if (json === null) { states.delete(id); continue; } const st = JSON.parse(json); states.set(id, st); jenis.add(st.jenis); } },
      hapusPemain: () => {},
    };
    mesin = new MesinHost({ kode: 'TEST', idHost: ids[0], transport });
    mesin.perbaruiPemain(ids.map((id, i) => ({ id, nama: `Bot${i}`, avatar: '😎', siap: i > 0, terhubung: true, urut: i })));
    mesin.pilihMode(idGame);
    const r = mesin.mulai();
    if (!r.ok) return gagal(new Error('Gagal mulai: ' + r.pesan));

    const loop = setInterval(() => {
      for (const id of ids) {
        const st = states.get(id);
        if (!st) continue;
        const rentang = st.min ? [st.min, st.max] : [1, 100];
        let namaAksi = acak(AKSI);
        let teksAksi = acak(['Kucing', 'Pizza', 'coba tebak']);
        if (st.jenis === 'lemon_cepat' && st.saya && Math.random() < 0.7) {
          namaAksi = st.saya.aksiBerikutnya || 'ambil';
        } else if (st.jenis === 'typing_race' && st.saya?.kata && Math.random() < 0.7) {
          namaAksi = 'ketik';
          teksAksi = st.saya.kata;
        } else if (st.jenis === 'snakes') {
          namaAksi = 'arah';
        } else if (st.jenis === 'tower_blocks' && st.giliranSaya) {
          namaAksi = 'tarik';
        } else if (st.jenis === 'speed_boat') {
          namaAksi = 'tap';
        }
        mesin.aksi(id, namaAksi, {
          id: acak((st.papanSkor || []).map((p) => p.id)), kata: acak(['kopi', 'x', 'Pisang', 'Kucing']), teks: teksAksi,
          angka: rentang[0] + Math.floor(Math.random() * (rentang[1] - rentang[0] + 1)),
          harga: (st.hargaSekarang || 10) + 1.5, bintang: Math.floor(Math.random() * 6),
          stroke: { sid: `s_${id}`, warna: '#1A1033', ukuran: 6, tipe: 'spidol', titik: [[10, 10], [40, 40]] },
          strokes: [{ sid: `s_${id}`, warna: '#1A1033', ukuran: 6, tipe: 'spidol', titik: [[10, 10], [40, 40]] }],
          sah: Math.random() < 0.6, benar: Math.random() < 0.5, warna: acak(WARNA), hex: acak(['#E53935', '#1E88E5', '#43A047']),
          foto: 'data:image/jpeg;base64,AA', kunci: Math.random() < 0.5, tipe: acak(['jujur', 'berani']),
          nomor: st.nomor, urutan: Array.from({ length: st.panjang || 3 }, () => Math.floor(Math.random() * 4)),
          dir: acak(ARAH), dx: Math.random() * 2 - 1, dy: Math.random() * 2 - 1, presisi: 60 + Math.floor(Math.random() * 35),
        });
      }
    }, 60);
    setTimeout(() => { clearInterval(loop); mesin.hancurkan(); gagal(new Error(`Timeout (status terakhir: ${meta.status})`)); }, 150000);
  });
}

const daftar = GAME.semua().filter((g) => !g.bukanOnline);
console.log(`Menguji ${daftar.length} game...\n`);
const hasil = await Promise.allSettled(daftar.map((g) => uji(g.id, Math.min(g.maksPemain ?? 20, Math.max(4, g.minPemain)))));
let gagal = 0;
hasil.forEach((h, i) => {
  if (h.status === 'fulfilled') console.log(`✅ ${daftar[i].id.padEnd(15)} skor ${h.value.papan}  [layar: ${h.value.jenis}]`);
  else { gagal++; console.log(`❌ ${daftar[i].id.padEnd(15)} ${h.reason.message}`); }
});
if (galatKonsol) { gagal++; console.log(`\n❌ ${galatKonsol} galat tercatat di konsol`); }
console.log(gagal ? `\n${gagal} masalah` : '\nSemua game sampai HASIL tanpa galat 🎉');
process.exit(gagal ? 1 : 0);
