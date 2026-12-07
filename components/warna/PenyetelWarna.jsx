'use client';
// Slider racik warna (Rona / Pekat / Terang). Terkontrol: induk memegang nilai [h, s, l].
import { hslKeHex } from '@/engine/warna.js';

export const RACIK_AWAL = [200, 50, 50];

function Slider({ label, nilai, maks, latar, onUbah }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="flex justify-between text-xs font-extrabold tracking-wide text-white/90">
        <span>{label}</span>
        <span className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[11px] tabular-nums">{nilai}</span>
      </span>
      <input
        type="range"
        min={0}
        max={maks}
        value={nilai}
        onChange={(e) => onUbah(Number(e.target.value))}
        aria-label={label}
        className="slider-warna"
        style={{ background: latar }}
      />
    </label>
  );
}

export default function PenyetelWarna({ hsl, onUbah, disabled }) {
  const [h, s, l] = hsl;
  const set = (i, v) => { const b = [...hsl]; b[i] = v; onUbah(b); };
  return (
    <div className={`flex flex-col gap-2.5 ${disabled ? 'pointer-events-none opacity-50' : ''}`}>
      <Slider
        label="Rona (Hue)"
        nilai={h}
        maks={360}
        latar="linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)"
        onUbah={(v) => set(0, v)}
      />
      <Slider
        label="Kepekatan (Saturation)"
        nilai={s}
        maks={100}
        latar={`linear-gradient(90deg,${hslKeHex(h, 0, l)},${hslKeHex(h, 100, l)})`}
        onUbah={(v) => set(1, v)}
      />
      <Slider
        label="Kecerahan (Lightness)"
        nilai={l}
        maks={100}
        latar={`linear-gradient(90deg,#000,${hslKeHex(h, s, 50)},#fff)`}
        onUbah={(v) => set(2, v)}
      />
    </div>
  );
}
