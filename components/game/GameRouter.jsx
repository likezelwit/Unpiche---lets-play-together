'use client';
// Memilih komponen layar berdasarkan `gameState.jenis` yang dikirim server.
// Untuk mode Campur, `jenis` berganti mengikuti mini-game yang sedang berjalan.
import { useEffect, useState } from 'react';
import { Eye, HelpCircle, LogOut, MessageCircle, Mic, MicOff, VolumeX, X } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { useVoice } from '@/context/VoiceContext';
import { Layar, Pesan, usePopUp } from '@/components/ui';
import { ChatBubble, PanelChat, TitikMerah } from '@/components/ui/ChatBubble';
import VoiceBar from '@/components/ui/VoiceBar';
import { putarSuara } from '@/lib/efek';
import DahiKata from './DahiKata';
import Tabu from './Tabu';
import Penyusup from './Penyusup';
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
  dahi_kata: DahiKata, tabu: Tabu, penyusup: Penyusup, bom_estafet: BomEstafet,
  cari_barang: Carian, sebut_3: SebutTiga, suara_terbalik: SuaraTerbalik,
  tebak_angka: TebakAngka, cocokkan_warna: CocokkanWarna, racik_warna: RacikWarna, jujur_berani: JujurBerani, memori: Memori,
  tebak_gambar: TebakGambar, gambar_cepat: GambarCepat, budget_100: Budget100, campur: Campur,
};

const REAKSI_PENGAMAT = ['👏', '🔥', '😂', '😱', '👀'];

