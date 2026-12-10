'use client';
// components/game/SpeedBoat.jsx — Speed Boat Race (Online 2–4 pemain):
// Cara main: Tekan / Tap tombol GAS secepat mungkin — makin cepat ditekan makin kencang speed boat melaju!
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, Gauge, Zap } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Detik } from '@/components/ui';
import { WadahLandscape } from '@/components/ui/Joystick';
import { BOOST_PADS, GERBANG_LIST, PULAU_LIST, TRACK_H, TRACK_W } from '@/engine/games/speedBoat.js';
import { getar, putarSuara } from '@/lib/efek';

export function KanvasSpeedBoat({ state, fokusId = null }) {
  const canvasRef = useRef(null);
  const interpRef = useRef({});
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    let raf;
    let waveT = 0;

    const gambar = () => {
      waveT += 0.05;
      const canvas = canvasRef.current;
      const st = stateRef.current;
      if (canvas && st) {
        const ctx = canvas.getContext('2d');
        const tw = st.trackW || TRACK_W;
        const th = st.trackH || TRACK_H;

        // Laut biru tropis
        const grad = ctx.createLinearGradient(0, 0, tw, th);
        grad.addColorStop(0, '#0284C7');
        grad.addColorStop(0.5, '#0EA5E9');
        grad.addColorStop(1, '#0369A1');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, tw, th);

        // Gelombang air lembut
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 2;
        for (let y = 40; y < th; y += 56) {
          ctx.beginPath();
          for (let x = 0; x <= tw; x += 40) {
            const wy = y + Math.sin(x * 0.02 + waveT + y) * 6;
            if (x === 0) ctx.moveTo(x, wy);
            else ctx.lineTo(x, wy);
          }
          ctx.stroke();
        }

        // Batas lintasan
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 6;
        ctx.strokeRect(14, 14, tw - 28, th - 28);

        // Pad turbo air
        for (const pad of BOOST_PADS) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(pad.x, pad.y, pad.r + Math.sin(waveT * 2) * 3, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#FDE047';
          ctx.stroke();
          ctx.font = 'bold 20px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText('⚡', pad.x, pad.y);
          ctx.restore();
        }

        // Gerbang pelampung
        const sayaObj = (st.perahu || []).find((p) => p.id === fokusId);
        GERBANG_LIST.forEach((g, idx) => {
          const adalahTargetSaya = sayaObj ? sayaObj.gateBerikut === idx : false;
          ctx.save();
          ctx.beginPath();
          ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
          ctx.strokeStyle = adalahTargetSaya ? '#FACC15' : idx === 0 ? '#FFFFFF' : 'rgba(255,255,255,0.45)';
          ctx.lineWidth = adalahTargetSaya ? 5 : 2.5;
          ctx.setLineDash(adalahTargetSaya ? [] : [8, 6]);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = adalahTargetSaya ? '#FACC15' : 'rgba(15,23,42,0.55)';
          ctx.beginPath();
          ctx.arc(g.x, g.y, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = adalahTargetSaya ? '#0F172A' : '#FFFFFF';
          ctx.fillText(String(idx + 1), g.x, g.y);
          ctx.restore();
        });

        // Pulau & batu karang
        for (const pl of PULAU_LIST) {
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(pl.x, pl.y, pl.rx + 10, pl.ry + 10, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#FDE68A';
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(pl.x, pl.y, pl.rx - 8, pl.ry - 8, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#22C55E';
          ctx.fill();
          ctx.strokeStyle = '#15803D';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.restore();
        }

        // Speed boat pemain
        for (const b of st.perahu || []) {
          const cur = interpRef.current[b.id];
          if (!cur) {
            interpRef.current[b.id] = { x: b.x, y: b.y, sudut: b.sudut || 0 };
          } else {
            cur.x += (b.x - cur.x) * 0.36;
            cur.y += (b.y - cur.y) * 0.36;
            cur.sudut = b.sudut ?? cur.sudut;
          }
          const ip = interpRef.current[b.id];
          const isSaya = b.id === fokusId;

          ctx.save();
          ctx.translate(ip.x, ip.y);
          ctx.rotate(ip.sudut);

          // Buih air belakang mengikuti kecepatan
          const ekor = Math.min(48, 12 + Math.round((b.laju || 0) * 0.1));
          ctx.beginPath();
          ctx.moveTo(-16, -6);
          ctx.lineTo(-18 - ekor, -13);
          ctx.lineTo(-18 - ekor, 13);
          ctx.lineTo(-16, 6);
          ctx.fillStyle = b.boost ? 'rgba(250,204,21,0.82)' : 'rgba(255,255,255,0.55)';
          ctx.fill();

          // Lambung kapal runcing
          ctx.beginPath();
          ctx.moveTo(22, 0);
          ctx.lineTo(-12, -13);
          ctx.lineTo(-18, -9);
          ctx.lineTo(-18, 9);
          ctx.lineTo(-12, 13);
          ctx.closePath();
          ctx.fillStyle = b.warna || '#EF4444';
          ctx.fill();
          ctx.lineWidth = isSaya ? 3 : 2;
          ctx.strokeStyle = isSaya ? '#FFFFFF' : '#0F172A';
          ctx.stroke();

          // Kokpit kaca
          ctx.beginPath();
          ctx.ellipse(2, 0, 8, 5, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#0F172A';
          ctx.fill();
          ctx.restore();

          // Label nama + lap
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = isSaya ? '#FEF08A' : '#FFFFFF';
          ctx.fillText(`${b.nama} (L${b.lap})`, ip.x, ip.y - 22);
        }
      }
      raf = requestAnimationFrame(gambar);
    };

    raf = requestAnimationFrame(gambar);
    return () => cancelAnimationFrame(raf);
  }, [fokusId]);

  return (
    <canvas
      ref={canvasRef}
      width={TRACK_W}
      height={TRACK_H}
      className="h-full w-full object-contain"
    />
  );
}

export default function SpeedBoat({ s, arenaKontrol }) {
  const { aksi, idPemain } = usePermainan();
  const [ditekan, setDitekan] = useState(false);
  const saya = s.saya;

  useEffect(() => {
    if (s.fase === 'main') putarSuara('startTimer', { volume: 0.7 });
    else if (s.fase === 'selesai') putarSuara('score95', { volume: 0.85 });
  }, [s.fase]);

  const tekanKayuh = () => {
    if (s.fase !== 'main' || s.penonton) return;
    setDitekan(true);
    setTimeout(() => setDitekan(false), 90);
    getar(12, 'impactLight');
    putarSuara('panelTap1', { volume: 0.45 });
    aksi('tap', {});
  };

  // Dukungan keyboard Spasi / Enter / Panah Atas untuk tap cepat di desktop
  useEffect(() => {
    const onDown = (e) => {
      if (e.repeat) return;
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        e.preventDefault();
        tekanKayuh();
      }
    };
    window.addEventListener('keydown', onDown);
    return () => window.removeEventListener('keydown', onDown);
  });

  const knot = Math.round((saya?.laju || 0) * 0.42);
  const persen = Math.min(100, Math.round(((saya?.laju || 0) / 390) * 100));

  return (
    <WadahLandscape aktif>
      {() => (
        <div className="relative h-full w-full overflow-hidden bg-sky-900 text-white">
          <KanvasSpeedBoat state={s} fokusId={idPemain} />

          {arenaKontrol?.onKeluar && (
            <button
              type="button"
              onClick={arenaKontrol.onKeluar}
              aria-label="Keluar dari game"
              className="absolute left-3 top-2.5 z-30 grid h-11 w-11 place-items-center rounded-2xl border border-white/25 bg-slate-900/80 text-white shadow-lg active:scale-95"
            >
              <ChevronLeft className="h-6 w-6" strokeWidth={2.75} />
            </button>
          )}

          {/* HUD Balap Atas */}
          <div className="pointer-events-none fixed left-1/2 top-2.5 z-20 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-white/20 bg-slate-900/85 px-4 py-1.5 text-xs font-extrabold shadow-lg">
            <span>🚤 Lap {saya?.lap || 1}/{s.targetPutaran || 3}</span>
            <span className="opacity-40">·</span>
            <span className="text-sky-300">Gerbang {(saya?.gateBerikut ?? 0) + 1}/6</span>
            <span className="opacity-40">·</span>
            <span className="tabular-nums text-amber-300">
              ⏱️ <Detik sisaMs={s.sisaMs} versi={s._n} />d
            </span>
          </div>

          {s.fase === 'selesai' && (
            <div className="absolute inset-0 z-30 grid place-items-center bg-slate-950/80">
              <div className="anim-pop rounded-3xl border border-white/20 bg-slate-900 px-8 py-6 text-center shadow-2xl">
                <p className="text-4xl">🏆</p>
                <p className="mt-2 font-display text-2xl font-extrabold text-amber-300">
                  {s.juaraNama ? `Juara: ${s.juaraNama}!` : 'Balapan Selesai!'}
                </p>
              </div>
            </div>
          )}

          {/* Tombol Tap Cepat Pengganti Joystick */}
          {!s.penonton && s.fase === 'main' && (
            <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3">
              {/* Speedometer Ringkas */}
              <div className="flex flex-col gap-1 rounded-2xl border border-white/20 bg-slate-900/90 px-3.5 py-2.5 shadow-lg">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-sky-300">
                  <Gauge className="h-4 w-4" />
                  <span className="tabular-nums">{knot} KNOT</span>
                </div>
                <div className="h-2.5 w-28 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-100 ${persen > 75 ? 'bg-amber-400' : 'bg-sky-400'}`}
                    style={{ width: `${Math.max(5, persen)}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                onPointerDown={(e) => { e.preventDefault(); tekanKayuh(); }}
                style={{ touchAction: 'none' }}
                className={`flex h-24 min-w-[200px] items-center justify-center gap-3 rounded-3xl border-4 border-yellow-300 bg-gradient-to-br from-amber-500 to-orange-600 px-6 text-white shadow-[0_10px_30px_rgba(245,158,11,0.65)] transition-transform ${
                  ditekan ? 'scale-90 brightness-110' : 'active:scale-90'
                }`}
              >
                <Zap className="h-8 w-8 fill-current" />
                <div className="text-left leading-tight">
                  <span className="block font-display text-lg font-black tracking-wide">TAP CEPAT!</span>
                  <span className="block text-[11px] font-bold text-yellow-100">Tekan berulang untuk ngebut</span>
                </div>
              </button>
            </div>
          )}
        </div>
      )}
    </WadahLandscape>
  );
}
