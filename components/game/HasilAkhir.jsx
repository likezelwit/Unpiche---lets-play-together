'use client';
import { useEffect, useState } from 'react';
import { LogOut, MessageCircle } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, usePopUp } from '@/components/ui';
import { ChatBubble, PanelChat, TitikMerah } from '@/components/ui/ChatBubble';
import VoiceBar from '@/components/ui/VoiceBar';
import PapanHasil from '@/components/efek/PapanHasil';
import { petakanPesanGalat } from '@/lib/validasi';

export default function HasilAkhir() {
  const { room, idPemain, kembaliLobi, mulai, keluar, daftarGame, chat, kirimChat } = usePermainan();
  const { tanya, beritahu } = usePopUp();
  const [bukaChat, setBukaChat] = useState(false);
  const [terakhirBaca, setTerakhirBaca] = useState(0);

  const terakhirPesan = chat[chat.length - 1];
  const adaChatBaru = Boolean(terakhirPesan && terakhirPesan.t > terakhirBaca && !bukaChat);
  useEffect(() => {
    if (bukaChat && terakhirPesan) setTerakhirBaca(terakhirPesan.t);
  }, [bukaChat, terakhirPesan]);

  const meta = daftarGame.find((g) => g.id === room.mode);
  const poinLobby = room.poinLobby || {};
  const papan = (room.hasil?.papanSkor ?? []).map((p) => ({ ...p, total: poinLobby[p.id] ?? p.total ?? p.skor }));
  const sayaHost = room.idHost === idPemain;

  const mainLagi = async () => {
    const r = await mulai();
    if (r && r.ok === false) {
      await beritahu({ judul: 'Tidak Bisa Memulai', isi: petakanPesanGalat(r.pesan, 'bug'), emoji: '⚠️' });
    }
  };
  const keluarRoom = async () => {
    const ok = await tanya({ judul: 'Keluar dari room?', isi: 'Kamu akan keluar dan dihapus dari daftar pemain.', emoji: '🚪', labelYa: 'Ya, keluar', labelTidak: 'Batal' });
    if (ok) keluar();
  };

  return (
    <Layar arena warna={meta?.warna ?? '#F4F7FC'}>
      <ChatBubble chat={chat} terakhirDilihat={terakhirBaca} />
      <div className="flex shrink-0 items-center justify-between gap-2">
        <button
          type="button"
          onClick={keluarRoom}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-2xl bg-rose-500 px-3.5 text-xs font-extrabold text-white shadow-sm active:scale-95"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Keluar</span>
        </button>
        <button
          type="button"
          onClick={() => setBukaChat(true)}
          aria-label="Buka chat room"
          className="relative inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-2xl bg-white px-3.5 text-xs font-extrabold text-slate-900 shadow-sm active:scale-95"
        >
          <MessageCircle className="h-3.5 w-3.5 text-[#2563EB]" />
          <span>Chat</span>
          <TitikMerah adaBaru={adaChatBaru} />
        </button>
      </div>

      <div className="shrink-0">
        <VoiceBar ringkas onBukaChat={() => setBukaChat(true)} />
      </div>

      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto pr-0.5">
        <PapanHasil papan={papan} idSaya={idPemain} judul={`Hasil ${meta?.nama ?? ''}`} ringkasan={room.hasil?.ringkasan} namaGame={meta?.nama} modeGame="online" />
      </div>

      <div className="shrink-0 pt-1">
        {sayaHost
          ? (
            <div className="grid grid-cols-2 gap-3">
              <Tombol muat warna="#FFFFFF" terang={false} className="!text-base" onClick={mainLagi}>🔁 Main lagi</Tombol>
              <Tombol muat warna="#2563EB" className="!text-base" onClick={kembaliLobi}>Ke lobi</Tombol>
            </div>
          )
          : <p className="text-center text-sm font-extrabold text-slate-700 sm:text-base">Menunggu host: main lagi atau kembali ke lobi…</p>}
      </div>

      {bukaChat && (
        <PanelChat
          chat={chat}
          idPemain={idPemain}
          onKirim={(t) => { kirimChat(t); setTerakhirBaca(Date.now() + 1000); }}
          onTutup={() => setBukaChat(false)}
        />
      )}
    </Layar>
  );
}
