'use client';
// components/game/DynamicScoreboard.jsx — Papan skor dinamis real-time dari Firebase Realtime Database.
import { useEffect, useMemo, useRef, useState } from 'react';
import { onValue, ref } from 'firebase/database';
import { Crown, Eye, Mic, Trophy, WifiOff, X } from 'lucide-react';
import { ambilFirebase } from '@/lib/firebase';
import { usePermainan } from '@/context/PermainanContext';
import { putarSuara } from '@/lib/efek';

export function DynamicScoreboard({ ringkas = true, bicaraMap = {} }) {
  const { room, gameState: s, idPemain } = usePermainan();
  const kode = room?.kode || null;

  const [fbSkor, setFbSkor] = useState({});
  const [fbPoinLobby, setFbPoinLobby] = useState({});
  const [deltaMap, setDeltaMap] = useState({}); // { idPemain: +angka }
  const [bukaPanel, setBukaPanel] = useState(false);

  const prevSkorRef = useRef({});
  const timerDeltaRef = useRef({});

  // Langganan langsung ke Firebase Realtime Database untuk skor sesi & poin kumulatif
  useEffect(() => {
    if (!kode) {
      setFbSkor({});
      setFbPoinLobby({});
      return;
    }
    let db;
    try {
      db = ambilFirebase().db;
    } catch {
      return;
    }
    if (!db) return;

    const unsubSkor = onValue(
      ref(db, `rooms/${kode}/skor`),
      (snap) => {
        const val = snap.val();
        setFbSkor(val && typeof val === 'object' ? val : {});
      },
      () => {}
    );

    const unsubLobby = onValue(
      ref(db, `rooms/${kode}/meta/poinLobby`),
      (snap) => {
        const raw = snap.val();
        if (!raw) return setFbPoinLobby({});
        if (typeof raw === 'string') {
          try {
            const parsed = JSON.parse(raw);
            setFbPoinLobby(parsed && typeof parsed === 'object' ? parsed : {});
          } catch {}
        } else if (typeof raw === 'object') {
          setFbPoinLobby(raw);
        }
      },
      () => {}
    );

    return () => {
      unsubSkor();
      unsubLobby();
    };
  }, [kode]);

  // Gabungkan data pemain + skor real-time dari Firebase & gameState
  const daftar = useMemo(() => {
    const sumberPemain = (s?.papanSkor && s.papanSkor.length > 0)
      ? s.papanSkor
      : (room?.pemain || []);

    return sumberPemain
      .filter((p) => !p.penonton)
      .map((p) => {
        const skorFb = fbSkor[p.id];
        const skorSekarang = typeof skorFb === 'number' ? skorFb : (Number(p.skor) || 0);
        const totalRoom = Number(fbPoinLobby[p.id] ?? room?.poinLobby?.[p.id] ?? 0) + skorSekarang;
        const dariRoom = room?.pemain?.find((rp) => rp.id === p.id);
        return {
          id: p.id,
          nama: p.nama || dariRoom?.nama || 'Pemain',
          avatar: p.avatar || dariRoom?.avatar || '😎',
          terhubung: p.terhubung ?? dariRoom?.terhubung ?? true,
          skor: skorSekarang,
          totalRoom,
        };
      })
      .sort((a, b) => b.skor - a.skor || b.totalRoom - a.totalRoom || a.nama.localeCompare(b.nama));
  }, [s?.papanSkor, room?.pemain, room?.poinLobby, fbSkor, fbPoinLobby]);

  // Deteksi kenaikan skor real-time untuk animasi delta (+N)
  useEffect(() => {
    const timerMap = timerDeltaRef.current;
    const perubahan = {};
    let adaBaru = false;

    daftar.forEach((p) => {
      const lama = prevSkorRef.current[p.id];
      if (typeof lama === 'number' && p.skor > lama) {
        const diff = p.skor - lama;
        perubahan[p.id] = diff;
        adaBaru = true;
        clearTimeout(timerMap[p.id]);
        timerMap[p.id] = setTimeout(() => {
          setDeltaMap((prev) => {
            const salin = { ...prev };
            delete salin[p.id];
            return salin;
          });
        }, 1800);
      }
      prevSkorRef.current[p.id] = p.skor;
    });

    if (adaBaru) {
      setDeltaMap((prev) => ({ ...prev, ...perubahan }));
    }
  }, [daftar]);

  useEffect(() => {
    const timerMap = timerDeltaRef.current;
    return () => {
      Object.values(timerMap).forEach((t) => clearTimeout(t));
    };
  }, []);

  const skorTertinggi = daftar[0]?.skor || 0;

  if (!ringkas) {
    return (
      <section aria-label="Papan Skor Langsung" className="rounded-2xl border-4 border-[#1A1033] bg-white p-3.5 text-[#1A1033] shadow-[5px_5px_0_#1A1033]">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h3 className="inline-flex items-center gap-1.5 text-sm font-black uppercase tracking-wide">
            <Trophy className="h-4 w-4 text-[#F59E0B]" />
            <span>Papan Skor Live</span>
          </h3>
          {kode && (
            <span className="rounded-full border-2 border-[#1A1033] bg-[#FFE14D] px-2.5 py-0.5 text-[11px] font-black">
              Room {kode}
            </span>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          {daftar.map((p, idx) => {
            const bicara = Boolean(p.terhubung && bicaraMap[p.id]);
            const unggul = skorTertinggi > 0 && p.skor === skorTertinggi;
            const delta = deltaMap[p.id];
            return (
              <div
                key={p.id}
                className={`flex items-center justify-between gap-2 rounded-xl border-2 border-[#1A1033] px-3 py-2 transition ${
                  p.id === idPemain ? 'bg-[#FFF8E7] ring-2 ring-[#5B2EFF]' : 'bg-white'
                } ${!p.terhubung ? 'opacity-50' : ''}`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg border-2 border-[#1A1033] text-xs font-black tabular-nums ${unggul ? 'bg-[#FFE14D]' : 'bg-[#FFF8E7]'}`}>
                    {unggul ? <Crown className="h-3.5 w-3.5" /> : idx + 1}
                  </span>
                  <span className="text-lg">{p.avatar}</span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-black">
                      {p.nama}{p.id === idPemain ? ' (kamu)' : ''}
                    </p>
                    <p className="text-[11px] font-bold opacity-65 tabular-nums">
                      Total room: {p.totalRoom} pts
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {bicara && <Mic className="h-3.5 w-3.5 text-[#16A34A]" />}
                  {!p.terhubung && <WifiOff className="h-3.5 w-3.5 text-[#DC2626]" />}
                  {delta > 0 && (
                    <span className="anim-pop rounded-full border-2 border-[#1A1033] bg-[#2EE6A6] px-1.5 py-0.5 text-[10px] font-black text-[#1A1033]">
                      +{delta}
                    </span>
                  )}
                  <span className="rounded-xl border-2 border-[#1A1033] bg-[#1A1033] px-2.5 py-1 text-xs font-black tabular-nums text-white">
                    {p.skor}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <>
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5" aria-label="Papan skor langsung">
          {s?.penonton && (
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-2 border-[#1A1033] bg-[#FFE14D] px-2 py-0.5 text-[11px] font-black">
              <Eye className="h-3 w-3" />
              Pengamat
            </span>
          )}
          {s?.campur && (
            <span className="shrink-0 whitespace-nowrap rounded-full border-2 border-[#1A1033] bg-white px-2 py-0.5 text-[11px] font-black tabular-nums">
              🎲 {s.campur.ke}/{s.campur.dari}
            </span>
          )}
          {daftar.map((p, idx) => {
            const bicara = Boolean(p.terhubung && bicaraMap[p.id]);
            const unggul = idx === 0 && skorTertinggi > 0;
            const delta = deltaMap[p.id];
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => { putarSuara('panelTap1', { volume: 0.55 }); setBukaPanel(true); }}
                className={`relative inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-2 border-[#1A1033] px-2 py-0.5 text-xs font-black tabular-nums transition ${
                  p.id === idPemain ? 'bg-[#1A1033] text-white' : unggul ? 'bg-[#FFE14D] text-[#1A1033]' : 'bg-white text-[#1A1033]'
                } ${bicara ? 'ring-2 ring-[#16A34A]' : ''} ${p.terhubung ? '' : 'opacity-45'}`}
              >
                {unggul && <Crown className="h-3 w-3 shrink-0" />}
                {bicara && <Mic className="h-3 w-3 shrink-0 text-[#2EE6A6]" />}
                <span>{p.avatar} {p.nama} {p.skor}</span>
                {delta > 0 && (
                  <span className="anim-pop ml-0.5 rounded-full bg-[#2EE6A6] px-1 text-[10px] font-black text-[#1A1033]">
                    +{delta}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => { putarSuara('cassetteOpen', { volume: 0.65 }); setBukaPanel(true); }}
          aria-label="Buka papan skor live"
          title="Papan Skor Live"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-[#1A1033] bg-[#FFE14D] text-[#1A1033] shadow-[2px_2px_0_#1A1033] active:translate-y-[1px]"
        >
          <Trophy className="h-4 w-4" />
        </button>
      </div>

      {bukaPanel && (
        <div
          className="fixed inset-0 z-[99] flex items-end justify-center bg-[#1A1033]/75 p-3 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Papan Skor Live"
          onClick={() => setBukaPanel(false)}
        >
          <div
            className="anim-pop flex w-full max-w-md flex-col gap-3 rounded-3xl border-4 border-[#1A1033] bg-[#FFF8E7] p-4 text-[#1A1033] shadow-[6px_6px_0_#1A1033]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-[#F59E0B]" />
                <div>
                  <h3 className="text-lg font-black leading-tight">Papan Skor Live</h3>
                  <p className="text-[11px] font-bold opacity-70">Pembaruan real-time langsung dari Firebase</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setBukaPanel(false); }}
                aria-label="Tutup papan skor"
                className="grid h-9 w-9 place-items-center rounded-xl border-2 border-[#1A1033] bg-[#FF5CA8] text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[55dvh] overflow-y-auto">
              <DynamicScoreboard ringkas={false} bicaraMap={bicaraMap} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default DynamicScoreboard;
