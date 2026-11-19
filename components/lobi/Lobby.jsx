'use client';
// components/lobi/Lobby.jsx — Beranda online (alur: Gabung ruangan / Buat ruangan, UID, Tambah Teman) + Ruang Tunggu.
//
// Layout Ruang Tunggu (sesuai permintaan):
//   - Pemain di PALING ATAS, tombol Siap di bawah pemain
//   - Pilih game di BAWAH pemain
//   - Kode ruangan di PALING BAWAH
//   - Tombol kelola ruangan di kanan-atas
//   - Chat: tombol gampang disadari + bubble 10 detik + titik merah jika belum dibaca
import { useEffect, useMemo, useRef, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, Kartu, Chip, usePopUp } from '@/components/ui';
import { Stepper } from '@/components/ui/interaksi';
import { LABEL_OPSI, tampilOpsi } from '@/components/ui/label';
import { batasMusuh } from '@/engine/games/penyusup.js';
import { MAKS_PEMAIN } from '@/engine/host.js';
import { ChatBubble, TitikMerah, PanelChat } from '@/components/ui/ChatBubble';

const AVATAR = ['😎', '🤠', '🥳', '🤪', '😈', '🐱', '🦊', '🐸', '🐼', '👽', '🤖', '🦄'];

export default function Lobby({ mode, onUbahMode }) {
  const { room } = usePermainan();
  return room ? <RuangTunggu /> : <Beranda mode={mode} onUbahMode={onUbahMode} />;
}

