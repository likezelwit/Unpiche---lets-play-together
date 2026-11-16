/* UnpicHe Audio Engine — Web Audio API murni (synthesized, no external files).
   Memperluas UP dengan: UP.sfx(name), UP.musicStart/Stop, UP.setMusic, dan
   meng-override UP.beep agar route lewat engine. AudioContext di-resume saat
   gesture pertama (kebijakan autoplay browser). */
(function () {
  const UP = window.UP;
  if (!UP) return;

  let actx = null, master = null, musicGain = null, tried = false;
  let musicTimer = null, musicStep = 0, musicNextTime = 0;
  let musicOn = !!UP.jget('up:music', true);
  let vibrateOn = UP.jget('up:vibrate', true);

  function ensure() {
    if (actx || tried) return actx;
    tried = true;
    try {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      master = actx.createGain(); master.gain.value = 0.5; master.connect(actx.destination);
      musicGain = actx.createGain(); musicGain.gain.value = 0.0; musicGain.connect(master);
    } catch (e) { actx = null; }
    return actx;
  }
  function resume() { const a = ensure(); if (a && a.state === 'suspended') a.resume(); }

  /* --- primitives --- */
  function tone(freq, dur, vol, type, when, glideTo) {
    const a = ensure(); if (!a) return;
    const t0 = when || a.currentTime;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(Math.max(1, glideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, filterFreq, when) {
    const a = ensure(); if (!a) return;
    const t0 = when || a.currentTime;
    const n = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq || 1200;
    const g = a.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master); src.start(t0); src.stop(t0 + dur);
  }
  function seq(notes, step) { const a = ensure(); if (!a) return; let t = a.currentTime; notes.forEach(n => { tone(n[0], n[1], n[2], n[3] || 'sine', t, n[4]); t += step; }); }

  /* --- SFX bank --- */
  const SFX = {
    click() { tone(620, 0.06, 0.18, 'square'); },
    back() { tone(440, 0.12, 0.16, 'sawtooth', null, 220); },
    select() { tone(740, 0.07, 0.16, 'square'); },
    open() { tone(300, 0.18, 0.14, 'sine', null, 700); },
    start() { seq([[523, 0.09, 0.2, 'sine'], [659, 0.09, 0.2, 'sine'], [784, 0.14, 0.22, 'sine']], 0.09); },
    reveal() { tone(220, 0.18, 0.18, 'sine', null, 780); noise(0.12, 0.05, 2400); },
    correct() { seq([[659, 0.08, 0.2, 'sine'], [988, 0.12, 0.22, 'sine']], 0.07); },
    wrong() { tone(160, 0.22, 0.22, 'square', null, 90); noise(0.18, 0.08, 600); },
    pass() { tone(560, 0.14, 0.16, 'sine', null, 880); },
    vote() { tone(480, 0.08, 0.14, 'triangle'); },
    tick() { tone(1250, 0.025, 0.06, 'square'); },
    countbeep() { tone(880, 0.12, 0.22, 'sine'); },
    countgo() { tone(1320, 0.22, 0.26, 'sine'); },
    boom() { noise(0.5, 0.3, 900); tone(120, 0.5, 0.28, 'sawtooth', null, 40); },
    penalty() { tone(200, 0.4, 0.22, 'sawtooth', null, 120); },
    win() { seq([[523, 0.1, 0.22, 'square'], [659, 0.1, 0.22, 'square'], [784, 0.1, 0.22, 'square'], [1047, 0.28, 0.26, 'square']], 0.1); setTimeout(() => { tone(1568, 0.18, 0.16, 'sine'); tone(2093, 0.16, 0.12, 'sine'); }, 420); },
    lose() { seq([[440, 0.18, 0.2, 'sawtooth'], [330, 0.18, 0.2, 'sawtooth'], [220, 0.32, 0.22, 'sawtooth']], 0.16); },
    confetti() { for (let i = 0; i < 6; i++) setTimeout(() => tone(1200 + Math.random() * 900, 0.08, 0.12, 'sine'), i * 70); },
    join() { tone(880, 0.08, 0.12, 'sine'); }
  };

  UP.sfx = function (name) {
    if (!UP.sound) return;
    resume();
    const f = SFX[name]; if (f) { try { f(); } catch (e) {} }
  };
  /* Backward-compat: UP.beep lama tetap jalan (route ke tone). */
  UP.beep = function (f, d, v, type) { if (!UP.sound) return; resume(); tone(f || 660, d || 0.08, v || 0.12, type || 'sine'); };
  UP.vibrate = function (ms) { if (vibrateOn) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} } };

  /* --- Background music: chiptune loop (bass + lead), scheduler lookahead --- */
  // C major / A minor vibe, 8-step bass + 8-step lead, ~112bpm.
  const BASS = [130.81, 0, 130.81, 0, 196.00, 0, 174.61, 0];           // C3 pulses
  const LEAD = [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 0]; // C5-D5-E5-G5...
  const STEP = 0.27; // seconds per 8th note
  function schedMusic() {
    const a = ensure(); if (!a) return;
    while (musicNextTime < a.currentTime + 0.4) {
      const b = BASS[musicStep % 8], l = LEAD[musicStep % 8];
      if (b) { const o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.value = b; g.gain.setValueAtTime(0.0001, musicNextTime); g.gain.exponentialRampToValueAtTime(0.12, musicNextTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, musicNextTime + STEP * 0.9); o.connect(g); g.connect(musicGain); o.start(musicNextTime); o.stop(musicNextTime + STEP); }
      if (l) { const o = a.createOscillator(), g = a.createGain(); o.type = 'square'; o.frequency.value = l; g.gain.setValueAtTime(0.0001, musicNextTime); g.gain.exponentialRampToValueAtTime(0.05, musicNextTime + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, musicNextTime + STEP * 0.7); o.connect(g); g.connect(musicGain); o.start(musicNextTime); o.stop(musicNextTime + STEP); }
      musicNextTime += STEP; musicStep++;
    }
  }
  UP.setMusic = function (on) {
    musicOn = !!on; UP.jset('up:music', musicOn);
    const a = ensure(); if (!a) return;
    if (musicOn && UP.sound) {
      resume();
      musicGain.gain.cancelScheduledValues(a.currentTime);
      musicGain.gain.setValueAtTime(musicGain.gain.value, a.currentTime);
      musicGain.gain.linearRampToValueAtTime(0.5, a.currentTime + 0.6);
      if (!musicTimer) { musicNextTime = a.currentTime + 0.1; musicStep = 0; musicTimer = setInterval(schedMusic, 120); schedMusic(); }
    } else {
      if (musicGain) { musicGain.gain.cancelScheduledValues(a.currentTime); musicGain.gain.setValueAtTime(musicGain.gain.value, a.currentTime); musicGain.gain.linearRampToValueAtTime(0, a.currentTime + 0.4); }
      if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    }
  };
  UP.setVibrate = function (on) { vibrateOn = !!on; UP.jset('up:vibrate', vibrateOn); };
  UP.musicEnabled = () => musicOn;

  // Resume audio + mulai musik saat gesture pertama (penting untuk HP).
  function firstGesture() {
    resume();
    if (musicOn && UP.sound && !musicTimer) UP.setMusic(true);
    document.removeEventListener('pointerdown', firstGesture);
    document.removeEventListener('keydown', firstGesture);
  }
  document.addEventListener('pointerdown', firstGesture, { once: true, passive: true });
  document.addEventListener('keydown', firstGesture, { once: true });
  // Sebagian browser butuh resume eksplisit saat tab kembali terlihat.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) resume(); });
})();
