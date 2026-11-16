# ============================================================
# Blueprint Event Socket.io — UnpicHe
# Arah: C->S = klien emit ke server, S->C = server emit ke klien
# Room = socket room dengan nama kodeRoom (contoh: "room:483920")
# ============================================================

## 1. KONEKSI & LOBBY (semua mode)
[C->S] connect                      : payload { deviceId }                        -> server auto-join via token sesi bila ada
[S->C] koneksi:berhasil            : { socketId, deviceId }
[C->S] lobby:buat                   : { namaPanggilan, avatar } => ack { kodeRoom, stateRoom }
[C->S] lobby:gabung                 : { kodeRoom, namaPanggilan, avatar } => ack ok/error("Kode room tidak ditemukan")
[C->S] lobby:keluar                 : { kodeRoom }
[C->S] lobby:siap                   : { kodeRoom, siap: true|false }              -> ready check
[C->S] lobby:pilihMode              : { kodeRoom, mode: 'dahi-kata'|'penyusup'|'bom-chaos', kategori }
[C->S] lobby:ubahPengaturan         : { kodeRoom, durasiTimerDetik, jumlahPenyusup }
[S->C] lobby:state                  : snapshot penuh room (dibroadcast tiap ada perubahan)
[S->C] lobby:pemainBaru             : { pemain }                                   -> notifikasi masuk
[S->C] lobby:pemainKeluar           : { userId, sebab: 'keluar'|'timeout' }
[S->C] lobby:error                  : { pesan }                                    (contoh: room penuh / kode salah)

## 2. STATE MACHINE UMUM
[C->S] game:mulai                   : { kodeRoom }  -> hanya host, semua pemain harus siap
[S->C] game:countdown               : { dari: 5 }   -> hitung mundur 5..1 di semua perangkat
[S->C] game:fase                    : { fase: 'lobby'|'countdown'|'playing'|'voting'|'result', data }
[S->C] game:selesai                 : { pemenang, papanSkor, ringkasan }
[C->S] game:kembaliKeLobby          : { kodeRoom }

## 3. MODE DAHI KATA (Heads Up!)
[C->S] dahi:mulaiRonde              : { kodeRoom, giliranPegangHp }               -> host memilih siapa yang memegang HP
[S->C] dahi:kataRahasia             : TERENKRIPSI HANYA ke socket si pemegang HP  -> { kata, kategori, timerDetik: 60 }
[S->C] dahi:timer                   : broadcast { sisaDetik } setiap detik
[C->S] dahi:miringBawah             : { benar: true }   -> gesture gyro: miring bawah = BENAR
[C->S] dahi:miringAtas              : { benar: false }  -> gesture gyro: miring atas = SALAH/LEWATI
[C->S] dahi:lewatManual             : {}                -> tombol fallback "Lewati" tanpa sensor
[S->C] dahi:kataBerikutnya          : hanya ke pemegang HP { kata }
[S->C] dahi:skor                    : broadcast { skorTim, salah, totalBenarPerMainan }
[S->C] dahi:rondeSelesai            : { pemegangHp, skorRonde, waktuTerpakai }     -> pindah giliran

## 4. MODE SIAPA PENYUSUP? (Undercover)
[S->C] penyusup:kartuRahasia        : TERENKRIPSI per pemain -> warga: { peran:'warga', kata: kataWarga }
                                                                            penyusup: { peran:'penyusup', kata: kataPenyusup }
[C->S] penyusup:kartuDibaca         : { kodeRoom }        -> konfirmasi sudah membaca kartu (untuk unlock tombol lanjut)
[S->C] penyusup:giliranBicara       : { urutan: [userId], aktif: userId, batasDetik: 30 }
[C->S] penyusup:selesaiBicara       : { kodeRoom }        -> pemain yang gilirannya selesai bicara
[S->C] penyusup:masukVoting         : broadcast { babak } -> semua lihat layar voting
[C->S] penyusup:vote                : { kodeRoom, dipilih: userId | 'skip' }
[S->C] penyusup:voteTerkunci        : { pemilih }         -> info "sudah memilih" TANPA membuka pilihan (anti-gerombolan)
[S->C] penyusup:hasilVoting         : { tersingkir, peranTersingkir, votes }
[S->C] penyusup:babakBaru           : { babak, sisaPemain }
[S->C] penyusup:menang              : { pemenang: 'warga'|'penyusup', kataWarga, kataPenyusup, tersembunyiHinggaAkhir }

## 5. MODE BOM CHAOS (Picoboom)
[S->C] bom:mulai                    : { urutanOper, pemegangAwal }
[S->C] bom:tantangan                : broadcast { tantangan, kategori, pemegangBom } -> timer TIDAK dikirim (acak 10-40 s, server-only)
[C->S] bom:oper                     : { kodeRoom }        -> HP dioper ke pemain berikutnya (validasi: hanya pemegang yang boleh mengoper)
[S->C] bom:berpindah                : { pemegangBom }     -> efek getar + suara tik di perangkat baru
[C->S] bom:tantanganSelesai         : { kodeRoom }        -> tantangan berhasil -> dapat poin, tantangan baru
[S->C] bom:ledak                    : { korbannya: userId, tantanganTerakhir }      -> penalti/kalah
[S->C] bom:detikTegang              : broadcast sisa detik HANYA saat < 5s (efet deg-degan), bukan nilai pasti ledakan
[S->C] bom:papanHidupMati           : { hidup: [], kenaPenalti: [] }
[S->C] bom:menang                   : { juara, peringkat }

## 6. KONEKSI & ERROR UMUM
[S->C] koneksi:putus                : { sebab }
[S->C] koneksi:sambungkanLagi       : setelah reconnect, kirim ulang `lobby:state` + state fase berjalan
[C->S] error:laporkan               : { pesan, stack }    -> logging client-side opsional
