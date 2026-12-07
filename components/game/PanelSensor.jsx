'use client';
// Indikator uji sensor miring: jarum bergerak ke kiri (miring ke bawah = BENAR) atau kanan (ke atas = LEWATI).
export default function PanelSensor({ status, nilai, terakhir, macet }) {
  if (status === 'tidakAda') {
    return (
      <p className="rounded-2xl border border-rose-400/35 bg-rose-500/20 p-3 text-center text-xs font-bold text-rose-100 sm:text-sm">
        Perangkat ini tidak punya sensor gerak — gunakan tombol di layar saat bermain.
      </p>
    );
  }
  if (status === 'ditolak') {
    return (
      <p className="rounded-2xl border border-rose-400/35 bg-rose-500/20 p-3 text-center text-xs font-bold text-rose-100 sm:text-sm">
        Izin sensor ditolak. Aktifkan di pengaturan browser, atau gunakan tombol di layar.
      </p>
    );
  }
  if (status === 'belum') {
    return (
      <p className="rounded-2xl border border-white/15 bg-white/10 p-3 text-center text-xs font-bold text-white/85 sm:text-sm">
        Ketuk “Mulai” untuk mengaktifkan sensor miring.
      </p>
    );
  }
  const v = Math.max(-1, Math.min(1, nilai || 0));
  const pos = 50 + v * 50;
  const arahUji = terakhir === 'bawah' || v <= -0.58 ? 'bawah' : terakhir === 'atas' || v >= 0.58 ? 'atas' : null;
  return (
    <div className="rounded-2xl border border-white/15 bg-slate-950/50 p-3.5 text-white backdrop-blur-md" aria-label="Uji sensor">
      <p className="mb-2.5 text-center text-xs font-extrabold sm:text-sm">
        {macet
          ? '⚠️ Sensor belum merespons — tombol cadangan otomatis tampil'
          : arahUji === 'bawah'
            ? '✅ Terbaca miring ke bawah (BENAR)'
            : arahUji === 'atas'
              ? '⏭️ Terbaca miring ke atas (LEWATI)'
              : 'Tes sensor: pegang tegak, miringkan ke bawah / atas'}
      </p>
      <div className="relative h-5 rounded-full border border-white/25 bg-gradient-to-r from-emerald-400 via-white/80 to-rose-500">
        <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-slate-900/50" />
        <div
          style={{ left: `${pos}%` }}
          className="absolute top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-slate-900 bg-amber-300 shadow-md transition-[left] duration-75"
        />
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] font-extrabold text-white/80">
        <span>⬇ Bawah = BENAR</span>
        <span>Atas = LEWATI ⬆</span>
      </div>
    </div>
  );
}
