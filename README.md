# UnpicHe — Party Game Indonesia

Satu aplikasi, banyak permainan, satu HP untuk ramai-ramai. Situs statis (HTML + CSS + JavaScript murni), tanpa build step.

## Game
| Game | Terinspirasi | Pemain |
|---|---|---|
| Penyusup | Undercover | 3–30 |
| Tebak Kepala | Heads Up / Guess Up | 2–12 |
| Bom Estafet | Picoboom (klasik) | 2–12 |
| Sebut 3 | Picoboom (Name 3) | 2–12 |
| Jujur atau Tantangan | Picoboom (Truth or Dare) | 2–12 |
| Tabu | Picoboom (Taboo) | 2 tim |

Konten tersimpan sebagai `"Indonesia|English"` dan bisa ditampilkan dalam Indonesia, English, atau dua bahasa lewat pilihan di beranda.

## Alur Penyusup
Keterangan peran → atur pemain, jumlah penyusup dan Mr. White (bebas, 0 boleh; warga minimal 2), hitung mundur → kartu rahasia (tarik ke atas) → tiap babak kursi diacak → giliran ciri-ciri → voting (ketuk kursi lalu eliminasi, atau *Semua pilih skip*) → poin dan *Lanjut main*. Poin: warga menang +2, penyusup selamat +4, Mr. White selamat +3 atau tebakan benar +6.

Setiap game menampilkan layar keterangan saat dibuka. Isi lewat `intro: {pills, roles, notesTitle, notes}` di `UP.reg`; tanpa `intro`, layar memakai daftar `how`.

## Menjalankan
```bash
npx serve .        # atau: python3 -m http.server
npm i && npm test  # uji alur semua game (jsdom)
```

## Deploy ke Vercel
1. Push folder ini ke GitHub.
2. Di Vercel: **Add New → Project**, pilih repo. Framework: *Other*. Tanpa build command, output directory dikosongkan (root).

## Menambah game baru
1. Buat `js/games/nama-game.js` dan daftarkan dengan `UP.reg({ id, name, tagline, emoji, cat, players, how:[...], mount(root, api){...} })`.
2. Tambahkan `<script src="js/games/nama-game.js">` di `index.html` sebelum `js/app.js`.
3. Kategori beranda ada di `js/app.js` (`CATS`).

`api` menyediakan `save/load/clear` (progres per game, otomatis tersimpan), `view(html)`, `on({aksi: fn})` untuk tombol `data-a="aksi"`, dan `pl()` untuk komponen daftar pemain. Timer lewat `UP.timer / UP.interval / UP.later` dibersihkan otomatis saat pindah halaman, jadi game lain tidak terganggu.

## Catatan konten
Bank kata ditulis sendiri (ID + EN), bukan disalin dari aplikasi referensi. Bank kata Heads Up/Guess Up, Picoboom, dan Undercover diunduh dari server aplikasi masing-masing, bukan tertanam di APK, sehingga tidak dapat diakses. Tambah atau ubah konten langsung di tiap file game.
