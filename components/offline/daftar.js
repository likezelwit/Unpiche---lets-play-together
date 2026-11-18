// components/offline/daftar.js — Game yang tersedia di mode 1 HP rame-rame.
// Metadata (nama, emoji, warna, opsi) diambil dari engine, lalu disesuaikan untuk 1 perangkat.
import GAME from '@/engine/games/index.js';
import PenyusupOff from './games/PenyusupOff';
import DahiKataOff from './games/DahiKataOff';
import TabuOff from './games/TabuOff';
import BomChaosOff from './games/BomChaosOff';
import BomEstafetOff from './games/BomEstafetOff';
import CariBarangOff from './games/CariBarangOff';
import CocokkanWarnaOff from './games/CocokkanWarnaOff';
import RacikWarnaOff from './games/RacikWarnaOff';
import SebutTigaOff from './games/SebutTigaOff';
import JujurBeraniOff from './games/JujurBeraniOff';
import SuaraTerbalikOff from './games/SuaraTerbalikOff';
import MemoriOff from './games/MemoriOff';

// id → { Komponen, cara (satu kalimat cara main di 1 HP), ...penyesuaian }
const KONFIG = {
  penyusup: { Komponen: PenyusupOff, cara: 'HP dioper satu per satu: geser kartu ke atas untuk melihat kata rahasiamu, lalu diskusi & voting bersama.' },
  dahi_kata: { Komponen: DahiKataOff, cara: 'Taruh HP di dahi, layar menghadap teman. Miring ke bawah = benar, ke atas = lewati.' },
  tabu: { Komponen: TabuOff, minPemain: 3, cara: 'Pemberi petunjuk memegang HP; yang lain menebak dan teriak TABU kalau kata terlarang disebut.' },
  bom_chaos: { Komponen: BomChaosOff, cara: 'Lakukan tantangan, lalu tahan layar 0,5 detik untuk oper HP & ganti tantangan sebelum bom meledak.' },
  bom_estafet: { Komponen: BomEstafetOff, opsi: {}, cara: 'Sebut sesuatu dari kategori lalu oper HP. Saat BOOM, pemegang HP tersingkir.' },
  cari_barang: { Komponen: CariBarangOff, cara: 'Target digacha dulu, lalu timer jalan: berlomba cari bendanya. Teman-teman menilai sah atau tidak.' },
  cocokkan_warna: { Komponen: CocokkanWarnaOff, cara: 'Pilih palet, sistem mengacak warna, tiap pemain bergiliran memotret benda berwarna sama. Hasil keluar setelah semua selesai dicek.' },
  racik_warna: { Komponen: RacikWarnaOff, cara: 'Racik warna semirip mungkin dengan target lewat slider, bergiliran. Dinilai dalam persen.' },
  sebut_3: { Komponen: SebutTigaOff, cara: 'Sebut beberapa hal dari kategori (jumlahnya bisa diatur sampai 50) sebelum waktu habis. Teman-teman menilai bersama.' },
  jujur_berani: { Komponen: JujurBeraniOff, cara: 'Pilih Jujur atau Berani, selesaikan kartunya untuk dapat poin.' },
  suara_terbalik: { Komponen: SuaraTerbalikOff, cara: 'Rekam satu kalimat, HP membaliknya jadi pesan suara. Teman meniru, rekamannya dibalik lagi — bener gak?' },
  memori: { Komponen: MemoriOff, cara: 'Hafalkan urutan warna yang menyala, lalu ulangi bergiliran. Tanpa batas ronde — makin jalan makin panjang & cepat, salah sekali selesai!' },
};

export const DAFTAR_OFFLINE = Object.entries(KONFIG).map(([id, k]) => {
  const { buat, ...meta } = GAME.ambil(id);
  return { ...meta, ...k, opsi: k.opsi ?? meta.opsi, minPemain: k.minPemain ?? meta.minPemain, bawaan: meta.bawaan };
});

export const SAJA_ONLINE = GAME.semua().filter((g) => !KONFIG[g.id]).map((g) => g.nama);
export const MAKS_PEMAIN_OFFLINE = 20;
