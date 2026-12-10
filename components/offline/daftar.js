// components/offline/daftar.js — Semua game UnpicHe (Offline 1 HP + Katalog Online) lengkap dengan multi-kategori, panduan singkat, & riwayat main.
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
import TowerBlocksOff from './games/TowerBlocksOff';
import BombermanOff from './games/BombermanOff';
import SpeedBoatOff from './games/SpeedBoatOff';
import CampurOff from './games/CampurOff';

export const KATEGORI_GAME = [
  { id: 'semua', nama: 'Semua' },
  { id: 'baru', nama: 'Baru di UnpicHe' },
  { id: 'baru_dimainkan', nama: 'Baru dimainkan' },
  { id: 'pesta_klasik', nama: 'Game pesta klasik' },
  { id: 'buat_grup', nama: 'Buat grup' },
  { id: 'bongkar_rahasia', nama: 'Bongkar rahasia temanmu' },
  { id: 'cuma_unpiche', nama: 'Cuma di UnpicHe' },
  { id: 'fans_impostor', nama: 'Buat fans impostor' },
  { id: 'berdua', nama: 'Pas buat berdua' },
  { id: 'sendiri', nama: 'Main sendiri' },
];

const KUNCI_RIWAYAT_MAIN = 'unpiche_baru_dimainkan_v1';

