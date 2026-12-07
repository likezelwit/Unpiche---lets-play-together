'use client';
// components/gambar/KanvasGambar.jsx — Kanvas gambar vektor multipenunjuk:
// 1 jari menggambar, 2 jari pan + cubit zoom ala ibisPaint. Alat gambar selalu di sisi KIRI.
// Mendukung mode layar penuh & rotasi landscape otomatis saat viewport portrait.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Undo2, Trash2 } from 'lucide-react';
import { putarSuara } from '@/lib/efek';

export const LOGICAL_W = 800;
export const LOGICAL_H = 500;

const PALET = [
  '#1A1033', '#EF4444', '#F97316', '#EAB308', '#22C55E',
  '#06B6D4', '#3B82F6', '#8B5CF6', '#EC4899', '#78350F', '#FFFFFF',
];

const KUAS = [
  { id: 'spidol', label: 'Spidol', ikon: '🖊️' },
  { id: 'pensil', label: 'Pensil', ikon: '✏️' },
  { id: 'kuas', label: 'Kuas', ikon: '🖌️' },
  { id: 'penghapus', label: 'Hapus', ikon: '🧽' },
];

const UKURAN = [4, 10, 18, 30];

export function renderStrokesKeCanvas(canvas, strokes = []) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  for (const st of strokes) {
    if (!st || !Array.isArray(st.titik) || st.titik.length === 0) continue;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const isHapus = st.tipe === 'penghapus';
    ctx.strokeStyle = isHapus ? '#FFFFFF' : (st.warna || '#1A1033');
    ctx.fillStyle = ctx.strokeStyle;

    if (st.tipe === 'kuas') {
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = (st.ukuran || 8) * 1.6;
    } else if (st.tipe === 'pensil') {
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = Math.max(2, (st.ukuran || 6) * 0.55);
    } else if (isHapus) {
      ctx.globalAlpha = 1;
      ctx.lineWidth = (st.ukuran || 10) * 1.9;
    } else {
      ctx.globalAlpha = 1;
      ctx.lineWidth = st.ukuran || 6;
    }

    const pts = st.titik;
    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0][0], pts[0][1], ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2;
        const my = (pts[i][1] + pts[i + 1][1]) / 2;
        ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last[0], last[1]);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function strokesKeDataUrl(strokes = [], ukuran = 512) {
  if (typeof document === 'undefined' || !Array.isArray(strokes) || strokes.length === 0) return null;
  const src = document.createElement('canvas');
  src.width = LOGICAL_W;
  src.height = LOGICAL_H;
  renderStrokesKeCanvas(src, strokes);

  const dst = document.createElement('canvas');
  dst.width = ukuran;
  dst.height = ukuran;
  const dctx = dst.getContext('2d');
  if (!dctx) return null;
  dctx.fillStyle = '#FFFFFF';
  dctx.fillRect(0, 0, ukuran, ukuran);

  const pad = Math.round(ukuran * 0.04);
  const avail = ukuran - pad * 2;
  const skala = Math.min(avail / LOGICAL_W, avail / LOGICAL_H);
  const dw = Math.round(LOGICAL_W * skala);
  const dh = Math.round(LOGICAL_H * skala);
  const dx = Math.round((ukuran - dw) / 2);
  const dy = Math.round((ukuran - dh) / 2);
  dctx.drawImage(src, dx, dy, dw, dh);

  for (const q of [0.85, 0.72, 0.56]) {
    const out = dst.toDataURL('image/jpeg', q);
    if (out.length <= 185000) return out;
  }
  return dst.toDataURL('image/jpeg', 0.45);
}

export function KanvasTampil({ strokes = [], className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    renderStrokesKeCanvas(ref.current, strokes);
  }, [strokes]);

  return (
    <div className={`relative flex items-center justify-center overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_14px_30px_-10px_rgba(15,23,42,0.14)] ${className}`}>
      <canvas
        ref={ref}
        width={LOGICAL_W}
        height={LOGICAL_H}
        className="h-full w-full object-contain"
      />
    </div>
  );
}

