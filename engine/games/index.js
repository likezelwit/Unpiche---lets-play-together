// games/index.js — Registri semua game. Tambah game baru = buat file modul + daftarkan di sini.
import penyusup from './penyusup.js';
import dahiKata from './dahiKata.js';
import tabu from './tabu.js';
import bomEstafet from './bomEstafet.js';
import cariBarang from './cariBarang.js';
import racikWarna from './racikWarna.js';
import sebutTiga from './sebutTiga.js';
import suaraTerbalik from './suaraTerbalik.js';
import tebakAngka from './tebakAngka.js';
import cocokkanWarna from './cocokkanWarna.js';
import jujurBerani from './jujurBerani.js';
import memori from './memori.js';
import tebakGambar from './tebakGambar.js';
import gambarCepat from './gambarCepat.js';
import sambungGambar from './sambungGambar.js';
import lemonCepat from './lemonCepat.js';
import budget100 from './budget100.js';
import drawIt from './drawIt.js';
import snakes from './snakes.js';
import towerBlocks from './towerBlocks.js';
import bomberman from './bomberman.js';
import typingRace from './typingRace.js';
import speedBoat from './speedBoat.js';
import campur from './campur.js';

const daftar = [
  penyusup, dahiKata, tabu, bomEstafet, cariBarang, cocokkanWarna, racikWarna,
  sebutTiga, suaraTerbalik, tebakAngka, jujurBerani, memori, tebakGambar, gambarCepat,
  sambungGambar, lemonCepat, budget100, drawIt, snakes, towerBlocks, bomberman,
  typingRace, speedBoat, campur,
].map((g) => ({ ...g, gambar: g.gambar || `/images/games/${g.id}.jpg` }));
const peta = new Map(daftar.map((g) => [g.id, g]));

const GAME = {
  semua: () => daftar,
  ambil: (id) => peta.get(id),
  // Metadata untuk UI (tanpa fungsi `buat`)
  meta: () => daftar.map(({ buat, ...m }) => m),
};
export default GAME;
