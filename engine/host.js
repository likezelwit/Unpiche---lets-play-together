// lib/host.js — Mesin Host: pengganti server.js. Berjalan di browser PEMBUAT ROOM (host).
// Host menjalankan state machine + logika game, lalu menulis tampilan per-pemain lewat `transport`.
// Mesin ini tidak tahu apa-apa soal Firebase: semua I/O lewat objek `transport` (mudah diuji).
//
// transport = {
//   tulisMeta(patch)        // tulis ke rooms/KODE/meta
//   tulisSkor(peta)         // { idPemain: skor }
//   tulisState(peta)        // { idPemain: stringJSON | null }  (tampilan game khusus tiap pemain; null = hapus)
//   hapusPemain(ids)        // hapus node pemain yang sudah putus (saat kembali ke lobi)
// }
import GAME from './games/index.js';
import { buatTimer, FAKTOR, MAKS_RONDE, MIN_DURASI_DETIK, MAKS_DURASI_DETIK, sahkanDurasi, sahkanRonde } from './util.js';
import { ambilKonten } from './konten.js';

export const DURASI_HITUNG_MUNDUR = 3;
export const MAKS_PEMAIN = 20;
// Auto-kick: pemain yang keluar app/terputus > BATAS ini akan dikeluarkan otomatis.
// Host lebih cepat (45 dtk) supaya permainan tak macet lama tanpa host.
export const BATAS_AFK_MS = 60_000;        // 1 menit untuk pemain biasa
export const BATAS_AFK_HOST_MS = 45_000;   // 45 detik untuk host
export const BATAS_SEMUA_PUTUS_MS = 10_000; // 10 detik semua pemain terputus -> hapus lobby

// State machine: LOBI -> HITUNG_MUNDUR -> BERMAIN -> HASIL -> LOBI
const TRANSISI = {
  LOBI: ['HITUNG_MUNDUR'],
  HITUNG_MUNDUR: ['BERMAIN', 'LOBI'],
  BERMAIN: ['HASIL', 'LOBI'],
  HASIL: ['LOBI', 'HITUNG_MUNDUR'],
};

export function pengaturanBawaan(idMode) {
  const meta = GAME.ambil(idMode) || GAME.ambil('penyusup');
  return { ronde: 3, durasi: 60, ...meta.bawaan };
}

export class MesinHost {
  /**
   * @param {object} p
   * @param {string} p.kode
   * @param {string} p.idHost
   * @param {object} p.transport
   * @param {() => number} [p.waktuServer] jam acuan yang sama untuk semua perangkat
   * @param {{mode?:string,pengaturan?:object,status?:string,hasil?:object|null}} [p.awal] dipakai saat host berganti
   */
  constructor({ kode, idHost, transport, waktuServer = Date.now, awal = {} }) {
    this.t = transport;
    this.waktu = waktuServer;
    const metaAwal = GAME.ambil(awal.mode);
    const mode = awal.mode === 'hangout' ? 'hangout' : (metaAwal && !metaAwal.bukanOnline ? awal.mode : 'hangout');
    this.room = {
      kode, idHost, mode,
      status: awal.status || 'LOBI',
      hasil: awal.hasil || null,
      pengaturan: mode === 'hangout' ? { ronde: 3, durasi: 60, ...(awal.pengaturan || {}) } : { ...pengaturanBawaan(mode), ...(awal.pengaturan || {}) },
      pemain: [],
    };
    // Restore poin lobby kumulatif (lintas game) bila host baru mengambil alih.
    let total = {};
    try { if (awal.poinLobby && typeof awal.poinLobby === 'string') total = JSON.parse(awal.poinLobby) || {}; } catch {}
    this.rt = null;            // { meta, instance, ctx } game yang sedang jalan
    this.hitung = null;        // interval hitung mundur
    this.menungguKirim = false;
    this.stateTerakhir = new Map(); // id -> json terakhir (tanpa _t) agar tidak menulis ulang yang sama
    this.skorTerakhir = '';
    this.total = total;         // poin kumulatif lintas permainan (tersimpan di lobby, tak hilang saat ganti game)
    this.semuaPutusSejak = null;
    this.mati = false;
  }

