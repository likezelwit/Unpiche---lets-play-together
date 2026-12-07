// test/security.mjs — Verifikasi keamanan UnpicHe:
// 1. Audit struktural & simulasi evaluasi rule Firebase RTDB (positif & negatif)
// 2. Uji validasi input, path traversal & pencegahan XSS (data:image/svg+xml, javascript:, ctrl chars)
// 3. Verifikasi HTTP Security Headers di next.config.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import nextConfig from '../next.config.mjs';
import { bersihTeks, fotoDataUrlSah, kodeRoomSah, normalisasiKode, uidSah } from '../lib/validasi.js';

const ROOT_DIR = process.cwd();
const rulesJson = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'database.rules.json'), 'utf8'));

let lulus = 0;
let gagal = 0;

function tes(nama, fn) {
  try {
    fn();
    lulus++;
    console.log(`✅ ${nama}`);
  } catch (err) {
    gagal++;
    console.error(`❌ ${nama}: ${err.message}`);
  }
}

async function tesAsync(nama, fn) {
  try {
    await fn();
    lulus++;
    console.log(`✅ ${nama}`);
  } catch (err) {
    gagal++;
    console.error(`❌ ${nama}: ${err.message}`);
  }
}

/* ───────────── 1. Mini Evaluator Ekspresi Rules RTDB ───────────── */
function buatSnapshot(rootObj, segs) {
  const getAt = (s) => {
    let cur = rootObj;
    for (const k of s) {
      if (cur == null || typeof cur !== 'object') return undefined;
      cur = cur[k];
    }
    return cur;
  };
  const node = (s) => {
    const val = getAt(s);
    return {
      val: () => (val === undefined ? null : val),
      exists: () => val !== undefined && val !== null,
      isString: () => typeof val === 'string',
      isNumber: () => typeof val === 'number',
      isBoolean: () => typeof val === 'boolean',
      hasChildren: (keys) => {
        if (val == null || typeof val !== 'object') return false;
        const owned = Object.keys(val).filter((k) => val[k] !== null && val[k] !== undefined);
        if (!keys) return owned.length > 0;
        return keys.every((k) => val[k] !== undefined && val[k] !== null);
      },
      child: (rel) => node([...s, ...String(rel).split('/').filter(Boolean)]),
      parent: () => node(s.slice(0, -1)),
    };
  };
  return node(segs);
}

function setAtPath(obj, segs, val) {
  const clone = structuredClone(obj);
  if (segs.length === 0) return val;
  let cur = clone;
  for (let i = 0; i < segs.length - 1; i++) {
    const k = segs[i];
    if (cur[k] == null || typeof cur[k] !== 'object') cur[k] = {};
    cur = cur[k];
  }
  const last = segs[segs.length - 1];
  if (val === null || val === undefined) delete cur[last];
  else cur[last] = val;
  return clone;
}

function cocokRuleNode(schemaNode, segs) {
  // Kembalikan rantai [{ node, vars }] dari root ke target
  const chain = [{ node: schemaNode, vars: {}, segs: [] }];
  let cur = schemaNode;
  let vars = {};
  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i];
    if (cur[seg] && !seg.startsWith('.')) {
      cur = cur[seg];
    } else {
      const wild = Object.keys(cur).find((k) => k.startsWith('$'));
      if (!wild) return { chain, exact: false };
      vars = { ...vars, [wild]: seg };
      cur = cur[wild];
    }
    chain.push({ node: cur, vars, segs: segs.slice(0, i + 1) });
  }
  return { chain, exact: true };
}

function evalExpr(expr, ctx) {
  if (typeof expr === 'boolean') return expr;
  const scope = {
    auth: ctx.auth,
    root: ctx.rootSnap,
    data: ctx.dataSnap,
    newData: ctx.newDataSnap,
    now: Date.now(),
    ...ctx.vars,
  };
  // String.prototype.length already works natively
  return Boolean(vm.runInNewContext(`(${expr})`, scope));
}

function cekBaca(dbRoot, auth, pathStr) {
  const segs = pathStr.split('/').filter(Boolean);
  const { chain } = cocokRuleNode(rulesJson.rules, segs);
  const rootSnap = buatSnapshot(dbRoot, []);
  for (const item of chain) {
    if (item.node['.read'] !== undefined) {
      const dataSnap = buatSnapshot(dbRoot, item.segs);
      const ok = evalExpr(item.node['.read'], { auth, rootSnap, dataSnap, newDataSnap: dataSnap, vars: item.vars });
      if (ok) return true;
    }
  }
  return false;
}

