# UnpicHe 🎉

Party game dengan **14 game** dalam satu sistem lobi/room. Semua teks, variabel, dan komentar berbahasa Indonesia.
Sekarang **tanpa server sendiri**: hanya Next.js (Vercel) + Firebase Realtime Database.

| # | Game | Min. pemain |
|---|------|-------------|
| 1 | Siapa Penyusup? (Warga / Penyusup / Mr. White, 3–20 pemain) | 3 |
| 2 | Dahi Kata (sensor miring HP, fullscreen landscape) | 2 |
| 3 | Tabu | 4 |
| 4 | Bom Chaos (suara tik-tik) | 2 |
| 5 | Bom Estafet (suara tik-tik) | 3 |
| 6 | Cari Barangnya! (gacha target dulu, baru timer) | 2 |
| 7 | Cocokkan Warna (foto benda, layar ikut warna bidikan) | 2 |
| 8 | Sebut 3 (jumlah disebut bisa diatur sampai 50) | 2 |
| 9 | Suara Terbalik (pesan suara ala WhatsApp + peniruan) | 2 |
| 10 | Tebak Angka | 2 |
| 11 | Racik Warna (racik warna serupa dengan slider, dinilai %) | 2 |
| 12 | Jujur atau Berani | 2 |
| 13 | Memori (1 HP: urutan makin panjang & cepat, tanpa ronde; online: per pemain) | 2 |
| 14 | Campur (playlist acak) | 2 |

## Dua mode
- **1 HP rame-rame (halaman depan):** satu HP dioper bergiliran, tanpa room/Firebase. 12 game (semua kecuali Tebak Angka, Campur).
- **Online:** geser saklar di atas ke **kiri dan tahan 2 detik**. Geser ke kanan untuk kembali ke 1 HP.
- Batas pemain sekarang **20**. Bila `database.rules.json` kamu membatasi jumlah pemain, naikkan juga di sana.

## Revisi v0.4 (semua permintaan berkas "Unpiche-update-v2")
- **Loading hanya di tempat penting** (buat/gabung room, mulai). Tombol lain cukup **cooldown tetap 0,5 detik** anti ketuk ganda.
- **Popup buatan sendiri** (components/ui/Popup.jsx) menggantikan `confirm()`/`alert()` browser.
- **Tombol back di HP kembali ke menu**, bukan keluar aplikasi — mode 1 HP memakai riwayat browser (hooks/useSejarah.js),
  dalam room online muncul popup "kembali ke lobi / keluar room".
- **Input nama pemain**: tinggal ketuk & tulis (placeholder "Pemain N"), tidak perlu menghapus teks dulu.
- **Ronde maksimal 10** di semua game ber-ronde (kecuali Penyusup; Dahi Kata & Tabu maks 5).
- **Timer bisa diatur**: preset 10 dtk – 3 mnt (Dahi Kata sampai 5 mnt; Penyusup sampai 5 mnt) + pilihan "⚙️ Atur" untuk nilai custom.
- **Getar di detik-detik terakhir** (5…1 + saat waktu habis) di semua timer, offline & online.
- **Siapa Penyusup?**: timer per orang saat memberi petunjuk (habis → ganti orang) & timer voting (habis → tidak ada yang diusir);
  siklus petunjuk→voting berulang sampai Penyusup/Mr. White tereliminasi; sistem membagi peran otomatis (boleh diubah manual);
  tombol "Sudah hafal…" baru muncul SETELAH kartu ditarik & menempel pada kartu (ikut naik saat kartu ditarik);
  kata tidak berulang (kata terpakai disimpan di HP); bila main tanpa Penyusup, kata "penyusup" tidak muncul di layar.
- **Dahi Kata**: ronde maks 5, timer sampai 5 mnt, kategori bertambah (profesi, olahraga), saat "Mulai" → otomatis
  **fullscreen + landscape** dengan hanya kata besar + tombol keluar (tombol Benar/Lewati dihapus, sensor saja —
  tombol cadangan hanya muncul bila sensor mati). Sensor diperbaiki: gerakan **divalidasi dulu** (harus ditahan ±0,2 dtk,
  arah benar di portrait maupun landscape), tidak sensitif berlebihan.
