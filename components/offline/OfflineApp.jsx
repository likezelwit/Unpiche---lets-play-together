'use client';
// components/offline/OfflineApp.jsx — Dashboard aplikasi game modern UnpicHe (Beranda 2x9, Game, Mabar Global, Profil).
import { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown, ChevronLeft, ChevronRight, Crown, Gamepad2, Globe,
  HelpCircle, Home, Play, Plus, RotateCcw, Save, Search,
  Settings, Trash2, User, Users, X,
} from 'lucide-react';
import { Layar, Tombol, Kartu, Chip, usePopUp } from '@/components/ui';
import BrandLogo from '@/components/ui/BrandLogo';
import { Stepper } from '@/components/ui/interaksi';
import EditorKataKustom from '@/components/ui/EditorKataKustom';
import Setting from '@/components/ui/Setting';
import HitungMundur3 from '@/components/efek/HitungMundur3';
import PapanHasil from '@/components/efek/PapanHasil';
import { LABEL_OPSI, tampilOpsi } from '@/components/ui/label';
import { batasMusuh } from '@/engine/games/penyusup.js';
import { MAKS_RONDE, MIN_DURASI_DETIK, MAKS_DURASI_DETIK } from '@/engine/util.js';
import { DAFTAR_OFFLINE, DAFTAR_SEMUA, KATEGORI_GAME, MAKS_PEMAIN_OFFLINE, bacaRiwayatMain, catatRiwayatMain, cocokKategoriGame } from './daftar';
import { OfflineBanner } from '@/components/ui/PWAStatus';
import VisualGame from '@/components/ui/VisualGame';
import MabarPanel from './MabarPanel';
import ProfilPanel from './ProfilPanel';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';
import { usePengaturan } from '@/hooks/useIzin';
import { WARNA_TEMA } from '@/lib/pengaturan.js';
import { teksUI } from '@/lib/bahasa.js';
import { AVATAR_PILIHAN } from '@/lib/profil';
import { getar, putarSuara } from '@/lib/efek';
import { bersihTeks } from '@/lib/validasi';

const WARNA_LINGKAR_AVATAR = ['bg-sky-100', 'bg-rose-100', 'bg-amber-100', 'bg-emerald-100', 'bg-violet-100', 'bg-cyan-100'];
const KUNCI = 'unpiche_pemain_1hp';
const KUNCI_TOTAL = 'unpiche_total_1hp';
const KUNCI_GRUP = 'unpiche_grup_1hp_v1';
const KUNCI_KUSTOM = 'unpiche_kata_kustom_v1';
const GAME_KUSTOM = new Set(['penyusup', 'dahi_kata', 'tabu', 'jujur_berani']);

const buatPemain = (nama, i, avatar) => ({
  id: `p${Date.now().toString(36)}${i}${Math.random().toString(36).slice(2, 5)}`,
  nama,
  avatar: avatar || AVATAR_PILIHAN[i % AVATAR_PILIHAN.length],
});
const awal = () => [1, 2, 3, 4].map((n, i) => ({
  id: `p_init_${i}`,
  nama: '',
  avatar: AVATAR_PILIHAN[i % AVATAR_PILIHAN.length],
}));

