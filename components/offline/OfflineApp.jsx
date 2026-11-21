'use client';
// components/offline/OfflineApp.jsx — Mode "1 HP rame-rame": satu perangkat dipakai bergantian. Tanpa room, tanpa Firebase.
import { useEffect, useState } from 'react';
import { HelpCircle, LogOut, Settings } from 'lucide-react';
import { Layar, Tombol, Kartu, Chip, Judul, usePopUp } from '@/components/ui';
import { GeserMode, Stepper } from '@/components/ui/interaksi';
import Setting from '@/components/ui/Setting';
import HitungMundur3 from '@/components/efek/HitungMundur3';
import PapanHasil from '@/components/efek/PapanHasil';
import { LABEL_OPSI, tampilOpsi } from '@/components/ui/label';
import { batasMusuh } from '@/engine/games/penyusup.js';
import { MAKS_RONDE, MIN_DURASI_DETIK, MAKS_DURASI_DETIK } from '@/engine/util.js';
import { DAFTAR_OFFLINE, MAKS_PEMAIN_OFFLINE } from './daftar';
import MemoriesCard from '@/components/ui/MemoriesCard';
import { OfflineBanner, PWAInstallButton } from '@/components/ui/PWAStatus';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { simpanMatchMemory } from '@/lib/memories';
import { putarSuara } from '@/lib/efek';

const AVATAR = ['😎', '🤠', '🥳', '🤪', '😈', '🐱', '🦊', '🐸', '🐼', '👽', '🤖', '🦄', '🐯', '🐵', '🦁', '🐙', '🐧', '🦖', '🍉', '🌵'];
const KUNCI = 'unpiche_pemain_1hp';
const KUNCI_TOTAL = 'unpiche_total_1hp';

const buatPemain = (nama, i) => ({ id: `p${Date.now().toString(36)}${i}${Math.random().toString(36).slice(2, 5)}`, nama, avatar: AVATAR[i % AVATAR.length] });
// Pemain baru dibuat dengan nama KOSONG + placeholder "Pemain N"; langsung ketik tanpa hapus dulu.
const awal = () => [1, 2, 3].map((n, i) => buatPemain('', i));

