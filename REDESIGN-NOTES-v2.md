# UnpicHe v2 — Game + Logic + System + Sound

Build: 2026-11-16. Rombak menyeluruh dari v1 (CSS-only) menjadi v2: **audio engine, settings, stats, confetti, timer ring, konten 3x, PWA** — tanpa merusak logika game yang sudah jalan.

## Apa baru di v2

### 🔊 Audio Engine (`js/audio.js`) — *suara dijamin ada*
Web Audio API murni (synthesized, **tanpa file eksternal** — zip tetap kecil, jalan offline).
- **SFX bank** (16 efek): click, back, start, reveal (kartu flip), correct, wrong, pass, vote, tick, countbeep, countgo, boom, penalty, win (fanfare), lose, confetti sparkle.
- **Musik latar chiptune**: bass + lead loop 8-step, scheduler lookahead (tidak drift).
- **Resume-on-gesture**: AudioContext di-resume saat tap/key pertama (kebijakan autoplay browser).
- **Master gain + mute terpisah** untuk SFX vs musik.
- Hook global: setiap tap elemen interaktif bunyi `click`/`back`/`start` di fase capture (seketika). Game panggil `UP.sfx('nama')` di momen kunci (reveal, correct, boom, win, dll).
- Aman di env tanpa AudioContext (jsdom): flag `tried` agar tidak throw berulang, semua sfx no-op bersih.

### 📊 Stats (`js/stats.js`)
- `UP.stats.record(gameId, {winners})` dipanggil di layar menang tiap game.
- Catat: total main, pemenang terbanyak, game termainkan.
- **Tampil di beranda**: stat-strip ("🎲 12 main · 🏆 Top: Budi (3)") + badge "Nx" di pojok kiri tile yang sudah dimainkan.
- Modal statistik lengkap (⚙️ → Lihat) + reset.

### 🎉 Confetti (`js/confetti.js`)
- Ledakan kertas warna-warni (canvas, 140 partikel, fisika gravitasi, campur rect+circle).
- Muncul di **layar menang** semua game (Penyusup, Tebak, Sebut 3, Tabu). Bom endless jadi tanpa confetti.
- Hormati `prefers-reduced-motion` (skip). Guard `getContext` null (aman tanpa canvas).

### ⏱️ Timer Ring (SVG circular progress)
- `UP.ringHTML(id, label)` + `UP.ringUpdate(id, frac)` di core.js.
- Ganti bar linear jadi **lingkaran menyusut** di game bertimer: Penyusup (clue), Tebak Kepala, Sebut 3, Tabu.
- Bom tetap tanpa timer terlihat (waktu ledakan rahasia — bagian dari game).

### ⚙️ Settings v2 (`js/app.js`)
Panel ⚙️ diperluas: Bahasa konten (ID/EN/Dua), **Efek suara**, **Musik latar**, **Getaran**, Lihat statistik. Semua persist ke localStorage. Toggle musik langsung fade-in/out.

### 🎮 Konten 3x
- **Penyusup**: +30 pasangan kata (konsep bertetangga: Sarapan/Makan Malam, Sendok/Garpu, Pintu/Jendela…).
- **Bom Estafet**: +6 prompt per paket + **paket baru Olahraga** (sekarang 4 paket).
- **Tebak Kepala**: +kategori **Sains & Alam** (sekarang 10 kategori, ~200 kata).
- **Sebut 3**: +20 kartu tantangan.
- **Tabu**: +12 kartu dengan kata terlarang.
- **Jujur/Tantangan**: +5 kartu per level per tipe (Santai/Seru/Berani, Jujur & Tantangan).

### 📱 PWA
- `manifest.json`: name, theme `#0d0d12`, standalone, portrait, icon maskable.
- `theme-color` + apple-touch-icon di `index.html`.

## Struktur file

```
unpiche-v2/
├ index.html              (+ manifest link, theme-color, script audio/stats/confetti)
├ manifest.json           (baru)
├ css/style.css           (v1 redesign + section 15 v2: ring, settings, stats, badges)
├ js/
│  ├ core.js              (+ ringHTML/ringUpdate, suara ketukan global, modal sfx)
│  ├ audio.js             (BARU — audio engine)
│  ├ stats.js             (BARU — stats system)
│  ├ confetti.js          (BARU — confetti)
│  ├ app.js               (settings v2 + stats strip + played badge)
│  └ games/*.js           (6 game: sfx + ring + confetti + stats + konten)
├ assets/favicon.svg
├ tests/smoke.js          (+ load audio/stats/confetti)
├ package.json, vercel.json, README.md
└ screenshots/            (hasil render v2)
```

## Verifikasi

- **Syntax**: semua 11 file JS lolos `node --check`.
- **Smoke test jsdom**: app boot, 6 tile, i18n, intro, setup jalan; kode v2 no-op bersih (zero error baru). Gagal di titik pre-existing yang sama (jsdom tidak eksekusi `onpointer*` + bug `data-s` di helper test) — bukan regresi v2.
- **Playwright Chrome asli** (orakel utama):
  - Home 6 tile ✓
  - Settings: toggle musik true→false, **persist localStorage** ✓
  - Penyusup **end-to-end** (drag reveal → kursi → clue → vote → elim → finish): **confetti canvas muncul** ✓
  - Home setelah main: **stat-strip "🎲 1 main 🏆 Pemain 1 (1)"** + **badge played** ✓
  - Sebut 3 & Tabu: **ring SVG render** ✓
  - **Zero console/page error** ✓
- **VLM audit**: Home 8.5/10, Ring timer 8.5/10 (premium feel), Confetti win 7.5/10.

## Cara coba

```bash
cd unpiche-v2
npx serve .        # atau python3 -m http.server
# buka di HP / Chrome mobile (430px). Tap apa saja → suara + musik mulai (butuh gesture).
# ⚙️ di pojok kanan atas → pengaturan (suara/musik/getar/bahasa/statistik).
```

⚠️ **Catatan suara**: engine jalan di browser asli (headless Chrome tidak keluar suara fisik, tapi AudioContext terbentuk & tanpa error). Di HP/desktop dengan sound on, SFX + musik akan terdengar setelah tap pertama.

## Saran lanjutan (kalau mau)
1. Win headline: tambah glow/scale-in (VLM 7.5 → 8.5).
2. Ring: pulse merah saat <5s (urgency) untuk Sebut 3/Tabu/Tebak.
3. Maskot ilustrasi kohesif (ganti emoji) via image-generation.
4. Service worker offline penuh (saat ini manifest saja).
