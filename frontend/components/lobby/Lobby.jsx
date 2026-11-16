// ============================================================
// components/lobby/Lobby.jsx — Layar utama Lobby UnpicHe
// Fungsi: input nama, buat room (kode 4-6 digit), gabung via kode,
// pilih mode permainan, ready check, dan tombol mulai (khusus host).
// UI: Gen-Z — tombol besar, warna-warni, transisi cepat.
// ============================================================
import { useState } from 'react';
import useSoket from '../../hooks/useSoket';
import DaftarPemain from './DaftarPemain';
import PilihMode from './PilihMode';

// Pilihan avatar emoji ala Gen-Z
const AVATAR = ['😎', '🤠', '🥳', '👽', '🐱', '🦖', '🍕', '💀'];

export default function Lobby() {
  // ---------- State lokal form ----------
  const [namaPanggilan, setNamaPanggilan] = useState('');
  const [kodeRoom, setKodeRoom] = useState('');
  const [avatar, setAvatar] = useState(AVATAR[0]);
  const [tab, setTab] = useState('masuk'); // 'masuk' | 'buat'

  // ---------- Dari hook socket realtime ----------
  const {
    terhubung, stateRoom, pesanError, setPesanError,
    buatRoom, gabungRoom, kirimSiap, mulaiMain,
  } = useSoket();

  const sudahDiRoom = Boolean(stateRoom);

  // ---------- Aksi ----------
  async function handleBuatRoom(e) {
    e.preventDefault();
    if (namaPanggilan.trim().length < 2) {
      return setPesanError('Nama panggilan minimal 2 karakter ya!');
    }
    const respons = await buatRoom(namaPanggilan.trim(), { emoji: avatar });
    if (respons.ok) setPesanError(''); // sukses -> server broadcast lobby:state
    return undefined;
  }

  async function handleGabungRoom(e) {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(kodeRoom)) {
      return setPesanError('Kode room harus 4-6 angka!');
    }
    const respons = await gabungRoom(kodeRoom, namaPanggilan.trim(), { emoji: avatar });
    if (respons.ok) setPesanError('');
    return undefined;
  }

  // ---------- RENDER: layar masuk (belum punya room) ----------
  if (!sudahDiRoom) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 p-5">
        <header className="text-center">
          <h1 className="anim-pop text-5xl font-black tracking-tight">
            Un<span className="text-[var(--pink)]">pic</span>He 🎉
          </h1>
          <p className="mt-1 font-bold text-white/60">Party game satu HP, rame-rame!</p>
        </header>

        {/* Tab Buat / Gabung */}
        <div className="flex rounded-2xl bg-white/10 p-1 font-bold">
          <button
            className={`flex-1 rounded-xl py-3 transition-all ${tab === 'masuk' ? 'bg-[var(--ungu)]' : 'opacity-60'}`}
            onClick={() => setTab('masuk')}
          >
            🔑 Gabung Room
          </button>
          <button
            className={`flex-1 rounded-xl py-3 transition-all ${tab === 'buat' ? 'bg-[var(--pink)]' : 'opacity-60'}`}
            onClick={() => setTab('buat')}
          >
            ✨ Buat Room
          </button>
        </div>

        {/* Input nama + avatar */}
        <label className="font-bold text-white/80">Nama Panggilan</label>
        <input
          value={namaPanggilan}
          onChange={(e) => setNamaPanggilan(e.target.value)}
          placeholder="cth: Riko si Penyusup"
          maxLength={20}
          className="rounded-2xl border-2 border-white/20 bg-white/10 px-5 py-4 text-xl font-bold outline-none focus:border-[var(--kuning)]"
        />

        <div className="flex flex-wrap gap-2">
          {AVATAR.map((emoji) => (
            <button
              key={emoji}
              onClick={() => setAvatar(emoji)}
              className={`text-3xl transition-transform active:scale-90 ${avatar === emoji ? 'scale-125' : 'opacity-40'}`}
              aria-label={`Pilih avatar ${emoji}`}
            >
              {emoji}
            </button>
          ))}
        </div>

        {tab === 'masuk' && (
          <form onSubmit={handleGabungRoom} className="flex flex-col gap-4">
            <input
              value={kodeRoom}
              onChange={(e) => setKodeRoom(e.target.value.replace(/\D/g, ''))}
              inputMode="numeric"
              placeholder="Masukkan kode room"
              maxLength={6}
              className="rounded-2xl border-2 border-white/20 bg-white/10 px-5 py-4 text-center text-3xl font-black tracking-[0.4em] outline-none focus:border-[var(--tosca)]"
            />
            <button type="submit" className="btn-besar btn-ungu" disabled={!terhubung}>
              🚪 Masuk Room
            </button>
          </form>
        )}

        {tab === 'buat' && (
          <form onSubmit={handleBuatRoom} className="flex flex-col gap-4">
            <button type="submit" className="btn-besar btn-pink" disabled={!terhubung}>
              💥 Buat Room Baru
            </button>
          </form>
        )}

        {!terhubung && <p className="text-center font-bold text-[var(--kuning)]">Menyambungkan ke server…</p>}
        {pesanError && <p className="anim-goyang text-center font-bold text-red-400">⚠️ {pesanError}</p>}
      </main>
    );
  }

  // ---------- RENDER: sudah di dalam room ----------
  const pemainSaya = stateRoom.pemain.find((p) => p.namaPanggilan === namaPanggilan);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 p-5">
      {/* Kode room besar-besar biar mudah diteriakkan */}
      <section className="rounded-3xl border-2 border-[var(--kuning)]/40 bg-white/5 p-5 text-center">
        <p className="font-bold text-white/60">Kode Room — bagikan ke temanmu!</p>
        <p className="anim-pop text-6xl font-black tracking-[0.25em] text-[var(--kuning)]">
          {stateRoom.kodeRoom}
        </p>
        <p className="mt-1 text-sm font-bold text-white/50">
          Mode aktif: {
            { 'dahi-kata': '🙌 Dahi Kata', penyusup: '🕵️ Siapa Penyusup?', 'bom-chaos': '💣 Bom Chaos' }[stateRoom.mode]
          }
        </p>
      </section>

      {/* Daftar pemain + status siap (real-time dari event lobby:state) */}
      <DaftarPemain pemain={stateRoom.pemain} />

      {/* Pemilih mode (hanya tampil di fase lobby) */}
      {stateRoom.fase === 'lobby' && <PilihMode modeAktif={stateRoom.mode} />}

      {/* Ready check untuk semua pemain */}
      <button
        onClick={() => kirimSiap(!pemainSaya?.siap)}
        className={`btn-besar ${pemainSaya?.siap ? 'btn-tosca' : 'btn-ungu'}`}
      >
        {pemainSaya?.siap ? '✅ SIAP! (ketuk untuk batal)' : '🙋 Saya Siap Main!'}
      </button>

      {/* Tombol MULAI — hanya muncul bila SEMUA siap (host yang menekan) */}
      {stateRoom.pemain.length >= 2 && stateRoom.pemain.every((p) => p.siap) && (
        <button onClick={mulaiMain} className="btn-besar btn-pink anim-pop">
          🚀 Mulai Permainan!
        </button>
      )}

      {pesanError && <p className="anim-goyang text-center font-bold text-red-400">⚠️ {pesanError}</p>}
    </main>
  );
}