  // ───────────── Sinkron dengan Firebase ─────────────
  /** daftar = [{ id, nama, avatar, siap, terhubung, urut }] dari Firebase. Objek pemain dipertahankan (referensi stabil). */
  perbaruiPemain(daftar) {
    const urut = [...daftar].sort((a, b) => (a.urut || 0) - (b.urut || 0) || (a.id < b.id ? -1 : 1));
    const lama = new Map(this.room.pemain.map((p) => [p.id, p]));
    const sekarang = Date.now();
    let berubahKoneksi = urut.length !== this.room.pemain.length;
    this.room.pemain = urut.map((d) => {
      const prev = lama.get(d.id);
      const p = prev || { id: d.id, skor: 0, afkSejak: null };
      p.nama = d.nama; p.avatar = d.avatar; p.siap = Boolean(d.siap); p.penonton = Boolean(d.penonton);
      const baruTerhubung = Boolean(d.terhubung);
      if (!prev || prev.terhubung !== baruTerhubung) berubahKoneksi = true;
      // Catat kapan pemain mulai AFK (terputus). Dipakai oleh cekAFK().
      if (baruTerhubung) p.afkSejak = null;
      else if (p.afkSejak === null) p.afkSejak = sekarang;
      p.terhubung = baruTerhubung;
      return p;
    });
    const adaTerhubung = this.room.pemain.some((p) => p.terhubung);
    if (this.room.pemain.length > 0 && !adaTerhubung) {
      if (this.semuaPutusSejak === null) this.semuaPutusSejak = sekarang;
    } else {
      this.semuaPutusSejak = null;
    }
    if (this.room.status === 'BERMAIN' && this.rt) {
      if (berubahKoneksi) {
        try { this.rt.instance?.onPemainBerubah?.(); } catch (e) { console.error('Galat onPemainBerubah:', this.rt.meta?.id, e); }
      }
      this.jadwalKirim();
    }
  }

  /** Cek AFK: kembalikan daftar id yang sudah AFK melebihi batas. Host lebih cepat. */
  cekAFK() {
    const sekarang = Date.now();
    const keluar = [];
    for (const p of this.room.pemain) {
      if (p.afkSejak == null) continue;
      const batas = p.id === this.room.idHost ? BATAS_AFK_HOST_MS : BATAS_AFK_MS;
      if (sekarang - p.afkSejak >= batas) keluar.push(p.id);
    }
    return keluar;
  }

  /** Benar bila SELURUH pemain berstatus terputus selama >= 10 detik. */
  harusHapusKosong() {
    if (this.mati || this.semuaPutusSejak === null) return false;
    return Date.now() - this.semuaPutusSejak >= BATAS_SEMUA_PUTUS_MS;
  }

  /** Simpan poin lobby (kumulatif lintas game) ke Firebase lewat transport.tulisMeta. */
  simpanTotal() {
    if (this.mati) return;
    try { this.t.tulisMeta({ poinLobby: JSON.stringify(this.total) }); } catch {}
  }

  // ───────────── Tampilan ─────────────
  papanSkor() {
    return [...this.room.pemain]
      .filter((p) => !p.penonton)
      .map((p) => ({ id: p.id, nama: p.nama, avatar: p.avatar, skor: p.skor, terhubung: p.terhubung }))
      .sort((a, b) => b.skor - a.skor);
  }

  siarkanMeta(ekstra = {}) {
    const r = this.room;
    this.t.tulisMeta({
      idHost: r.idHost, mode: r.mode, status: r.status, pengaturan: r.pengaturan,
      hasil: r.hasil ? JSON.stringify(r.hasil) : null,
      // Selalu sertakan poin lobby supaya tetap sinkron walau ganti game / host berganti.
      poinLobby: JSON.stringify(this.total || {}),
      ...ekstra,
    });
  }

