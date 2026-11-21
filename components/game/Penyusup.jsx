'use client';
import { useEffect, useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol, BarWaktu, Pesan, Kartu } from '@/components/ui';
import { CekKata, KartuLayarPenuh, IsiKataBesar } from '@/components/ui/interaksi';
import { putarSuara } from '@/lib/efek';

const namaPeran = (peran, modePeran) => {
  if (peran === 'warga') return 'Warga';
  if (peran === 'mrwhite') return 'Mr. White';
  return modePeran === 'atur_peran' ? 'Impostor' : 'Penyusup';
};

function buatTeksBacakan(s) {
  if (s.modePeran === 'atur_peran') {
    return s.peranSaya === 'impostor' ? 'Peranmu adalah Impostor' : 'Peranmu adalah Warga';
  }
  if (s.mrWhite) return 'Kamu Mister White. Kamu tidak punya kata.';
  return s.kataSaya ? `Katamu adalah ${s.kataSaya}` : '';
}

function KataSaya({ s }) {
  if (s.penonton) return null;
  const aturPeran = s.modePeran === 'atur_peran';
  return (
    <CekKata
      kata={s.kataSaya}
      mrWhite={s.mrWhite}
      modePeran={s.modePeran}
      peran={s.peranSaya}
      teksBacakan={buatTeksBacakan(s)}
      label={aturPeran ? '🔒 Cek peranku' : '🔒 Cek kataku'}
    />
  );
}

function Komposisi({ k, modePeran }) {
  if (!k) return null;
  const bagian = [`👤 Warga ${k.warga}`];
  if (k.penyusup > 0) bagian.push(`${modePeran === 'atur_peran' ? '🕵️ Impostor' : '🕵️ Penyusup'} ${k.penyusup}`);
  if (modePeran !== 'atur_peran' && k.mrWhite > 0) bagian.push(`🤫 Mr. White ${k.mrWhite}`);
  return <p className="rounded-xl border-4 border-[#1A1033] bg-white px-3 py-2 text-center text-sm font-black">{bagian.join(' · ')}</p>;
}

function DaftarPetunjuk({ s }) {
  if (!s.petunjuk.length) return null;
  const grup = {};
  s.petunjuk.forEach((p) => { (grup[p.putaran] ||= []).push(p); });
  return (
    <Kartu className="flex flex-col gap-2">
      {Object.entries(grup).map(([putaran, daftar]) => (
        <div key={putaran}>
          <p className="text-xs font-black uppercase opacity-60">Putaran {putaran}</p>
          <div className="flex flex-wrap gap-2">
            {daftar.map((p, i) => <span key={i} className="rounded-lg border-2 border-[#1A1033] bg-[#FFE14D] px-2 py-1 font-black">{p.nama}: {p.kata}</span>)}
          </div>
        </div>
      ))}
    </Kartu>
  );
}

