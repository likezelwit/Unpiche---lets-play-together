'use client';
// components/ui/VoiceBar.jsx — Kontrol Voice Chat WebRTC (Mic On/Off, Push-to-Talk, Speaker, indikator yang sedang bicara + fallback Chat).
import { Mic, MicOff, Radio, Volume2, VolumeX, PhoneOff, MessageCircle, AlertTriangle } from 'lucide-react';
import { useVoice } from '@/context/VoiceContext';
import { usePermainan } from '@/context/PermainanContext';
import { putarSuara } from '@/lib/efek';

export default function VoiceBar({ ringkas = false, onBukaChat }) {
  const voice = useVoice();
  const { room, idPemain } = usePermainan();
  if (!voice || !room) return null;

  const {
    aktifVoice, modeMic, pttTekan, speakerAktif, galatVoice, adaKendalaJaringan,
    pesertaVoice, statusPeer, bicaraMap,
    gabungVoice, keluarVoice, ubahModeMic, setPtt, toggleSpeaker,
  } = voice;

  const daftarPemain = room.pemain || [];
  const yangBicara = daftarPemain.filter((p) => p.terhubung && bicaraMap[p.id]);
  const jumlahAktifVoice = Object.values(pesertaVoice).filter((v) => v?.aktif).length;
  const jumlahTerhubungPeer = Object.values(statusPeer).filter((s) => s === 'terhubung').length;
  const jumlahTargetPeer = Math.max(0, Object.keys(statusPeer).length);

  if (!aktifVoice) {
    return (
      <div className={`flex items-center justify-between gap-2 rounded-2xl border-[3px] border-[#1A1033] bg-white px-3 py-2 text-[#1A1033] shadow-[3px_3px_0_#1A1033] ${ringkas ? '!py-1.5' : ''}`}>
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border-2 border-[#1A1033] bg-[#DDF7EE] text-[#15803D]">
            <Mic className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-black sm:text-sm">Voice Chat Online</p>
            <p className="truncate text-[11px] font-bold opacity-65">
              {jumlahAktifVoice > 0 ? `${jumlahAktifVoice} teman sudah di voice` : 'Ngobrol langsung tanpa ketik'}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => { putarSuara('switchOn', { volume: 0.65 }); gabungVoice('buka'); }}
            className="min-h-[36px] whitespace-nowrap rounded-xl border-2 border-[#1A1033] bg-[#2EE6A6] px-3 text-xs font-black text-[#1A1033] shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
          >
            Gabung Mic
          </button>
          {!ringkas && (
            <button
              type="button"
              onClick={() => { putarSuara('panelTap1', { volume: 0.55 }); gabungVoice('ptt'); }}
              className="min-h-[36px] whitespace-nowrap rounded-xl border-2 border-[#1A1033] bg-[#FFE14D] px-2.5 text-xs font-black text-[#1A1033] active:translate-y-[1px]"
              title="Masuk dengan mode Tekan-Bicara"
            >
              PTT
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5 rounded-2xl border-[3px] border-[#1A1033] bg-white px-3 py-2 text-[#1A1033] shadow-[3px_3px_0_#1A1033]">
      {/* Baris 1: Status bicara + Tombol mode Mic / PTT / Speaker / Keluar */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar">
          {yangBicara.length > 0 ? (
            yangBicara.map((p) => (
              <span
                key={p.id}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border-2 border-[#16A34A] bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-black text-[#15803D]"
              >
                <Mic className="h-3 w-3 shrink-0" />
                <span className="max-w-[80px] truncate">{p.id === idPemain ? 'Kamu' : p.nama}</span>
              </span>
            ))
          ) : (
            <span className="truncate text-[11px] font-bold opacity-70">
              {jumlahTargetPeer > 0
                ? `Voice aktif · ${jumlahTerhubungPeer}/${jumlahTargetPeer} tersambung`
                : 'Voice aktif · menunggu teman lain'}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => {
              const target = modeMic === 'buka' ? 'mati' : 'buka';
              putarSuara(target === 'buka' ? 'switchOn' : 'switchOff', { volume: 0.6 });
              ubahModeMic(target);
            }}
            aria-label={modeMic === 'buka' ? 'Matikan mikrofon' : 'Nyalakan mikrofon'}
            title={modeMic === 'buka' ? 'Mic Nyala (klik untuk bisu)' : 'Nyalakan Mic'}
            className={`grid h-9 min-w-[36px] place-items-center rounded-xl border-2 border-[#1A1033] px-2 text-xs font-black transition active:translate-y-[1px] ${
              modeMic === 'buka' ? 'bg-[#2EE6A6] text-[#1A1033]' : 'bg-[#F1F5F9] text-[#1A1033]'
            }`}
          >
            {modeMic === 'buka' ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              const target = modeMic === 'ptt' ? 'mati' : 'ptt';
              putarSuara('panelTap1', { volume: 0.6 });
              ubahModeMic(target);
            }}
            aria-label="Mode Tekan-Bicara"
            title="Mode Tekan-Bicara (Push-to-Talk)"
            className={`flex h-9 items-center gap-1 rounded-xl border-2 border-[#1A1033] px-2 text-[11px] font-black transition active:translate-y-[1px] ${
              modeMic === 'ptt' ? 'bg-[#FFE14D] text-[#1A1033]' : 'bg-white text-[#1A1033]'
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            <span className="hidden xs:inline sm:inline">PTT</span>
          </button>

          <button
            type="button"
            onClick={() => { putarSuara('panelTap', { volume: 0.55 }); toggleSpeaker(); }}
            aria-label={speakerAktif ? 'Bisukan suara teman' : 'Aktifkan suara teman'}
            title={speakerAktif ? 'Speaker Aktif' : 'Speaker Bisu'}
            className={`grid h-9 w-9 place-items-center rounded-xl border-2 border-[#1A1033] transition active:translate-y-[1px] ${
              speakerAktif ? 'bg-white text-[#1A1033]' : 'bg-[#FFE14D] text-[#1A1033]'
            }`}
          >
            {speakerAktif ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => { putarSuara('switchOff', { volume: 0.6 }); keluarVoice(); }}
            aria-label="Keluar dari Voice Chat"
            title="Putuskan Voice"
            className="grid h-9 w-9 place-items-center rounded-xl border-2 border-[#1A1033] bg-[#FF5CA8] text-white active:translate-y-[1px]"
          >
            <PhoneOff className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Tombol besar Push-to-Talk saat mode PTT aktif */}
      {modeMic === 'ptt' && (
        <button
          type="button"
          onPointerDown={(e) => { e.preventDefault(); setPtt(true); }}
          onPointerUp={() => setPtt(false)}
          onPointerCancel={() => setPtt(false)}
          onPointerLeave={() => { if (pttTekan) setPtt(false); }}
          className={`flex min-h-[42px] w-full select-none items-center justify-center gap-2 rounded-xl border-2 border-[#1A1033] px-3 text-xs font-black transition ${
            pttTekan
              ? 'bg-[#2EE6A6] text-[#1A1033] shadow-none translate-y-[1px]'
              : 'bg-[#FFE14D] text-[#1A1033] shadow-[2px_2px_0_#1A1033]'
          }`}
        >
          <Mic className="h-4 w-4" />
          <span>{pttTekan ? 'Sedang berbicara… lepas untuk diam' : 'Tahan untuk Bicara (atau tahan Spasi)'}</span>
        </button>
      )}

      {/* Peringatan Fallback Chat Teks bila NAT ketat / izin mic ditolak */}
      {(galatVoice || adaKendalaJaringan) && (
        <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#1A1033] bg-[#FFF8E7] px-2.5 py-1.5 text-[11px] font-bold">
          <span className="flex min-w-0 items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
            <span className="truncate">
              {galatVoice || 'Koneksi P2P terhambat jaringan ketat — pakai Chat teks ya.'}
            </span>
          </span>
          {onBukaChat && (
            <button
              type="button"
              onClick={onBukaChat}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border-2 border-[#1A1033] bg-[#FFE14D] px-2 py-0.5 text-[11px] font-black"
            >
              <MessageCircle className="h-3 w-3" />
              Chat
            </button>
          )}
        </div>
      )}
    </div>
  );
}
