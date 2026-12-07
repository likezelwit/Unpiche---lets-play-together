'use client';
// Suara Terbalik versi 1 HP — alur revisi:
// pembicara rekam kalimat → animasi "Lagi dibalik…" → card VN → pemain lain "tiru" → rekam tiruan → balik → card VN tiruan → nilai.
import { useEffect, useRef, useState } from 'react';
import { Mic, RotateCcw, Square, Volume2 } from 'lucide-react';
import { Tombol } from '@/components/ui';
import { ArenaHUD, ArenaKartu, ArenaLayar } from '@/components/game/ArenaKit';
import { usePerekamTerbalik } from '@/hooks/usePerekamTerbalik';
import { OperHP, PilihPemain, acak, buatAntrean, tukarGiliranAntrean } from '../kit';
import { ambilKonten } from '@/engine/konten.js';
import { putarSuara } from '@/lib/efek';

function CardVN({ onPutar, label = 'Putar suara', warna = '#7C3AED', animasi = false }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <button
        type="button"
        onClick={() => { putarSuara('panelTap2', { volume: 0.55 }); onPutar?.(); }}
        aria-label={label}
        className={`grid h-28 w-28 place-items-center rounded-full border-4 border-white/40 text-white shadow-[0_14px_35px_rgba(0,0,0,0.45)] transition hover:scale-105 active:scale-95 ${animasi ? 'anim-denyut' : ''}`}
        style={{ background: warna }}
      >
        <Volume2 className="h-12 w-12" />
      </button>
      <p className="rounded-full bg-white/12 px-3 py-1 text-xs font-bold text-white/85 backdrop-blur-sm">
        Ketuk untuk memutar · bisa berkali-kali
      </p>
    </div>
  );
}

