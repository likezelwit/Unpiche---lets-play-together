'use client';
// Router tingkat atas. Halaman depan = mode 1 HP rame-rame (daftar game). Geser saklar ke kiri & tahan 2 detik → online.
//   Online: LOBI → HITUNG_MUNDUR → BERMAIN → HASIL → LOBI
// Revisi: loading layar penuh tidak lagi otomatis di semua tombol (hanya yang penting meminta `muat`),
// semua tombol cukup cooldown 0,5 detik; popup memakai komponen sendiri; tombol back HP dalam room online
// menanyakan tujuan dulu (kembali ke lobi / keluar room), bukan langsung keluar aplikasi.
import { useEffect, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import Lobby from '@/components/lobi/Lobby';
import GameRouter from '@/components/game/GameRouter';
import HasilAkhir from '@/components/game/HasilAkhir';
import OfflineApp from '@/components/offline/OfflineApp';
import { Layar } from '@/components/ui';
import { GeserMode } from '@/components/ui/interaksi';
import { MuatProvider } from '@/components/ui/Muat';
import { PopupProvider, usePopup } from '@/components/ui/Popup';

export default function Aplikasi() {
  return (
    <PopupProvider>
      <Dalam />
    </PopupProvider>
  );
}

function Dalam() {
  const { room } = usePermainan();
  const [mode, setMode] = useState(null); // null = sedang menentukan; 'offline' | 'online'

  // Awal: 1 HP. Kecuali ada tautan undangan (?kode=) atau sesi room sebelumnya → langsung online.
  useEffect(() => {
    let online = false;
    try { online = new URLSearchParams(window.location.search).has('kode') || Boolean(localStorage.getItem('unpiche_sesi')); } catch {}
    setMode(online ? 'online' : 'offline');
  }, []);

  return <MuatProvider otomatis={false}><Isi mode={mode} setMode={setMode} /></MuatProvider>;
}

function Isi({ mode, setMode }) {
  const { room, hitungMundur, idPemain, galat, keluar, kembaliLobi } = usePermainan();
  const popup = usePopup();
  const sedangDalamRoom = Boolean(room);

  // Tombol back HP saat berada dalam room online: tampilkan popup pilihan, jangan keluar aplikasi.
  useEffect(() => {
    if (mode !== 'online' || !sedangDalamRoom) return;
    const saatPop = async () => {
      const dalamMain = room.status === 'BERMAIN' || room.status === 'HITUNG_MUNDUR';
      const host = room.idHost === idPemain;
      const oke = await popup.tanya(
        host ? 'Kembali ke lobi? Permainan yang sedang berjalan akan dibatalkan.' : 'Keluar dari room ini?',
        { ya: host ? 'Kembali ke lobi' : 'Ya, keluar', judul: 'Tombol back', tidak: 'Tetap di sini' },
      );
      if (!oke) { try { history.pushState({ unpiche: 1 }, ''); } catch {} return; }
      if (host) kembaliLobi(); else keluar();
    };
    window.addEventListener('popstate', saatPop);
    return () => window.removeEventListener('popstate', saatPop);
  }, [mode, sedangDalamRoom, room, idPemain]); // eslint-disable-line react-hooks/exhaustive-deps

  if (mode === null) return <Layar><div className="m-auto text-center text-xl font-black">Memuat…</div></Layar>;

  // Sedang berada di dalam room online → tampilan online, apa pun saklarnya
  if (room) {
    if (room.status === 'LOBI') return <Lobby />;
    if (room.status === 'HITUNG_MUNDUR') {
      return (
        <div className="grid min-h-dvh place-items-center bg-[#5B2EFF] text-white">
          <div key={hitungMundur} className="anim-pop text-[9rem] font-black leading-none" aria-live="assertive">
            {hitungMundur === null ? '…' : hitungMundur > 0 ? hitungMundur : 'GAS!'}
          </div>
        </div>
      );
    }
    if (room.status === 'BERMAIN') return <GameRouter />;
    return <HasilAkhir />;
  }

  if (mode === 'offline') return <OfflineApp mode={mode} onUbahMode={setMode} />;

  // Online tapi belum masuk room: tunggu Firebase siap, saklar tetap bisa dipakai untuk kembali ke 1 HP
  if (!idPemain) {
    return (
      <Layar>
        <div className="m-auto flex w-full flex-col gap-6 text-center">
          <div className="text-xl font-black">{galat || 'Menghubungkan ke server…'}</div>
          <GeserMode mode={mode} onUbah={setMode} />
        </div>
      </Layar>
    );
  }
  return <Lobby mode={mode} onUbahMode={setMode} />;
}