export default function KanvasGambar({
  strokes = [],
  onStrokesChange,
  onStrokeLive,
  onStrokeEnd,
  onUndo,
  onBersih,
  rotasiLandscape = false,
  penuh = false,
  className = '',
}) {
  const areaRef = useRef(null);
  const canvasRef = useRef(null);

  const [warna, setWarna] = useState('#1A1033');
  const [tipe, setTipe] = useState('spidol');
  const [ukuran, setUkuran] = useState(8);
  const [lokalAktif, setLokalAktif] = useState(null); // stroke yang sedang digambar saat ini

  // Viewport pan + zoom untuk fitur 2 jari ala ibisPaint
  const [view, setView] = useState({ x: 0, y: 0, zoom: 1 });
  const viewRef = useRef(view);
  viewRef.current = view;

  const pointersRef = useRef(new Map());
  const gestureRef = useRef(null); // state 2 jari { dist, midX, midY, startView }
  const strokeRef = useRef(null);
  const mulaiPointerMs = useRef(0);
  const lastEmitRef = useRef(0);

  // Render canvas gabungan strokes server/state + stroke aktif lokal
  useEffect(() => {
    const daftar = lokalAktif ? [...strokes.filter((x) => x.sid !== lokalAktif.sid), lokalAktif] : strokes;
    renderStrokesKeCanvas(canvasRef.current, daftar);
  }, [strokes, lokalAktif]);

  const clientKeLokalArea = useCallback((clientX, clientY) => {
    const el = areaRef.current;
    if (!el) return { x: 0, y: 0, w: 1, h: 1 };
    const rect = el.getBoundingClientRect();
    if (rotasiLandscape) {
      // Container diputar CSS 90deg searah jarum jam
      return {
        x: clientY - rect.top,
        y: rect.right - clientX,
        w: rect.height || 1,
        h: rect.width || 1,
      };
    }
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
      w: rect.width || 1,
      h: rect.height || 1,
    };
  }, [rotasiLandscape]);

  const lokalAreaKeKanvas = useCallback((lx, ly, w, h) => {
    const v = viewRef.current;
    // Skala dasar kanvas fit-contain di tengah areaRef sebelum zoom/pan
    const baseScale = Math.min(w / LOGICAL_W, h / LOGICAL_H);
    const drawnW = LOGICAL_W * baseScale;
    const drawnH = LOGICAL_H * baseScale;
    const originX = (w - drawnW) / 2;
    const originY = (h - drawnH) / 2;

    // Transform yang dipakai CSS pada wrapper kanvas: translate(view.x, view.y) scale(view.zoom) dengan origin center
    const cx = w / 2;
    const cy = h / 2;
    const unzoomedX = (lx - cx - v.x) / v.zoom + cx;
    const unzoomedY = (ly - cy - v.y) / v.zoom + cy;

    const kx = Math.max(0, Math.min(LOGICAL_W, (unzoomedX - originX) / baseScale));
    const ky = Math.max(0, Math.min(LOGICAL_H, (unzoomedY - originY) / baseScale));
    return [Math.round(kx), Math.round(ky)];
  }, []);

  const jarak2 = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

  const onPointerDown = (e) => {
    if (e.button && e.button !== 0) return;
    e.preventDefault();
    try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch {}
    const loc = clientKeLokalArea(e.clientX, e.clientY);
    pointersRef.current.set(e.pointerId, loc);

    if (pointersRef.current.size === 1) {
      mulaiPointerMs.current = Date.now();
      const pt = lokalAreaKeKanvas(loc.x, loc.y, loc.w, loc.h);
      const baru = {
        sid: `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        warna,
        ukuran,
        tipe,
        titik: [pt],
      };
      strokeRef.current = baru;
      setLokalAktif(baru);
    } else if (pointersRef.current.size >= 2) {
      // Jari kedua menyentuh → masuk mode 2-jari pan & zoom! Batalkan goresan bila baru saja menyentuh < 120ms.
      if (strokeRef.current && Date.now() - mulaiPointerMs.current < 140) {
        strokeRef.current = null;
        setLokalAktif(null);
      } else if (strokeRef.current) {
        const selesai = strokeRef.current;
        strokeRef.current = null;
        setLokalAktif(null);
        onStrokeEnd?.(selesai);
      }
      const pts = Array.from(pointersRef.current.values());
      gestureRef.current = {
        dist: Math.max(10, jarak2(pts[0], pts[1])),
        midX: (pts[0].x + pts[1].x) / 2,
        midY: (pts[0].y + pts[1].y) / 2,
        w: loc.w,
        h: loc.h,
        startView: { ...viewRef.current },
      };
    }
  };

  const onPointerMove = (e) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    e.preventDefault();
    const loc = clientKeLokalArea(e.clientX, e.clientY);
    pointersRef.current.set(e.pointerId, loc);

    if (pointersRef.current.size >= 2 && gestureRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const newDist = Math.max(10, jarak2(pts[0], pts[1]));
      const newMidX = (pts[0].x + pts[1].x) / 2;
      const newMidY = (pts[0].y + pts[1].y) / 2;
      const g = gestureRef.current;
      const ratio = newDist / g.dist;
      const nextZoom = Math.max(0.65, Math.min(4.0, g.startView.zoom * ratio));

      const cx = g.w / 2;
      const cy = g.h / 2;
      // Jaga titik tengah cubitan tetap di bawah jari saat zoom + pan
      const dx = newMidX - g.midX;
      const dy = newMidY - g.midY;
      const scaleDiff = nextZoom / g.startView.zoom;
      const nextX = (g.midX - cx) * (1 - scaleDiff) + g.startView.x * scaleDiff + dx;
      const nextY = (g.midY - cy) * (1 - scaleDiff) + g.startView.y * scaleDiff + dy;
      setView({ x: nextX, y: nextY, zoom: nextZoom });
      return;
    }

    if (pointersRef.current.size === 1 && strokeRef.current) {
      const pt = lokalAreaKeKanvas(loc.x, loc.y, loc.w, loc.h);
      const pts = strokeRef.current.titik;
      const last = pts[pts.length - 1];
      if (last && Math.hypot(pt[0] - last[0], pt[1] - last[1]) < 4) return;
      const updated = { ...strokeRef.current, titik: [...pts, pt] };
      strokeRef.current = updated;
      setLokalAktif(updated);

      const now = Date.now();
      if (onStrokeLive && now - lastEmitRef.current >= 180) {
        lastEmitRef.current = now;
        onStrokeLive(updated);
      }
    }
  };

  const lepasPointer = (e) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) gestureRef.current = null;
    if (pointersRef.current.size === 0 && strokeRef.current) {
      const selesai = strokeRef.current;
      strokeRef.current = null;
      setLokalAktif(null);
      if (onStrokesChange) {
        onStrokesChange([...strokes.filter((x) => x.sid !== selesai.sid), selesai]);
      }
      onStrokeEnd?.(selesai);
    }
  };

  const onWheel = (e) => {
    const faktor = e.deltaY < 0 ? 1.12 : 0.9;
    setView((v) => ({ ...v, zoom: Math.max(0.65, Math.min(4.0, v.zoom * faktor)) }));
  };

  const resetView = () => {
    putarSuara('reset', { volume: 0.55 });
    setView({ x: 0, y: 0, zoom: 1 });
  };

  return (
    <div className={`flex min-h-0 flex-1 flex-row gap-2 overflow-hidden ${className}`}>
      {/* ALAT GAMBAR DI SISI KIRI (selalu di kiri, baik normal maupun fullscreen landscape) */}
      <aside
        aria-label="Alat gambar"
        className={`no-scrollbar flex shrink-0 flex-col items-center gap-1.5 overflow-y-auto rounded-2xl border border-slate-200/90 bg-white/95 p-1.5 text-slate-900 shadow-[0_10px_24px_-8px_rgba(15,23,42,0.14)] backdrop-blur-md ${penuh ? 'w-[74px]' : 'w-[66px]'}`}
      >
        {/* Jenis Kuas */}
        <div className="grid w-full grid-cols-2 gap-1">
          {KUAS.map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => { putarSuara('panelTap1', { volume: 0.55 }); setTipe(k.id); }}
              title={k.label}
              aria-label={k.label}
              aria-pressed={tipe === k.id}
              className={`grid h-8 place-items-center rounded-xl border text-sm transition active:scale-95 ${
                tipe === k.id
                  ? 'border-[#2563EB] bg-blue-50 shadow-sm ring-1 ring-[#2563EB]'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
              }`}
            >
              {k.ikon}
            </button>
          ))}
        </div>

        {/* Ukuran Kuas */}
        <div className="flex w-full flex-col gap-1 border-t border-slate-200 pt-1">
          <div className="grid grid-cols-2 gap-1">
            {UKURAN.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => { putarSuara('panelTap1', { volume: 0.5 }); setUkuran(sz); }}
                aria-label={`Ukuran ${sz}`}
                aria-pressed={ukuran === sz}
                className={`grid h-7 place-items-center rounded-xl border transition active:scale-95 ${
                  ukuran === sz ? 'border-[#2563EB] bg-[#2563EB]' : 'border-slate-200 bg-slate-50'
                }`}
              >
                <span
                  className="rounded-full"
                  style={{
                    width: Math.max(4, Math.min(18, sz * 0.55)),
                    height: Math.max(4, Math.min(18, sz * 0.55)),
                    background: ukuran === sz ? '#FFFFFF' : '#0F172A',
                  }}
                />
              </button>
            ))}
          </div>
        </div>

        {/* Warna */}
        <div className="grid w-full grid-cols-2 gap-1 border-t border-slate-200 pt-1">
          {PALET.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => { putarSuara('panelTap1', { volume: 0.55 }); setWarna(hex); if (tipe === 'penghapus') setTipe('spidol'); }}
              aria-label={`Warna ${hex}`}
              className={`h-6 w-full rounded-lg border border-slate-300 transition active:scale-95 ${
                warna === hex && tipe !== 'penghapus' ? 'scale-105 ring-2 ring-[#2563EB] ring-offset-1' : ''
              }`}
              style={{ background: hex }}
            />
          ))}
        </div>

        {/* Aksi Kanvas: Undo, Bersih, Reset Zoom */}
        <div className="mt-auto flex w-full flex-col gap-1 border-t border-slate-200 pt-1">
          <button
            type="button"
            onClick={() => { putarSuara('reset', { volume: 0.65 }); onUndo?.(); }}
            title="Urungkan goresan"
            aria-label="Urungkan"
            className="flex h-8 w-full items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 text-[11px] font-extrabold text-slate-800 hover:bg-slate-100 active:scale-95"
          >
            <Undo2 className="h-3.5 w-3.5 shrink-0" />
          </button>
          <button
            type="button"
            onClick={() => { putarSuara('poof', { volume: 0.7 }); onBersih?.(); }}
            title="Bersihkan kanvas"
            aria-label="Bersihkan kanvas"
            className="flex h-8 w-full items-center justify-center gap-1 rounded-xl bg-rose-500 text-[11px] font-extrabold text-white shadow-sm hover:bg-rose-400 active:scale-95"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" />
          </button>
          <button
            type="button"
            onClick={resetView}
            title="Reset zoom 100%"
            className="h-7 w-full rounded-xl bg-emerald-500/15 text-[10px] font-extrabold tabular-nums text-emerald-700 hover:bg-emerald-500/25 active:scale-95"
          >
            {Math.round(view.zoom * 100)}%
          </button>
        </div>
      </aside>

      {/* KANVAS PUTIH DENGAN 2-JARI PAN & ZOOM */}
      <div
        ref={areaRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={lepasPointer}
        onPointerCancel={lepasPointer}
        onWheel={onWheel}
        onContextMenu={(e) => e.preventDefault()}
        style={{ touchAction: 'none' }}
        className="relative min-h-0 flex-1 overflow-hidden rounded-3xl border border-slate-300/80 bg-slate-200/85 shadow-inner"
      >
        <div
          className="flex h-full w-full items-center justify-center"
          style={{
            transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.zoom})`,
            transformOrigin: 'center center',
          }}
        >
          <canvas
            ref={canvasRef}
            width={LOGICAL_W}
            height={LOGICAL_H}
            className="max-h-full max-w-full rounded-xl border border-slate-300 bg-white shadow-md"
            style={{ aspectRatio: `${LOGICAL_W} / ${LOGICAL_H}` }}
          />
        </div>
        <span className="pointer-events-none absolute bottom-2 right-2 rounded-full border border-slate-300/80 bg-white/90 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-700 shadow-sm backdrop-blur-sm">
          ✌️ 2 jari geser & zoom
        </span>
      </div>
    </div>
  );
}
