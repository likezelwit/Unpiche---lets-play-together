'use client';
// components/offline/games/BombermanOff.jsx — Bomberman Bomb Tag versi Offline 1 HP (2–4 pemain di 1 gadget):
// Salah satu pemain mendapat bom aktif lalu harus mengejar & mengoper bomnya kepada pemain lain sebelum meledak!
// Kamera drone overview + minimap bawah + karakter animasi + joystick BESAR di sudut pemain + kamera landscape otomatis!
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, Zap } from 'lucide-react';
import Joystick, { WadahLandscape, useUkuranJoystick } from '@/components/ui/Joystick';
import { KanvasBombermanDrone } from '@/components/game/Bomberman';
import { buatSimulasiBomberman, MAP_H, MAP_W, PETA_LIST } from '@/engine/games/bomberman.js';
import { getar, putarSuara } from '@/lib/efek';

const POSISI_SUDUT = [
  'left-3 top-3',      // P1 Kiri Atas
  'right-3 bottom-3',  // P2 Kanan Bawah
  'right-3 top-3',     // P3 Kanan Atas
  'left-3 bottom-3',   // P4 Kiri Bawah
];

export default function BombermanOff({ pemain, opsi, tambah, selesai, arenaKontrol }) {
  const pemainMain = pemain.slice(0, 4);
  const durasiMs = (opsi.durasi || 90) * 1000;
  const tingkat = opsi.tingkat || 'normal';
  const peta = opsi.peta || 'klasik';
  const joystickSize = Math.min(176, Math.round(useUkuranJoystick('offline') * 1.18));

  const simRef = useRef(null);
  const selesaiRef = useRef(false);
  const [snap, setSnap] = useState(null);
  const [sisaDetik, setSisaDetik] = useState(Math.round(durasiMs / 1000));
  const [pemenang, setPemenang] = useState(null);

  useEffect(() => {
    selesaiRef.current = false;
    const sim = buatSimulasiBomberman(pemainMain, tingkat, (ev, a) => {
      if (ev === 'ledak') {
        getar(35, 'impactHeavy');
        putarSuara('takeEject', { volume: 0.8 });
      } else if (ev === 'oper' && a) {
        getar(18, 'impactMedium');
        putarSuara('ding', { volume: 0.7 });
        tambah(a, 2);
      } else if (ev === 'selamat' && a) {
        tambah(a, 3);
      } else if (ev === 'powerup') {
        putarSuara('whoosh', { volume: 0.55 });
      }
    }, peta);
    simRef.current = sim;
    const berakhirMs = Date.now() + durasiMs;

    const buatSnapshot = () => ({
      peta: sim.peta,
      mapW: MAP_W,
      mapH: MAP_H,
      grid: sim.grid,
      boostPads: sim.boostPads,
      karakter: Object.values(sim.karakter).map((k) => ({
        ...k,
        kebal: k.kebalOperMs > 0,
        dash: k.dashMs > 0,
        dashSiap: k.dashCooldownMs <= 0,
        boost: k.boostMs > 0,
      })),
      bomAktif: sim.bomAktif.map((b) => ({ ...b })),
      ledakan: sim.ledakan.map((f) => ({ ...f })),
      efekOper: sim.efekOper.map((o) => ({ ...o })),
    });
    setSnap(buatSnapshot());

    const tickIv = setInterval(() => {
      if (selesaiRef.current) return;
      const now = Date.now();
      const sisa = Math.max(0, berakhirMs - now);
      setSisaDetik(Math.ceil(sisa / 1000));
      sim.step(40);
      setSnap(buatSnapshot());

      const hidup = Object.values(sim.karakter).filter((k) => k.hidup);
      if (hidup.length <= 1 || sisa <= 0) {
        selesaiRef.current = true;
        clearInterval(tickIv);
        if (hidup.length === 1) {
          tambah(hidup[0].id, 6);
          setPemenang(hidup[0].nama);
        } else {
          const top = Object.values(sim.karakter).sort((a, b) => b.skor - a.skor)[0];
          setPemenang(top?.nama || 'Seri');
        }
        putarSuara('score100', { volume: 0.85 });
        setTimeout(() => {
          const namaTop = hidup.length === 1 ? hidup[0].nama : null;
          selesai(namaTop ? `💣 Pemenang Bomberman: ${namaTop}!` : '💣 Bomberman Bomb Tag selesai!');
        }, 2300);
      }
    }, 40);

    return () => clearInterval(tickIv);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const gerakPemain = (pid, { dx, dy }) => {
    const k = simRef.current?.karakter?.[pid];
    if (!k || !k.hidup) return;
    k.vx = dx;
    k.vy = dy;
  };

  const dashPemain = (pid) => {
    if (!simRef.current) return;
    if (simRef.current.dashAtauOper(pid)) {
      getar(16, 'impactMedium');
      putarSuara('whoosh', { volume: 0.7 });
    }
  };

  const pegangSet = new Set((snap?.bomAktif || []).map((b) => b.pemegangId));

  return (
    <WadahLandscape aktif>
      {(rotasi) => (
        <div className="relative h-full w-full overflow-hidden bg-slate-950 text-white">
          {snap && <KanvasBombermanDrone state={snap} modeDrone="arena" showMinimap={false} />}

          {/* Top-center kontrol bar: < keluar + timer + info oper bom */}
          <div className="absolute left-1/2 top-2.5 z-30 flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-white/20 bg-slate-900/90 px-3.5 py-1.5 text-xs font-extrabold shadow-lg">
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
            <span>💣 {PETA_LIST[peta]?.nama || 'Klasik'} ({pemainMain.length}P)</span>
            <span className="opacity-40">·</span>
            <span className="tabular-nums text-amber-300">⏱️ {sisaDetik}d</span>
          </div>

          {/* Minimap Radar di Bawah Tengah */}
          {snap && <MinimapBawah snap={snap} pegangSet={pegangSet} />}

          {/* Joystick BESAR + Tombol Dash/Oper di setiap sudut pemain (maks 4 pemain) */}
          {pemainMain.map((p, idx) => {
            const k = snap?.karakter?.find((x) => x.id === p.id);
            const mati = k && !k.hidup;
            const bawaBom = pegangSet.has(p.id);
            const pos = POSISI_SUDUT[idx];
            const isKanan = idx === 1 || idx === 2;
            return (
              <div
                key={p.id}
                className={`absolute ${pos} z-30 flex items-center gap-2.5 ${isKanan ? 'flex-row-reverse' : 'flex-row'} ${mati ? 'pointer-events-none opacity-25' : ''}`}
              >
                <Joystick
                  size={joystickSize}
                  hitPadding={24}
                  warna={bawaBom ? '#EF4444' : (k?.warna || '#3B82F6')}
                  label={bawaBom ? '💣' : `P${idx + 1}`}
                  rotasiLandscape={rotasi}
                  disabled={Boolean(mati)}
                  onGerak={(v) => gerakPemain(p.id, v)}
                />
                <div className="flex flex-col items-center gap-1">
                  <button
                    type="button"
                    disabled={Boolean(mati) || (k && !k.dashSiap)}
                    onPointerDown={(e) => { e.preventDefault(); dashPemain(p.id); }}
                    style={{ touchAction: 'none', borderColor: bawaBom ? '#FACC15' : (k?.warna || '#FFFFFF') }}
                    aria-label={`Sprint ${p.nama || `Pemain ${idx + 1}`}`}
                    className={`grid h-16 w-16 place-items-center rounded-2xl border-2 text-white shadow-lg active:scale-90 disabled:opacity-45 ${
                      bawaBom ? 'bg-rose-600' : 'bg-sky-600'
                    }`}
                  >
                    <Zap className="h-6 w-6" />
                  </button>
                  <span className={`max-w-[74px] truncate rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                    bawaBom ? 'bg-rose-600 text-white' : 'bg-slate-900/90 text-white'
                  }`}>
                    {bawaBom ? '🚨 BOM!' : (p.nama || `P${idx + 1}`)}
                  </span>
                </div>
              </div>
            );
          })}

          {pemenang && (
            <div className="absolute inset-0 z-40 grid place-items-center bg-slate-950/80">
              <div className="anim-pop rounded-3xl border border-white/20 bg-slate-900 px-8 py-6 text-center shadow-2xl">
                <p className="text-4xl">💥</p>
                <p className="mt-2 font-display text-2xl font-extrabold text-amber-300">Juara: {pemenang}!</p>
              </div>
            </div>
          )}
        </div>
      )}
    </WadahLandscape>
  );
}

function MinimapBawah({ snap, pegangSet }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || !snap?.grid) return;
    const ctx = c.getContext('2d');
    const mw = snap.mapW || 16;
    const mh = snap.mapH || 11;
    const cw = c.width / mw;
    const ch = c.height / mh;
    const petaCfg = PETA_LIST[snap.peta] || PETA_LIST.klasik;
    ctx.fillStyle = petaCfg.bgA || '#090F1F';
    ctx.fillRect(0, 0, c.width, c.height);
    for (let y = 0; y < mh; y++) {
      for (let x = 0; x < mw; x++) {
        const t = snap.grid[y]?.[x];
        if (t === 1) {
          ctx.fillStyle = petaCfg.wallTop || '#64748B';
          ctx.fillRect(x * cw, y * ch, cw, ch);
        } else if (t === 2 && petaCfg.iceB) {
          ctx.fillStyle = 'rgba(125, 211, 252, 0.32)';
          ctx.fillRect(x * cw, y * ch, cw, ch);
        } else if (t === 3 && petaCfg.accentA) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
          ctx.fillRect(x * cw, y * ch, cw, ch);
        }
      }
    }
    for (const k of snap.karakter || []) {
      if (!k.hidup) continue;
      const bawa = pegangSet.has(k.id);
      ctx.beginPath();
      ctx.arc(k.x * cw, k.y * ch, bawa ? 5 : 3.4, 0, Math.PI * 2);
      ctx.fillStyle = bawa ? '#EF4444' : (k.warna || '#FFFFFF');
      ctx.fill();
    }
  }, [snap, pegangSet]);

  return (
    <div className="pointer-events-none absolute bottom-2.5 left-1/2 z-20 -translate-x-1/2 rounded-xl border border-white/20 bg-slate-900/90 p-1 shadow-lg">
      <canvas ref={ref} width={112} height={77} className="block rounded-lg" />
    </div>
  );
}