function cekTulis(dbRoot, auth, pathStr, value) {
  const segs = pathStr.split('/').filter(Boolean);
  const { chain } = cocokRuleNode(rulesJson.rules, segs);
  const newDb = setAtPath(dbRoot, segs, value);
  const rootSnap = buatSnapshot(dbRoot, []);
  let granted = false;
  for (const item of chain) {
    if (item.node['.write'] !== undefined) {
      const dataSnap = buatSnapshot(dbRoot, item.segs);
      const newDataSnap = buatSnapshot(newDb, item.segs);
      if (evalExpr(item.node['.write'], { auth, rootSnap, dataSnap, newDataSnap, vars: item.vars })) {
        granted = true;
        break;
      }
    }
  }
  if (!granted) return { ok: false, alasan: 'write-denied' };

  // Validasi semua .validate pada node terpengaruh saat newData != null
  if (value !== null && value !== undefined) {
    for (const item of chain) {
      if (item.node['.validate'] !== undefined) {
        const dataSnap = buatSnapshot(dbRoot, item.segs);
        const newDataSnap = buatSnapshot(newDb, item.segs);
        if (newDataSnap.exists()) {
          const valid = evalExpr(item.node['.validate'], { auth, rootSnap, dataSnap, newDataSnap, vars: item.vars });
          if (!valid) return { ok: false, alasan: `validate-failed at ${item.segs.join('/')}` };
        }
      }
    }
    // Juga cek sub-validasi bila menulis objek
    if (typeof value === 'object') {
      const leaf = chain[chain.length - 1];
      for (const [k, v] of Object.entries(value)) {
        if (v === null || v === undefined) continue;
        const childRes = cekValidasiAnak(dbRoot, newDb, auth, [...segs, k], leaf.node, leaf.vars);
        if (!childRes.ok) return childRes;
      }
    }
  }
  return { ok: true };
}

function cekValidasiAnak(dbRoot, newDb, auth, segs, parentSchema, parentVars) {
  const k = segs[segs.length - 1];
  let childSchema = parentSchema[k];
  let vars = parentVars;
  if (!childSchema) {
    const wild = Object.keys(parentSchema).find((x) => x.startsWith('$'));
    if (!wild) return { ok: true };
    childSchema = parentSchema[wild];
    vars = { ...parentVars, [wild]: k };
  }
  const rootSnap = buatSnapshot(dbRoot, []);
  const dataSnap = buatSnapshot(dbRoot, segs);
  const newDataSnap = buatSnapshot(newDb, segs);
  if (childSchema['.validate'] !== undefined && newDataSnap.exists()) {
    const ok = evalExpr(childSchema['.validate'], { auth, rootSnap, dataSnap, newDataSnap, vars });
    if (!ok) return { ok: false, alasan: `validate-failed at ${segs.join('/')}` };
  }
  const val = newDataSnap.val();
  if (val && typeof val === 'object') {
    for (const ck of Object.keys(val)) {
      const sub = cekValidasiAnak(dbRoot, newDb, auth, [...segs, ck], childSchema, vars);
      if (!sub.ok) return sub;
    }
  }
  return { ok: true };
}

/* ───────────── Fixture DB Simulasi ───────────── */
const HOST_UID = 'uid_host_001';
const P2_UID = 'uid_pemain_002';
const OUTSIDER_UID = 'uid_penyerang_999';