export default function GameRouter() {
  const { gameState: s, idPemain, daftarGame, chat, reaksi, kirimChat, kirimReaksi, keluar } = usePermainan();
  const voice = useVoice();
  const { tanya, beritahu } = usePopUp();
  const [bukaChat, setBukaChat] = useState(false);
  const [bukaTonton, setBukaTonton] = useState(false);
  const [bukaVoice, setBukaVoice] = useState(false);
  const [terakhirBaca, setTerakhirBaca] = useState(0);

  const bicaraMap = voice?.bicaraMap || {};
  const aktifVoice = Boolean(voice?.aktifVoice);
  const modeMic = voice?.modeMic || 'mati';
  const speakerAktif = voice?.speakerAktif ?? true;
  const adaYangBicara = Object.values(bicaraMap).some(Boolean);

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
    <div className="flex min-h-dvh flex-col" style={{ background: meta?.warna ?? '#FFF8E7', '--bar': 'calc(3.5rem + env(safe-area-inset-top))' }}>
      <ChatBubble chat={chat} terakhirDilihat={terakhirBaca} />

      {/* Bar atas standar: Keluar, Skor mini (indikator bicara/putus), Tonton, Voice, Bantuan, Chat */}
      <div className="mx-auto flex h-[calc(3.5rem+env(safe-area-inset-top))] w-full max-w-md shrink-0 items-end gap-1.5 px-3 pb-1.5 text-[#1A1033]">
        <button
          type="button"
          onClick={keluarGame}
          aria-label="Keluar dari game"
          className="inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border-2 border-[#1A1033] bg-[#FF5CA8] px-2.5 text-xs font-black text-white shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Keluar</span>
        </button>

        <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5" aria-label="Skor">
          {s.penonton && (
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-2 border-[#1A1033] bg-[#FFE14D] px-2 py-0.5 text-[11px] font-black">
              <Eye className="h-3 w-3" />
              Pengamat
            </span>
          )}
          {s.campur && (
            <span className="shrink-0 whitespace-nowrap rounded-full border-2 border-[#1A1033] bg-white px-2 py-0.5 text-[11px] font-black tabular-nums">
              🎲 {s.campur.ke}/{s.campur.dari}
            </span>
          )}
          {(s.papanSkor ?? []).map((p) => {
            const bicara = Boolean(p.terhubung && bicaraMap[p.id]);
            return (
              <span
                key={p.id}
                className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-2 border-[#1A1033] px-2 py-0.5 text-xs font-black tabular-nums ${
                  p.id === idPemain ? 'bg-[#1A1033] text-white' : 'bg-white'
                } ${bicara ? 'ring-2 ring-[#16A34A]' : ''} ${p.terhubung ? '' : 'opacity-45'}`}
              >
                {bicara && <Mic className="h-3 w-3 text-[#2EE6A6]" />}
                <span>{p.avatar} {p.nama} {p.skor}</span>
              </span>
            );
          })}
        </div>

        {bisaTonton && (
          <button
            type="button"
            onClick={() => { putarSuara('cassetteOpen', { volume: 0.7 }); setBukaTonton(true); }}
            aria-label="Tonton pemain lain"
            title="Pantau pemain lain"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-[#1A1033] bg-[#FFE14D] text-[#1A1033] shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
          >
            <Eye className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => { putarSuara('panelTap1', { volume: 0.55 }); setBukaVoice((v) => !v); }}
          aria-label="Kontrol Voice Chat"
          aria-expanded={bukaVoice}
          title="Voice Chat"
          className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-[#1A1033] shadow-[2px_2px_0_#1A1033] active:translate-y-[1px] ${
            aktifVoice
              ? (modeMic === 'buka' || voice?.pttTekan ? 'bg-[#2EE6A6] text-[#1A1033]' : 'bg-[#FFE14D] text-[#1A1033]')
              : 'bg-white text-[#1A1033]'
          }`}
        >
          {!speakerAktif && aktifVoice ? (
            <VolumeX className="h-4 w-4" />
          ) : aktifVoice && modeMic === 'mati' ? (
            <MicOff className="h-4 w-4" />
          ) : (
            <Mic className="h-4 w-4" />
          )}
          {adaYangBicara && (
            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border border-[#1A1033] bg-[#16A34A]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => { putarSuara('panelTap', { volume: 0.6 }); beritahu({ gameId: meta?.id, gambar: meta?.gambar, judul: `Cara main ${meta?.nama || 'Game'}`, isi: meta?.deskripsi || 'Ikuti instruksi permainan di layar.' }); }}
          aria-label={`Cara bermain ${meta?.nama || 'game'}`}
          title="Cara bermain"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-[#1A1033] bg-[#FFE14D] text-[#1A1033] shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setBukaChat(true)}
          aria-label="Buka chat room"
          title="Chat room"
          className="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-[#1A1033] bg-white text-[#1A1033] shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
        >
          <MessageCircle className="h-4 w-4" />
          <TitikMerah adaBaru={adaChatBaru} />
        </button>
      </div>

      {/* Bar kontrol Voice ringkas yang bisa dibuka-tutup saat bermain */}
      {bukaVoice && (
        <div className="mx-auto w-full max-w-md px-3 pb-1.5">
          <VoiceBar ringkas onBukaChat={() => { setBukaVoice(false); setBukaChat(true); }} />
        </div>
      )}

      <div key={`${s.jenis}-${s.fase}`} className="anim-layar flex-1">
        {Komponen ? <Komponen s={s} meta={meta} /> : <Layar><Pesan emoji="🤔" judul="Game tidak dikenal" /></Layar>}
      </div>

      {/* Floating reaksi pengamat */}
      {reaksi.length > 0 && (
        <div className="pointer-events-none fixed bottom-20 right-3 z-[92] flex flex-col items-end gap-1.5">
          {reaksi.slice(-4).map((r) => (
            <div key={r.key} className="anim-naik flex items-center gap-1.5 rounded-full border-2 border-[#1A1033] bg-white/95 px-3 py-1 text-xs font-black text-[#1A1033] shadow-[3px_3px_0_#1A1033]">
              <span className="text-base">{r.emoji}</span>
              <span>{r.nama}</span>
            </div>
          ))}
        </div>
      )}

      {/* Bar reaksi cepat khusus pengamat */}
      {s.penonton && (
        <div className="mx-auto flex w-full max-w-md shrink-0 items-center justify-between gap-2 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <span className="text-xs font-black text-[#1A1033]">👁️ Reaksi Pengamat:</span>
          <div className="flex gap-1.5">
            {REAKSI_PENGAMAT.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => { putarSuara('whoosh', { volume: 0.6 }); kirimReaksi(em); }}
                className="grid h-10 w-10 place-items-center rounded-xl border-2 border-[#1A1033] bg-white text-lg shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
              >
                {em}
              </button>
            ))}
          </div>
        </div>
      )}

      {bukaTonton && (
        <div className="fixed inset-0 z-[98] flex items-end justify-center bg-[#1A1033]/75 p-3 sm:items-center" role="dialog" aria-label="Tonton pemain lain" onClick={() => setBukaTonton(false)}>
          <div className="anim-pop flex w-full max-w-md flex-col gap-2.5 rounded-3xl border-4 border-[#1A1033] bg-[#FFF8E7] p-4 text-[#1A1033] shadow-[6px_6px_0_#1A1033]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-black leading-tight">Pantau Pemain</h3>
                <p className="text-xs font-bold tabular-nums opacity-70">
                  {meta?.nama || s.jenis} · Fase {s.fase}
                  {s.rondeKe ? ` · Ronde ${s.rondeKe}/${s.total}` : s.giliran ? ` · Giliran ${s.giliran}/${s.total}` : ''}
                </p>
              </div>
              <button
                onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setBukaTonton(false); }}
                aria-label="Tutup pantauan"
                className="grid h-9 w-9 place-items-center rounded-xl border-2 border-[#1A1033] bg-[#FF5CA8] text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex max-h-[48dvh] flex-col gap-1.5 overflow-y-auto pr-0.5">
              {daftarTonton.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#1A1033] bg-white px-3 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="text-lg">{p.avatar}</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-black">{p.nama}{p.id === idPemain ? ' (kamu)' : ''}</p>
                      <p className="text-[11px] font-bold opacity-70">
                        {p.tersingkir ? 'Tersingkir' : p.sudah ? 'Sudah kirim' : 'Sedang bermain…'}
                      </p>
                    </div>
                  </div>
                  {p.hex ? (
                    <span className="h-7 w-11 shrink-0 rounded-lg border-2 border-[#1A1033]" style={{ background: p.hex }} title={p.hex} />
                  ) : (
                    <span className={`shrink-0 rounded-lg border-2 border-[#1A1033] px-2 py-0.5 text-xs font-black tabular-nums ${p.sudah ? 'bg-[#DDF7EE] text-[#15803D]' : 'bg-[#FFE14D]'}`}>
                      {p.sudah ? 'Siap' : `${p.skor ?? 0} pts`}
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 border-t-2 border-[#1A1033]/15 pt-2">
              <span className="text-xs font-black opacity-75">Kirim Reaksi</span>
              <div className="flex gap-1.5">
                {REAKSI_PENGAMAT.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => { putarSuara('whoosh', { volume: 0.6 }); kirimReaksi(em); }}
                    className="grid h-9 w-9 place-items-center rounded-xl border-2 border-[#1A1033] bg-white text-base active:translate-y-[1px]"
                  >
                    {em}
                  </button>
                ))}
              </div>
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

