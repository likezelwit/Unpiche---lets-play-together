'use client';
import { useState } from 'react';
import { usePermainan } from '@/context/PermainanContext';
import { Layar, Tombol } from '@/components/ui';
import PapanHasil from '@/components/efek/PapanHasil';

export default function HasilAkhir() {
  const { room, idPemain, kembaliLobi, mulai, daftarGame } = usePermainan();
  const [galat, setGalat] = useState('');
  const meta = daftarGame.find((g) => g.id === room.mode);
  // Poin lobby kumulatif (tersimpan di lobby, tetap walau ganti game). Gabungkan dengan hasil permainan ini.
  const poinLobby = room.poinLobby || {};
  const papan = (room.hasil?.papanSkor ?? []).map((p) => ({ ...p, total: poinLobby[p.id] ?? p.total ?? p.skor }));
  const sayaHost = room.idHost === idPemain;

  // Main lagi: game yang sama dimulai lagi (dengan hitung mundur), poin total terus bertambah
  const mainLagi = async () => { const r = await mulai(); if (r && r.ok === false) setGalat(r.pesan || 'Tidak bisa memulai lagi.'); };

  return (
    <Layar warna={meta?.warna ?? '#FFE14D'}>
      <PapanHasil papan={papan} idSaya={idPemain} judul={`Hasil ${meta?.nama ?? ''}`} ringkasan={room.hasil?.ringkasan} />
      {galat && <p role="alert" className="rounded-xl border-4 border-[#1A1033] bg-[#FF5CA8] px-4 py-3 font-bold">{galat}</p>}
      <div className="mt-auto">
        {sayaHost
          ? (
            <div className="grid grid-cols-2 gap-3">
              <Tombol muat warna="#FFFFFF" terang={false} className="!text-xl" onClick={mainLagi}>🔁 Main lagi</Tombol>
              <Tombol muat warna="#5B2EFF" className="!text-xl" onClick={kembaliLobi}>Ke lobi</Tombol>
            </div>
          )
          : <p className="text-center text-lg font-bold">Menunggu host: main lagi atau kembali ke lobi…</p>}
      </div>
    </Layar>
  );
}