  /** Hapus tampilan game lama di semua pemain supaya tidak ada layar basi saat game baru dimulai. */
  bersihState() {
    const peta = {};
    this.room.pemain.forEach((p) => { peta[p.id] = null; });
    this.stateTerakhir.clear();
    if (Object.keys(peta).length) this.t.tulisState(peta);
  }

  galat(pesan) { this.t.tulisMeta({ galat: { pesan, t: Date.now() } }); }

  pindahStatus(baru) {
    if (!TRANSISI[this.room.status]?.includes(baru)) throw new Error(`Transisi tidak valid: ${this.room.status} -> ${baru}`);
    this.room.status = baru;
  }

  // Tulis skor + tampilan tiap pemain. Digabung per tick supaya banyak sinkron() = satu tulisan.
  jadwalKirim() {
    if (this.menungguKirim || this.mati) return;
    this.menungguKirim = true;
    setTimeout(() => { this.menungguKirim = false; this.kirimSekarang(); }, 0);
  }

  kirimSekarang() {
    if (this.mati) return;
    const peta = {};
    this.room.pemain.forEach((p) => { peta[p.id] = p.skor; });
    const skorJson = JSON.stringify(peta);
    if (skorJson !== this.skorTerakhir) { this.skorTerakhir = skorJson; this.t.tulisSkor(peta); }

    if (!this.rt?.instance || this.room.status !== 'BERMAIN') return;
    const papan = this.papanSkor();
    const batch = {};
    for (const p of this.room.pemain) {
      let tampilan;
      try { tampilan = this.rt.instance.lihat(p.id); } catch (e) { console.error('Galat lihat():', this.rt.meta.id, e); continue; }
      const json = JSON.stringify({ jenis: this.rt.meta.id, ...tampilan, papanSkor: papan, penonton: Boolean(p.penonton) });
      if (this.stateTerakhir.get(p.id) === json) continue;
      this.stateTerakhir.set(p.id, json);
      // `_t` = jam server saat dibuat; klien memakainya untuk mengoreksi sisaMs bila state dibaca belakangan
      batch[p.id] = json.slice(0, -1) + `,"_t":${this.waktu()}}`;
    }
    if (Object.keys(batch).length) this.t.tulisState(batch);
  }

  // ───────────── Aksi host di lobi ─────────────
  pilihMode(mode) {
    if (this.room.status !== 'LOBI') return;
    if (mode === 'hangout') {
      this.room.mode = 'hangout';
      this.room.pengaturan = { ronde: 3, durasi: 60 };
      this.siarkanMeta();
      return;
    }
    const m = GAME.ambil(mode);
    if (!m || m.bukanOnline) return;
    this.room.mode = mode;
    this.room.pengaturan = pengaturanBawaan(mode);
    this.siarkanMeta();
  }

