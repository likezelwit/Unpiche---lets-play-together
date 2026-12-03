'use client';
// context/VoiceContext.jsx — Voice Chat online real-time berbasis WebRTC (P2P Audio) + signaling Firebase RTDB.
// Mendukung Mic On/Off, Push-to-Talk (PTT), deteksi siapa yang berbicara (Web Audio VAD),
// serta deteksi jaringan ketat (ICE restart + fallback Chat teks).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ref, set, update, remove, push, onValue, onChildAdded, onDisconnect, serverTimestamp,
} from 'firebase/database';
import { ambilFirebase } from '@/lib/firebase';
import { usePermainan } from '@/context/PermainanContext';
import { bacaPengaturan, langgananPengaturan, tulisPengaturan, volumeVoice } from '@/lib/pengaturan.js';

const ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
  iceCandidatePoolSize: 4,
};

const VoiceKonteks = createContext(null);
export const useVoice = () => useContext(VoiceKonteks);

export function VoiceProvider({ children }) {
  const { room, idPemain } = usePermainan();
  const kode = room?.kode || null;

  const [aktifVoice, setAktifVoice] = useState(false);
  const [modeMic, setModeMic] = useState('buka'); // 'buka' | 'ptt' | 'mati'
  const [pttTekan, setPttTekan] = useState(false);
  const [speakerAktif, setSpeakerAktif] = useState(true);
  const [statusMic, setStatusMic] = useState('belum'); // 'belum' | 'minta' | 'siap' | 'ditolak' | 'tidakAda'
  const [galatVoice, setGalatVoice] = useState('');
  const [pesertaVoice, setPesertaVoice] = useState({});
  const [statusPeer, setStatusPeer] = useState({});
  const [vadMap, setVadMap] = useState({});
  const [mutedPeers, setMutedPeers] = useState({});

  const fbRef = useRef(null);
  const localStreamRef = useRef(null);
  const peersRef = useRef(new Map());
  const audioCtxRef = useRef(null);
  const vadEntriesRef = useRef(new Map()); // id -> { analyser, data, source, lastActive }
  const modeMicRef = useRef(modeMic);
  const pttTekanRef = useRef(pttTekan);
  const speakerAktifRef = useRef(speakerAktif);
  const mutedPeersRef = useRef(mutedPeers);
  const aktifVoiceRef = useRef(aktifVoice);
  const kodeRef = useRef(kode);
  const idPemainRef = useRef(idPemain);
  const roomRef = useRef(room);
  const bicaraSayaTerakhirRef = useRef(false);

  modeMicRef.current = modeMic;
  pttTekanRef.current = pttTekan;
  speakerAktifRef.current = speakerAktif;
  mutedPeersRef.current = mutedPeers;
  aktifVoiceRef.current = aktifVoice;
  kodeRef.current = kode;
  idPemainRef.current = idPemain;
  roomRef.current = room;

  const terapkanMuteLokal = useCallback((mode = modeMicRef.current, tekan = pttTekanRef.current) => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const nyala = mode === 'buka' || (mode === 'ptt' && tekan);
    stream.getAudioTracks().forEach((t) => { t.enabled = nyala; });
  }, []);

  const terapkanVolumeRemote = useCallback((spAktif = speakerAktifRef.current, petaMute = mutedPeersRef.current) => {
    const vol = spAktif ? Math.max(0, Math.min(1, volumeVoice())) : 0;
    peersRef.current.forEach((entry, pid) => {
      if (entry.audioEl) {
        const peerMuted = Boolean(petaMute?.[pid]);
        entry.audioEl.volume = peerMuted ? 0 : vol;
        entry.audioEl.muted = !spAktif || peerMuted;
      }
    });
  }, []);

  // Ikuti perubahan volume Voice di Pengaturan secara real-time
  useEffect(() => {
    return langgananPengaturan(() => {
      terapkanVolumeRemote(speakerAktifRef.current);
    });
  }, [terapkanVolumeRemote]);

  const pasangAnalyser = useCallback((id, stream) => {
    if (!stream || typeof window === 'undefined') return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new AC();
      }
      const ac = audioCtxRef.current;
      if (ac.state === 'suspended') ac.resume().catch(() => {});

      const lama = vadEntriesRef.current.get(id);
      if (lama?.source) {
        try { lama.source.disconnect(); } catch {}
      }
      const source = ac.createMediaStreamSource(stream);
      const analyser = ac.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.5;
      source.connect(analyser);
      vadEntriesRef.current.set(id, {
        analyser,
        data: new Uint8Array(analyser.frequencyBinCount),
        source,
        lastActive: 0,
      });
    } catch {}
  }, []);

  const lepasAnalyser = useCallback((id) => {
    const lama = vadEntriesRef.current.get(id);
    if (lama?.source) {
      try { lama.source.disconnect(); } catch {}
    }
    vadEntriesRef.current.delete(id);
    setVadMap((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const tutupPeer = useCallback((peerId) => {
    const entry = peersRef.current.get(peerId);
    if (!entry) return;
    clearTimeout(entry.restartTimer);
    try {
      entry.pc.onicecandidate = null;
      entry.pc.onnegotiationneeded = null;
      entry.pc.ontrack = null;
      entry.pc.oniceconnectionstatechange = null;
      entry.pc.onconnectionstatechange = null;
      entry.pc.close();
    } catch {}
    if (entry.audioEl) {
      try {
        entry.audioEl.pause();
        entry.audioEl.srcObject = null;
        entry.audioEl.remove();
      } catch {}
    }
    peersRef.current.delete(peerId);
    lepasAnalyser(peerId);
    setStatusPeer((prev) => {
      if (!(peerId in prev)) return prev;
      const next = { ...prev };
      delete next[peerId];
      return next;
    });
  }, [lepasAnalyser]);

  const kirimSignal = useCallback((targetId, payload) => {
    const db = fbRef.current?.db;
    const k = kodeRef.current;
    const saya = idPemainRef.current;
    if (!db || !k || !saya || !targetId || !/^[A-Za-z0-9_-]{4,128}$/.test(String(targetId))) return;
    push(ref(db, `rooms/${k}/rtc/${targetId}`), {
      from: saya,
      ...payload,
      t: Date.now(),
    }).catch(() => {});
  }, []);

  const ensurePeer = useCallback((peerId) => {
    const saya = idPemainRef.current;
    if (!saya || !peerId || peerId === saya) return null;
    if (peersRef.current.has(peerId)) return peersRef.current.get(peerId);

    const pc = new RTCPeerConnection(ICE_CONFIG);
    const polite = saya > peerId;
    const entry = {
      pc,
      polite,
      makingOffer: false,
      ignoreOffer: false,
      isSettingRemoteAnswerPending: false,
      pendingIce: [],
      audioEl: null,
      restartCount: 0,
      restartTimer: null,
      sender: null,
    };
    peersRef.current.set(peerId, entry);
    setStatusPeer((prev) => ({ ...prev, [peerId]: 'menghubungkan' }));

    // Pasang trek mikrofon jika tersedia, jika tidak pakai recvonly agar tetap bisa mendengar
    const localStream = localStreamRef.current;
    const track = localStream?.getAudioTracks()?.[0] || null;
    try {
      if (track && localStream) {
        entry.sender = pc.addTrack(track, localStream);
      } else {
        const trans = pc.addTransceiver('audio', { direction: 'recvonly' });
        entry.sender = trans.sender;
      }
    } catch {}

    pc.onicecandidate = ({ candidate }) => {
      if (candidate) {
        kirimSignal(peerId, { type: 'ice', candidate: candidate.toJSON() });
      }
    };

    pc.onnegotiationneeded = async () => {
      // Hanya peer yang lebih kecil ID-nya (atau saat track baru dipasang setelah stabil) yang mengirim offer
      if (entry.makingOffer) return;
      if (saya > peerId && !pc.currentRemoteDescription) return;
      try {
        entry.makingOffer = true;
        await pc.setLocalDescription();
        kirimSignal(peerId, {
          type: 'description',
          description: pc.localDescription.toJSON(),
        });
      } catch {
      } finally {
        entry.makingOffer = false;
      }
    };

    pc.ontrack = (ev) => {
      const stream = ev.streams?.[0] || new MediaStream([ev.track]);
      if (!entry.audioEl && typeof document !== 'undefined') {
        const audio = document.createElement('audio');
        audio.autoplay = true;
        audio.playsInline = true;
        audio.style.display = 'none';
        document.body.appendChild(audio);
        entry.audioEl = audio;
      }
      if (entry.audioEl) {
        entry.audioEl.srcObject = stream;
        const peerMuted = Boolean(mutedPeersRef.current?.[peerId]);
        entry.audioEl.volume = speakerAktifRef.current && !peerMuted ? Math.max(0, Math.min(1, volumeVoice())) : 0;
        entry.audioEl.muted = !speakerAktifRef.current || peerMuted;
        entry.audioEl.play().catch(() => {});
      }
      pasangAnalyser(peerId, stream);
    };

    const cekKoneksi = () => {
      const st = pc.connectionState || pc.iceConnectionState;
      if (st === 'connected' || st === 'completed') {
        clearTimeout(entry.restartTimer);
        entry.restartCount = 0;
        setStatusPeer((prev) => (prev[peerId] === 'terhubung' ? prev : { ...prev, [peerId]: 'terhubung' }));
      } else if (st === 'failed') {
        clearTimeout(entry.restartTimer);
        if (entry.restartCount < 1 && !entry.polite) {
          entry.restartCount++;
          setStatusPeer((prev) => ({ ...prev, [peerId]: 'menghubungkan' }));
          try { pc.restartIce(); } catch { setStatusPeer((prev) => ({ ...prev, [peerId]: 'gagal' })); }
        } else {
          setStatusPeer((prev) => ({ ...prev, [peerId]: 'gagal' }));
        }
      } else if (st === 'disconnected') {
        clearTimeout(entry.restartTimer);
        entry.restartTimer = setTimeout(() => {
          const cur = pc.connectionState || pc.iceConnectionState;
          if (cur === 'disconnected' || cur === 'failed') {
            if (entry.restartCount < 1 && !entry.polite) {
              entry.restartCount++;
              try { pc.restartIce(); } catch {}
            } else {
              setStatusPeer((prev) => ({ ...prev, [peerId]: 'gagal' }));
            }
          }
        }, 4500);
      } else if (st === 'closed') {
        setStatusPeer((prev) => ({ ...prev, [peerId]: 'gagal' }));
      }
    };

    pc.onconnectionstatechange = cekKoneksi;
    pc.oniceconnectionstatechange = cekKoneksi;

    return entry;
  }, [kirimSignal, pasangAnalyser]);

  const ambilMikrofon = useCallback(async () => {
    const peng = bacaPengaturan();
    if (peng.izinkanMikrofon === false) {
      setStatusMic('ditolak');
      setGalatVoice('Izin mikrofon dimatikan di Pengaturan. Kamu tetap bisa mendengar & pakai Chat teks.');
      return null;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatusMic('tidakAda');
      setGalatVoice('Browser tidak mendukung mikrofon. Kamu tetap bisa mendengar & pakai Chat teks.');
      return null;
    }
    setStatusMic('minta');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      localStreamRef.current = stream;
      setStatusMic('siap');
      setGalatVoice('');
      tulisPengaturan({ izinMikrofon: 'diberikan', izinkanMikrofon: true });
      terapkanMuteLokal(modeMicRef.current, pttTekanRef.current);
      if (idPemainRef.current) pasangAnalyser(idPemainRef.current, stream);

      // Update semua peer yang sudah ada agar ikut mengirim audio
      const track = stream.getAudioTracks()[0];
      if (track) {
        peersRef.current.forEach((entry) => {
          try {
            const trans = entry.pc.getTransceivers().find((t) => t.sender === entry.sender || t.receiver?.track?.kind === 'audio');
            if (trans) {
              trans.direction = 'sendrecv';
              trans.sender.replaceTrack(track).catch(() => {});
            } else {
              entry.sender = entry.pc.addTrack(track, stream);
            }
          } catch {}
        });
      }
      return stream;
    } catch (e) {
      const st = e?.name === 'NotFoundError' ? 'tidakAda' : 'ditolak';
      setStatusMic(st);
      tulisPengaturan({ izinMikrofon: st });
      setGalatVoice(
        st === 'tidakAda'
          ? 'Mikrofon tidak ditemukan — mode dengar aktif. Pakai Chat teks jika ingin membalas.'
          : 'Akses mikrofon ditolak — mode dengar aktif. Gunakan Chat teks sebagai cadangan.'
      );
      return null;
    }
  }, [pasangAnalyser, terapkanMuteLokal]);

  const keluarVoice = useCallback(() => {
    setAktifVoice(false);
    setPttTekan(false);
    setGalatVoice('');
    bicaraSayaTerakhirRef.current = false;

    const allPeers = Array.from(peersRef.current.keys());
    allPeers.forEach((pid) => tutupPeer(pid));

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (idPemainRef.current) lepasAnalyser(idPemainRef.current);

    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }

    const db = fbRef.current?.db;
    const k = kodeRef.current;
    const saya = idPemainRef.current;
    if (db && k && saya) {
      remove(ref(db, `rooms/${k}/voice/${saya}`)).catch(() => {});
      remove(ref(db, `rooms/${k}/rtc/${saya}`)).catch(() => {});
    }
    setPesertaVoice({});
    setStatusPeer({});
    setVadMap({});
  }, [tutupPeer, lepasAnalyser]);

  const gabungVoice = useCallback(async (modeAwal = 'buka') => {
    if (!kodeRef.current || !idPemainRef.current) return;
    if (typeof RTCPeerConnection === 'undefined') {
      setGalatVoice('Perangkat ini tidak mendukung WebRTC Voice. Gunakan Chat teks ya!');
      return;
    }
    modeMicRef.current = modeAwal;
    setModeMic(modeAwal);
    setPttTekan(false);
    setAktifVoice(true);
    setGalatVoice('');

    const stream = modeAwal === 'mati' ? null : await ambilMikrofon();
    if (!stream && modeAwal !== 'mati') {
      // Tetap lanjut masuk dalam mode dengar (listen-only)
      modeMicRef.current = 'mati';
      setModeMic('mati');
    } else {
      terapkanMuteLokal(modeAwal, false);
    }
  }, [ambilMikrofon, terapkanMuteLokal]);

  const ubahModeMic = useCallback(async (modeBaru) => {
    modeMicRef.current = modeBaru;
    setModeMic(modeBaru);
    if (modeBaru !== 'ptt') {
      pttTekanRef.current = false;
      setPttTekan(false);
    }
    if (modeBaru !== 'mati' && !localStreamRef.current) {
      const stream = await ambilMikrofon();
      if (!stream) {
        modeMicRef.current = 'mati';
        setModeMic('mati');
        return;
      }
    }
    terapkanMuteLokal(modeBaru, pttTekanRef.current);
    const db = fbRef.current?.db;
    if (db && kodeRef.current && idPemainRef.current && aktifVoiceRef.current) {
      update(ref(db, `rooms/${kodeRef.current}/voice/${idPemainRef.current}`), {
        mode: modeBaru,
        t: serverTimestamp(),
      }).catch(() => {});
    }
  }, [ambilMikrofon, terapkanMuteLokal]);

  const setPtt = useCallback((tekan) => {
    const val = Boolean(tekan);
    pttTekanRef.current = val;
    setPttTekan(val);
    terapkanMuteLokal(modeMicRef.current, val);
  }, [terapkanMuteLokal]);

  const toggleSpeaker = useCallback(() => {
    setSpeakerAktif((prev) => {
      const next = !prev;
      speakerAktifRef.current = next;
      terapkanVolumeRemote(next, mutedPeersRef.current);
      return next;
    });
  }, [terapkanVolumeRemote]);

  const toggleMutePeer = useCallback((peerId) => {
    if (!peerId) return;
    setMutedPeers((prev) => {
      const next = { ...prev, [peerId]: !prev[peerId] };
      if (!next[peerId]) delete next[peerId];
      mutedPeersRef.current = next;
      terapkanVolumeRemote(speakerAktifRef.current, next);
      return next;
    });
  }, [terapkanVolumeRemote]);

  // Keluar dari voice otomatis bila room berakhir/keluar
  useEffect(() => {
    if (!kode && aktifVoiceRef.current) {
      keluarVoice();
    }
  }, [kode, keluarVoice]);

  // Kelola koneksi WebRTC + listener Firebase RTDB selama aktifVoice === true
  useEffect(() => {
    if (!aktifVoice || !kode || !idPemain) return;
    let x;
    try { x = ambilFirebase(); } catch { return; }
    fbRef.current = x;
    const { db } = x;
    const voiceSayaRef = ref(db, `rooms/${kode}/voice/${idPemain}`);
    const rtcSayaRef = ref(db, `rooms/${kode}/rtc/${idPemain}`);

    onDisconnect(voiceSayaRef).remove().catch(() => {});
    onDisconnect(rtcSayaRef).remove().catch(() => {});
    set(voiceSayaRef, {
      aktif: true,
      mode: modeMicRef.current,
      bicara: false,
      t: serverTimestamp(),
    }).catch(() => {});

    const stopVoiceList = onValue(ref(db, `rooms/${kode}/voice`), (snap) => {
      const val = snap.val() || {};
      setPesertaVoice(val);
      const aktifIds = new Set(
        Object.entries(val)
          .filter(([uid, v]) => uid !== idPemain && v?.aktif)
          .map(([uid]) => uid)
      );

      // Tutup peer yang sudah keluar dari voice
      for (const pid of Array.from(peersRef.current.keys())) {
        if (!aktifIds.has(pid)) tutupPeer(pid);
      }

      // Pastikan semua peserta voice aktif memiliki koneksi RTCPeerConnection
      aktifIds.forEach((pid) => {
        ensurePeer(pid);
      });
    }, () => {});

    const stopRtc = onChildAdded(rtcSayaRef, async (snap) => {
      const sig = snap.val();
      remove(snap.ref).catch(() => {});
      if (!sig || !sig.from || sig.from === idPemain) return;
      const entry = ensurePeer(sig.from);
      if (!entry) return;
      const { pc } = entry;

      try {
        if (sig.type === 'description' && sig.description) {
          const desc = sig.description;
          const readyForOffer = !entry.makingOffer && (pc.signalingState === 'stable' || entry.isSettingRemoteAnswerPending);
          const offerCollision = desc.type === 'offer' && !readyForOffer;
          entry.ignoreOffer = !entry.polite && offerCollision;
          if (entry.ignoreOffer) return;

          entry.isSettingRemoteAnswerPending = desc.type === 'answer';
          await pc.setRemoteDescription(desc);
          entry.isSettingRemoteAnswerPending = false;

          // Flush ICE yang datang lebih cepat
          while (entry.pendingIce.length > 0) {
            const cand = entry.pendingIce.shift();
            await pc.addIceCandidate(cand).catch(() => {});
          }

          if (desc.type === 'offer') {
            await pc.setLocalDescription();
            kirimSignal(sig.from, {
              type: 'description',
              description: pc.localDescription.toJSON(),
            });
          }
        } else if (sig.type === 'ice' && sig.candidate) {
          try {
            if (pc.remoteDescription) {
              await pc.addIceCandidate(sig.candidate);
            } else {
              entry.pendingIce.push(sig.candidate);
            }
          } catch (err) {
            if (!entry.ignoreOffer) console.warn('ICE error:', err?.message);
          }
        }
      } catch (err) {
        if (!entry.ignoreOffer) console.warn('RTC signal error:', err?.message);
      }
    }, () => {});

    // Sampling Web Audio API untuk mendeteksi siapa yang lagi berbicara (140ms interval)
    const vadIv = setInterval(() => {
      const now = Date.now();
      const berubah = {};
      let adaPerubahan = false;

      vadEntriesRef.current.forEach((ent, uid) => {
        let aktifBicara = false;
        const bolehBaca = uid !== idPemain || (modeMicRef.current === 'buka' || (modeMicRef.current === 'ptt' && pttTekanRef.current));
        if (bolehBaca && localStreamRef.current !== null || uid !== idPemain) {
          try {
            ent.analyser.getByteTimeDomainData(ent.data);
            let sum = 0;
            for (let i = 0; i < ent.data.length; i++) {
              const v = (ent.data[i] - 128) / 128;
              sum += v * v;
            }
            const rms = Math.sqrt(sum / ent.data.length);
            if (rms > 0.025) ent.lastActive = now;
            aktifBicara = (now - ent.lastActive) < 360;
          } catch {}
        }
        if (uid === idPemain && !bolehBaca) aktifBicara = false;
        berubah[uid] = aktifBicara;
      });

      setVadMap((prev) => {
        const kunciBaru = Object.keys(berubah);
        const kunciLama = Object.keys(prev);
        if (kunciBaru.length === kunciLama.length && kunciBaru.every((k) => Boolean(prev[k]) === Boolean(berubah[k]))) {
          return prev;
        }
        adaPerubahan = true;
        return berubah;
      });

      const sayaBicara = Boolean(berubah[idPemain]);
      if (sayaBicara !== bicaraSayaTerakhirRef.current) {
        bicaraSayaTerakhirRef.current = sayaBicara;
        update(voiceSayaRef, { bicara: sayaBicara }).catch(() => {});
      }
      if (adaPerubahan) {
        // noop, state already queued
      }
    }, 140);

    return () => {
      clearInterval(vadIv);
      stopVoiceList();
      stopRtc();
      onDisconnect(voiceSayaRef).cancel().catch(() => {});
      onDisconnect(rtcSayaRef).cancel().catch(() => {});
      remove(voiceSayaRef).catch(() => {});
      remove(rtcSayaRef).catch(() => {});
    };
  }, [aktifVoice, kode, idPemain, ensurePeer, tutupPeer, kirimSignal]);

  // Bersihkan saat provider unmount
  useEffect(() => () => {
    if (aktifVoiceRef.current) keluarVoice();
  }, [keluarVoice]);

  // Shortcut spasi untuk Push-to-Talk di desktop
  useEffect(() => {
    if (!aktifVoice || modeMic !== 'ptt') return;
    const onDown = (e) => {
      if (e.code !== 'Space' || e.repeat) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      e.preventDefault();
      setPtt(true);
    };
    const onUp = (e) => {
      if (e.code !== 'Space') return;
      if (pttTekanRef.current) setPtt(false);
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [aktifVoice, modeMic, setPtt]);

  // Gabungkan deteksi VAD lokal + status bicara RTDB dari peserta lain
  const bicaraMap = useMemo(() => {
    const out = {};
    Object.entries(pesertaVoice).forEach(([uid, v]) => {
      if (v?.aktif && v?.bicara) out[uid] = true;
    });
    Object.entries(vadMap).forEach(([uid, on]) => {
      if (on) out[uid] = true;
    });
    return out;
  }, [pesertaVoice, vadMap]);

  const adaKendalaJaringan = useMemo(
    () => Object.values(statusPeer).some((st) => st === 'gagal'),
    [statusPeer]
  );

  const nilai = useMemo(() => ({
    aktifVoice,
    modeMic,
    pttTekan,
    speakerAktif,
    statusMic,
    galatVoice,
    adaKendalaJaringan,
    pesertaVoice,
    statusPeer,
    bicaraMap,
    mutedPeers,
    gabungVoice,
    keluarVoice,
    ubahModeMic,
    setPtt,
    toggleSpeaker,
    toggleMutePeer,
  }), [
    aktifVoice, modeMic, pttTekan, speakerAktif, statusMic, galatVoice,
    adaKendalaJaringan, pesertaVoice, statusPeer, bicaraMap, mutedPeers,
    gabungVoice, keluarVoice, ubahModeMic, setPtt, toggleSpeaker, toggleMutePeer,
  ]);

  return <VoiceKonteks.Provider value={nilai}>{children}</VoiceKonteks.Provider>;
}