export default function OfflineApp({ mode, onUbahMode }) {
  const { beritahu, tanya } = usePopUp();
  const [pemain, setPemain] = useState(awal);
  const [layar, setLayar] = useState('beranda'); // beranda | atur | main | hasil
  const [game, setGame] = useState(null);
  const [opsi, setOpsi] = useState({});
  const [skor, setSkor] = useState({});
  const [ringkasan, setRingkasan] = useState(null);
  const [ulang, setUlang] = useState(0);
  const [total, setTotal] = useState({}); // poin kumulatif: terus bertambah tiap "Main lagi"

  // ───────────── Tangani tombol BACK HP: kembali ke menu game, bukan keluar app ─────────────
  // Saat sedang main/atur/hasil, tekan back HP harus balik ke beranda. Hanya dari beranda, back boleh keluar app.
  useEffect(() => {
    const kunci = `__unpiche_off_${ulang}`;
    // Push state dummy tiap layar selain beranda, supaya back HP mengkonsumsi state ini dulu.
    if (layar !== 'beranda') { try { history.pushState({ kunci }, ''); } catch {} }
    const onPop = (e) => {
      if (layar === 'main') { setLayar('beranda'); /* push lagi supaya back berikutnya tetap di beranda */ try { history.pushState({ kunci }, ''); } catch {} }
      else if (layar === 'atur' || layar === 'hasil') setLayar('beranda');
      else { /* sudah beranda → biarkan default (keluar app/web) */ }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [layar, ulang]);

  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem(KUNCI)); if (Array.isArray(s) && s.length) setPemain(s); } catch {}
    try { const t = JSON.parse(localStorage.getItem(KUNCI_TOTAL)); if (t && typeof t === 'object') setTotal(t); } catch {}
  }, []);
  const simpanTotal = (t) => { setTotal(t); try { localStorage.setItem(KUNCI_TOTAL, JSON.stringify(t)); } catch {} };
  const simpan = (p) => { setPemain(p); try { localStorage.setItem(KUNCI, JSON.stringify(p)); } catch {} };

  const pilihGame = (g) => { putarSuara('selectBlobby', { volume: 0.7 }); setGame(g); setOpsi({ ...g.bawaan }); setLayar('atur'); };
  // Mulai / main lagi: selalu diawali hitung mundur 3 detik
  const mulai = () => { putarSuara('diceSpin', { volume: 0.7 }); setSkor(Object.fromEntries(pemain.map((p) => [p.id, 0]))); setRingkasan(null); setUlang((u) => u + 1); setLayar('hitung'); };
  const tambah = (id, n) => setSkor((s) => ({ ...s, [id]: (s[id] ?? 0) + n }));
  const selesai = (r) => {
    const teksRingkas = typeof r === 'string' ? r : '';
    setRingkasan(teksRingkas || null);
    simpanTotal(Object.fromEntries(pemain.map((p) => [p.id, (total[p.id] || 0) + (skor[p.id] || 0)])));
    if (game) {
      simpanMatchMemory({
        gameId: game.id,
        gameNama: game.nama,
        warna: game.warna,
        ringkasan: teksRingkas,
        papan: pemain.map((p, i) => ({ nama: p.nama || `Pemain ${i + 1}`, avatar: p.avatar, skor: skor[p.id] ?? 0 })),
        mode: 'offline',
      });
    }
    setLayar('hasil');
  };

  if (layar === 'hitung') return <HitungMundur3 key={ulang} warna={game.warna} judul={game.nama} gambar={game.gambar} onSelesai={() => setLayar('main')} />;

  if (layar === 'main') {
    const { Komponen } = game;
    return (
      <div key={`m${ulang}`} className="anim-layar min-h-dvh" style={{ background: game.warna, '--bar': 'calc(3.5rem + env(safe-area-inset-top))' }}>
        <div className="mx-auto flex h-[calc(3.5rem+env(safe-area-inset-top))] w-full max-w-md items-end gap-2 px-3 pb-1.5 text-[#1A1033]" aria-label="Skor">
          {/* Tombol keluar: kembali ke daftar game (TANPA confirm native — langsung kembali, poin ronde tak dihitung). */}
          <button
            onClick={() => { putarSuara('hotClose', { volume: 0.65 }); setLayar('beranda'); }}
            aria-label="Keluar dari game"
            className="inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border-2 border-[#1A1033] bg-[#FF5CA8] px-2.5 text-xs font-black text-white shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Keluar</span>
          </button>
          <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5">
            {pemain.map((p) => (
              <span key={p.id} className="shrink-0 whitespace-nowrap rounded-full border-2 border-[#1A1033] bg-white px-2.5 py-0.5 text-xs font-black tabular-nums">
                {p.avatar} {p.nama || 'Pemain'} {skor[p.id] ?? 0}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={() => { putarSuara('panelTap', { volume: 0.6 }); beritahu({ gambar: game.gambar, judul: `Cara main ${game.nama}`, isi: `${game.deskripsi}\n\n📱 ${game.cara}` }); }}
            aria-label={`Cara bermain ${game.nama}`}
            title="Cara bermain"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-[#1A1033] bg-[#FFE14D] text-[#1A1033] shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
        </div>
        <Komponen key={ulang} pemain={pemain} opsi={opsi} meta={game} skor={skor} tambah={tambah} selesai={selesai} />
      </div>
    );
  }

  if (layar === 'hasil') {
    const papan = pemain.map((p) => ({ ...p, skor: skor[p.id] ?? 0, total: total[p.id] ?? 0 }));
    return (
      <div key={`h${ulang}`} className="anim-layar min-h-dvh">
        <Layar warna={game.warna}>
          <PapanHasil papan={papan} judul={`Hasil ${game.nama}`} ringkasan={ringkasan} />
          <div className="mt-auto flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <Tombol warna="#FFFFFF" terang={false} className="!text-xl" onClick={mulai}>🔁 Main lagi</Tombol>
              <Tombol warna="#5B2EFF" className="!text-xl" onClick={() => setLayar('beranda')}>Pilih game</Tombol>
            </div>
            <Tombol kecil warna="#FFE14D" terang={false} onClick={async () => {
              const ya = await tanya({ judul: 'Reset poin total?', isi: 'Semua poin kumulatif malam ini akan dikosongkan.', emoji: '♻️' });
              if (ya) simpanTotal({});
            }}>♻️ Reset poin total</Tombol>
          </div>
        </Layar>
      </div>
    );
  }

  if (layar === 'atur') return <div key="a" className="anim-layar"><Atur game={game} opsi={opsi} setOpsi={setOpsi} pemain={pemain} total={total} kembali={() => setLayar('beranda')} mulai={mulai} /></div>;

  return <div key="b" className="anim-layar"><Beranda mode={mode} onUbahMode={onUbahMode} pemain={pemain} simpan={simpan} pilihGame={pilihGame} total={total} onResetTotal={() => simpanTotal({})} /></div>;
}

/* ───────────── Beranda: daftar game + pemain ───────────── */
function Beranda({ mode, onUbahMode, pemain, simpan, pilihGame, total, onResetTotal }) {
  const { tanya, beritahu } = usePopUp();
  const { isOnline, swSiap } = useOnlineStatus();
  const adaTotal = pemain.some((p) => total[p.id] > 0);
  const [ubah, setUbah] = useState(false);
  const [bukaSetting, setBukaSetting] = useState(false);
  // Nama langsung diketik tanpa hapus "Pemain x" — placeholder yang hilang saat fokus, value default kosong.
  const ganti = (id, nama) => simpan(pemain.map((p) => (p.id === id ? { ...p, nama: nama.slice(0, 16) } : p)));
  const tambahPemain = () => {
    if (pemain.length >= MAKS_PEMAIN_OFFLINE) return;
    putarSuara('plus', { volume: 0.65 });
    simpan([...pemain, buatPemain('', pemain.length)]);
  };
  const tolakOnline = () => {
    beritahu({
      judul: 'Mode Online Butuh Internet',
      isi: 'Aktifkan Wi-Fi atau data seluler untuk mabar online. Selama offline, semua game Mode 1 HP tetap bisa dimainkan!',
      emoji: '📡',
    });
  };
  return (
    <Layar warna="#FFF8E7">
      <div className="flex items-start gap-2.5">
        <div className="min-w-0 flex-1">
          <GeserMode mode={mode} onUbah={onUbahMode} isOnline={isOnline} onTolakOffline={tolakOnline} />
        </div>
        <button
          onClick={() => { putarSuara('panelTap', { volume: 0.6 }); setBukaSetting(true); }}
          aria-label="Pengaturan"
          className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border-4 border-[#1A1033] bg-white text-[#1A1033] shadow-[4px_4px_0_#1A1033] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#1A1033]"
        >
          <Settings className="h-6 w-6" />
        </button>
      </div>
      <OfflineBanner isOnline={isOnline} swSiap={swSiap} mode="offline" />
      <Setting buka={bukaSetting} onTutup={() => setBukaSetting(false)} />
      <header>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="flex flex-wrap items-center gap-1.5 text-5xl font-black tracking-tight text-[#1A1033] [text-shadow:3px_3px_0_#FFE14D] sm:text-6xl">
            Unpic<span className="inline-block -rotate-3 rounded-2xl border-4 border-[#1A1033] bg-[#5B2EFF] px-2.5 py-0.5 text-white shadow-[4px_4px_0_#1A1033] [text-shadow:none]">He</span>
            <span className="ml-1 inline-flex items-center gap-1 rounded-xl border-[3px] border-[#1A1033] bg-[#FFE14D] px-2.5 py-1 text-xs font-black uppercase tracking-wider text-[#1A1033] shadow-[3px_3px_0_#1A1033] [text-shadow:none]">📱 1 HP</span>
          </h1>
          <PWAInstallButton compact />
        </div>
        <p className="text-lg font-medium">1 HP rame-rame: oper-operan satu HP, tanpa room & tanpa internet. Pilih game!</p>
      </header>

      <Kartu className="flex flex-col gap-3">
        <button onClick={() => { putarSuara('panelTap2', { volume: 0.6 }); setUbah(!ubah); }} className="flex items-center justify-between text-left" aria-expanded={ubah}>
          <span className="text-lg font-black">👥 Pemain ({pemain.length})</span>
          <span className="min-h-[44px] rounded-xl border-4 border-[#1A1033] bg-[#FFE14D] px-4 py-2 font-black">{ubah ? 'Selesai' : 'Ubah'}</span>
        </button>
        {!ubah
          ? <div className="flex flex-wrap gap-2">{pemain.map((p, i) => <span key={p.id} className="rounded-full border-4 border-[#1A1033] bg-white px-3 py-1 font-black">{p.avatar} {p.nama || `Pemain ${i + 1}`}</span>)}</div>
          : (
            <div className="flex flex-col gap-2">
              {pemain.map((p, i) => (
                <div key={p.id} className="flex items-center gap-2">
                  <span className="text-2xl">{p.avatar}</span>
                  <input value={p.nama} onChange={(e) => ganti(p.id, e.target.value)} aria-label={`Nama pemain ${i + 1}`} maxLength={16} placeholder={`Pemain ${i + 1}`}
                    className="min-w-0 flex-1 rounded-xl border-4 border-[#1A1033] bg-white px-3 py-2 text-lg font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5B2EFF]" />
                  <button onClick={() => { if (pemain.length > 2) { putarSuara('remove', { volume: 0.65 }); simpan(pemain.filter((x) => x.id !== p.id)); } }} disabled={pemain.length <= 2} aria-label={`Hapus pemain ${i + 1}`}
                    className="h-12 w-12 shrink-0 rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] text-xl font-black disabled:opacity-30">✕</button>
                </div>
              ))}
              <Tombol tanpaSuara kecil warna="#FFE14D" terang={false} disabled={pemain.length >= MAKS_PEMAIN_OFFLINE} onClick={tambahPemain}>＋ Tambah pemain</Tombol>
              <p className="text-sm font-bold">Maksimal {MAKS_PEMAIN_OFFLINE} pemain. Nama disimpan di HP ini. Langsung ketik namanya saja — tak perlu hapus tulisan contoh.</p>
            </div>
          )}
      </Kartu>

      {adaTotal && (
        <Kartu className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <p className="font-black">🏆 Poin total malam ini</p>
            <button
              onClick={async () => {
                const ya = await tanya({ judul: 'Reset poin malam ini?', isi: 'Semua poin kumulatif akan kembali ke 0.', emoji: '♻️' });
                if (ya) onResetTotal();
              }}
              className="rounded-xl border-2 border-[#1A1033] bg-[#FFE14D] px-3 py-1 text-xs font-black shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
            >♻️ Reset poin</button>
          </div>
          <div className="flex flex-wrap gap-2">{[...pemain].sort((a, b) => (total[b.id] || 0) - (total[a.id] || 0)).map((p, i) => <span key={p.id} className="rounded-full border-4 border-[#1A1033] bg-white px-3 py-1 font-black">{p.avatar} {p.nama || `Pemain ${i + 1}`} · {total[p.id] || 0}</span>)}</div>
        </Kartu>
      )}

      <section aria-label="Daftar game" className="grid grid-cols-2 gap-2.5">
        {DAFTAR_OFFLINE.map((g) => {
          const kurang = pemain.length < g.minPemain;
          return (
            <button key={g.id} onClick={() => !kurang && pilihGame(g)} disabled={kurang} style={{ background: g.warna }}
              className="group flex flex-col overflow-hidden rounded-2xl border-[3px] border-[#1A1033] text-left shadow-[4px_4px_0_#1A1033] transition active:translate-x-[2px] active:translate-y-[2px] active:shadow-[2px_2px_0_#1A1033] disabled:opacity-45 disabled:shadow-none">
              <div className="aspect-[4/3] w-full overflow-hidden border-b-[3px] border-[#1A1033] bg-white">
                <img src={g.gambar} alt={g.nama} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
              </div>
              <div className="flex flex-1 flex-col justify-between gap-0.5 px-2.5 py-2">
                <span className="text-sm font-black leading-tight text-[#1A1033] sm:text-base">{g.nama}</span>
                <span className="text-[11px] font-bold tabular-nums text-[#1A1033]/75">{kurang ? `Butuh ${g.minPemain}+ pemain` : (g.maksPemain === g.minPemain ? `${g.minPemain} pemain` : `Min. ${g.minPemain} pemain`)}</span>
              </div>
            </button>
          );
        })}
      </section>
      <MemoriesCard />
    </Layar>
  );
}

/* ───────────── Pengaturan sebelum mulai ───────────── */
function Atur({ game, opsi, setOpsi, pemain, total, kembali, mulai }) {
  const { beritahu } = usePopUp();
  const n = pemain.length;
  const masalah = game.validasi?.(opsi, n) ?? (n < game.minPemain ? `Butuh minimal ${game.minPemain} pemain.` : null);
  // Stepper durasi: bebas 10–180 dtk (3 menit). Stepper ronde: bebas 1–MAKS_RONDE (10), kecuali penyusup pakai batas musuh.
  const maksRonde = game.id === 'penyusup' ? MAKS_RONDE : Math.min(MAKS_RONDE, (game.opsi?.ronde && !Array.isArray(game.opsi.ronde)) ? (game.opsi.ronde.maks ?? MAKS_RONDE) : MAKS_RONDE);
  return (
    <Layar warna={game.warna}>
      <button onClick={() => { putarSuara('panelTap', { volume: 0.6 }); kembali(); }} className="min-h-[52px] self-start rounded-xl border-4 border-[#1A1033] bg-white px-5 py-2 text-lg font-black shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]">← Kembali</button>
      <div className="flex flex-col items-center gap-2 text-center">
        <div className="aspect-[4/3] w-48 overflow-hidden rounded-2xl border-4 border-[#1A1033] bg-white shadow-[5px_5px_0_#1A1033]">
          <img src={game.gambar} alt={game.nama} className="h-full w-full object-cover" />
        </div>
        <Judul>{game.nama}</Judul>
      </div>
      <Kartu className="flex flex-col gap-3">
        <p className="font-black">👥 {n} pemain: {pemain.map((p, i) => p.nama || `Pemain ${i + 1}`).join(', ')}</p>
        {Object.entries(game.opsi).map(([kunci, o]) => {
          // Opsi durasi & ronde yang sebelumnya array → sekarang jadi Stepper bebas (sesuai permintaan: timer bisa diatur).
          if (Array.isArray(o) && (kunci === 'durasi' || kunci === 'ronde')) {
            const min = kunci === 'durasi' ? MIN_DURASI_DETIK : 1;
            const maks = kunci === 'durasi' ? MAKS_DURASI_DETIK : maksRonde;
            const langkah = kunci === 'durasi' ? 5 : 1;
            const nilai = Number(opsi[kunci]) || min;
            return (
              <div key={kunci} className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-black">{LABEL_OPSI[kunci] ?? kunci}:</span>
                <Stepper label={LABEL_OPSI[kunci]} nilai={nilai} min={min} maks={maks} onUbah={(v) => setOpsi({ ...opsi, [kunci]: v })} />
                {kunci === 'durasi' && <span className="text-xs font-bold opacity-70">detik (10–180)</span>}
                {kunci === 'ronde' && <span className="text-xs font-bold opacity-70">ronde (1–{maks})</span>}
              </div>
            );
          }
          if (Array.isArray(o)) {
            const dua = o.length === 2;
            return (
              <div key={kunci} className={dua ? 'grid grid-cols-2 gap-2' : 'flex flex-wrap items-center gap-2'}>
                <span className={`${dua ? 'col-span-full' : 'basis-full'} text-sm font-black`}>{LABEL_OPSI[kunci] ?? kunci}:</span>
                {o.map((v) => <Chip key={v} aktif={opsi[kunci] === v} onClick={() => setOpsi({ ...opsi, [kunci]: v })}>{tampilOpsi(kunci, v)}</Chip>)}
              </div>
            );
          }
          // Mode Atur Peranku: sembunyikan Mr. White & sesuaikan label Penyusup -> Impostor
          if (game.id === 'penyusup' && kunci === 'mrWhite' && opsi.modePeran === 'atur_peran') return null;
          // Stepper objek {min,maks}
          const isPeran = kunci === 'penyusup' || kunci === 'mrWhite';
          const isDurasi = kunci === 'durasi' || kunci.startsWith('durasi');
          const maks = isPeran
            ? Math.min(o.maks, Math.max(1, batasMusuh(n)))
            : isDurasi
              ? Math.min(o.maks, MAKS_DURASI_DETIK)
              : kunci === 'ronde'
                ? Math.min(o.maks, maksRonde)
                : o.maks;
          const min = isPeran && game.id === 'penyusup' && opsi.modePeran === 'atur_peran' && kunci === 'penyusup' ? 1 : o.min;
          const label = (game.id === 'penyusup' && kunci === 'penyusup' && opsi.modePeran === 'atur_peran') ? 'Impostor' : (LABEL_OPSI[kunci] ?? kunci);
          const langkah = o.langkah ?? 1;
          const val = Math.max(min, Math.min(maks, Number(opsi[kunci] ?? o.min) || 0));
          return (
            <div key={kunci} className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-black">{label}:</span>
              <Stepper label={label} nilai={val} min={min} maks={maks} langkah={langkah} onUbah={(v) => setOpsi({ ...opsi, [kunci]: v })} />
              {isDurasi && <span className="text-xs font-bold opacity-70">detik ({min}–{maks})</span>}
              {langkah > 1 && <span className="text-xs font-bold opacity-70">kelipatan {langkah} ({min.toLocaleString('id-ID')}–{maks.toLocaleString('id-ID')})</span>}
            </div>
          );
        })}
        {game.id === 'penyusup' && opsi.modePeran === 'atur_peran' && (
          <p className="text-sm font-bold">
            👤 Warga: {Math.max(0, n - Math.max(1, Number(opsi.penyusup) || 1))} · 🎭 Impostor: {Math.max(1, Number(opsi.penyusup) || 1)}. Mode Atur Peranku tidak memakai kata rahasia dan tidak ada Mr. White.
          </p>
        )}
        {game.id === 'penyusup' && opsi.modePeran !== 'atur_peran' && (
          <p className="text-sm font-bold">👤 Warga: {Math.max(0, n - (opsi.penyusup || 0) - (opsi.mrWhite || 0))}. Isi 0 untuk meniadakan Penyusup atau Mr. White, tapi minimal 1 dari keduanya.</p>
        )}
      </Kartu>
      {masalah && <p role="alert" className="rounded-xl border-4 border-[#1A1033] bg-[#FFE14D] px-4 py-3 font-bold">⚠️ {masalah}</p>}
      <div className="mt-auto flex items-stretch gap-2.5">
        <Tombol tanpaSuara className="min-w-0 flex-1" disabled={Boolean(masalah)} onClick={mulai}>Mulai main!</Tombol>
        <button
          type="button"
          onClick={() => { putarSuara('panelTap', { volume: 0.6 }); beritahu({ gambar: game.gambar, judul: `Cara main ${game.nama}`, isi: `${game.deskripsi}\n\n📱 ${game.cara}` }); }}
          aria-label={`Cara bermain ${game.nama}`}
          title="Cara bermain"
          className="grid min-h-[64px] w-16 shrink-0 place-items-center rounded-2xl border-4 border-[#1A1033] bg-[#FFE14D] text-3xl font-black text-[#1A1033] shadow-[5px_5px_0_#1A1033] transition active:translate-x-[3px] active:translate-y-[3px] active:shadow-[2px_2px_0_#1A1033]"
        >?</button>
      </div>
    </Layar>
  );
}