const dbContoh = {
  roomsPublic: {
    ABCD5: {
      kode: 'ABCD5', mode: 'penyusup', status: 'LOBI',
      jumlahPemain: 2, maksPeserta: 5, izinkanMenonton: true, perluPersetujuanHost: false, dibuat: 1700000000000,
    },
  },
  rooms: {
    ABCD5: {
      meta: {
        idHost: HOST_UID, mode: 'penyusup', status: 'BERMAIN',
        pengaturan: { ronde: 3, durasi: 60 },
        maksPeserta: 5, jumlahPemain: 2, siapaBisaGabung: 'semua',
        izinkanMenonton: true, perluPersetujuanHost: false, dibuat: 1700000000000,
      },
      pemain: {
        [HOST_UID]: { nama: 'HostBudi', avatar: '😎', siap: true, penonton: false, sesi: { s1: true } },
        [P2_UID]: { nama: 'Siti', avatar: '🐱', siap: true, penonton: false, sesi: { s2: true } },
      },
      teman: { [P2_UID]: true },
      skor: { [HOST_UID]: 5, [P2_UID]: 3 },
      state: {
        [HOST_UID]: JSON.stringify({ peran: 'warga', kata: 'Nasi Goreng' }),
        [P2_UID]: JSON.stringify({ peran: 'penyusup', kata: null }),
      },
      rtc: {
        [P2_UID]: { sig1: { from: HOST_UID, type: 'description', t: 1700000001000 } },
      },
    },
    PRIV9: {
      meta: {
        idHost: HOST_UID, mode: 'penyusup', status: 'LOBI',
        pengaturan: { ronde: 3, durasi: 60 },
        maksPeserta: 4, jumlahPemain: 1, siapaBisaGabung: 'teman',
        izinkanMenonton: false, perluPersetujuanHost: true, dibuat: 1700000000000,
      },
      pemain: {
        [HOST_UID]: { nama: 'HostBudi', avatar: '😎', siap: true, penonton: false, sesi: { s1: true } },
      },
      teman: { [P2_UID]: true },
    },
  },
};

console.log('=== Audit Keamanan UnpicHe ===\n');

// Struktural RTDB Rules
tes('RTDB root & parent rooms/$kode tidak memberi akses baca/tulis bebas', () => {
  assert.equal(rulesJson.rules['.read'], false);
  assert.equal(rulesJson.rules['.write'], false);
  assert.equal(rulesJson.rules.rooms.$kode['.read'], undefined);
  assert.equal(rulesJson.rules.rooms.$kode['.write'], undefined);
  assert.equal(rulesJson.rules.rooms.$kode.rtc['.read'], undefined);
  assert.equal(rulesJson.rules.rooms.$kode.state['.read'], undefined);
  const rawRules = fs.readFileSync(path.join(ROOT_DIR, 'database.rules.json'), 'utf8');
  assert.equal(/![^=()\n]*\.val\(\)/.test(rawRules), false, 'RTDB rules tidak boleh memakai ! langsung pada .val()');
});

// Negative AuthZ tests
tes('Negatif: Pengguna tidak login (auth=null) ditolak membaca/menulis semua path', () => {
  assert.equal(cekBaca(dbContoh, null, 'roomsPublic'), false);
  assert.equal(cekBaca(dbContoh, null, 'rooms/ABCD5/meta'), false);
  assert.equal(cekBaca(dbContoh, null, `rooms/ABCD5/state/${HOST_UID}`), false);
  assert.equal(cekTulis(dbContoh, null, 'roomsPublic/XYZ1', {}).ok, false);
  assert.equal(cekTulis(dbContoh, null, 'masukan/m1', { id: 'm1', tipe: 'bug', bagian: 'UI', pesan: 'error test', t: 1 }).ok, false);
});

tes('Negatif: Pemain lain & orang luar tidak bisa mengintip state rahasia atau signaling RTC orang lain', () => {
  assert.equal(cekBaca(dbContoh, { uid: P2_UID }, `rooms/ABCD5/state/${HOST_UID}`), false);
  assert.equal(cekBaca(dbContoh, { uid: OUTSIDER_UID }, `rooms/ABCD5/state/${HOST_UID}`), false);
  assert.equal(cekBaca(dbContoh, { uid: HOST_UID }, `rooms/ABCD5/rtc/${P2_UID}`), false);
  assert.equal(cekBaca(dbContoh, { uid: OUTSIDER_UID }, `rooms/ABCD5/rtc/${P2_UID}`), false);
});

tes('Negatif: Non-anggota room tidak bisa membaca chat, pemain, skor, voice, reaksi, atau aksi', () => {
  for (const sub of ['pemain', 'chat', 'skor', 'voice', 'reaksi', 'aksi', 'menunggu', 'teman']) {
    assert.equal(cekBaca(dbContoh, { uid: OUTSIDER_UID }, `rooms/ABCD5/${sub}`), false, `seharusnya tolak ${sub}`);
  }
});