- **Bom Chaos**: sound effect "tik… tik… tik" (makin cepat) + tahan layar cukup **0,5 detik**. **Bom Estafet** juga berbunyi tik-tik.
- **Cari Barangnya!**: target di-**gacha dulu**, baru timer berjalan (offline & online).
- **Cocokkan Warna**: kartu palet menampilkan warna paletnya; jendela foto jadi **kotak** dengan kotak bidik lebih besar;
  saat kotak putih diarahkan, **latar/border seluruh layar ikut warna bidikan** secara live.
- **Sebut 3**: jumlah yang harus disebut bisa diatur **sampai 50** (stepper), ronde & timer juga bisa diubah.
- **Suara Terbalik**: alur baru — rekam → animasi "Lagi dibalik…" → **pesan suara ala WhatsApp** (ketuk = putar, boleh berulang)
  → daftar pemain → klik pemain → **Tiru** → rekam → animasi balik → VN peniruan → tombol **"✅ Bener gak?" / "❌ Salah"**.
- **Memori masuk mode 1 HP** — tanpa ronde, urutan makin panjang & makin cepat, salah sekali langsung berakhir.
- **Online**: mode pembuatan room punya **pilihan jumlah peserta (2–20)** dan **toggle "gabung harus izin host"**
  (pemain baru menunggu persetujuan host; host bisa Izinkan/Tolak). Semua game online ikut opsi/aturan yang sama dengan versi 1 HP.
- Kata/konten diperbanyak (kata dahi ~40+ per kategori, pasangan kata ~90, kartu tabu ~50, dsb.) dan anti-kata-berulang.

## Revisi lama
- Setiap game 1 HP diawali hitung mundur 3-2-1 (juga saat "Main lagi"); tiap tombol aksi punya cooldown 0,5 detik.
- Poin kumulatif: layar akhir memakai podium + konfeti, kolom "Ronde" dan "TOTAL" terus bertambah saat Main lagi.
- Cocokkan Warna: pilih palet (15 tema) → 3-2-1 → gacha warna → foto → sistem mengecek → baru hasil. Palet ada di `engine/warna.js` (`PALET`).
- Kartu rahasia Penyusup layar penuh (`KartuLayarPenuh`).

## Setup Firebase (sekali saja)
1. **Authentication → Sign-in method → Anonymous → Enable.**
2. **Realtime Database → Create database.** Salin **URL database**-nya (tertulis di atas tabel data), contoh
   `https://unpivhe-default-rtdb.asia-southeast1.firebasedatabase.app`.
3. Tab **Rules** → tempel isi `database.rules.json` (file sudah disertakan) → **Publish**.
4. (Bila perlu) **Authentication → Settings → Authorized domains** → tambahkan domain Vercel kamu.

## Kalau buat room online gagal ("Akses ditolak Firebase…")
Versi 0.4 menulis **field baru** ke `rooms/KODE/meta`: `maksPeserta`, `izinHost`, dan `izin/{uid}`
(persetujuan pemain baru). Kalau Rules yang terpasang masih versi lama dan menolak field asing, buat room ditolak server.
Dua cara mengatasinya:
1. **Cara benar:** tempel ulang `database.rules.json` yang disertakan ke Tab Rules → Publish.
2. **Tanpa ganti rules:** sudah ada fallback otomatis di klien — bila ditolak, aplikasi mencoba lagi tanpa field baru;
   room tetap jadi (batas peserta kembali ke 20, izin host nonaktif) dan muncul pemberitahuan "mode kompatibel".
   Fitur penuh kembali setelah Rules diperbarui.

Peta file alur pembuatan room (kalau mau memperbaiki sendiri perubahan kecil):
- `components/lobi/Lobby.jsx` → `Beranda` (form buat/gabung, `aksiBuat`/`aksiGabung`) & `RuangTunggu` (izin host, pembagian peran otomatis).
- `context/PermainanContext.jsx` → `buatRoom`, `gabung`, `susun` (izin bergabung), `izinMasuk`.
- `lib/firebase.js` → URL/permit Firebase. `engine/host.js` → mesin host (pilihMode/ubahPengaturan/mulai).
- `database.rules.json` → izin akses Realtime Database.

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
