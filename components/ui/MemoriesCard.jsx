'use client';
// components/ui/MemoriesCard.jsx — Card Memories: galeri foto & gambar permainan (kotak 1:1), pilihan border, & unduh PNG.
import { useState } from 'react';
import { Check, Download, Sparkles, Trash2, X } from 'lucide-react';
import { Kartu, Tombol, usePopUp } from '@/components/ui';
import { bersihkanMemories, hapusMemory, perbaruiBorderMemory, useMemories } from '@/lib/memories';
import { getar, putarSuara } from '@/lib/efek';

export const BORDER_MEMORIES = [
  { id: 'klasik', nama: 'Klasik', luar: '#FFFFFF', dalam: '#1A1033', teks: '#1A1033', aksen: '#FFE14D', gradasi: null },
  { id: 'polaroid', nama: 'Polaroid', luar: '#FFFDF7', dalam: '#1A1033', teks: '#1A1033', aksen: '#FF5CA8', gradasi: null, polaroid: true },
  { id: 'emas', nama: 'Emas Juara', luar: '#FFE14D', dalam: '#1A1033', teks: '#1A1033', aksen: '#FFF8E7', gradasi: ['#FFE14D', '#FFBE0B'] },
  { id: 'pink', nama: 'Pop Pink', luar: '#FF5CA8', dalam: '#1A1033', teks: '#FFFFFF', aksen: '#FFE14D', gradasi: ['#FF5CA8', '#FF85BD'] },
  { id: 'mint', nama: 'Mint Segar', luar: '#2EE6A6', dalam: '#1A1033', teks: '#1A1033', aksen: '#FFFFFF', gradasi: ['#2EE6A6', '#72F2C7'] },
  { id: 'ungu', nama: 'Neon Ungu', luar: '#5B2EFF', dalam: '#1A1033', teks: '#FFFFFF', aksen: '#FFE14D', gradasi: ['#5B2EFF', '#8B5CF6'] },
  { id: 'merah', nama: 'Merah Berani', luar: '#FF5C5C', dalam: '#1A1033', teks: '#FFFFFF', aksen: '#FFE14D', gradasi: ['#FF5C5C', '#FF8A5B'] },
  { id: 'langit', nama: 'Biru Langit', luar: '#3B82F6', dalam: '#1A1033', teks: '#FFFFFF', aksen: '#FFE14D', gradasi: ['#38BDF8', '#3B82F6'] },
  { id: 'pelangi', nama: 'Pelangi', luar: '#FFE14D', dalam: '#1A1033', teks: '#1A1033', aksen: '#FFFFFF', gradasi: ['#FF5CA8', '#FFE14D', '#2EE6A6', '#5B2EFF'] },
  { id: 'film', nama: 'Klip Film', luar: '#1A1033', dalam: '#FFE14D', teks: '#FFF8E7', aksen: '#FFE14D', gradasi: null, film: true },
];

const ambilBorder = (id) => BORDER_MEMORIES.find((b) => b.id === id) || BORDER_MEMORIES[0];

const gayaBingkaiKartu = (b) => {
  if (b.gradasi) {
    return { background: `linear-gradient(135deg, ${b.gradasi.join(', ')})`, color: b.teks };
  }
  return { background: b.luar, color: b.teks };
};