tes('Negatif: Non-host ditolak membaca aksi/menunggu & ditolak memanipulasi skor, meta, atau state', () => {
  assert.equal(cekBaca(dbContoh, { uid: P2_UID }, 'rooms/ABCD5/aksi'), false);
  assert.equal(cekBaca(dbContoh, { uid: P2_UID }, 'rooms/ABCD5/menunggu'), false);
  assert.equal(cekTulis(dbContoh, { uid: P2_UID }, `rooms/ABCD5/skor/${P2_UID}`, 999).ok, false);
  assert.equal(cekTulis(dbContoh, { uid: P2_UID }, 'rooms/ABCD5/meta/status', 'HASIL').ok, false);
  assert.equal(cekTulis(dbContoh, { uid: P2_UID }, `rooms/ABCD5/state/${HOST_UID}`, 'hacked').ok, false);
  assert.equal(cekTulis(dbContoh, { uid: P2_UID }, `rooms/ABCD5/pemain/${HOST_UID}`, null).ok, false);
  assert.equal(cekTulis(dbContoh, { uid: OUTSIDER_UID }, 'rooms/ABCD5/meta', null).ok, false);
});

tes('Negatif: Pengambilalihan idHost (privilege escalation) ditolak saat host masih terhubung', () => {
  assert.equal(cekTulis(dbContoh, { uid: P2_UID }, 'rooms/ABCD5/meta/idHost', P2_UID).ok, false);
  assert.equal(cekTulis(dbContoh, { uid: OUTSIDER_UID }, 'rooms/ABCD5/meta/idHost', OUTSIDER_UID).ok, false);
});

tes('Negatif: Anti-impersonation memblokir spoofing ID pengirim di chat, reaksi, aksi, dan rtc', () => {
  assert.equal(cekTulis(dbContoh, { uid: P2_UID }, 'rooms/ABCD5/chat/c1', {
    id: HOST_UID, nama: 'HostBudi', avatar: '😎', teks: 'halo', t: 1700000002000,
  }).ok, false);
  assert.equal(cekTulis(dbContoh, { uid: P2_UID }, 'rooms/ABCD5/reaksi/r1', {
    id: HOST_UID, nama: 'HostBudi', avatar: '😎', emoji: '🔥', t: 1700000002000,
  }).ok, false);
  assert.equal(cekTulis(dbContoh, { uid: P2_UID }, 'rooms/ABCD5/aksi/a1', {
    id: HOST_UID, a: 'vote', d: '{}',
  }).ok, false);
  assert.equal(cekTulis(dbContoh, { uid: P2_UID }, `rooms/ABCD5/rtc/${HOST_UID}/s1`, {
    from: OUTSIDER_UID, type: 'ice', t: 1700000002000,
  }).ok, false);
});

tes('Negatif: Orang luar ditolak masuk room teman-saja atau mem-bypass persetujuan host', () => {
  assert.equal(cekTulis(dbContoh, { uid: OUTSIDER_UID }, `rooms/PRIV9/pemain/${OUTSIDER_UID}`, {
    nama: 'Penyusup', avatar: '😈', siap: false,
  }).ok, false);
  // Teman P2 juga tidak bisa langsung tulis pemain bila perluPersetujuanHost === true
  assert.equal(cekTulis(dbContoh, { uid: P2_UID }, `rooms/PRIV9/pemain/${P2_UID}`, {
    nama: 'Siti', avatar: '🐱', siap: false,
  }).ok, false);
  // Orang luar juga tidak bisa menghapus room aktif di roomsPublic
  assert.equal(cekTulis(dbContoh, { uid: OUTSIDER_UID }, 'roomsPublic/ABCD5', null).ok, false);
});

// Positive AuthZ tests
tes('Positif: Pemain membaca state & rtc miliknya sendiri, chat room, dan mengirim aksi/chat dengan ID sah', () => {
  assert.equal(cekBaca(dbContoh, { uid: P2_UID }, `rooms/ABCD5/state/${P2_UID}`), true);
  assert.equal(cekBaca(dbContoh, { uid: P2_UID }, `rooms/ABCD5/rtc/${P2_UID}`), true);
  assert.equal(cekBaca(dbContoh, { uid: P2_UID }, 'rooms/ABCD5/chat'), true);
  assert.equal(cekTulis(dbContoh, { uid: P2_UID }, 'rooms/ABCD5/chat/c_ok', {
    id: P2_UID, nama: 'Siti', avatar: '🐱', teks: 'tebakan ku', t: 1700000002000,
  }).ok, true);
  assert.equal(cekTulis(dbContoh, { uid: P2_UID }, 'rooms/ABCD5/aksi/a_ok', {
    id: P2_UID, a: 'tebak', d: '{"teks":"kucing"}',
  }).ok, true);
  assert.equal(cekTulis(dbContoh, { uid: HOST_UID }, 'rooms/ABCD5/skor', { [HOST_UID]: 8, [P2_UID]: 6 }).ok, true);
});

