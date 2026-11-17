// test/fuzz.js — Uji asap: jalankan SEMUA game dengan bot acak (timer dipercepat 50x) dan pastikan
// tiap game sampai HASIL tanpa galat di server. Jalankan: npm test
const { spawn } = require('child_process');
const path = require('path');
const { io } = require('socket.io-client');

const PORT = 4011, URL = `http://localhost:${PORT}`;
const AKSI = ['mulai', 'benar', 'lewat', 'tabu', 'oper', 'petunjuk', 'vote', 'tebak', 'nilai', 'ketemu', 'sudah', 'tahu',
  'rekaman_siap', 'jawab', 'pilih', 'selesai', 'lewati', 'kirim'];
const WARNA = ['merah', 'biru', 'hijau', 'kuning', 'ungu', 'oranye'];
const acak = (a) => a[Math.floor(Math.random() * a.length)];
const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

async function uji(idGame, jumlah = 4) {
  const bots = [];
  const ids = Array.from({ length: jumlah }, (_, i) => `bot-${idGame}-${i}`);
  const res = await fetch(`${URL}/api/room`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idPemain: ids[0], nama: 'Bot0', mode: idGame }),
  });
  const { kode } = await res.json();

  let selesai, status = 'LOBI', jenisDilihat = new Set();
  const tunggu = new Promise((r) => { selesai = r; });

  for (let i = 0; i < jumlah; i++) {
    const s = io(URL, { transports: ['websocket'] });
    bots.push(s);
    s.on('room:diperbarui', (r) => { status = r.status; if (r.status === 'HASIL') selesai(r); });
    let ada = null, panjang = 3, nomor, rentang = [1, 100];
    s.on('game:state', (st) => { ada = (st.papanSkor || []).map((p) => p.id); panjang = st.panjang || 3; nomor = st.nomor; if (st.min) rentang = [st.min, st.max]; jenisDilihat.add(st.jenis); });
    // Bot beraksi pada interval tetap (bukan per state) agar tidak terjadi badai pesan
    const timerBot = setInterval(() => {
      if (!ada) return;
      s.emit('game:aksi', { aksi: acak(AKSI), data: {
        id: acak(ada), kata: acak(['kopi', 'x', 'Pisang']), angka: rentang[0] + Math.floor(Math.random() * (rentang[1] - rentang[0] + 1)),
        sah: Math.random() < 0.6, benar: Math.random() < 0.5, warna: acak(WARNA), tipe: acak(['jujur', 'berani']),
        nomor, urutan: Array.from({ length: panjang }, () => Math.floor(Math.random() * 4)),
      } });
    }, 60);
    s.on('close', () => clearInterval(timerBot));
    s.on('disconnect', () => clearInterval(timerBot));
    await new Promise((r) => s.on('connect', r));
    await new Promise((r) => s.emit('room:gabung', { kode, idPemain: ids[i], nama: `Bot${i}` }, r));
    if (i > 0) s.emit('pemain:siap', { siap: true });
  }
  await tidur(200);
  const mulai = await new Promise((r) => bots[0].emit('game:mulai', null, r));
  if (!mulai.ok) throw new Error('Gagal mulai: ' + mulai.pesan);

  const batas = tidur(60000).then(() => { throw new Error(`Timeout (status terakhir: ${status})`); });
  const hasil = await Promise.race([tunggu, batas]);
  bots.forEach((b) => b.close());
  return { idGame, jenis: [...jenisDilihat].join(','), papan: hasil.hasil.papanSkor.map((p) => p.skor).join('/') };
}

(async () => {
  const server = spawn('node', [path.join(__dirname, '..', 'server.js')], {
    env: { ...process.env, PORT, FAKTOR_WAKTU: '0.02', MONGO_URI: '', REDIS_URL: '' }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let galat = '';
  server.stderr.on('data', (d) => { galat += d; });
  await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('UnpicHe server jalan') && r()));

  const daftar = await (await fetch(`${URL}/api/game`)).json();
  console.log(`Menguji ${daftar.length} game...\n`);
  let gagal = 0;
  const hasil = await Promise.allSettled(daftar.map((g) => uji(g.id, Math.max(4, g.minPemain))));
  hasil.forEach((h, i) => {
    if (h.status === 'fulfilled') console.log(`✅ ${daftar[i].id.padEnd(15)} skor ${h.value.papan}  [layar: ${h.value.jenis}]`);
    else { gagal++; console.log(`❌ ${daftar[i].id.padEnd(15)} ${h.reason.message}`); }
  });
  server.kill();
  if (galat.includes('Galat')) { gagal++; console.log('\n❌ Ada galat di server:\n' + galat.slice(0, 1500)); }
  console.log(gagal ? `\n${gagal} masalah` : '\nSemua game sampai HASIL tanpa galat 🎉');
  process.exit(gagal ? 1 : 0);
})();