const formatTanggal = (ms) => {
  try {
    return new Date(ms).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
};

function gambarRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

async function eksporFotoDenganBorder(item) {
  const b = ambilBorder(item.border);
  const lebar = 1080;
  const tinggi = b.polaroid ? 1260 : 1200;
  const canvas = document.createElement('canvas');
  canvas.width = lebar;
  canvas.height = tinggi;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak tersedia');

  // Latar bingkai
  if (b.gradasi) {
    const grad = ctx.createLinearGradient(0, 0, lebar, tinggi);
    b.gradasi.forEach((c, idx) => grad.addColorStop(idx / Math.max(1, b.gradasi.length - 1), c));
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = b.luar;
  }
  ctx.fillRect(0, 0, lebar, tinggi);

  // Tepi luar neo-brutalis
  ctx.lineWidth = 20;
  ctx.strokeStyle = b.dalam;
  ctx.strokeRect(10, 10, lebar - 20, tinggi - 20);

  // Lubang rol film di sisi kiri-kanan bila tema film
  if (b.film) {
    ctx.fillStyle = '#FFF8E7';
    for (let y = 44; y < tinggi - 44; y += 84) {
      ctx.fillRect(24, y, 24, 42);
      ctx.fillRect(lebar - 48, y, 24, 42);
    }
  }

  // Area foto persegi 1:1
  const padX = b.film ? 76 : 64;
  const padTop = 64;
  const ukuranFoto = lebar - padX * 2;
  const adalahGambar = item.gameId === 'gambar_cepat' || item.gameId === 'sambung_gambar';

  ctx.save();
  gambarRoundedRect(ctx, padX, padTop, ukuranFoto, ukuranFoto, 28);
  ctx.fillStyle = adalahGambar ? '#FFFFFF' : '#111111';
  ctx.fill();
  ctx.clip();

  const img = await new Promise((resolve, reject) => {
    const g = new Image();
    g.onload = () => resolve(g);
    g.onerror = reject;
    g.src = item.foto;
  });

  if (adalahGambar) {
    const rasio = Math.min(ukuranFoto / img.width, ukuranFoto / img.height);
    const w = img.width * rasio;
    const h = img.height * rasio;
    ctx.drawImage(img, padX + (ukuranFoto - w) / 2, padTop + (ukuranFoto - h) / 2, w, h);
  } else {
    const rasio = Math.max(ukuranFoto / img.width, ukuranFoto / img.height);
    const w = img.width * rasio;
    const h = img.height * rasio;
    ctx.drawImage(img, padX + (ukuranFoto - w) / 2, padTop + (ukuranFoto - h) / 2, w, h);
  }
  ctx.restore();

  // Garis tepi area foto
  ctx.save();
  gambarRoundedRect(ctx, padX, padTop, ukuranFoto, ukuranFoto, 28);
  ctx.lineWidth = 10;
  ctx.strokeStyle = b.dalam;
  ctx.stroke();
  ctx.restore();

  // Lencana nilai di pojok kanan atas foto bila ada
  if (item.nilai) {
    ctx.font = '900 32px system-ui, -apple-system, sans-serif';
    const teksNilai = String(item.nilai);
    const tw = ctx.measureText(teksNilai).width;
    const bw = tw + 44;
    const bh = 58;
    const bx = padX + ukuranFoto - bw - 22;
    const by = padTop + 22;
    ctx.save();
    gambarRoundedRect(ctx, bx, by, bw, bh, 29);
    ctx.fillStyle = b.aksen;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#1A1033';
    ctx.stroke();
    ctx.fillStyle = '#1A1033';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(teksNilai, bx + bw / 2, by + bh / 2 + 2);
    ctx.restore();
  }

  // Keterangan bawah (nama pemain, target/game, tanggal, cap UnpicHe)
  const yTeks = padTop + ukuranFoto + 58;
  ctx.fillStyle = b.teks;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '900 42px system-ui, -apple-system, sans-serif';
  const judulFoto = `${item.avatar || '📸'} ${item.pemainNama || 'Pemain'}`.slice(0, 32);
  ctx.fillText(judulFoto, padX, yTeks);

  ctx.font = '700 30px system-ui, -apple-system, sans-serif';
  const sub = [item.target || item.gameNama, formatTanggal(item.t)].filter(Boolean).join(' · ').slice(0, 48);
  ctx.fillText(sub, padX, yTeks + 48);

  ctx.textAlign = 'right';
  ctx.font = '900 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('UnpicHe 📸', lebar - padX, yTeks + 48);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = String(item.pemainNama || 'unpiche').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.download = `unpiche-memory-${slug}-${b.id}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  } else {
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `unpiche-memory-${b.id}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
}

export default function MemoriesCard() {
  const memories = useMemories();
  const { tanya } = usePopUp();
  const [bukaModal, setBukaModal] = useState(false);
  const [zoomFoto, setZoomFoto] = useState(null);
  const [unduhStatus, setUnduhStatus] = useState(''); // '' | 'proses' | 'selesai'

  const preview = memories.slice(0, 4);

  const gantiBorder = (borderId) => {
    if (!zoomFoto) return;
    getar(12, 'impactLight');
    putarSuara('panelTap1', { volume: 0.6 });
    perbaruiBorderMemory(zoomFoto.id, borderId);
    setZoomFoto((prev) => (prev ? { ...prev, border: borderId } : null));
  };

  const unduhFoto = async () => {
    if (!zoomFoto || unduhStatus === 'proses') return;
    setUnduhStatus('proses');
    getar(20, 'impactMedium');
    try {
      await eksporFotoDenganBorder(zoomFoto);
      putarSuara('ding', { volume: 0.75 });
      setUnduhStatus('selesai');
      setTimeout(() => setUnduhStatus(''), 2000);
    } catch {
      putarSuara('fart', { volume: 0.6 });
      setUnduhStatus('');
    }
  };

  return (
    <>
      <Kartu className="flex flex-col gap-2.5 !bg-[#FFFDF5]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-black leading-tight">📸 Card Memories</h2>
            <p className="text-xs font-bold opacity-75">
              {memories.length === 0
                ? 'Hanya foto & gambar permainan yang tersimpan di sini.'
                : `${memories.length} foto & gambar tersimpan`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => { getar(12, 'impactLight'); putarSuara('cassetteOpen', { volume: 0.75 }); setBukaModal(true); }}
            className="min-h-[40px] shrink-0 rounded-xl border-4 border-[#1A1033] bg-[#FFE14D] px-3 py-1 text-xs font-black text-[#1A1033] shadow-[3px_3px_0_#1A1033] active:translate-y-[1px]"
          >
            {memories.length > 0 ? `Buka (${memories.length})` : 'Lihat'}
          </button>
        </div>

        {preview.length > 0 && (
          <div className="grid grid-cols-2 gap-2">
            {preview.map((m) => {
              const adalahGambar = m.gameId === 'gambar_cepat' || m.gameId === 'sambung_gambar';
              const b = ambilBorder(m.border);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => { getar(12, 'impactLight'); putarSuara('panelTap', { volume: 0.65 }); setZoomFoto(m); }}
                  style={gayaBingkaiKartu(b)}
                  className="flex flex-col overflow-hidden rounded-xl border-[3px] border-[#1A1033] p-1.5 text-left shadow-[3px_3px_0_#1A1033] active:translate-y-[1px]"
                >
                  <div className={`relative aspect-square w-full overflow-hidden rounded-lg border-2 border-[#1A1033] ${adalahGambar ? 'bg-white' : 'bg-black'}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={m.foto}
                      alt={m.target || m.pemainNama}
                      className={`h-full w-full ${adalahGambar ? 'object-contain' : 'object-cover'}`}
                    />
                    {m.nilai && (
                      <span
                        style={{ background: b.aksen }}
                        className="absolute right-1.5 top-1.5 rounded-full border-2 border-[#1A1033] px-1.5 py-0.5 text-[10px] font-black text-[#1A1033]"
                      >
                        {m.nilai}
                      </span>
                    )}
                  </div>
                  <div className="px-1 pt-1.5">
                    <p className="truncate text-xs font-black">{m.avatar} {m.pemainNama}</p>
                    <p className="truncate text-[10px] font-bold opacity-80">{m.target || m.gameNama}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </Kartu>

      {bukaModal && (
        <div className="fixed inset-0 z-[108] flex flex-col bg-[#FFF8E7] text-[#1A1033]" role="dialog" aria-modal="true" aria-label="Card Memories">
          <header className="mx-auto flex w-full max-w-md items-center justify-between gap-2 px-5 pb-3 pt-[max(1.25rem,env(safe-area-inset-top))]">
            <div>
              <h2 className="text-2xl font-black">📸 Card Memories</h2>
              <p className="text-xs font-bold opacity-70">Pilih bingkai favorit lalu unduh fotonya!</p>
            </div>
            <button
              type="button"
              onClick={() => { getar(10, 'impactLight'); putarSuara('cassetteClose', { volume: 0.75 }); setBukaModal(false); }}
              aria-label="Tutup memories"
              className="grid min-h-[44px] min-w-[44px] place-items-center rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-3 text-lg font-black text-white shadow-[3px_3px_0_#1A1033]"
            >
              <X className="h-5 w-5" />
            </button>
          </header>

          <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-3 overflow-y-auto px-5 pb-6">
            {memories.length === 0 ? (
              <Kartu className="my-auto py-8 text-center">
                <p className="text-4xl">📷</p>
                <p className="mt-2 text-base font-black">Belum ada foto atau gambar</p>
                <p className="mt-1 text-xs font-bold opacity-70">Mainkan Cocokkan Warna, Cari Barangnya, Gambar Cepat, atau ambil Foto Pemenang di papan skor!</p>
              </Kartu>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {memories.map((m) => {
                  const adalahGambar = m.gameId === 'gambar_cepat' || m.gameId === 'sambung_gambar';
                  const b = ambilBorder(m.border);
                  return (
                    <div
                      key={m.id}
                      style={gayaBingkaiKartu(b)}
                      className="flex flex-col gap-2 rounded-2xl border-4 border-[#1A1033] p-2.5 shadow-[4px_4px_0_#1A1033]"
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <div className="min-w-0">
                          <span className="inline-block max-w-full truncate rounded-full border-2 border-[#1A1033] bg-[#FFE14D] px-2 py-0.5 text-[10px] font-black text-[#1A1033]">
                            {m.mode === 'online' ? '🌐' : '📱'} {m.gameNama}
                          </span>
                          <p className="mt-0.5 truncate text-[10px] font-bold opacity-80">{formatTanggal(m.t)}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => { getar(15, 'impactLight'); putarSuara('remove', { volume: 0.75 }); hapusMemory(m.id); }}
                          aria-label="Hapus kenangan"
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border-2 border-[#1A1033] bg-white text-[#1A1033] hover:bg-[#FF5CA8] hover:text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => { getar(12, 'impactLight'); putarSuara('panelTap', { volume: 0.65 }); setZoomFoto(m); }}
                        className={`relative aspect-square w-full overflow-hidden rounded-xl border-[3px] border-[#1A1033] ${adalahGambar ? 'bg-white' : 'bg-black'}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={m.foto}
                          alt={m.target || m.pemainNama}
                          className={`h-full w-full ${adalahGambar ? 'object-contain' : 'object-cover'}`}
                        />
                        {m.nilai && (
                          <span
                            style={{ background: b.aksen }}
                            className="absolute right-1.5 top-1.5 rounded-full border-2 border-[#1A1033] px-1.5 py-0.5 text-[10px] font-black text-[#1A1033]"
                          >
                            {m.nilai}
                          </span>
                        )}
                      </button>

                      <div className="flex items-center justify-between gap-1.5 text-[11px] font-black">
                        <div className="min-w-0">
                          <p className="truncate">{m.avatar} {m.pemainNama}</p>
                          {m.target && <p className="truncate text-[10px] font-bold opacity-80">{m.target}</p>}
                        </div>
                        {m.hex && <span className="h-4 w-4 shrink-0 rounded border-2 border-[#1A1033]" style={{ background: m.hex }} />}
                      </div>
                    </div>
                  );
                })}
              </div>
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
                  const ya = await tanya({ judul: 'Hapus semua memories?', isi: 'Semua foto & gambar tersimpan akan dihapus dari perangkat ini.', emoji: '🗑️' });
                  if (ya) { putarSuara('reset', { volume: 0.8 }); bersihkanMemories(); }
                }}
              >
                🗑️ Bersihkan semua memories
              </Tombol>
            </div>
          )}
        </div>
      )}

      {zoomFoto && (() => {
        const b = ambilBorder(zoomFoto.border);
        const adalahGambar = zoomFoto.gameId === 'gambar_cepat' || zoomFoto.gameId === 'sambung_gambar';
        return (
          <div className="fixed inset-0 z-[115] flex items-center justify-center bg-black/85 p-4" onClick={() => { putarSuara('switchOff', { volume: 0.6 }); setZoomFoto(null); }}>
            <div className="anim-pop flex max-h-[92dvh] w-full max-w-md flex-col gap-3 overflow-y-auto rounded-3xl border-4 border-[#1A1033] bg-[#FFF8E7] p-4 text-[#1A1033] shadow-[8px_8px_0_#1A1033]" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-base font-black">{zoomFoto.avatar} {zoomFoto.pemainNama} — {zoomFoto.target || zoomFoto.gameNama}</p>
                <button
                  type="button"
                  onClick={() => { getar(10, 'impactLight'); putarSuara('switchOff', { volume: 0.6 }); setZoomFoto(null); }}
                  aria-label="Tutup pratinjau"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-[#1A1033] bg-[#FF5CA8] font-black text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Pratinjau Foto dengan Bingkai Terpilih */}
              <div
                style={gayaBingkaiKartu(b)}
                className={`flex flex-col gap-2 rounded-2xl border-4 border-[#1A1033] p-3 shadow-[4px_4px_0_#1A1033] ${b.polaroid ? 'pb-5' : ''}`}
              >
                <div className={`relative aspect-square w-full overflow-hidden rounded-xl border-[3px] border-[#1A1033] ${adalahGambar ? 'bg-white' : 'bg-black'}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={zoomFoto.foto}
                    alt={zoomFoto.target || zoomFoto.pemainNama}
                    className={`h-full w-full ${adalahGambar ? 'object-contain' : 'object-cover'}`}
                  />
                  {zoomFoto.nilai && (
                    <span
                      style={{ background: b.aksen }}
                      className="absolute right-2 top-2 rounded-full border-2 border-[#1A1033] px-2.5 py-0.5 text-xs font-black text-[#1A1033]"
                    >
                      {zoomFoto.nilai}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between gap-2 px-1 text-xs font-black">
                  <span className="truncate">{zoomFoto.avatar} {zoomFoto.pemainNama} · {zoomFoto.target || zoomFoto.gameNama}</span>
                  <span className="shrink-0 opacity-80">{formatTanggal(zoomFoto.t)}</span>
                </div>
              </div>

              {/* Pilihan Banyak Border */}
              <div className="flex flex-col gap-1.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wide opacity-80">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Pilih Border ({b.nama})</span>
                </p>
                <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                  {BORDER_MEMORIES.map((pil) => {
                    const aktif = (zoomFoto.border || 'klasik') === pil.id;
                    return (
                      <button
                        key={pil.id}
                        type="button"
                        onClick={() => gantiBorder(pil.id)}
                        className={`flex shrink-0 flex-col items-center gap-1 rounded-xl border-[3px] px-2.5 py-1.5 text-[11px] font-black transition active:translate-y-[1px] ${
                          aktif ? 'border-[#1A1033] bg-[#FFE14D] text-[#1A1033] shadow-[2px_2px_0_#1A1033]' : 'border-[#1A1033]/35 bg-white text-[#1A1033]'
                        }`}
                      >
                        <span
                          className="h-5 w-8 rounded-md border-2 border-[#1A1033]"
                          style={pil.gradasi ? { background: `linear-gradient(135deg, ${pil.gradasi.join(', ')})` } : { background: pil.luar }}
                        />
                        <span>{pil.nama}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tombol Unduh PNG + Tutup */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={unduhFoto}
                  disabled={unduhStatus === 'proses'}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border-4 border-[#1A1033] bg-[#2EE6A6] px-3 py-2 text-sm font-black text-[#1A1033] shadow-[4px_4px_0_#1A1033] active:translate-y-[2px] disabled:opacity-60"
                >
                  {unduhStatus === 'selesai' ? <Check className="h-4 w-4 shrink-0" /> : <Download className="h-4 w-4 shrink-0" />}
                  <span>{unduhStatus === 'proses' ? 'Menyimpan…' : unduhStatus === 'selesai' ? 'Terunduh!' : 'Unduh Foto'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    getar(15, 'impactLight');
                    putarSuara('remove', { volume: 0.75 });
                    hapusMemory(zoomFoto.id);
                    setZoomFoto(null);
                  }}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-2xl border-4 border-[#1A1033] bg-white px-3 py-2 text-sm font-black text-[#1A1033] shadow-[4px_4px_0_#1A1033] active:translate-y-[2px]"
                >
                  <Trash2 className="h-4 w-4 shrink-0" />
                  <span>Hapus</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