function bacaKataKustomMap() {
  try {
    const raw = JSON.parse(localStorage.getItem(KUNCI_KUSTOM) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function simpanKataKustomGame(gameId, daftar) {
  try {
    const map = bacaKataKustomMap();
    map[gameId] = Array.isArray(daftar) ? daftar.slice(0, 25) : [];
    localStorage.setItem(KUNCI_KUSTOM, JSON.stringify(map));
  } catch {}
}

export default function OfflineApp({ awalTab = 'beranda' }) {
  const { beritahu, tanya } = usePopUp();
  const [pemain, setPemain] = useState(awal);
  const [layar, setLayar] = useState('beranda'); // beranda | atur | hitung | main | hasil
  const [tabAktif, setTabAktif] = useState(awalTab); // beranda | game | mabar | profil
  const [game, setGame] = useState(null);
  const [opsi, setOpsi] = useState({});
  const [skor, setSkor] = useState({});
  const [ringkasan, setRingkasan] = useState(null);
  const [ulang, setUlang] = useState(0);
  const [total, setTotal] = useState({});
  const [riwayatIds, setRiwayatIds] = useState([]);

  useEffect(() => {
    setRiwayatIds(bacaRiwayatMain());
  }, [layar]);

  useEffect(() => {
    if (awalTab) setTabAktif(awalTab);
  }, [awalTab]);

  useEffect(() => {
    const kunci = `__unpiche_off_${ulang}`;
    if (layar !== 'beranda') { try { history.pushState({ kunci }, ''); } catch {} }
    const onPop = () => {
      if (layar === 'main') { setLayar('beranda'); try { history.pushState({ kunci }, ''); } catch {} }
      else if (layar === 'atur' || layar === 'hasil') setLayar('beranda');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [layar, ulang]);

  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem(KUNCI)); if (Array.isArray(s) && s.length) setPemain(s); } catch {}
    try { const t = JSON.parse(localStorage.getItem(KUNCI_TOTAL)); if (t && typeof t === 'object') setTotal(t); } catch {}
  }, []);
  const simpanTotal = (t) => { setTotal(t); try { localStorage.setItem(KUNCI_TOTAL, JSON.stringify(t)); } catch {} };
  const simpan = (p) => { setPemain(p); try { localStorage.setItem(KUNCI, JSON.stringify(p)); } catch {} };

  const pilihGame = (g) => {
    getar(15, 'impactLight');
    putarSuara('selectBlobby', { volume: 0.7 });
    if (g?.bukanOffline) {
      setTabAktif('mabar');
      setLayar('beranda');
      return;
    }
    setRiwayatIds(catatRiwayatMain(g.id));
    const kustomMap = bacaKataKustomMap();
    const savedKustom = Array.isArray(kustomMap[g.id]) ? kustomMap[g.id] : [];
    setGame(g);
    setOpsi({ ...g.bawaan, ...(GAME_KUSTOM.has(g.id) ? { kataKustom: savedKustom } : {}) });
    setLayar('atur');
  };

  const mulai = () => {
    getar(22, 'impactMedium');
    putarSuara('diceSpin', { volume: 0.7 });
    if (game?.id) setRiwayatIds(catatRiwayatMain(game.id));
    setSkor(Object.fromEntries(pemain.map((p) => [p.id, 0])));
    setRingkasan(null);
    setUlang((u) => u + 1);
    setLayar('hitung');
  };
  const tambah = (id, n) => setSkor((s) => ({ ...s, [id]: (s[id] ?? 0) + n }));
  const selesai = (r) => {
    const teksRingkas = typeof r === 'string' ? r : '';
    setRingkasan(teksRingkas || null);
    simpanTotal(Object.fromEntries(pemain.map((p) => [p.id, (total[p.id] || 0) + (skor[p.id] || 0)])));
    setLayar('hasil');
  };

  if (layar === 'hitung') {
    return <HitungMundur3 key={ulang} warna={game.warna} judul={game.nama} gambar={game.gambar} gameId={game.id} onSelesai={() => setLayar('main')} />;
  }

  if (layar === 'main') {
    const { Komponen } = game;
    const layarKhusus = game.id === 'penyusup';
    const onKeluar = () => { getar(15, 'impactLight'); putarSuara('switchOff', { volume: 0.65 }); setLayar('beranda'); };
    const onBukaCaraMain = () => {
      getar(10, 'impactLight');
      putarSuara('panelTap', { volume: 0.6 });
      beritahu({ gameId: game.id, gambar: game.gambar, judul: `Cara main ${game.nama}`, isi: `${game.deskripsi}\n\n📱 ${game.cara}` });
    };
    return (
      <div
        key={`m${ulang}`}
        className="anim-layar relative flex h-dvh flex-col overflow-hidden"
        style={{ background: layarKhusus ? '#134BB2' : game.warna, '--bar': '0px' }}
      >
        {!layarKhusus && (
          <button
            type="button"
            onClick={onKeluar}
            aria-label="Keluar dari game"
            className="fixed left-3 top-[max(0.55rem,env(safe-area-inset-top))] z-[45] grid h-11 w-11 place-items-center rounded-2xl border border-white/25 bg-slate-900/60 text-white shadow-lg backdrop-blur-md transition hover:bg-slate-900/80 active:scale-95"
          >
            <ChevronLeft className="h-6 w-6" strokeWidth={2.75} />
          </button>
        )}
        <div className="min-h-0 flex-1 overflow-hidden">
          <Komponen key={ulang} pemain={pemain} opsi={opsi} meta={game} skor={skor} tambah={tambah} selesai={selesai} arenaKontrol={{ onKeluar, onBukaCaraMain }} />
        </div>
      </div>
    );
  }

  if (layar === 'hasil') {
    const papan = pemain.map((p) => ({ ...p, skor: skor[p.id] ?? 0, total: total[p.id] ?? 0 }));
    return (
      <div key={`h${ulang}`} className="anim-layar h-dvh overflow-hidden">
        <Layar arena warna={game.warna}>
          <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
            <PapanHasil papan={papan} judul={`Hasil ${game.nama}`} ringkasan={ringkasan} namaGame={game.nama} modeGame="offline" />
          </div>
          <div className="flex shrink-0 flex-col gap-2 pt-1">
            <div className="grid grid-cols-2 gap-2.5">
              <Tombol warna="#FFFFFF" terang={false} className="!text-base" onClick={mulai}>🔁 Main lagi</Tombol>
              <Tombol warna="#2563EB" className="!text-base" onClick={() => setLayar('beranda')}>Pilih game</Tombol>
            </div>
            <button
              type="button"
              onClick={async () => {
                const ya = await tanya({ judul: 'Reset poin total?', isi: 'Semua poin kumulatif malam ini akan dikosongkan.', emoji: '♻️' });
                if (ya) simpanTotal({});
              }}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-2xl bg-white/80 px-4 py-1.5 text-xs font-extrabold text-slate-700 backdrop-blur-sm transition hover:bg-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset poin total malam ini</span>
            </button>
          </div>
        </Layar>
      </div>
    );
  }

  if (layar === 'atur') {
    return (
      <div key="a" className="anim-layar">
        <Atur game={game} opsi={opsi} setOpsi={setOpsi} pemain={pemain} kembali={() => setLayar('beranda')} mulai={mulai} />
      </div>
    );
  }

  return (
    <div key="b" className="anim-layar">
      <DashboardShell
        pemain={pemain}
        simpan={simpan}
        pilihGame={pilihGame}
        total={total}
        onResetTotal={() => simpanTotal({})}
        tabAktif={tabAktif}
        setTabAktif={setTabAktif}
        riwayatIds={riwayatIds}
      />
    </div>
  );
}

/* ───────────── Dashboard Utama dengan Navigasi Bawah (Beranda · Game · Mabar · Profil) ───────────── */
function DashboardShell({ pemain, simpan, pilihGame, total, onResetTotal, tabAktif, setTabAktif, riwayatIds = [] }) {
  const { isOnline, swSiap } = useOnlineStatus();
  const pengaturan = usePengaturan();
  const t = teksUI(pengaturan.bahasa);
  const tema = WARNA_TEMA[pengaturan.tema] || WARNA_TEMA.ungu;
  const gelap = pengaturan.tema === 'gelap';

  const [bukaSetting, setBukaSetting] = useState(false);
  const [bukaPemainModal, setBukaPemainModal] = useState(false);
  const [kategori, setKategori] = useState('semua');
  const [cari, setCari] = useState('');
  const [pilihAvatarId, setPilihAvatarId] = useState(null);
  const [grupList, setGrupList] = useState([]);
  const [namaGrup, setNamaGrup] = useState('');
  const [slideHero, setSlideHero] = useState(0);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KUNCI_GRUP) || '[]');
      if (Array.isArray(raw)) setGrupList(raw);
    } catch {}
  }, []);

  const simpanGrupStorage = (list) => {
    setGrupList(list);
    try { localStorage.setItem(KUNCI_GRUP, JSON.stringify(list)); } catch {}
  };

  const ganti = (id, nama) => simpan(pemain.map((p) => (p.id === id ? { ...p, nama: nama.slice(0, 16) } : p)));
  const gantiAvatar = (id, avatar) => {
    getar(12, 'impactLight');
    putarSuara('panelTap1', { volume: 0.6 });
    simpan(pemain.map((p) => (p.id === id ? { ...p, avatar } : p)));
    setPilihAvatarId(null);
  };
  const tambahPemain = () => {
    if (pemain.length >= MAKS_PEMAIN_OFFLINE) return;
    getar(14, 'impactLight');
    putarSuara('plus', { volume: 0.65 });
    simpan([...pemain, buatPemain('', pemain.length)]);
  };
  const simpanPresetGrup = (e) => {
    e?.preventDefault?.();
    const nama = bersihTeks(namaGrup, 22);
    if (!nama) return;
    const item = {
      id: `g_${Date.now().toString(36)}`,
      nama,
      pemain: pemain.map((p, i) => ({
        nama: bersihTeks(p.nama, 16),
        avatar: AVATAR_PILIHAN.includes(p.avatar) ? p.avatar : AVATAR_PILIHAN[i % AVATAR_PILIHAN.length],
      })),
    };
    const tanpaSama = grupList.filter((g) => g.nama.toLowerCase() !== nama.toLowerCase());
    simpanGrupStorage([item, ...tanpaSama].slice(0, 10));
    getar(20, 'impactMedium');
    putarSuara('ding', { volume: 0.7 });
    setNamaGrup('');
  };
  const muatPresetGrup = (g) => {
    if (!Array.isArray(g?.pemain) || g.pemain.length < 1) return;
    const daftarBaru = g.pemain.slice(0, MAKS_PEMAIN_OFFLINE).map((x, idx) => buatPemain(bersihTeks(x.nama, 16), idx, x.avatar));
    getar(18, 'impactMedium');
    putarSuara('selectBlobby', { volume: 0.7 });
    simpan(daftarBaru);
    setPilihAvatarId(null);
  };
  const hapusPresetGrup = (id) => {
    getar(12, 'impactLight');
    putarSuara('remove', { volume: 0.65 });
    simpanGrupStorage(grupList.filter((g) => g.id !== id));
  };

  // Slide Hero Banner: pertahankan gambar banner maskot UnpicHe (/images/hero_mascot.jpg) + rotasi ke gambar game-game UnpicHe!
  const daftarSlideBanner = useMemo(() => {
    const defaultGame = DAFTAR_OFFLINE.find((g) => pemain.length >= g.minPemain) || DAFTAR_OFFLINE[0];
    const pilihanGame = ['draw_it', 'bomberman', 'speed_boat', 'tower_blocks', 'snakes', 'typing_race', 'cari_barang', 'penyusup']
      .map((id) => DAFTAR_SEMUA.find((g) => g.id === id))
      .filter(Boolean);
    return [
      {
        id: 'banner_unpiche',
        judul: 'UnpicHe',
        subjudul: 'Main bareng, lebih seru!',
        gambar: '/images/hero_mascot.jpg',
        alt: 'Banner Maskot UnpicHe',
        game: defaultGame,
      },
      ...pilihanGame.map((g) => ({
        id: `banner_${g.id}`,
        judul: g.nama,
        subjudul: g.deskripsi,
        gambar: g.gambar || `/images/games/${g.id}.jpg`,
        alt: g.nama,
        game: g,
      })),
    ];
  }, [pemain.length]);

  useEffect(() => {
    if (tabAktif !== 'beranda') return undefined;
    const iv = setInterval(() => {
      setSlideHero((s) => (s + 1) % daftarSlideBanner.length);
    }, 4500);
    return () => clearInterval(iv);
  }, [tabAktif, daftarSlideBanner.length]);

  const slideAktif = daftarSlideBanner[slideHero % daftarSlideBanner.length] || daftarSlideBanner[0];

  const gameFiltered = useMemo(() => {
    const q = cari.trim().toLowerCase();
    const list = DAFTAR_SEMUA.filter((g) => {
      const cocokKat = cocokKategoriGame(g, kategori, riwayatIds);
      const cocokCari = !q || g.nama.toLowerCase().includes(q) || (g.deskripsi || '').toLowerCase().includes(q);
      return cocokKat && cocokCari;
    });
    if (kategori === 'baru_dimainkan') {
      return [...list].sort((a, b) => riwayatIds.indexOf(a.id) - riwayatIds.indexOf(b.id));
    }
    return list;
  }, [kategori, cari, riwayatIds]);

  const bagianKategoriBeranda = useMemo(() => {
    return KATEGORI_GAME
      .filter((k) => k.id !== 'semua')
      .map((k) => {
        let games = DAFTAR_SEMUA.filter((g) => cocokKategoriGame(g, k.id, riwayatIds));
        if (k.id === 'baru_dimainkan') {
          games = [...games].sort((a, b) => riwayatIds.indexOf(a.id) - riwayatIds.indexOf(b.id));
        }
        return { ...k, games };
      })
      .filter((k) => k.games.length > 0);
  }, [riwayatIds]);

  const kartuKelas = gelap
    ? 'border-slate-700/80 bg-slate-800/95 text-slate-50 shadow-lg'
    : 'border-slate-200/80 bg-white text-slate-900 shadow-[0_8px_24px_-8px_rgba(15,23,42,0.08)]';

  const pindahTab = (t) => {
    getar(10, 'impactLight');
    putarSuara('panelTap1', { volume: 0.5 });
    setTabAktif(t);
  };

  return (
    <div style={{ background: tema.latar, color: tema.teks }} className="min-h-dvh w-full transition-colors duration-200">
      <Setting buka={bukaSetting} onTutup={() => setBukaSetting(false)} />

      {/* Top Bar Modern Ringkas */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
        <BrandLogo size="md" onClick={() => pindahTab('beranda')} />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => pindahTab('profil')}
            aria-label="Buka Profil & Podium"
            title="Profil & Podium"
            className={`grid h-10 w-10 place-items-center rounded-full border transition active:scale-95 ${
              gelap ? 'border-slate-700 bg-slate-800 text-amber-400' : 'border-slate-200/80 bg-white text-amber-500 shadow-sm hover:bg-amber-50'
            }`}
          >
            <Crown className="h-5 w-5 fill-current" />
          </button>
          <button
            type="button"
            onClick={() => { getar(10, 'impactLight'); putarSuara('panelTap', { volume: 0.6 }); setBukaSetting(true); }}
            aria-label="Pengaturan"
            title="Pengaturan"
            className={`grid h-10 w-10 place-items-center rounded-full border transition active:scale-95 ${
              gelap ? 'border-slate-700 bg-slate-800 text-slate-200' : 'border-slate-200/80 bg-white text-slate-700 shadow-sm hover:bg-slate-50'
            }`}
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Konten Utama per Tab */}
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 pb-28 pt-1 sm:px-6">
        <OfflineBanner isOnline={isOnline} swSiap={swSiap} mode={tabAktif === 'mabar' ? 'online' : 'offline'} onPindahOffline={() => pindahTab('beranda')} />

        {/* ═══════════════ TAB 1: BERANDA (Banner Berganti + Pemain + Seluruh 18 Game 2x9) ═══════════════ */}
        {tabAktif === 'beranda' && (
          <>
            {/* Hero Banner: pertahankan hero_mascot.jpg + rotasi gambar game UnpicHe */}
            <section
              aria-label="Banner Utama UnpicHe"
              className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2563EB] via-[#3B82F6] to-[#60A5FA] text-white shadow-[0_14px_32px_-10px_rgba(37,99,235,0.45)]"
            >
              <div className="grid grid-cols-1 items-center sm:grid-cols-12">
                <div className="relative h-44 w-full overflow-hidden sm:col-span-6 sm:h-56">
                  {daftarSlideBanner.map((sl, idx) => {
                    const aktif = idx === slideHero % daftarSlideBanner.length;
                    return (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        key={sl.id}
                        src={sl.gambar}
                        alt={sl.alt}
                        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
                          idx === 0 ? 'object-left' : 'object-center'
                        } ${aktif ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
                      />
                    );
                  })}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#2563EB]/90 via-transparent to-transparent sm:bg-gradient-to-r sm:from-transparent sm:via-transparent sm:to-[#2563EB]" />
                </div>

                <div className="relative z-10 flex flex-col items-start justify-center gap-2 px-5 pb-5 pt-1 sm:col-span-6 sm:p-6">
                  <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                    {slideAktif.judul}
                  </h1>
                  <p className="line-clamp-2 text-sm font-semibold text-blue-50 sm:text-base">
                    {slideAktif.subjudul}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => pilihGame(slideAktif.game)}
                      className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-extrabold text-[#2563EB] shadow-lg transition hover:scale-[1.02] active:scale-95 sm:text-base"
                    >
                      <span>{t.mulaiSekarang}</span>
                      <Play className="h-4 w-4 fill-current" />
                    </button>
                    <button
                      type="button"
                      onClick={() => pindahTab('mabar')}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/25 active:scale-95"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      <span>{t.mabarGlobal}</span>
                    </button>
                  </div>

                  {/* Kontrol & indikator slide banner */}
                  <div className="mt-2 flex w-full items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {daftarSlideBanner.map((sl, idx) => {
                        const aktif = idx === slideHero % daftarSlideBanner.length;
                        return (
                          <button
                            key={sl.id}
                            type="button"
                            aria-label={`Tampilkan banner ${sl.judul}`}
                            onClick={() => setSlideHero(idx)}
                            className={`h-1.5 rounded-full transition-all ${aktif ? 'w-5 bg-white' : 'w-1.5 bg-white/45 hover:bg-white/75'}`}
                          />
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Banner sebelumnya"
                        onClick={() => setSlideHero((s) => (s - 1 + daftarSlideBanner.length) % daftarSlideBanner.length)}
                        className="grid h-7 w-7 place-items-center rounded-full bg-white/20 text-white transition hover:bg-white/30 active:scale-95"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Banner berikutnya"
                        onClick={() => setSlideHero((s) => (s + 1) % daftarSlideBanner.length)}
                        className="grid h-7 w-7 place-items-center rounded-full bg-white/20 text-white transition hover:bg-white/30 active:scale-95"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Strip Pemain Ringkas (ketuk untuk atur daftar pemain 1 HP) */}
            <section className={`flex flex-col gap-2.5 rounded-3xl border p-4 ${kartuKelas}`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-extrabold sm:text-lg">{t.pemain}</h2>
                <span className={`text-xs font-semibold tabular-nums ${gelap ? 'text-slate-400' : 'text-slate-500'}`}>
                  Mode 1 HP · {pemain.length} pemain
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-0.5">
                  {pemain.slice(0, 6).map((p, idx) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setBukaPemainModal(true)}
                      title={p.nama || `Pemain ${idx + 1}`}
                      className={`grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-white text-2xl shadow-sm transition hover:scale-105 ${WARNA_LINGKAR_AVATAR[idx % WARNA_LINGKAR_AVATAR.length]}`}
                    >
                      {p.avatar}
                    </button>
                  ))}
                  {pemain.length > 6 && (
                    <button
                      type="button"
                      onClick={() => setBukaPemainModal(true)}
                      className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-extrabold text-slate-600"
                    >
                      +{pemain.length - 6}
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => { getar(10, 'impactLight'); putarSuara('cassetteOpen', { volume: 0.6 }); setBukaPemainModal(true); }}
                  aria-label="Atur pemain 1 HP"
                  className={`inline-flex h-10 shrink-0 items-center gap-1 rounded-2xl border px-3.5 text-sm font-extrabold transition active:scale-95 ${
                    gelap ? 'border-slate-600 bg-slate-700 text-white' : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <span>{pemain.length}</span>
                  <ChevronDown className="h-4 w-4 opacity-70" />
                </button>
              </div>
            </section>

            {/* Koleksi Game per Kategori */}
            <section aria-label="Pilih game" className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="grid h-7 w-7 place-items-center rounded-xl bg-rose-100 text-rose-500">
                    <Gamepad2 className="h-4 w-4" />
                  </span>
                  <h2 className="font-display text-lg font-extrabold sm:text-xl">{t.pilihGame}</h2>
                </div>
                <span className={`text-xs font-semibold tabular-nums ${gelap ? 'text-slate-400' : 'text-slate-500'}`}>
                  {DAFTAR_SEMUA.length} game
                </span>
              </div>

              {/* Kontainer Kategori Game */}
              <div className="flex flex-col gap-5">
                {bagianKategoriBeranda.map((kat) => (
                  <div key={kat.id} className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-extrabold sm:text-lg">{kat.nama}</h3>
                      <button
                        type="button"
                        onClick={() => {
                          getar(10, 'impactLight');
                          putarSuara('panelTap1', { volume: 0.5 });
                          setKategori(kat.id);
                          setTabAktif('game');
                        }}
                        className="inline-flex items-center gap-0.5 text-xs font-extrabold text-[#2563EB] hover:underline"
                      >
                        <span>{t.lihatSemua}</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
                      {kat.games.map((g) => (
                        <div key={`${kat.id}_${g.id}`} className="w-[46%] shrink-0 sm:w-[200px]">
                          <KartuGameModern g={g} pemainCount={pemain.length} onPilih={() => pilihGame(g)} tampilMeta />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {/* ═══════════════ TAB 2: GAME (Cari & Filter Cepat + Atur Pemain) ═══════════════ */}
        {tabAktif === 'game' && (
          <section aria-label="Semua Game" className="flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h1 className="font-display text-2xl font-extrabold">Koleksi Game</h1>
                <p className={`text-xs font-medium ${gelap ? 'text-slate-400' : 'text-slate-500'}`}>
                  {DAFTAR_SEMUA.length} permainan seru ({pemain.length} pemain Mode 1 HP)
                </p>
              </div>
              <button
                type="button"
                onClick={() => { getar(10, 'impactLight'); putarSuara('cassetteOpen', { volume: 0.6 }); setBukaPemainModal(true); }}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-blue-50 px-3.5 py-2 text-xs font-extrabold text-[#2563EB] transition hover:bg-blue-100 active:scale-95"
              >
                <Users className="h-3.5 w-3.5" />
                <span>Atur {pemain.length} Pemain</span>
              </button>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={cari}
                onChange={(e) => setCari(e.target.value)}
                placeholder="Cari game favoritmu…"
                aria-label="Cari game"
                className={`h-11 w-full rounded-2xl border pl-10 pr-9 text-sm font-semibold outline-none transition focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20 ${
                  gelap ? 'border-slate-700 bg-slate-800 text-white placeholder:text-slate-400' : 'border-slate-200 bg-white text-slate-900 placeholder:text-slate-400'
                }`}
              />
              {cari && (
                <button
                  type="button"
                  onClick={() => setCari('')}
                  aria-label="Hapus pencarian"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
              {KATEGORI_GAME.map((kat) => {
                const aktif = kategori === kat.id;
                return (
                  <button
                    key={kat.id}
                    type="button"
                    onClick={() => { getar(10, 'impactLight'); putarSuara('panelTap1', { volume: 0.5 }); setKategori(kat.id); }}
                    className={`shrink-0 whitespace-nowrap rounded-2xl px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
                      aktif
                        ? 'bg-[#2563EB] text-white shadow-md shadow-blue-500/25'
                        : gelap
                          ? 'bg-slate-800 text-slate-300'
                          : 'border border-slate-200/80 bg-white text-slate-600'
                    }`}
                  >
                    {kat.nama}
                  </button>
                );
              })}
            </div>

            {gameFiltered.length === 0 ? (
              <div className={`rounded-3xl border p-8 text-center ${kartuKelas}`}>
                <p className="text-3xl">🔍</p>
                <p className="mt-2 font-display text-lg font-extrabold">Game tidak ditemukan</p>
                <p className="mt-1 text-xs opacity-70">Coba kata kunci lain atau pilih kategori Semua.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {gameFiltered.map((g) => (
                  <KartuGameModern key={g.id} g={g} pemainCount={pemain.length} onPilih={() => pilihGame(g)} tampilMeta />
                ))}
              </div>
            )}
          </section>
        )}

        {/* ═══════════════ TAB 3: MABAR (Room Global & Buat Ruangan) ═══════════════ */}
        {tabAktif === 'mabar' && (
          <MabarPanel
            onPergiProfil={() => pindahTab('profil')}
            gelap={gelap}
            kartuKelas={kartuKelas}
          />
        )}

        {/* ═══════════════ TAB 4: PROFIL (Edit Nama, Foto, Bio, Poin, Memories) ═══════════════ */}
        {tabAktif === 'profil' && (
          <ProfilPanel
            pemain={pemain}
            total={total}
            onResetTotal={onResetTotal}
            onBukaSetting={() => setBukaSetting(true)}
            gelap={gelap}
            kartuKelas={kartuKelas}
          />
        )}
      </main>

      {/* Modal Kelola Pemain Mode 1 HP (Akses cepat dari Beranda & Game) */}
      {bukaPemainModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => { putarSuara('cassetteClose', { volume: 0.6 }); setBukaPemainModal(false); }}
        >
          <div
            className="anim-pop flex max-h-[88dvh] w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-extrabold">Pemain Mode 1 HP ({pemain.length})</h2>
                <p className="text-xs font-medium text-slate-500">Ketuk emoji untuk ganti avatar. Maksimal {MAKS_PEMAIN_OFFLINE} pemain.</p>
              </div>
              <button
                type="button"
                onClick={() => { putarSuara('cassetteClose', { volume: 0.6 }); setBukaPemainModal(false); }}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-rose-500 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={pemain.length >= MAKS_PEMAIN_OFFLINE}
              onClick={tambahPemain}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl bg-[#2563EB] px-4 text-sm font-extrabold text-white shadow-sm transition active:scale-95 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Pemain</span>
            </button>

            <div className="flex flex-col gap-2.5">
              {pemain.map((p, i) => (
                <div key={p.id} className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => { getar(10, 'impactLight'); putarSuara('panelTap', { volume: 0.55 }); setPilihAvatarId(pilihAvatarId === p.id ? null : p.id); }}
                      aria-label={`Pilih avatar pemain ${i + 1}`}
                      className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl border text-2xl transition active:scale-95 ${
                        pilihAvatarId === p.id ? 'border-[#2563EB] bg-blue-50 ring-2 ring-blue-500/20' : 'border-slate-200 bg-slate-50'
                      }`}
                    >
                      {p.avatar}
                    </button>
                    <input
                      value={p.nama}
                      onChange={(e) => ganti(p.id, e.target.value)}
                      aria-label={`Nama pemain ${i + 1}`}
                      maxLength={16}
                      placeholder={`Pemain ${i + 1}`}
                      className="h-11 min-w-0 flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-bold text-slate-900 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/20"
                    />
                    <button
                      type="button"
                      onClick={() => { if (pemain.length > 1) { getar(15, 'impactLight'); putarSuara('remove', { volume: 0.65 }); simpan(pemain.filter((x) => x.id !== p.id)); } }}
                      disabled={pemain.length <= 1}
                      aria-label={`Hapus pemain ${i + 1}`}
                      className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-rose-50 text-rose-600 transition hover:bg-rose-500 hover:text-white active:scale-95 disabled:opacity-30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {pilihAvatarId === p.id && (
                    <div className="anim-pop flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-2.5">
                      {AVATAR_PILIHAN.map((av) => (
                        <button
                          key={av}
                          type="button"
                          onClick={() => gantiAvatar(p.id, av)}
                          className={`grid h-9 w-9 place-items-center rounded-xl text-xl transition ${
                            p.avatar === av ? 'bg-[#2563EB] ring-2 ring-blue-300' : 'bg-white hover:bg-slate-100'
                          }`}
                        >
                          {av}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Preset Grup Cepat */}
            <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-3">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Preset Grup Cepat</p>
              <form onSubmit={simpanPresetGrup} className="flex gap-2">
                <input
                  value={namaGrup}
                  onChange={(e) => setNamaGrup(e.target.value)}
                  maxLength={22}
                  placeholder="Nama grup (mis. Kampus, Keluarga)"
                  className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:border-[#2563EB]"
                />
                <button
                  type="submit"
                  disabled={!namaGrup.trim()}
                  className="inline-flex shrink-0 items-center gap-1 rounded-2xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm active:scale-95 disabled:opacity-40"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Simpan</span>
                </button>
              </form>
              {grupList.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {grupList.map((g) => (
                    <div key={g.id} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-1 pl-3 pr-1.5 text-xs font-bold">
                      <button type="button" onClick={() => muatPresetGrup(g)} className="hover:text-[#2563EB]">
                        {g.nama} ({g.pemain.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => hapusPresetGrup(g.id)}
                        aria-label={`Hapus grup ${g.nama}`}
                        className="grid h-5 w-5 place-items-center rounded-lg bg-rose-100 text-rose-600 hover:bg-rose-500 hover:text-white"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Navigasi Bawah Tetap: Beranda · Game · Mabar · Profil */}
      <nav
        aria-label="Navigasi Utama"
        className={`fixed inset-x-0 bottom-0 z-30 border-t backdrop-blur-xl transition-colors ${
          gelap ? 'border-slate-800 bg-slate-900/90 text-slate-300' : 'border-slate-200/80 bg-white/90 text-slate-500'
        }`}
      >
        <div className="mx-auto grid max-w-lg grid-cols-4 px-2 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-1.5">
          {[
            { id: 'beranda', label: t.beranda, Ikon: Home },
            { id: 'game', label: t.game, Ikon: Gamepad2 },
            { id: 'mabar', label: t.mabar, Ikon: Globe },
            { id: 'profil', label: t.profil, Ikon: User },
          ].map(({ id, label, Ikon }) => {
            const aktif = tabAktif === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => pindahTab(id)}
                aria-current={aktif ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-bold transition ${
                  aktif ? 'text-[#2563EB]' : 'hover:text-slate-800'
                }`}
              >
                <span className={`grid h-7 w-11 place-items-center rounded-xl transition ${aktif ? 'bg-blue-50 text-[#2563EB]' : ''}`}>
                  <Ikon className={`h-5 w-5 ${aktif ? 'stroke-[2.5]' : ''}`} />
                </span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

/* ───────────── Kartu Game Berwarna Modern (Grid 2x9 Beranda & Koleksi Game) ───────────── */
function KartuGameModern({ g, pemainCount, onPilih, tampilMeta = false }) {
  const kurang = g.bukanOffline ? false : pemainCount < g.minPemain;
  const labelInfo = g.bukanOffline
    ? `🌐 Online (${g.minPemain}–${g.maksPemain}P)`
    : kurang
      ? `Butuh ${g.minPemain}+ pemain`
      : g.maksPemain && g.maksPemain < 20
        ? `${g.minPemain}–${g.maksPemain} pemain`
        : g.maksPemain === g.minPemain
          ? `${g.minPemain} pemain`
          : `Min. ${g.minPemain} pemain`;
  return (
    <button
      type="button"
      onClick={() => !kurang && onPilih()}
      disabled={kurang}
      style={{ background: g.warna }}
      className="group relative flex aspect-[4/3] w-full flex-col justify-end overflow-hidden rounded-3xl text-left shadow-[0_10px_22px_-8px_rgba(15,23,42,0.22)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl active:scale-[0.97] disabled:opacity-45 disabled:hover:translate-y-0"
    >
      <div className="absolute inset-0">
        <VisualGame id={g.id} gambar={g.gambar} nama={g.nama} className="transition-transform duration-300 group-hover:scale-105" />
      </div>
      {/* Gradient scrim bawah agar judul putih selalu terbaca tajam */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />

      <div className="relative z-10 flex items-end justify-between gap-2 p-3 text-white">
        <div className="min-w-0">
          <span className="font-display block truncate text-sm font-extrabold leading-tight drop-shadow sm:text-base">
            {g.nama}
          </span>
          {(kurang || tampilMeta || g.bukanOffline) && (
            <span className="mt-0.5 block text-[11px] font-semibold text-white/85 tabular-nums">
              {labelInfo}
            </span>
          )}
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-white/90 transition-transform group-hover:translate-x-0.5" />
      </div>
    </button>
  );
}

/* ───────────── Pengaturan sebelum mulai: Game Screen Fokus ───────────── */
function Atur({ game, opsi, setOpsi, pemain, kembali, mulai }) {
  const { beritahu } = usePopUp();
  const n = pemain.length;
  const masalah = game.validasi?.(opsi, n) ?? (n < game.minPemain ? `Butuh minimal ${game.minPemain} pemain.` : null);
  const maksRonde = game.id === 'penyusup' ? MAKS_RONDE : Math.min(MAKS_RONDE, (game.opsi?.ronde && !Array.isArray(game.opsi.ronde)) ? (game.opsi.ronde.maks ?? MAKS_RONDE) : MAKS_RONDE);
  const sembunyiTemaAturPeran = game.id === 'penyusup' && opsi.modePeran === 'atur_peran';
  const dukungKustom = GAME_KUSTOM.has(game.id) && !sembunyiTemaAturPeran;

  const ubahKataKustom = (daftarBaru) => {
    simpanKataKustomGame(game.id, daftarBaru);
    setOpsi((prev) => ({ ...prev, kataKustom: daftarBaru }));
  };

  return (
    <div
      className="min-h-dvh w-full text-slate-900"
      style={{ background: `linear-gradient(165deg, ${game.warna} 0%, #EFF6FF 100%)` }}
    >
      <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col gap-4 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] sm:px-6">
        {/* Top bar minimalis fokus */}
        <header className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => { getar(10, 'impactLight'); putarSuara('panelTap', { volume: 0.6 }); kembali(); }}
            aria-label="Kembali ke beranda"
            className="grid h-10 w-10 place-items-center rounded-full bg-white/85 text-slate-900 shadow-sm backdrop-blur-md transition active:scale-95"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => { getar(10, 'impactLight'); putarSuara('panelTap', { volume: 0.6 }); beritahu({ gameId: game.id, gambar: game.gambar, judul: `Cara main ${game.nama}`, isi: `${game.deskripsi}\n\n📱 ${game.cara}` }); }}
            aria-label={`Cara bermain ${game.nama}`}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white/85 px-3.5 text-xs font-extrabold text-slate-900 shadow-sm backdrop-blur-md transition active:scale-95"
          >
            <HelpCircle className="h-4 w-4 text-[#2563EB]" />
            <span>Aturan</span>
          </button>
        </header>

        {/* Pratinjau & Judul Fokus */}
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="aspect-[4/3] w-48 overflow-hidden rounded-3xl border-4 border-white bg-white shadow-xl">
            <VisualGame id={game.id} gambar={game.gambar} nama={game.nama} eager paksaAnimasi klikUntukLihat />
          </div>
          <div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-950">{game.nama}</h1>
            <p className="mt-1 max-w-sm text-xs font-semibold text-slate-700 sm:text-sm">{game.deskripsi}</p>
          </div>
        </div>

        {/* Kartu Opsi Game */}
        <Kartu className="flex flex-col gap-3.5 shadow-xl">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5 text-xs font-bold text-slate-600">
            <span>👥 {n} Pemain</span>
            <span className="max-w-[65%] truncate">{pemain.map((p, i) => p.nama || `Pemain ${i + 1}`).join(', ')}</span>
          </div>

          {Object.entries(game.opsi).map(([kunci, o]) => {
            if (sembunyiTemaAturPeran && kunci === 'kategori') return null;
            if (Array.isArray(o) && (kunci === 'durasi' || kunci === 'ronde')) {
              const min = kunci === 'durasi' ? MIN_DURASI_DETIK : 1;
              const maks = kunci === 'durasi' ? MAKS_DURASI_DETIK : maksRonde;
              const nilai = Number(opsi[kunci]) || min;
              return (
                <div key={kunci} className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-sm font-extrabold text-slate-800">{LABEL_OPSI[kunci] ?? kunci}</span>
                    <span className="block text-[11px] font-medium text-slate-400">
                      {kunci === 'durasi' ? '10–180 detik' : `1–${maks} ronde`}
                    </span>
                  </div>
                  <Stepper label={LABEL_OPSI[kunci]} nilai={nilai} min={min} maks={maks} onUbah={(v) => setOpsi({ ...opsi, [kunci]: v })} />
                </div>
              );
            }
            if (Array.isArray(o)) {
              const dua = o.length === 2;
              return (
                <div key={kunci} className={dua ? 'grid grid-cols-2 gap-2' : 'flex flex-wrap items-center gap-2'}>
                  <span className={`${dua ? 'col-span-full' : 'basis-full'} text-xs font-extrabold uppercase tracking-wider text-slate-500`}>
                    {LABEL_OPSI[kunci] ?? kunci}
                  </span>
                  {o.map((v) => <Chip key={v} aktif={opsi[kunci] === v} onClick={() => setOpsi({ ...opsi, [kunci]: v })}>{tampilOpsi(kunci, v)}</Chip>)}
                </div>
              );
            }
            if (game.id === 'penyusup' && kunci === 'mrWhite' && opsi.modePeran === 'atur_peran') return null;
            const isPeran = kunci === 'penyusup' || kunci === 'mrWhite';
            const isDurasi = kunci === 'durasi' || kunci.startsWith('durasi');
            const maks = isPeran
              ? Math.min(o.maks, Math.max(1, batasMusuh(n)))
              : isDurasi
                ? Math.min(o.maks, MAKS_DURASI_DETIK)
                : kunci === 'ronde'
                  ? Math.min(o.maks, maksRonde)
                  : o.maks;
            const min = isPeran && game.id === 'penyusup' && opsi.modePeran === 'atur_peran' && kunci === 'penyusup' ? 1 : o.min;
            const label = (game.id === 'penyusup' && kunci === 'penyusup' && opsi.modePeran === 'atur_peran') ? 'Impostor' : (LABEL_OPSI[kunci] ?? kunci);
            const langkah = o.langkah ?? 1;
            const val = Math.max(min, Math.min(maks, Number(opsi[kunci] ?? o.min) || 0));
            return (
              <div key={kunci} className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-sm font-extrabold text-slate-800">{label}</span>
                  {(isDurasi || langkah > 1) && (
                    <span className="block text-[11px] font-medium text-slate-400">
                      {isDurasi ? `${min}–${maks} detik` : `Kelipatan ${langkah}`}
                    </span>
                  )}
                </div>
                <Stepper label={label} nilai={val} min={min} maks={maks} langkah={langkah} onUbah={(v) => setOpsi({ ...opsi, [kunci]: v })} />
              </div>
            );
          })}

          {game.id === 'penyusup' && opsi.modePeran === 'atur_peran' && (
            <p className="rounded-2xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
              👤 Warga: {Math.max(0, n - Math.max(1, Number(opsi.penyusup) || 1))} · 🎭 Impostor: {Math.max(1, Number(opsi.penyusup) || 1)}. Mode Atur Peranku tidak memakai kata rahasia.
            </p>
          )}
          {game.id === 'penyusup' && opsi.modePeran !== 'atur_peran' && (
            <p className="rounded-2xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
              👤 Warga: {Math.max(0, n - (opsi.penyusup || 0) - (opsi.mrWhite || 0))}. Minimal 1 Penyusup atau Mr. White aktif.
            </p>
          )}
          {dukungKustom && (
            <EditorKataKustom
              gameId={game.id}
              daftar={opsi.kataKustom || []}
              onUbah={ubahKataKustom}
            />
          )}
        </Kartu>

        {masalah && (
          <p role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-900 shadow-sm">
            ⚠️ {masalah}
          </p>
        )}

        <div className="mt-auto pt-1">
          <Tombol tanpaSuara warna="#FFFFFF" terang={false} className="w-full !text-[#2563EB] shadow-xl" disabled={Boolean(masalah)} onClick={mulai}>
            <Play className="h-5 w-5 fill-current" />
            <span>Mulai</span>
          </Tombol>
        </div>
      </main>
    </div>
  );
}
