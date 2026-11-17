'use client';
// components/offline/OfflineApp.jsx — Mode "1 HP rame-rame": satu perangkat dipakai bergantian. Tanpa room, tanpa Firebase.
import { useEffect, useState } from 'react';
import { Layar, Tombol, Kartu, Chip, Judul } from '@/components/ui';
import { GeserMode, Stepper } from '@/components/ui/interaksi';
import { batasMusuh } from '@/engine/games/penyusup.js';
import { DAFTAR_OFFLINE, SAJA_ONLINE, MAKS_PEMAIN_OFFLINE } from './daftar';

const AVATAR = ['😎', '🤠', '🥳', '🤪', '😈', '🐱', '🦊', '🐸', '🐼', '👽', '🤖', '🦄', '🐯', '🐵', '🦁', '🐙', '🐧', '🦖', '🍉', '🌵'];
const KUNCI = 'unpiche_pemain_1hp';
const LABEL_OPSI = { ronde: 'Ronde', durasi: 'Durasi (detik)', kategori: 'Kategori', penyusup: 'Penyusup', mrWhite: 'Mr. White' };
const huruf = (v) => (typeof v === 'string' ? v.charAt(0).toUpperCase() + v.slice(1) : v);
const MEDALI = ['🥇', '🥈', '🥉'];

const buatPemain = (nama, i) => ({ id: `p${Date.now().toString(36)}${i}${Math.random().toString(36).slice(2, 5)}`, nama, avatar: AVATAR[i % AVATAR.length] });
const awal = () => [1, 2, 3].map((n, i) => buatPemain(`Pemain ${n}`, i));

export default function OfflineApp({ mode, onUbahMode }) {
  const [pemain, setPemain] = useState(awal);
  const [layar, setLayar] = useState('beranda'); // beranda | atur | main | hasil
  const [game, setGame] = useState(null);
  const [opsi, setOpsi] = useState({});
  const [skor, setSkor] = useState({});
  const [ringkasan, setRingkasan] = useState(null);
  const [ulang, setUlang] = useState(0);

  useEffect(() => { try { const s = JSON.parse(localStorage.getItem(KUNCI)); if (Array.isArray(s) && s.length) setPemain(s); } catch {} }, []);
  const simpan = (p) => { setPemain(p); try { localStorage.setItem(KUNCI, JSON.stringify(p)); } catch {} };

  const pilihGame = (g) => { setGame(g); setOpsi({ ...g.bawaan }); setLayar('atur'); };
  const mulai = () => { setSkor(Object.fromEntries(pemain.map((p) => [p.id, 0]))); setRingkasan(null); setUlang((u) => u + 1); setLayar('main'); };
  const tambah = (id, n) => setSkor((s) => ({ ...s, [id]: (s[id] ?? 0) + n }));
  const selesai = (r) => { setRingkasan(typeof r === 'string' ? r : null); setLayar('hasil'); };

  if (layar === 'main') {
    const { Komponen } = game;
    return (
      <div className="min-h-dvh" style={{ background: game.warna, '--bar': 'calc(2.75rem + env(safe-area-inset-top))' }}>
        <div className="mx-auto flex h-[calc(2.75rem+env(safe-area-inset-top))] w-full max-w-md items-end gap-2 overflow-x-auto px-4 pb-2 text-[#1A1033]" aria-label="Skor">
          <button onClick={() => { if (confirm('Keluar dari permainan ini?')) setLayar('beranda'); }} className="shrink-0 rounded-full border-2 border-[#1A1033] bg-white px-2 text-sm font-black">✕ Keluar</button>
          {pemain.map((p) => <span key={p.id} className="shrink-0 rounded-full border-2 border-[#1A1033] bg-white px-2 text-sm font-black">{p.avatar} {p.nama} {skor[p.id] ?? 0}</span>)}
        </div>
        <Komponen key={ulang} pemain={pemain} opsi={opsi} meta={game} skor={skor} tambah={tambah} selesai={selesai} />
      </div>
    );
  }

  if (layar === 'hasil') {
    const papan = [...pemain].map((p) => ({ ...p, skor: skor[p.id] ?? 0 })).sort((a, b) => b.skor - a.skor);
    const tertinggi = papan[0]?.skor ?? 0;
    const adaSkor = papan.some((p) => p.skor !== 0);
    return (
      <Layar warna={game.warna}>
        <div className="text-center">
          <div className="anim-pop text-6xl">🏆</div>
          <Judul>Hasil {game.nama}</Judul>
          {ringkasan && <p className="mt-1 text-lg font-bold">{ringkasan}</p>}
        </div>
        {adaSkor && (
          <Kartu className="flex flex-col gap-2">
            {papan.map((p, i) => (
              <div key={p.id} className={`anim-naik flex items-center justify-between rounded-xl border-4 border-[#1A1033] px-3 py-2 ${p.skor === tertinggi && tertinggi > 0 ? 'bg-[#FFE14D]' : 'bg-white'}`} style={{ animationDelay: `${i * 80}ms` }}>
                <span className="text-lg font-black">{MEDALI[i] ?? `${i + 1}.`} {p.avatar} {p.nama}</span>
                <span className="text-2xl font-black tabular-nums">{p.skor}</span>
              </div>
            ))}
          </Kartu>
        )}
        <div className="mt-auto grid grid-cols-2 gap-3">
          <Tombol warna="#FFFFFF" terang={false} className="!text-xl" onClick={mulai}>🔁 Main lagi</Tombol>
          <Tombol warna="#5B2EFF" className="!text-xl" onClick={() => setLayar('beranda')}>Pilih game</Tombol>
        </div>
      </Layar>
    );
  }

  if (layar === 'atur') return <Atur game={game} opsi={opsi} setOpsi={setOpsi} pemain={pemain} kembali={() => setLayar('beranda')} mulai={mulai} />;

  return <Beranda mode={mode} onUbahMode={onUbahMode} pemain={pemain} simpan={simpan} pilihGame={pilihGame} />;
}

