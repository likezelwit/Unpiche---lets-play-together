'use client';
// Memilih komponen layar berdasarkan `gameState.jenis` yang dikirim server.
// Untuk mode Campur, `jenis` berganti mengikuti mini-game yang sedang berjalan.
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Pesan } from '@/components/ui';
import DahiKata from './DahiKata';
import Tabu from './Tabu';
import Penyusup from './Penyusup';
import BomChaos from './BomChaos';
import BomEstafet from './BomEstafet';
import Carian from './Carian';
import SebutTiga from './SebutTiga';
import SuaraTerbalik from './SuaraTerbalik';
import TebakAngka from './TebakAngka';
import CocokkanWarna from './CocokkanWarna';
import RacikWarna from './RacikWarna';
import JujurBerani from './JujurBerani';
import Memori from './Memori';
import Campur from './Campur';

const KOMPONEN = {
  dahi_kata: DahiKata, tabu: Tabu, penyusup: Penyusup, bom_chaos: BomChaos, bom_estafet: BomEstafet,
  cari_barang: Carian, sebut_3: SebutTiga, suara_terbalik: SuaraTerbalik,
  tebak_angka: TebakAngka, cocokkan_warna: CocokkanWarna, racik_warna: RacikWarna, jujur_berani: JujurBerani, memori: Memori, campur: Campur,
};
// Dahi Kata hanya cocok di mode 1 HP (offline); tidak ditampilkan di daftar game online (lihat Lobby.jsx),
// tetapi komponennya tetap ada untuk mode Campur (sebagai sub-game).

export default function GameRouter() {
  const { gameState: s, idPemain, daftarGame } = usePermainan();
  if (!s) return <Layar><Pesan emoji="⏳" judul="Menyiapkan permainan…" /></Layar>;
  const Komponen = KOMPONEN[s.jenis];
  const meta = daftarGame.find((g) => g.id === s.jenis);

  return (
    <div className="flex min-h-dvh flex-col" style={{ background: meta?.warna ?? '#FFF8E7', '--bar': 'calc(2.75rem + env(safe-area-inset-top))' }}>
      {/* Papan skor mini, tampil di semua game */}
      <div className="mx-auto flex h-[calc(2.75rem+env(safe-area-inset-top))] w-full max-w-md shrink-0 items-end gap-2 overflow-x-auto px-4 pb-2 text-[#1A1033]" aria-label="Skor">
        {s.campur && <span className="shrink-0 rounded-full border-2 border-[#1A1033] bg-white px-2 text-sm font-black">🎲 {s.campur.ke}/{s.campur.dari}</span>}
        {(s.papanSkor ?? []).map((p) => (
          <span key={p.id} className={`shrink-0 rounded-full border-2 border-[#1A1033] px-2 text-sm font-black ${p.id === idPemain ? 'bg-[#1A1033] text-white' : 'bg-white'} ${p.terhubung ? '' : 'opacity-40'}`}>
            {p.avatar} {p.nama} {p.skor}
          </span>
        ))}
      </div>
      <div key={`${s.jenis}-${s.fase}`} className="anim-layar flex-1">
        {Komponen ? <Komponen s={s} meta={meta} /> : <Layar><Pesan emoji="🤔" judul="Game tidak dikenal" /></Layar>}
      </div>
    </div>
  );
}
