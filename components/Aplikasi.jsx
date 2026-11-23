'use client';
// Router tingkat atas. Halaman depan = mode 1 HP rame-rame (daftar game). Geser saklar ke kiri & tahan 2 detik → online.
//   Online: LOBI → HITUNG_MUNDUR → BERMAIN → HASIL → LOBI
import { useEffect, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import Lobby from '@/components/lobi/Lobby';
import GameRouter from '@/components/game/GameRouter';
import HasilAkhir from '@/components/game/HasilAkhir';
import OfflineApp from '@/components/offline/OfflineApp';
import { Layar, Kartu, Tombol, PopUpProvider, usePopUp } from '@/components/ui';
import PopupIzinAwal from '@/components/ui/PopupIzinAwal';
import { GeserMode } from '@/components/ui/interaksi';
import { MuatProvider } from '@/components/ui/Muat';
import { OfflineBanner } from '@/components/ui/PWAStatus';
import TombolMusikLatar from '@/components/ui/TombolMusikLatar';
import VisualGame from '@/components/ui/VisualGame';
import { cekOnline, useOnlineStatus } from '@/hooks/useOnlineStatus';
import { putarSuara } from '@/lib/efek';
import '@/lib/musik';

export default function Aplikasi() {
  const { room } = usePermainan();
  const [mode, setMode] = useState(null); // null = sedang menentukan; 'offline' | 'online'

  // Awal: 1 HP. Hanya auto-masuk online bila internet aktif AND ada ?kode= atau sesi sebelumnya.
  useEffect(() => {
    let online = false;
    if (cekOnline()) {
      try { online = new URLSearchParams(window.location.search).has('kode') || Boolean(localStorage.getItem('unpiche_sesi')); } catch {}
    }
    setMode(online ? 'online' : 'offline');
  }, []);

  return (
    <PopUpProvider>
      <MuatProvider otomatis={mode === 'offline' && !room}>
        <PopupIzinAwal />
        <TombolMusikLatar />
        <Isi mode={mode} setMode={setMode} />
      </MuatProvider>
    </PopUpProvider>
  );
}

function Isi({ mode, setMode }) {
  const { room, hitungMundur, idPemain, galat, daftarGame, keluar } = usePermainan();
  const { isOnline, swSiap } = useOnlineStatus();
  const { beritahu } = usePopUp();
  const statusRoom = room?.status || '';

  const ubahModeAman = async (target) => {
    if (target === 'online' && !cekOnline()) {
      await beritahu({
        judul: 'Butuh Koneksi Internet',
        isi: 'Mode Online / Mabar wajib terhubung ke internet (Wi-Fi atau data seluler). Saat offline, kamu tetap bisa main semua game Mode 1 HP!',
        emoji: '📡',
      });
      return;
    }
    setMode(target);
  };

  useEffect(() => {
    if (statusRoom !== 'HITUNG_MUNDUR' || hitungMundur === null) return;
    if (hitungMundur === 3) putarSuara('tick', { volume: 0.75 });
    else if (hitungMundur === 2) putarSuara('tick2', { volume: 0.75 });
    else if (hitungMundur === 1) putarSuara('tick3', { volume: 0.8 });
    else if (hitungMundur === 0) putarSuara('introJingle', { volume: 0.85 });
  }, [statusRoom, hitungMundur]);

  if (mode === null) return <Layar><div className="m-auto text-center text-xl font-black">Memuat…</div></Layar>;

  // Sedang berada di dalam room online → tampilan online, apa pun saklarnya
  if (room) {
    if (room.status === 'LOBI') return <Lobby mode="online" onUbahMode={(m) => { if (m === 'offline') keluar(); ubahModeAman(m); }} />;
    if (room.status === 'HITUNG_MUNDUR') {
      const meta = daftarGame?.find((g) => g.id === room.mode);
      return (
        <div className="grid min-h-dvh place-items-center text-white" style={{ background: meta?.warna || '#5B2EFF' }}>
          <div className="flex flex-col items-center gap-4 text-center">
            {meta?.gambar && (
              <div className="aspect-[4/3] w-40 overflow-hidden rounded-2xl border-4 border-[#1A1033] bg-white shadow-[5px_5px_0_#1A1033]">
                <VisualGame id={meta.id} gambar={meta.gambar} nama={meta.nama} eager paksaAnimasi />
              </div>
            )}
            {meta?.nama && <p className="px-6 text-2xl font-black [text-shadow:0_3px_0_#1A1033]">{meta.nama}</p>}
            <div key={hitungMundur} className="anim-pop text-[9rem] font-black leading-none [text-shadow:0_6px_0_#1A1033]" aria-live="assertive">
              {hitungMundur === null ? '…' : hitungMundur > 0 ? hitungMundur : 'GAS!'}
            </div>
          </div>
        </div>
      );
    }
    if (room.status === 'BERMAIN') return <GameRouter />;
    return <HasilAkhir />;
  }

  if (mode === 'offline') return <OfflineApp mode={mode} onUbahMode={ubahModeAman} />;

  // Online tapi belum siap / sedang offline: cegah user terjebak
  if (!idPemain || !isOnline) {
    return (
      <Layar>
        <div className="m-auto flex w-full flex-col gap-5 text-center">
          <OfflineBanner isOnline={isOnline} swSiap={swSiap} mode="online" onPindahOffline={() => setMode('offline')} />
          <Kartu className="flex flex-col items-center gap-3 text-center">
            <div className="text-5xl">{!isOnline ? '📡' : '🔌'}</div>
            <h2 className="text-2xl font-black">
              {!isOnline ? 'Mode Online Butuh Internet' : 'Menghubungkan ke server…'}
            </h2>
            <p className="text-sm font-bold opacity-80">
              {!isOnline
                ? 'Nyalakan Wi-Fi atau data seluler untuk membuat / gabung room mabar, atau main langsung Mode 1 HP secara offline.'
                : (galat || 'Sedang menyambungkan ke Firebase…')}
            </p>
            <Tombol warna="#FFE14D" terang={false} onClick={() => setMode('offline')}>
              📱 Main Offline (Mode 1 HP)
            </Tombol>
          </Kartu>
          <GeserMode mode={mode} onUbah={ubahModeAman} isOnline={isOnline} />
        </div>
      </Layar>
    );
  }
  return <Lobby mode={mode} onUbahMode={ubahModeAman} />;
}



