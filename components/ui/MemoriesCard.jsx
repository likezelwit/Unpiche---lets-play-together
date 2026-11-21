'use client';
// components/ui/MemoriesCard.jsx — Card Memories: galeri hasil foto & catatan pertandingan di Beranda Offline maupun Online.
import { useState } from 'react';
import { Kartu, Tombol, usePopUp } from '@/components/ui';
import { bersihkanMemories, hapusMemory, useMemories } from '@/lib/memories';
import { putarSuara } from '@/lib/efek';

const formatTanggal = (ms) => {
  try {
    return new Date(ms).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
};

export default function MemoriesCard() {
  const memories = useMemories();
  const { tanya } = usePopUp();
  const [bukaModal, setBukaModal] = useState(false);
  const [filter, setFilter] = useState('semua'); // semua | foto | pertandingan
  const [zoomFoto, setZoomFoto] = useState(null);

  const jumlahFoto = memories.filter((m) => m.tipe === 'foto').length;
  const jumlahMatch = memories.filter((m) => m.tipe === 'pertandingan').length;
  const preview = memories.slice(0, 4);
  const tampil = memories.filter((m) => filter === 'semua' || m.tipe === filter);

  return (
    <>
      <Kartu className="flex flex-col gap-2.5 !bg-[#FFFDF5]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-black leading-tight">📸 Card Memories</h2>
            <p className="text-xs font-bold opacity-75">
              {memories.length === 0
                ? 'Hasil foto & riwayat pertandingan akan tersimpan di sini.'
                : `${jumlahFoto} foto · ${jumlahMatch} pertandingan tersimpan`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => { putarSuara('cassetteOpen', { volume: 0.75 }); setBukaModal(true); }}
            className="min-h-[40px] shrink-0 rounded-xl border-4 border-[#1A1033] bg-[#FFE14D] px-3 py-1 text-xs font-black text-[#1A1033] shadow-[3px_3px_0_#1A1033] active:translate-y-[1px]"
          >
            {memories.length > 0 ? `Buka (${memories.length})` : 'Lihat'}
          </button>
        </div>

        {preview.length > 0 && (
          <div className="grid grid-cols-2 gap-2">
            {preview.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  if (m.tipe === 'foto') { putarSuara('hotOpen', { volume: 0.65 }); setZoomFoto(m); }
                  else { putarSuara('cassetteOpen', { volume: 0.75 }); setBukaModal(true); }
                }}
                className="flex flex-col overflow-hidden rounded-xl border-2 border-[#1A1033] bg-white text-left shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
              >
                {m.tipe === 'foto' ? (
                  <div className="relative aspect-[4/3] w-full overflow-hidden border-b-2 border-[#1A1033] bg-black">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={m.foto} alt={m.target || m.pemainNama} className="h-full w-full object-cover" />
                    {m.nilai && (
                      <span className="absolute right-1.5 top-1.5 rounded-full border-2 border-[#1A1033] bg-[#FFE14D] px-1.5 py-0.5 text-[10px] font-black">
                        {m.nilai}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="flex aspect-[4/3] w-full flex-col justify-between border-b-2 border-[#1A1033] p-2" style={{ background: m.warna || '#FFE14D' }}>
                    <span className="self-start rounded-md border border-[#1A1033] bg-white px-1.5 py-0.5 text-[10px] font-black">
                      {m.mode === 'online' ? '🌐 Online' : '📱 1 HP'}
                    </span>
                    <div>
                      <p className="text-xs font-black leading-tight text-[#1A1033]">🏆 {m.pemenang?.nama || 'Selesai'}</p>
                      {m.pemenang && <p className="text-[11px] font-bold text-[#1A1033]/80">+{m.pemenang.skor} poin</p>}
                    </div>
                  </div>
                )}
                <div className="px-2 py-1.5">
                  <p className="truncate text-xs font-black text-[#1A1033]">{m.tipe === 'foto' ? `${m.pemainNama}` : m.gameNama}</p>
                  <p className="truncate text-[10px] font-bold opacity-65">{m.tipe === 'foto' ? (m.target || m.gameNama) : formatTanggal(m.t)}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </Kartu>

      {bukaModal && (
        <div className="fixed inset-0 z-[108] flex flex-col bg-[#FFF8E7] text-[#1A1033]" role="dialog" aria-modal="true" aria-label="Card Memories">
          <header className="mx-auto flex w-full max-w-md items-center justify-between gap-2 px-5 pb-3 pt-[max(1.25rem,env(safe-area-inset-top))]">
            <div>
              <h2 className="text-2xl font-black">📸 Card Memories</h2>
              <p className="text-xs font-bold opacity-70">Kenangan hasil foto & pertandingan</p>
            </div>
            <button
              type="button"
              onClick={() => { putarSuara('cassetteClose', { volume: 0.75 }); setBukaModal(false); }}
              aria-label="Tutup memories"
              className="grid min-h-[44px] min-w-[44px] place-items-center rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-3 text-lg font-black text-white shadow-[3px_3px_0_#1A1033]"
            >✕</button>
          </header>

          <div className="mx-auto flex w-full max-w-md items-center gap-2 px-5 pb-3">
            {[
              { id: 'semua', label: `Semua (${memories.length})` },
              { id: 'foto', label: `📸 Foto (${jumlahFoto})` },
              { id: 'pertandingan', label: `🏆 Laga (${jumlahMatch})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => { putarSuara('panelTap', { volume: 0.6 }); setFilter(tab.id); }}
                className={`min-h-[38px] flex-1 rounded-xl border-2 border-[#1A1033] px-2 text-xs font-black transition ${filter === tab.id ? 'bg-[#5B2EFF] text-white shadow-[2px_2px_0_#1A1033]' : 'bg-white text-[#1A1033]'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-3 overflow-y-auto px-5 pb-6">
            {tampil.length === 0 ? (
              <Kartu className="my-auto py-8 text-center">
                <p className="text-4xl">📷</p>
                <p className="mt-2 text-base font-black">Belum ada kenangan tersimpan</p>
                <p className="mt-1 text-xs font-bold opacity-70">Mainkan Cocokkan Warna, Cari Barangnya, atau selesaikan game apa pun untuk mengisi Card Memories!</p>
              </Kartu>
            ) : (
              tampil.map((m) => (
                <Kartu key={m.id} className="flex flex-col gap-2 !p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block rounded-full border-2 border-[#1A1033] bg-[#FFE14D] px-2 py-0.5 text-[10px] font-black">
                        {m.mode === 'online' ? '🌐 Online' : '📱 1 HP'} · {m.gameNama}
                      </span>
                      <p className="mt-1 text-[11px] font-bold opacity-65">{formatTanggal(m.t)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => { putarSuara('remove', { volume: 0.75 }); hapusMemory(m.id); }}
                      aria-label="Hapus kenangan"
                      className="rounded-lg border-2 border-[#1A1033] bg-white px-2 py-0.5 text-xs font-black text-[#1A1033] hover:bg-[#FF5CA8] hover:text-white"
                    >🗑️</button>
                  </div>

                  {m.tipe === 'foto' ? (
                    <div className="flex flex-col gap-2">
                      <button type="button" onClick={() => { putarSuara('hotOpen', { volume: 0.65 }); setZoomFoto(m); }} className="relative overflow-hidden rounded-xl border-2 border-[#1A1033] bg-black">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={m.foto} alt={m.target || m.pemainNama} className="max-h-56 w-full object-contain" />
                      </button>
                      <div className="flex items-center justify-between gap-2 text-xs font-black">
                        <span className="truncate">{m.avatar} {m.pemainNama} · {m.target}</span>
                        <div className="flex items-center gap-1.5">
                          {m.hex && <span className="h-5 w-5 rounded border-2 border-[#1A1033]" style={{ background: m.hex }} />}
                          {m.nilai && <span className="rounded-full border-2 border-[#1A1033] bg-[#2EE6A6] px-2 py-0.5">{m.nilai}</span>}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      {m.ringkasan && <p className="text-sm font-black text-[#5B2EFF]">{m.ringkasan}</p>}
                      <div className="flex flex-wrap gap-1.5">
                        {(m.papan || []).map((p, idx) => (
                          <span key={idx} className={`rounded-full border-2 border-[#1A1033] px-2.5 py-0.5 text-xs font-black ${idx === 0 ? 'bg-[#FFE14D]' : 'bg-[#FFF8E7]'}`}>
                            {idx === 0 ? '🥇 ' : ''}{p.avatar} {p.nama} ({p.skor})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </Kartu>
              ))
            )}
          </div>

          {memories.length > 0 && (
            <div className="mx-auto w-full max-w-md px-5 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Tombol
                kecil
                warna="#FFFFFF"
                terang={false}
                className="w-full"
                onClick={async () => {
                  const ya = await tanya({ judul: 'Hapus semua memories?', isi: 'Semua foto & riwayat pertandingan tersimpan akan dihapus dari perangkat ini.', emoji: '🗑️' });
                  if (ya) { putarSuara('reset', { volume: 0.8 }); bersihkanMemories(); }
                }}
              >
                🗑️ Bersihkan semua memories
              </Tombol>
            </div>
          )}
        </div>
      )}

      {zoomFoto && (
        <div className="fixed inset-0 z-[115] flex items-center justify-center bg-black/85 p-4" onClick={() => { putarSuara('hotClose', { volume: 0.6 }); setZoomFoto(null); }}>
          <div className="anim-pop flex w-full max-w-md flex-col gap-3 rounded-2xl border-4 border-[#1A1033] bg-[#FFF8E7] p-4 text-[#1A1033]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-base font-black">{zoomFoto.avatar} {zoomFoto.pemainNama} — {zoomFoto.target || zoomFoto.gameNama}</p>
              <button onClick={() => { putarSuara('hotClose', { volume: 0.6 }); setZoomFoto(null); }} className="h-9 w-9 shrink-0 rounded-xl border-2 border-[#1A1033] bg-[#FF5CA8] font-black text-white">✕</button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={zoomFoto.foto} alt={zoomFoto.target || zoomFoto.pemainNama} className="max-h-[65dvh] w-full rounded-xl border-2 border-[#1A1033] bg-black object-contain" />
            <div className="flex items-center justify-between text-xs font-bold">
              <span>{formatTanggal(zoomFoto.t)}</span>
              {zoomFoto.nilai && <span className="rounded-full border-2 border-[#1A1033] bg-[#2EE6A6] px-2.5 py-0.5 font-black">{zoomFoto.nilai}</span>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
