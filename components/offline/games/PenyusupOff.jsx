'use client';
// Siapa Dalangnya? versi 1 HP: HP dioper satu per satu untuk melihat kata/peran (kartu geser), lalu diskusi & voting dengan tata letak arena 2 sisi.
import { useEffect, useMemo, useRef, useState } from 'react';
import { HelpCircle, Lock, LogOut, Shield, Users, X } from 'lucide-react';
import { KartuLayarPenuh, IsiKataBesar, LembarKata } from '@/components/ui/interaksi';
import PenyusupArenaShell, { TombolPilArena } from '@/components/game/PenyusupArenaShell';
import { OperHP, useTimer, acak, tukarGiliranAntrean } from '../kit';
import { ambilKonten } from '@/engine/konten.js';
import { normal } from '@/engine/util.js';
import { susunKomposisi } from '@/engine/games/penyusup.js';
import { getar, putarSuara } from '@/lib/efek';

const EMOJI_PERAN = { warga: '👤', penyusup: '🕵️', mrwhite: '🤫' };

// Riwayat pasangan kata yang sudah dipakai sesi ini (modul-level, bertahan selama tab terbuka).
const riwayatPasangan = new Set();
const kunciPasangan = (a, b) => `${a}|${b}`;

function bagi(pemain, opsi) {
  const modePeran = opsi.modePeran === 'atur_peran' ? 'atur_peran' : 'klasik';
  const ids = acak(pemain.map((p) => p.id));
  const peran = {};

  if (modePeran === 'atur_peran') {
    const k = susunKomposisi(ids.length, Math.max(1, Number(opsi.penyusup) || 1), 0);
    ids.forEach((id, i) => { peran[id] = i < k.penyusup ? 'penyusup' : 'warga'; });
    return {
      modePeran, fase: 'bagi', langkah: 'oper', idx: 0, urutBagi: acak(pemain.map((p) => p.id)),
      peran, kataWarga: '', kataPenyusup: '', komposisi: k,
      hidup: [...ids], putaran: 1, urutBicara: acak(ids), idxBicara: 0, pilihan: null, diusir: null, pemenang: null, alasan: '', tebakan: '', salah: false,
      riwayatLog: [],
    };
  }

  // Mode Klasik: ambil pasangan kata yang belum terpakai di riwayat.
  const kandidat = ambilKonten('pasangan_kata', 200, { kategori: opsi.kategori, kataKustom: opsi.kataKustom });
  const belumTerpakai = kandidat.filter((p) => !riwayatPasangan.has(kunciPasangan(p.kataWarga, p.kataPenyusup)));
  const pas = (belumTerpakai.length ? belumTerpakai : kandidat)[0] ?? { kataWarga: 'Kucing', kataPenyusup: 'Lemari' };
  riwayatPasangan.add(kunciPasangan(pas.kataWarga, pas.kataPenyusup));
  const tukar = Math.random() < 0.5;
  const kataWarga = tukar ? pas.kataPenyusup : pas.kataWarga, kataPenyusup = tukar ? pas.kataWarga : pas.kataPenyusup;
  const k = susunKomposisi(ids.length, opsi.penyusup, opsi.mrWhite);
  ids.forEach((id, i) => { peran[id] = i < k.penyusup ? 'penyusup' : i < k.penyusup + k.mrWhite ? 'mrwhite' : 'warga'; });
  return {
    modePeran, fase: 'bagi', langkah: 'oper', idx: 0, urutBagi: acak(pemain.map((p) => p.id)),
    peran, kataWarga, kataPenyusup, komposisi: k,
    hidup: [...ids], putaran: 1, urutBicara: acak(ids), idxBicara: 0, pilihan: null, diusir: null, pemenang: null, alasan: '', tebakan: '', salah: false,
    riwayatLog: [],
  };
}

