# ============================================================
# REST API Routes — UnpicHe (Express.js)
# Base URL: /api/v1
# CATATAN: Aksi real-time (join lobby, voting, oper bom) lewat Socket.io.
# REST dipakai untuk operasi non-realistis: auth ringan, CRUD word pack,
# statistik, dan riwayat room.
# ============================================================

## AUTH & USER (login sederhana: Nama Panggilan saja)
POST   /api/v1/auth/daftar-cepat        # buat/cari user dari namaPanggilan + deviceId -> mengembalikan token sesi
GET    /api/v1/user/profil              # profil + statistik pemain (header: Authorization: Bearer <token>)
GET    /api/v1/user/riwayat             # riwayat room yang pernah dimainkan

## ROOM (operasi non-realtime; join/create utama via socket)
POST   /api/v1/room                     # cadangan create room (utama via socket `lobby:buat`)
GET    /api/v1/room/:kodeRoom           # cek keberadaan & info publik room (jumlah pemain, mode, fase)
GET    /api/v1/room/:kodeRoom/riwayat   # hasil & papan skor room yang sudah berakhir

## WORD / TANTANGAN ENGINE (fetch acak berdasarkan kategori & mode)
GET    /api/v1/kata/acak?mode=dahi-kata&kategori=umum&jumlah=1     # kata utk Dahi Kata
GET    /api/v1/kata/penyusup?kategori=buah                        # pasangan mirip {kataWarga, kataPenyusup}
GET    /api/v1/tantangan/acak?kategori=konyol                     # tantangan Bom Chaos
GET    /api/v1/wordpack                 # daftar semua pack (query: ?kategori=&sumber=&disetujui=)
POST   /api/v1/wordpack                 # buat custom word pack (butuh token; default disetujui=false -> moderasi)
PUT    /api/v1/wordpack/:id             # ubah pack milik sendiri
DELETE /api/v1/wordpack/:id             # hapus pack milik sendiri
POST   /api/v1/wordpack/:id/setujui     # approve pack custom (khusus admin/moderator)

## STATISTIK & META
GET    /api/v1/statistik/papan-lead     # leaderboard global (mingguan/bulanan)
GET    /api/v1/meta/kategori            # daftar kategori & jumlah kata per mode (untuk UI pilih kategori)
GET    /api/v1/health                   # cek status server + koneksi Mongo & Redis