export function bacaRiwayatMain() {
  try {
    const raw = JSON.parse(localStorage.getItem(KUNCI_RIWAYAT_MAIN) || '[]');
    return Array.isArray(raw) ? raw.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function catatRiwayatMain(gameId) {
  if (!gameId || gameId === 'hangout') return bacaRiwayatMain();
  const sekarang = bacaRiwayatMain().filter((id) => id !== gameId);
  const baru = [gameId, ...sekarang].slice(0, 12);
  try {
    localStorage.setItem(KUNCI_RIWAYAT_MAIN, JSON.stringify(baru));
  } catch {}
  return baru;
}

const KONFIG = {
  draw_it: {
    Komponen: null,
    bukanOffline: true,
    kategori: ['baru', 'cuma_unpiche', 'buat_grup', 'berdua'],
    cara: 'Khusus Mabar Online (2–5 pemain): 1 orang menggambar, pemain lain meniru gambarnya serentak bergiliran!',
  },
  snakes: {
    Komponen: null,
    bukanOffline: true,
    kategori: ['baru', 'cuma_unpiche', 'buat_grup'],
    cara: 'Khusus Mabar Online (3–8 pemain): Kumpulkan bola energi agar ular memanjang dan potong jalan lawan.',
  },
  tower_blocks: {
    Komponen: TowerBlocksOff,
    kategori: ['baru', 'pesta_klasik', 'buat_grup', 'berdua'],
    cara: 'Uno Balok 3D! Putar menara 3D, cabut balok sesuai warna atau angka/ikon aksi lalu susun di puncak tanpa merobohkan menara.',
  },
  bomberman: {
    Komponen: BombermanOff,
    kategori: ['baru', 'cuma_unpiche', 'buat_grup', 'berdua'],
    minPemain: 2,
    maksPemain: 4,
    validasi: (_, n) => (n < 2 ? 'Butuh minimal 2 pemain.' : n > 4 ? 'Mode offline Bomberman maksimal 4 pemain (lebih dari 4 silakan main Mabar Online!).' : null),
    cara: 'Satu pemain diberikan bom aktif & harus mengejar lalu mengoper bomnya ke orang lain sebelum meledak! (Kamera drone + minimap + 4 pilihan map + joystick besar).',
  },
  typing_race: {
    Komponen: null,
    bukanOffline: true,
    kategori: ['baru', 'cuma_unpiche', 'buat_grup', 'berdua'],
    cara: 'Khusus Mabar Online (2–10 pemain): Ketik kata untuk memanjat! Makin tinggi makin panjang kata & makin cepat lavanya.',
  },
  speed_boat: {
    Komponen: SpeedBoatOff,
    kategori: ['baru', 'cuma_unpiche', 'buat_grup', 'berdua'],
    minPemain: 2,
    maksPemain: 4,
    validasi: (_, n) => (n < 2 ? 'Butuh minimal 2 pemain.' : n > 4 ? 'Speed Boat maksimal 4 pemain.' : null),
    cara: 'Balapan air 2–4 pemain! Tekan tombol tap secepat mungkin agar speed boat melaju makin kencang (4 tombol tap sudut di mode offline).',
  },
  cari_barang: {
    Komponen: CariBarangOff,
    kategori: ['baru', 'cuma_unpiche', 'buat_grup', 'berdua'],
    cara: 'Target muncul lewat gacha, cari sebelum waktu habis, lalu tiap pemain foto barangnya untuk dinilai Sah / Tidak.',
  },
  penyusup: {
    Komponen: PenyusupOff,
    kategori: ['fans_impostor', 'bongkar_rahasia', 'buat_grup', 'pesta_klasik'],
    cara: 'HP dioper satu per satu: geser kartu ke atas untuk melihat kata atau peranmu, lalu beri petunjuk & voting bersama.',
  },
  dahi_kata: {
    Komponen: DahiKataOff,
    kategori: ['pesta_klasik', 'buat_grup', 'berdua'],
    cara: 'Taruh HP di dahi, layar menghadap teman. Miring ke bawah = benar, ke atas = lewati.',
  },
  bom_estafet: {
    Komponen: BomEstafetOff,
    kategori: ['pesta_klasik', 'buat_grup'],
    opsi: {},
    cara: 'Sebut sesuatu dari kategori lalu tahan layar 0,5 detik untuk oper. Saat BOOM, pemegang HP tersingkir.',
  },
  tabu: {
    Komponen: TabuOff,
    kategori: ['pesta_klasik', 'buat_grup'],
    minPemain: 3,
    cara: 'Pemberi petunjuk memegang HP; yang lain menebak dan teriak TABU kalau kata terlarang disebut.',
  },
  jujur_berani: {
    Komponen: JujurBeraniOff,
    kategori: ['bongkar_rahasia', 'pesta_klasik', 'buat_grup', 'berdua'],
    cara: 'Pilih Jujur atau Berani, selesaikan kartunya untuk dapat poin.',
  },
  cocokkan_warna: {
    Komponen: CocokkanWarnaOff,
    kategori: ['baru', 'cuma_unpiche', 'buat_grup', 'berdua'],
    cara: 'Pilih palet, sistem mengacak warna, hitung mundur cari dimulai otomatis lalu foto satu per satu.',
  },
  racik_warna: {
    Komponen: RacikWarnaOff,
    kategori: ['baru', 'cuma_unpiche', 'sendiri', 'berdua'],
    cara: 'Cocokkan warna semirip mungkin dengan target lewat slider, bisa dimainkan sendiri atau bergiliran. Dinilai dalam persen.',
  },
  sebut_3: {
    Komponen: SebutTigaOff,
    kategori: ['pesta_klasik', 'buat_grup', 'berdua'],
    cara: 'Sebut N hal dari kategori sebelum waktu habis. Teman-teman menilai bersama.',
  },
  tebak_angka: {
    Komponen: TebakAngkaOff,
    kategori: ['pesta_klasik', 'berdua'],
    cara: 'Bergiliran menebak angka rahasia 1–100 sebelum waktu habis. Penebak paling tepat dapat +3 poin!',
  },
  suara_terbalik: {
    Komponen: SuaraTerbalikOff,
    kategori: ['baru', 'cuma_unpiche', 'buat_grup', 'berdua'],
    cara: 'Rekam kalimat, HP memutarnya terbalik, teman-teman menirukan suaranya & pembicara menilai benar/salah.',
  },
  memori: {
    Komponen: MemoriOff,
    kategori: ['pesta_klasik', 'berdua'],
    cara: 'Ingat urutan warna yang menyala, ulangi persis sama. Makin lama makin panjang & susah — yang salah tersingkir.',
  },
  tebak_gambar: {
    Komponen: TebakGambarOff,
    kategori: ['pesta_klasik', 'buat_grup', 'berdua'],
    cara: 'Bergiliran mengintip kata rahasia & menggambar di kanvas 2-jari zoom/geser. Teman lain menebak secepat mungkin!',
  },
  gambar_cepat: {
    Komponen: GambarCepatOff,
    kategori: ['pesta_klasik', 'buat_grup', 'berdua'],
    cara: 'Semua pemain menggambar kata yang sama bergiliran sebelum waktu habis, lalu semua karya dinilai bintang 1–5!',
  },
  sambung_gambar: {
    Komponen: SambungGambarOff,
    kategori: ['baru', 'cuma_unpiche', 'buat_grup'],
    minPemain: 5,
    cara: 'Minimal 5 pemain: gambar sesuai imajinasimu sebelum waktu habis, lalu oper ke pemain berikutnya untuk melanjutkan sampai orang terakhir!',
  },
  lemon_cepat: {
    Komponen: LemonCepatOff,
    kategori: ['baru', 'cuma_unpiche', 'buat_grup', 'berdua'],
    cara: 'Buat 1 cup lemon lewat 4 tahap: Ambil Cup → Taruh Jeruk → Peras Jeruk (3x) → Tutup Cup. Ulangi sebanyak mungkin sampai waktu habis!',
  },
  budget_100: {
    Komponen: Budget100Off,
    kategori: ['baru', 'cuma_unpiche', 'berdua'],
    validasi: () => null,
    cara: 'Duel 2 pemain menawar bagian proyek pakai budget terbatas, lalu sistem menilai rancangan paling lengkap!',
  },
  campur: {
    Komponen: CampurOff,
    kategori: ['cuma_unpiche', 'buat_grup'],
    cara: 'Playlist acak mini-game seru! Selesaikan rangkaian game singkat satu per satu dan kumpulkan skor tertinggi.',
  },
};

export const DAFTAR_SEMUA = Object.entries(KONFIG).map(([id, k]) => {
  const { buat, ...meta } = GAME.ambil(id);
  return {
    ...meta,
    ...k,
    opsi: k.opsi ?? meta.opsi,
    minPemain: k.minPemain ?? meta.minPemain,
    maksPemain: k.maksPemain ?? meta.maksPemain,
    bawaan: meta.bawaan,
  };
});

export const DAFTAR_OFFLINE = DAFTAR_SEMUA.filter((g) => !g.bukanOffline);

export const KATEGORI_BY_GAME = Object.fromEntries(
  DAFTAR_SEMUA.map((g) => [g.id, Array.isArray(g.kategori) ? g.kategori : [g.kategori || 'pesta_klasik']])
);

export function cocokKategoriGame(game, katId, riwayatIds = []) {
  if (!katId || katId === 'semua') return true;
  if (katId === 'baru_dimainkan') return riwayatIds.includes(game.id);
  const kat = game?.kategori;
  if (Array.isArray(kat)) return kat.includes(katId);
  return kat === katId;
}

export const MAKS_PEMAIN_OFFLINE = 20;
