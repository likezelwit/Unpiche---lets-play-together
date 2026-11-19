'use client';
// Router tingkat atas. Halaman depan = mode 1 HP rame-rame (daftar game). Geser saklar ke kiri & tahan 2 detik → online.
//   Online: LOBI → HITUNG_MUNDUR → BERMAIN → HASIL → LOBI
import { useEffect, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import Lobby from '@/components/lobi/Lobby';
import GameRouter from '@/components/game/GameRouter';
import HasilAkhir from '@/components/game/HasilAkhir';
import OfflineApp from '@/components/offline/OfflineApp';
import { Layar, PopUpProvider } from '@/components/ui';
import { GeserMode } from '@/components/ui/interaksi';
import { MuatProvider } from '@/components/ui/Muat';

export default function Aplikasi() {
  const { room } = usePermainan();
  const [mode, setMode] = useState(null); // null = sedang menentukan; 'offline' | 'online'

  // Awal: 1 HP. Kecuali ada tautan undangan (?kode=) atau sesi room sebelumnya → langsung online.
  useEffect(() => {
    let online = false;
    try { online = new URLSearchParams(window.location.search).has('kode') || Boolean(localStorage.getItem('unpiche_sesi')); } catch {}
    setMode(online ? 'online' : 'offline');
  }, []);

  // Loading otomatis di setiap tombol hanya untuk mode 1 HP (online: tombol penting saja yang diberi `muat`).
  // PopUpProvider dipasang paling luar supaya semua halaman bisa memakai pop-up custom (pengganti alert/confirm).
  return <PopUpProvider><MuatProvider otomatis={mode === 'offline' && !room}><Isi mode={mode} setMode={setMode} /></MuatProvider></PopUpProvider>;
}

function Isi({ mode, setMode }) {
  const { room, hitungMundur, idPemain, galat } = usePermainan();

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



