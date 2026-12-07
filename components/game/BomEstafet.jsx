'use client';
import { useEffect } from 'react';
import { ArrowRight, Flame } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { Pesan } from '@/components/ui';
import { ArenaHUD, ArenaKartu, ArenaLayar, ArenaPemainStrip } from '@/components/game/ArenaKit';
import { getar, mulaiTikTik, hentiTikTik, putarSuara } from '@/lib/efek';

export default function BomEstafet({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const sayaPegang = s.pemegangId === idPemain;
  const sayaHidup = s.hidup.some((h) => h.id === idPemain);

  // Loop suara "tik tik tik" selama bom aktif.
  useEffect(() => {
    if (s.bomAktif) { const henti = mulaiTikTik(); return henti; }
    hentiTikTik();
  }, [s.bomAktif, s.kategori]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => hentiTikTik(), []);

  useEffect(() => {
    if (s.fase === 'meledak') putarSuara('explosion', { volume: 0.95 });
    else if (s.fase === 'selesai') putarSuara('whistle', { volume: 0.75 });
  }, [s.fase]);

  if (s.fase === 'selesai') {
    const menang = s.pemenangIds.includes(idPemain);
    return (
      <ArenaLayar tema="bom">
        <Pesan emoji={menang ? '🏆' : '🎉'} judul={menang ? 'Kamu bertahan sampai akhir!' : 'Permainan selesai'} />
      </ArenaLayar>
    );
  }

  if (s.fase === 'meledak') {
    return (
      <ArenaLayar tema="bomKritis">
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <div className="anim-ledak text-[7.5rem] leading-none sm:text-[9rem]">💥</div>
          <h2 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
            {s.korbanId === idPemain ? 'Kamu Tersingkir!' : `${s.korbanNama} Tersingkir!`}
          </h2>
          <p className="rounded-full bg-white/15 px-4 py-1 text-sm font-extrabold text-rose-100">
            Sisa {s.hidup.length} pemain bertahan
          </p>
        </div>
      </ArenaLayar>
    );
  }

  return (
    <ArenaLayar tema={sayaPegang ? 'bomKritis' : 'bom'}>
      <ArenaHUD
        ikon="🧨"
        judul={meta?.nama || 'Bom Estafet'}
        sub={`${s.hidup.length} pemain bertahan`}
        kanan={
          sayaPegang ? (
            <span className="anim-denyut inline-flex items-center gap-1 rounded-2xl bg-amber-400 px-3 py-1 text-xs font-black text-slate-950">
              <Flame className="h-3.5 w-3.5" />
              <span>DI TANGANMU!</span>
            </span>
          ) : null
        }
      />

      <ArenaPemainStrip
        pemain={s.hidup}
        idPemain={idPemain}
        aktifId={s.pemegangId}
      />

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 text-center">
        <div className="relative grid h-28 w-28 place-items-center rounded-full bg-rose-500/20 ring-4 ring-rose-400/35 sm:h-32 sm:w-32">
          <div className="anim-goyang text-6xl sm:text-7xl">🧨</div>
        </div>

        <p className="text-sm font-extrabold text-rose-100 sm:text-base">
          {sayaPegang ? 'Tik tik tik… sebut satu jawaban, lalu cepat oper!' : `Bom sedang di tangan ${s.pemegangNama}`}
        </p>

        <ArenaKartu varian="kacaTerang" key={s.kategori} className="anim-pop w-full !p-4">
          <span className="inline-block rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-rose-700">
            Kategori
          </span>
          <p className="mt-1 font-display text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl">
            {s.kategori}
          </p>
        </ArenaKartu>
      </div>

      <div className="shrink-0">
        {sayaPegang && sayaHidup ? (
          <div className="no-scrollbar grid max-h-[34dvh] grid-cols-2 gap-2 overflow-y-auto pr-0.5">
            {s.hidup.filter((h) => h.id !== idPemain).map((h) => (
              <button
                key={h.id}
                type="button"
                disabled={h.id === s.pengoperId && s.hidup.length > 2}
                onClick={() => {
                  getar(30, 'impactMedium');
                  putarSuara('whoosh', { volume: 0.8 });
                  aksi('oper', { id: h.id });
                }}
                className="flex min-h-[50px] items-center justify-between gap-2 rounded-2xl bg-amber-400 px-3.5 py-2.5 text-left text-sm font-extrabold text-slate-950 shadow-lg transition hover:bg-amber-300 active:scale-95 disabled:opacity-35"
              >
                <span className="truncate">{h.avatar} {h.nama}</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-center text-sm font-extrabold text-white/90 backdrop-blur-sm">
            {sayaHidup ? 'Jangan sampai bom meledak di tanganmu!' : '👻 Kamu sudah tersingkir — pantau permainan'}
          </div>
        )}
      </div>
    </ArenaLayar>
  );
}
