# UnpicHe — Redesign Visual (CSS-only)

Tanggal: 2026-11-16
Tujuan: Hilangkan kesan "norak / ai slop" pada tampilan, bawa eksekusi setenar Picoboom (referensi yang kamu upload), **tanpa menyentuh logika game**.

## Bukti "hanya tampilan"

- `git diff` menunjukkan **hanya `css/style.css` berubah** (139 insert, 152 delete).
- **Semua file JS utuh**: `js/core.js`, `js/app.js`, `js/games/*.js` (6 game), `tests/smoke.js` — zero perubahan.
- Lihat `STYLE-DIFF.patch` untuk review baris-per-baris.

## Oracle verifikasi (bukan jsdom)

Smoke test jsdom-mu punya limitasi pre-existing (jsdom v24 tidak mengeksekusi `onpointer*` via `dispatchEvent`, plus asumsi state-resume), jadi tidak bisa jadi orakel hijau. Sebagai gantinya:

1. **Playwright Chromium (browser asli)**: mainkan Penyusup end-to-end — home → intro → setup → drag-to-reveal (pointer events asli) → kursi acak → clue → vote → eliminasi → finish. **Lolos sampai layar akhir dengan poin, zero page/console error.** Logika game terbukti utuh.
2. **VLM audit iteratif** (modelku tidak terima gambar langsung, jadi pakai z-ai vision):
   - Home: v1 7/10 → v2 7.5 → **v3 8.5/10 "ship-ready"**.
   - Setup Penyusup: "Clean Picoboom-like".
   - Stage Bom: "Picoboom-clean".

## Yang diubah (di `css/style.css`)

| Area | Sebelum | Sesudah |
|---|---|---|
| Background | `#07070b` hitam pekat | `#0d0d12` dark matte |
| Panel/kartu | `#17171f` + drop shadow tebal | `#202028` flat, no shadow |
| Tombol `.btn` | 3D skeuomorfik (`0 5px 0` bottom shadow) | **flat pill**, press = scale+brightness |
| Stage kartu main | `inset 0 0 0 2px` translucent + shadow | **border putih solid 4px**, flat |
| Stepper −/+ | kotak rounded-md | **bundar** (radius 50%) |
| Judul stiker `.t1/.t2` | 8-direction text-shadow (fuzzy halo) | **`-webkit-text-stroke` 3px + `paint-order: stroke fill`** (crisp) |
| Tile beranda | gradient + `inset 2px` white + shadow + sunburst conic | **flat solid `--g1`**, no border/shadow/sunburst |
| Hero beranda | sunburst conic + emoji 8rem ngambang (`float`) | gradient bersih + emoji statik (no animation) |
| Emoji di tile/hero | `filter: drop-shadow` (baca "PNG search") | flat, no drop-shadow |
| Phone frame desktop | bezel 10–11px tebal | bezel 6–7px tipis |
| Warna per game | neon penuh (`#ff1f3d`, `#a63cff`...) | dituning saturasi Picoboom (`#e5231b`, `#a23be8`...) |
| Animasi | ramai (float, tick ±6°, pop 1.15x) | tenang (tick ±4°, pop 1.1x, durasi lebih singkat) |

## Yang TIDAK diubah

- Logika game, state machine, router, localStorage, timer/cleanup, i18n `"ID|EN"`, struktur `intro`/`how`, bank kata, teks result.
- Struktur markup HTML (class name dipertahankan — itu sebabnya diff bersih).
- Emoji dekoratif di teks result (🎉😈🤯🏆 dll) — **ditahan sebagai follow-up** agar pass ini CSS-only. Bilang saja kalau mau aku trim di pass berikutnya.

## Cara coba

```bash
cd download/unpiche-redesign
npx serve .          # atau python3 -m http.server
# buka di HP / Chrome mobile viewport (430px)
```

## Saran pass berikutnya (kalau mau lanjut)

1. **Trim emoji dekoratif** di teks result/winner (🎉😈🤯) — "emoji fungsional aja".
2. **Content pass**: ganti ~10 pasangan brand-vs-brand Penyusup (Coca Cola/Pepsi, Gojek/Grab, dst) jadi pasangan bertetangga konsep; pendekkan teks intro/role; naikkan kesulitan prompt Bom.
3. **Maskot ilustrasi** (fork a): generate 6 maskot flat vector kohesif via image-generation, gantikan emoji — paling dekat ke Picoboom.
4. Hero banner: transisi tepi lebih soft (VLM nitpick, 8.5→9).
