'use client';
// components/offline/OfflineApp.jsx — Mode "1 HP rame-rame": satu perangkat dipakai bergantian. Tanpa room, tanpa Firebase.
// Revisi: tombol back HP kembali ke menu (bukan keluar), popup sendiri (tanpa confirm browser),
// input nama langsung isi (tanpa hapus "Pemain X"), kartu palet berwarna, atur waktu custom, dan
// pembagian peran otomatis untuk Siapa Penyusup.
import { useEffect, useState } from 'react';
import { Layar, Tombol, Kartu, Chip, Judul } from '@/components/ui';
import { GeserMode, Stepper } from '@/components/ui/interaksi';
import { usePopup } from '@/components/ui/Popup';
import { useCooldown } from '@/hooks/useCooldown';
import HitungMundur3 from '@/components/efek/HitungMundur3';
import PapanHasil from '@/components/efek/PapanHasil';
import { LABEL_OPSI, tampilOpsi } from '@/components/ui/label';
import { batasMusuh, susunOtomatis } from '@/engine/games/penyusup.js';
import { useSejarah } from '@/hooks/useSejarah';
import { DAFTAR_OFFLINE, SAJA_ONLINE, MAKS_PEMAIN_OFFLINE } from './daftar';

const AVATAR = ['😎', '🤠', '🥳', '🤪', '😈', '🐱', '🦊', '🐸', '🐼', '👽', '🤖', '🦄', '🐯', '🐵', '🦁', '🐙', '🐧', '🦖', '🍉', '🌵'];
const KUNCI = 'unpiche_pemain_1hp';
const KUNCI_TOTAL = 'unpiche_total_1hp';

const buatPemain = (nama, i) => ({ id: `p${Date.now().toString(36)}${i}${Math.random().toString(36).slice(2, 5)}`, nama, avatar: AVATAR[i % AVATAR.length] });
const awal = () => [1, 2, 3].map((n, i) => buatPemain(`Pemain ${n}`, i));

export default function OfflineApp({ mode, onUbahMode }) {
  const [pemain, setPemain] = useState(awal);
  const { layar, ke, pulang } = useSejarah('beranda'); // beranda | atur | hitung | main | hasil — back HP selalu pulang ke beranda
  const [game, setGame] = useState(null);
  const [opsi, setOpsi] = useState({});
  const [skor, setSkor] = useState({});
  const [ringkasan, setRingkasan] = useState(null);
  const [ulang, setUlang] = useState(0);
  const [total, setTotal] = useState({}); // poin kumulatif: terus bertambah tiap "Main lagi"
  const popup = usePopup();

  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem(KUNCI)); if (Array.isArray(s) && s.length) setPemain(s); } catch {}
    try { const t = JSON.parse(localStorage.getItem(KUNCI_TOTAL)); if (t && typeof t === 'object') setTotal(t); } catch {}
  }, []);
  const simpanTotal = (t) => { setTotal(t); try { localStorage.setItem(KUNCI_TOTAL, JSON.stringify(t)); } catch {} };
  const simpan = (p) => { setPemain(p); try { localStorage.setItem(KUNCI, JSON.stringify(p)); } catch {} };

  const pilihGame = (g) => { setGame(g); setOpsi({ ...g.bawaan }); ke('atur'); };
  // Mulai / main lagi: selalu diawali hitung mundur 3 detik
  const mulai = () => { setSkor(Object.fromEntries(pemain.map((p) => [p.id, 0]))); setRingkasan(null); setUlang((u) => u + 1); ke('hitung'); };
  const tambah = (id, n) => setSkor((s) => ({ ...s, [id]: (s[id] ?? 0) + n }));
  const selesai = (r) => {
    setRingkasan(typeof r === 'string' ? r : null);
    simpanTotal(Object.fromEntries(pemain.map((p) => [p.id, (total[p.id] || 0) + (skor[p.id] || 0)])));
    ke('hasil');
  };
  // Keluar dari permainan via tombol ✕: popup buatan sendiri, lalu kembali ke menu daftar game
  const keluarGame = async () => {
    if (await popup.tanya('Keluar dari permainan ini? Poin ronde ini tidak dihitung.', { ya: 'Keluar', judul: 'Keluar permainan' })) pulang();
  };
  const resetTotal = async () => {
    if (await popup.tanya('Reset semua poin total malam ini?', { ya: 'Reset', judul: 'Reset poin' })) simpanTotal({});
  };

  if (layar === 'hitung') return <HitungMundur3 key={ulang} warna={game.warna} judul={`${game.emoji} ${game.nama}`} onSelesai={() => ke('main')} />;

  if (layar === 'main') {
    const { Komponen } = game;
    return (
      <div key={`m${ulang}`} className="anim-layar min-h-dvh" style={{ background: game.warna, '--bar': 'calc(4rem + env(safe-area-inset-top))' }}>
        <div className="mx-auto flex h-[calc(4rem+env(safe-area-inset-top))] w-full max-w-md items-end gap-2 overflow-x-auto px-4 pb-2 text-[#1A1033]" aria-label="Skor">
          <button onClick={keluarGame}
            className="min-h-[48px] shrink-0 rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-4 text-lg font-black shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]">✕ Keluar</button>
          {pemain.map((p) => <span key={p.id} className="shrink-0 rounded-full border-2 border-[#1A1033] bg-white px-3 py-1 text-sm font-black">{p.avatar} {p.nama} {skor[p.id] ?? 0}</span>)}
        </div>
        <Komponen key={ulang} pemain={pemain} opsi={opsi} meta={game} skor={skor} tambah={tambah} selesai={selesai} keluar={keluarGame} />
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
              <Tombol warna="#5B2EFF" className="!text-xl" onClick={pulang}>Pilih game</Tombol>
            </div>
            <Tombol kecil warna="#FFE14D" terang={false} onClick={resetTotal}>♻️ Reset poin total</Tombol>
          </div>
        </Layar>
      </div>
    );
  }

  if (layar === 'atur') return <div key="a" className="anim-layar"><Atur game={game} opsi={opsi} setOpsi={setOpsi} pemain={pemain} kembali={pulang} mulai={mulai} /></div>;

  return <div key="b" className="anim-layar"><Beranda mode={mode} onUbahMode={onUbahMode} pemain={pemain} simpan={simpan} pilihGame={pilihGame} total={total} /></div>;
}

