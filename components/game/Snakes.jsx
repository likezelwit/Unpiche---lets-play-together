'use client';
// components/game/Snakes.jsx — Snakes Arena (Online Only, 3–8 pemain):
// Canvas arena halus 60fps dengan joystick sentuh + dukungan tombol arah keyboard & papan skor hidup.
import { useEffect, useRef } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import Joystick, { useUkuranJoystick } from '@/components/ui/Joystick';
import { putarSuara } from '@/lib/efek';

const ARENA_W = 840;
const ARENA_H = 600;

export default function Snakes({ s }) {
  const { aksi, idPemain } = usePermainan();
  const canvasRef = useRef(null);
  const stateRef = useRef(s);
  const lastDirRef = useRef(null);
  const joystickSize = useUkuranJoystick('online');
  stateRef.current = s;

  useEffect(() => {
    if (s.fase === 'main') putarSuara('startTimer', { volume: 0.7 });
    else if (s.fase === 'selesai') putarSuara('score95', { volume: 0.85 });
  }, [s.fase]);

  const kirimArah = (dir) => {
    if (!dir || dir === lastDirRef.current || s.fase !== 'main' || s.penonton || !s.sayaHidup) return;
    lastDirRef.current = dir;
    aksi('arah', { dir });
  };

  // Kontrol keyboard (Panah / WASD)
  useEffect(() => {
    const onKey = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'w') { e.preventDefault(); kirimArah('U'); }
      else if (k === 'arrowdown' || k === 's') { e.preventDefault(); kirimArah('D'); }
      else if (k === 'arrowleft' || k === 'a') { e.preventDefault(); kirimArah('L'); }
      else if (k === 'arrowright' || k === 'd') { e.preventDefault(); kirimArah('R'); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Render canvas loop
  useEffect(() => {
    let raf;
    let phaseT = 0;

    const gambar = () => {
      phaseT += 0.08;
      const canvas = canvasRef.current;
      const st = stateRef.current;
      if (canvas && st) {
        const ctx = canvas.getContext('2d');
        const gw = st.gridW || 28;
        const gh = st.gridH || 20;
        const cw = ARENA_W / gw;
        const ch = ARENA_H / gh;

        // Latar navy grid
        ctx.fillStyle = '#090D1F';
        ctx.fillRect(0, 0, ARENA_W, ARENA_H);

        ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.lineWidth = 1;
        for (let x = 0; x <= gw; x++) {
          ctx.beginPath();
          ctx.moveTo(x * cw, 0);
          ctx.lineTo(x * cw, ARENA_H);
          ctx.stroke();
        }
        for (let y = 0; y <= gh; y++) {
          ctx.beginPath();
          ctx.moveTo(0, y * ch);
          ctx.lineTo(ARENA_W, y * ch);
          ctx.stroke();
        }

        // Makanan orb bercahaya
        (st.makanan || []).forEach((m, idx) => {
          const cx = (m.x + 0.5) * cw;
          const cy = (m.y + 0.5) * ch;
          const pulse = 1 + Math.sin(phaseT + idx) * 0.14;
          const isEmas = m.tipe === 'emas';
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, (isEmas ? cw * 0.42 : cw * 0.3) * pulse, 0, Math.PI * 2);
          ctx.fillStyle = isEmas ? '#FACC15' : '#38BDF8';
          ctx.shadowColor = isEmas ? '#F59E0B' : '#0EA5E9';
          ctx.shadowBlur = isEmas ? 14 : 8;
          ctx.fill();
          ctx.restore();
        });

        // Ular
        (st.ular || []).forEach((u) => {
          if (!u.hidup || !Array.isArray(u.tubuh)) return;
          const isSaya = u.id === idPemain;

          // Badan dari ekor ke kepala
          for (let i = u.tubuh.length - 1; i >= 0; i--) {
            const [bx, by] = u.tubuh[i];
            const px = (bx + 0.5) * cw;
            const py = (by + 0.5) * ch;
            const isKepala = i === 0;
            const radius = isKepala ? cw * 0.46 : cw * (0.38 - Math.min(0.12, i * 0.006));

            ctx.save();
            ctx.beginPath();
            ctx.arc(px, py, radius, 0, Math.PI * 2);
            ctx.fillStyle = u.warna || '#10B981';
            if (isKepala) {
              ctx.shadowColor = u.warna;
              ctx.shadowBlur = isSaya ? 16 : 8;
            }
            ctx.fill();
            if (isSaya && isKepala) {
              ctx.lineWidth = 2.5;
              ctx.strokeStyle = '#FFFFFF';
              ctx.stroke();
            }
            ctx.restore();

            // Mata kepala
            if (isKepala) {
              ctx.fillStyle = '#FFFFFF';
              const off = cw * 0.16;
              ctx.beginPath();
              ctx.arc(px - off, py - off * 0.5, cw * 0.1, 0, Math.PI * 2);
              ctx.arc(px + off, py - off * 0.5, cw * 0.1, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#0F172A';
              ctx.beginPath();
              ctx.arc(px - off, py - off * 0.5, cw * 0.05, 0, Math.PI * 2);
              ctx.arc(px + off, py - off * 0.5, cw * 0.05, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Nama kecil di atas kepala
          const [hx, hy] = u.tubuh[0] || [0, 0];
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = isSaya ? '#FDE047' : 'rgba(255,255,255,0.85)';
          ctx.fillText(`${u.nama} (${u.panjang})`, (hx + 0.5) * cw, Math.max(14, hy * ch - 4));
        });
      }
      raf = requestAnimationFrame(gambar);
    };

    raf = requestAnimationFrame(gambar);
    return () => cancelAnimationFrame(raf);
  }, [idPemain]);

  const daftarUrut = (s.ular || []).slice().sort((a, b) => b.skor - a.skor);

  return (
    <ArenaLayar tema="malam">
      <ArenaHUD
        gelap
        ikon="🐍"
        judul={s.fase === 'selesai' ? `Juara: ${s.pemenangNama || 'Selesai'}` : `Snakes Arena · ${(s.hidup || []).length} Hidup`}
        sub={s.penonton ? 'Mode Pengamat' : s.sayaHidup ? 'Kumpulkan orb & potong jalan lawan!' : '💀 Ular kamu tersingkir'}
        sisaMs={s.sisaMs}
        totalMs={s.totalMs}
        versi={s._n}
      />

      {/* Bar Klasemen Ringkas */}
      <div className="no-scrollbar flex shrink-0 items-center gap-1.5 overflow-x-auto pb-0.5">
        {daftarUrut.map((u) => (
          <div
            key={u.id}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-extrabold ${
              u.id === idPemain ? 'border-white/50 bg-white/15 text-white' : 'border-white/10 bg-white/5 text-slate-300'
            } ${!u.hidup ? 'opacity-45 line-through' : ''}`}
          >
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: u.warna }} />
            <span className="max-w-[78px] truncate">{u.nama}</span>
            <span className="tabular-nums text-amber-300">{u.skor}</span>
          </div>
        ))}
      </div>

      {/* Arena Canvas + Joystick Overlay */}
      <ArenaKartu className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden !border-white/10 !bg-[#090D1F] !p-1">
        <canvas
          ref={canvasRef}
          width={ARENA_W}
          height={ARENA_H}
          className="max-h-full max-w-full rounded-2xl object-contain"
        />

        {!s.penonton && s.fase === 'main' && s.sayaHidup && (
          <div className="absolute bottom-4 left-4 z-20">
            <Joystick
              size={joystickSize}
              warna="#10B981"
              label="ARAH"
              onGerak={({ dx, dy, mag }) => {
                if (mag < 0.2) return;
                const arah = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U');
                kirimArah(arah);
              }}
            />
          </div>
        )}
      </ArenaKartu>
    </ArenaLayar>
  );
}
