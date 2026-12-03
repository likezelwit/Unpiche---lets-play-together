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
      className="fixed inset-0 z-[124] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Tutorial Pengguna Baru UnpicHe"
    >
      <div className="anim-pop flex max-h-[92dvh] w-full max-w-md flex-col gap-3.5 overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 px-3 py-1 text-xs font-extrabold text-[#2563EB]">
            <BookOpen className="h-3.5 w-3.5" />
            <span>Panduan UnpicHe · {indeks + 1}/{LANGKAH.length}</span>
          </span>
          <button
            type="button"
            onClick={lewati}
            aria-label="Tutup panduan"
            className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-rose-500 hover:text-white active:scale-95"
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
              className={`h-2 rounded-full transition ${
                idx === indeks ? 'bg-[#2563EB]' : idx < indeks ? 'bg-emerald-400' : 'bg-slate-200'
              }`}
            />
          ))}
        </div>

        <div
          style={{ background: langkah.warna === '#5B2EFF' ? '#2563EB' : langkah.warna }}
          className={`flex items-center gap-3 rounded-2xl p-4 shadow-md ${
            langkah.terang ? 'text-white' : 'text-slate-950'
          }`}
        >
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white text-slate-900 shadow-sm">
            <IkonUtama className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-lg font-extrabold leading-tight sm:text-xl">{langkah.judul}</h2>
            <p className={`mt-0.5 text-xs font-semibold leading-snug ${langkah.terang ? 'text-white/90' : 'text-slate-900/80'}`}>
              {langkah.ringkas}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {langkah.poin.map((p, idx) => {
            const IkonPoin = p.ikon;
            return (
              <div key={idx} className="flex items-start gap-2.5 rounded-2xl border border-slate-100 bg-slate-50 p-3">
                <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white text-[#2563EB] shadow-sm">
                  <IkonPoin className="h-4 w-4" />
                </div>
                <p className="text-xs font-semibold leading-relaxed text-slate-700 sm:text-sm">{p.teks}</p>
              </div>
            );
          })}
        </div>

        <p className="rounded-2xl bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900">
          💡 {langkah.tips}
        </p>

        <div className="mt-1 flex items-center gap-2">
          {indeks > 0 ? (
            <button
              type="button"
              onClick={() => { getar(10, 'impactLight'); putarSuara('panelTap', { volume: 0.6 }); setIndeks((i) => Math.max(0, i - 1)); }}
              className="inline-flex min-h-[48px] items-center justify-center gap-1 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-extrabold text-slate-700 hover:bg-slate-100 active:scale-95"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Kembali</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={lewati}
              className="inline-flex min-h-[48px] items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-extrabold text-slate-700 hover:bg-slate-100 active:scale-95"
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
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#2563EB] px-4 text-base font-extrabold text-white shadow-md transition hover:brightness-105 active:scale-[0.98]"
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
