'use client';
import { useEffect, useRef, useState } from 'react';
import { LogOut, MessageCircle } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, usePopUp } from '@/components/ui';
import { ChatBubble, PanelChat, TitikMerah } from '@/components/ui/ChatBubble';
import VoiceBar from '@/components/ui/VoiceBar';
import PapanHasil from '@/components/efek/PapanHasil';
import { simpanMatchMemory } from '@/lib/memories';

export default function HasilAkhir() {
  const { room, idPemain, kembaliLobi, mulai, keluar, daftarGame, chat, kirimChat } = usePermainan();
  const { tanya } = usePopUp();
  const [galat, setGalat] = useState('');
  const [bukaChat, setBukaChat] = useState(false);
  const [terakhirBaca, setTerakhirBaca] = useState(0);
  const tersimpanRef = useRef('');

  const terakhirPesan = chat[chat.length - 1];
  const adaChatBaru = Boolean(terakhirPesan && terakhirPesan.t > terakhirBaca && !bukaChat);
  useEffect(() => {
    if (bukaChat && terakhirPesan) setTerakhirBaca(terakhirPesan.t);
  }, [bukaChat, terakhirPesan]);

  const meta = daftarGame.find((g) => g.id === room.mode);
  const poinLobby = room.poinLobby || {};
  const papan = (room.hasil?.papanSkor ?? []).map((p) => ({ ...p, total: poinLobby[p.id] ?? p.total ?? p.skor }));
  const sayaHost = room.idHost === idPemain;

  useEffect(() => {
    if (!meta || !papan.length) return;
    const tanda = `${room.kode}_${room.mode}_${JSON.stringify(papan.map((x) => `${x.id}:${x.skor}`))}`;
    if (tersimpanRef.current === tanda) return;
    tersimpanRef.current = tanda;
    simpanMatchMemory({
      id: `match_on_${tanda}`,
      gameId: meta.id,
      gameNama: meta.nama,
      warna: meta.warna,
      ringkasan: room.hasil?.ringkasan || '',
      papan,
      mode: 'online',
    });
  }, [meta, papan, room.kode, room.mode, room.hasil?.ringkasan]);

  const mainLagi = async () => { const r = await mulai(); if (r && r.ok === false) setGalat(r.pesan || 'Tidak bisa memulai lagi.'); };
  const keluarRoom = async () => {
    const ok = await tanya({ judul: 'Keluar dari room?', isi: 'Kamu akan keluar dan dihapus dari daftar pemain.', emoji: '🚪', labelYa: 'Ya, keluar', labelTidak: 'Batal' });
    if (ok) keluar();
  };

  return (
    <Layar warna={meta?.warna ?? '#FFE14D'}>
      <ChatBubble chat={chat} terakhirDilihat={terakhirBaca} />
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={keluarRoom}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border-2 border-[#1A1033] bg-[#FF5CA8] px-3 text-xs font-black text-white shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Keluar</span>
        </button>
        <button
          type="button"
          onClick={() => setBukaChat(true)}
          aria-label="Buka chat room"
          className="relative inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border-2 border-[#1A1033] bg-white px-3 text-xs font-black text-[#1A1033] shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          <span>Chat</span>
          <TitikMerah adaBaru={adaChatBaru} />
        </button>
      </div>

      <VoiceBar ringkas onBukaChat={() => setBukaChat(true)} />

      <PapanHasil papan={papan} idSaya={idPemain} judul={`Hasil ${meta?.nama ?? ''}`} ringkasan={room.hasil?.ringkasan} />
      {galat && <p role="alert" className="rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-4 py-3 font-bold text-white">{galat}</p>}
      <div className="mt-auto">
        {sayaHost
          ? (
            <div className="grid grid-cols-2 gap-3">
              <Tombol muat warna="#FFFFFF" terang={false} className="!text-xl" onClick={mainLagi}>🔁 Main lagi</Tombol>
              <Tombol muat warna="#5B2EFF" className="!text-xl" onClick={kembaliLobi}>Ke lobi</Tombol>
            </div>
          )
          : <p className="text-center text-lg font-bold">Menunggu host: main lagi atau kembali ke lobi…</p>}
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

