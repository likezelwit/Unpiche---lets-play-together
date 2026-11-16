# 🎉 UnpicHe — Party Game Full-Stack (Desain & Boilerplate)

Gabungan mekanik **Picoboom** (chaos & oper-oper), **Undercover** (deduksi sosial), dan **Heads Up!** (tebak kata di dahi). Bahasa UI & kode: Indonesia.

## Stack
| Lapisan | Teknologi | Peran |
|---|---|---|
| Frontend | Next.js (React PWA) + Tailwind | UI Gen-Z, tombol besar, animasi cepat, gyro/accelerometer |
| Backend | Node.js + Express | REST API + host Socket.io |
| Real-time | Socket.io | Lobby, voting, timer, state machine sinkron |
| Database | MongoDB (Mongoose) | User, riwayat Room, WordPack custom |
| Cache State | Redis | State room aktif in-memory (baca/tulis super cepat) |
| Auth | Nama Panggilan + Kode Room | Tanpa email/password, akses < 5 detik |

## Struktur Folder
```
unpichie/
├── backend/
│   ├── server.js                  # ⭐ Boilerplate Express + Socket.io + Redis
│   ├── API-ROUTES.md              # ⭐ Daftar endpoint REST
│   ├── SOCKET-EVENTS.md           # ⭐ Blueprint semua event socket
│   └── src/
│       ├── models/                # Skema Mongoose: User.js, Room.js, WordPack.js
│       ├── routes/                # Router Express per domain (auth, room, wordpack)
│       ├── sockets/               # (Refactor opsional) handler socket per mode
│       ├── services/              # wordEngine.js (fetch acak), redisState.js
│       └── config/                # koneksi mongo/redis, env
└── frontend/
    ├── pages/                     # index.jsx (Lobby), main.jsx (router fase game)
    ├── components/
    │   ├── lobby/                 # ⭐ Lobby.jsx, DaftarPemain.jsx, PilihMode.jsx
    │   ├── dahi-kata/             # LayarDahiKata.jsx, SensorMiring.jsx (gyro), Timer60.jsx
    │   ├── penyusup/              # KartuRahasia.jsx, GiliranBicara.jsx, PanelVoting.jsx, HasilBabak.jsx
    │   ├── bom-chaos/             # LayarBom.jsx, TombolOper.jsx, TantanganKartu.jsx, LedakanOverlay.jsx
    │   └── shared/                # CountdownSync.jsx, PapanSkor.jsx, GetarBundler.js, SuaraChaos.js
    ├── hooks/                     # useSoket.js (⭐), useGyro.js, useTimerSinkron.js
    ├── services/                  # socket.js (singleton), apiRest.js
    └── styles/globals.css         # Tema warna Gen-Z + animasi pop/goyang
```

## State Machine Global
```
[LOBBY] --host tekan Mulai (semua siap)--> [COUNTDOWN 5..1]
   -> [PLAYING] --sesuai mode-->
        Dahi Kata : 60 detik -> [RESULT] -> [LOBBY]
        Penyusup  : bicara -> [VOTING] -> babak baru / [RESULT] -> [LOBBY]
        Bom Chaos : ledakan di salah satu pemain -> [RESULT] -> [LOBBY]
```

## Menjalankan (setelah boilerplate dilengkapi)
```bash
# Backend
cd backend && npm i express socket.io mongoose ioredis cors && MONGO_URL=... REDIS_URL=... node server.js

# Frontend
npx create-next-app@latest frontend --js && cd frontend && npm i socket.io-client
```

## Dokumen Desain
1. **Database Schema** → `backend/src/models/{User,Room,WordPack}.js`
2. **Socket.io Events Blueprint** → `backend/SOCKET-EVENTS.md`
3. **REST API Routes** → `backend/API-ROUTES.md`
4. **Component Structure** → pohon folder di atas
5. **Boilerplate** → `backend/server.js` + `frontend/components/lobby/Lobby.jsx`

## Catatan Keamanan Gameplay
- Kata rahasia Dahi Kata & kartu Penyusup dikirim **hanya ke socket pemain terkait** (tidak pernah broadcast).
- Waktu ledakan Bom Chaos (acak 10–40 detik) disimpan **hanya di server**; klien hanya menerima sinyal "detik tegang" saat < 5 detik — anti-cheat & anti-spoiler.
- Oper bom divalidasi server: hanya pemegang saat ini yang boleh mengoper.
