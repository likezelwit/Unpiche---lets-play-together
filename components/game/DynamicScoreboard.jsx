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
      <section aria-label="Papan Skor Langsung" className="rounded-3xl border border-slate-200 bg-white p-4 text-slate-900 shadow-sm">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h3 className="font-display inline-flex items-center gap-1.5 text-sm font-extrabold uppercase tracking-wide">
            <Trophy className="h-4 w-4 text-amber-500" />
            <span>Papan Skor Live</span>
          </h3>
          {kode && (
            <span className="rounded-lg bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-900">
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
                className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2 transition ${
                  p.id === idPemain ? 'border-blue-200 bg-blue-50' : 'border-slate-100 bg-slate-50'
                } ${!p.terhubung ? 'opacity-50' : ''}`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg text-xs font-extrabold tabular-nums ${unggul ? 'bg-amber-400 text-slate-950' : 'bg-white text-slate-700'}`}>
                    {unggul ? <Crown className="h-3.5 w-3.5" /> : idx + 1}
                  </span>
                  <span className="text-lg">{p.avatar}</span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold">
                      {p.nama}{p.id === idPemain ? ' (kamu)' : ''}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-400 tabular-nums">
                      Total room: {p.totalRoom} pts
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {bicara && <Mic className="h-3.5 w-3.5 text-emerald-500" />}
                  {!p.terhubung && <WifiOff className="h-3.5 w-3.5 text-rose-500" />}
                  {delta > 0 && (
                    <span className="anim-pop rounded-lg bg-emerald-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                      +{delta}
                    </span>
                  )}
                  <span className="rounded-xl bg-slate-900 px-2.5 py-1 text-xs font-extrabold tabular-nums text-white">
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
        <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto" aria-label="Papan skor langsung">
          {s?.penonton && (
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-amber-100 px-2 py-1 text-[11px] font-extrabold text-amber-900">
              <Eye className="h-3 w-3" />
              Pengamat
            </span>
          )}
          {s?.campur && (
            <span className="shrink-0 whitespace-nowrap rounded-xl bg-slate-100 px-2 py-1 text-[11px] font-extrabold tabular-nums text-slate-700">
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
                className={`relative inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl px-2.5 py-1 text-xs font-extrabold tabular-nums transition ${
                  p.id === idPemain ? 'bg-[#2563EB] text-white' : unggul ? 'bg-amber-100 text-amber-950' : 'bg-slate-100 text-slate-800'
                } ${bicara ? 'ring-2 ring-emerald-500' : ''} ${p.terhubung ? '' : 'opacity-45'}`}
              >
                {unggul && <Crown className="h-3 w-3 shrink-0" />}
                {bicara && <Mic className="h-3 w-3 shrink-0 text-emerald-500" />}
                <span>{p.avatar} {p.nama} {p.skor}</span>
                {delta > 0 && (
                  <span className="anim-pop ml-0.5 rounded-md bg-emerald-500 px-1 text-[10px] font-extrabold text-white">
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
          className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-amber-400 text-slate-950 shadow-sm active:scale-95"
        >
          <Trophy className="h-4 w-4" />
        </button>
      </div>

      {bukaPanel && (
        <div
          className="fixed inset-0 z-[99] flex items-end justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Papan Skor Live"
          onClick={() => setBukaPanel(false)}
        >
          <div
            className="anim-pop flex w-full max-w-md flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-4 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-amber-500" />
                <div>
                  <h3 className="font-display text-lg font-extrabold leading-tight">Papan Skor Live</h3>
                  <p className="text-[11px] font-semibold text-slate-500">Pembaruan skor langsung secara real-time</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { putarSuara('cassetteClose', { volume: 0.65 }); setBukaPanel(false); }}
                aria-label="Tutup papan skor"
                className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-rose-500 hover:text-white"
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
