'use client';
// Memilih komponen layar berdasarkan `gameState.jenis` yang dikirim server.
// Untuk mode Campur, `jenis` berganti mengikuti mini-game yang sedang berjalan.
import { useEffect, useState } from 'react';
import { ChevronLeft, Eye, LogOut, MessageCircle, Mic, MicOff, Square, VolumeX, X } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { useVoice } from '@/context/VoiceContext';
import { Layar, Pesan, Tombol, usePopUp } from '@/components/ui';
import { ChatBubble, PanelChat, TitikMerah } from '@/components/ui/ChatBubble';
import VoiceBar from '@/components/ui/VoiceBar';
import { catatRiwayatMain } from '@/components/offline/daftar';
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
import DrawIt from './DrawIt';
import Snakes from './Snakes';
import TowerBlocks from './TowerBlocks';
import Bomberman from './Bomberman';
import TypingRace from './TypingRace';
import SpeedBoat from './SpeedBoat';
import Campur from './Campur';

const KOMPONEN = {
  dahi_kata: DahiKata, tabu: Tabu, penyusup: Penyusup, bom_estafet: BomEstafet,
  cari_barang: Carian, sebut_3: SebutTiga, suara_terbalik: SuaraTerbalik,
  tebak_angka: TebakAngka, cocokkan_warna: CocokkanWarna, racik_warna: RacikWarna, jujur_berani: JujurBerani, memori: Memori,
  tebak_gambar: TebakGambar, gambar_cepat: GambarCepat, budget_100: Budget100,
  lemon_cepat: LemonCepat, sambung_gambar: SambungGambar,
  draw_it: DrawIt, snakes: Snakes, tower_blocks: TowerBlocks, bomberman: Bomberman,
  typing_race: TypingRace, speed_boat: SpeedBoat, campur: Campur,
};

const REAKSI_PENGAMAT = ['👏', '🔥', '😂', '😱', '👀'];

