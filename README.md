# UnpicHe 🎉

Party game full-stack dengan **14 game** dalam satu sistem lobi/room. Semua teks, variabel, dan komentar berbahasa Indonesia.

| # | Game | Inspirasi | Min. pemain |
|---|------|-----------|-------------|
| 1 | Siapa Penyusup? (Warga / Penyusup / Mr. White) | Undercover | 3 |
| 2 | Dahi Kata (sensor miring HP) | Heads Up! | 2 |
| 3 | Tabu | Tabu | 4 |
| 4 | Bom Chaos (tantangan konyol + bom acak) | Picoboom | 2 |
| 5 | Bom Estafet (oper bom ke siapa saja, tersingkir) | Hot potato | 3 |
| 6 | Cari Barangnya! | Scavenger hunt | 2 |
| 7 | Cari Warna | Scavenger hunt | 2 |
| 8 | Sebut 3 | Name 3 | 2 |
| 9 | Suara Terbalik (rekam + putar terbalik) | — | 2 |
| 10 | Tebak Angka | Higher/lower | 2 |
| 11 | Cocokkan Warna (gaya Stroop) | Stroop | 2 |
| 12 | Jujur atau Berani | Truth or Dare | 2 |
| 13 | Memori (urutan warna, gaya Simon) | Simon | 2 |
| 14 | Campur (playlist acak dari game lain) | — | 2 |

## Menjalankan
```bash
# Backend (Node 18+). Tanpa MongoDB/Redis pun jalan (otomatis memakai memori + konten lokal)
cd server
cp .env.example .env        # kosongkan MONGO_URI / REDIS_URL bila belum punya
npm install
npm run dev                 # http://localhost:4000
npm run seed                # (opsional) isi MongoDB dengan konten bawaan
npm test                    # uji bot acak: semua 14 game harus sampai HASIL tanpa galat

# Frontend
cd ../client
cp .env.local.example .env.local
npm install
npm run dev                 # http://localhost:3000
```
**Main di HP:** sensor miring (Dahi Kata) dan mikrofon (Suara Terbalik) hanya jalan di **HTTPS** (atau localhost).
Untuk tes di jaringan lokal pakai tunnel HTTPS (mis. `ngrok http 3000` dan `ngrok http 4000`) lalu isi
`NEXT_PUBLIC_API_URL` dan `CLIENT_URL`.

## Arsitektur
- **Plugin game**: tiap game = satu modul di `server/games/` dengan kontrak `{ id, nama, minPemain, opsi, buat(ctx) }`
  → `buat` mengembalikan `{ mulai(), tangani(idPemain, aksi, data), lihat(idPemain) }`. Daftarkan di `games/index.js`.
- **Satu event generik**: klien kirim `game:aksi {aksi, data}`; server balas `game:state` yang **berbeda per pemain**
  (rahasia seperti kata penyusup tidak pernah dikirim ke pemain lain).
- **State machine**: `LOBI → HITUNG_MUNDUR → BERMAIN → HASIL → LOBI` (divalidasi di server).
- **Timer di server**; klien hanya menghitung mundur dari `sisaMs` (bebas selisih jam perangkat).
- **Penyimpanan**: state room hidup di memori server dan dicerminkan ke Redis; arsip & statistik ke MongoDB.
- **Sambung ulang**: refresh halaman otomatis masuk kembali ke room & layar game terakhir.

## Batasan yang perlu diketahui
- Timer & state game berjalan di **memori satu instance** server. Untuk multi-instance perlu `@socket.io/redis-adapter`,
  sticky session, dan memindahkan state game ke Redis.
- Belum ada rate-limit, moderasi nama, dan ikon PWA (`public/manifest.json` masih `icons: []`).
- Logika game sudah diuji otomatis (bot acak), tetapi **perangkat nyata belum**: sensor miring, rekam suara,
  dan tata letak di berbagai ukuran HP perlu dicoba langsung.