/* ───────────── Beranda: daftar game + pemain ───────────── */
function Beranda({ mode, onUbahMode, pemain, simpan, pilihGame, total }) {
  const adaTotal = pemain.some((p) => total[p.id] > 0);
  const [ubah, setUbah] = useState(false);
  const { dingin, bungkus } = useCooldown();
  const ganti = (id, nama) => simpan(pemain.map((p) => (p.id === id ? { ...p, nama: nama.slice(0, 16) } : p)));
  return (
    <Layar warna="#FFF8E7">
      <GeserMode mode={mode} onUbah={onUbahMode} />
      <header>
        <h1 className="text-6xl font-black tracking-tight">Unpic<span className="text-[#5B2EFF]">He</span> <span className="text-2xl">📱</span></h1>
        <p className="text-lg font-medium">1 HP rame-rame: oper-operan satu HP, tanpa room & tanpa daftar. Pilih game!</p>
      </header>

      <Kartu className="flex flex-col gap-3">
        <button onClick={bungkus(() => setUbah(!ubah))} disabled={dingin} className="flex items-center justify-between text-left" aria-expanded={ubah}>
          <span className="text-lg font-black">👥 Pemain ({pemain.length})</span>
          <span className="min-h-[44px] rounded-xl border-4 border-[#1A1033] bg-[#FFE14D] px-4 py-2 font-black">{ubah ? 'Selesai' : 'Ubah'}</span>
        </button>
        {!ubah
          ? <div className="flex flex-wrap gap-2">{pemain.map((p) => <span key={p.id} className="rounded-full border-4 border-[#1A1033] bg-white px-3 py-1 font-black">{p.avatar} {p.nama}</span>)}</div>
          : (
            <div className="flex flex-col gap-2">
              {pemain.map((p, i) => (
                <div key={p.id} className="flex items-center gap-2">
                  <span className="text-2xl">{p.avatar}</span>
                  {/* Nama default tidak lagi perlu dihapus dulu: tinggal ketuk & tulis (placeholder "Pemain N") */}
                  <InputNama nomor={i + 1} nama={p.nama} onSimpan={(nama) => ganti(p.id, nama)} />
                  <button onClick={bungkus(() => pemain.length > 2 && simpan(pemain.filter((x) => x.id !== p.id)))} disabled={dingin || pemain.length <= 2} aria-label={`Hapus ${p.nama}`}
                    className="h-12 w-12 shrink-0 rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] text-xl font-black disabled:opacity-30">✕</button>
                </div>
              ))}
              <Tombol kecil warna="#FFE14D" terang={false} disabled={pemain.length >= MAKS_PEMAIN_OFFLINE} onClick={() => simpan([...pemain, buatPemain(`Pemain ${pemain.length + 1}`, pemain.length)])}>＋ Tambah pemain</Tombol>
              <p className="text-sm font-bold">Maksimal {MAKS_PEMAIN_OFFLINE} pemain. Nama disimpan di HP ini.</p>
            </div>
          )}
      </Kartu>

      {adaTotal && (
        <Kartu className="flex flex-col gap-2">
          <p className="font-black">🏆 Poin total malam ini</p>
          <div className="flex flex-wrap gap-2">{[...pemain].sort((a, b) => (total[b.id] || 0) - (total[a.id] || 0)).map((p) => <span key={p.id} className="rounded-full border-4 border-[#1A1033] bg-white px-3 py-1 font-black">{p.avatar} {p.nama} · {total[p.id] || 0}</span>)}</div>
        </Kartu>
      )}

      <section aria-label="Daftar game" className="grid grid-cols-2 gap-3">
        {DAFTAR_OFFLINE.map((g) => {
          const kurang = pemain.length < g.minPemain;
          return (
            <button key={g.id} onClick={bungkus(() => !kurang && pilihGame(g))} disabled={kurang || dingin} style={{ background: g.warna }}
              className="flex min-h-[150px] flex-col items-center justify-center gap-1 rounded-2xl border-4 border-[#1A1033] px-2 py-4 text-center shadow-[5px_5px_0_#1A1033] transition active:translate-x-[3px] active:translate-y-[3px] active:shadow-[2px_2px_0_#1A1033] disabled:opacity-45 disabled:shadow-none">
              <span className="text-5xl">{g.emoji}</span>
              <span className="text-lg font-black leading-tight">{g.nama}</span>
              <span className="text-xs font-black">{kurang ? `Butuh ${g.minPemain}+ pemain` : `Min. ${g.minPemain} pemain`}</span>
            </button>
          );
        })}
      </section>
      {SAJA_ONLINE.length > 0 && <p className="text-center text-sm font-bold">🌐 {SAJA_ONLINE.join(', ')} hanya ada di mode online.</p>}
    </Layar>
  );
}

