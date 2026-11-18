'use client';
// components/lobi/Lobby.jsx — Beranda (buat / gabung / cari room, UID, add teman) dan Ruang Tunggu
// (pilih game, pengaturan, ready check, chat, kick, transfer host, poin lobby, template bagikan baru).
import { useEffect, useMemo, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, Kartu, Chip } from '@/components/ui';
import { Stepper, GeserMode } from '@/components/ui/interaksi';
import { LABEL_OPSI, tampilOpsi } from '@/components/ui/label';
import { batasMusuh } from '@/engine/games/penyusup.js';
import { MAKS_PEMAIN } from '@/engine/host.js';

const AVATAR = ['😎', '🤠', '🥳', '🤪', '😈', '🐱', '🦊', '🐸', '🐼', '👽', '🤖', '🦄'];
// Game yang tak seharusnya online (dahi kata butuh sensor miring + HP di dahi, tak cocak multipemain).
const SAJA_OFFLINE = ['dahi_kata'];

export default function Lobby({ mode, onUbahMode }) {
  const { room } = usePermainan();
  return room ? <RuangTunggu /> : <Beranda mode={mode} onUbahMode={onUbahMode} />;
}

function Beranda({ mode, onUbahMode }) {
  const { buatRoom, gabung, terhubung, galat, setGalat, idPemain, cariRoom } = usePermainan();
  const [nama, setNama] = useState('');
  const [avatar, setAvatar] = useState('😎');
  const [kode, setKode] = useState('');
  const [memuat, setMemuat] = useState(false);
  const [pesan, setPesan] = useState('');
  // Konfigurasi room baru: jumlah peserta + izin via link/teman.
  const [maksPeserta, setMaksPeserta] = useState(8);
  const [izinLink, setIzinLink] = useState(false);
  // Pencarian room ("search a room").
  const [cari, setCari] = useState('');
  const [hasilCari, setHasilCari] = useState(null);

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
    const b = await buatRoom(nama.trim(), avatar, { maksPeserta, izinViaLinkTeman: izinLink });
    setMemuat(false);
    if (!b.ok) setPesan(b.pesan);
  }
  async function aksiGabung(viaLink = false) {
    if (!valid()) return;
    if (kode.length < 4) return setPesan('Kode room terdiri dari 4–6 karakter.');
    setMemuat(true);
    const b = await gabung(kode, nama.trim(), avatar, viaLink);
    setMemuat(false);
    if (!b.ok) setPesan(b.pesan);
  }
  async function aksiCari() {
    if (cari.length < 4) { setHasilCari({ ok: false, pesan: 'Kode minimal 4 karakter.' }); return; }
    const b = await cariRoom(cari);
    setHasilCari(b);
    if (b.ok) setKode(b.kode);
  }

  return (
    <Layar warna="#FFF8E7" className="justify-center">
      {onUbahMode && <GeserMode mode={mode} onUbah={onUbahMode} />}
      <h1 className="text-6xl font-black tracking-tight">Unpic<span className="text-[#5B2EFF]">He</span> <span className="text-2xl">🌐</span></h1>
      <p className="-mt-3 text-lg font-medium">Main online: tiap teman pakai HP sendiri. Buat room, bagikan kodenya!</p>

      {/* UID pemain (tampilan ringkas, bisa disalin untuk dijadikan teman). */}
      {idPemain && (
        <Kartu className="flex flex-col gap-1">
          <p className="text-sm font-black">🆔 UID-mu</p>
          <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-lg bg-[#1A1033] px-3 py-2 text-sm font-bold text-white">{idPemain}</code>
            <button onClick={() => { try { navigator.clipboard?.writeText(idPemain); setPesan('UID disalin!'); setTimeout(() => setPesan(''), 1500); } catch {} }}
              className="min-h-[44px] shrink-0 rounded-xl border-4 border-[#1A1033] bg-[#FFE14D] px-3 font-black active:translate-y-[2px]">Salin</button>
          </div>
          <p className="text-xs font-bold opacity-70">Bagikan UID ini ke teman supaya bisa di-add sebagai teman room.</p>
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

      {/* Konfigurasi room baru: jumlah peserta + izin via link/teman */}
      <Kartu className="flex flex-col gap-3">
        <p className="font-black">⚙️ Atur room baru</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-black">Jumlah peserta maks:</span>
          <Stepper label="Jumlah peserta" nilai={maksPeserta} min={2} maks={MAKS_PEMAIN} onUbah={setMaksPeserta} />
        </div>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={izinLink} onChange={(e) => setIzinLink(e.target.checked)} className="h-5 w-5" />
          <span className="text-sm font-bold">🔒 Izinkan gabung hanya via link undangan / teman (room terkunci)</span>
        </label>
      </Kartu>

      <Tombol muat onClick={aksiBuat} disabled={memuat || !terhubung}>{memuat ? 'Sebentar…' : 'Buat room baru'}</Tombol>

      {/* Cari room ("search a room") */}
      <Kartu className="flex flex-col gap-2">
        <p className="text-sm font-black">🔍 Cari room (search a room)</p>
        <div className="flex gap-2">
          <input value={cari} onChange={(e) => setCari(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} maxLength={6} placeholder="KODE" aria-label="Cari room"
            className="w-full rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-3 text-center text-xl font-black tracking-[0.2em] outline-none focus-visible:ring-4 focus-visible:ring-[#5B2EFF]" />
          <Tombol kecil warna="#2EE6A6" terang={false} className="shrink-0" onClick={aksiCari}>Cari</Tombol>
        </div>
        {hasilCari && (
          <p role="status" className={`text-sm font-bold ${hasilCari.ok ? 'text-[#1B8F63]' : ''}`}>{hasilCari.ok ? `✅ Room ${hasilCari.kode} ditemukan! Kode sudah terisi di bawah.` : hasilCari.pesan}</p>
        )}
      </Kartu>

      <div className="flex gap-3">
        <input value={kode} onChange={(e) => setKode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} maxLength={6} placeholder="KODE" aria-label="Kode room"
          className="w-full rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-3 text-center text-2xl font-black tracking-[0.3em] outline-none focus-visible:ring-4 focus-visible:ring-[#5B2EFF]" />
        <Tombol muat warna="#FFE14D" terang={false} className="shrink-0 !px-5 !text-xl" onClick={() => aksiGabung(false)} disabled={memuat || !terhubung}>Gabung</Tombol>
      </div>
      {!terhubung && <p className="font-bold">🔌 Menghubungkan ke Firebase…</p>}
      {(pesan || galat) && <p role="alert" className="rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-4 py-3 font-bold">{pesan || galat}</p>}
    </Layar>
  );
}

function RuangTunggu() {
  const { room, idPemain, daftarGame, pilihMode, ubahPengaturan, siap, mulai, keluar, galat, setGalat, kirimChat, chat, kickPemain, transferHost, addTeman, ubahKonfigurasiRoom } = usePermainan();
  const [salin, setSalin] = useState(false);
  const [mengajukan, setMengajukan] = useState(false);
  const [tampilkanChat, setTampilkanChat] = useState(false);
  const [teksChat, setTeksChat] = useState('');
  const [uidTeman, setUidTeman] = useState('');
  const [panelKelola, setPanelKelola] = useState(false); // panel kick/transfer/add teman
  // Filter game online: Dahi Kata tak seharusnya online.
  const daftarOnline = useMemo(() => daftarGame.filter((g) => g.id !== 'dahi_kata'), [daftarGame]);
  const meta = daftarOnline.find((g) => g.id === room.mode);
  const sayaHost = room.idHost === idPemain;
  const saya = room.pemain.find((p) => p.id === idPemain);
  const aktif = room.pemain.filter((p) => p.terhubung);
  const cukup = meta && aktif.length >= meta.minPemain;
  const semuaSiap = aktif.every((p) => p.siap || p.id === room.idHost);
  const masalah = meta?.validasi?.(room.pengaturan, aktif.length) ?? null;
  // Poin lobby kumulatif (lintas game).
  const poinLobby = room.poinLobby || {};

  useEffect(() => { if (galat) { const t = setTimeout(() => setGalat(''), 4000); return () => clearTimeout(t); } }, [galat, setGalat]);

  // Template bagikan baru: "Gabung room (nama host)! buat main game (game terakhir dipilih host) rame rame! ?kode=KODE"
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
  function kirim() { if (teksChat.trim()) { kirimChat(teksChat); setTeksChat(''); } }

  return (
    <Layar warna="#FFF8E7">
      <header className="flex items-center justify-between gap-2">
        <button onClick={keluar} className="min-h-[52px] rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-5 py-2 text-lg font-black shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]">✕ Keluar</button>
        {/* Kode permainan: jadi "card" yang menandakan bisa diklik (ada border tebal + shadow + ikon ketuk). */}
        <button onClick={bagikan} aria-label="Bagikan kode room" className="rounded-xl border-4 border-[#1A1033] bg-[#5B2EFF] px-4 py-2 text-right text-white shadow-[4px_4px_0_#1A1033] active:translate-y-[2px]">
          <p className="text-xs font-bold opacity-90">{salin ? 'Tautan disalin ✅' : '🃏 Kode room · ketuk untuk bagikan'}</p>
          <p className="text-3xl font-black tracking-[0.25em]">{room.kode}</p>
        </button>
        <button onClick={() => setTampilkanChat(!tampilkanChat)} aria-label="Chat room"
          className="min-h-[52px] rounded-xl border-4 border-[#1A1033] bg-[#FFE14D] px-4 py-2 text-lg font-black shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]">💬</button>
      </header>

      {/* Panel chat */}
      {tampilkanChat && (
        <Kartu className="flex max-h-[40vh] flex-col gap-2">
          <div className="flex-1 overflow-y-auto rounded-xl bg-[#FFF8E7] p-2" style={{ minHeight: '120px' }}>
            {chat.length === 0 ? <p className="text-center text-sm font-bold opacity-60">Belum ada pesan. Sapa temanmu!</p> :
              chat.map((m, i) => (
                <div key={i} className={`mb-1 flex flex-col ${m.id === idPemain ? 'items-end' : 'items-start'}`}>
                  <span className="text-xs font-bold opacity-70">{m.avatar} {m.nama}{m.id === idPemain ? ' (kamu)' : ''}</span>
                  <span className={`max-w-[80%] rounded-xl border-2 border-[#1A1033] px-3 py-1 text-sm font-bold ${m.id === idPemain ? 'bg-[#5B2EFF] text-white' : 'bg-white'}`}>{m.teks}</span>
                </div>
              ))}
          </div>
          <div className="flex gap-2">
            <input value={teksChat} onChange={(e) => setTeksChat(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') kirim(); }} placeholder="Ketik pesan…" maxLength={200}
              className="w-full rounded-xl border-4 border-[#1A1033] bg-white px-3 py-2 text-base font-bold outline-none focus-visible:ring-4 focus-visible:ring-[#5B2EFF]" />
            <Tombol kecil warna="#1A1033" className="shrink-0" onClick={kirim}>Kirim</Tombol>
          </div>
        </Kartu>
      )}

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
        <p className="mt-1 text-center text-xs font-bold opacity-70">🤳 Dahi Kata tak tersedia online (butuh HP di dahi). Mainkan di mode 1 HP.</p>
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
              👤 Warga: {Math.max(0, aktif.length - (Number(room.pengaturan.penyusup) || 0) - (Number(room.pengaturan.mrWhite) || 0))}
              {' '}· Kosongkan salah satu (0) kalau tidak mau ada Penyusup / Mr. White, tapi minimal 1 dari keduanya.
            </p>
          )}
        </Kartu>
      )}

      {/* Konfigurasi room (host): maksPeserta + izin via link/teman */}
      {sayaHost && (
        <Kartu className="flex flex-col gap-2">
          <button onClick={() => setPanelKelola(!panelKelola)} className="flex items-center justify-between text-left">
            <span className="font-black">⚙️ Kelola room</span>
            <span className="rounded-xl border-4 border-[#1A1033] bg-[#FFE14D] px-3 py-1 font-black text-sm">{panelKelola ? 'Tutup' : 'Buka'}</span>
          </button>
          {panelKelola && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-black">Jumlah peserta maks:</span>
                <Stepper label="Jumlah peserta" nilai={room.maksPeserta ?? MAKS_PEMAIN} min={2} maks={MAKS_PEMAIN} onUbah={(v) => ubahKonfigurasiRoom({ maksPeserta: v })} />
              </div>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={Boolean(room.izinViaLinkTeman)} onChange={(e) => ubahKonfigurasiRoom({ izinViaLinkTeman: e.target.checked })} className="h-5 w-5" />
                <span className="text-sm font-bold">🔒 Izinkan gabung hanya via link / teman</span>
              </label>
              <div className="flex flex-col gap-2">
                <p className="text-sm font-black">➕ Add teman (UID) — supaya bisa gabung walau room terkunci:</p>
                <div className="flex gap-2">
                  <input value={uidTeman} onChange={(e) => setUidTeman(e.target.value)} placeholder="UID teman" className="w-full rounded-xl border-4 border-[#1A1033] bg-white px-3 py-2 text-sm font-bold outline-none" />
                  <Tombol kecil warna="#2EE6A6" terang={false} className="shrink-0" onClick={() => { if (uidTeman.trim()) { addTeman(uidTeman); setUidTeman(''); } }}>Add</Tombol>
                </div>
              </div>
              <p className="text-xs font-bold opacity-70">Kick / transfer host: ketuk pemain di daftar di bawah.</p>
            </div>
          )}
        </Kartu>
      )}

      <section aria-label="Daftar pemain">
        <h2 className="mb-2 text-lg font-black">Pemain ({aktif.length}{room.maksPeserta ? `/${room.maksPeserta}` : ''})</h2>
        <ul className="flex flex-col gap-2">
          {room.pemain.map((p) => (
            <li key={p.id} className={`flex items-center justify-between rounded-xl border-4 border-[#1A1033] bg-white px-4 py-2 ${p.terhubung ? '' : 'opacity-40'}`}>
              <div className="flex items-center gap-2">
                <span className="font-bold">{p.avatar} {p.nama}{p.id === room.idHost && ' 👑'}{p.id === idPemain && ' (kamu)'}</span>
                {/* Poin lobby kumulatif (tetap walau ganti game) */}
                {poinLobby[p.id] > 0 && <span className="rounded-full bg-[#FFE14D] px-2 text-xs font-black">🏆 {poinLobby[p.id]}</span>}
              </div>
              <div className="flex items-center gap-2">
                <span className="font-black text-sm">{p.id === room.idHost ? 'Host' : p.siap ? 'Siap ✅' : 'Belum'}</span>
                {/* Host: tombol kick & transfer untuk pemain lain */}
                {sayaHost && p.id !== idPemain && (
                  <span className="flex gap-1">
                    <button onClick={() => transferHost(p.id)} aria-label={`Jadikan ${p.nama} host`} title="Transfer host"
                      className="h-8 w-8 rounded-lg border-2 border-[#1A1033] bg-[#5B2EFF] text-white font-black">👑</button>
                    <button onClick={() => kickPemain(p.id)} aria-label={`Keluarkan ${p.nama}`} title="Kick"
                      className="h-8 w-8 rounded-lg border-2 border-[#1A1033] bg-[#FF5CA8] text-white font-black">✕</button>
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {masalah && sayaHost && cukup && <p role="alert" className="rounded-xl border-4 border-[#1A1033] bg-[#FFE14D] px-4 py-3 font-bold">⚠️ {masalah}</p>}
      {galat && <p role="alert" className="rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-4 py-3 font-bold">{galat}</p>}

      <div className="mt-auto pt-2">
        {sayaHost ? (
          <Tombol muat className="w-full" onClick={aksiMulai} disabled={!cukup || !semuaSiap || mengajukan || Boolean(masalah)}>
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