export default function PenyusupOff({ pemain, opsi, meta, skor = {}, tambah, selesai, arenaKontrol }) {
  const [g, setG] = useState(() => bagi(pemain, opsi));
  const [cek, setCek] = useState(null);
  const [bukaMenu, setBukaMenu] = useState(false);
  const [bukaPemainModal, setBukaPemainModal] = useState(false);
  const [bukaPilihIntip, setBukaPilihIntip] = useState(false);
  const t = useTimer();
  const gRef = useRef(g);
  gRef.current = g;

  const p = (id) => pemain.find((x) => x.id === id);
  const ubah = (x) => setG((a) => ({ ...a, ...x }));
  const isAturPeran = g.modePeran === 'atur_peran';
  const NAMA_PERAN = { warga: 'Warga', penyusup: isAturPeran ? 'Impostor' : 'Penyusup', mrwhite: 'Mr. White' };
  const kataDari = (id) => (isAturPeran || g.peran[id] === 'mrwhite' ? null : g.peran[id] === 'penyusup' ? g.kataPenyusup : g.kataWarga);
  const bacakanDari = (id) => {
    const peranId = g.peran[id];
    if (isAturPeran) return `Peranmu adalah ${peranId === 'warga' ? 'Warga' : 'Impostor'}`;
    if (peranId === 'mrwhite') return 'Kamu Mister White, kamu tidak punya kata';
    return `Katamu adalah ${kataDari(id)}`;
  };
  const K = g.komposisi;
  const bagianInfo = [`Warga ${K.warga}`];
  if (K.penyusup > 0) bagianInfo.push(`${isAturPeran ? 'Impostor' : 'Penyusup'} ${K.penyusup}`);
  if (!isAturPeran && K.mrWhite > 0) bagianInfo.push(`Mr. White ${K.mrWhite}`);
  const infoTeks = bagianInfo.join(' · ');
  const info = <p className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-sm font-black text-slate-900 shadow-sm">{infoTeks}</p>;

  const durasiPetunjukMs = Math.max(10, Math.min(180, Number(opsi.durasiPetunjuk) || 25)) * 1000;
  const durasiVotingMs = Math.max(10, Math.min(180, Number(opsi.durasiVoting) || 45)) * 1000;

  function akhiri(pemenang, alasan, hidup = g.hidup) {
    t.henti();
    getar([40, 30, 75], 'impactHeavy');
    pemain.forEach((x) => {
      const warga = g.peran[x.id] === 'warga';
      if (pemenang === 'warga' && warga) tambah(x.id, 2);
      if (pemenang === 'musuh' && !warga) tambah(x.id, 3);
    });
    ubah({
      fase: 'akhir',
      hidup,
      pemenang,
      alasan,
      riwayatLog: [...gRef.current.riwayatLog, `Permainan selesai! ${alasan}`],
    });
  }
  function cekMenang(hidup, putaran) {
    t.henti();
    const warga = hidup.filter((id) => gRef.current.peran[id] === 'warga').length, musuh = hidup.length - warga;
    if (musuh === 0) return akhiri('warga', isAturPeran ? 'Semua Impostor berhasil ditemukan!' : 'Semua penyusup berhasil diusir!', hidup);
    if (musuh >= warga) return akhiri('musuh', isAturPeran ? 'Impostor bertahan sampai akhir!' : 'Penyusup bertahan sampai akhir!', hidup);
    ubah({
      fase: 'petunjuk',
      hidup,
      putaran: putaran + 1,
      urutBicara: acak(hidup),
      idxBicara: 0,
      pilihan: null,
      diusir: null,
      riwayatLog: [...gRef.current.riwayatLog, `Putaran ${putaran + 1} dimulai!`],
    });
  }

  function lanjutBicara() {
    t.henti();
    setCek(null);
    setBukaPilihIntip(false);
    const curG = gRef.current;
    const pembicara = p(curG.urutBicara[curG.idxBicara]);
    const logBaru = pembicara
      ? [...curG.riwayatLog, `[Putaran ${curG.putaran}] ${pembicara.nama || 'Pemain'} selesai memberi petunjuk.`]
      : curG.riwayatLog;
    if (curG.idxBicara + 1 < curG.urutBicara.length) {
      ubah({ idxBicara: curG.idxBicara + 1, riwayatLog: logBaru });
    } else {
      ubah({ fase: 'vote', pilihan: null, riwayatLog: [...logBaru, `Fase voting Putaran ${curG.putaran} dimulai.`] });
    }
  }

  function selesaikanVote() {
    t.henti();
    const curG = gRef.current;
    if (!curG.pilihan) {
      ubah({ riwayatLog: [...curG.riwayatLog, `Voting Putaran ${curG.putaran} diskip.`] });
      cekMenang(curG.hidup, curG.putaran);
      return;
    }
    const peranTerpilih = curG.peran[curG.pilihan];
    const hidupBaru = curG.hidup.filter((x) => x !== curG.pilihan);
    const namaTerpilih = p(curG.pilihan)?.nama || 'Pemain';
    ubah({
      fase: 'hasilVote',
      diusir: { id: curG.pilihan, peran: peranTerpilih },
      hidup: hidupBaru,
      riwayatLog: [...curG.riwayatLog, `${namaTerpilih} diusir! (${NAMA_PERAN[peranTerpilih]})`],
    });
  }

  // Timer otomatis untuk fase petunjuk (per pembicara) & fase voting + SFX
  useEffect(() => {
    if (g.fase === 'petunjuk') {
      putarSuara('startTimer', { volume: 0.55 });
      const loop = putarSuara('imposterTimer', { volume: 0.35, loop: true });
      t.mulai(durasiPetunjukMs, lanjutBicara);
      return () => { loop.stop(); t.henti(); };
    }
    if (g.fase === 'vote') {
      getar(30, 'impactMedium');
      putarSuara('imposterVote', { volume: 0.85 });
      t.mulai(durasiVotingMs, selesaikanVote);
      return () => t.henti();
    }
    if (g.fase === 'hasilVote' && g.diusir) {
      getar([30, 25, 45], 'impactMedium');
      putarSuara('takeEject', { volume: 0.8 });
      const tm = setTimeout(() => {
        putarSuara(g.diusir.peran === 'warga' ? 'revealCivilian' : 'revealImposter', { volume: 0.85 });
      }, 420);
      return () => clearTimeout(tm);
    }
    if (g.fase === 'akhir') {
      putarSuara(g.pemenang === 'warga' ? 'revealCivilian' : 'revealImposter', { volume: 0.9 });
    }
  }, [g.fase, g.putaran, g.idxBicara]); // eslint-disable-line react-hooks/exhaustive-deps

  const feedItems = useMemo(() => {
    const items = [
      { key: 'sys-0', tipe: 'system', teks: `Siapa Dalangnya? (Mode 1 HP) · ${infoTeks}` },
    ];
    g.riwayatLog.forEach((teks, i) => {
      items.push({ key: `log-${i}`, tipe: 'system', teks });
    });
    if (g.fase === 'petunjuk') {
      const pid = g.urutBicara[g.idxBicara] || g.hidup[0];
      items.push({ key: `turn-${g.putaran}-${g.idxBicara}`, tipe: 'system', teks: `Giliran ${p(pid)?.nama || 'Pemain'} memberi petunjuk lisan…` });
    } else if (g.fase === 'vote') {
      items.push({ key: `vote-${g.putaran}`, tipe: 'system', teks: 'Ketuk profil pemain di kiri/kanan untuk memilih siapa yang diusir!' });
    }
    return items;
  }, [infoTeks, g.riwayatLog, g.fase, g.urutBicara, g.idxBicara, g.hidup, g.putaran]); // eslint-disable-line react-hooks/exhaustive-deps

  // ───── 1) Bagi kata/peran satu per satu (tetap aman dengan OperHP + KartuLayarPenuh)
  if (g.fase === 'bagi') {
    const cur = p(g.urutBagi[g.idx]);
    if (g.langkah === 'oper') {
      return (
        <OperHP
          pemain={cur}
          warna={meta.warna}
          kecilNomor={`Pemain ${g.idx + 1} dari ${pemain.length}`}
          judul="Oper HP ke"
          isi="Pemain lain jangan mengintip ya!"
          tombol={`Aku ${cur.nama || 'pemain ini'} — ${isAturPeran ? 'lihat peranku' : 'lihat kataku'}`}
          tengah={g.idx === 0 ? info : null}
          onGantiPemain={(arah) => ubah({ urutBagi: tukarGiliranAntrean(g.urutBagi, g.idx, pemain, arah) })}
          onSiap={() => ubah({ langkah: 'lihat' })}
        />
      );
    }
    const mr = !isAturPeran && g.peran[cur.id] === 'mrwhite';
    const lanjut = g.idx + 1 < pemain.length;
    return (
      <KartuLayarPenuh
        key={cur.id}
        judul={`KARTU ${(cur.nama || 'PEMAIN').toUpperCase()}`}
        petunjuk={isAturPeran ? 'Tarik kartu ke atas untuk melihat peranmu. Lepas = kartu menutup lagi.' : 'Tarik kartu ke atas untuk melihat katamu. Lepas = kartu menutup lagi.'}
        teksBacakan={bacakanDari(cur.id)}
        atas={<IsiKataBesar kata={kataDari(cur.id)} mrWhite={mr} modePeran={g.modePeran} peran={g.peran[cur.id]} />}
        bawah={
          <button
            type="button"
            className="min-h-[52px] w-full rounded-2xl bg-slate-900 px-6 py-3 text-base font-extrabold text-white shadow-lg active:scale-[0.98]"
            onClick={() => (lanjut ? ubah({ idx: g.idx + 1, langkah: 'oper' }) : ubah({ fase: 'petunjuk', idxBicara: 0 }))}
          >
            {lanjut ? 'Sudah hafal — sembunyikan & oper ➜' : 'Sudah hafal — mulai beri petunjuk ➜'}
          </button>
        }
      />
    );
  }

  const pembicaraId = g.urutBicara[g.idxBicara] || g.hidup[0];
  const pembicara = p(pembicaraId) || pemain[0];
  const totalMs = g.fase === 'petunjuk' ? durasiPetunjukMs : g.fase === 'vote' ? durasiVotingMs : 0;
  const adaPenyusup = g.komposisi.penyusup > 0;
  const judulAkhir = !adaPenyusup && g.pemenang !== 'warga'
    ? 'Mr. White menang!'
    : (g.pemenang === 'warga' ? 'Warga menang!' : isAturPeran ? 'Impostor menang!' : 'Penyusup menang!');

  return (
    <>
      <PenyusupArenaShell
        modeOffline
        pemain={pemain}
        judulPlakat={meta?.nama || 'Siapa Dalangnya?'}
        subJudul={`${isAturPeran ? 'Atur Peranku' : 'Mode Klasik'} · ${pemain.length} Pemain · Putaran ${g.putaran}`}
        sisaMs={t.sisa}
        totalMs={totalMs}
        versi={`${g.fase}-${g.putaran}-${g.idxBicara}`}
        aktifId={g.fase === 'petunjuk' ? pembicaraId : null}
        terpilihId={g.fase === 'vote' ? g.pilihan : null}
        hidupIds={g.hidup}
        bisaPilihRail={g.fase === 'vote' || g.fase === 'petunjuk'}
        onPilihRail={(pem) => {
          if (g.fase === 'vote') ubah({ pilihan: pem.id });
          else if (g.fase === 'petunjuk') setCek(pem.id);
        }}
        feedItems={feedItems}
        onMenuKlik={() => setBukaMenu(true)}
        onPemainKlik={() => setBukaPemainModal(true)}
      >
        {g.fase === 'petunjuk' && (
          <div className="flex w-full max-w-[240px] flex-col items-center gap-2.5 text-center">
            <div className="w-full rounded-2xl border border-white/20 bg-white/15 px-3 py-3 backdrop-blur-sm">
              <p className="text-4xl leading-none">{pembicara.avatar}</p>
              <p className="mt-1.5 text-sm font-extrabold leading-tight">
                Waktunya {pembicara.nama || 'Pemain'}!
              </p>
              <p className="mt-0.5 text-[11px] font-semibold text-white/85">
                {isAturPeran
                  ? 'Sebutkan 1 petunjuk atau argumen singkat secara lisan.'
                  : 'Sebutkan 1 kata/ciri-ciri terkait katamu.'}
              </p>
            </div>

            <TombolPilArena type="button" varian="biru" onClick={lanjutBicara}>
              ✅ Udah Beri Ciri-Ciri
            </TombolPilArena>

            <TombolPilArena
              type="button"
              varian="emas"
              onClick={() => { putarSuara('panelTap1', { volume: 0.55 }); setBukaPilihIntip(true); }}
            >
              <Lock className="h-4 w-4" />
              <span>{isAturPeran ? 'Cek Peranku' : 'Cek Kataku'}</span>
            </TombolPilArena>
          </div>
        )}

        {g.fase === 'vote' && (
          <div className="flex w-full max-w-[240px] flex-col items-center gap-2.5 text-center">
            <span className="rounded-full bg-[#093486]/75 px-3 py-1 text-[11px] font-bold text-white/95">
              {g.pilihan ? `Target: ${p(g.pilihan)?.nama || 'Pemain'}` : 'Ketuk profil di kiri/kanan'}
            </span>

            <TombolPilArena
              type="button"
              varian="biru"
              disabled={!g.pilihan}
              onClick={selesaikanVote}
            >
              🚪 Usir {g.pilihan ? (p(g.pilihan)?.nama || 'Pemain') : '…'}
            </TombolPilArena>

            <TombolPilArena
              type="button"
              varian="emas"
              onClick={() => cekMenang(g.hidup, g.putaran)}
            >
              🤝 Seri / Skip
            </TombolPilArena>
          </div>
        )}

        {g.fase === 'hasilVote' && g.diusir && (
          <div className="flex w-full max-w-[240px] flex-col items-center gap-2.5 text-center">
            <div className="w-full rounded-2xl border border-white/25 bg-[#0B2D71]/80 p-3 backdrop-blur-sm">
              <p className="text-4xl leading-none">{EMOJI_PERAN[g.diusir.peran]}</p>
              <p className="mt-1.5 text-sm font-extrabold">{p(g.diusir.id)?.nama} diusir!</p>
              <p className="mt-0.5 text-xs font-semibold text-white/85">
                Ternyata dia {NAMA_PERAN[g.diusir.peran]}.
              </p>
            </div>

            {!isAturPeran && g.diusir.peran === 'mrwhite' ? (
              <TombolPilArena
                type="button"
                varian="biru"
                onClick={() => ubah({ fase: 'tebak', tebakan: '', salah: false })}
              >
                🎯 Mr. White Menebak
              </TombolPilArena>
            ) : (
              <TombolPilArena
                type="button"
                varian="biru"
                onClick={() => cekMenang(g.hidup, g.putaran)}
              >
                Lanjut ➜
              </TombolPilArena>
            )}
          </div>
        )}

        {g.fase === 'tebak' && (
          <form
            className="flex w-full max-w-[240px] flex-col items-center gap-2 text-center"
            onSubmit={(e) => {
              e.preventDefault();
              if (normal(g.tebakan) === normal(g.kataWarga)) akhiri('musuh', 'Mr. White berhasil menebak kata warga!');
              else cekMenang(g.hidup, g.putaran);
            }}
          >
            <span className="rounded-full bg-[#FFE14D] px-3 py-0.5 text-[11px] font-black text-slate-950">
              🎯 Giliran {p(g.diusir?.id)?.nama}!
            </span>
            <input
              value={g.tebakan}
              onChange={(e) => ubah({ tebakan: e.target.value })}
              placeholder="Tebak kata warga…"
              autoFocus
              className="h-11 w-full rounded-full border-2 border-white/80 bg-white px-4 text-center text-base font-extrabold text-slate-900 outline-none focus:border-[#FFE14D]"
            />
            <TombolPilArena type="submit" varian="biru" disabled={!g.tebakan.trim()}>
              Tebak Kata!
            </TombolPilArena>
          </form>
        )}

        {g.fase === 'akhir' && (
          <div className="flex w-full max-w-[245px] flex-col items-center gap-2.5 text-center">
            <div className="w-full rounded-2xl border border-white/25 bg-[#0B2D71]/80 p-3 backdrop-blur-sm">
              <p className="text-3xl leading-none">
                {!adaPenyusup && g.pemenang !== 'warga' ? '🤫' : (g.pemenang === 'warga' ? '🎉' : '🕵️')}
              </p>
              <h2 className="mt-1 font-display text-base font-extrabold text-[#FFE14D]">{judulAkhir}</h2>
              <p className="mt-0.5 text-[11px] font-semibold text-white/90">{g.alasan}</p>
              {!isAturPeran && (
                <p className="mt-1.5 rounded-xl bg-white/10 px-2.5 py-1 text-[11px] font-bold">
                  Warga: <span className="text-[#FFE14D]">{g.kataWarga}</span>
                  {adaPenyusup ? <> · Penyusup: <span className="text-rose-300">{g.kataPenyusup}</span></> : null}
                </p>
              )}
            </div>

            <TombolPilArena
              type="button"
              varian="biru"
              onClick={() => selesai(`${judulAkhir} ${g.alasan}`)}
            >
              🏆 Lihat Poin
            </TombolPilArena>

            <TombolPilArena
              type="button"
              varian="emas"
              onClick={() => setBukaPemainModal(true)}
            >
              <Users className="h-4 w-4" />
              <span>Ungkap Peran</span>
            </TombolPilArena>
          </div>
        )}
      </PenyusupArenaShell>

      {/* Lembar cek kata / peran untuk pemain terpilih */}
      {cek && p(cek) && (
        <LembarKata
          nama={p(cek).nama}
          kata={kataDari(cek)}
          mrWhite={!isAturPeran && g.peran[cek] === 'mrwhite'}
          modePeran={g.modePeran}
          peran={g.peran[cek]}
          teksBacakan={bacakanDari(cek)}
          onTutup={() => setCek(null)}
        />
      )}

      {/* Modal pilih siapa yang lupa kata/peran */}
      {bukaPilihIntip && (
        <div
          className="fixed inset-0 z-[98] flex items-end justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Pilih namamu untuk cek kata"
          onClick={() => setBukaPilihIntip(false)}
        >
          <div
            className="anim-pop flex w-full max-w-sm flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-4 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold">
                {isAturPeran ? 'Lupa peranmu?' : 'Lupa katamu?'}
              </h3>
              <button
                type="button"
                onClick={() => setBukaPilihIntip(false)}
                aria-label="Tutup"
                className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs font-semibold text-slate-500">Ketuk namamu (pastikan pemain lain tidak mengintip):</p>
            <div className="grid max-h-[45dvh] grid-cols-2 gap-2 overflow-y-auto">
              {g.hidup.map((id) => {
                const pem = p(id);
                if (!pem) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => { setBukaPilihIntip(false); setCek(id); }}
                    className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-extrabold hover:border-[#2563EB] hover:bg-blue-50"
                  >
                    <span className="text-lg">{pem.avatar}</span>
                    <span className="truncate">{pem.nama || 'Pemain'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal Menu (kiri atas) */}
      {bukaMenu && (
        <div
          className="fixed inset-0 z-[98] flex items-end justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Menu permainan"
          onClick={() => setBukaMenu(false)}
        >
          <div
            className="anim-pop flex w-full max-w-sm flex-col gap-2.5 rounded-3xl border border-slate-200 bg-white p-4 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold">Menu Arena</h3>
              <button
                type="button"
                onClick={() => setBukaMenu(false)}
                aria-label="Tutup menu"
                className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {g.fase === 'petunjuk' && (
              <button
                type="button"
                onClick={() => { setBukaMenu(false); setBukaPilihIntip(true); }}
                className="flex min-h-[48px] items-center gap-3 rounded-2xl bg-blue-50 px-4 py-3 text-left text-sm font-extrabold text-[#2563EB]"
              >
                <Lock className="h-4 w-4 shrink-0" />
                <span>{isAturPeran ? 'Cek Peran Pemain' : 'Cek Kata Pemain'}</span>
              </button>
            )}

            {arenaKontrol?.onBukaCaraMain && (
              <button
                type="button"
                onClick={() => { setBukaMenu(false); arenaKontrol.onBukaCaraMain(); }}
                className="flex min-h-[48px] items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3 text-left text-sm font-extrabold text-slate-800"
              >
                <HelpCircle className="h-4 w-4 shrink-0 text-amber-500" />
                <span>Cara Bermain</span>
              </button>
            )}

            {arenaKontrol?.onKeluar && (
              <button
                type="button"
                onClick={() => { setBukaMenu(false); arenaKontrol.onKeluar(); }}
                className="flex min-h-[48px] items-center gap-3 rounded-2xl bg-rose-50 px-4 py-3 text-left text-sm font-extrabold text-rose-600"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span>Keluar ke Beranda</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Modal Pemain, Skor & Ungkap Peran (kanan atas) */}
      {bukaPemainModal && (
        <div
          className="fixed inset-0 z-[98] flex items-end justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Pemain dan komposisi"
          onClick={() => setBukaPemainModal(false)}
        >
          <div
            className="anim-pop flex max-h-[80dvh] w-full max-w-md flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-4 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-extrabold">Pemain & Skor</h3>
                <p className="text-xs font-semibold text-slate-500">{infoTeks}</p>
              </div>
              <button
                type="button"
                onClick={() => setBukaPemainModal(false)}
                aria-label="Tutup"
                className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
              {g.fase === 'akhir' && (
                <div className="rounded-2xl border border-blue-200 bg-blue-50 p-3">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#2563EB]">
                    <Shield className="h-3.5 w-3.5" />
                    <span>Hasil Ungkap Peran</span>
                  </p>
                  {pemain.map((x) => (
                    <div key={x.id} className="mb-1 flex items-center justify-between rounded-xl bg-white px-3 py-1.5 text-xs font-bold last:mb-0">
                      <span>{x.avatar} {x.nama}</span>
                      <span className={g.peran[x.id] === 'warga' ? 'text-emerald-600' : 'text-rose-600'}>
                        {EMOJI_PERAN[g.peran[x.id]]} {NAMA_PERAN[g.peran[x.id]]}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {pemain.map((x) => {
                const hidup = g.hidup.includes(x.id);
                return (
                  <div key={x.id} className={`flex items-center justify-between rounded-2xl border px-3 py-2 text-sm font-extrabold ${hidup ? 'border-slate-100 bg-slate-50' : 'border-slate-100 bg-slate-100 opacity-60'}`}>
                    <span>{x.avatar} {x.nama || 'Pemain'}</span>
                    <span className="rounded-xl bg-slate-900 px-2.5 py-0.5 text-xs tabular-nums text-white">
                      {skor[x.id] ?? 0} pts
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