export default function Penyusup({ s, meta }) {
  const { aksi, idPemain } = usePermainan();
  const [kata, setKata] = useState('');
  const [tebakan, setTebakan] = useState('');
  const aturPeran = s.modePeran === 'atur_peran';

  useEffect(() => {
    if (s.fase === 'petunjuk') {
      const h = putarSuara('imposterTimer', { volume: 0.4, loop: true });
      return () => h.stop();
    }
    if (s.fase === 'voting') {
      putarSuara('imposterVote', { volume: 0.85 });
    } else if (s.fase === 'hasil_vote') {
      if (s.diusir) {
        putarSuara('takeEject', { volume: 0.8 });
        const t = setTimeout(() => {
          putarSuara(s.diusir.peran === 'warga' ? 'revealCivilian' : 'revealImposter', { volume: 0.85 });
        }, 420);
        return () => clearTimeout(t);
      } else {
        putarSuara('poof', { volume: 0.75 });
      }
    } else if (s.fase === 'selesai') {
      putarSuara(s.pemenang === 'warga' ? 'revealCivilian' : 'revealImposter', { volume: 0.9 });
    }
  }, [s.fase, s.diusir?.id, s.diusir?.peran, s.pemenang]); // eslint-disable-line react-hooks/exhaustive-deps

  if (s.fase === 'peran') {
    if (s.penonton) {
      return (
        <Layar warna={meta.warna}>
          <Pesan emoji="👁️" judul="Mode Menonton" isi="Pemain sedang mengintip kartu peran/kata mereka. Permainan akan segera dimulai!" />
          <Komposisi k={s.komposisi} modePeran={s.modePeran} />
          <BarWaktu sisaMs={s.sisaMs} totalMs={15000} versi={s._n} />
        </Layar>
      );
    }
    return (
      <KartuLayarPenuh
        judul={aturPeran ? 'KARTU PERAN' : 'KARTU RAHASIA'}
        petunjuk={aturPeran ? 'Tarik kartu ke atas untuk melihat peranmu' : 'Tarik kartu ke atas untuk melihat katamu'}
        teksBacakan={buatTeksBacakan(s)}
        atas={<IsiKataBesar kata={s.kataSaya} mrWhite={s.mrWhite} modePeran={s.modePeran} peran={s.peranSaya} />}
        bawah={<><Komposisi k={s.komposisi} modePeran={s.modePeran} /><BarWaktu sisaMs={s.sisaMs} totalMs={15000} versi={s._n} /></>}
      />
    );
  }

  if (s.fase === 'petunjuk') {
    const giliranSaya = !s.penonton && s.giliranId === idPemain && s.sayaHidup;
    return (
      <Layar warna={meta.warna}>
        <p className="font-bold">Putaran {s.putaran}</p>
        <DaftarPetunjuk s={s} />
        {giliranSaya ? (
          <form onSubmit={(e) => { e.preventDefault(); aksi('petunjuk', { kata }); setKata(''); }} className="flex flex-col gap-3">
            <p className="text-2xl font-black">Giliranmu! Beri 1 kata petunjuk</p>
            <input value={kata} onChange={(e) => setKata(e.target.value)} maxLength={24} autoFocus placeholder="Satu kata saja…"
              className="rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-3 text-2xl font-bold outline-none" />
            <Tombol type="submit" warna="#1A1033" disabled={!kata.trim()}>Kirim petunjuk</Tombol>
          </form>
        ) : (
          <Pesan emoji="💭" judul={`Giliran ${s.giliranNama}`} isi="Tunggu petunjuknya, lalu curigai siapa yang janggal." anim={false} />
        )}
        <KataSaya s={s} />
        <BarWaktu sisaMs={s.sisaMs} totalMs={25000} versi={s._n} />
      </Layar>
    );
  }

  if (s.fase === 'voting') {
    const kandidat = s.pemain.filter((p) => s.hidup.includes(p.id) && p.id !== idPemain);
    return (
      <Layar warna={meta.warna}>
        <h2 className="text-3xl font-black">Siapa yang mencurigakan?</h2>
        <Komposisi k={s.komposisi} modePeran={s.modePeran} />
        <DaftarPetunjuk s={s} />
        {s.penonton ? (
          <Pesan emoji="👁️" judul="Mode Menonton" isi="Menunggu para pemain menentukan siapa yang dicurigai." anim={false} />
        ) : s.sayaHidup ? (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              {kandidat.map((p) => (
                <Tombol key={p.id} warna={s.suaraSaya === p.id ? '#1A1033' : '#FFFFFF'} terang={s.suaraSaya === p.id} className="!px-2 !py-3 !text-lg" onClick={() => aksi('vote', { id: p.id })}>
                  {p.avatar} {p.nama}{s.sudahVote.includes(p.id) ? ' ✔' : ''}
                </Tombol>
              ))}
            </div>
            <Tombol
              warna={s.suaraSaya === '__SKIP__' ? '#1A1033' : '#FFE14D'}
              terang={s.suaraSaya === '__SKIP__'}
              kecil
              onClick={() => aksi('vote', { id: '__SKIP__' })}
            >
              ⏭️ Skip Voting (tidak mengusir siapa pun)
            </Tombol>
          </div>
        ) : <Pesan emoji="👻" judul="Kamu sudah tersingkir" isi="Tonton saja dulu." anim={false} />}
        <p className="text-center font-bold">{s.sudahVote.length} dari {s.hidup.length} sudah memilih</p>
        <BarWaktu sisaMs={s.sisaMs} totalMs={45000} versi={s._n} />
      </Layar>
    );
  }

  if (s.fase === 'hasil_vote') {
    const skipMenang = s.tally[0]?.id === '__SKIP__';
    return (
      <Layar warna={meta.warna}>
        {s.diusir
          ? <Pesan emoji="🚪" judul={`${s.diusir.nama} diusir!`} isi={`Ternyata dia ${namaPeran(s.diusir.peran, s.modePeran)}.`} />
          : <Pesan emoji={skipMenang ? '⏭️' : '🤝'} judul={skipMenang ? 'Voting diskip' : 'Suara seri'} isi="Tidak ada yang diusir. Lanjut putaran berikutnya!" />}
        <Kartu className="flex flex-col gap-1">
          {s.tally.map((t) => (
            <p key={t.id} className="font-bold">
              {t.id === '__SKIP__' ? '⏭️ Skip voting' : (s.pemain.find((p) => p.id === t.id)?.nama || 'Pemain')}: {t.jumlah} suara
            </p>
          ))}
        </Kartu>
      </Layar>
    );
  }

  if (s.fase === 'tebak_mrwhite') {
    return (
      <Layar warna={meta.warna}>
        {s.sayaDiusir && !s.penonton ? (
          <form onSubmit={(e) => { e.preventDefault(); aksi('tebak', { kata: tebakan }); }} className="flex flex-1 flex-col justify-center gap-3">
            <Pesan emoji="🎯" judul="Kesempatan terakhir, Mr. White!" isi="Tebak kata yang dipegang para warga. Benar = kamu menang!" />
            <input value={tebakan} onChange={(e) => setTebakan(e.target.value)} placeholder="Tebakanmu…" autoFocus
              className="rounded-2xl border-4 border-[#1A1033] bg-white px-4 py-3 text-2xl font-bold outline-none" />
            <Tombol type="submit" warna="#1A1033" disabled={!tebakan.trim()}>Tebak!</Tombol>
          </form>
        ) : <Pesan emoji="🤫" judul={`${s.diusir?.nama} (Mr. White) sedang menebak…`} isi="Semoga tebakannya salah!" />}
        <BarWaktu sisaMs={s.sisaMs} totalMs={30000} versi={s._n} />
      </Layar>
    );
  }

  const adaPenyusup = s.ungkap?.adaPenyusup !== false;
  const musuhLabel = aturPeran ? 'Impostor' : 'Penyusup';
  const judulAkhir = !adaPenyusup
    ? (s.pemenang === 'warga' ? 'Warga menang!' : 'Mr. White menang!')
    : (s.pemenang === 'warga' ? 'Warga menang!' : `${musuhLabel} menang!`);
  return (
    <Layar warna={meta.warna}>
      <Pesan emoji={!adaPenyusup && s.pemenang !== 'warga' ? '🤫' : (s.pemenang === 'warga' ? '🎉' : '🕵️')} judul={judulAkhir} isi={s.alasan} />
      {s.ungkap && (
        <Kartu className="flex flex-col gap-2">
          {!aturPeran && (
            <p className="font-black">Kata warga: {s.ungkap.kataWarga}{adaPenyusup ? ` · Kata penyusup: ${s.ungkap.kataPenyusup}` : ''}</p>
          )}
          {s.pemain.map((p) => <p key={p.id} className="font-bold">{p.avatar} {p.nama}: {namaPeran(s.ungkap.peran[p.id], s.modePeran)}</p>)}
        </Kartu>
      )}
    </Layar>
  );
}

