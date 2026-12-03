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
import LemonCepat from './LemonCepat';
import SambungGambar from './SambungGambar';
import Campur from './Campur';
import DynamicScoreboard from './DynamicScoreboard';

const KOMPONEN = {
  dahi_kata: DahiKata, tabu: Tabu, penyusup: Penyusup, bom_estafet: BomEstafet,
  cari_barang: Carian, sebut_3: SebutTiga, suara_terbalik: SuaraTerbalik,
  tebak_angka: TebakAngka, cocokkan_warna: CocokkanWarna, racik_warna: RacikWarna, jujur_berani: JujurBerani, memori: Memori,
  tebak_gambar: TebakGambar, gambar_cepat: GambarCepat, budget_100: Budget100,
  lemon_cepat: LemonCepat, sambung_gambar: SambungGambar, campur: Campur,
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
    <div className="flex min-h-dvh flex-col" style={{ background: meta?.warna ?? '#F4F7FC', '--bar': 'calc(4rem + env(safe-area-inset-top))' }}>
      <ChatBubble chat={chat} terakhirDilihat={terakhirBaca} />

      <div className="mx-auto flex h-[calc(4rem+env(safe-area-inset-top))] w-full max-w-lg shrink-0 items-end px-3 pb-2">
        <div className="flex w-full items-center gap-1.5 rounded-2xl border border-slate-900/10 bg-white/90 px-2 py-1.5 text-slate-900 shadow-sm backdrop-blur-md">
          <button
            type="button"
            onClick={keluarGame}
            aria-label="Keluar dari game"
            className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-rose-500 px-2.5 text-xs font-extrabold text-white shadow-sm active:scale-95"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Keluar</span>
          </button>

          <DynamicScoreboard ringkas bicaraMap={bicaraMap} />

          {bisaTonton && (
            <button
              type="button"
              onClick={() => { putarSuara('cassetteOpen', { volume: 0.7 }); setBukaTonton(true); }}
              aria-label="Tonton pemain lain"
              title="Pantau pemain lain"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-amber-400 text-slate-950 shadow-sm active:scale-95"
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
            className={`relative grid h-8 w-8 shrink-0 place-items-center rounded-xl shadow-sm active:scale-95 ${
              aktifVoice
                ? (modeMic === 'buka' || voice?.pttTekan ? 'bg-emerald-500 text-white' : 'bg-amber-400 text-slate-950')
                : 'bg-slate-100 text-slate-700'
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
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border border-white bg-emerald-500" />
            )}
          </button>

          <button
            type="button"
            onClick={() => { putarSuara('panelTap', { volume: 0.6 }); beritahu({ gameId: meta?.id, gambar: meta?.gambar, judul: `Cara main ${meta?.nama || 'Game'}`, isi: meta?.deskripsi || 'Ikuti instruksi permainan di layar.' }); }}
            aria-label={`Cara bermain ${meta?.nama || 'game'}`}
            title="Cara bermain"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-amber-400 text-slate-950 shadow-sm active:scale-95"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setBukaChat(true)}
            aria-label="Buka chat room"
            title="Chat room"
            className="relative grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-700 shadow-sm active:scale-95"
          >
            <MessageCircle className="h-4 w-4" />
            <TitikMerah adaBaru={adaChatBaru} />
          </button>
        </div>
      </div>

      {bukaVoice && (
        <div className="mx-auto w-full max-w-lg px-3 pb-1.5">
          <VoiceBar ringkas onBukaChat={() => { setBukaVoice(false); setBukaChat(true); }} />
        </div>
      )}

      <div key={`${s.jenis}-${s.fase}`} className="anim-layar flex-1">
        {Komponen ? <Komponen s={s} meta={meta} /> : <Layar><Pesan emoji="🤔" judul="Game tidak dikenal" /></Layar>}
      </div>

      {reaksi.length > 0 && (
        <div className="pointer-events-none fixed bottom-20 right-3 z-[92] flex flex-col items-end gap-1.5">
          {reaksi.slice(-4).map((r) => (
            <div key={r.key} className="anim-naik flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-extrabold text-slate-900 shadow-md">
              <span className="text-base">{r.emoji}</span>
              <span>{r.nama}</span>
            </div>
          ))}
        </div>
      )}

      {s.penonton && (
        <div className="mx-auto flex w-full max-w-lg shrink-0 items-center justify-between gap-2 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <span className="text-xs font-extrabold text-slate-800">👁️ Reaksi Pengamat:</span>
          <div className="flex gap-1.5">
            {REAKSI_PENGAMAT.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => { putarSuara('whoosh', { volume: 0.6 }); kirimReaksi(em); }}
                className="grid h-10 w-10 place-items-center rounded-xl bg-white/90 text-lg shadow-sm active:scale-95"
              >
                {em}
              </button>
            ))}
          </div>
        </div>
      )}

      {bukaTonton && (
        <div className="fixed inset-0 z-[98] flex items-end justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:items-center" role="dialog" aria-label="Tonton pemain lain" onClick={() => setBukaTonton(false)}>
          <div className="anim-pop flex w-full max-w-md flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-4 text-slate-900 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-extrabold leading-tight">Pantau Pemain</h3>
                <p className="text-xs font-semibold tabular-nums text-slate-500">
                  {meta?.nama || s.jenis} · Fase {s.fase}
                  {s.rondeKe ? ` · Ronde ${s.rondeKe}/${s.total}` : s.giliran ? ` · Giliran ${s.giliran}/${s.total}` : ''}
                </p>
              </div>
              <button
                onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setBukaTonton(false); }}
                aria-label="Tutup pantauan"
                className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-rose-500 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex max-h-[48dvh] flex-col gap-1.5 overflow-y-auto pr-0.5">
              {daftarTonton.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2 rounded-2xl bg-slate-50 px-3 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="text-lg">{p.avatar}</span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold">{p.nama}{p.id === idPemain ? ' (kamu)' : ''}</p>
                      <p className="text-[11px] font-semibold text-slate-500">
                        {p.tersingkir ? 'Tersingkir' : p.sudah ? 'Sudah kirim' : 'Sedang bermain…'}
                      </p>
                    </div>
                  </div>
                  {p.hex ? (
                    <span className="h-7 w-11 shrink-0 rounded-lg border border-slate-200" style={{ background: p.hex }} title={p.hex} />
                  ) : (
                    <span className={`shrink-0 rounded-xl px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${p.sudah ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                      {p.sudah ? 'Siap' : `${p.skor ?? 0} pts`}
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
              <span className="text-xs font-extrabold text-slate-500">Kirim Reaksi</span>
              <div className="flex gap-1.5">
                {REAKSI_PENGAMAT.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => { putarSuara('whoosh', { volume: 0.6 }); kirimReaksi(em); }}
                    className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-base hover:bg-slate-200 active:scale-95"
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

