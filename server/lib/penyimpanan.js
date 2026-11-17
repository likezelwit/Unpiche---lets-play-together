// lib/penyimpanan.js — Cermin state room di Redis; otomatis memakai memori bila Redis tidak ada
const Redis = require('ioredis');

async function buatPenyimpanan(url, ttlDetik = 60 * 60 * 3) {
  let redis = null;
  if (url) {
    try {
      const r = new Redis(url, { lazyConnect: true, maxRetriesPerRequest: 1, retryStrategy: () => null });
      r.on('error', () => {});
      await r.connect();
      await r.ping();
      redis = r;
      console.log('⚡ Redis tersambung');
    } catch {
      console.warn('⚠️  Redis tidak tersedia — memakai penyimpanan memori');
    }
  }
  const memori = new Map();
  const kunci = (kode) => `room:${kode}`;
  return {
    jenis: redis ? 'redis' : 'memori',
    async ambil(kode) {
      if (redis) { const m = await redis.get(kunci(kode)); return m ? JSON.parse(m) : null; }
      return memori.get(kode) ? JSON.parse(memori.get(kode)) : null;
    },
    async simpan(room) {
      const mentah = JSON.stringify(room);
      if (redis) await redis.set(kunci(room.kode), mentah, 'EX', ttlDetik);
      else memori.set(room.kode, mentah);
    },
    async hapus(kode) {
      if (redis) await redis.del(kunci(kode));
      else memori.delete(kode);
    },
    async ada(kode) {
      return redis ? Boolean(await redis.exists(kunci(kode))) : memori.has(kode);
    },
  };
}

module.exports = { buatPenyimpanan };
