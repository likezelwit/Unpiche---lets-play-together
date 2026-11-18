# UnpicHe 🎉

Party game dengan **14 game** dalam satu sistem lobi/room. Semua teks, variabel, dan komentar berbahasa Indonesia.
Sekarang **tanpa server sendiri**: hanya Next.js (Vercel) + Firebase Realtime Database.

| # | Game | Min. pemain |
|---|------|-------------|
| 1 | Siapa Penyusup? (Warga / Penyusup / Mr. White, 3–20 pemain) | 3 |
| 2 | Dahi Kata (sensor miring HP) | 2 |
| 3 | Tabu | 4 |
| 4 | Bom Chaos | 2 |
| 5 | Bom Estafet | 3 |
| 6 | Cari Barangnya! | 2 |
| 7 | Cocokkan Warna (foto benda, dinilai % kemiripan warna) | 2 |
| 8 | Sebut 3 | 2 |
| 9 | Suara Terbalik (rekam + putar terbalik) | 2 |
| 10 | Tebak Angka | 2 |
| 11 | Racik Warna (racik warna serupa dengan slider, dinilai %) | 2 |
| 12 | Jujur atau Berani | 2 |
| 13 | Memori | 2 |
| 14 | Campur (playlist acak) | 2 |

## Dua mode
- **1 HP rame-rame (halaman depan):** satu HP dioper bergiliran, tanpa room/Firebase. 11 game (semua kecuali Tebak Angka, Memori, Campur).
- **Online:** geser saklar di atas ke **kiri dan tahan 2 detik**. Geser ke kanan untuk kembali ke 1 HP.
- Batas pemain sekarang **20**. Bila `database.rules.json` kamu membatasi jumlah pemain, naikkan juga di sana.

## Revisi terbaru
- Setiap game 1 HP diawali hitung mundur 3-2-1 (juga saat "Main lagi"); tiap tombol aksi punya loading yang durasinya mengikuti kecepatan HP/koneksi (`lib/efek.js` → `infoKecepatan`, minimum 0,5 dtk).
- Poin kumulatif: layar akhir memakai podium + konfeti, kolom "Ronde" dan "TOTAL" terus bertambah saat Main lagi (1 HP: tersimpan di HP; online: dipegang host). Tombol "Reset poin total" ada di layar hasil 1 HP.
- Cocokkan Warna: pilih palet (15 tema) → 3-2-1 → gacha warna → foto (warna target turun seiring waktu) → sistem mengecek → baru hasil. Palet ada di `engine/warna.js` (`PALET`).
- Kartu rahasia Penyusup kini layar penuh (`KartuLayarPenuh`).

## Setup Firebase (sekali saja)
1. **Authentication → Sign-in method → Anonymous → Enable.**
2. **Realtime Database → Create database.** Salin **URL database**-nya (tertulis di atas tabel data), contoh
   `https://unpivhe-default-rtdb.asia-southeast1.firebasedatabase.app`.
3. Tab **Rules** → tempel isi `database.rules.json` → **Publish**.
4. (Bila perlu) **Authentication → Settings → Authorized domains** → tambahkan domain Vercel kamu.

## Menjalankan lokal
```bash
cp .env.local.example .env.local   # isi NEXT_PUBLIC_FIREBASE_DATABASE_URL
npm install
npm run dev                        # http://localhost:3000
npm test                           # bot acak: semua 14 game harus sampai HASIL tanpa galat (tanpa Firebase)
```

## Deploy ke Vercel
Repo ini sudah berstruktur datar (Next.js langsung di root), jadi **Root Directory dikosongkan** saja.
Tambahkan Environment Variable `NEXT_PUBLIC_FIREBASE_DATABASE_URL` (isi URL dari langkah 2), lalu Deploy/Redeploy.
Sensor miring dan mikrofon hanya jalan di **HTTPS** (Vercel sudah HTTPS).

## Cara kerjanya
- **Host = server mini.** Pembuat room menjalankan `MesinHost` (`engine/host.js`) di browsernya: state machine
  `LOBI → HITUNG_MUNDUR → BERMAIN → HASIL → LOBI`, timer, dan semua logika game (`engine/games/*`).
- **Pemain lain** hanya mengirim aksi ke `rooms/KODE/aksi` dan membaca `rooms/KODE/state/IDMEREKA`.
  Rules membuat tiap pemain hanya bisa membaca state miliknya sendiri (kata rahasia Penyusup tidak bocor ke pemain lain).
- **Plugin game** tetap sama: satu modul per game dengan kontrak `{ id, nama, minPemain, opsi, buat(ctx) }`,
  didaftarkan di `engine/games/index.js`.
- **Sambung ulang**: refresh halaman otomatis masuk kembali ke room. Bila host putus > 8 detik, pemain tertua yang
  masih terhubung menjadi host baru dan permainan yang sedang berjalan dibatalkan (kembali ke lobi).

## Batasan yang perlu diketahui
- **Host harus tetap online.** Bila tab host ditutup atau HP-nya mati saat bermain, ronde itu hilang. Layar HP otomatis
  dijaga tetap menyala (Wake Lock) selama permainan, tetapi jangan pindah aplikasi/tab saat jadi host.
- Karena logika game jalan di browser host, pemain yang paham devtools secara teori bisa mengintip data host. Cukup untuk party game bareng teman.
- Room tidak dibersihkan otomatis bila semua pemain pergi tanpa menekan "Keluar" (datanya kecil).
- Belum ada rate-limit, moderasi nama, dan ikon PWA (`public/manifest.json` masih `icons: []`).
- Logika game sudah diuji otomatis dengan bot, tetapi **Firebase live, sensor miring, rekam suara, dan tata letak di berbagai HP belum dicoba di perangkat nyata**.
