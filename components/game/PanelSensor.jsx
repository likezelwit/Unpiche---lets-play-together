'use client';
// Indikator uji sensor miring: jarum bergerak ke kiri (miring ke bawah = BENAR) atau kanan (ke atas = LEWATI).
export default function PanelSensor({ status, nilai, terakhir, macet }) {
  if (status === 'tidakAda') return <p className="rounded-xl border-4 border-[#1A1033] bg-[#FF9A9A] p-3 text-center font-bold">Perangkat ini tidak punya sensor gerak — pakai tombol di layar.</p>;
  if (status === 'ditolak') return <p className="rounded-xl border-4 border-[#1A1033] bg-[#FF9A9A] p-3 text-center font-bold">Izin sensor ditolak. Aktifkan di Pengaturan browser, atau pakai tombol di layar.</p>;
  if (status === 'belum') return <p className="rounded-xl border-4 border-[#1A1033] bg-white p-3 text-center font-bold">Ketuk “Mulai” untuk mengaktifkan sensor.</p>;
  const v = Math.max(-1, Math.min(1, nilai || 0));
  const pos = 50 + v * 50;
  const arahUji = terakhir === 'bawah' || v <= -0.58 ? 'bawah' : terakhir === 'atas' || v >= 0.58 ? 'atas' : null;
  return (
    <div className="rounded-xl border-4 border-[#1A1033] bg-white p-3" aria-label="Uji sensor">
      <p className="mb-2 text-center text-sm font-black">
        {macet
          ? '⚠️ Sensor belum mengirim data — tombol cadangan otomatis tampil saat bermain'
          : arahUji === 'bawah'
            ? '✅ Terbaca miring ke bawah (BENAR)'
            : arahUji === 'atas'
              ? '⏭️ Terbaca miring ke atas (LEWATI)'
              : 'Tes sensor: pegang tegak, lalu miringkan ke bawah / atas'}
      </p>
      <div className="relative h-6 rounded-full border-4 border-[#1A1033] bg-gradient-to-r from-[#2EE6A6] via-white to-[#FF5C5C]">
        <div className="absolute inset-y-0 left-1/2 w-1 -translate-x-1/2 bg-[#1A1033]/40" />
        <div style={{ left: `${pos}%` }} className="absolute top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-[#1A1033] bg-[#FFE14D] transition-[left] duration-75" />
      </div>
      <div className="mt-1 flex justify-between text-xs font-black"><span>⬇ ke bawah = BENAR</span><span>ke atas = LEWATI ⬆</span></div>
    </div>
  );
}