/* ───────────── Beranda: daftar game + pemain ───────────── */
function Beranda({ mode, onUbahMode, pemain, simpan, pilihGame }) {
  const [ubah, setUbah] = useState(false);
  const ganti = (id, nama) => simpan(pemain.map((p) => (p.id === id ? { ...p, nama: nama.slice(0, 16) } : p)));
  return (
    <Layar warna="#FFF8E7">
      <GeserMode mode={mode} onUbah={onUbahMode} />
      <header>
        <h1 className="text-6xl font-black tracking-tight">Unpic<span className="text-[#5B2EFF]">He</span> <span className="text-2xl">📱</span></h1>
        <p className="text-lg font-medium">1 HP rame-rame: oper-operan satu HP, tanpa room & tanpa daftar. Pilih game!</p>
      </header>

      <Kartu className="flex flex-col gap-3">
        <button onClick={() => setUbah(!ubah)} className="flex items-center justify-between text-left" aria-expanded={ubah}>
          <span className="text-lg font-black">👥 Pemain ({pemain.length})</span>
          <span className="font-black underline underline-offset-4">{ubah ? 'Selesai' : 'Ubah'}</span>
        </button>
        {!ubah
          ? <div className="flex flex-wrap gap-2">{pemain.map((p) => <span key={p.id} className="rounded-full border-4 border-[#1A1033] bg-white px-3 py-1 font-black">{p.avatar} {p.nama}</span>)}</div>
          : (
            <div className="flex flex-col gap-2">
              {pemain.map((p) => (
                <div key={p.id} className="flex items-center gap-2">
                  <span className="text-2xl">{p.avatar}</span>
                  <input value={p.nama} onChange={(e) => ganti(p.id, e.target.value)} aria-label="Nama pemain" maxLength={16}
                    className="min-w-0 flex-1 rounded-xl border-4 border-[#1A1033] bg-white px-3 py-2 text-lg font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5B2EFF]" />
                  <button onClick={() => pemain.length > 2 && simpan(pemain.filter((x) => x.id !== p.id))} disabled={pemain.length <= 2} aria-label={`Hapus ${p.nama}`}
                    className="h-11 w-11 shrink-0 rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] text-xl font-black disabled:opacity-30">✕</button>
                </div>
              ))}
              <Tombol kecil warna="#FFE14D" terang={false} disabled={pemain.length >= MAKS_PEMAIN_OFFLINE} onClick={() => simpan([...pemain, buatPemain(`Pemain ${pemain.length + 1}`, pemain.length)])}>＋ Tambah pemain</Tombol>
              <p className="text-sm font-bold">Maksimal {MAKS_PEMAIN_OFFLINE} pemain. Nama disimpan di HP ini.</p>
            </div>
          )}
      </Kartu>

      <section aria-label="Daftar game" className="flex flex-col gap-3">
        {DAFTAR_OFFLINE.map((g) => {
          const kurang = pemain.length < g.minPemain;
          return (
            <button key={g.id} onClick={() => !kurang && pilihGame(g)} disabled={kurang} style={{ background: g.warna }}
              className="flex items-center gap-3 rounded-2xl border-4 border-[#1A1033] px-4 py-3 text-left shadow-[5px_5px_0_#1A1033] transition active:translate-x-[3px] active:translate-y-[3px] active:shadow-[2px_2px_0_#1A1033] disabled:opacity-45 disabled:shadow-none">
              <span className="text-4xl">{g.emoji}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-xl font-black leading-tight">{g.nama}</span>
                <span className="block text-sm font-medium leading-snug">{g.cara}</span>
                <span className="mt-1 block text-xs font-black">{kurang ? `Butuh minimal ${g.minPemain} pemain` : `Min. ${g.minPemain} pemain`}</span>
              </span>
            </button>
          );
        })}
      </section>
      {SAJA_ONLINE.length > 0 && <p className="text-center text-sm font-bold">🌐 {SAJA_ONLINE.join(', ')} hanya ada di mode online.</p>}
    </Layar>
  );
}