export default function GameRouter() {
  const {
    gameState: s, room, idPemain, daftarGame, chat, reaksi, kirimChat, kirimReaksi, keluar,
    bisaKickHost, sisaKickHostDetik, kickHostVote,
    ajukanHentikanGame, jawabHentikanGame, batalHentikanGame,
  } = usePermainan();
  const voice = useVoice();
  const { tanya, beritahu } = usePopUp();
  const [bukaChat, setBukaChat] = useState(false);
  const [bukaTonton, setBukaTonton] = useState(false);
  const [bukaVoice, setBukaVoice] = useState(false);
  const [bukaOpsiKeluarHost, setBukaOpsiKeluarHost] = useState(false);
  const [menungguLama, setMenungguLama] = useState(false);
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

  useEffect(() => {
    if (s) {
      setMenungguLama(false);
      if (room?.mode) catatRiwayatMain(room.mode);
      return;
    }
    const t = setTimeout(() => setMenungguLama(true), 8000);
    return () => clearTimeout(t);
  }, [s, room?.mode]);

  if (!s) {
    return (
      <Layar>
        <button
          type="button"
          onClick={keluar}
          aria-label="Keluar dari ruangan"
          className="fixed left-3 top-[max(0.75rem,env(safe-area-inset-top))] z-20 grid h-11 w-11 place-items-center rounded-2xl border border-slate-200 bg-white text-slate-800 shadow-md active:scale-95"
        >
          <ChevronLeft className="h-6 w-6" strokeWidth={2.75} />
        </button>
        <Pesan
          emoji="⏳"
          judul="Menyiapkan permainan…"
          isi={menungguLama ? 'Permainan belum merespons. Kamu bisa keluar ke beranda sekarang.' : undefined}
        />
        <div className="mx-auto w-full max-w-xs pb-6">
          <Tombol warna="#EF4444" onClick={keluar}>
            Keluar ke Beranda
          </Tombol>
        </div>
      </Layar>
    );
  }
  const Komponen = KOMPONEN[s.jenis];
  const meta = daftarGame.find((g) => g.id === s.jenis);
  const sayaHost = room?.idHost === idPemain;
  const semuaPemain = room?.pemain || [];
  const sayaData = semuaPemain.find((p) => p.id === idPemain);
  const hostData = semuaPemain.find((p) => p.id === room?.idHost);
  const hostTerputus = Boolean(!hostData || !hostData.terhubung);
  const lainAktifKick = semuaPemain.filter((p) => p.id !== room?.idHost && p.terhubung);
  const targetKickHost = Math.max(1, Math.min(lainAktifKick.length || 1, Math.ceil(semuaPemain.length / 4)));
  const jumlahVoteKickHost = lainAktifKick.filter((p) => p.voteKickHost === room?.idHost).length;
  const kickHostInfo = !sayaHost && semuaPemain.length > 1 && (bisaKickHost || (hostTerputus && sisaKickHostDetik > 0))
    ? {
        tampil: bisaKickHost,
        sisaDetik: sisaKickHostDetik,
        sudahVote: Boolean(sayaData?.voteKickHost === room?.idHost),
        jumlah: jumlahVoteKickHost,
        target: targetKickHost,
        onVote: kickHostVote,
      }
    : null;

  const hv = room?.hentikanVote;
  const aktifMainHv = semuaPemain.filter((p) => p.terhubung && !p.penonton);
  const lainAktifHv = aktifMainHv.filter((p) => p.id !== room?.idHost);
  const setujuLainHv = hv ? lainAktifHv.filter((p) => p.voteHentikan?.id === hv.id && p.voteHentikan?.setuju === true).length : 0;
  const targetHv = Math.max(1, Math.ceil(aktifMainHv.length / 2));
  const totalSetujuHv = 1 + setujuLainHv;
  const sayaSudahVoteHv = Boolean(hv && sayaData?.voteHentikan?.id === hv.id);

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
    if (sayaHost) {
      putarSuara('cassetteOpen', { volume: 0.65 });
      setBukaOpsiKeluarHost(true);
      return;
    }
    const ok = await tanya({
      judul: 'Keluar dari permainan?',
      isi: 'Kamu akan langsung keluar dari ruangan dan dihapus dari daftar pemain.',
      emoji: '🚪',
      labelYa: 'Ya, keluar',
      labelTidak: 'Lanjut main',
    });
    if (ok) keluar();
  };

  const layarKhusus = s.jenis === 'penyusup';
  const bukaCaraMain = () => {
    putarSuara('panelTap', { volume: 0.6 });
    beritahu({
      gameId: meta?.id,
      gambar: meta?.gambar,
      judul: `Cara main ${meta?.nama || 'Game'}`,
      isi: meta?.deskripsi || 'Ikuti instruksi permainan di layar.',
    });
  };
  const arenaKontrol = {
    bisaTonton,
    adaChatBaru,
    kickHostInfo,
    onKeluar: keluarGame,
    onBukaCaraMain: bukaCaraMain,
    onBukaVoice: () => { putarSuara('panelTap1', { volume: 0.55 }); setBukaVoice((v) => !v); },
    onBukaTonton: () => { putarSuara('cassetteOpen', { volume: 0.7 }); setBukaTonton(true); },
    onBukaChat: () => setBukaChat(true),
  };

  return (
    <div
      className="relative flex h-dvh flex-col overflow-hidden"
      style={{
        background: layarKhusus ? '#134BB2' : (meta?.warna ?? '#F4F7FC'),
        '--bar': '0px',
      }}
    >
      <ChatBubble chat={chat} terakhirDilihat={terakhirBaca} />

      {!layarKhusus && (
        <>
          <button
            type="button"
            onClick={keluarGame}
            aria-label="Keluar dari game"
            className="fixed left-3 top-[max(0.55rem,env(safe-area-inset-top))] z-[45] grid h-11 w-11 place-items-center rounded-2xl border border-white/25 bg-slate-900/60 text-white shadow-lg backdrop-blur-md transition hover:bg-slate-900/80 active:scale-95"
          >
            <ChevronLeft className="h-6 w-6" strokeWidth={2.75} />
          </button>

          <div className="fixed right-3 top-[max(4.4rem,calc(env(safe-area-inset-top)+3.9rem))] z-[35] flex flex-col gap-2">
            {bisaTonton && (
              <button
                type="button"
                onClick={arenaKontrol.onBukaTonton}
                aria-label="Tonton pemain lain"
                title="Pantau pemain lain"
                className="grid h-11 w-11 place-items-center rounded-2xl border border-amber-300/60 bg-amber-400 text-slate-950 shadow-lg active:scale-95"
              >
                <Eye className="h-5 w-5" />
              </button>
            )}

            <button
              type="button"
              onClick={arenaKontrol.onBukaVoice}
              aria-label="Kontrol Voice Chat"
              aria-expanded={bukaVoice}
              title="Voice Chat"
              className={`relative grid h-11 w-11 place-items-center rounded-2xl border shadow-lg backdrop-blur-md active:scale-95 ${
                aktifVoice
                  ? (modeMic === 'buka' || voice?.pttTekan
                    ? 'border-emerald-300/60 bg-emerald-500 text-white'
                    : 'border-amber-300/60 bg-amber-400 text-slate-950')
                  : 'border-white/20 bg-slate-900/55 text-white'
              }`}
            >
              {!speakerAktif && aktifVoice ? (
                <VolumeX className="h-5 w-5" />
              ) : aktifVoice && modeMic === 'mati' ? (
                <MicOff className="h-5 w-5" />
              ) : (
                <Mic className="h-5 w-5" />
              )}
              {adaYangBicara && (
                <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-slate-900 bg-emerald-400" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setBukaChat(true)}
              aria-label="Buka chat room"
              title="Chat room"
              className="relative grid h-11 w-11 place-items-center rounded-2xl border border-white/20 bg-slate-900/55 text-white shadow-lg backdrop-blur-md active:scale-95"
            >
              <MessageCircle className="h-5 w-5" />
              <TitikMerah adaBaru={adaChatBaru} />
            </button>
          </div>
        </>
      )}

      {bukaVoice && (
        <div className="fixed left-1/2 top-[max(3.75rem,calc(env(safe-area-inset-top)+3.25rem))] z-[85] w-[calc(100%-1.5rem)] max-w-lg -translate-x-1/2">
          <VoiceBar ringkas onBukaChat={() => { setBukaVoice(false); setBukaChat(true); }} />
        </div>
      )}

      <div key={layarKhusus ? s.jenis : `${s.jenis}-${s.fase}`} className="anim-layar min-h-0 flex-1 overflow-hidden">
        {Komponen ? <Komponen s={s} meta={meta} arenaKontrol={arenaKontrol} /> : <Layar arena><Pesan emoji="🤔" judul="Game tidak dikenal" /></Layar>}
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

      {s.penonton && !layarKhusus && (
        <div className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 z-[80] flex w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white/95 px-3 py-1.5 shadow-lg backdrop-blur-md">
          <span className="text-xs font-extrabold text-slate-800">👁️ Reaksi Pengamat</span>
          <div className="flex gap-1">
            {REAKSI_PENGAMAT.map((em) => (
              <button
                key={em}
                type="button"
                aria-label={`Kirim reaksi ${em}`}
                onClick={() => { putarSuara('whoosh', { volume: 0.6 }); kirimReaksi(em); }}
                className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-base shadow-sm active:scale-95"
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
          kickHost={kickHostInfo}
          onKirim={(t) => { kirimChat(t); setTerakhirBaca(Date.now() + 1000); }}
          onTutup={() => setBukaChat(false)}
        />
      )}

      {/* Opsi Host saat menekan tombol < : Keluar dari permainan vs Hentikan permainan */}
      {bukaOpsiKeluarHost && sayaHost && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Opsi keluar host"
          onClick={() => setBukaOpsiKeluarHost(false)}
        >
          <div
            className="anim-pop flex w-full max-w-sm flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold">Opsi Permainan (Host)</h3>
              <button
                type="button"
                onClick={() => setBukaOpsiKeluarHost(false)}
                aria-label="Tutup opsi"
                className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs font-medium text-slate-600">
              Pilih ingin menghentikan permainan bersama seluruh pemain atau keluar sendiri dari ruangan.
            </p>
            <button
              type="button"
              onClick={() => {
                setBukaOpsiKeluarHost(false);
                putarSuara('panelTap', { volume: 0.7 });
                ajukanHentikanGame();
              }}
              className="flex items-center gap-3 rounded-2xl bg-amber-500 px-4 py-3 text-left text-white shadow-sm transition hover:brightness-105 active:scale-[0.98]"
            >
              <Square className="h-5 w-5 shrink-0 fill-current" />
              <div>
                <p className="text-sm font-extrabold">Hentikan permainan</p>
                <p className="text-[11px] font-semibold text-white/90">
                  Minta persetujuan pemain (≥ 1/2 setuju → langsung kembali ke lobi)
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setBukaOpsiKeluarHost(false);
                keluar();
              }}
              className="flex items-center gap-3 rounded-2xl bg-rose-500 px-4 py-3 text-left text-white shadow-sm transition hover:brightness-105 active:scale-[0.98]"
            >
              <LogOut className="h-5 w-5 shrink-0" />
              <div>
                <p className="text-sm font-extrabold">Keluar dari permainan</p>
                <p className="text-[11px] font-semibold text-white/90">
                  Kamu keluar dari room (host dipindahkan jika ada pemain lain)
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setBukaOpsiKeluarHost(false)}
              className="min-h-[44px] rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-extrabold text-slate-700 hover:bg-slate-100"
            >
              Lanjut main
            </button>
          </div>
        </div>
      )}

      {/* Pop Up Persetujuan Hentikan Permainan untuk Pemain */}
      {hv && !sayaHost && !s.penonton && !sayaSudahVoteHv && (
        <div
          className="fixed inset-0 z-[115] grid place-items-center bg-slate-950/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Host menghentikan permainan"
        >
          <div className="anim-pop flex w-full max-w-sm flex-col gap-3 rounded-3xl border border-amber-200 bg-white p-5 text-center text-slate-900 shadow-2xl">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-amber-100 text-amber-600">
              <Square className="h-6 w-6 fill-current" />
            </div>
            <h3 className="font-display text-xl font-extrabold">Host Menghentikan Permainan</h3>
            <p className="text-xs font-semibold leading-relaxed text-slate-600 sm:text-sm">
              <b>{hv.oleh || 'Host'}</b> mengajukan untuk menghentikan permainan dan kembali ke lobi.
              Jika minimal setengah pemain setuju ({totalSetujuHv}/{targetHv}), permainan dihentikan detik itu juga.
            </p>
            <div className="mt-1 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => { putarSuara('panelTap1', { volume: 0.6 }); jawabHentikanGame(false); }}
                className="min-h-[48px] rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-extrabold text-slate-700 hover:bg-slate-100 active:scale-95"
              >
                Tidak
              </button>
              <button
                type="button"
                onClick={() => { putarSuara('ding', { volume: 0.75 }); jawabHentikanGame(true); }}
                className="min-h-[48px] rounded-2xl bg-rose-500 px-4 text-sm font-extrabold text-white shadow-md hover:brightness-105 active:scale-95"
              >
                Iya, Hentikan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Banner Status Vote Hentikan Permainan (untuk Host & yang sudah memilih) */}
      {hv && (sayaHost || s.penonton || sayaSudahVoteHv) && (
        <div className="fixed left-1/2 top-[max(0.7rem,env(safe-area-inset-top))] z-[96] flex w-[calc(100%-6.5rem)] max-w-md -translate-x-1/2 items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50/95 px-3.5 py-2 text-xs font-extrabold text-amber-950 shadow-lg backdrop-blur-md">
          <span className="truncate tabular-nums">
            🛑 Hentikan game: {totalSetujuHv}/{targetHv} setuju
          </span>
          {sayaHost && (
            <button
              type="button"
              onClick={() => { putarSuara('cassetteClose', { volume: 0.6 }); batalHentikanGame(); }}
              className="shrink-0 rounded-xl bg-amber-200 px-2.5 py-1 text-[11px] font-extrabold text-amber-950 hover:bg-amber-300"
            >
              Batalkan
            </button>
          )}
        </div>
      )}
    </div>
  );
}

