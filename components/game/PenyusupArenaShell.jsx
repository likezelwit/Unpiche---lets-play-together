'use client';
// components/game/PenyusupArenaShell.jsx — Tata letak arena Siapa Dalangnya? bergaya room klasik 2 sisi (5+5 / 10+10) dengan feed & tombol aksi cepat.
import { useEffect, useRef, useState } from 'react';
import { Bell, Check, Clock, Menu, MessageCircle, Plus, Send, Smile, Users, X } from 'lucide-react';
import { useSisaMs } from '@/hooks/useSisaMs';
import { TitikMerah } from '@/components/ui/ChatBubble';
import { getar, getarDetikTerakhir, putarSuara } from '@/lib/efek';

const REAKSI_CEPAT = ['👏', '🔥', '😂', '😱', '👀'];

function SlotPemain({
  pemain,
  nomorKursi,
  isSaya,
  fotoSaya,
  aktif,
  terpilih,
  sudahVote,
  tersingkir,
  sedangBicara,
  bisaKlik,
  onKlik,
}) {
  if (!pemain) {
    return (
      <div className="flex shrink-0 flex-col items-center gap-1 select-none">
        <div className="relative grid h-11 w-11 place-items-center rounded-full border-2 border-white/30 bg-[#1B4EA6]/85 text-white shadow-inner sm:h-12 sm:w-12">
          <span className="absolute -left-1.5 -top-1 grid h-4 min-w-[16px] place-items-center rounded-full bg-[#E59D23] px-1 text-[9px] font-black text-white shadow">
            {nomorKursi}
          </span>
          <Plus className="h-5 w-5 opacity-80" strokeWidth={2.75} />
        </div>
        <span className="w-full truncate text-center text-[10px] font-bold leading-tight text-white/75">
          Kosong
        </span>
      </div>
    );
  }

  const tampilFoto = Boolean(isSaya && fotoSaya);
  const cincin = terpilih
    ? 'ring-4 ring-[#FFE14D] border-[#FFE14D]'
    : aktif
      ? 'ring-4 ring-[#2EE6A6] border-white animate-pulse'
      : sedangBicara
        ? 'ring-3 ring-emerald-400 border-white'
        : 'border-white/90';

  const isiAvatar = (
    <>
      <div className="relative">
        <span
          className={`absolute -left-1.5 -top-1 z-10 inline-flex h-4 items-center gap-0.5 rounded-full px-1 text-[9px] font-black text-white shadow ${
            sudahVote ? 'bg-emerald-500' : 'bg-[#E59D23]'
          }`}
        >
          <span>{nomorKursi}</span>
          {sudahVote && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
        </span>

        <div
          className={`grid h-11 w-11 place-items-center overflow-hidden rounded-full border-2 bg-white text-slate-900 shadow-md transition-transform sm:h-12 sm:w-12 ${cincin} ${
            tersingkir ? 'opacity-45 grayscale' : ''
          } ${bisaKlik ? 'group-hover:scale-105 group-active:scale-95' : ''}`}
        >
          {tampilFoto ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={fotoSaya} alt={pemain.nama} className="h-full w-full object-cover" />
          ) : (
            <span className="text-2xl leading-none">{pemain.avatar || '😎'}</span>
          )}
        </div>
      </div>

      <span
        className={`w-full truncate text-center text-[10px] font-bold leading-tight sm:text-[11px] ${
          terpilih ? 'text-[#FFE14D]' : tersingkir ? 'text-white/50 line-through' : 'text-white'
        }`}
      >
        {pemain.nama || 'Pemain'}
      </span>
    </>
  );

  if (bisaKlik) {
    return (
      <button
        type="button"
        onClick={() => {
          getar(10, 'impactLight');
          putarSuara('panelTap1', { volume: 0.6 });
          onKlik?.(pemain);
        }}
        aria-label={`Pilih ${pemain.nama || 'pemain'}`}
        aria-pressed={terpilih}
        className="group flex shrink-0 flex-col items-center gap-1 rounded-xl p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D]"
      >
        {isiAvatar}
      </button>
    );
  }

  return (
    <div className="flex shrink-0 flex-col items-center gap-1 p-0.5 select-none">
      {isiAvatar}
    </div>
  );
}