tes('Positif: Host failover sah berjalan saat sesi host lama kosong, dan ditolak untuk orang luar', () => {
  const dbPutus = structuredClone(dbContoh);
  delete dbPutus.rooms.ABCD5.pemain[HOST_UID].sesi;
  assert.equal(cekTulis(dbPutus, { uid: P2_UID }, 'rooms/ABCD5/meta/idHost', P2_UID).ok, true);
  assert.equal(cekTulis(dbPutus, { uid: OUTSIDER_UID }, 'rooms/ABCD5/meta/idHost', OUTSIDER_UID).ok, false);
});

tes('Positif: Pembuatan room baru, laporan masukan append-only, dan cleanup stale roomsPublic bekerja', () => {
  assert.equal(cekTulis(dbContoh, { uid: OUTSIDER_UID }, 'rooms/NEW99/meta', {
    idHost: OUTSIDER_UID, mode: 'penyusup', status: 'LOBI', pengaturan: { ronde: 3 },
  }).ok, true);
  assert.equal(cekTulis(dbContoh, { uid: OUTSIDER_UID }, 'masukan/lap1', {
    id: 'lap_1', tipe: 'bug', bagian: 'Umum / Tampilan', pesan: 'Tombol agak kecil di layar SE', t: 1700000003000,
  }).ok, true);
  assert.equal(cekBaca(dbContoh, { uid: OUTSIDER_UID }, 'masukan'), false);
  // Stale entry (room NOPE1 tidak ada meta) boleh dibersihkan saat matchmaking
  const dbStale = { ...dbContoh, roomsPublic: { ...dbContoh.roomsPublic, NOPE1: { kode: 'NOPE1', mode: 'penyusup', status: 'LOBI', jumlahPemain: 1, maksPeserta: 3, dibuat: 1 } } };
  assert.equal(cekTulis(dbStale, { uid: OUTSIDER_UID }, 'roomsPublic/NOPE1', null).ok, true);
});

tes('Positif & Ketat: kursi, saranGame, kataKustom, waiting room diizinkan; field liar ($other: false) ditolak', () => {
  assert.equal(cekTulis(dbContoh, { uid: P2_UID }, `rooms/ABCD5/pemain/${P2_UID}`, {
    nama: 'Siti', avatar: '🐱', siap: true, penonton: false, kursi: 7, saranGame: 'tebak_gambar',
  }).ok, true);
  assert.equal(cekTulis(dbContoh, { uid: P2_UID }, `rooms/ABCD5/pemain/${P2_UID}`, {
    nama: 'Siti', avatar: '🐱', kursi: 99,
  }).ok, false, 'kursi di luar 0..19 harus ditolak');
  assert.equal(cekTulis(dbContoh, { uid: P2_UID }, `rooms/ABCD5/pemain/${P2_UID}`, {
    nama: 'Siti', avatar: '🐱', hackField: 'x',
  }).ok, false, '$other pada pemain harus ditolak');
  assert.equal(cekTulis(dbContoh, { uid: HOST_UID }, 'rooms/ABCD5/meta/pengaturan', {
    ronde: 3, durasi: 60, kataKustom: ['Kucing', 'Meja'],
  }).ok, true);
  assert.equal(cekTulis(dbContoh, { uid: HOST_UID }, `rooms/ABCD5/menunggu/${P2_UID}`, {
    nama: 'Siti', avatar: '🐱', penonton: false, t: 1700000004000,
  }).ok, true);
  assert.equal(cekTulis(dbContoh, { uid: P2_UID }, 'rooms/ABCD5/aksi/a_liar', {
    id: P2_UID, a: 'tebak', d: '{}', extra: 'liar',
  }).ok, false, '$other pada aksi harus ditolak');
  assert.equal(cekTulis(dbContoh, { uid: P2_UID }, `rooms/ABCD5/rtc/${HOST_UID}/sig_ok`, {
    from: P2_UID, type: 'description', description: { type: 'offer', sdp: 'v=0' }, t: 1700000005000,
  }).ok, true);
  assert.equal(cekTulis(dbContoh, { uid: HOST_UID }, `rooms/ABCD5/waitingRoom/${P2_UID}`, {
    nama: 'Siti', avatar: '🐱', kursi: 2, t: 1700000005000,
  }).ok, true);
  assert.equal(cekTulis(dbContoh, { uid: HOST_UID }, `rooms/ABCD5/waitingRoom/${P2_UID}`, {
    nama: 'Siti', avatar: '🐱', kursi: 5, t: 1700000005000,
  }).ok, false, 'waitingRoom maksimal 5 kursi (0..4)');
  assert.equal(cekTulis(dbContoh, { uid: OUTSIDER_UID }, `rooms/ABCD5/waitingRoom/${OUTSIDER_UID}`, {
    nama: 'Penyusup', avatar: '😈', kursi: 0, t: 1700000005000,
  }).ok, false, 'orang luar tidak bisa masuk waitingRoom sendiri');
  const dbWait = structuredClone(dbContoh);
  delete dbWait.rooms.ABCD5.pemain[P2_UID];
  dbWait.rooms.ABCD5.waitingRoom = { [P2_UID]: { nama: 'Siti', avatar: '🐱', kursi: 0, t: 1700000005000 } };
  assert.equal(cekBaca(dbWait, { uid: P2_UID }, 'rooms/ABCD5/chat'), false, 'penghuni waitingRoom putus koneksi dari chat room utama');
});

