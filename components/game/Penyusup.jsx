'use client';
import { useEffect, useMemo, useState } from 'react';
import { Eye, HelpCircle, Lock, LogOut, Mic, MicOff, Shield, Users, X } from 'lucide-react';
import { usePermainan } from '@/context/PermainanContext';
import { useVoice } from '@/context/VoiceContext';
import { useProfil } from '@/lib/profil';
import { KartuLayarPenuh, IsiKataBesar, LembarKata } from '@/components/ui/interaksi';
import DynamicScoreboard from '@/components/game/DynamicScoreboard';
import PenyusupArenaShell, { TombolPilArena } from './PenyusupArenaShell';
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

function teksKomposisi(k, modePeran) {
  if (!k) return '';
  const bagian = [`Warga ${k.warga}`];
  if (k.penyusup > 0) bagian.push(`${modePeran === 'atur_peran' ? 'Impostor' : 'Penyusup'} ${k.penyusup}`);
  if (modePeran !== 'atur_peran' && k.mrWhite > 0) bagian.push(`Mr. White ${k.mrWhite}`);
  return bagian.join(' · ');
}

export default function Penyusup({ s, meta, arenaKontrol }) {
  const { aksi, idPemain, room, chat, kirimChat, kirimReaksi } = usePermainan();
  const voice = useVoice();
  const [profil] = useProfil();

  const [kata, setKata] = useState('');
  const [tebakan, setTebakan] = useState('');
  const [kandidatDipilih, setKandidatDipilih] = useState(null);
  const [bukaKartuPeran, setBukaKartuPeran] = useState(false);
  const [bukaIntipKata, setBukaIntipKata] = useState(false);
  const [bukaMenu, setBukaMenu] = useState(false);
  const [bukaPemainModal, setBukaPemainModal] = useState(false);

  const aturPeran = s.modePeran === 'atur_peran';
  const bicaraMap = voice?.bicaraMap || {};
  const aktifVoice = Boolean(voice?.aktifVoice);
  const modeMic = voice?.modeMic || 'mati';

  // Reset pilihan vote lokal saat berpindah fase atau putaran
  useEffect(() => {
    setKandidatDipilih(s.suaraSaya && s.suaraSaya !== '__SKIP__' ? s.suaraSaya : null);
    if (s.fase !== 'peran') setBukaKartuPeran(false);
  }, [s.fase, s.putaran, s.suaraSaya]);

  // Efek suara transisi fase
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

  const durasiTotal =
    s.durasiMs ||
    (s.fase === 'peran'
      ? 15000
      : s.fase === 'petunjuk'
        ? 25000
        : s.fase === 'voting'
          ? 45000
          : s.fase === 'hasil_vote'
            ? 6000
            : s.fase === 'tebak_mrwhite'
              ? 30000
              : 9000);

  const infoKomposisi = teksKomposisi(s.komposisi, s.modePeran);
  const modeLabel = aturPeran ? 'Atur Peranku' : 'Mode Klasik';
  const judulPlakat = room?.kode ? `Ruangan ${room.kode}` : (meta?.nama || 'Siapa Dalangnya?');
  const subJudul = `${modeLabel} · ${s.pemain.length} Pemain${s.putaran > 0 ? ` · Putaran ${s.putaran}` : ''}${s.campur ? ` · 🎲 ${s.campur.ke}/${s.campur.dari}` : ''}`;

  // Susun log gabungan System (aturan, petunjuk tiap putaran, voting, hasil) + Chat Room
  const feedItems = useMemo(() => {
    const daftar = [
      {
        key: 'sys-intro',
        tipe: 'system',
        teks: `Siapa Dalangnya? (${modeLabel})${infoKomposisi ? ` · ${infoKomposisi}` : ''}`,
      },
    ];

    if (s.fase === 'peran') {
      daftar.push({
        key: 'sys-peran',
        tipe: 'system',
        teks: s.penonton
          ? 'Pemain sedang melihat kartu rahasia masing-masing.'
          : 'Tekan "Lihat Kartu Rahasia" lalu tarik ke atas untuk mengintip.',
      });
    }

    s.petunjuk.forEach((p, idx) => {
      daftar.push({
        key: `clue-${idx}-${p.id}-${p.putaran}`,
        tipe: 'system',
        teks: `[Putaran ${p.putaran}] ${p.nama}: "${p.kata}"`,
      });
    });

    if (s.fase === 'petunjuk' && s.giliranNama) {
      daftar.push({
        key: `turn-${s.putaran}-${s.giliranId}`,
        tipe: 'system',
        teks: s.giliranId === idPemain ? 'Giliranmu memberi 1 kata petunjuk!' : `Menunggu petunjuk dari ${s.giliranNama}…`,
      });
    } else if (s.fase === 'voting') {
      daftar.push({
        key: `vote-${s.putaran}-${s.sudahVote.length}`,
        tipe: 'system',
        teks: `Voting Putaran ${s.putaran}: ${s.sudahVote.length}/${s.hidup.length} sudah memilih. Ketuk profil di kiri/kanan!`,
      });
    } else if (s.fase === 'hasil_vote') {
      const skipMenang = s.tally[0]?.id === '__SKIP__';
      daftar.push({
        key: `res-${s.putaran}`,
        tipe: 'system',
        teks: s.diusir
          ? `${s.diusir.nama} diusir! Ternyata dia ${namaPeran(s.diusir.peran, s.modePeran)}.`
          : skipMenang
            ? 'Voting diskip — tidak ada yang diusir.'
            : 'Suara seri — lanjut ke putaran berikutnya!',
      });
    } else if (s.fase === 'tebak_mrwhite') {
      daftar.push({
        key: 'sys-mrwhite',
        tipe: 'system',
        teks: `${s.diusir?.nama || 'Mr. White'} mendapat kesempatan terakhir menebak kata warga…`,
      });
    } else if (s.fase === 'selesai') {
      daftar.push({
        key: 'sys-selesai',
        tipe: 'system',
        teks: `Permainan selesai! ${s.alasan}`,
      });
    }

    chat.forEach((m, idx) => {
      daftar.push({
        key: `chat-${m.t || idx}-${m.id || idx}-${idx}`,
        tipe: 'chat',
        nama: m.nama,
        avatar: m.avatar,
        teks: m.teks,
      });
    });

    return daftar;
  }, [modeLabel, infoKomposisi, s.fase, s.penonton, s.petunjuk, s.giliranNama, s.giliranId, s.putaran, s.sudahVote.length, s.hidup.length, s.tally, s.diusir, s.modePeran, s.alasan, idPemain, chat]);

  const bisaPilihRail = s.fase === 'voting' && !s.penonton && s.sayaHidup;
  const targetDipilih = kandidatDipilih ? s.pemain.find((p) => p.id === kandidatDipilih && s.hidup.includes(p.id)) : null;
  const suaraTerkirimNama = s.suaraSaya && s.suaraSaya !== '__SKIP__'
    ? (s.pemain.find((p) => p.id === s.suaraSaya)?.nama || 'Pemain')
    : null;

  const adaPenyusup = s.ungkap?.adaPenyusup !== false;
  const musuhLabel = aturPeran ? 'Impostor' : 'Penyusup';
  const judulAkhir = !adaPenyusup
    ? (s.pemenang === 'warga' ? 'Warga menang!' : 'Mr. White menang!')
    : (s.pemenang === 'warga' ? 'Warga menang!' : `${musuhLabel} menang!`);

  return (
    <>
      <PenyusupArenaShell
        pemain={s.pemain}
        idPemain={idPemain}
        fotoSaya={profil.foto}
        judulPlakat={judulPlakat}
        subJudul={subJudul}
        sisaMs={s.sisaMs}
        totalMs={durasiTotal}
        versi={s._n}
        aktifId={s.fase === 'petunjuk' ? s.giliranId : null}
        terpilihId={s.fase === 'voting' ? (kandidatDipilih || s.suaraSaya) : null}
        sudahVoteIds={s.fase === 'voting' ? s.sudahVote : s.fase === 'petunjuk' ? s.petunjuk.filter((p) => p.putaran === s.putaran).map((p) => p.id) : []}
        hidupIds={s.hidup}
        bisaPilihRail={bisaPilihRail}
        onPilihRail={(p) => setKandidatDipilih(p.id)}
        bicaraMap={bicaraMap}
        feedItems={feedItems}
        onMenuKlik={() => setBukaMenu(true)}
        onPemainKlik={() => setBukaPemainModal(true)}
        onKirimReaksi={kirimReaksi}
        onKirimChat={kirimChat}
        onBukaPanelChat={arenaKontrol?.onBukaChat}
        adaChatBaru={arenaKontrol?.adaChatBaru}
        kickHost={arenaKontrol?.kickHostInfo}
      >
        {/* Panggung Tengah sesuai Fase */}
        {s.fase === 'peran' && (
          <div className="flex w-full max-w-[240px] flex-col items-center gap-2.5 text-center">
            {s.penonton ? (
              <div className="rounded-2xl border border-white/20 bg-white/15 px-4 py-3 backdrop-blur-sm">
                <p className="text-2xl">👁️</p>
                <p className="mt-1 text-sm font-extrabold">Mode Menonton</p>
                <p className="mt-0.5 text-[11px] font-semibold text-white/85">Pemain sedang melihat kartu rahasia mereka.</p>
              </div>
            ) : (
              <>
                <span className="rounded-full bg-[#093486]/70 px-3 py-1 text-[11px] font-extrabold tracking-wide text-[#FFE14D]">
                  {aturPeran ? '🎭 Pembagian Peran' : '🃏 Pembagian Kata Rahasia'}
                </span>
                <TombolPilArena
                  type="button"
                  varian="biru"
                  onClick={() => { putarSuara('paper', { volume: 0.65 }); setBukaKartuPeran(true); }}
                >
                  <Eye className="h-4 w-4" />
                  <span>{aturPeran ? 'Lihat Peranku' : 'Lihat Kataku'}</span>
                </TombolPilArena>
                <TombolPilArena
                  type="button"
                  varian="emas"
                  onClick={() => { putarSuara('panelTap1', { volume: 0.55 }); setBukaPemainModal(true); }}
                >
                  <Users className="h-4 w-4" />
                  <span>Komposisi ({s.pemain.length})</span>
                </TombolPilArena>
              </>
            )}
          </div>
        )}

        {s.fase === 'petunjuk' && (() => {
          const giliranSaya = !s.penonton && s.giliranId === idPemain && s.sayaHidup;
          const pembicara = s.pemain.find((p) => p.id === s.giliranId);
          return (
            <div className="flex w-full max-w-[240px] flex-col items-center gap-2.5 text-center">
              {giliranSaya ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!kata.trim()) return;
                    aksi('petunjuk', { kata });
                    setKata('');
                  }}
                  className="flex w-full flex-col items-center gap-2"
                >
                  <span className="rounded-full bg-[#FFE14D] px-3 py-0.5 text-[11px] font-black text-slate-950 shadow">
                    ✍️ Giliranmu! 1 Kata Petunjuk
                  </span>
                  <input
                    value={kata}
                    onChange={(e) => setKata(e.target.value)}
                    maxLength={24}
                    autoFocus
                    placeholder="Ketik 1 kata…"
                    className="h-11 w-full rounded-full border-2 border-white/80 bg-white px-4 text-center text-base font-extrabold text-slate-900 shadow-md outline-none focus:border-[#FFE14D]"
                  />
                  <TombolPilArena type="submit" varian="biru" disabled={!kata.trim()}>
                    Kirim Petunjuk
                  </TombolPilArena>
                </form>
              ) : (
                <div className="w-full rounded-2xl border border-white/20 bg-white/15 px-3 py-3 backdrop-blur-sm">
                  <p className="text-3xl leading-none">{pembicara?.avatar || '💭'}</p>
                  <p className="mt-1.5 truncate text-sm font-extrabold text-white">
                    Giliran {s.giliranNama || 'Pemain'}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-white/80">
                    Sedang memberi petunjuk…
                  </p>
                </div>
              )}

              {!s.penonton && (
                <TombolPilArena
                  type="button"
                  varian="emas"
                  onClick={() => { putarSuara('paper', { volume: 0.65 }); setBukaIntipKata(true); }}
                >
                  <Lock className="h-4 w-4" />
                  <span>{aturPeran ? 'Cek Peranku' : 'Cek Kataku'}</span>
                </TombolPilArena>
              )}
            </div>
          );
        })()}

        {s.fase === 'voting' && (
          <div className="flex w-full max-w-[240px] flex-col items-center gap-2.5 text-center">
            {s.penonton ? (
              <div className="w-full rounded-2xl border border-white/20 bg-white/15 px-3 py-3 backdrop-blur-sm">
                <p className="text-2xl">👁️</p>
                <p className="mt-1 text-sm font-extrabold">Mode Menonton</p>
                <p className="mt-0.5 text-[11px] font-semibold tabular-nums text-white/85">
                  {s.sudahVote.length}/{s.hidup.length} pemain sudah memilih
                </p>
              </div>
            ) : !s.sayaHidup ? (
              <div className="w-full rounded-2xl border border-white/20 bg-white/15 px-3 py-3 backdrop-blur-sm">
                <p className="text-2xl">👻</p>
                <p className="mt-1 text-sm font-extrabold">Kamu Tersingkir</p>
                <p className="mt-0.5 text-[11px] font-semibold text-white/85">
                  Pantau hasil voting pemain lain.
                </p>
              </div>
            ) : (
              <>
                <span className="rounded-full bg-[#093486]/75 px-3 py-1 text-[11px] font-bold text-white/95">
                  {s.suaraSaya === '__SKIP__'
                    ? '✔ Suaramu: Skip Voting'
                    : suaraTerkirimNama
                      ? `✔ Suaramu: ${suaraTerkirimNama}`
                      : targetDipilih
                        ? `Target: ${targetDipilih.nama}`
                        : 'Ketuk profil kiri/kanan untuk pilih'}
                </span>

                <TombolPilArena
                  type="button"
                  varian="biru"
                  disabled={!targetDipilih}
                  onClick={() => {
                    if (!targetDipilih) return;
                    putarSuara('panelTap', { volume: 0.65 });
                    aksi('vote', { id: targetDipilih.id });
                  }}
                >
                  {targetDipilih ? `🚪 Usir ${targetDipilih.nama}` : 'Pilih Tersangka'}
                </TombolPilArena>

                <TombolPilArena
                  type="button"
                  varian="emas"
                  onClick={() => {
                    putarSuara('panelTap1', { volume: 0.6 });
                    aksi('vote', { id: '__SKIP__' });
                  }}
                >
                  {s.suaraSaya === '__SKIP__' ? '✔ Skip Voting' : '⏭️ Skip Voting'}
                </TombolPilArena>

                <p className="text-[11px] font-bold tabular-nums text-white/85">
                  {s.sudahVote.length} dari {s.hidup.length} sudah memilih
                </p>
              </>
            )}
          </div>
        )}

        {s.fase === 'hasil_vote' && (() => {
          const skipMenang = s.tally[0]?.id === '__SKIP__';
          return (
            <div className="flex w-full max-w-[245px] flex-col items-center gap-2 rounded-2xl border border-white/25 bg-[#0B2D71]/80 p-3 text-center backdrop-blur-sm">
              <p className="text-3xl leading-none">{s.diusir ? '🚪' : skipMenang ? '⏭️' : '🤝'}</p>
              <p className="text-sm font-extrabold leading-tight">
                {s.diusir ? `${s.diusir.nama} diusir!` : skipMenang ? 'Voting diskip' : 'Suara seri'}
              </p>
              <p className="text-[11px] font-semibold text-white/85">
                {s.diusir
                  ? `Ternyata dia ${namaPeran(s.diusir.peran, s.modePeran)}.`
                  : 'Tidak ada yang diusir. Lanjut putaran berikutnya!'}
              </p>
              {s.tally.length > 0 && (
                <div className="mt-1 flex w-full flex-col gap-1 border-t border-white/15 pt-1.5 text-[11px] font-bold">
                  {s.tally.map((t) => (
                    <div key={t.id} className="flex items-center justify-between gap-2">
                      <span className="truncate">
                        {t.id === '__SKIP__' ? '⏭️ Skip' : (s.pemain.find((p) => p.id === t.id)?.nama || 'Pemain')}
                      </span>
                      <span className="shrink-0 tabular-nums text-[#FFE14D]">{t.jumlah} suara</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {s.fase === 'tebak_mrwhite' && (
          <div className="flex w-full max-w-[240px] flex-col items-center gap-2.5 text-center">
            {s.sayaDiusir && !s.penonton ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!tebakan.trim()) return;
                  aksi('tebak', { kata: tebakan });
                }}
                className="flex w-full flex-col items-center gap-2"
              >
                <span className="rounded-full bg-[#FFE14D] px-3 py-0.5 text-[11px] font-black text-slate-950">
                  🎯 Kesempatan Terakhir!
                </span>
                <input
                  value={tebakan}
                  onChange={(e) => setTebakan(e.target.value)}
                  placeholder="Tebak kata warga…"
                  autoFocus
                  className="h-11 w-full rounded-full border-2 border-white/80 bg-white px-4 text-center text-base font-extrabold text-slate-900 outline-none focus:border-[#FFE14D]"
                />
                <TombolPilArena type="submit" varian="biru" disabled={!tebakan.trim()}>
                  Tebak Kata!
                </TombolPilArena>
              </form>
            ) : (
              <div className="w-full rounded-2xl border border-white/20 bg-white/15 px-3 py-3 backdrop-blur-sm">
                <p className="text-3xl leading-none">🤫</p>
                <p className="mt-1 text-sm font-extrabold">{s.diusir?.nama} sedang menebak…</p>
                <p className="mt-0.5 text-[11px] font-semibold text-white/85">Semoga tebakannya meleset!</p>
              </div>
            )}
          </div>
        )}

        {s.fase === 'selesai' && (
          <div className="flex w-full max-w-[245px] flex-col items-center gap-2.5 text-center">
            <div className="w-full rounded-2xl border border-white/25 bg-[#0B2D71]/80 p-3 backdrop-blur-sm">
              <p className="text-3xl leading-none">
                {!adaPenyusup && s.pemenang !== 'warga' ? '🤫' : (s.pemenang === 'warga' ? '🎉' : '🕵️')}
              </p>
              <h2 className="mt-1 font-display text-base font-extrabold leading-tight text-[#FFE14D]">
                {judulAkhir}
              </h2>
              <p className="mt-0.5 text-[11px] font-semibold text-white/90">{s.alasan}</p>
              {s.ungkap && !aturPeran && (
                <p className="mt-1.5 rounded-xl bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white">
                  Warga: <span className="text-[#FFE14D]">{s.ungkap.kataWarga}</span>
                  {adaPenyusup ? (
                    <> · Penyusup: <span className="text-rose-300">{s.ungkap.kataPenyusup}</span></>
                  ) : null}
                </p>
              )}
            </div>

            <TombolPilArena
              type="button"
              varian="biru"
              onClick={() => { putarSuara('panelTap1', { volume: 0.6 }); setBukaPemainModal(true); }}
            >
              <Users className="h-4 w-4" />
              <span>Ungkap Semua Peran</span>
            </TombolPilArena>
          </div>
        )}
      </PenyusupArenaShell>

      {/* Kartu Geser Layar Penuh saat fase peran dibuka */}
      {s.fase === 'peran' && !s.penonton && bukaKartuPeran && (
        <KartuLayarPenuh
          selaluTampilBawah
          judul={aturPeran ? 'KARTU PERAN' : 'KARTU RAHASIA'}
          petunjuk={aturPeran ? 'Tarik kartu ke atas untuk melihat peranmu' : 'Tarik kartu ke atas untuk melihat katamu'}
          teksBacakan={buatTeksBacakan(s)}
          atas={<IsiKataBesar kata={s.kataSaya} mrWhite={s.mrWhite} modePeran={s.modePeran} peran={s.peranSaya} />}
          bawah={
            <button
              type="button"
              onClick={() => { putarSuara('paper', { volume: 0.6 }); setBukaKartuPeran(false); }}
              className="min-h-[52px] w-full rounded-2xl bg-slate-900 px-6 py-3 text-base font-extrabold text-white shadow-lg active:scale-[0.98]"
            >
              ✓ Sudah hafal — kembali ke arena
            </button>
          }
        />
      )}

      {/* Lembar cek kata / peran kapan saja */}
      {bukaIntipKata && !s.penonton && (
        <LembarKata
          kata={s.kataSaya}
          mrWhite={s.mrWhite}
          modePeran={s.modePeran}
          peran={s.peranSaya}
          teksBacakan={buatTeksBacakan(s)}
          onTutup={() => { putarSuara('paper', { volume: 0.6 }); setBukaIntipKata(false); }}
        />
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
                className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-rose-500 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!s.penonton && (
              <button
                type="button"
                onClick={() => {
                  setBukaMenu(false);
                  if (s.fase === 'peran') setBukaKartuPeran(true);
                  else setBukaIntipKata(true);
                }}
                className="flex min-h-[48px] items-center gap-3 rounded-2xl bg-blue-50 px-4 py-3 text-left text-sm font-extrabold text-[#2563EB] hover:bg-blue-100"
              >
                <Lock className="h-4 w-4 shrink-0" />
                <span>{aturPeran ? 'Cek Peranku' : 'Cek Kataku'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => { setBukaMenu(false); arenaKontrol?.onBukaVoice?.(); }}
              className="flex min-h-[48px] items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3 text-left text-sm font-extrabold text-slate-800 hover:bg-slate-100"
            >
              <span className="flex items-center gap-3">
                {aktifVoice && modeMic === 'mati' ? <MicOff className="h-4 w-4 shrink-0 text-amber-600" /> : <Mic className="h-4 w-4 shrink-0 text-emerald-600" />}
                <span>Voice Chat</span>
              </span>
              <span className="rounded-lg bg-white px-2 py-0.5 text-xs font-bold text-slate-500">
                {aktifVoice ? 'Aktif' : 'Mati'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => { setBukaMenu(false); arenaKontrol?.onBukaCaraMain?.(); }}
              className="flex min-h-[48px] items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3 text-left text-sm font-extrabold text-slate-800 hover:bg-slate-100"
            >
              <HelpCircle className="h-4 w-4 shrink-0 text-amber-500" />
              <span>Cara Bermain</span>
            </button>

            <button
              type="button"
              onClick={() => { setBukaMenu(false); arenaKontrol?.onKeluar?.(); }}
              className="flex min-h-[48px] items-center gap-3 rounded-2xl bg-rose-50 px-4 py-3 text-left text-sm font-extrabold text-rose-600 hover:bg-rose-100"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Keluar dari Game</span>
            </button>
          </div>
        </div>
      )}

      {/* Modal Pemain, Komposisi, Skor Live & Ungkap Peran (kanan atas) */}
      {bukaPemainModal && (
        <div
          className="fixed inset-0 z-[98] flex items-end justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Pemain dan komposisi peran"
          onClick={() => setBukaPemainModal(false)}
        >
          <div
            className="anim-pop flex max-h-[82dvh] w-full max-w-md flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-4 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-extrabold leading-tight">Pemain & Peran</h3>
                <p className="text-xs font-semibold text-slate-500">{infoKomposisi}</p>
              </div>
              <button
                type="button"
                onClick={() => setBukaPemainModal(false)}
                aria-label="Tutup daftar pemain"
                className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-rose-500 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-0.5">
              {s.ungkap && (
                <div className="rounded-2xl border border-blue-200 bg-blue-50 p-3">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#2563EB]">
                    <Shield className="h-3.5 w-3.5" />
                    <span>Hasil Ungkap Peran</span>
                  </p>
                  {!aturPeran && (
                    <p className="mb-2 text-xs font-extrabold text-slate-800">
                      Kata Warga: {s.ungkap.kataWarga}
                      {adaPenyusup ? ` · Kata Penyusup: ${s.ungkap.kataPenyusup}` : ''}
                    </p>
                  )}
                  <div className="flex flex-col gap-1">
                    {s.pemain.map((p) => (
                      <div key={p.id} className="flex items-center justify-between rounded-xl bg-white px-3 py-1.5 text-xs font-bold">
                        <span>{p.avatar} {p.nama}</span>
                        <span className={s.ungkap.peran[p.id] === 'warga' ? 'text-emerald-600' : 'text-rose-600'}>
                          {namaPeran(s.ungkap.peran[p.id], s.modePeran)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <DynamicScoreboard ringkas={false} bicaraMap={bicaraMap} />
            </div>

            {arenaKontrol?.bisaTonton && (
              <button
                type="button"
                onClick={() => { setBukaPemainModal(false); arenaKontrol.onBukaTonton?.(); }}
                className="min-h-[44px] rounded-2xl bg-amber-400 px-4 py-2 text-sm font-extrabold text-slate-950 shadow-sm active:scale-95"
              >
                👁️ Pantau Progres Pemain
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
