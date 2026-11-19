'use client';
// Memilih komponen layar berdasarkan `gameState.jenis` yang dikirim server.
// Untuk mode Campur, `jenis` berganti mengikuti mini-game yang sedang berjalan.
//
// Tambahan: tombol 💬 chat mengambang di pojok kanan-bawah selama game (dengan titik merah jika belum dibaca),
// tombol ✕ keluar dari game (keluarDariGame: hapus pemain otomatis dari daftar), dan
// indikator "menonton" untuk pemain yang sudah mengunci/mengirim jawaban (state-specific).
import { useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Pesan, usePopUp } from '@/components/ui';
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
import { ChatBubble, TitikMerah, PanelChat } from '@/components/ui/ChatBubble';

const KOMPONEN = {
  dahi_kata: DahiKata, tabu: Tabu, penyusup: Penyusup, bom_chaos: BomChaos, bom_estafet: BomEstafet,
  cari_barang: Carian, sebut_3: SebutTiga, suara_terbalik: SuaraTerbalik,
  tebak_angka: TebakAngka, cocokkan_warna: CocokkanWarna, racik_warna: RacikWarna, jujur_berani: JujurBerani, memori: Memori, campur: Campur,
};
// Dahi Kata hanya cocok di mode 1 HP (offline); tidak ditampilkan di daftar game online (lihat Lobby.jsx).

export default function GameRouter() {
  const { gameState: s, idPemain, daftarGame, chat, kirimChat, keluarDariGame } = usePermainan();
  const { tanya } = usePopUp();
  const [chatBuka, setChatBuka] = useState(false);
  const [terakhirDilihat, setTerakhirDilihat] = useState(Date.now());
  if (!s) return <Layar><Pesan emoji="⏳" judul="Menyiapkan permainan…" /></Layar>;
  const Komponen = KOMPONEN[s.jenis];
  const meta = daftarGame.find((g) => g.id === s.jenis);
  const pesanBaru = chat.some((m) => m.t > terakhirDilihat);

  // Daftar pemain lain yang sudah "mengunci/mengirim jawaban" (s.sudahKirim bila ada).
  const sudahKunci = (s.sudahKirim || []).filter((id) => id !== idPemain);
  const namaYangKunci = (s.pemain || []).filter((p) => sudahKunci.includes(p.id));

  async function klikKeluar() {
    const ya = await tanya({ judul: 'Keluar dari game?', isi: 'Kamu akan meninggalkan permainan & otomatis dihapus dari daftar pemain.', emoji: '🚪' });
    if (ya) keluarDariGame();
  }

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

      {/* Tombol keluar dari game (pojok kiri-atas), chat (kanan-bawah) */}
      <button onClick={klikKeluar} aria-label="Keluar dari game"
        className="fixed left-3 top-[max(0.5rem,env(safe-area-inset-top))] z-[85] grid h-11 w-11 place-items-center rounded-full border-4 border-[#1A1033] bg-[#FF5CA8] text-xl font-black text-white shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]">✕</button>
      <button onClick={() => { setChatBuka(true); setTerakhirDilihat(Date.now()); }} aria-label="Buka chat"
        className="fixed right-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[85] grid h-14 w-14 place-items-center rounded-full border-4 border-[#1A1033] bg-[#FFE14D] text-2xl shadow-[4px_4px_0_#1A1033] active:translate-y-[2px]">
        💬 <TitikMerah adaBaru={pesanBaru} />
      </button>
      <ChatBubble chat={chat} terakhirDilihat={terakhirDilihat} onLihat={(t) => setTerakhirDilihat(t)} />
      {chatBuka && <PanelChat chat={chat} idPemain={idPemain} onKirim={kirimChat} onTutup={() => setChatBuka(false)} />}

      {/* Indikator "menonton pemain yang sudah kunci jawaban" — muncul saat ada pemain lain yang sudah kirim. */}
      {namaYangKunci.length > 0 && (
        <div className="fixed left-1/2 bottom-[max(5rem,calc(5rem+env(safe-area-inset-bottom)))] z-[80] -translate-x-1/2 rounded-full border-4 border-[#1A1033] bg-white px-4 py-1 text-sm font-black shadow-[3px_3px_0_#1A1033]">
          👀 Sudah jawab: {namaYangKunci.map((p) => `${p.avatar} ${p.nama}`).join(', ')}
        </div>
      )}
    </div>
  );
}
