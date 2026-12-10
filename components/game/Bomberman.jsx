'use client';
// components/game/Bomberman.jsx — Bomberman Bomb Tag (Online 3–10 pemain):
// Salah satu pemain memegang bom aktif yang terus berhitung mundur & harus mengejar lalu MENGOPER bom ke orang lain!
// Dilengkapi kamera drone 2.5D, radar minimap, karakter animasi, kompas target, joystick super besar, & landscape otomatis.
import { useEffect, useRef } from 'react';
import { ChevronLeft, Flame, Zap } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Detik } from '@/components/ui';
import Joystick, { WadahLandscape, useUkuranJoystick } from '@/components/ui/Joystick';
import { BOOST_TITIK, PETA_LIST } from '@/engine/games/bomberman.js';
import { getar, putarSuara } from '@/lib/efek';

const CANVAS_W = 960;
const CANVAS_H = 540;
const MINI_W = 144;
const MINI_H = 99;

function buatLapisanLantaiOffscreen({ grid, mw, mh, tilePx, petaCfg }) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(mw * tilePx);
  c.height = Math.ceil(mh * tilePx);
  const ctx = c.getContext('2d');
  const theme = petaCfg.theme || 'klasik';

  // 1. Lantai bertekstur & bevel tiap ubin
  for (let y = 0; y < mh; y++) {
    for (let x = 0; x < mw; x++) {
      const px = x * tilePx;
      const py = y * tilePx;
      const t = grid[y]?.[x];
      const genap = (x + y) % 2 === 0;

      if (t === 2 && petaCfg.iceA) {
        ctx.fillStyle = genap ? petaCfg.iceA : petaCfg.iceB;
      } else if (t === 3 && petaCfg.accentA) {
        ctx.fillStyle = genap ? petaCfg.accentA : petaCfg.accentB;
      } else {
        ctx.fillStyle = genap ? petaCfg.floorA : petaCfg.floorB;
      }
      ctx.fillRect(px, py, tilePx + 0.6, tilePx + 0.6);

      // Detail nat & kilap ubin
      ctx.strokeStyle = petaCfg.grout || 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, tilePx - 1, tilePx - 1);

      if (t === 2) {
        // Kilap es diagonal & retakan kristal halus
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(px + tilePx * 0.18, py + tilePx * 0.25);
        ctx.lineTo(px + tilePx * 0.55, py + tilePx * 0.12);
        if ((x * 7 + y * 13) % 5 === 0) {
          ctx.moveTo(px + tilePx * 0.3, py + tilePx * 0.72);
          ctx.lineTo(px + tilePx * 0.62, py + tilePx * 0.54);
          ctx.lineTo(px + tilePx * 0.78, py + tilePx * 0.8);
        }
        ctx.stroke();
      } else if (t === 3) {
        // Garis tepi jalur aksen (karpet koloseum / marka jalan kota / ring neon)
        ctx.fillStyle = petaCfg.trimColor || 'rgba(255,255,255,0.22)';
        if (theme === 'labirin') {
          ctx.fillRect(px + tilePx * 0.38, py + tilePx * 0.44, tilePx * 0.24, tilePx * 0.12);
        } else {
          ctx.fillRect(px + 2, py + 2, tilePx - 4, 2);
        }
      } else if ((x * 11 + y * 17) % 7 === 0 && t !== 1) {
        // Bercak batu / tekstur lantai organik
        ctx.fillStyle = 'rgba(255,255,255,0.035)';
        ctx.beginPath();
        ctx.arc(px + tilePx * 0.35, py + tilePx * 0.4, tilePx * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 2. Medali / Emblem Pusat Arena di Lantai
  const cx = (mw / 2) * tilePx;
  const cy = (mh / 2) * tilePx;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = theme === 'pulau_es' ? 0.34 : 0.28;
  ctx.strokeStyle = petaCfg.emblemColor || '#38BDF8';
  ctx.lineWidth = Math.max(2, tilePx * 0.06);
  ctx.beginPath();
  ctx.arc(0, 0, tilePx * 1.45, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([tilePx * 0.22, tilePx * 0.14]);
  ctx.beginPath();
  ctx.arc(0, 0, tilePx * 1.05, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Bintang kompas tengah
  ctx.fillStyle = petaCfg.emblemColor || '#38BDF8';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? tilePx * 0.56 : tilePx * 0.22;
    const ang = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 3. Bayangan jatuh 2.5D lembut di sebelah selatan & timur setiap pilar/dinding
  const shOff = tilePx * 0.2;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  for (let y = 0; y < mh; y++) {
    for (let x = 0; x < mw; x++) {
      if (grid[y]?.[x] !== 1) continue;
      const px = x * tilePx;
      const py = y * tilePx;
      if (y + 1 < mh && grid[y + 1]?.[x] !== 1) {
        ctx.fillRect(px + 2, py + tilePx, tilePx - 2, shOff);
      }
      if (x + 1 < mw && grid[y]?.[x + 1] !== 1) {
        ctx.fillRect(px + tilePx, py + 4, shOff * 0.72, tilePx - 2);
      }
    }
  }

  return c;
}

function gambarPilar25D(ctx, { x, y, mw, mh, tilePx, depth, petaCfg, tickAnim }) {
  const px = x * tilePx;
  const py = y * tilePx;
  const isPerimeter = x === 0 || y === 0 || x === mw - 1 || y === mh - 1;
  const theme = petaCfg.theme || 'klasik';
  const pad = isPerimeter ? 1 : 3;
  const w = tilePx - pad * 2;
  const topY = py - depth + pad;
  const topH = tilePx - pad * 2;

  // Sisi depan 2.5D
  ctx.fillStyle = petaCfg.wallSide;
  ctx.beginPath();
  ctx.roundRect(px + pad, py + tilePx - depth - 2, w, depth + 2, 4);
  ctx.fill();

  // Sorotan vertikal sisi kiri
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(px + pad + 2, py + tilePx - depth, 3, depth - 1);

  // Permukaan atas pilar/dinding
  const topGrad = ctx.createLinearGradient(px, topY, px + w, topY + topH);
  topGrad.addColorStop(0, petaCfg.wallTopBevel || petaCfg.wallTop);
  topGrad.addColorStop(1, petaCfg.wallTop);
  ctx.fillStyle = topGrad;
  ctx.beginPath();
  ctx.roundRect(px + pad, topY, w, topH, isPerimeter ? 3 : 6);
  ctx.fill();

  ctx.strokeStyle = petaCfg.wallBorder;
  ctx.lineWidth = isPerimeter ? 1.2 : 1.8;
  ctx.stroke();

  if (!isPerimeter) {
    // Motif arsitektur khusus pada pilar arena bagian dalam
    const cx = px + tilePx * 0.5;
    const cy = topY + topH * 0.5;
    ctx.save();
    if (theme === 'labirin') {
      // Peti baja/bata dengan palang silang & paku sudut
      ctx.strokeStyle = 'rgba(120, 53, 15, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + pad + 6, topY + 6, w - 12, topH - 12);
      ctx.beginPath();
      ctx.moveTo(px + pad + 7, topY + 7);
      ctx.lineTo(px + pad + w - 7, topY + topH - 7);
      ctx.moveTo(px + pad + w - 7, topY + 7);
      ctx.lineTo(px + pad + 7, topY + topH - 7);
      ctx.stroke();
    } else if (theme === 'koloseum') {
      // Pilar marmer dengan mangkuk api berkedip di atasnya
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.arc(cx, cy, tilePx * 0.22, 0, Math.PI * 2);
      ctx.fill();
      const apiR = tilePx * (0.12 + Math.sin(tickAnim * 3 + x + y) * 0.03);
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.arc(cx, cy, apiR * 1.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(cx, cy, apiR * 0.7, 0, Math.PI * 2);
      ctx.fill();
    } else if (theme === 'pulau_es') {
      // Faset kristal es berkilau
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, topY + 5);
      ctx.lineTo(px + pad + w - 5, cy);
      ctx.lineTo(cx, topY + topH - 5);
      ctx.lineTo(px + pad + 5, cy);
      ctx.closePath();
      ctx.fillStyle = 'rgba(125, 211, 252, 0.45)';
      ctx.fill();
      ctx.stroke();
    } else {
      // Benteng Klasik: Monolit batu berlist neon cyan di tengah
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.beginPath();
      ctx.roundRect(px + pad + 7, topY + 7, w - 14, topH - 14, 4);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(cx, cy, tilePx * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if ((x === 0 || x === mw - 1) && (y === 0 || y === mh - 1)) {
    // Suar sudut benteng
    ctx.fillStyle = petaCfg.emblemColor || '#38BDF8';
    ctx.beginPath();
    ctx.arc(px + tilePx * 0.5, topY + topH * 0.5, tilePx * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function KanvasBombermanDrone({
  state,
  fokusId = null,
  modeDrone = 'ikut', // 'ikut' (kamera drone ikuti pemain) | 'arena' (overview 1 HP <= 4 pemain)
  showMinimap = true,
}) {
  const canvasRef = useRef(null);
  const miniRef = useRef(null);
  const camRef = useRef({ x: 8.0, y: 5.5 });
  const interpRef = useRef({});
  const floorCacheRef = useRef({ key: '', canvas: null });
  const partikelRef = useRef(
    Array.from({ length: 24 }, (_, i) => ({
      rx: ((i * 73) % 100) / 100,
      ry: ((i * 37) % 100) / 100,
      sp: 0.4 + ((i * 19) % 10) * 0.06,
      sz: 1.5 + (i % 3) * 0.9,
    }))
  );
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    let raf;
    let tickAnim = 0;

    const gambar = () => {
      tickAnim += 0.11;
      const st = stateRef.current;
      const canvas = canvasRef.current;
      if (canvas && st && Array.isArray(st.grid)) {
        const ctx = canvas.getContext('2d');
        const mw = st.mapW || 16;
        const mh = st.mapH || 11;
        const grid = st.grid;
        const karakter = st.karakter || [];
        const bomList = st.bomAktif || [];
        const bomByHolder = Object.fromEntries(bomList.map((b) => [b.pemegangId, b]));

        for (const k of karakter) {
          const cur = interpRef.current[k.id];
          if (!cur) interpRef.current[k.id] = { x: k.x, y: k.y };
          else {
            cur.x += (k.x - cur.x) * 0.38;
            cur.y += (k.y - cur.y) * 0.38;
          }
        }

        let tilePx;
        let offsetX;
        let offsetY;
        const targetK = karakter.find((k) => k.id === fokusId && k.hidup)
          || karakter.find((k) => k.id === fokusId)
          || karakter.find((k) => k.hidup)
          || { x: mw / 2, y: mh / 2 };

        if (modeDrone === 'ikut') {
          const ip = interpRef.current[targetK.id] || targetK;
          camRef.current.x += (ip.x - camRef.current.x) * 0.2;
          camRef.current.y += (ip.y - camRef.current.y) * 0.2;
          tilePx = 80;
          offsetX = CANVAS_W / 2 - camRef.current.x * tilePx;
          offsetY = CANVAS_H / 2 - camRef.current.y * tilePx;
          offsetX = Math.min(tilePx * 0.65, Math.max(CANVAS_W - mw * tilePx - tilePx * 0.65, offsetX));
          offsetY = Math.min(tilePx * 0.65, Math.max(CANVAS_H - mh * tilePx - tilePx * 0.65, offsetY));
        } else {
          tilePx = Math.min((CANVAS_W - 210) / mw, (CANVAS_H - 40) / mh);
          offsetX = (CANVAS_W - mw * tilePx) / 2;
          offsetY = (CANVAS_H - mh * tilePx) / 2;
        }

        const petaCfg = PETA_LIST[st.peta] || PETA_LIST.klasik;

        // Latar gelap bertingkat dengan sorot cahaya radial arena
        const grad = ctx.createRadialGradient(CANVAS_W / 2, CANVAS_H / 2, 40, CANVAS_W / 2, CANVAS_H / 2, CANVAS_W * 0.72);
        grad.addColorStop(0, petaCfg.bgB);
        grad.addColorStop(1, petaCfg.bgA);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        ctx.save();
        ctx.translate(offsetX, offsetY);

        // Cache lantai statis + bayangan dinding 2.5D agar rendering 60fps & kaya detail
        const cacheKey = `${petaCfg.id}|${mw}|${mh}|${tilePx.toFixed(1)}`;
        if (floorCacheRef.current.key !== cacheKey) {
          floorCacheRef.current = {
            key: cacheKey,
            canvas: buatLapisanLantaiOffscreen({ grid, mw, mh, tilePx, petaCfg }),
          };
        }
        if (floorCacheRef.current.canvas) {
          ctx.drawImage(floorCacheRef.current.canvas, 0, 0);
        }

        // Pad Turbo Kecepatan (cincin turbin berputar)
        for (const pad of st.boostPads || BOOST_TITIK) {
          const cx = pad.x * tilePx;
          const cy = pad.y * tilePx;
          const pulse = 1 + Math.sin(tickAnim * 1.9) * 0.1;
          ctx.save();
          const padHalo = ctx.createRadialGradient(cx, cy, 2, cx, cy, tilePx * 0.65);
          padHalo.addColorStop(0, 'rgba(250, 204, 21, 0.42)');
          padHalo.addColorStop(1, 'rgba(250, 204, 21, 0)');
          ctx.fillStyle = padHalo;
          ctx.beginPath();
          ctx.arc(cx, cy, tilePx * 0.65, 0, Math.PI * 2);
          ctx.fill();

          ctx.translate(cx, cy);
          ctx.rotate(tickAnim * 0.45);
          ctx.beginPath();
          ctx.arc(0, 0, tilePx * 0.34 * pulse, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
          ctx.fill();
          ctx.lineWidth = 2.6;
          ctx.setLineDash([tilePx * 0.16, tilePx * 0.1]);
          ctx.strokeStyle = '#FACC15';
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.rotate(-tickAnim * 0.45);

          ctx.font = `bold ${Math.round(tilePx * 0.34)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#FEF08A';
          ctx.fillText('⚡', 0, 1);
          ctx.restore();
        }

        // Cincin efek oper bom
        for (const ef of st.efekOper || []) {
          const cx = ef.x * tilePx;
          const cy = ef.y * tilePx;
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, tilePx * (0.9 + Math.sin(tickAnim * 3) * 0.2), 0, Math.PI * 2);
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.restore();
        }

        // Sorotan cahaya merah di lantai di bawah pembawa bom aktif
        for (const b of bomList) {
          const holder = karakter.find((k) => k.id === b.pemegangId && k.hidup);
          if (!holder) continue;
          const ip = interpRef.current[holder.id] || holder;
          const gx = ip.x * tilePx;
          const gy = ip.y * tilePx;
          const gGlow = ctx.createRadialGradient(gx, gy, 4, gx, gy, tilePx * 1.15);
          gGlow.addColorStop(0, 'rgba(239, 68, 68, 0.36)');
          gGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = gGlow;
          ctx.beginPath();
          ctx.arc(gx, gy, tilePx * 1.15, 0, Math.PI * 2);
          ctx.fill();
        }

        // Render 2.5D per baris Y (pilar bertekstur & karakter)
        const depth = tilePx * 0.22;
        for (let y = 0; y < mh; y++) {
          for (let x = 0; x < mw; x++) {
            if (grid[y]?.[x] === 1) {
              gambarPilar25D(ctx, { x, y, mw, mh, tilePx, depth, petaCfg, tickAnim });
            }
          }

          const diBaris = karakter.filter((k) => k.hidup && Math.floor((interpRef.current[k.id]?.y ?? k.y)) === y);
          for (const k of diBaris) {
            const ip = interpRef.current[k.id] || k;
            const cx = ip.x * tilePx;
            const cy = ip.y * tilePx - depth * 0.45;
            const isSaya = k.id === fokusId;
            const bom = bomByHolder[k.id];
            const r = tilePx * 0.36;

            ctx.save();
            if (bom) {
              const darurat = bom.sisaMs < 2500;
              const ringR = tilePx * (0.85 + Math.sin(tickAnim * (darurat ? 6 : 3)) * 0.12);
              ctx.beginPath();
              ctx.arc(cx, cy + r * 0.2, ringR, 0, Math.PI * 2);
              ctx.fillStyle = darurat ? 'rgba(239, 68, 68, 0.28)' : 'rgba(249, 115, 22, 0.2)';
              ctx.fill();
              ctx.lineWidth = 3;
              ctx.strokeStyle = darurat ? '#EF4444' : '#FB923C';
              ctx.stroke();
            }

            if (k.dash || k.boost) {
              ctx.beginPath();
              ctx.arc(cx, cy, r * 1.35, 0, Math.PI * 2);
              ctx.strokeStyle = '#38BDF8';
              ctx.lineWidth = 3;
              ctx.stroke();
            }

            if (k.kebal) {
              ctx.beginPath();
              ctx.arc(cx, cy, r * 1.25, 0, Math.PI * 2);
              ctx.strokeStyle = '#10B981';
              ctx.lineWidth = 2.5;
              ctx.setLineDash([5, 4]);
              ctx.stroke();
              ctx.setLineDash([]);
            }

            ctx.beginPath();
            ctx.ellipse(cx, cy + r * 0.96, r * 0.88, r * 0.36, 0, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(0,0,0,0.48)';
            ctx.fill();

            if (isSaya) {
              ctx.beginPath();
              ctx.arc(cx, cy, r * 1.18, 0, Math.PI * 2);
              ctx.strokeStyle = '#FFFFFF';
              ctx.lineWidth = 3;
              ctx.stroke();
            }

            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fillStyle = k.warna || '#EF4444';
            ctx.fill();
            ctx.lineWidth = 2.2;
            ctx.strokeStyle = '#0F172A';
            ctx.stroke();

            const vx = k.arah === 'L' ? -r * 0.26 : k.arah === 'R' ? r * 0.26 : 0;
            const vy = k.arah === 'U' ? -r * 0.24 : k.arah === 'D' ? r * 0.2 : 0;
            ctx.beginPath();
            ctx.roundRect(cx + vx - r * 0.45, cy + vy - r * 0.24, r * 0.9, r * 0.48, 6);
            ctx.fillStyle = '#0F172A';
            ctx.fill();
            ctx.fillStyle = bom ? '#EF4444' : '#38BDF8';
            ctx.beginPath();
            ctx.arc(cx + vx - r * 0.18, cy + vy, r * 0.12, 0, Math.PI * 2);
            ctx.arc(cx + vx + r * 0.18, cy + vy, r * 0.12, 0, Math.PI * 2);
            ctx.fill();

            if (bom) {
              const by = cy - r - tilePx * 0.44 + Math.sin(tickAnim * 4) * 3;
              const detikBom = (bom.sisaMs / 1000).toFixed(1);

              ctx.beginPath();
              ctx.arc(cx, by, tilePx * 0.28, 0, Math.PI * 2);
              ctx.fillStyle = bom.sisaMs < 2400 && Math.floor(tickAnim * 2.5) % 2 === 0 ? '#EF4444' : '#0F172A';
              ctx.fill();
              ctx.lineWidth = 2.5;
              ctx.strokeStyle = '#FACC15';
              ctx.stroke();

              ctx.beginPath();
              ctx.arc(cx + tilePx * 0.15, by - tilePx * 0.24, tilePx * 0.09, 0, Math.PI * 2);
              ctx.fillStyle = '#FDE047';
              ctx.fill();

              ctx.font = `900 ${Math.max(11, Math.round(tilePx * 0.24))}px sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillStyle = '#FFFFFF';
              ctx.fillText(`${detikBom}`, cx, by + 1);
            }

            ctx.font = `bold ${Math.max(11, Math.round(tilePx * 0.22))}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillStyle = bom ? '#FCA5A5' : isSaya ? '#FACC15' : '#FFFFFF';
            ctx.fillText(k.nama || 'P', cx, cy + r + 13);
            ctx.restore();
          }
        }

        // Gelombang Ledakan Bom Raksasa
        for (const f of st.ledakan || []) {
          const cx = f.x * tilePx;
          const cy = f.y * tilePx;
          const rad = (f.r || 2.2) * tilePx;
          ctx.save();
          const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
          g.addColorStop(0, '#FEF08A');
          g.addColorStop(0.5, 'rgba(249, 115, 22, 0.9)');
          g.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Partikel atmosfer halus (salju es / percikan api / debu neon)
        ctx.fillStyle = petaCfg.particleColor || 'rgba(255,255,255,0.35)';
        for (const pt of partikelRef.current) {
          const px = ((pt.rx + tickAnim * 0.012 * pt.sp) % 1) * mw * tilePx;
          const py = ((pt.ry + tickAnim * 0.018 * pt.sp) % 1) * mh * tilePx;
          ctx.beginPath();
          ctx.arc(px, py, pt.sz, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();

        // Indikator kompas penunjuk target (hanya mode drone follow)
        if (modeDrone === 'ikut' && targetK?.hidup) {
          const sayaBawa = Boolean(bomByHolder[targetK.id]);
          let targetPanah = null;
          if (sayaBawa) {
            let bestD = Infinity;
            for (const o of karakter) {
              if (!o.hidup || o.id === targetK.id || bomByHolder[o.id]) continue;
              const d = Math.hypot(o.x - targetK.x, o.y - targetK.y);
              if (d < bestD) { bestD = d; targetPanah = o; }
            }
          } else if (bomList[0]) {
            targetPanah = karakter.find((k) => k.id === bomList[0].pemegangId && k.hidup);
          }

          if (targetPanah) {
            const ang = Math.atan2(targetPanah.y - targetK.y, targetPanah.x - targetK.x);
            const sx = (interpRef.current[targetK.id]?.x ?? targetK.x) * tilePx + offsetX;
            const sy = (interpRef.current[targetK.id]?.y ?? targetK.y) * tilePx + offsetY;
            const distOrbit = 78;
            const ax = sx + Math.cos(ang) * distOrbit;
            const ay = sy + Math.sin(ang) * distOrbit;

            ctx.save();
            ctx.translate(ax, ay);
            ctx.rotate(ang);
            ctx.beginPath();
            ctx.moveTo(14, 0);
            ctx.lineTo(-8, -9);
            ctx.lineTo(-4, 0);
            ctx.lineTo(-8, 9);
            ctx.closePath();
            ctx.fillStyle = sayaBawa ? '#38BDF8' : '#EF4444';
            ctx.fill();
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#FFFFFF';
            ctx.stroke();
            ctx.restore();
          }
        }

        // Minimap Radar di pojok kanan atas
        const mCanvas = miniRef.current;
        if (showMinimap && mCanvas) {
          const mctx = mCanvas.getContext('2d');
          const mc = MINI_W / mw;
          const mr = MINI_H / mh;
          mctx.fillStyle = petaCfg.bgA || '#090F1F';
          mctx.fillRect(0, 0, MINI_W, MINI_H);
          for (let y = 0; y < mh; y++) {
            for (let x = 0; x < mw; x++) {
              const t = grid[y]?.[x];
              if (t === 1) {
                mctx.fillStyle = petaCfg.wallTop || '#64748B';
                mctx.fillRect(x * mc, y * mr, mc, mr);
              } else if (t === 2 && petaCfg.iceB) {
                mctx.fillStyle = 'rgba(125, 211, 252, 0.32)';
                mctx.fillRect(x * mc, y * mr, mc, mr);
              } else if (t === 3 && petaCfg.accentA) {
                mctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
                mctx.fillRect(x * mc, y * mr, mc, mr);
              }
            }
          }
          for (const k of karakter) {
            if (!k.hidup) continue;
            const pegangBom = Boolean(bomByHolder[k.id]);
            mctx.beginPath();
            mctx.arc(k.x * mc, k.y * mr, pegangBom ? 5.5 : k.id === fokusId ? 4.4 : 3.2, 0, Math.PI * 2);
            mctx.fillStyle = pegangBom ? '#EF4444' : (k.warna || '#FFFFFF');
            mctx.fill();
            if (pegangBom || k.id === fokusId) {
              mctx.lineWidth = 1.6;
              mctx.strokeStyle = pegangBom ? '#FACC15' : '#FFFFFF';
              mctx.stroke();
            }
          }
        }
      }
      raf = requestAnimationFrame(gambar);
    };

    raf = requestAnimationFrame(gambar);
    return () => cancelAnimationFrame(raf);
  }, [fokusId, modeDrone, showMinimap]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950">
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="h-full w-full object-contain"
      />
      {showMinimap && (
        <div className="pointer-events-none absolute right-3 top-3 overflow-hidden rounded-xl border-2 border-white/25 bg-slate-900/90 p-1 shadow-xl">
          <div className="mb-0.5 flex items-center justify-between px-1 text-[9px] font-extrabold uppercase tracking-wider text-slate-300">
            <span>🗺️ RADAR BOM</span>
            <span>DRONE</span>
          </div>
          <canvas ref={miniRef} width={MINI_W} height={MINI_H} className="block rounded-lg" />
        </div>
      )}
    </div>
  );
}

export default function Bomberman({ s, arenaKontrol }) {
  const { aksi, idPemain } = usePermainan();
  const lastEmitRef = useRef({ dx: 0, dy: 0, t: 0 });
  const joystickSize = useUkuranJoystick('online');
  const saya = (s.karakter || []).find((k) => k.id === idPemain);

  useEffect(() => {
    if (s.fase === 'main') putarSuara('startTimer', { volume: 0.7 });
    else if (s.fase === 'selesai') putarSuara('score95', { volume: 0.85 });
  }, [s.fase]);

  const kirimGerak = ({ dx, dy }) => {
    if (s.fase !== 'main' || s.penonton || !s.sayaHidup) return;
    const now = Date.now();
    const prev = lastEmitRef.current;
    const berubahBanyak = Math.hypot(dx - prev.dx, dy - prev.dy) >= 0.1 || (dx === 0 && dy === 0 && (prev.dx !== 0 || prev.dy !== 0));
    if (!berubahBanyak && now - prev.t < 48) return;
    lastEmitRef.current = { dx, dy, t: now };
    aksi('gerak', { dx, dy });
  };

  const picuDash = () => {
    if (s.fase !== 'main' || s.penonton || !s.sayaHidup) return;
    getar(24, 'impactMedium');
    putarSuara('whoosh', { volume: 0.8 });
    aksi('oper', {});
  };

  useEffect(() => {
    const tekan = new Set();
    const hitung = () => {
      let dx = 0;
      let dy = 0;
      if (tekan.has('arrowleft') || tekan.has('a')) dx -= 1;
      if (tekan.has('arrowright') || tekan.has('d')) dx += 1;
      if (tekan.has('arrowup') || tekan.has('w')) dy -= 1;
      if (tekan.has('arrowdown') || tekan.has('s')) dy += 1;
      kirimGerak({ dx, dy });
    };
    const onDown = (e) => {
      const k = e.key.toLowerCase();
      if (k === ' ') { e.preventDefault(); picuDash(); return; }
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
        tekan.add(k);
        hitung();
      }
    };
    const onUp = (e) => {
      const k = e.key.toLowerCase();
      if (tekan.delete(k)) hitung();
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => { window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); };
  });

  const bomTerdekat = (s.bomAktif || [])[0];
  const pegangBom = Boolean(s.sayaBawaBom);

  return (
    <WadahLandscape aktif>
      {(rotasi) => (
        <div className="relative h-full w-full overflow-hidden bg-slate-950 text-white">
          <KanvasBombermanDrone state={s} fokusId={idPemain} modeDrone="ikut" showMinimap />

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

          {/* HUD Status Bomb Tag Atas Tengah */}
          <div className="pointer-events-none fixed left-1/2 top-2.5 z-20 flex max-w-[65vw] -translate-x-1/2 flex-col items-center gap-1">
            <div className={`flex items-center gap-2.5 rounded-2xl border px-4 py-1.5 text-xs font-extrabold shadow-lg ${
              pegangBom ? 'border-rose-400 bg-rose-600/95 text-white' : 'border-white/15 bg-slate-900/85 text-white'
            }`}>
              <span>{pegangBom ? '🚨 BOM DI KAMU! KEJAR & SENTUH TEMAN!' : `💣 ${(s.hidup || []).length} Hidup`}</span>
              {bomTerdekat && (
                <>
                  <span className="opacity-40">·</span>
                  <span className="tabular-nums text-amber-300">🔥 {(bomTerdekat.sisaMs / 1000).toFixed(1)}d</span>
                </>
              )}
              <span className="opacity-40">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums text-sky-300">
                ⏱️ <Detik sisaMs={s.sisaMs} versi={s._n} />d
              </span>
            </div>
            {s.peristiwa && (
              <p className="truncate rounded-full bg-slate-900/80 px-3 py-0.5 text-[11px] font-bold text-slate-200">
                {s.peristiwa}
              </p>
            )}
          </div>

          {s.fase === 'selesai' && (
            <div className="absolute inset-0 z-30 grid place-items-center bg-slate-950/80">
              <div className="anim-pop rounded-3xl border border-white/20 bg-slate-900 px-8 py-6 text-center shadow-2xl">
                <p className="text-4xl">💥</p>
                <p className="mt-2 font-display text-2xl font-extrabold text-amber-300">
                  {s.pemenangNama ? `Juara: ${s.pemenangNama}!` : 'Pertarungan Selesai!'}
                </p>
              </div>
            </div>
          )}

          {!s.penonton && s.fase === 'main' && !s.sayaHidup && (
            <div className="pointer-events-none absolute left-1/2 top-20 z-20 -translate-x-1/2 rounded-full bg-rose-600/90 px-4 py-1 text-xs font-extrabold shadow">
              💀 Kamu terkena ledakan — memantau dari kamera drone
            </div>
          )}

          {/* Joystick EKSTRA BESAR Kiri Bawah + Tombol KEJAR/SPRINT Besar Kanan Bawah */}
          {!s.penonton && s.fase === 'main' && s.sayaHidup && (
            <>
              <div className="absolute bottom-6 left-6 z-20">
                <Joystick
                  size={Math.min(220, Math.round(joystickSize * 1.24))}
                  hitPadding={28}
                  warna={pegangBom ? '#EF4444' : (saya?.warna || '#3B82F6')}
                  label={pegangBom ? 'KEJAR!' : 'LARI'}
                  rotasiLandscape={rotasi}
                  onGerak={kirimGerak}
                />
              </div>

              <button
                type="button"
                disabled={!s.sayaDashSiap}
                onPointerDown={(e) => { e.preventDefault(); picuDash(); }}
                style={{ touchAction: 'none' }}
                aria-label={pegangBom ? 'Kejar dan oper bom' : 'Sprint menghindar'}
                className={`absolute bottom-6 right-6 z-20 grid h-28 w-28 place-items-center rounded-full border-4 text-white transition active:scale-90 disabled:opacity-45 ${
                  pegangBom
                    ? 'border-amber-300 bg-gradient-to-br from-rose-500 to-orange-600 shadow-[0_0_32px_rgba(239,68,68,0.85)]'
                    : 'border-sky-300 bg-gradient-to-br from-sky-500 to-blue-700 shadow-[0_0_28px_rgba(14,165,233,0.75)]'
                }`}
              >
                <div className="flex flex-col items-center">
                  {pegangBom ? <Flame className="h-9 w-9" /> : <Zap className="h-9 w-9" />}
                  <span className="mt-1 text-xs font-black tracking-wide">
                    {pegangBom ? 'OPER!' : 'SPRINT'}
                  </span>
                </div>
              </button>
            </>
          )}
        </div>
      )}
    </WadahLandscape>
  );
}
