'use client';
// components/game/GambarCepat.jsx — Gambar Cepat! (Online):
// Saat mulai menggambar langsung Full Screen & Landscape.
// Bar atas: Kata (KIRI) · Submit/Kirim (TENGAH, terkunci s/d setengah waktu) · Waktu (KANAN).
// Fase nilai: tiap karya dinilai 0–5 bintang selama 10 dtk; gambar sendiri bar bintang otomatis hilang.
import { useEffect, useRef, useState } from 'react';
import { Lock, Send, Clock } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, BarWaktu, Kartu, Pesan, Detik } from '@/components/ui';
import { useSisaMs } from '@/hooks/useSisaMs';
import KanvasGambar, { KanvasTampil, strokesKeDataUrl } from '@/components/gambar/KanvasGambar';
import { putarSuara } from '@/lib/efek';
import { perbaruiNilaiMemory, simpanFotoMemory } from '@/lib/memories';

export default function GambarCepat({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const [lokalStrokes, setLokalStrokes] = useState([]);
  const [isPortrait, setIsPortrait] = useState(false);
  const strokesRef = useRef([]);
  const lastSyncedJsonRef = useRef('[]');
  const sesiIdRef = useRef('');
  strokesRef.current = lokalStrokes;

  const kunciSisaMs = useSisaMs(s.kunciMs ?? 0, s._n);
  const terkunci = kunciSisaMs > 0;

  useEffect(() => {
    const cek = () => setIsPortrait(window.innerHeight > window.innerWidth);
    cek();
    window.addEventListener('resize', cek);
    return () => window.removeEventListener('resize', cek);
  }, []);

  // Masuk layar penuh & kunci landscape otomatis saat fase menggambar dimulai
  useEffect(() => {
    if (s.fase !== 'gambar' || s.penonton) return;
    try {
      document.documentElement.requestFullscreen?.().catch?.(() => {});
      screen.orientation?.lock?.('landscape').catch?.(() => {});
    } catch {}
    return () => {
      try {
        if (document.fullscreenElement) document.exitFullscreen?.().catch?.(() => {});
        screen.orientation?.unlock?.();
      } catch {}
    };
  }, [s.fase, s.penonton]);

  const kirimSyncJikaBerubah = (targetStrokes) => {
    const json = JSON.stringify(targetStrokes);
    if (json === lastSyncedJsonRef.current) return;
    lastSyncedJsonRef.current = json;
    aksi('sync_gambar', { strokes: targetStrokes });
  };

  // Sinkronkan kanvas secara berkala (hanya bila ada perubahan) agar hemat kuota & tetap cepat di sinyal lambat
  useEffect(() => {
    if (s.fase !== 'gambar' || s.penonton || s.sayaKirim) return;
    const t = setInterval(() => {
      if (strokesRef.current.length > 0) {
        kirimSyncJikaBerubah(strokesRef.current);
      }
    }, 2500);
    return () => clearInterval(t);
  }, [s.fase, s.penonton, s.sayaKirim, aksi]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (s.fase === 'gambar') {
      sesiIdRef.current = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      lastSyncedJsonRef.current = '[]';
      putarSuara('startTimer', { volume: 0.75 });
    } else if (s.fase === 'nilai') {
      if (!sesiIdRef.current) {
        sesiIdRef.current = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      }
      putarSuara('clockChime', { volume: 0.65 });
    } else if (s.fase === 'selesai') {
      const top = (s.rekap || []).reduce((m, r) => Math.max(m, Number(r?.rata) || 0), 0);
      if (top >= 4.8) putarSuara('score100', { volume: 0.9 });
      else if (top >= 4.2) putarSuara('score95', { volume: 0.85 });
      else putarSuara('ding', { volume: 0.8 });
    }
  }, [s.fase, s.urutanKe]); // eslint-disable-line react-hooks/exhaustive-deps

  // Simpan gambar tiap pemain ke Card Memories saat fase penilaian & perbarui rating bintangnya saat selesai
  useEffect(() => {
    if (s.fase === 'nilai' && s.targetId && Array.isArray(s.targetStrokes) && s.targetStrokes.length > 0) {
      if (!sesiIdRef.current) {
        sesiIdRef.current = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      }
      const foto = strokesKeDataUrl(s.targetStrokes);
      if (foto) {
        simpanFotoMemory({
          id: `gc_${sesiIdRef.current}_${s.targetId}`,
          gameId: 'gambar_cepat',
          gameNama: meta?.nama || 'Gambar Cepat!',
          pemainNama: s.targetNama || 'Pemain',
          avatar: '🎨',
          target: s.kata ? `Kata: ${s.kata}` : '',
          foto,
          mode: 'online',
        });
      }
    }
  }, [s.fase, s.urutanKe, s.targetId, s.targetNama, s.targetStrokes, s.kata, meta?.nama]);

  useEffect(() => {
    if (s.fase !== 'selesai' || !sesiIdRef.current) return;
    if (idPemain && strokesRef.current.length > 0) {
      const fotoSendiri = strokesKeDataUrl(strokesRef.current);
      if (fotoSendiri) {
        const rekapSendiri = (s.rekap || []).find((r) => r.id === idPemain);
        simpanFotoMemory({
          id: `gc_${sesiIdRef.current}_${idPemain}`,
          gameId: 'gambar_cepat',
          gameNama: meta?.nama || 'Gambar Cepat!',
          pemainNama: rekapSendiri?.nama || 'Kamu',
          avatar: '🎨',
          target: s.kata ? `Kata: ${s.kata}` : '',
          foto: fotoSendiri,
          nilai: rekapSendiri ? `⭐ ${rekapSendiri.rata}/5` : null,
          mode: 'online',
        });
      }
    }
    if (Array.isArray(s.rekap)) {
      s.rekap.forEach((r) => {
        perbaruiNilaiMemory(`gc_${sesiIdRef.current}_${r.id}`, `⭐ ${r.rata}/5`);
      });
    }
  }, [s.fase, s.rekap, s.kata, idPemain, meta?.nama]);

  const kirimGambar = () => {
    if (terkunci || s.sayaKirim || s.penonton) return;
    putarSuara('takeClose', { volume: 0.8 });
    lastSyncedJsonRef.current = JSON.stringify(strokesRef.current);
    aksi('kirim', { strokes: strokesRef.current });
  };

  if (s.fase === 'selesai') {
    const daftar = s.rekap || [];
    return (
      <Layar warna={meta.warna}>
        <Pesan emoji="⚡" judul="Penilaian Selesai!" isi={`Kata: "${s.kata}"`} />
        <Kartu className="flex flex-col gap-2">
          <p className="text-sm font-black">⭐ Peringkat Karya Terbaik</p>
          {daftar
            .slice()
            .sort((a, b) => b.rata - a.rata)
            .map((r, i) => (
              <div key={r.id} className="flex items-center justify-between rounded-xl border-2 border-[#1A1033] bg-[#FFF8E7] px-3 py-2 text-sm font-black">
                <span>{i + 1}. {r.nama}</span>
                <span className="tabular-nums">⭐ {r.rata}/5</span>
              </div>
            ))}
        </Kartu>
      </Layar>
    );
  }

  // ───────────── FASE NILAI (10 detik per gambar, 0–5 bintang, karya sendiri bar bintang hilang) ─────────────
  if (s.fase === 'nilai') {
    return (
      <Layar warna={meta.warna}>
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full border-2 border-[#1A1033] bg-white px-3 py-1 text-xs font-black tabular-nums">
            Karya {s.urutanKe}/{s.totalGambar}
          </span>
          <span className="rounded-full border-2 border-[#1A1033] bg-[#FFE14D] px-3 py-1 text-xs font-black">
            Kata: {s.kata}
          </span>
        </div>

        <Kartu className="flex flex-col gap-2 !p-3">
          <div className="flex items-center justify-between">
            <p className="text-lg font-black">🎨 Karya {s.targetNama}</p>
            <span className="text-xs font-bold tabular-nums opacity-70">{s.sudahNilai}/{s.totalPenilai} menilai</span>
          </div>
          <KanvasTampil strokes={s.targetStrokes} className="aspect-[16/10] w-full" />
        </Kartu>

        <BarWaktu sisaMs={s.sisaMs} totalMs={10000} versi={s._n} />

        {/* Gambar sendiri tidak bisa dinilai sendiri → bar bintang otomatis hilang! */}
        {s.targetPemilik ? (
          <Kartu className="bg-[#FFE14D] text-center">
            <p className="text-base font-black">🖌️ Ini gambar buatanmu sendiri!</p>
            <p className="text-xs font-bold opacity-80">Teman-teman sedang memberi bintang untuk karyamu.</p>
          </Kartu>
        ) : s.penonton ? (
          <Kartu className="text-center text-sm font-black">👁️ Mode menonton</Kartu>
        ) : (
          <Kartu className="flex flex-col gap-2 text-center">
            <p className="text-sm font-black">Beri bintang untuk karya {s.targetNama} (0–5 ⭐)</p>
            <div className="grid grid-cols-6 gap-1.5">
              {[0, 1, 2, 3, 4, 5].map((b) => {
                const aktif = s.suaraSaya === b;
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => {
                      putarSuara('selectBlobby', { volume: 0.7, rate: 0.9 + b * 0.05 });
                      aksi('nilai', { bintang: b });
                    }}
                    className={`flex min-h-[52px] flex-col items-center justify-center rounded-xl border-4 border-[#1A1033] text-sm font-black transition active:translate-y-[2px] ${
                      aktif ? 'bg-[#FFE14D] shadow-[3px_3px_0_#1A1033]' : 'bg-white'
                    }`}
                  >
                    <span className="text-base">{b === 0 ? '🚫' : '⭐'}</span>
                    <span>{b}</span>
                  </button>
                );
              })}
            </div>
            {s.suaraSaya !== null && (
              <p className="text-xs font-black text-[#15803D]">✅ Kamu memberi {s.suaraSaya} bintang!</p>
            )}
          </Kartu>
        )}
      </Layar>
    );
  }

  // ───────────── FASE MENGGAMBAR: LANGSUNG FULLSCREEN & LANDSCAPE ─────────────
  const rotasi = isPortrait;
  const studio = (
    <div className="flex h-full w-full flex-col gap-2 bg-[#FF8A65] py-2 pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] text-[#1A1033]">
      {/* Bar Atas: KATA (kiri) · SUBMIT/KIRIM (tengah, terkunci s/d separuh waktu) · WAKTU (kanan) */}
      <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-2xl border-4 border-[#1A1033] bg-[#FFF8E7] px-3 py-1.5 shadow-[3px_3px_0_#1A1033]">
        {/* KIRI: Kata yang harus digambar */}
        <div className="min-w-0 text-left">
          <span className="block text-[10px] font-black uppercase leading-none opacity-65">Kata</span>
          <p className="mt-0.5 truncate text-sm font-black leading-tight text-[#5B2EFF] sm:text-base">{s.kata}</p>
        </div>

        {/* TENGAH: Submit / Kirim */}
        <div className="flex justify-center">
          {s.penonton ? (
            <span className="whitespace-nowrap rounded-xl border-2 border-[#1A1033] bg-[#FFE14D] px-3 py-1 text-xs font-black">👁️ Menonton</span>
          ) : s.sayaKirim ? (
            <span className="whitespace-nowrap rounded-xl border-2 border-[#1A1033] bg-[#2EE6A6] px-3 py-1.5 text-xs font-black tabular-nums">
              ✅ Terkirim ({s.sudahKirim?.length ?? 0})
            </span>
          ) : (
            <button
              type="button"
              disabled={terkunci}
              onClick={kirimGambar}
              className={`inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border-2 border-[#1A1033] px-3.5 text-xs font-black shadow-[2px_2px_0_#1A1033] transition active:translate-y-[1px] sm:text-sm ${
                terkunci
                  ? 'cursor-not-allowed bg-slate-200 text-slate-600 opacity-85 shadow-none'
                  : 'bg-[#2EE6A6] text-[#1A1033]'
              }`}
            >
              {terkunci ? <Lock className="h-3.5 w-3.5 shrink-0" /> : <Send className="h-3.5 w-3.5 shrink-0" />}
              <span className="tabular-nums">{terkunci ? `Kirim (${Math.ceil(kunciSisaMs / 1000)}d)` : 'Submit / Kirim'}</span>
            </button>
          )}
        </div>

        {/* KANAN: Waktu */}
        <div className="flex flex-col items-end text-right">
          <span className="text-[10px] font-black uppercase leading-none opacity-65">Waktu</span>
          <span className="mt-0.5 inline-flex items-center gap-1 whitespace-nowrap rounded-lg border-2 border-[#1A1033] bg-[#FFE14D] px-2.5 py-0.5 text-xs font-black tabular-nums sm:text-sm">
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <Detik sisaMs={s.sisaMs} versi={s._n} />d
          </span>
        </div>
      </div>

      {/* Kanvas + Alat di SISI KIRI */}
      {s.sayaKirim ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-2xl border-4 border-[#1A1033] bg-white p-4 text-center shadow-[4px_4px_0_#1A1033]">
          <p className="text-2xl font-black text-[#15803D]">🎉 Gambarmu sudah terkirim!</p>
          <p className="text-sm font-bold opacity-75">Menunggu teman lain selesai menggambar sebelum sesi penilaian bintang.</p>
          <KanvasTampil strokes={lokalStrokes} className="aspect-[16/10] max-h-[60%] w-auto" />
        </div>
      ) : (
        <KanvasGambar
          strokes={lokalStrokes}
          onStrokesChange={setLokalStrokes}
          onStrokeEnd={() => kirimSyncJikaBerubah(strokesRef.current)}
          onUndo={() => {
            const next = strokesRef.current.slice(0, -1);
            setLokalStrokes(next);
            kirimSyncJikaBerubah(next);
          }}
          onBersih={() => {
            setLokalStrokes([]);
            kirimSyncJikaBerubah([]);
          }}
          rotasiLandscape={rotasi}
          penuh
        />
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-[105] overflow-hidden bg-[#1A1033]">
      {rotasi ? (
        <div
          style={{
            width: '100dvh',
            height: '100dvw',
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%) rotate(90deg)',
          }}
        >
          {studio}
        </div>
      ) : (
        <div className="h-dvh w-screen">{studio}</div>
      )}
    </div>
  );
}
