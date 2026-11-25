'use client';
// components/ui/TutorialPemula.jsx — Panduan interaktif untuk pengguna baru UnpicHe.
import { useEffect, useState } from 'react';
import {
  BookOpen, Camera, ChevronLeft, ChevronRight, Check,
  HelpCircle, Settings, Smartphone, Sparkles, Users, Wifi, X,
} from 'lucide-react';
import { getar, putarSuara } from '@/lib/efek';

const KUNCI_TUTORIAL = 'unpiche_tutorial_v1';
const KUNCI_IZIN = 'unpiche_izin_awal_v1';
const EVENT_BUKA = 'unpiche:buka-tutorial';
const EVENT_IZIN_SELESAI = 'unpiche:izin-selesai';

export function bukaTutorialPemula() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(EVENT_BUKA));
}

const LANGKAH = [
  {
    id: 'mode',
    judul: 'Pilih Mode 1 HP atau Online',
    warna: '#FFE14D',
    ikon: Smartphone,
    ringkas: 'Satu aplikasi untuk nongkrong bareng atau mabar jarak jauh!',
    poin: [
      { ikon: Smartphone, teks: 'Mode 1 HP (Bawaan): Oper satu HP bergantian tanpa perlu internet atau buat room.' },
      { ikon: Wifi, teks: 'Mode Online: Geser saklar di paling atas ke kiri & tahan 2 detik untuk buat/gabung room + Voice Chat.' },
    ],
    tips: 'Saat sinyal susah, semua game Mode 1 HP tetap bisa dimainkan penuh secara offline.',
  },
  {
    id: 'pemain',
    judul: 'Atur Pemain, Avatar & Grup',
    warna: '#2EE6A6',
    ikon: Users,
    ringkas: 'Siapkan daftar teman sebelum memilih permainan.',
    poin: [
      { ikon: Sparkles, teks: 'Ketuk tombol "Ubah" di kartu Pemain untuk ketik nama & ketuk emoji untuk ganti avatar.' },
      { ikon: Users, teks: 'Simpan "Preset Grup Cepat" (mis. Kampus, Keluarga) agar lain kali tinggal 1 ketuk.' },
    ],
    tips: 'Sebagian game seperti Sambung Gambar butuh minimal 5 pemain agar rantai gambar seru!',
  },
  {
    id: 'game',
    judul: 'Atur Durasi, Tema & Bantuan',
    warna: '#FF5CA8',
    ikon: HelpCircle,
    ringkas: 'Setiap game bisa disesuaikan dengan gaya tongkronganmu.',
    poin: [
      { ikon: Sparkles, teks: 'Ketuk kartu game (mis. Make The Lemon Quickly atau Sambung Gambar) untuk atur timer, ronde, atau kata kustom.' },
      { ikon: HelpCircle, teks: 'Lupa aturan saat main? Tekan tombol tanda tanya (?) di pojok atas atau layar Atur.' },
    ],
    tips: 'Di Mode Online, semua pemain bisa Vote game favorit — begitu semua setuju, game langsung mulai!',
  },
  {
    id: 'memories',
    judul: 'Card Memories & Pengaturan',
    warna: '#5B2EFF',
    terang: true,
    ikon: Camera,
    ringkas: 'Abadikan momen kocak dan sesuaikan pengalaman mainmu.',
    poin: [
      { ikon: Camera, teks: 'Card Memories: Menyimpan foto & gambar terbaik (termasuk Foto Pemenang!) lengkap dengan pilihan border & tombol Unduh.' },
      { ikon: Settings, teks: 'Pengaturan (⚙️): Atur volume suara/musik Lo-Fi, getar haptik, mode hemat animasi HP, & buka tutorial ini lagi.' },
    ],
    tips: 'Kamu selalu bisa membuka panduan ini kapan saja lewat tombol 📖 di beranda atau tab Tentang di Pengaturan.',
  },
];