/* ───────────── Beranda: pilih Gabung / Buat ruangan ───────────── */
function Beranda({ mode, onUbahMode }) {
  const { buatRoom, gabung, terhubung, galat, setGalat, idPemain, cariRoomTerbuka, temanGlobal, addTemanGlobal, hapusTemanGlobal } = usePermainan();
  const { beritahu, tanya } = usePopUp();
  const [nama, setNama] = useState('');
  const [avatar, setAvatar] = useState('😎');
  const [tahap, setTahap] = useState('pilih'); // pilih | gabung | buat | tambahTeman
  // Gabung
  const [kode, setKode] = useState('');
  const [memuat, setMemuat] = useState(false);
  const [pesan, setPesan] = useState('');
  // Buat
  const [maksPeserta, setMaksPeserta] = useState(3);
  const [izinGabung, setIzinGabung] = useState('semua'); // semua | teman | undangan
  const [izinMenonton, setIzinMenonton] = useState(true);
  const [hostSetujui, setHostSetujui] = useState(false);
  // Tambah teman
  const [uidInput, setUidInput] = useState('');
  const [namaTeman, setNamaTeman] = useState('');

  useEffect(() => {
    try {
      setNama(localStorage.getItem('unpiche_nama') || '');
      const dariUrl = new URLSearchParams(window.location.search).get('kode');
      if (dariUrl) { setKode(dariUrl.toUpperCase().slice(0, 6)); setTahap('gabung'); }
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
    const b = await buatRoom(nama.trim(), avatar, { maksPeserta, izinGabung, izinMenonton, hostSetujui });
    setMemuat(false);
    if (!b.ok) setPesan(b.pesan);
  }
  async function aksiGabungKode() {
    if (!valid()) return;
    if (kode.length < 4) return setPesan('Kode room terdiri dari 4–6 karakter.');
    setMemuat(true);
    const viaLink = (() => { try { return new URLSearchParams(window.location.search).has('kode'); } catch { return false; } })();
    const b = await gabung(kode, nama.trim(), avatar, viaLink);
    setMemuat(false);
    if (!b.ok) setPesan(b.pesan);
    else if (b.menungguPersetujuan) await beritahu({ judul: 'Menunggu persetujuan host', isi: 'Host mengatur bahwa peserta baru harus disetujui. Tunggu host menyetujui.', emoji: '⏳' });
  }
  async function aksiCariRoom() {
    if (!valid()) return;
    setMemuat(true);
    const b = await cariRoomTerbuka();
    setMemuat(false);
    if (!b.ok) { setPesan(b.pesan); return; }
    setKode(b.kode);
    setPesan(`Room ${b.kode} ditemukan! Klik "Gabung" di bawah.`);
  }
  async function aksiTambahTeman() {
    const u = uidInput.trim();
    if (u.length < 6) { setPesan('UID minimal 6 karakter.'); return; }
    const ok = addTemanGlobal(u, namaTeman || 'Teman');
    if (ok) { setUidInput(''); setNamaTeman(''); await beritahu({ judul: 'Teman ditambahkan', isi: `${u} ditambahkan ke daftar teman.`, emoji: '👥' }); }
    else await beritahu({ judul: 'Sudah ada', isi: 'UID itu sudah ada di daftar teman.', emoji: 'ℹ️' });
  }

  if (tahap === 'pilih') {
    return (
      <Layar warna="#FFF8E7" className="justify-center">
        <h1 className="text-6xl font-black tracking-tight">Unpic<span className="text-[#5B2EFF]">He</span> <span className="text-2xl">🌐</span></h1>
        <p className="-mt-3 text-lg font-medium">Main online: tiap teman pakai HP sendiri.</p>

        {idPemain && (
          <Kartu className="flex flex-col gap-1">
            <p className="text-sm font-black">🆔 UID-mu (bagikan ke teman)</p>
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-lg bg-[#1A1033] px-3 py-2 text-sm font-bold text-white">{idPemain}</code>
              <button onClick={() => { try { navigator.clipboard?.writeText(idPemain); } catch {} }} className="min-h-[44px] shrink-0 rounded-xl border-4 border-[#1A1033] bg-[#FFE14D] px-3 font-black active:translate-y-[2px]">Salin</button>
            </div>
          </Kartu>
        )}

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

        {/* Dua tombol utama: Gabung ruangan & Buat ruangan */}
        <div className="grid grid-cols-2 gap-3">
          <Tombol warna="#5B2EFF" className="!text-xl" onClick={() => setTahap('gabung')}>🚪 Gabung ruangan</Tombol>
          <Tombol warna="#2EE6A6" terang={false} className="!text-xl" onClick={() => setTahap('buat')}>✨ Buat ruangan</Tombol>
        </div>

        {/* Tombol Tambah Teman bulat + daftar teman */}
        <Kartu className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <p className="font-black">👥 Teman ({temanGlobal.length})</p>
            <button onClick={() => setTahap('tambahTeman')} aria-label="Tambah teman"
              className="grid h-12 w-12 place-items-center rounded-full border-4 border-[#1A1033] bg-[#FFE14D] text-2xl font-black shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]">＋</button>
          </div>
          {temanGlobal.length === 0
            ? <p className="text-sm font-bold opacity-70">Belum ada teman. Tap ＋ untuk menambah UID teman.</p>
            : <div className="flex flex-wrap gap-2">{temanGlobal.map((t) => (
                <span key={t.uid} className="flex items-center gap-1 rounded-full border-4 border-[#1A1033] bg-white px-3 py-1 font-black text-sm">
                  {t.nama}
                  <code className="text-xs opacity-60">{t.uid.slice(0, 6)}…</code>
                  <button onClick={() => hapusTemanGlobal(t.uid)} aria-label={`Hapus ${t.nama}`} className="ml-1 text-[#FF5CA8]">✕</button>
                </span>
              ))}</div>}
        </Kartu>

        {!terhubung && <p className="font-bold">🔌 Menghubungkan ke Firebase…</p>}
        {(pesan || galat) && <p role="alert" className="rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-4 py-3 font-bold">{pesan || galat}</p>}
        <button onClick={() => onUbahMode?.('offline')} className="text-center text-sm font-bold opacity-70">← Kembali ke mode 1 HP</button>
      </Layar>
    );
  }

  // Tahap: Gabung ruangan (Cari room + Masukkan kode)
  if (tahap === 'gabung') {
    return (
      <Layar warna="#FFF8E7">
        <button onClick={() => setTahap('pilih')} className="min-h-[48px] self-start rounded-xl border-4 border-[#1A1033] bg-white px-4 font-black active:translate-y-[2px]">← Kembali</button>
        <h2 className="text-3xl font-black">🚪 Gabung ruangan</h2>
        <Kartu className="flex flex-col gap-3">
          <p className="font-black">🔍 Cari room (matching)</p>
          <p className="text-sm font-medium">Sistem mencari room terbuka yang masih kosong & mengizinkan gabung.</p>
          <Tombol warna="#2EE6A6" terang={false} disabled={memuat || !terhubung} onClick={aksiCariRoom}>{memuat ? 'Mencari…' : '🎯 Cari room kosong'}</Tombol>
        </Kartu>
        <Kartu className="flex flex-col gap-3">
          <p className="font-black">⌨️ Masukkan kode</p>
          <input value={kode} onChange={(e) => setKode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} maxLength={6} placeholder="KODE" aria-label="Kode room" autoFocus
            className="w-full rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-3 text-center text-3xl font-black tracking-[0.3em] outline-none focus-visible:ring-4 focus-visible:ring-[#5B2EFF]" />
          <Tombol muat warna="#FFE14D" terang={false} disabled={memuat || !terhubung || kode.length < 4} onClick={aksiGabungKode}>Gabung</Tombol>
        </Kartu>
        {(pesan || galat) && <p role="alert" className="rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-4 py-3 font-bold">{pesan || galat}</p>}
      </Layar>
    );
  }

  // Tahap: Buat ruangan
  if (tahap === 'buat') {
    return (
      <Layar warna="#FFF8E7">
        <button onClick={() => setTahap('pilih')} className="min-h-[48px] self-start rounded-xl border-4 border-[#1A1033] bg-white px-4 font-black active:translate-y-[2px]">← Kembali</button>
        <h2 className="text-3xl font-black">✨ Buat ruangan</h2>

        <Kartu className="flex flex-col gap-3">
          <p className="font-black">Jumlah peserta (maks)</p>
          <div className="flex items-center gap-2">
            <Stepper label="Jumlah peserta" nilai={maksPeserta} min={2} maks={MAKS_PEMAIN} onUbah={setMaksPeserta} />
            <span className="text-sm font-bold opacity-70">orang</span>
          </div>
        </Kartu>

        <Kartu className="flex flex-col gap-3">
          <p className="font-black">Siapa yang bisa bergabung?</p>
          {[
            { id: 'semua', nama: 'Semua orang', ket: 'Siapa saja yang tahu kode bisa masuk' },
            { id: 'teman', nama: 'Teman saja', ket: 'Hanya UID yang kamu tambahkan sebagai teman' },
            { id: 'undangan', nama: 'Hanya melalui undangan', ket: 'Hanya yang punya link undangan' },
          ].map((o) => (
            <label key={o.id} className={`flex cursor-pointer items-start gap-2 rounded-xl border-4 p-3 ${izinGabung === o.id ? 'border-[#1A1033] bg-[#FFE14D]' : 'border-[#1A1033] bg-white'}`}>
              <input type="radio" name="izinGabung" checked={izinGabung === o.id} onChange={() => setIzinGabung(o.id)} className="mt-1 h-5 w-5" />
              <div>
                <p className="font-black">{o.nama}</p>
                <p className="text-xs font-bold opacity-70">{o.ket}</p>
              </div>
            </label>
          ))}
        </Kartu>

        <Kartu className="flex flex-col gap-2">
          <p className="font-black">Pengaturan peserta</p>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={izinMenonton} onChange={(e) => setIzinMenonton(e.target.checked)} className="h-5 w-5" />
            <span className="text-sm font-bold">Izinkan menonton (pemain gabung saat game berjalan bisa nonton)</span>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={hostSetujui} onChange={(e) => setHostSetujui(e.target.checked)} className="h-5 w-5" />
            <span className="text-sm font-bold">Host harus menyetujui peserta baru</span>
          </label>
        </Kartu>

        <Tombol muat className="w-full" disabled={memuat || !terhubung} onClick={aksiBuat}>{memuat ? 'Sebentar…' : 'Buat ruangan!'}</Tombol>
        {(pesan || galat) && <p role="alert" className="rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-4 py-3 font-bold">{pesan || galat}</p>}
      </Layar>
    );
  }

  // Tahap: Tambah Teman
  if (tahap === 'tambahTeman') {
    return (
      <Layar warna="#FFF8E7">
        <button onClick={() => setTahap('pilih')} className="min-h-[48px] self-start rounded-xl border-4 border-[#1A1033] bg-white px-4 font-black active:translate-y-[2px]">← Kembali</button>
        <h2 className="text-3xl font-black">＋ Tambah teman</h2>
        <p className="font-medium">Minta UID temanmu (ada di beranda dia), lalu tambahkan. Teman yang ditambahkan bisa gabung ke room yang kamu kunci untuk "Teman saja".</p>
        <label className="flex flex-col gap-2 font-bold">UID teman
          <input value={uidInput} onChange={(e) => setUidInput(e.target.value.trim())} placeholder="Tempel UID…" className="rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-3 text-base font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5B2EFF]" />
        </label>
        <label className="flex flex-col gap-2 font-bold">Nama panggilan (opsional)
          <input value={namaTeman} onChange={(e) => setNamaTeman(e.target.value)} maxLength={16} placeholder="Contoh: Doni" className="rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-3 text-base font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5B2EFF]" />
        </label>
        <Tombol className="w-full" disabled={uidInput.trim().length < 6} onClick={aksiTambahTeman}>Tambah teman</Tombol>
        {temanGlobal.length > 0 && (
          <Kartu className="flex flex-col gap-2">
            <p className="font-black">Daftar teman</p>
            {temanGlobal.map((t) => (
              <div key={t.uid} className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#1A1033] bg-white px-3 py-2">
                <div className="min-w-0">
                  <p className="font-black">{t.nama}</p>
                  <code className="text-xs opacity-60">{t.uid}</code>
                </div>
                <button onClick={async () => { const ya = await tanya({ judul: 'Hapus teman?', isi: `Hapus ${t.nama} dari daftar teman?`, emoji: '🗑️' }); if (ya) hapusTemanGlobal(t.uid); }} className="h-9 w-9 rounded-lg border-2 border-[#1A1033] bg-[#FF5CA8] text-white font-black">✕</button>
              </div>
            ))}
          </Kartu>
        )}
        {pesan && <p role="alert" className="rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-4 py-3 font-bold">{pesan}</p>}
      </Layar>
    );
  }
  return null;
}

/* ───────────── Ruang Tunggu: layout baru ───────────── */
function RuangTunggu() {
  const { room, idPemain, daftarGame, pilihMode, ubahPengaturan, siap, mulai, keluar, galat, setGalat, kirimChat, chat, kickPemain, transferHost, addTeman, gantiKodeRoom, ubahIzinGabung, keluarDariGame, temanGlobal } = usePermainan();
  const { beritahu, tanya } = usePopUp();
  const [salin, setSalin] = useState(false);
  const [mengajukan, setMengajukan] = useState(false);
  const [chatBuka, setChatBuka] = useState(false);
  const [terakhirDilihat, setTerakhirDilihat] = useState(Date.now());
  const [kelolaBuka, setKelolaBuka] = useState(false);
  const daftarOnline = useMemo(() => daftarGame.filter((g) => g.id !== 'dahi_kata'), [daftarGame]);
  const meta = daftarOnline.find((g) => g.id === room.mode);
  const sayaHost = room.idHost === idPemain;
  const saya = room.pemain.find((p) => p.id === idPemain);
  const aktif = room.pemain.filter((p) => p.terhubung);
  const cukup = meta && aktif.length >= meta.minPemain;
  const semuaSiap = aktif.every((p) => p.siap || p.id === room.idHost);
  const masalah = meta?.validasi?.(room.pengaturan, aktif.length) ?? null;
  const poinLobby = room.poinLobby || {};
  const pesanBaru = chat.some((m) => m.t > terakhirDilihat);

  useEffect(() => { if (galat) { const t = setTimeout(() => setGalat(''), 4000); return () => clearTimeout(t); } }, [galat, setGalat]);

  async function bagikan() {
    const host = room.pemain.find((p) => p.id === room.idHost);
    const namaHost = host?.nama || 'Host';
    const namaGame = meta?.nama || 'UnpicHe';
    const url = `${window.location.origin}/?kode=${room.kode}`;
    const teks = `Gabung room ${namaHost}!\nbuat main game ${namaGame} rame rame!\n${url}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Main UnpicHe', text: teks, url });
      else { await navigator.clipboard.writeText(teks); setSalin(true); setTimeout(() => setSalin(false), 1500); }
    } catch {}
  }
  async function aksiMulai() {
    setMengajukan(true);
    const b = await mulai();
    setMengajukan(false);
    if (!b.ok) setGalat(b.pesan);
  }
  async function aksiGantiKode() {
    const ya = await tanya({ judul: 'Ganti kode room?', isi: 'Kode undangan lama tak bisa dipakai lagi. Peserta yang sudah ada tetap di room.', emoji: '🔄' });
    if (!ya) return;
    const b = await gantiKodeRoom();
    if (b.ok) await beritahu({ judul: 'Kode baru', isi: `Kode room sekarang: ${b.kode}`, emoji: '🃏' });
    else await beritahu({ judul: 'Gagal', isi: b.pesan, emoji: '⚠️' });
  }

  return (
    <Layar warna="#FFF8E7">
      {/* Header: kelola di KANAN-ATAS */}
      <header className="flex items-center justify-between gap-2">
        <button onClick={async () => {
          const ya = await tanya({ judul: 'Keluar dari room?', isi: 'Kamu akan meninggalkan room ini.', emoji: '🚪' });
          if (ya) keluar();
        }} className="min-h-[52px] rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-4 font-black active:translate-y-[2px]">✕ Keluar</button>
        <h1 className="text-2xl font-black">Ruang tunggu</h1>
        <button onClick={() => setKelolaBuka(true)} aria-label="Kelola ruangan"
          className="min-h-[52px] rounded-xl border-4 border-[#1A1033] bg-[#5B2EFF] px-4 text-white font-black shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]">⚙️ Kelola</button>
      </header>

      {/* Chat: tombol mengambang di kanan + bubble + titik merah */}
      <button onClick={() => { setChatBuka(true); setTerakhirDilihat(Date.now()); }} aria-label="Buka chat"
        className="fixed right-3 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[80] grid h-14 w-14 place-items-center rounded-full border-4 border-[#1A1033] bg-[#FFE14D] text-2xl shadow-[4px_4px_0_#1A1033] active:translate-y-[2px]">
        💬 <TitikMerah adaBaru={pesanBaru} />
      </button>
      <ChatBubble chat={chat} terakhirDilihat={terakhirDilihat} onLihat={(t) => setTerakhirDilihat(t)} />
      {chatBuka && <PanelChat chat={chat} idPemain={idPemain} onKirim={kirimChat} onTutup={() => setChatBuka(false)} />}

      {/* 1) PEMAIN di PALING ATAS + tombol Siap di bawah pemain */}
      <section aria-label="Daftar pemain">
        <h2 className="mb-2 text-lg font-black">Pemain ({aktif.length}{room.maksPeserta ? `/${room.maksPeserta}` : ''})</h2>
        <ul className="flex flex-col gap-2">
          {room.pemain.map((p) => (
            <li key={p.id} className={`flex items-center justify-between rounded-xl border-4 border-[#1A1033] bg-white px-4 py-2 ${p.terhubung ? '' : 'opacity-40'}`}>
              <div className="flex min-w-0 items-center gap-2">
                <span className="font-bold">{p.avatar} {p.nama}{p.id === room.idHost && ' 👑'}{p.id === idPemain && ' (kamu)'}</span>
                {poinLobby[p.id] > 0 && <span className="rounded-full bg-[#FFE14D] px-2 text-xs font-black">🏆 {poinLobby[p.id]}</span>}
              </div>
              <div className="flex items-center gap-2">
                <span className="font-black text-sm">{p.id === room.idHost ? 'Host' : p.siap ? 'Siap ✅' : 'Belum'}</span>
                {sayaHost && p.id !== idPemain && (
                  <span className="flex gap-1">
                    <button onClick={() => transferHost(p.id)} aria-label={`Jadikan ${p.nama} host`} title="Pindahkan host"
                      className="h-8 w-8 rounded-lg border-2 border-[#1A1033] bg-[#5B2EFF] text-white font-black">👑</button>
                    <button onClick={async () => { const ya = await tanya({ judul: 'Keluarkan pemain?', isi: `Keluarkan ${p.nama} dari room?`, emoji: '🚪' }); if (ya) kickPemain(p.id); }} aria-label={`Keluarkan ${p.nama}`} title="Kick pemain"
                      className="h-8 w-8 rounded-lg border-2 border-[#1A1033] bg-[#FF5CA8] text-white font-black">✕</button>
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Tombol Siap di bawah pemain */}
      <Tombol warna={saya?.siap ? '#FFFFFF' : '#2EE6A6'} terang={false} className="w-full" onClick={() => siap(!saya?.siap)}>
        {saya?.siap ? 'Batal siap' : 'Aku siap!'}
      </Tombol>

      {/* 2) PILIH GAME di bawah pemain */}
      <section aria-label="Pilih game">
        <h2 className="mb-2 text-lg font-black">Pilih game {!sayaHost && <span className="text-sm font-medium">(host yang memilih)</span>}</h2>
        <div className="grid grid-cols-2 gap-2">
          {daftarOnline.map((g) => {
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
                ? opsi.map((o) => <Chip key={o} aktif={room.pengaturan[kunci] === o} disabled={!sayaHost} onClick={() => ubahPengaturan(kunci, o)}>{tampilOpsi(kunci, o)}</Chip>)
                : typeof opsi === 'object'
                  ? <Stepper label={LABEL_OPSI[kunci]} nilai={Number(room.pengaturan[kunci]) || 0} min={opsi.min} maks={Math.min(opsi.maks, kunci === 'penyusup' || kunci === 'mrWhite' ? Math.max(1, batasMusuh(aktif.length)) : opsi.maks)} disabled={!sayaHost} onUbah={(v) => ubahPengaturan(kunci, v)} />
                  : [true, false].map((o) => <Chip key={String(o)} aktif={room.pengaturan[kunci] === o} disabled={!sayaHost} onClick={() => ubahPengaturan(kunci, o)}>{o ? 'Aktif' : 'Mati'}</Chip>)}
            </div>
          ))}
          {room.mode === 'penyusup' && (
            <p className="text-sm font-bold">
              {(room.pengaturan.mode === 'aturPeranku')
                ? '🎭 Atur peranku: tak ada kata, tak ada Mr. White.'
                : `👤 Warga: ${Math.max(0, aktif.length - (Number(room.pengaturan.penyusup) || 0) - (Number(room.pengaturan.mrWhite) || 0))} · Kosongkan salah satu (0) kalau tak mau ada Dalang / Mr. White, tapi minimal 1 dari keduanya.`}
            </p>
          )}
        </Kartu>
      )}

      {masalah && sayaHost && cukup && <p role="alert" className="rounded-xl border-4 border-[#1A1033] bg-[#FFE14D] px-4 py-3 font-bold">⚠️ {masalah}</p>}
      {galat && <p role="alert" className="rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-4 py-3 font-bold">{galat}</p>}

      {sayaHost && (
        <Tombol muat className="w-full" onClick={aksiMulai} disabled={!cukup || !semuaSiap || mengajukan || Boolean(masalah)}>
          {!cukup ? `Butuh minimal ${meta?.minPemain} pemain` : masalah ? 'Atur jumlah peran dulu' : !semuaSiap ? 'Menunggu yang lain siap' : 'Mulai main!'}
        </Tombol>
      )}

      {/* 3) KODE RUANGAN di PALING BAWAH */}
      <button onClick={bagikan} aria-label="Bagikan kode room" className="rounded-2xl border-4 border-[#1A1033] bg-[#5B2EFF] px-4 py-3 text-center text-white shadow-[5px_5px_0_#1A1033] active:translate-y-[3px]">
        <p className="text-xs font-bold opacity-90">{salin ? 'Tautan disalin ✅' : '🃏 Kode room · ketuk untuk bagikan'}</p>
        <p className="text-4xl font-black tracking-[0.25em]">{room.kode}</p>
      </button>

      {/* Panel kelola ruangan */}
      {kelolaBuka && (
        <div className="fixed inset-0 z-[105] flex flex-col bg-[#1A1033] p-4 text-[#FFF8E7]">
          <header className="mb-3 flex items-center justify-between">
            <h2 className="text-2xl font-black">⚙️ Kelola ruangan</h2>
            <button onClick={() => setKelolaBuka(false)} className="min-h-[44px] rounded-xl border-4 border-[#FFF8E7] bg-[#FF5CA8] px-3 font-black text-[#1A1033]">✕</button>
          </header>
          <div className="flex-1 overflow-y-auto flex flex-col gap-3">
            <Kartu className="bg-white text-[#1A1033]">
              <p className="font-black">Siapa yang bisa bergabung?</p>
              <div className="mt-2 flex flex-col gap-2">
                {['semua', 'teman', 'undangan'].map((o) => (
                  <label key={o} className={`flex items-center gap-2 rounded-xl border-4 p-2 ${room.izinGabung === o ? 'border-[#1A1033] bg-[#FFE14D]' : 'border-[#1A1033]'}`}>
                    <input type="radio" checked={room.izinGabung === o} onChange={() => ubahIzinGabung({ izinGabung: o })} className="h-5 w-5" disabled={!sayaHost} />
                    <span className="font-bold">{o === 'semua' ? 'Semua orang' : o === 'teman' ? 'Teman saja' : 'Hanya undangan'}</span>
                  </label>
                ))}
              </div>
            </Kartu>
            <Kartu className="bg-white text-[#1A1033]">
              <p className="font-black">Pengaturan peserta</p>
              <label className="mt-2 flex items-center gap-2">
                <input type="checkbox" checked={Boolean(room.izinMenonton)} onChange={(e) => ubahIzinGabung({ izinMenonton: e.target.checked })} disabled={!sayaHost} className="h-5 w-5" />
                <span className="font-bold text-sm">Izinkan menonton saat game berjalan</span>
              </label>
              <label className="mt-1 flex items-center gap-2">
                <input type="checkbox" checked={Boolean(room.hostSetujui)} onChange={(e) => ubahIzinGabung({ hostSetujui: e.target.checked })} disabled={!sayaHost} className="h-5 w-5" />
                <span className="font-bold text-sm">Host harus menyetujui peserta baru</span>
              </label>
            </Kartu>
            <Kartu className="bg-white text-[#1A1033]">
              <p className="font-black">Pengaturan fungsi</p>
              <ul className="mt-2 flex flex-col gap-2 text-sm font-bold">
                <li>🚪 <b>Kick pemain</b> — ketuk ✕ di pemain (daftar di atas)</li>
                <li>👑 <b>Pindahkan host</b> — ketuk 👑 di pemain</li>
                <li>🔄 <b>Ganti kode room</b> — buat kode undangan baru
                  <button disabled={!sayaHost} onClick={aksiGantiKode} className="mt-1 block w-full rounded-xl border-4 border-[#1A1033] bg-[#FFE14D] px-3 py-2 font-black disabled:opacity-40">Ganti kode</button>
                </li>
                <li>💬 <b>Chat room</b> — ketuk tombol 💬</li>
              </ul>
            </Kartu>
            {/* Tambah teman ke room (untuk izin "teman") */}
            {sayaHost && (
              <Kartu className="bg-white text-[#1A1033]">
                <p className="font-black">Tambah teman ke room (UID)</p>
                <TambahTemanKeRoom temanGlobal={temanGlobal} addTeman={addTeman} />
              </Kartu>
            )}
          </div>
        </div>
      )}
    </Layar>
  );
}

function TambahTemanKeRoom({ temanGlobal, addTeman }) {
  const [uid, setUid] = useState('');
  return (
    <div className="mt-2 flex flex-col gap-2">
      <div className="flex gap-2">
        <input value={uid} onChange={(e) => setUid(e.target.value.trim())} placeholder="UID teman" className="w-full rounded-xl border-4 border-[#1A1033] bg-white px-3 py-2 text-sm font-bold outline-none" />
        <button onClick={() => { if (uid) { addTeman(uid); setUid(''); } }} className="min-h-[44px] shrink-0 rounded-xl border-4 border-[#1A1033] bg-[#2EE6A6] px-3 font-black">Add</button>
      </div>
      {temanGlobal.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {temanGlobal.map((t) => (
            <button key={t.uid} onClick={() => addTeman(t.uid)} className="rounded-full border-2 border-[#1A1033] bg-white px-2 py-1 text-xs font-black active:translate-y-[2px]">＋ {t.nama}</button>
          ))}
        </div>
      )}
    </div>
  );
}
