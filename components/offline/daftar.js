// components/offline/daftar.js — Semua 18 game UnpicHe (grid 2x9), lengkap dengan kategori dan panduan singkat.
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
import GambarCepatOff from './games/GambarCepatOff';
import Budget100Off from './games/Budget100Off';
import LemonCepatOff from './games/LemonCepatOff';
import SambungGambarOff from './games/SambungGambarOff';
import CampurOff from './games/CampurOff';

export const KATEGORI_GAME = [
  { id: 'semua', nama: 'Semua' },
  { id: 'party', nama: 'Party' },
  { id: 'tebak', nama: 'Tebak' },
  { id: 'kreatif', nama: 'Kreatif' },
];

// Seluruh 18 game (grid 2x9 di HP): 4 game unggulan di barisan depan diikuti seluruh koleksi lainnya.
const KONFIG = {
  cari_barang: { Komponen: CariBarangOff, kategori: 'party', cara: 'Target muncul lewat gacha, cari sebelum waktu habis, lalu tiap pemain foto barangnya untuk dinilai Sah / Tidak.' },
  penyusup: { Komponen: PenyusupOff, kategori: 'party', cara: 'HP dioper satu per satu: geser kartu ke atas untuk melihat kata atau peranmu, lalu beri petunjuk & voting bersama.' },
  dahi_kata: { Komponen: DahiKataOff, kategori: 'tebak', cara: 'Taruh HP di dahi, layar menghadap teman. Miring ke bawah = benar, ke atas = lewati.' },
  bom_estafet: { Komponen: BomEstafetOff, kategori: 'party', opsi: {}, cara: 'Sebut sesuatu dari kategori lalu tahan layar 0,5 detik untuk oper. Saat BOOM, pemegang HP tersingkir.' },
  tabu: { Komponen: TabuOff, kategori: 'tebak', minPemain: 3, cara: 'Pemberi petunjuk memegang HP; yang lain menebak dan teriak TABU kalau kata terlarang disebut.' },
  jujur_berani: { Komponen: JujurBeraniOff, kategori: 'party', cara: 'Pilih Jujur atau Berani, selesaikan kartunya untuk dapat poin.' },
  cocokkan_warna: { Komponen: CocokkanWarnaOff, kategori: 'kreatif', cara: 'Pilih palet, sistem mengacak warna, hitung mundur cari dimulai otomatis lalu foto satu per satu.' },
  racik_warna: { Komponen: RacikWarnaOff, kategori: 'kreatif', cara: 'Racik warna semirip mungkin dengan target lewat slider, bergiliran. Dinilai dalam persen.' },
  sebut_3: { Komponen: SebutTigaOff, kategori: 'tebak', cara: 'Sebut N hal dari kategori sebelum waktu habis. Teman-teman menilai bersama.' },
  tebak_angka: { Komponen: TebakAngkaOff, kategori: 'tebak', cara: 'Bergiliran menebak angka rahasia 1–100 sebelum waktu habis. Penebak paling tepat dapat +3 poin!' },
  suara_terbalik: { Komponen: SuaraTerbalikOff, kategori: 'party', cara: 'Rekam kalimat, HP memutarnya terbalik, teman-teman menirukan suaranya & pembicara menilai benar/salah.' },
  memori: { Komponen: MemoriOff, kategori: 'tebak', cara: 'Ingat urutan warna yang menyala, ulangi persis sama. Makin lama makin panjang & susah — yang salah tersingkir.' },
  tebak_gambar: { Komponen: TebakGambarOff, kategori: 'kreatif', cara: 'Bergiliran mengintip kata rahasia & menggambar di kanvas 2-jari zoom/geser. Teman lain menebak secepat mungkin!' },
  gambar_cepat: { Komponen: GambarCepatOff, kategori: 'kreatif', cara: 'Semua pemain menggambar kata yang sama bergiliran sebelum waktu habis, lalu semua karya dinilai bintang 1–5!' },
  sambung_gambar: { Komponen: SambungGambarOff, kategori: 'kreatif', minPemain: 5, cara: 'Minimal 5 pemain: gambar sesuai imajinasimu sebelum waktu habis, lalu oper ke pemain berikutnya untuk melanjutkan sampai orang terakhir!' },
  lemon_cepat: { Komponen: LemonCepatOff, kategori: 'party', cara: 'Buat 1 cup lemon lewat 4 tahap: Ambil Cup → Taruh Jeruk → Peras Jeruk (3x) → Tutup Cup. Ulangi sebanyak mungkin sampai waktu habis!' },
  budget_100: { Komponen: Budget100Off, kategori: 'kreatif', validasi: () => null, cara: 'Duel 2 pemain menawar bagian proyek pakai budget terbatas, lalu sistem menilai rancangan paling lengkap!' },
  campur: { Komponen: CampurOff, kategori: 'party', cara: 'Playlist acak mini-game seru! Selesaikan rangkaian game singkat satu per satu dan kumpulkan skor tertinggi.' },
};

export const DAFTAR_OFFLINE = Object.entries(KONFIG).map(([id, k]) => {
  const { buat, ...meta } = GAME.ambil(id);
  return { ...meta, ...k, opsi: k.opsi ?? meta.opsi, minPemain: k.minPemain ?? meta.minPemain, bawaan: meta.bawaan };
});

export const MAKS_PEMAIN_OFFLINE = 20;
