'use client';
// Router terpadu UnpicHe:
//   Dashboard (Beranda · Game · Mabar · Profil)  <-->  Room Online (LOBI → HITUNG_MUNDUR → BERMAIN → HASIL)
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import Lobby, { WaitingRoomView } from '@/components/lobi/Lobby';
import GameRouter from '@/components/game/GameRouter';
import HasilAkhir from '@/components/game/HasilAkhir';
import OfflineApp from '@/components/offline/OfflineApp';
import { PopUpProvider, usePopUp } from '@/components/ui';
import PopupIzinAwal from '@/components/ui/PopupIzinAwal';
import TutorialPemula from '@/components/ui/TutorialPemula';
import { MuatProvider } from '@/components/ui/Muat';
import VisualGame from '@/components/ui/VisualGame';
import { usePengaturan } from '@/hooks/useIzin';
import { putarSuara } from '@/lib/efek';
import '@/lib/musik';

export default function Aplikasi() {
  const { room, diWaitingRoom } = usePermainan();
  const pengaturan = usePengaturan();
  const [awalTab, setAwalTab] = useState('beranda');
  const pernahDiRoom = useRef(false);

  useEffect(() => {
    try {
      document.documentElement.classList.toggle('no-efek-visual', pengaturan.efekVisualAktif === false);
      document.documentElement.lang = pengaturan.bahasa || 'id';
    } catch {}
  }, [pengaturan.efekVisualAktif, pengaturan.bahasa]);

  // Jika URL berisi ?kode=..., arahkan langsung ke tab Mabar untuk memproses kode undangan
  useEffect(() => {
    try {
      if (new URLSearchParams(window.location.search).has('kode')) {
        setAwalTab('mabar');
      }
    } catch {}
  }, []);

  // Saat keluar dari room online, kembali mulus ke tab Mabar
  useEffect(() => {
    if (room || diWaitingRoom) {
      pernahDiRoom.current = true;
    } else if (pernahDiRoom.current) {
      setAwalTab('mabar');
    }
  }, [room, diWaitingRoom]);

  return (
    <PopUpProvider>
      <MuatProvider otomatis={!room && !diWaitingRoom}>
        <PopupIzinAwal />
        <TutorialPemula />
        <Isi awalTab={awalTab} />
      </MuatProvider>
    </PopUpProvider>
  );
}

function Isi({ awalTab }) {
  const { room, diWaitingRoom, hitungMundur, daftarGame, galat, setGalat, keluar } = usePermainan();
  const { beritahu } = usePopUp();
  const popupAktifRef = useRef('');
  const statusRoom = room?.status || '';

  useEffect(() => {
    if (!galat) {
      popupAktifRef.current = '';
      return;
    }
    if (popupAktifRef.current === galat) return;
    popupAktifRef.current = galat;
    const teks = galat;
    beritahu({
      judul: teks.includes('izin') ? 'Perlu Izin' : teks.includes('tidak valid') ? 'Tindakan Tidak Valid' : 'Pemberitahuan',
      isi: teks,
      emoji: teks.includes('izin') ? '🔒' : '⚠️',
    }).then(() => {
      popupAktifRef.current = '';
      setGalat('');
    });
  }, [galat, beritahu, setGalat]);

  useEffect(() => {
    if (statusRoom !== 'HITUNG_MUNDUR' || hitungMundur === null) return;
    if (hitungMundur === 3) putarSuara('tick', { volume: 0.75 });
    else if (hitungMundur === 2) putarSuara('tick2', { volume: 0.75 });
    else if (hitungMundur === 1) putarSuara('tick3', { volume: 0.8 });
    else if (hitungMundur === 0) putarSuara('introJingle', { volume: 0.85 });
  }, [statusRoom, hitungMundur]);

  if (diWaitingRoom && !room) {
    return <WaitingRoomView />;
  }

  if (room) {
    if (room.status === 'LOBI') return <Lobby />;
    if (room.status === 'HITUNG_MUNDUR') {
      const meta = daftarGame?.find((g) => g.id === room.mode);
      const bg = meta?.warna || '#2563EB';
      return (
        <div
          className="relative grid min-h-dvh place-items-center text-white"
          style={{ background: `linear-gradient(155deg, ${bg} 0%, #1E293B 100%)` }}
        >
          <button
            type="button"
            onClick={keluar}
            aria-label="Keluar dari hitung mundur"
            className="fixed left-3 top-[max(0.75rem,env(safe-area-inset-top))] z-20 grid h-11 w-11 place-items-center rounded-2xl border border-white/25 bg-slate-900/55 text-white shadow-lg backdrop-blur-md transition hover:bg-slate-900/80 active:scale-95"
          >
            <ChevronLeft className="h-6 w-6" strokeWidth={2.75} />
          </button>
          <div className="flex flex-col items-center gap-4 text-center">
            {meta?.gambar && (
              <div className="aspect-[4/3] w-40 overflow-hidden rounded-3xl border-4 border-white/80 bg-white shadow-2xl">
                <VisualGame id={meta.id} gambar={meta.gambar} nama={meta.nama} eager paksaAnimasi />
              </div>
            )}
            {meta?.nama && <p className="font-display px-6 text-2xl font-extrabold drop-shadow">{meta.nama}</p>}
            <div key={hitungMundur} className="font-display anim-pop text-[9rem] font-extrabold leading-none drop-shadow-lg" aria-live="assertive">
              {hitungMundur === null ? '…' : hitungMundur > 0 ? hitungMundur : 'GAS!'}
            </div>
          </div>
        </div>
      );
    }
    if (room.status === 'BERMAIN') return <GameRouter />;
    return <HasilAkhir />;
  }

  return <OfflineApp awalTab={awalTab} />;
}
