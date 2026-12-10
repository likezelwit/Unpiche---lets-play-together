'use client';
// components/offline/games/SpeedBoatOff.jsx — Speed Boat Race versi Offline 1 HP (2–4 pemain):
// Sesuai permintaan: 4 TOMBOL TAP CEPAT di setiap sudut gadget (Kiri Atas, Kanan Atas, Kiri Bawah, Kanan Bawah).
// Makin cepat pemain menekan tombolnya, makin kencang speed boat melaju!
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, Zap } from 'lucide-react';
import { WadahLandscape } from '@/components/ui/Joystick';
import { KanvasSpeedBoat } from '@/components/game/SpeedBoat';
import { buatSimulasiSpeedBoat, TRACK_H, TRACK_W, WARNA_BOAT } from '@/engine/games/speedBoat.js';
import { getar, putarSuara } from '@/lib/efek';

const SUDUT_GADGET = [
  { key: 'tl', pos: 'left-3 top-3', label: 'P1', warna: WARNA_BOAT[0] },     // P1 Kiri Atas
  { key: 'br', pos: 'right-3 bottom-3', label: 'P2', warna: WARNA_BOAT[1] }, // P2 Kanan Bawah (diagonal saat berdua)
  { key: 'tr', pos: 'right-3 top-3', label: 'P3', warna: WARNA_BOAT[2] },    // P3 Kanan Atas
  { key: 'bl', pos: 'left-3 bottom-3', label: 'P4', warna: WARNA_BOAT[3] },  // P4 Kiri Bawah
];

