'use client';
// components/lobi/Lobby.jsx — Beranda (buat / gabung room) dan Ruang Tunggu (pilih game, pengaturan, ready check).
import { useEffect, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, Kartu, Chip } from '@/components/ui';
import { Stepper, GeserMode } from '@/components/ui/interaksi';
import { batasMusuh } from '@/engine/games/penyusup.js';

const AVATAR = ['😎', '🤠', '🥳', '🤪', '😈', '🐱', '🦊', '🐸', '🐼', '👽', '🤖', '🦄'];
const LABEL_OPSI = { ronde: 'Ronde', durasi: 'Durasi (detik)', kategori: 'Kategori', penyusup: 'Penyusup', mrWhite: 'Mr. White' };
const huruf = (v) => (typeof v === 'string' ? v.charAt(0).toUpperCase() + v.slice(1) : v);

export default function Lobby({ mode, onUbahMode }) {
  const { room } = usePermainan();
  return room ? <RuangTunggu /> : <Beranda mode={mode} onUbahMode={onUbahMode} />;
}

function Beranda({ mode, onUbahMode }) {
  const { buatRoom, gabung, terhubung, galat, setGalat } = usePermainan();
  const [nama, setNama] = useState('');
  const [avatar, setAvatar] = useState('😎');
  const [kode, setKode] = useState('');
  const [memuat, setMemuat] = useState(false);
  const [pesan, setPesan] = useState('');

  useEffect(() => {
    try {
      setNama(localStorage.getItem('unpiche_nama') || '');
      const dariUrl = new URLSearchParams(window.location.search).get('kode');
      if (dariUrl) setKode(dariUrl.toUpperCase().slice(0, 6));
    } catch {}
  }, []);

  const valid = () => {
    if (nama.trim().length < 2) { setPesan('Isi nama panggilan dulu, minimal 2 huruf.'); return false; }
    try { localStorage.setItem('unpiche_nama', nama.trim()); } catch {}
    setPesan(''); setGalat('');
    return true;
  };
  async function aksiBuat() {
    if (!valid()) return;
    setMemuat(true);
    const b = await buatRoom(nama.trim(), avatar);
    setMemuat(false);
    if (!b.ok) setPesan(b.pesan);
  }
  async function aksiGabung() {
    if (!valid()) return;
    if (kode.length < 4) return setPesan('Kode room terdiri dari 4–6 karakter.');
    setMemuat(true);
    const b = await gabung(kode, nama.trim(), avatar);
    setMemuat(false);
    if (!b.ok) setPesan(b.pesan);
  }

  return (
    <Layar warna="#FFF8E7" className="justify-center">
      {onUbahMode && <GeserMode mode={mode} onUbah={onUbahMode} />}
      <h1 className="text-6xl font-black tracking-tight">Unpic<span className="text-[#5B2EFF]">He</span> <span className="text-2xl">🌐</span></h1>
      <p className="-mt-3 text-lg font-medium">Main online: tiap teman pakai HP sendiri. Buat room, bagikan kodenya!</p>

      <label className="flex flex-col gap-2 font-bold">
        Nama panggilan
        <input value={nama} onChange={(e) => setNama(e.target.value)} maxLength={16} placeholder="Contoh: Budi Kece" autoComplete="nickname"
          className="rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-3 text-xl outline-none focus-visible:ring-4 focus-visible:ring-[#5B2EFF]" />
      </label>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Avatar">
        {AVATAR.map((a) => (
          <button key={a} role="radio" aria-checked={avatar === a} onClick={() => setAvatar(a)}
            className={`h-11 w-11 rounded-xl border-4 border-[#1A1033] text-2xl ${avatar === a ? 'bg-[#FFE14D] shadow-[3px_3px_0_#1A1033]' : 'bg-white'}`}>{a}</button>
        ))}
      </div>

      <Tombol onClick={aksiBuat} disabled={memuat || !terhubung}>{memuat ? 'Sebentar…' : 'Buat room baru'}</Tombol>
      <div className="flex gap-3">
        <input value={kode} onChange={(e) => setKode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} maxLength={6} placeholder="KODE" aria-label="Kode room"
          className="w-full rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-3 text-center text-2xl font-black tracking-[0.3em] outline-none focus-visible:ring-4 focus-visible:ring-[#5B2EFF]" />
        <Tombol warna="#FFE14D" terang={false} className="shrink-0 !px-5 !text-xl" onClick={aksiGabung} disabled={memuat || !terhubung}>Gabung</Tombol>
      </div>
      {!terhubung && <p className="font-bold">🔌 Menghubungkan ke Firebase…</p>}
      {(pesan || galat) && <p role="alert" className="rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-4 py-3 font-bold">{pesan || galat}</p>}
    </Layar>
  );
}