  ubahPengaturan(kunci, nilai) {
    if (this.room.status !== 'LOBI') return;
    const gameMeta = GAME.ambil(this.room.mode);
    if (!gameMeta) return;
    if (kunci === 'kataKustom') {
      if (!Array.isArray(nilai)) return;
      const bersih = nilai
        .slice(0, 25)
        .map((v) => String(v ?? '').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 90))
        .filter(Boolean);
      this.room.pengaturan.kataKustom = bersih;
      this.simpanTotal();
      this.siarkanMeta();
      return;
    }
    const opsi = gameMeta.opsi[kunci];
    let sah;
    if (Array.isArray(opsi)) {
      sah = opsi.includes(nilai);
    } else if (typeof opsi === 'boolean') {
      sah = typeof nilai === 'boolean';
    } else if (opsi && typeof opsi === 'object') {
      // Stepper angka: clamp ke [min, maks] dan ke batas universal (ronde maks 10, durasi 10–180 dtk).
      let n = Number.isInteger(nilai) ? nilai : Math.round(Number(nilai));
      if (!Number.isFinite(n)) return;
      const min = Math.max(opsi.min ?? 0, kunci === 'ronde' ? 1 : 0);
      let maks = opsi.maks ?? 99;
      if (kunci === 'ronde') maks = Math.min(maks, MAKS_RONDE);
      // durasi* boleh ditambah bebas selama dalam [10, 180]
      if (kunci === 'durasi' || kunci.startsWith('durasi')) {
        n = sahkanDurasi(n);
        maks = Math.min(opsi.maks ?? MAKS_DURASI_DETIK, MAKS_DURASI_DETIK);
      }
      sah = n >= min && n <= maks;
      nilai = Math.max(min, Math.min(maks, n));
    } else sah = false;
    if (!sah) return;
    this.room.pengaturan[kunci] = nilai;
    // Simpan poin lobby per-uid supaya tak hilang saat ganti game.
    this.simpanTotal();
    this.siarkanMeta();
  }

  /** Host memulai: LOBI -> HITUNG_MUNDUR -> BERMAIN. Mengembalikan { ok, pesan }. */
  mulai() {
    const r = this.room;
    if (r.status !== 'LOBI' && r.status !== 'HASIL') return { ok: false, pesan: 'Permainan sudah berjalan.' };
    if (r.mode === 'hangout') return { ok: false, pesan: 'Tambahkan game terlebih dahulu sebelum memulai.' };
    const meta = GAME.ambil(r.mode);
    if (!meta || meta.bukanOnline) return { ok: false, pesan: 'Mode game tidak tersedia di mode online.' };
    const aktif = r.pemain.filter((p) => p.terhubung && !p.penonton);
    if (aktif.length < meta.minPemain) return { ok: false, pesan: `${meta.nama} butuh minimal ${meta.minPemain} pemain.` };
    if (meta.maksPemain && aktif.length > meta.maksPemain) return { ok: false, pesan: `${meta.nama} maksimal ${meta.maksPemain} pemain.` };
    if (!aktif.every((p) => p.siap || p.id === r.idHost)) return { ok: false, pesan: 'Masih ada yang belum siap.' };
    const masalah = meta.validasi?.(r.pengaturan, aktif.length);
    if (masalah) return { ok: false, pesan: masalah };

    this.pindahStatus('HITUNG_MUNDUR');
    let sisa = DURASI_HITUNG_MUNDUR;
    this.siarkanMeta({ hitung: sisa });
    clearInterval(this.hitung);
    this.hitung = setInterval(() => {
      if (this.mati) return clearInterval(this.hitung);
      this.t.tulisMeta({ hitung: sisa });
      if (sisa-- > 0) return;
      clearInterval(this.hitung);
      this.jalankanGame().catch((e) => console.error('Galat jalankanGame:', e));
    }, 1000 * FAKTOR);
    return { ok: true };
  }

  // Konteks yang diberikan ke setiap game — satu-satunya pintu game ke dunia luar
  buatCtx() {
    const room = this.room;
    return {
      ...buatTimer(),
      kode: room.kode,
      pengaturan: { ...room.pengaturan },
      registri: () => GAME.semua(),
      pemain: () => room.pemain.filter((p) => !p.penonton),
      aktif: () => room.pemain.filter((p) => p.terhubung && !p.penonton),
      terhubung: (id) => Boolean(room.pemain.find((p) => p.id === id)?.terhubung),
      nama: (id) => room.pemain.find((p) => p.id === id)?.nama ?? '—',
      skor: (id) => room.pemain.find((p) => p.id === id)?.skor ?? 0,
      tambahSkor: (id, n) => { const p = room.pemain.find((x) => x.id === id); if (p) p.skor += n; },
      konten: (jenis, jumlah, opsi) => ambilKonten(jenis, jumlah, opsi),
      sinkron: () => this.jadwalKirim(),
      selesai: () => this.selesaiGame(),
    };
  }

  async jalankanGame() {
    const r = this.room;
    const meta = GAME.ambil(r.mode);
    r.pemain.forEach((p) => { p.skor = 0; });
    r.hasil = null;
    this.skorTerakhir = '';
    this.bersihState();
    const rt = { meta, instance: null, ctx: null };
    rt.ctx = this.buatCtx();
    this.rt = rt;
    this.pindahStatus('BERMAIN');
    this.siarkanMeta({ hitung: null });
    try {
      rt.instance = meta.buat(rt.ctx);
      await rt.instance.mulai();
      rt.ctx.sinkron();
    } catch (e) {
      console.error('Galat memulai game:', meta.id, e);
      this.galat('Gagal memulai permainan. Coba lagi.');
      this.kembaliKeLobi();
    }
  }

  selesaiGame() {
    const rt = this.rt;
    const r = this.room;
    if (!rt || r.status !== 'BERMAIN') return;
    rt.ctx.bersihTimer();
    this.rt = null;
    r.pemain.forEach((p) => { this.total[p.id] = (this.total[p.id] || 0) + p.skor; });
    const papan = this.papanSkor().map((p) => ({ ...p, total: this.total[p.id] || 0 }));
    r.hasil = { mode: r.mode, papanSkor: papan, ringkasan: rt.instance?.ringkasan?.() ?? null };
    this.pindahStatus('HASIL');
    this.kirimSekarang(); // pastikan skor terakhir tertulis sebelum layar hasil
    this.simpanTotal();    // simpan poin lobby kumulatif ke Firebase
    this.siarkanMeta();
  }

  /** Reset poin kumulatif (host). */
  resetTotal() { this.total = {}; }

  /** Host menekan "kembali ke lobi" (atau game gagal / host berganti). */
  kembaliKeLobi() {
    const r = this.room;
    this.rt?.ctx.bersihTimer();
    this.rt = null;
    clearInterval(this.hitung);
    // Hapus pemain yang sudah AFK / putus koneksi.
    const pergi = r.pemain.filter((p) => !p.terhubung).map((p) => p.id);
    r.pemain = r.pemain.filter((p) => p.terhubung);
    // Reset flag penonton saat kembali ke lobi
    r.pemain.forEach((p) => { p.penonton = false; });
    if (pergi.length) this.t.hapusPemain(pergi);
    if (r.status !== 'LOBI') this.pindahStatus('LOBI');
    r.hasil = null;
    this.bersihState();
    this.simpanTotal();
    this.siarkanMeta({ hitung: null });
    // Bila tak ada siapa-siapa lagi (termasuk host), hapus room dari Firebase.
    if (r.pemain.length === 0) this.hapusRoom();
  }

  /** Hapus room dari Firebase (semua node: meta, pemain, skor, state, aksi, chat). */
  hapusRoom() {
    if (this.mati) return;
    try { this.t.tulisMeta(null); this.t.tulisSkor(null); this.t.tulisState({}); this.t.hapusPemain?.(this.room.pemain.map((p) => p.id)); } catch {}
  }

  /** Aksi pemain dalam game; game memvalidasi sendiri. */
  async aksi(idPemain, aksi, data) {
    const rt = this.rt;
    if (!rt?.instance || this.room.status !== 'BERMAIN' || typeof aksi !== 'string') return;
    const p = this.room.pemain.find((x) => x.id === idPemain);
    if (!p || p.penonton) return;
    try {
      await rt.instance.tangani(idPemain, aksi, data && typeof data === 'object' ? data : {});
      rt.ctx.sinkron();
    } catch (e) { console.error('Galat tangani():', rt.meta.id, aksi, e); }
  }

  /** Dipanggil saat tidak lagi menjadi host / room ditutup. */
  hancurkan() {
    this.mati = true;
    this.rt?.ctx.bersihTimer();
    this.rt = null;
    clearInterval(this.hitung);
  }
}