function Giliran({ pembicara, frasa, pemain, meta, onSelesai }) {
  const rekam = usePerekamTerbalik(6);
  const rekamTiruan = usePerekamTerbalik(6);
  const [fase, setFase] = useState('rekam'); // rekam | membalik | vn | pilihPeniru | tiru | membalikTiruan | vnTiruan
  const [peniruId, setPeniruId] = useState(null);

  useEffect(() => {
    if (rekam.status === 'siap' && fase === 'rekam') {
      setFase('membalik');
      setTimeout(() => setFase('vn'), 2500);
    }
  }, [rekam.status]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (rekamTiruan.status === 'siap' && fase === 'tiru') {
      setFase('membalikTiruan');
      setTimeout(() => setFase('vnTiruan'), 2500);
    }
  }, [rekamTiruan.status]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (fase === 'membalik' || fase === 'membalikTiruan') {
      const h = putarSuara('flippingRewind', { volume: 0.85, loop: true });
      return () => h.stop();
    }
  }, [fase]);

  if (fase === 'membalik' || fase === 'membalikTiruan') {
    return (
      <ArenaLayar tema="suara">
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 text-center">
          <div className="grid h-28 w-28 place-items-center rounded-full bg-purple-500/25 ring-4 ring-purple-300/40">
            <RotateCcw className="h-14 w-14 animate-spin text-purple-200" style={{ animationDirection: 'reverse' }} />
          </div>
          <h2 className="font-display text-3xl font-extrabold text-white">Lagi Dibalik…</h2>
          <p className="text-sm font-semibold text-white/75">Suara sedang diputar balik, tunggu sebentar.</p>
        </div>
      </ArenaLayar>
    );
  }

  if (fase === 'rekam') {
    return (
      <ArenaLayar tema="suara">
        <ArenaHUD ikon="🎙️" judul={meta.nama} sub={`Pembicara: ${pembicara.nama}`} />
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center">
          <ArenaKartu varian="kacaTerang" className="max-h-[40dvh] w-full overflow-y-auto !p-5">
            <span className="inline-block rounded-full bg-purple-100 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-purple-700">
              {pembicara.nama}, Ucapkan Kalimat Ini
            </span>
            <p className="mt-2 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">{frasa}</p>
          </ArenaKartu>
          {rekam.status === 'galat' && (
            <p className="rounded-2xl bg-rose-500/90 p-3 text-xs font-extrabold text-white">
              Mikrofon gagal merekam. Coba ketuk Rekam lagi atau lewati giliran.
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-col gap-2">
          {rekam.status === 'merekam' ? (
            <button
              type="button"
              onClick={() => { putarSuara('cassetteClose', { volume: 0.75 }); rekam.berhenti(); }}
              className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-rose-500 px-5 py-3 font-display text-lg font-extrabold text-white shadow-lg active:scale-[0.97]"
            >
              <Square className="h-5 w-5 fill-current" />
              <span>Selesai Merekam</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={rekam.status === 'siap'}
              onClick={() => { putarSuara('cassetteOpen', { volume: 0.75 }); rekam.mulaiRekam(); }}
              className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 font-display text-lg font-extrabold text-slate-950 shadow-lg active:scale-[0.97] disabled:opacity-50"
            >
              <Mic className="h-5 w-5" />
              <span>Rekam (Maks. 6 dtk)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onSelesai(null)}
            className="min-h-[44px] rounded-2xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-extrabold text-white/90 hover:bg-white/20"
          >
            Lewati Giliran
          </button>
        </div>
      </ArenaLayar>
    );
  }

  if (fase === 'vn') {
    return (
      <ArenaLayar tema="suara">
        <ArenaHUD ikon="🔊" judul="Dengarkan Suara Terbaliknya!" sub={meta.nama} />
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5 text-center">
          <ArenaKartu varian="kaca" className="w-full">
            <p className="text-sm font-bold text-white/85">
              Putar berkali-kali, lalu tekan &ldquo;Tiru &amp; Rekam&rdquo; untuk mencoba!
            </p>
          </ArenaKartu>
          <CardVN onPutar={() => rekam.putar()} label="Putar suara terbalik" warna="#7C3AED" animasi />
        </div>
        <button
          type="button"
          onClick={() => { setPeniruId(null); setFase('pilihPeniru'); }}
          className="inline-flex min-h-[56px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 font-display text-lg font-extrabold text-slate-950 shadow-lg active:scale-[0.97]"
        >
          <Mic className="h-5 w-5" />
          <span>Tiru & Rekam</span>
        </button>
      </ArenaLayar>
    );
  }

  if (fase === 'pilihPeniru') {
    return (
      <ArenaLayar tema="suara">
        <ArenaHUD ikon="🙋" judul="Siapa yang Mau Menirukan?" sub={`Pembicara: ${pembicara.nama}`} />
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto pr-0.5 pt-2">
          <PilihPemain daftar={pemain.filter((p) => p.id !== pembicara.id)} onPilih={(id) => { setPeniruId(id); setFase('tiru'); }} />
        </div>
        <button
          type="button"
          onClick={() => onSelesai(null)}
          className="min-h-[46px] shrink-0 rounded-2xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-extrabold text-white/90 hover:bg-white/20"
        >
          Tidak Ada yang Meniru
        </button>
      </ArenaLayar>
    );
  }

  if (fase === 'tiru') {
    const peniru = pemain.find((p) => p.id === peniruId);
    return (
      <ArenaLayar tema="suara">
        <ArenaHUD ikon="🎙️" judul={`Giliran ${peniru.nama}`} sub="Tirukan suara terbalik!" />
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center">
          <ArenaKartu varian="kaca" className="w-full">
            <div className="text-5xl">🎙️</div>
            <h2 className="mt-2 font-display text-2xl font-extrabold text-white">
              {peniru.nama}, Tirukan!
            </h2>
            <p className="mt-1.5 text-sm font-semibold text-white/75">
              Rekam suaramu meniru persis suara terbalik tadi.
            </p>
          </ArenaKartu>
          {rekamTiruan.status === 'galat' && (
            <p className="rounded-2xl bg-rose-500/90 p-3 text-xs font-extrabold text-white">
              Mikrofon tidak bisa dipakai. Silakan lewati.
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-col gap-2">
          {rekamTiruan.status === 'merekam' ? (
            <button
              type="button"
              onClick={() => { putarSuara('cassetteClose', { volume: 0.75 }); rekamTiruan.berhenti(); }}
              className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-rose-500 px-5 py-3 font-display text-lg font-extrabold text-white shadow-lg active:scale-[0.97]"
            >
              <Square className="h-5 w-5 fill-current" />
              <span>Selesai Merekam</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={rekamTiruan.status === 'siap'}
              onClick={() => { putarSuara('cassetteOpen', { volume: 0.75 }); rekamTiruan.mulaiRekam(); }}
              className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-[#2563EB] px-5 py-3 font-display text-lg font-extrabold text-white shadow-lg active:scale-[0.97] disabled:opacity-50"
            >
              <Mic className="h-5 w-5" />
              <span>Rekam Tiruan (Maks. 6 dtk)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onSelesai(null)}
            className="min-h-[44px] rounded-2xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-extrabold text-white/90 hover:bg-white/20"
          >
            Lewati
          </button>
        </div>
      </ArenaLayar>
    );
  }

  if (fase === 'vnTiruan') {
    const peniru = pemain.find((p) => p.id === peniruId);
    return (
      <ArenaLayar tema="suara">
        <ArenaHUD ikon="🧑‍⚖️" judul="Nilai Tiruan" sub={`${pembicara.nama} menilai ${peniru.nama}`} />
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 text-center">
          <ArenaKartu varian="kacaTerang" className="w-full !p-3.5">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Kalimat Asli</p>
            <p className="mt-1 font-display text-xl font-extrabold text-slate-900 sm:text-2xl">{frasa}</p>
          </ArenaKartu>
          <CardVN onPutar={() => rekamTiruan.putar()} label="Putar tiruan" warna="#10B981" animasi />
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => { putarSuara('fart', { volume: 0.75 }); onSelesai({ penebak: peniruId, benar: false }); }}
            className="min-h-[54px] rounded-2xl bg-rose-500 px-4 py-3 font-display text-base font-extrabold text-white shadow-lg active:scale-[0.97]"
          >
            ❌ Salah
          </button>
          <button
            type="button"
            onClick={() => { putarSuara('ding', { volume: 0.85 }); onSelesai({ penebak: peniruId, benar: true }); }}
            className="min-h-[54px] rounded-2xl bg-emerald-500 px-4 py-3 font-display text-base font-extrabold text-white shadow-lg active:scale-[0.97]"
          >
            ✅ Benar
          </button>
        </div>
      </ArenaLayar>
    );
  }
  return null;
}

export default function SuaraTerbalikOff({ pemain, opsi, meta, tambah, selesai }) {
  const [antrean, setAntrean] = useState(() => buatAntrean(pemain, opsi.ronde, acak));
  const frasa = useRef(ambilKonten('suara_terbalik', 50));
  const [gi, setGi] = useState(0);
  const [siap, setSiap] = useState(false);
  const [f, setF] = useState(() => frasa.current.pop());
  const pembicara = pemain.find((p) => p.id === antrean[gi]);

  if (!siap) {
    return (
      <OperHP
        pemain={pembicara}
        warna={meta.warna}
        kecilNomor={`Giliran ${gi + 1} dari ${antrean.length}`}
        judul="Pembicara:"
        isi="Kamu akan merekam satu kalimat. Teman-teman menirukan suara terbaliknya."
        tombol="Aku Siap!"
        onGantiPemain={(arah) => setAntrean((a) => tukarGiliranAntrean(a, gi, pemain, arah))}
        onSiap={() => setSiap(true)}
      />
    );
  }
  return (
    <Giliran
      key={gi}
      pembicara={pembicara}
      frasa={f}
      pemain={pemain}
      meta={meta}
      onSelesai={(hasil) => {
        if (hasil && hasil.penebak && hasil.benar) { tambah(hasil.penebak, 1); tambah(pembicara.id, 1); }
        if (gi + 1 >= antrean.length) return selesai();
        setGi(gi + 1); setF(frasa.current.pop() ?? 'Selamat pagi dunia'); setSiap(false);
      }}
    />
  );
}