function RuangTunggu() {
  const { room, idPemain, daftarGame, pilihMode, ubahPengaturan, siap, mulai, keluar, galat, setGalat } = usePermainan();
  const [salin, setSalin] = useState(false);
  const [mengajukan, setMengajukan] = useState(false);
  const meta = daftarGame.find((g) => g.id === room.mode);
  const sayaHost = room.idHost === idPemain;
  const saya = room.pemain.find((p) => p.id === idPemain);
  const aktif = room.pemain.filter((p) => p.terhubung);
  const cukup = meta && aktif.length >= meta.minPemain;
  const semuaSiap = aktif.every((p) => p.siap || p.id === room.idHost);
  const masalah = meta?.validasi?.(room.pengaturan, aktif.length) ?? null;

  useEffect(() => { if (galat) { const t = setTimeout(() => setGalat(''), 4000); return () => clearTimeout(t); } }, [galat, setGalat]);

  async function bagikan() {
    const url = `${window.location.origin}/?kode=${room.kode}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Main UnpicHe', text: `Gabung room ${room.kode}!`, url });
      else { await navigator.clipboard.writeText(url); setSalin(true); setTimeout(() => setSalin(false), 1500); }
    } catch {}
  }
  async function aksiMulai() {
    setMengajukan(true);
    const b = await mulai();
    setMengajukan(false);
    if (!b.ok) setGalat(b.pesan);
  }

  return (
    <Layar warna="#FFF8E7">
      <header className="flex items-center justify-between">
        <button onClick={keluar} className="font-bold underline underline-offset-4">Keluar</button>
        <button onClick={bagikan} className="text-right" aria-label="Bagikan kode room">
          <p className="text-sm font-bold">{salin ? 'Tautan disalin ✅' : 'Kode room · ketuk untuk bagikan'}</p>
          <p className="text-4xl font-black tracking-[0.25em]">{room.kode}</p>
        </button>
      </header>

      <section aria-label="Pilih game">
        <h2 className="mb-2 text-lg font-black">Pilih game {!sayaHost && <span className="text-sm font-medium">(host yang memilih)</span>}</h2>
        <div className="grid grid-cols-2 gap-2">
          {daftarGame.map((g) => {
            const terpilih = g.id === room.mode;
            return (
              <button key={g.id} onClick={() => sayaHost && pilihMode(g.id)} disabled={!sayaHost} aria-pressed={terpilih}
                style={{ background: g.warna }}
                className={`flex items-center gap-2 rounded-xl border-4 border-[#1A1033] px-2 py-2 text-left transition ${terpilih ? 'shadow-[4px_4px_0_#1A1033]' : 'opacity-50'} ${sayaHost ? 'active:translate-y-[2px]' : 'cursor-default'}`}>
                <span className="text-2xl">{g.emoji}</span>
                <span className="text-sm font-black leading-tight">{g.nama}</span>
              </button>
            );
          })}
        </div>
      </section>

      {meta && (
        <Kartu style={{ background: meta.warna }} className="flex flex-col gap-3">
          <div>
            <p className="text-xl font-black">{meta.emoji} {meta.nama}</p>
            <p className="font-medium">{meta.deskripsi}</p>
            <p className="mt-1 text-sm font-bold">Minimal {meta.minPemain} pemain</p>
          </div>
          {Object.entries(meta.opsi).map(([kunci, opsi]) => (
            <div key={kunci} className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-black">{LABEL_OPSI[kunci] ?? kunci}:</span>
              {Array.isArray(opsi)
                ? opsi.map((o) => <Chip key={o} aktif={room.pengaturan[kunci] === o} disabled={!sayaHost} onClick={() => ubahPengaturan(kunci, o)}>{huruf(o)}</Chip>)
                : typeof opsi === 'object'
                  ? <Stepper label={LABEL_OPSI[kunci]} nilai={Number(room.pengaturan[kunci]) || 0} min={opsi.min} maks={Math.min(opsi.maks, kunci === 'penyusup' || kunci === 'mrWhite' ? Math.max(1, batasMusuh(aktif.length)) : opsi.maks)} disabled={!sayaHost} onUbah={(v) => ubahPengaturan(kunci, v)} />
                  : [true, false].map((o) => <Chip key={String(o)} aktif={room.pengaturan[kunci] === o} disabled={!sayaHost} onClick={() => ubahPengaturan(kunci, o)}>{o ? 'Aktif' : 'Mati'}</Chip>)}
            </div>
          ))}
          {room.mode === 'penyusup' && (
            <p className="text-sm font-bold">
              👤 Warga: {Math.max(0, aktif.length - (Number(room.pengaturan.penyusup) || 0) - (Number(room.pengaturan.mrWhite) || 0))}
              {' '}· Kosongkan salah satu (0) kalau tidak mau ada Penyusup / Mr. White, tapi minimal 1 dari keduanya.
            </p>
          )}
        </Kartu>
      )}

      <section aria-label="Daftar pemain">
        <h2 className="mb-2 text-lg font-black">Pemain ({aktif.length})</h2>
        <ul className="flex flex-col gap-2">
          {room.pemain.map((p) => (
            <li key={p.id} className={`flex items-center justify-between rounded-xl border-4 border-[#1A1033] bg-white px-4 py-2 ${p.terhubung ? '' : 'opacity-40'}`}>
              <span className="font-bold">{p.avatar} {p.nama}{p.id === room.idHost && ' 👑'}{p.id === idPemain && ' (kamu)'}</span>
              <span className="font-black">{p.id === room.idHost ? '' : p.siap ? 'Siap ✅' : 'Belum'}</span>
            </li>
          ))}
        </ul>
      </section>

      {masalah && sayaHost && cukup && <p role="alert" className="rounded-xl border-4 border-[#1A1033] bg-[#FFE14D] px-4 py-3 font-bold">⚠️ {masalah}</p>}
      {galat && <p role="alert" className="rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-4 py-3 font-bold">{galat}</p>}

      <div className="mt-auto pt-2">
        {sayaHost ? (
          <Tombol className="w-full" onClick={aksiMulai} disabled={!cukup || !semuaSiap || mengajukan || Boolean(masalah)}>
            {!cukup ? `Butuh minimal ${meta?.minPemain} pemain` : masalah ? 'Atur jumlah peran dulu' : !semuaSiap ? 'Menunggu yang lain siap' : 'Mulai main!'}
          </Tombol>
        ) : (
          <Tombol warna={saya?.siap ? '#FFFFFF' : '#2EE6A6'} terang={false} className="w-full" onClick={() => siap(!saya?.siap)}>
            {saya?.siap ? 'Batal siap' : 'Aku siap!'}
          </Tombol>
        )}
      </div>
    </Layar>
  );
}
