// ============================================================
// components/lobby/PilihMode.jsx — Pemilih mode permainan di lobby
// 3 mode: Dahi Kata (Heads Up!), Siapa Penyusup? (Undercover),
// Bom Chaos (Picoboom). Host memilih, semua klien sinkron via socket.
// ============================================================
import useSoket from '../../hooks/useSoket';

const DAFTAR_MODE = [
  {
    id: 'dahi-kata',
    emoji: '🙌',
    judul: 'Dahi Kata',
    deskripsi: 'HP di dahi, teman kasih petunjuk. Miring ke bawah = benar!',
    warna: 'from-violet-500 to-fuchsia-500',
  },
  {
    id: 'penyusup',
    emoji: '🕵️',
    judul: 'Siapa Penyusup?',
    deskripsi: 'Satu orang dapat kata berbeda yang mirip. Deduksi & voting!',
    warna: 'from-cyan-500 to-emerald-500',
  },
  {
    id: 'bom-chaos',
    emoji: '💣',
    judul: 'Bom Chaos',
    deskripsi: 'Oper HP sebelum bom meledak + tantangan konyol. Siap?!',
    warna: 'from-orange-500 to-red-500',
  },
];

export default function PilihMode({ modeAktif }) {
  const { pilihMode } = useSoket();

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-black text-white/80">🎮 Pilih Mode Permainan</h2>
      {DAFTAR_MODE.map((mode) => {
        const dipilih = mode.id === modeAktif;
        return (
          <button
            key={mode.id}
            onClick={() => pilihMode(mode.id)}
            className={`kartu-mode bg-gradient-to-r ${mode.warna} ${dipilih ? 'ring-4 ring-[var(--kuning)] scale-[1.02]' : 'opacity-80'}`}
          >
            <div className="flex items-center gap-4 text-left">
              <span className="text-4xl">{mode.emoji}</span>
              <div>
                <p className="text-xl font-black">
                  {mode.judul} {dipilih && '✓'}
                </p>
                <p className="text-sm font-bold text-white/80">{mode.deskripsi}</p>
              </div>
            </div>
          </button>
        );
      })}
    </section>
  );
}