/* ───────────── Pengaturan sebelum mulai ───────────── */
function Atur({ game, opsi, setOpsi, pemain, kembali, mulai }) {
  const n = pemain.length;
  const masalah = game.validasi?.(opsi, n) ?? (n < game.minPemain ? `Butuh minimal ${game.minPemain} pemain.` : null);
  return (
    <Layar warna={game.warna}>
      <button onClick={kembali} className="self-start font-bold underline underline-offset-4">← Kembali</button>
      <div className="text-center"><div className="text-7xl">{game.emoji}</div><Judul>{game.nama}</Judul></div>
      <p className="text-center text-lg font-medium">{game.deskripsi}</p>
      <Kartu className="flex flex-col gap-3">
        <p className="font-black">👥 {n} pemain: {pemain.map((p) => p.nama).join(', ')}</p>
        {Object.entries(game.opsi).map(([kunci, o]) => (
          <div key={kunci} className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-black">{LABEL_OPSI[kunci] ?? kunci}:</span>
            {Array.isArray(o)
              ? o.map((v) => <Chip key={v} aktif={opsi[kunci] === v} onClick={() => setOpsi({ ...opsi, [kunci]: v })}>{huruf(v)}</Chip>)
              : <Stepper label={LABEL_OPSI[kunci]} nilai={Number(opsi[kunci]) || 0} min={o.min} maks={Math.min(o.maks, Math.max(1, batasMusuh(n)))} onUbah={(v) => setOpsi({ ...opsi, [kunci]: v })} />}
          </div>
        ))}
        {game.id === 'penyusup' && (
          <p className="text-sm font-bold">👤 Warga: {Math.max(0, n - (opsi.penyusup || 0) - (opsi.mrWhite || 0))}. Isi 0 untuk meniadakan Penyusup atau Mr. White, tapi minimal 1 dari keduanya.</p>
        )}
      </Kartu>
      {masalah && <p role="alert" className="rounded-xl border-4 border-[#1A1033] bg-[#FFE14D] px-4 py-3 font-bold">⚠️ {masalah}</p>}
      <Tombol className="mt-auto w-full" disabled={Boolean(masalah)} onClick={mulai}>Mulai main!</Tombol>
    </Layar>
  );
}