export default function TutorialPemula() {
  const [terbuka, setTerbuka] = useState(false);
  const [indeks, setIndeks] = useState(0);

  useEffect(() => {
    const onBukaManual = () => {
      setIndeks(0);
      setTerbuka(true);
    };
    window.addEventListener(EVENT_BUKA, onBukaManual);

    let sudahTutorial = false;
    let sudahIzin = false;
    try {
      sudahTutorial = Boolean(localStorage.getItem(KUNCI_TUTORIAL));
      sudahIzin = Boolean(localStorage.getItem(KUNCI_IZIN));
    } catch {}

    let timer = null;
    const bukaOtomatis = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          if (!localStorage.getItem(KUNCI_TUTORIAL)) {
            setIndeks(0);
            setTerbuka(true);
          }
        } catch {}
      }, 350);
    };

    const onIzinSelesai = () => {
      if (!sudahTutorial) bukaOtomatis();
    };
    window.addEventListener(EVENT_IZIN_SELESAI, onIzinSelesai);

    if (!sudahTutorial && sudahIzin) {
      bukaOtomatis();
    }

    return () => {
      clearTimeout(timer);
      window.removeEventListener(EVENT_BUKA, onBukaManual);
      window.removeEventListener(EVENT_IZIN_SELESAI, onIzinSelesai);
    };
  }, []);

  const selesai = () => {
    getar(15, 'impactLight');
    putarSuara('ding', { volume: 0.7 });
    try { localStorage.setItem(KUNCI_TUTORIAL, '1'); } catch {}
    setTerbuka(false);
  };

  const lewati = () => {
    getar(10, 'impactLight');
    putarSuara('cassetteClose', { volume: 0.65 });
    try { localStorage.setItem(KUNCI_TUTORIAL, '1'); } catch {}
    setTerbuka(false);
  };

  if (!terbuka) return null;

  const langkah = LANGKAH[indeks] || LANGKAH[0];
  const IkonUtama = langkah.ikon;
  const terakhir = indeks === LANGKAH.length - 1;

  return (
    <div
      className="fixed inset-0 z-[124] flex items-center justify-center bg-[#1A1033]/80 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Tutorial Pengguna Baru UnpicHe"
    >
      <div className="anim-pop flex max-h-[92dvh] w-full max-w-md flex-col gap-3.5 overflow-y-auto rounded-3xl border-4 border-[#1A1033] bg-[#FFF8E7] p-5 text-[#1A1033] shadow-[8px_8px_0_#1A1033]">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#1A1033] bg-[#FFE14D] px-3 py-1 text-xs font-black">
            <BookOpen className="h-3.5 w-3.5" />
            <span>Panduan UnpicHe · {indeks + 1}/{LANGKAH.length}</span>
          </span>
          <button
            type="button"
            onClick={lewati}
            aria-label="Tutup panduan"
            className="grid h-9 w-9 place-items-center rounded-xl border-2 border-[#1A1033] bg-white text-[#1A1033] shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5" aria-label="Progres panduan">
          {LANGKAH.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => { getar(10, 'impactLight'); putarSuara('panelTap1', { volume: 0.55 }); setIndeks(idx); }}
              aria-label={`Langkah ${idx + 1}: ${item.judul}`}
              className={`h-2.5 rounded-full border-2 border-[#1A1033] transition ${
                idx === indeks ? 'bg-[#5B2EFF]' : idx < indeks ? 'bg-[#2EE6A6]' : 'bg-white'
              }`}
            />
          ))}
        </div>

        <div
          style={{ background: langkah.warna }}
          className={`flex items-center gap-3 rounded-2xl border-4 border-[#1A1033] p-4 shadow-[4px_4px_0_#1A1033] ${
            langkah.terang ? 'text-white' : 'text-[#1A1033]'
          }`}
        >
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border-[3px] border-[#1A1033] bg-white text-[#1A1033] shadow-[3px_3px_0_#1A1033]">
            <IkonUtama className="h-7 w-7" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-black leading-tight sm:text-xl">{langkah.judul}</h2>
            <p className={`mt-0.5 text-xs font-bold leading-snug ${langkah.terang ? 'text-white/90' : 'text-[#1A1033]/80'}`}>
              {langkah.ringkas}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {langkah.poin.map((p, idx) => {
            const IkonPoin = p.ikon;
            return (
              <div key={idx} className="flex items-start gap-2.5 rounded-2xl border-[3px] border-[#1A1033] bg-white p-3">
                <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl border-2 border-[#1A1033] bg-[#FFF8E7] text-[#1A1033]">
                  <IkonPoin className="h-4 w-4" />
                </div>
                <p className="text-xs font-bold leading-relaxed sm:text-sm">{p.teks}</p>
              </div>
            );
          })}
        </div>

        <p className="rounded-xl border-2 border-dashed border-[#1A1033]/40 bg-white/80 px-3 py-2 text-xs font-bold text-[#1A1033]/85">
          💡 {langkah.tips}
        </p>

        <div className="mt-1 flex items-center gap-2">
          {indeks > 0 ? (
            <button
              type="button"
              onClick={() => { getar(10, 'impactLight'); putarSuara('panelTap', { volume: 0.6 }); setIndeks((i) => Math.max(0, i - 1)); }}
              className="inline-flex min-h-[50px] items-center justify-center gap-1 rounded-2xl border-4 border-[#1A1033] bg-white px-3.5 text-sm font-black text-[#1A1033] shadow-[4px_4px_0_#1A1033] active:translate-y-[2px]"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Kembali</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={lewati}
              className="inline-flex min-h-[50px] items-center justify-center rounded-2xl border-4 border-[#1A1033] bg-white px-3.5 text-sm font-black text-[#1A1033] shadow-[4px_4px_0_#1A1033] active:translate-y-[2px]"
            >
              Lewati
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (terakhir) {
                selesai();
              } else {
                getar(12, 'impactLight');
                putarSuara('panelTap1', { volume: 0.65 });
                setIndeks((i) => Math.min(LANGKAH.length - 1, i + 1));
              }
            }}
            className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-1.5 rounded-2xl border-4 border-[#1A1033] bg-[#5B2EFF] px-4 text-base font-black text-white shadow-[4px_4px_0_#1A1033] active:translate-y-[2px]"
          >
            {terakhir ? (
              <>
                <Check className="h-5 w-5" />
                <span>Mulai Main!</span>
              </>
            ) : (
              <>
                <span>Lanjut</span>
                <ChevronRight className="h-5 w-5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