/* ───────────── 2. Validasi Input & Pencegahan XSS ───────────── */
tes('XSS & Validasi: fotoDataUrlSah menolak SVG, javascript:, HTML, dan hanya menerima JPEG/PNG/WebP base64', () => {
  assert.equal(fotoDataUrlSah('data:image/svg+xml,<svg onload=alert(1)>'), null);
  assert.equal(fotoDataUrlSah('data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+'), null);
  assert.equal(fotoDataUrlSah('javascript:alert(1)'), null);
  assert.equal(fotoDataUrlSah('https://evil.example/x.png'), null);
  assert.equal(fotoDataUrlSah('data:text/html,<script>alert(1)</script>'), null);
  assert.ok(fotoDataUrlSah('data:image/jpeg;base64,/9j/4AAQSkZJRg=='));
  assert.ok(fotoDataUrlSah('data:image/png;base64,iVBORw0KGgo='));
  assert.ok(fotoDataUrlSah('data:image/webp;base64,UklGRh4AAABXRUJQ'));
});

tes('Path Traversal & Input: kodeRoomSah, uidSah, dan bersihTeks menolak karakter berbahaya', () => {
  assert.equal(kodeRoomSah('../../masukan'), false);
  assert.equal(kodeRoomSah('ABCD/1'), false);
  assert.equal(normalisasiKode('../../ab-12!'), 'AB12');
  assert.equal(kodeRoomSah('ABCD5'), true);
  assert.equal(uidSah('../evil'), false);
  assert.equal(uidSah('abc$#'), false);
  assert.equal(uidSah('uid_valid-123'), true);
  assert.equal(bersihTeks('Halo\u0000\u0007 Dunia', 50), 'Halo Dunia');
});

/* ───────────── 3. HTTP Security Headers Config ───────────── */
await tesAsync('HTTP Security Headers di next.config.mjs lengkap tanpa X-Powered-By dan tanpa CORS wildcard', async () => {
  assert.equal(nextConfig.poweredByHeader, false);
  const rules = await nextConfig.headers();
  assert.ok(Array.isArray(rules) && rules.length >= 1);
  const hMap = Object.fromEntries(rules[0].headers.map((h) => [h.key.toLowerCase(), h.value]));
  assert.ok(hMap['content-security-policy'], 'CSP harus ada');
  assert.ok(hMap['content-security-policy'].includes("object-src 'none'"));
  assert.ok(hMap['content-security-policy'].includes("frame-ancestors 'self' https://aistudio.google.com"));
  assert.equal(hMap['x-frame-options'], undefined);
  assert.equal(hMap['x-content-type-options'], 'nosniff');
  assert.ok(hMap['referrer-policy']);
  assert.ok(hMap['permissions-policy'] && hMap['permissions-policy'].includes('camera=(self)') && hMap['permissions-policy'].includes('microphone=(self)'));
  assert.equal(hMap['strict-transport-security'], undefined, 'HSTS tidak diduplikasi');
  assert.equal(hMap['access-control-allow-origin'], undefined, 'Tidak boleh ada CORS wildcard');
});

console.log(`\nRingkasan Uji Keamanan: ${lulus} lulus, ${gagal} gagal`);
process.exit(gagal > 0 ? 1 : 0);
