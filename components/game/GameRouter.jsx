'use client';
// Memilih komponen layar berdasarkan `gameState.jenis` yang dikirim server.
// Untuk mode Campur, `jenis` berganti mengikuti mini-game yang sedang berjalan.
import { useEffect, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Kartu, Layar, Pesan, usePopUp } from '@/components/ui';
import { ChatBubble, PanelChat, TitikMerah } from '@/components/ui/ChatBubble';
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
import TebakGambar from './TebakGambar';
import GambarCepat from './GambarCepat';
import Budget100 from './Budget100';
import Campur from './Campur';

const KOMPONEN = {
  dahi_kata: DahiKata, tabu: Tabu, penyusup: Penyusup, bom_chaos: BomChaos, bom_estafet: BomEstafet,
  cari_barang: Carian, sebut_3: SebutTiga, suara_terbalik: SuaraTerbalik,
  tebak_angka: TebakAngka, cocokkan_warna: CocokkanWarna, racik_warna: RacikWarna, jujur_berani: JujurBerani, memori: Memori,
  tebak_gambar: TebakGambar, gambar_cepat: GambarCepat, budget_100: Budget100, campur: Campur,
};

export default function GameRouter() {
  const { gameState: s, idPemain, daftarGame, chat, kirimChat, keluar } = usePermainan();
  const { tanya, beritahu } = usePopUp();
  const [bukaChat, setBukaChat] = useState(false);
  const [bukaTonton, setBukaTonton] = useState(false);
  const [terakhirBaca, setTerakhirBaca] = useState(0);

  const terakhirPesan = chat[chat.length - 1];
  const adaChatBaru = Boolean(terakhirPesan && terakhirPesan.t > terakhirBaca && !bukaChat);
  useEffect(() => {
    if (bukaChat && terakhirPesan) setTerakhirBaca(terakhirPesan.t);
  }, [bukaChat, terakhirPesan]);

  if (!s) return <Layar><Pesan emoji="⏳" judul="Menyiapkan permainan…" /></Layar>;
  const Komponen = KOMPONEN[s.jenis];
  const meta = daftarGame.find((g) => g.id === s.jenis);

  // Tampilkan tombol "Tonton pemain lain" bila pemain sudah mengunci/kirim jawaban, tersingkir, atau sedang menonton.
  const bisaTonton = Boolean(
    s.penonton ||
    s.sayaKunci ||
    s.sayaSudah ||
    s.suaraSaya ||
    (Array.isArray(s.sudahKirim) && s.sudahKirim.includes(idPemain)) ||
    s.sayaHidup === false
  );

  const daftarTonton = Array.isArray(s.progresPemain) && s.progresPemain.length > 0
    ? s.progresPemain
    : (s.papanSkor ?? []).map((p) => {
        const sudah =
          (Array.isArray(s.sudahKirim) && s.sudahKirim.includes(p.id)) ||
          (Array.isArray(s.sudahVote) && s.sudahVote.includes(p.id));
        const tersingkir = Array.isArray(s.hidup) && !s.hidup.includes(p.id);
        return { id: p.id, nama: p.nama, avatar: p.avatar, sudah, tersingkir, skor: p.skor };
      });

  const keluarGame = async () => {
    const ok = await tanya({
      judul: 'Keluar dari permainan?',
      isi: 'Kamu akan langsung keluar dari ruangan dan dihapus dari daftar pemain.',
      emoji: '🚪',
      labelYa: 'Ya, keluar',
      labelTidak: 'Lanjut main',
    });
    if (ok) keluar();
  };

  return (
    <div className="flex min-h-dvh flex-col" style={{ background: meta?.warna ?? '#FFF8E7', '--bar': 'calc(3.25rem + env(safe-area-inset-top))' }}>
      <ChatBubble chat={chat} terakhirDilihat={terakhirBaca} />

      {/* Bar atas: Tombol Keluar, Tonton pemain (bila sudah kunci/menonton), Chat + titik merah, & Skor mini */}
      <div className="mx-auto flex h-[calc(3.25rem+env(safe-area-inset-top))] w-full max-w-md shrink-0 items-end gap-2 px-3 pb-1.5 text-[#1A1033]">
        <button
          type="button"
          onClick={keluarGame}
          aria-label="Keluar dari game"
          className="min-h-[36px] shrink-0 rounded-xl border-2 border-[#1A1033] bg-[#FF5CA8] px-2.5 text-xs font-black text-white shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
        >
          ✕ Keluar
        </button>

        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5" aria-label="Skor">
          {s.penonton && (
            <span className="shrink-0 rounded-full border-2 border-[#1A1033] bg-[#FFE14D] px-2 py-0.5 text-xs font-black">
              👁️ Menonton
            </span>
          )}
          {s.campur && (
            <span className="shrink-0 rounded-full border-2 border-[#1A1033] bg-white px-2 py-0.5 text-xs font-black">
              🎲 {s.campur.ke}/{s.campur.dari}
            </span>
          )}
          {(s.papanSkor ?? []).map((p) => (
            <span key={p.id} className={`shrink-0 rounded-full border-2 border-[#1A1033] px-2 py-0.5 text-xs font-black ${p.id === idPemain ? 'bg-[#1A1033] text-white' : 'bg-white'} ${p.terhubung ? '' : 'opacity-40'}`}>
              {p.avatar} {p.nama} {p.skor}
            </span>
          ))}
        </div>

        {bisaTonton && (
          <button
            type="button"
            onClick={() => setBukaTonton(true)}
            aria-label="Tonton pemain lain"
            className="min-h-[36px] shrink-0 rounded-xl border-2 border-[#1A1033] bg-[#FFE14D] px-2.5 text-xs font-black text-[#1A1033] shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
          >
            👁️ Tonton
          </button>
        )}

        <button
          type="button"
          onClick={() => beritahu({ gambar: meta?.gambar, judul: `Cara main ${meta?.nama || 'Game'}`, isi: meta?.deskripsi || 'Ikuti instruksi permainan di layar.' })}
          aria-label={`Cara bermain ${meta?.nama || 'game'}`}
          title="Cara bermain"
          className="min-h-[36px] min-w-[36px] shrink-0 rounded-xl border-2 border-[#1A1033] bg-[#FFE14D] px-2 text-xs font-black text-[#1A1033] shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
        >
          ?
        </button>

        <button
          type="button"
          onClick={() => setBukaChat(true)}
          aria-label="Buka chat room"
          className="relative min-h-[36px] shrink-0 rounded-xl border-2 border-[#1A1033] bg-white px-2.5 text-xs font-black text-[#1A1033] shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
        >
          💬
          <TitikMerah adaBaru={adaChatBaru} />
        </button>
      </div>

      <div key={`${s.jenis}-${s.fase}`} className="anim-layar flex-1">
        {Komponen ? <Komponen s={s} meta={meta} /> : <Layar><Pesan emoji="🤔" judul="Game tidak dikenal" /></Layar>}
      </div>

      {bukaTonton && (
        <div className="fixed inset-0 z-[98] flex items-end justify-center bg-[#1A1033]/80 p-3 sm:items-center" role="dialog" aria-label="Tonton pemain lain">
          <div className="anim-pop flex w-full max-w-md flex-col gap-3 rounded-3xl border-4 border-[#1A1033] bg-[#FFF8E7] p-4 text-[#1A1033] shadow-[6px_6px_0_#1A1033]">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-black">👁️ Pantau Pemain Lain</h3>
              <button onClick={() => setBukaTonton(false)} aria-label="Tutup pantauan"
                className="min-h-[40px] rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-3 font-black text-white">✕</button>
            </div>
            <p className="text-xs font-bold opacity-75">
              {s.penonton
                ? 'Kamu sedang dalam mode menonton.'
                : 'Kamu sudah mengunci / menyelesaikan giliranmu. Lihat progres pemain lainnya:'}
            </p>
            <div className="flex max-h-[55dvh] flex-col gap-2 overflow-y-auto">
              {daftarTonton.map((p) => (
                <Kartu key={p.id} className="flex items-center justify-between !p-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="text-xl">{p.avatar}</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-black">{p.nama}{p.id === idPemain ? ' (kamu)' : ''}</p>
                      <p className="text-xs font-bold opacity-75">
                        {p.tersingkir ? '👻 Tersingkir' : p.sudah ? '✅ Sudah kirim / kunci' : '⏳ Masih bermain…'}
                      </p>
                    </div>
                  </div>
                  {p.hex ? (
                    <span className="h-8 w-12 shrink-0 rounded-lg border-2 border-[#1A1033]" style={{ background: p.hex }} title={p.hex} />
                  ) : (
                    <span className="shrink-0 rounded-full border-2 border-[#1A1033] bg-[#FFE14D] px-2.5 py-0.5 text-xs font-black">
                      {p.sudah ? '✔ Siap' : '…'}
                    </span>
                  )}
                </Kartu>
              ))}
            </div>
          </div>
        </div>
      )}

      {bukaChat && (
        <PanelChat
          chat={chat}
          idPemain={idPemain}
          onKirim={(t) => { kirimChat(t); setTerakhirBaca(Date.now() + 1000); }}
          onTutup={() => setBukaChat(false)}
        />
      )}
    </div>
  );
}