export default function PenyusupArenaShell({
  pemain = [],
  idPemain = null,
  fotoSaya = '',
  judulPlakat = 'Siapa Dalangnya?',
  subJudul = '',
  sisaMs = 0,
  totalMs = 0,
  versi = 0,
  aktifId = null,
  terpilihId = null,
  sudahVoteIds = [],
  hidupIds = [],
  bisaPilihRail = false,
  onPilihRail,
  bicaraMap = {},
  feedItems = [],
  onMenuKlik,
  onPemainKlik,
  onKirimReaksi,
  onKirimChat,
  onBukaPanelChat,
  adaChatBaru = false,
  kickHost = null,
  modeOffline = false,
  children,
}) {
  const sisa = useSisaMs(sisaMs, versi);
  const detik = Math.ceil(sisa / 1000);
  const mepet = totalMs > 0 && detik > 0 && detik <= 3;

  const [bukaReaksi, setBukaReaksi] = useState(false);
  const [bukaInputChat, setBukaInputChat] = useState(false);
  const [teksChat, setTeksChat] = useState('');
  const feedRef = useRef(null);

  useEffect(() => {
    if (detik > 0 && detik <= 3 && totalMs) getarDetikTerakhir(sisa);
  }, [detik, totalMs]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [feedItems.length]);

  // Pemain <= 10 → 5 kiri + 5 kanan. Pemain > 10 → 10 kiri + 10 kanan.
  const perSisi = pemain.length > 10 ? 10 : 5;
  const slotKiri = Array.from({ length: perSisi }, (_, i) => pemain[i] || null);
  const slotKanan = Array.from({ length: perSisi }, (_, i) => pemain[perSisi + i] || null);
  const hidupSet = new Set(hidupIds);

  const kirimPesan = (e) => {
    e?.preventDefault?.();
    const bersih = teksChat.trim();
    if (!bersih || !onKirimChat) return;
    putarSuara('spitOut2', { volume: 0.7 });
    onKirimChat(bersih);
    setTeksChat('');
  };

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-gradient-to-b from-[#257AFD] via-[#1C64E8] to-[#134BB2] text-white select-none">
      {/* Latar langit & siluet kota halus seperti arena game klasik */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-20 left-1/2 h-56 w-80 -translate-x-1/2 rounded-full bg-amber-300/20 blur-3xl" />
        <svg
          viewBox="0 0 400 180"
          preserveAspectRatio="none"
          className="absolute inset-x-0 top-6 h-44 w-full opacity-20"
        >
          <path
            d="M0,180 L0,115 L18,115 L18,92 L34,92 L34,125 L52,125 L52,70 L78,70 L78,108 L95,108 L95,58 L124,58 L124,95 L145,95 L145,42 L176,42 L176,84 L196,84 L196,52 L224,52 L224,96 L248,96 L248,66 L278,66 L278,110 L304,110 L304,56 L332,56 L332,102 L356,102 L356,82 L382,82 L382,118 L400,118 L400,180 Z"
            fill="#0A2B73"
          />
        </svg>
      </div>

      {/* Header atas: Menu + Timer (kiri), Plakat Sekrup (tengah), Daftar Pemain (kanan) */}
      <header className="relative z-20 mx-auto flex w-full max-w-2xl shrink-0 items-start justify-between gap-2 px-3 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <div className="flex shrink-0 flex-col items-start gap-1.5">
          <button
            type="button"
            onClick={() => { putarSuara('panelTap1', { volume: 0.55 }); onMenuKlik?.(); }}
            aria-label="Menu permainan"
            className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 text-white shadow-sm backdrop-blur-sm transition hover:bg-white/25 active:scale-95"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div
            role="timer"
            aria-label={detik > 0 ? `${detik} detik tersisa` : 'Menunggu'}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums shadow-sm backdrop-blur-sm ${
              mepet
                ? 'anim-denyut bg-rose-500 text-white'
                : 'bg-white/25 text-white'
            }`}
          >
            <Clock className="h-3 w-3 shrink-0" />
            <span>{totalMs > 0 ? `${Math.max(0, detik)}d` : '--'}</span>
          </div>
        </div>

        {/* Plakat tengah dengan sekrup di kanan & kiri */}
        <div className="relative min-w-0 flex-1 max-w-[270px] rounded-2xl border border-white/25 bg-gradient-to-b from-[#499EFF] to-[#1C6EE8] px-3 py-2 text-center shadow-[0_6px_18px_rgba(7,24,68,0.38)]">
          <span aria-hidden className="absolute left-2 top-2 h-2 w-2 rounded-full bg-slate-200/90 shadow-inner ring-1 ring-slate-900/25" />
          <span aria-hidden className="absolute right-2 top-2 h-2 w-2 rounded-full bg-slate-200/90 shadow-inner ring-1 ring-slate-900/25" />
          <h1 className="font-display truncate px-4 text-sm font-extrabold tracking-tight text-white drop-shadow-sm sm:text-base">
            {judulPlakat}
          </h1>
          {subJudul && (
            <p className="mt-1 inline-block max-w-full truncate rounded-full bg-[#093486]/75 px-3 py-0.5 text-[10px] font-bold text-white/95 sm:text-[11px]">
              {subJudul}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => { putarSuara('panelTap1', { volume: 0.55 }); onPemainKlik?.(); }}
          aria-label="Lihat pemain dan komposisi"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/15 text-white shadow-sm backdrop-blur-sm transition hover:bg-white/25 active:scale-95"
        >
          <Users className="h-5 w-5" />
        </button>
      </header>

      {/* Area Tengah: Rel Kiri (scroll) | Panggung Aksi | Rel Kanan (scroll) */}
      <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-2xl flex-1 items-stretch gap-1 px-1.5 pt-1 sm:gap-2 sm:px-3">
        <aside
          aria-label={`Daftar pemain sisi kiri (${perSisi} slot)`}
          className="no-scrollbar flex h-full min-h-0 w-[68px] shrink-0 flex-col gap-2.5 overflow-y-auto px-0.5 pb-3 pt-1 sm:w-[82px]"
          style={{ touchAction: 'pan-y' }}
        >
          {slotKiri.map((p, idx) => {
            const hidup = p ? hidupSet.has(p.id) : false;
            const bisaKlik = Boolean(p && bisaPilihRail && hidup && p.id !== idPemain);
            return (
              <SlotPemain
                key={p ? p.id : `kiri-${idx}`}
                pemain={p}
                nomorKursi={idx + 1}
                isSaya={p?.id === idPemain}
                fotoSaya={fotoSaya}
                aktif={Boolean(p && aktifId === p.id)}
                terpilih={Boolean(p && terpilihId === p.id)}
                sudahVote={Boolean(p && sudahVoteIds.includes(p.id))}
                tersingkir={Boolean(p && !hidup)}
                sedangBicara={Boolean(p && bicaraMap[p.id])}
                bisaKlik={bisaKlik}
                onKlik={onPilihRail}
              />
            );
          })}
        </aside>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center gap-2.5 overflow-y-auto px-1 py-2 no-scrollbar">
          {children}
        </main>

        <aside
          aria-label={`Daftar pemain sisi kanan (${perSisi} slot)`}
          className="no-scrollbar flex h-full min-h-0 w-[68px] shrink-0 flex-col gap-2.5 overflow-y-auto px-0.5 pb-3 pt-1 sm:w-[82px]"
          style={{ touchAction: 'pan-y' }}
        >
          {slotKanan.map((p, idx) => {
            const hidup = p ? hidupSet.has(p.id) : false;
            const bisaKlik = Boolean(p && bisaPilihRail && hidup && p.id !== idPemain);
            return (
              <SlotPemain
                key={p ? p.id : `kanan-${idx}`}
                pemain={p}
                nomorKursi={perSisi + idx + 1}
                isSaya={p?.id === idPemain}
                fotoSaya={fotoSaya}
                aktif={Boolean(p && aktifId === p.id)}
                terpilih={Boolean(p && terpilihId === p.id)}
                sudahVote={Boolean(p && sudahVoteIds.includes(p.id))}
                tersingkir={Boolean(p && !hidup)}
                sedangBicara={Boolean(p && bicaraMap[p.id])}
                bisaKlik={bisaKlik}
                onKlik={onPilihRail}
              />
            );
          })}
        </aside>
      </div>

      {/* Kotak Log Sistem & Chat Biru Tua di Bagian Bawah + Tombol Mengambang Kanan Bawah */}
      <section
        aria-label="Log permainan dan chat"
        className="relative z-20 mx-auto flex w-full max-w-2xl shrink-0 flex-col px-3 pb-[max(0.65rem,env(safe-area-inset-bottom))]"
      >
        <div className="relative flex h-[28dvh] min-h-[132px] max-h-[225px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0A2A6E]/88 shadow-inner backdrop-blur-sm">
          {kickHost && (kickHost.tampil || kickHost.sisaDetik > 0) && (
            <div className={`flex shrink-0 items-center justify-between gap-2 border-b px-3 py-1.5 text-[11px] font-bold ${
              kickHost.tampil ? 'border-rose-400/40 bg-rose-500/25 text-white' : 'border-amber-400/30 bg-amber-400/15 text-amber-100'
            }`}>
              {kickHost.tampil ? (
                <>
                  <span className="truncate font-extrabold">
                    ⚠️ Host terputus ≥ 1 mnt · {kickHost.jumlah}/{kickHost.target} setuju
                  </span>
                  <button
                    type="button"
                    disabled={kickHost.sudahVote}
                    onClick={() => { putarSuara('takeEject', { volume: 0.75 }); kickHost.onVote?.(); }}
                    className="shrink-0 rounded-lg bg-rose-500 px-2.5 py-1 text-[11px] font-extrabold text-white shadow active:scale-95 disabled:bg-emerald-500"
                  >
                    {kickHost.sudahVote ? 'Menunggu Vote' : 'Kick Host'}
                  </button>
                </>
              ) : (
                <span className="truncate">
                  ⏳ Host terputus — Kick Host muncul dalam {kickHost.sisaDetik}d
                </span>
              )}
            </div>
          )}
          <div
            ref={feedRef}
            className="no-scrollbar flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto p-3 pb-12 text-xs leading-relaxed sm:text-[13px]"
          >
            {feedItems.map((item) => (
              <div key={item.key} className="flex items-start gap-1.5 break-words">
                {item.tipe === 'system' ? (
                  <>
                    <Bell className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FFE14D]" />
                    <p className="font-semibold text-white/95">
                      <span className="font-extrabold text-[#FFE14D]">System: </span>
                      <span>{item.teks}</span>
                    </p>
                  </>
                ) : (
                  <p className="font-semibold text-white">
                    <span className="font-extrabold text-sky-300">
                      {item.avatar ? `${item.avatar} ` : ''}{item.nama}:{' '}
                    </span>
                    <span className="text-white/95">{item.teks}</span>
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Bilah reaksi cepat mengambang di atas tombol emoji */}
          {bukaReaksi && onKirimReaksi && (
            <div className="anim-pop absolute bottom-14 right-2.5 z-30 flex items-center gap-1 rounded-full border border-white/20 bg-[#0F388E] px-2 py-1 shadow-xl">
              {REAKSI_CEPAT.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => {
                    putarSuara('whoosh', { volume: 0.6 });
                    onKirimReaksi(em);
                    setBukaReaksi(false);
                  }}
                  aria-label={`Kirim reaksi ${em}`}
                  className="grid h-8 w-8 place-items-center rounded-full text-base transition hover:bg-white/15 active:scale-90"
                >
                  {em}
                </button>
              ))}
            </div>
          )}

          {/* Tombol melingkar Reaksi & Chat di pojok kanan bawah kotak */}
          {!modeOffline && (
            <div className="absolute bottom-2.5 right-2.5 z-20 flex items-center gap-2">
              {onKirimReaksi && (
                <button
                  type="button"
                  onClick={() => {
                    putarSuara('panelTap1', { volume: 0.55 });
                    setBukaReaksi((v) => !v);
                  }}
                  aria-label="Kirim reaksi emoji"
                  aria-expanded={bukaReaksi}
                  className={`grid h-10 w-10 place-items-center rounded-full shadow-lg transition active:scale-90 ${
                    bukaReaksi ? 'bg-[#FFE14D] text-slate-950' : 'bg-[#2C64CC] text-white hover:bg-[#3A74DF]'
                  }`}
                >
                  <Smile className="h-5 w-5" />
                </button>
              )}

              {(onKirimChat || onBukaPanelChat) && (
                <button
                  type="button"
                  onClick={() => {
                    putarSuara('panelTap1', { volume: 0.55 });
                    if (onKirimChat) {
                      setBukaInputChat((v) => !v);
                      setBukaReaksi(false);
                    } else {
                      onBukaPanelChat?.();
                    }
                  }}
                  aria-label="Tulis atau buka chat"
                  aria-expanded={bukaInputChat}
                  className={`relative grid h-10 w-10 place-items-center rounded-full shadow-lg transition active:scale-90 ${
                    bukaInputChat ? 'bg-[#FFE14D] text-slate-950' : 'bg-[#2C64CC] text-white hover:bg-[#3A74DF]'
                  }`}
                >
                  <MessageCircle className="h-5 w-5" />
                  <TitikMerah adaBaru={adaChatBaru} />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Input chat cepat di bawah kotak log */}
        {!modeOffline && bukaInputChat && onKirimChat && (
          <form onSubmit={kirimPesan} className="mt-2 flex items-center gap-1.5">
            <input
              value={teksChat}
              onChange={(e) => setTeksChat(e.target.value)}
              placeholder="Ketik pesan ke ruangan…"
              maxLength={200}
              autoFocus
              className="h-10 min-w-0 flex-1 rounded-full border border-white/25 bg-white px-4 text-sm font-semibold text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-[#FFE14D]"
            />
            <button
              type="submit"
              disabled={!teksChat.trim()}
              aria-label="Kirim pesan"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#FFE14D] text-slate-950 shadow-md active:scale-95 disabled:opacity-45"
            >
              <Send className="h-4 w-4" />
            </button>
            {onBukaPanelChat && (
              <button
                type="button"
                onClick={() => { setBukaInputChat(false); onBukaPanelChat(); }}
                aria-label="Buka layar penuh chat"
                className="h-10 shrink-0 rounded-full bg-white/15 px-3 text-xs font-extrabold text-white hover:bg-white/25"
              >
                Riwayat
              </button>
            )}
            <button
              type="button"
              onClick={() => setBukaInputChat(false)}
              aria-label="Tutup input chat"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15 text-white hover:bg-rose-500"
            >
              <X className="h-4 w-4" />
            </button>
          </form>
        )}
      </section>
    </div>
  );
}

/* Tombol pil gradien biru & emas khas arena Siapa Dalangnya? */
export function TombolPilArena({ varian = 'biru', className = '', children, ...props }) {
  const gaya =
    varian === 'emas'
      ? 'bg-gradient-to-b from-[#F9C652] to-[#DC9922] text-white shadow-[0_6px_16px_rgba(0,0,0,0.22)] hover:brightness-105'
      : varian === 'bahaya'
        ? 'bg-gradient-to-b from-[#FB7185] to-[#E11D48] text-white shadow-[0_6px_16px_rgba(0,0,0,0.22)] hover:brightness-105'
        : 'bg-gradient-to-b from-[#9EC8FF] via-[#7AB1FF] to-[#5690F4] text-white shadow-[0_6px_16px_rgba(0,0,0,0.22)] hover:brightness-105';

  return (
    <button
      {...props}
      className={`inline-flex min-h-[46px] w-full max-w-[230px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-extrabold tracking-wide transition active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFE14D]/60 disabled:opacity-50 sm:min-h-[50px] sm:text-base ${gaya} ${className}`}
    >
      {children}
    </button>
  );
}