/* Input nama: jika masih nama bawaan ("Pemain N"), kolom ditampilkan kosong dengan placeholder — tinggal ketuk & tulis. */
function InputNama({ nomor, nama, onSimpan }) {
  const [nilai, setNilai] = useState('');
  return (
    <input
      value={nilai}
      onChange={(e) => { const v = e.target.value; setNilai(v); onSimpan(v || `Pemain ${nomor}`); }}
      placeholder={`Pemain ${nomor}`}
      aria-label="Nama pemain" maxLength={16}
      className="min-w-0 flex-1 rounded-xl border-4 border-[#1A1033] bg-white px-3 py-2 text-lg font-bold outline-none placeholder:font-bold placeholder:opacity-40 focus-visible:ring-4 focus-visible:ring-[#5B2EFF]"
    />
  );
}

/* ───────────── Atur waktu: preset + pilihan "Atur" custom (10 dtk – 5 mnt) ───────────── */
function PilihWaktu({ kunci, nilai, pilihan, onPilih }) {
  const [buka, setBuka] = useState(false);
  const [ketikan, setKetikan] = useState('');
  const maks = Math.max(10, pilihan[pilihan.length - 1] || 180); // batas atas mengikuti preset terbesar game itu
  const tersimpan = pilihan.includes(nilai);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-black">{LABEL_OPSI[kunci] ?? kunci}:</span>
        {pilihan.map((v) => <Chip key={v} aktif={nilai === v} onClick={() => { setBuka(false); onPilih(v); }}>{tampilOpsi(kunci, v)}</Chip>)}
        {!tersimpan && <Chip aktif onClick={() => setBuka(false)}>{tampilOpsi(kunci, nilai)}</Chip>}
        <Chip aktif={buka} onClick={() => setBuka(!buka)}>⚙️ Atur</Chip>
      </div>
      {buka && (
        <div className="flex items-center gap-2">
          <input type="number" inputMode="numeric" min={10} max={maks} value={ketikan} placeholder="10–300 detik" aria-label="Atur detik"
            onChange={(e) => setKetikan(e.target.value)}
            className="w-40 rounded-xl border-4 border-[#1A1033] bg-white px-3 py-2 text-lg font-bold outline-none" />
          <Tombol kecil warna="#5B2EFF" onClick={() => {
            const v = Math.max(10, Math.min(maks, Math.round(Number(ketikan) || 0)));
            if (v) { onPilih(v); setBuka(false); setKetikan(''); }
          }}>Simpan</Tombol>
          <p className="text-sm font-bold">Min. 10 dtk, maks. {Math.floor(maks / 60)} mnt {maks % 60 ? `${maks % 60} dtk` : ''}</p>
        </div>
      )}
    </div>
  );
}

/* Kartu palet berwarna kini komponen bersama: components/warna/KartuPalet.jsx */
import KartuPalet from '@/components/warna/KartuPalet';

