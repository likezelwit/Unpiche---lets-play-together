// ============================================================
// components/lobby/DaftarPemain.jsx — Daftar pemain real-time di lobby
// Menampilkan avatar, nama, dan status siap (✅/⏳).
// Data datang dari event `lobby:state` (snapshot Redis di server).
// ============================================================
export default function DaftarPemain({ pemain = [] }) {
  return (
    <section className="rounded-3xl bg-white/5 p-4">
      <h2 className="mb-3 flex items-center justify-between font-black text-white/80">
        <span>👥 Pemain ({pemain.length})</span>
        <span className="text-xs font-bold text-[var(--tosca)]">
          {pemain.filter((p) => p.siap).length}/{pemain.length} siap
        </span>
      </h2>

      <ul className="grid grid-cols-2 gap-3">
        {pemain.map((p, indeks) => (
          <li
            key={p.userId ?? indeks}
            className={`chip-pemain anim-pop transition-all ${p.siap ? 'border-2 border-[var(--tosca)]' : 'opacity-70'}`}
            style={{ animationDelay: `${indeks * 60}ms` }}
          >
            <span className="text-2xl">{p.avatar?.emoji ?? '😎'}</span>
            <span className="flex-1 truncate font-bold">{p.namaPanggilan}</span>
            <span aria-hidden>{p.siap ? '✅' : '⏳'}</span>
          </li>
        ))}
      </ul>

      {pemain.length < 2 && (
        <p className="mt-3 text-center text-sm font-bold text-[var(--kuning)]">
          Tunggu teman gabung lewat kode room ya! 📣
        </p>
      )}
    </section>
  );
}
