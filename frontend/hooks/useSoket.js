// ============================================================
// hooks/useSoket.js — Hook React untuk koneksi & state room realtime
// Membungkus Socket.io agar komponen mudah membaca/mengirim event.
// ============================================================
import { useEffect, useState, useCallback } from 'react';
import { soket, emitTungguAck } from '../services/socket';

export default function useSoket() {
  const [terhubung, setTerhubung] = useState(false);
  const [stateRoom, setStateRoom] = useState(null);   // snapshot lobby:state
  const [pesanError, setPesanError] = useState('');

  useEffect(() => {
    const saatSambung = () => setTerhubung(true);
    const saatPutus = () => setTerhubung(false);
    const terimaState = (room) => setStateRoom(room);
    const terimaError = ({ pesan }) => setPesanError(pesan);

    soket.on('connect', saatSambung);
    soket.on('disconnect', saatPutus);
    soket.on('lobby:state', terimaState);      // sinkronisasi lobby real-time
    soket.on('lobby:error', terimaError);

    return () => {
      soket.off('connect', saatSambung);
      soket.off('disconnect', saatPutus);
      soket.off('lobby:state', terimaState);
      soket.off('lobby:error', terimaError);
    };
  }, []);

  // Buat room baru -> mengembalikan kode room 4-6 digit
  const buatRoom = useCallback(async (namaPanggilan, avatar) => {
    const respons = await emitTungguAck('lobby:buat', { namaPanggilan, avatar });
    if (!respons.ok) setPesanError(respons.pesan || 'Gagal membuat room');
    return respons;
  }, []);

  // Gabung room lewat kode
  const gabungRoom = useCallback(async (kodeRoom, namaPanggilan, avatar) => {
    const respons = await emitTungguAck('lobby:gabung', { kodeRoom, namaPanggilan, avatar });
    if (!respons.ok) setPesanError(respons.pesan || 'Gagal bergabung');
    return respons;
  }, []);

  // Ready check / pilih mode / mulai permainan
  const kirimSiap = useCallback((siap) => soket.emit('lobby:siap', { siap }), []);
  const pilihMode = useCallback((mode, kategori) => soket.emit('lobby:pilihMode', { mode, kategori }), []);
  const mulaiMain = useCallback(() => soket.emit('game:mulai'), []);

  return {
    terhubung, stateRoom, pesanError, setPesanError,
    buatRoom, gabungRoom, kirimSiap, pilihMode, mulaiMain,
  };
}