/* ───────────── Pengaturan sebelum mulai ───────────── */
function Atur({ game, opsi, setOpsi, pemain, kembali, mulai }) {
  const n = pemain.length;
  const masalah = game.validasi?.(opsi, n) ?? (n < game.minPemain ? `Butuh minimal ${game.minPemain} pemain.` : null);
  const KUNCI_WAKTU = ['durasi', 'waktuPetunjuk', 'waktuVote'];

  // Pembagian peran otomatis (Siapa Penyusup): sistem yang menghitung, tetap bisa diubah manual.
  useEffect(() => {
    if (game.id !== 'penyusup' || opsi.otomatis === false) return;
    const o = susunOtomatis(n);
    if ((Number(opsi.penyusup) || 0) !== o.penyusup || (Number(opsi.mrWhite) || 0) !== o.mrWhite) {
      setOpsi((s) => ({ ...s, penyusup: o.penyusup, mrWhite: o.mrWhite }));
    }
  }, [n, game.id, opsi.otomatis]); // eslint-disable-line react-hooks/exhaustive-deps

  const maksStepper = (kunci, o) => (kunci === 'penyusup' || kunci === 'mrWhite' ? Math.min(o.maks, Math.max(1, batasMusuh(n))) : o.maks);
  return (
    <Layar warna={game.warna}>
      <button onClick={kembali} className="min-h-[52px] self-start rounded-xl border-4 border-[#1A1033] bg-white px-5 py-2 text-lg font-black shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]">← Kembali</button>
      <div className="text-center"><div className="text-7xl">{game.emoji}</div><Judul>{game.nama}</Judul></div>
      <p className="text-center text-lg font-medium">{game.deskripsi}</p>
      <p className="rounded-xl border-4 border-[#1A1033] bg-white px-3 py-2 text-center font-bold">📱 Cara main di 1 HP: {game.cara}</p>
      <Kartu className="flex flex-col gap-3">
        <p className="font-black">👥 {n} pemain: {pemain.map((p) => p.nama).join(', ')}</p>
        {Object.entries(game.opsi).map(([kunci, o]) => {
          if (KUNCI_WAKTU.includes(kunci) && Array.isArray(o)) {
            return <PilihWaktu key={kunci} kunci={kunci} nilai={Number(opsi[kunci])} pilihan={o} onPilih={(v) => setOpsi({ ...opsi, [kunci]: v })} />;
          }
          if (kunci === 'palet' && game.id === 'cocokkan_warna') {
            return (
              <div key={kunci} className="flex flex-col gap-2">
                <span className="text-sm font-black">{LABEL_OPSI[kunci] ?? kunci}:</span>
                <div className="grid grid-cols-3 gap-2">
                  {o.map((v) => <KartuPalet key={v} kunci={v} aktif={opsi[kunci] === v} onPilih={() => setOpsi({ ...opsi, [kunci]: v })} />)}
                </div>
              </div>
            );
          }
          if (typeof o === 'boolean') {
            return (
              <div key={kunci} className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-black">{LABEL_OPSI[kunci] ?? kunci}:</span>
                {[true, false].map((v) => <Chip key={String(v)} aktif={Boolean(opsi[kunci]) === v} onClick={() => setOpsi({ ...opsi, [kunci]: v })}>{v ? 'Aktif' : 'Mati'}</Chip>)}
              </div>
            );
          }
          return (
            <div key={kunci} className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-black">{LABEL_OPSI[kunci] ?? kunci}:</span>
              {Array.isArray(o)
                ? o.map((v) => <Chip key={v} aktif={opsi[kunci] === v} onClick={() => setOpsi({ ...opsi, [kunci]: v })}>{tampilOpsi(kunci, v)}</Chip>)
                : <Stepper label={LABEL_OPSI[kunci]} nilai={Number(opsi[kunci]) || 0} min={o.min} maks={maksStepper(kunci, o)} onUbah={(v) => setOpsi({ ...opsi, [kunci]: v })} />}
            </div>
          );
        })}
        {game.id === 'penyusup' && (
          <p className="text-sm font-bold">
            👤 Warga: {Math.max(0, n - (opsi.penyusup || 0) - (opsi.mrWhite || 0))}. Isi 0 untuk meniadakan Penyusup atau Mr. White, tapi minimal 1 dari keduanya.
            {opsi.otomatis !== false && ' Sistem sudah membagi peran sesuai jumlah pemain — boleh diubah manual.'}
          </p>
        )}
      </Kartu>
      {masalah && <p role="alert" className="rounded-xl border-4 border-[#1A1033] bg-[#FFE14D] px-4 py-3 font-bold">⚠️ {masalah}</p>}
      <Tombol className="mt-auto w-full" disabled={Boolean(masalah)} onClick={() => { if (!masalah) mulai(); }}>Mulai main!</Tombol>
    </Layar>
  );
}