export default function SpeedBoatOff({ pemain, opsi, tambah, selesai, arenaKontrol }) {
  const pemainMain = pemain.slice(0, 4);
  const putaranTarget = opsi.putaran || 3;
  const durasiMs = (opsi.durasi || 75) * 1000;

  const simRef = useRef(null);
  const selesaiRef = useRef(false);
  const [snap, setSnap] = useState(null);
  const [sisaDetik, setSisaDetik] = useState(Math.round(durasiMs / 1000));
  const [juara, setJuara] = useState(null);
  const [flashIdx, setFlashIdx] = useState(null);

  useEffect(() => {
    selesaiRef.current = false;
    const sim = buatSimulasiSpeedBoat(pemainMain, putaranTarget, (ev, id, pts) => {
      if (ev === 'boost') putarSuara('whoosh', { volume: 0.65 });
      else if (ev === 'lap') putarSuara('ding', { volume: 0.75 });
      if (pts && id) tambah(id, pts);
    });
    simRef.current = sim;
    const berakhirMs = Date.now() + durasiMs;

    const buatSnapshot = () => ({
      trackW: TRACK_W,
      trackH: TRACK_H,
      targetPutaran: putaranTarget,
      perahu: Object.values(sim.perahu).map((b) => ({
        ...b,
        boost: b.boostMs > 0 || b.laju >= 250,
      })),
    });
    setSnap(buatSnapshot());

    const iv = setInterval(() => {
      if (selesaiRef.current) return;
      const sisa = Math.max(0, berakhirMs - Date.now());
      setSisaDetik(Math.ceil(sisa / 1000));
      sim.step(40);
      setSnap(buatSnapshot());

      const finis = Object.values(sim.perahu).find((b) => b.selesaiLap);
      if (finis || sisa <= 0) {
        selesaiRef.current = true;
        clearInterval(iv);
        const top = finis || Object.values(sim.perahu).sort((a, b) => b.progresTotal - a.progresTotal || b.skor - a.skor)[0];
        setJuara(top?.nama || 'Selesai');
        putarSuara('score100', { volume: 0.85 });
        setTimeout(() => {
          selesai(top ? `🚤 Juara Speed Boat: ${top.nama}!` : '🚤 Balapan Speed Boat selesai!');
        }, 2300);
      }
    }, 40);

    return () => clearInterval(iv);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const tapSudut = (idxSudut) => {
    const p = pemainMain[idxSudut];
    if (!p || !simRef.current) return;
    if (simRef.current.ketuk(p.id, 1)) {
      getar(10, 'impactLight');
      putarSuara('panelTap1', { volume: 0.45 });
      setFlashIdx(idxSudut);
      setTimeout(() => setFlashIdx((cur) => (cur === idxSudut ? null : cur)), 85);
    }
  };

  return (
    <WadahLandscape aktif>
      {() => (
        <div className="relative h-full w-full overflow-hidden bg-sky-900 text-white">
          {snap && <KanvasSpeedBoat state={snap} />}

          {/* HUD Tengah Atas + tombol < keluar */}
          <div className="absolute left-1/2 top-2.5 z-30 flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-white/25 bg-slate-900/90 px-3.5 py-1.5 text-xs font-extrabold shadow-lg">
            {arenaKontrol?.onKeluar && (
              <button
                type="button"
                onClick={arenaKontrol.onKeluar}
                aria-label="Keluar dari game"
                className="grid h-8 w-8 place-items-center rounded-xl bg-white/15 text-white active:scale-95"
              >
                <ChevronLeft className="h-5 w-5" strokeWidth={2.75} />
              </button>
            )}
            <span>🚤 Tap Cepat! Target {putaranTarget} Lap</span>
            <span className="opacity-40">·</span>
            <span className="tabular-nums text-amber-300">⏱️ {sisaDetik}d</span>
          </div>

          {/* 4 TOMBOL TAP CEPAT DI SETIAP SUDUT GADGET */}
          {SUDUT_GADGET.map((sudut, idx) => {
            const p = pemainMain[idx];
            const perahuP = p ? snap?.perahu?.find((x) => x.id === p.id) : null;
            const aktif = Boolean(p);
            const knot = Math.round((perahuP?.laju || 0) * 0.42);
            const persen = Math.min(100, Math.round(((perahuP?.laju || 0) / 390) * 100));
            return (
              <button
                key={sudut.key}
                type="button"
                disabled={!aktif}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  tapSudut(idx);
                }}
                style={{
                  touchAction: 'none',
                  background: aktif ? sudut.warna : 'rgba(15, 23, 42, 0.55)',
                  borderColor: aktif ? '#FFFFFF' : 'rgba(255,255,255,0.2)',
                }}
                className={`absolute ${sudut.pos} z-20 flex h-24 w-36 select-none flex-col items-center justify-center gap-1 rounded-3xl border-[3px] p-2.5 text-white shadow-xl transition-transform sm:h-28 sm:w-44 ${
                  !aktif ? 'pointer-events-none opacity-40' : flashIdx === idx ? 'scale-90 brightness-110' : 'active:scale-90'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Zap className="h-5 w-5 fill-current" />
                  <span className="font-display text-sm font-black tracking-wide sm:text-base">
                    {aktif ? `TAP P${idx + 1}!` : 'KOSONG'}
                  </span>
                </div>
                {aktif ? (
                  <>
                    <span className="max-w-full truncate text-[11px] font-extrabold text-white/95">
                      {p.nama || sudut.label} · L{perahuP?.lap || 1} ({knot} kn)
                    </span>
                    <div className="h-1.5 w-4/5 overflow-hidden rounded-full bg-black/30">
                      <div className="h-full rounded-full bg-white transition-all duration-75" style={{ width: `${Math.max(8, persen)}%` }} />
                    </div>
                  </>
                ) : (
                  <span className="text-[10px] font-bold text-white/70">Sudut {idx + 1}</span>
                )}
              </button>
            );
          })}

          {juara && (
            <div className="absolute inset-0 z-40 grid place-items-center bg-slate-950/80">
              <div className="anim-pop rounded-3xl border border-white/20 bg-slate-900 px-8 py-6 text-center shadow-2xl">
                <p className="text-4xl">🏆</p>
                <p className="mt-2 font-display text-2xl font-extrabold text-amber-300">Juara: {juara}!</p>
              </div>
            </div>
          )}
        </div>
      )}
    </WadahLandscape>
  );
}
