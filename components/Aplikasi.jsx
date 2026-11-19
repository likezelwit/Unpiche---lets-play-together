'use client';
// Router tingkat atas. Halaman depan = mode 1 HP rame-rame (daftar game). Geser saklar ke kiri & tahan 2 detik → online.
//   Online: LOBI → HITUNG_MUNDUR → BERMAIN → HASIL → LOBI
//
// Tambahan: tombol ⚙️ Setting di pojok kanan atas (selalu terlihat). Saat pertama buka, pop-up minta izin
//   kamera + mikrofon + sensor sekalian supaya game tak terganggu permintaan izin di tengah jalan.
import { useEffect, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import Lobby from '@/components/lobi/Lobby';
import GameRouter from '@/components/game/GameRouter';
import HasilAkhir from '@/components/game/HasilAkhir';
import OfflineApp from '@/components/offline/OfflineApp';
import { Layar, PopUpProvider, usePopUp } from '@/components/ui';
import { GeserMode } from '@/components/ui/interaksi';
import { MuatProvider } from '@/components/ui/Muat';
import Setting from '@/components/ui/Setting';
import { bacaPengaturan } from '@/lib/pengaturan';
import { mintaIzinKameraMikrofon, mintaIzinSensor, cekIzinSemua } from '@/hooks/useIzin';

export default function Aplikasi() {
  const { room } = usePermainan();
  const [mode, setMode] = useState(null); // null = sedang menentukan; 'offline' | 'online'
  const [settingBuka, setSettingBuka] = useState(false);
  const [izinPopBuka, setIzinPopBuka] = useState(false);

  // Awal: 1 HP. Kecuali ada tautan undangan (?kode=) atau sesi room sebelumnya → langsung online.
  useEffect(() => {
    let online = false;
    try { online = new URLSearchParams(window.location.search).has('kode') || Boolean(localStorage.getItem('unpiche_sesi')); } catch {}
    setMode(online ? 'online' : 'offline');
  }, []);

  // Saat pertama buka: cek izin. Bila belum pernah diminta → tampilkan pop-up izin.
  useEffect(() => {
    if (mode === null) return;
    (async () => {
      const izin = await cekIzinSemua();
      const sudah = localStorage.getItem('unpiche_izin_diminta');
      const perlu = (izin.kamera === 'belum' || izin.mikrofon === 'belum' || izin.sensor === 'belum') && !sudah;
      if (perlu) setIzinPopBuka(true);
    })();
  }, [mode]);

  return (
    <PopUpProvider>
      <MuatProvider otomatis={mode === 'offline' && !room}>
        <Isi mode={mode} setMode={setMode} settingBuka={settingBuka} setSettingBuka={setSettingBuka} izinPopBuka={izinPopBuka} setIzinPopBuka={setIzinPopBuka} />
      </MuatProvider>
      <Setting buka={settingBuka} onTutup={() => setSettingBuka(false)} />
    </PopUpProvider>
  );
}

function Isi({ mode, setMode, settingBuka, setSettingBuka, izinPopBuka, setIzinPopBuka }) {
  const { room, hitungMundur, idPemain, galat } = usePermainan();
  const { beritahu } = usePopUp();

  // Pop-up izin pertama kali
  if (izinPopBuka) {
    return (
      <Layar>
        <div className="m-auto flex w-full flex-col gap-5 text-center">
          <div className="text-7xl">🔐</div>
          <h2 className="text-3xl font-black leading-tight">Izinkan akses supaya game mulus</h2>
          <p className="text-lg font-medium">Beberapa game butuh kamera (cocokkan warna), mikrofon (suara terbalik), dan sensor miring (kata di dahi). Izinkan sekali sekarang supaya tak diganggu permintaan di tengah permainan.</p>
          <div className="flex flex-col gap-3">
            <button
              onClick={async () => {
                await mintaIzinKameraMikrofon();
                await mintaIzinSensor();
                try { localStorage.setItem('unpiche_izin_diminta', '1'); } catch {}
                setIzinPopBuka(false);
              }}
              className="min-h-[64px] rounded-2xl border-4 border-[#1A1033] bg-[#5B2EFF] px-6 py-4 text-2xl font-black text-white shadow-[5px_5px_0_#1A1033] active:translate-y-[3px]"
            >✅ Izinkan semua</button>
            <button
              onClick={async () => {
                try { localStorage.setItem('unpiche_izin_diminta', '1'); } catch {}
                setIzinPopBuka(false);
                await beritahu({ judul: 'Izin bisa diaktifkan nanti', isi: 'Buka ⚙️ Pengaturan kapan saja untuk mengizinkan kamera/mikrofon/sensor.', emoji: '⚙️' });
              }}
              className="min-h-[52px] rounded-2xl border-4 border-[#1A1033] bg-white px-5 py-3 text-lg font-black active:translate-y-[2px]"
            >Nanti saja</button>
          </div>
          <p className="text-xs font-bold opacity-70">Kamu tetap bisa main; game yang butuh izin akan minta lagi saat dipakai.</p>
        </div>
      </Layar>
    );
  }

  // Tombol ⚙️ mengambang di pojok kanan atas (selalu terlihat, kecuali di layar penuh game).
  const tombolSetting = (
    <button onClick={() => setSettingBuka(true)} aria-label="Pengaturan"
      className="fixed right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-[90] grid h-12 w-12 place-items-center rounded-full border-4 border-[#1A1033] bg-[#FFF8E7] text-2xl shadow-[3px_3px_0_#1A1033] active:translate-y-[2px]">⚙️</button>
  );

  if (mode === null) return <Layar><div className="m-auto text-center text-xl font-black">Memuat…</div></Layar>;

  // Sedang berada di dalam room online → tampilan online, apa pun saklarnya
  if (room) {
    if (room.status === 'LOBI') return <>{tombolSetting}<Lobby /></>;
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
    return <>{tombolSetting}<HasilAkhir /></>;
  }

  if (mode === 'offline') return <>{tombolSetting}<OfflineApp mode={mode} onUbahMode={setMode} /></>;

  // Online tapi belum masuk room: tunggu Firebase siap, saklar tetap bisa dipakai untuk kembali ke 1 HP
  if (!idPemain) {
    return (
      <Layar>
        {tombolSetting}
        <div className="m-auto flex w-full flex-col gap-6 text-center">
          <div className="text-xl font-black">{galat || 'Menghubungkan ke server…'}</div>
          <GeserMode mode={mode} onUbah={setMode} />
        </div>
      </Layar>
    );
  }
  return <>{tombolSetting}<Lobby mode={mode} onUbahMode={setMode} /></>;
}
