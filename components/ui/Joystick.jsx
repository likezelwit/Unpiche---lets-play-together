'use client';
// components/ui/Joystick.jsx — Joystick virtual presisi multi-touch berukuran besar & responsif,
// dengan area tangkap sentuhan lebar (+hitPad) serta kompensasi otomatis saat layar diputar CSS landscape.
import { useEffect, useRef, useState } from 'react';

export function useLandscapeLock(aktif = true) {
  const [isPortrait, setIsPortrait] = useState(false);

  useEffect(() => {
    const cek = () => setIsPortrait(window.innerHeight > window.innerWidth);
    cek();
    window.addEventListener('resize', cek);
    return () => window.removeEventListener('resize', cek);
  }, []);

  useEffect(() => {
    if (!aktif) return;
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
  }, [aktif]);

  return isPortrait;
}

/**
 * Hitung ukuran joystick otomatis berdasar viewport agar selalu besar & nyaman di HP maupun tablet.
 */
export function useUkuranJoystick(mode = 'online') {
  const [ukuran, setUkuran] = useState(mode === 'offline' ? 128 : 164);

  useEffect(() => {
    const ukur = () => {
      const sisiPendek = Math.min(window.innerWidth, window.innerHeight);
      if (mode === 'offline') {
        // 4 sudut pada 1 gadget: cukup besar agar nyaman untuk jempol, tapi tetap menyisakan ruang tengah
        setUkuran(Math.max(116, Math.min(148, Math.round(sisiPendek * 0.28))));
      } else {
        // Online 1 pemain per gadget: joystick arcade ekstra besar
        setUkuran(Math.max(146, Math.min(184, Math.round(sisiPendek * 0.36))));
      }
    };
    ukur();
    window.addEventListener('resize', ukur);
    return () => window.removeEventListener('resize', ukur);
  }, [mode]);

  return ukuran;
}

export function WadahLandscape({ aktif = true, className = '', children }) {
  const isPortrait = useLandscapeLock(aktif);
  const rotasi = aktif && isPortrait;

  return (
    <div className={`fixed inset-0 z-[104] overflow-hidden bg-slate-950 ${className}`}>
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
          {children(true)}
        </div>
      ) : (
        <div className="h-dvh w-screen">{children(false)}</div>
      )}
    </div>
  );
}

/**
 * Joystick virtual presisi multi-touch.
 * - `size`: diameter visual cincin joystick (default 156px — ekstra lega untuk jempol).
 * - `hitPadding`: area sentuh tak terlihat di luar cincin agar jari tidak mudah lepas saat menggeser cepat.
 * - `rotasiLandscape`: true bila berada di dalam WadahLandscape yang diputar CSS rotate(90deg).
 */
