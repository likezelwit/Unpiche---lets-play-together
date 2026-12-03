'use client';
// components/ui/VoiceBar.jsx — Kontrol Voice Chat WebRTC modern (Mic On/Off, PTT, Speaker, indikator bicara).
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
      <div className={`flex items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-slate-900 shadow-sm ${ringkas ? '!py-2' : ''}`}>
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
            <Mic className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-extrabold sm:text-sm">Voice Chat Online</p>
            <p className="truncate text-[11px] font-medium text-slate-500">
              {jumlahAktifVoice > 0 ? `${jumlahAktifVoice} teman sudah di voice` : 'Ngobrol langsung tanpa ketik'}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => { putarSuara('switchOn', { volume: 0.65 }); gabungVoice('buka'); }}
            className="min-h-[34px] whitespace-nowrap rounded-xl bg-emerald-500 px-3 text-xs font-extrabold text-white shadow-sm active:scale-95"
          >
            Gabung Mic
          </button>
          {!ringkas && (
            <button
              type="button"
              onClick={() => { putarSuara('panelTap1', { volume: 0.55 }); gabungVoice('ptt'); }}
              className="min-h-[34px] whitespace-nowrap rounded-xl bg-amber-400 px-2.5 text-xs font-extrabold text-slate-950 active:scale-95"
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
    <div className="flex flex-col gap-2 rounded-2xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-slate-900 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
          {yangBicara.length > 0 ? (
            yangBicara.map((p) => (
              <span
                key={p.id}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-50 px-2 py-0.5 text-[11px] font-extrabold text-emerald-700"
              >
                <Mic className="h-3 w-3 shrink-0" />
                <span className="max-w-[80px] truncate">{p.id === idPemain ? 'Kamu' : p.nama}</span>
              </span>
            ))
          ) : (
            <span className="truncate text-[11px] font-semibold text-slate-500">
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
            className={`grid h-8 min-w-[34px] place-items-center rounded-xl px-2 text-xs font-extrabold transition active:scale-95 ${
              modeMic === 'buka' ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-700'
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
            className={`flex h-8 items-center gap-1 rounded-xl px-2 text-[11px] font-extrabold transition active:scale-95 ${
              modeMic === 'ptt' ? 'bg-amber-400 text-slate-950' : 'bg-slate-100 text-slate-700'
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
            className={`grid h-8 w-8 place-items-center rounded-xl transition active:scale-95 ${
              speakerAktif ? 'bg-slate-100 text-slate-700' : 'bg-amber-400 text-slate-950'
            }`}
          >
            {speakerAktif ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => { putarSuara('switchOff', { volume: 0.6 }); keluarVoice(); }}
            aria-label="Keluar dari Voice Chat"
            title="Putuskan Voice"
            className="grid h-8 w-8 place-items-center rounded-xl bg-rose-500 text-white active:scale-95"
          >
            <PhoneOff className="h-4 w-4" />
          </button>
        </div>
      </div>

      {modeMic === 'ptt' && (
        <button
          type="button"
          onPointerDown={(e) => { e.preventDefault(); setPtt(true); }}
          onPointerUp={() => setPtt(false)}
          onPointerCancel={() => setPtt(false)}
          onPointerLeave={() => { if (pttTekan) setPtt(false); }}
          className={`flex min-h-[40px] w-full select-none items-center justify-center gap-2 rounded-xl px-3 text-xs font-extrabold transition ${
            pttTekan
              ? 'bg-emerald-500 text-white shadow-inner'
              : 'bg-amber-400 text-slate-950 shadow-sm'
          }`}
        >
          <Mic className="h-4 w-4" />
          <span>{pttTekan ? 'Sedang berbicara… lepas untuk diam' : 'Tahan untuk Bicara (atau tahan Spasi)'}</span>
        </button>
      )}

      {(galatVoice || adaKendalaJaringan) && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900">
          <span className="flex min-w-0 items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span className="truncate">
              {galatVoice || 'Koneksi P2P terhambat jaringan ketat — pakai Chat teks ya.'}
            </span>
          </span>
          {onBukaChat && (
            <button
              type="button"
              onClick={onBukaChat}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-400 px-2 py-0.5 text-[11px] font-extrabold text-slate-950"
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
