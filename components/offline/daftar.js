// components/offline/daftar.js — Game yang tersedia di mode 1 HP rame-rame.
// Metadata (nama, emoji, warna, opsi) diambil dari engine, lalu disesuaikan untuk 1 perangkat.
import GAME from '@/engine/games/index.js';
import PenyusupOff from './games/PenyusupOff';
import DahiKataOff from './games/DahiKataOff';
import TabuOff from './games/TabuOff';
import BomEstafetOff from './games/BomEstafetOff';
import CariBarangOff from './games/CariBarangOff';
import CocokkanWarnaOff from './games/CocokkanWarnaOff';
import RacikWarnaOff from './games/RacikWarnaOff';
import SebutTigaOff from './games/SebutTigaOff';
import TebakAngkaOff from './games/TebakAngkaOff';
import JujurBeraniOff from './games/JujurBeraniOff';
import SuaraTerbalikOff from './games/SuaraTerbalikOff';
import MemoriOff from './games/MemoriOff';
import TebakGambarOff from './games/TebakGambarOff';
import Budget100Off from './games/Budget100Off';
import LemonCepatOff from './games/LemonCepatOff';
import SambungGambarOff from './games/SambungGambarOff';

// id → { Komponen, cara (satu kalimat cara main di 1 HP), ...penyesuaian }
const KONFIG = {
  penyusup: { Komponen: PenyusupOff, cara: 'HP dioper satu per satu: geser kartu ke atas untuk melihat kata atau peranmu, lalu beri petunjuk & voting bersama.' },
  dahi_kata: { Komponen: DahiKataOff, cara: 'Taruh HP di dahi, layar menghadap teman. Miring ke bawah = benar, ke atas = lewati.' },
  tabu: { Komponen: TabuOff, minPemain: 3, cara: 'Pemberi petunjuk memegang HP; yang lain menebak dan teriak TABU kalau kata terlarang disebut.' },
  bom_estafet: { Komponen: BomEstafetOff, opsi: {}, cara: 'Sebut sesuatu dari kategori lalu tahan layar 0,5 detik untuk oper. Saat BOOM, pemegang HP tersingkir.' },
  cari_barang: { Komponen: CariBarangOff, cara: 'Target muncul lewat gacha, cari sebelum waktu habis, lalu tiap pemain foto barangnya untuk dinilai Sah / Tidak.' },
  cocokkan_warna: { Komponen: CocokkanWarnaOff, cara: 'Pilih palet, sistem mengacak warna, hitung mundur cari dimulai otomatis lalu foto satu per satu.' },
  racik_warna: { Komponen: RacikWarnaOff, cara: 'Racik warna semirip mungkin dengan target lewat slider, bergiliran. Dinilai dalam persen.' },
  sebut_3: { Komponen: SebutTigaOff, cara: 'Sebut N hal dari kategori sebelum waktu habis. Teman-teman menilai bersama.' },
  tebak_angka: { Komponen: TebakAngkaOff, cara: 'Bergiliran menebak angka rahasia 1–100 sebelum waktu habis. Penebak paling tepat dapat +3 poin!' },
  jujur_berani: { Komponen: JujurBeraniOff, cara: 'Pilih Jujur atau Berani, selesaikan kartunya untuk dapat poin.' },
  suara_terbalik: { Komponen: SuaraTerbalikOff, cara: 'Rekam kalimat, HP memutarnya terbalik, teman-teman menirukan suaranya & pembicara menilai benar/salah.' },
  memori: { Komponen: MemoriOff, cara: 'Ingat urutan warna yang menyala, ulangi persis sama. Makin lama makin panjang & susah — yang salah tersingkir.' },
  tebak_gambar: { Komponen: TebakGambarOff, cara: 'Bergiliran mengintip kata rahasia & menggambar di kanvas 2-jari zoom/geser. Teman lain menebak secepat mungkin!' },
  budget_100: { Komponen: Budget100Off, validasi: () => null, cara: 'Duel 2 pemain menawar bagian proyek pakai budget terbatas, lalu sistem menilai rancangan paling lengkap!' },
  lemon_cepat: { Komponen: LemonCepatOff, cara: 'Buat 1 cup lemon lewat 4 tahap: Ambil Cup → Taruh Jeruk → Peras Jeruk (3x) → Tutup Cup. Ulangi sebanyak mungkin sampai waktu habis!' },
  sambung_gambar: { Komponen: SambungGambarOff, minPemain: 5, cara: 'Minimal 5 pemain: gambar sesuai imajinasimu sebelum waktu habis, lalu oper ke pemain berikutnya untuk melanjutkan sampai orang terakhir!' },
};

export const DAFTAR_OFFLINE = Object.entries(KONFIG).map(([id, k]) => {
  const { buat, ...meta } = GAME.ambil(id);
  return { ...meta, ...k, opsi: k.opsi ?? meta.opsi, minPemain: k.minPemain ?? meta.minPemain, bawaan: meta.bawaan };
});

export const MAKS_PEMAIN_OFFLINE = 20;