export default function Joystick({
  size = 156,
  hitPadding = 22,
  warna = '#3B82F6',
  label = '',
  rotasiLandscape = false,
  sudutPutar = 0,
  disabled = false,
  onGerak,
  className = '',
}) {
  const baseRef = useRef(null);
  const pointerIdRef = useRef(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, aktif: false, angle: 0 });
  const maxR = size * 0.37;

  const hitungVektor = (clientX, clientY) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rawX = clientX - cx;
    const rawY = clientY - cy;

    // Ubah koordinat layar ke koordinat lokal WadahLandscape bila sedang diputar CSS 90deg
    const lx = rotasiLandscape ? rawY : rawX;
    const ly = rotasiLandscape ? -rawX : rawY;

    const dist = Math.hypot(lx, ly);
    const clamped = Math.min(maxR, dist);
    const angVisual = Math.atan2(ly, lx);
    const kx = clamped * Math.cos(angVisual);
    const ky = clamped * Math.sin(angVisual);
    setKnob({ x: kx, y: ky, aktif: true, angle: angVisual });

    let dx = dist > 5 ? (lx / dist) * (clamped / maxR) : 0;
    let dy = dist > 5 ? (ly / dist) * (clamped / maxR) : 0;
    if (sudutPutar) {
      const rad = (sudutPutar * Math.PI) / 180;
      const rx = dx * Math.cos(rad) - dy * Math.sin(rad);
      const ry = dx * Math.sin(rad) + dy * Math.cos(rad);
      dx = rx;
      dy = ry;
    }
    const mag = Math.min(1, Math.hypot(dx, dy));
    onGerak?.({
      dx: Number(dx.toFixed(3)),
      dy: Number(dy.toFixed(3)),
      mag: Number(mag.toFixed(3)),
      angle: Math.atan2(dy, dx),
    });
  };

  const reset = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0, aktif: false, angle: 0 });
    onGerak?.({ dx: 0, dy: 0, mag: 0, angle: 0 });
  };

  const onDown = (e) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    if (pointerIdRef.current !== null) return;
    pointerIdRef.current = e.pointerId;
    try { e.currentTarget.setPointerCapture?.(e.pointerId); } catch {}
    hitungVektor(e.clientX, e.clientY);
  };

  const onMove = (e) => {
    if (disabled || pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    hitungVektor(e.clientX, e.clientY);
  };

  const onUp = (e) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    reset();
  };

  const knobSize = Math.round(size * 0.48);

  return (
    <div
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onContextMenu={(e) => e.preventDefault()}
      style={{
        padding: hitPadding,
        margin: -hitPadding,
        touchAction: 'none',
      }}
      className={`relative select-none ${disabled ? 'pointer-events-none opacity-35' : 'cursor-pointer'} ${className}`}
    >
      <div
        ref={baseRef}
        style={{
          width: size,
          height: size,
          borderColor: knob.aktif ? warna : 'rgba(255,255,255,0.34)',
          boxShadow: knob.aktif
            ? `0 0 28px ${warna}66, inset 0 0 22px rgba(255,255,255,0.12)`
            : '0 10px 28px rgba(0,0,0,0.5), inset 0 0 18px rgba(255,255,255,0.08)',
        }}
        aria-label={label || 'Joystick kendali'}
        className="relative grid place-items-center rounded-full border-[3px] bg-slate-950/75 transition-[border-color,box-shadow] duration-100"
      >
        {/* Cincin & panah arah arcade */}
        <div className="pointer-events-none absolute inset-3 rounded-full border border-white/15" />
        <span className="pointer-events-none absolute top-1.5 text-[10px] font-black text-white/35">▲</span>
        <span className="pointer-events-none absolute bottom-1.5 text-[10px] font-black text-white/35">▼</span>
        <span className="pointer-events-none absolute left-2 text-[10px] font-black text-white/35">◀</span>
        <span className="pointer-events-none absolute right-2 text-[10px] font-black text-white/35">▶</span>

        {/* Batang bayangan virtual */}
        {knob.aktif && (
          <div
            style={{
              width: Math.hypot(knob.x, knob.y),
              transform: `rotate(${(knob.angle * 180) / Math.PI}deg)`,
              transformOrigin: '0 50%',
              left: '50%',
              top: 'calc(50% - 4px)',
              background: `linear-gradient(90deg, transparent, ${warna}99)`,
            }}
            className="pointer-events-none absolute h-2 rounded-full"
          />
        )}

        {/* Knob Jempol 3D */}
        <div
          style={{
            width: knobSize,
            height: knobSize,
            background: `radial-gradient(circle at 32% 28%, #ffffff55, ${warna} 55%, #0f172a99 100%)`,
            transform: `translate3d(${knob.x}px, ${knob.y}px, 0) scale(${knob.aktif ? 1.1 : 1})`,
            boxShadow: knob.aktif
              ? `0 0 24px ${warna}, inset 0 3px 6px rgba(255,255,255,0.45)`
              : '0 6px 14px rgba(0,0,0,0.55), inset 0 3px 6px rgba(255,255,255,0.35)',
          }}
          className="pointer-events-none grid place-items-center rounded-full border-[3px] border-white/90 text-xs font-black text-white transition-transform duration-75"
        >
          {label ? <span className="truncate px-1 leading-none drop-shadow">{label}</span> : null}
        </div>
      </div>
    </div>
  );
}
