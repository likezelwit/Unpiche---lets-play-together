/* UnpicHe core: registri game, router, penyimpanan progres, komponen bersama. */
(function () {
  const jget = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const UP = (window.UP = { games: [], jget, jset });
  UP.lang = jget('up:lang', 'id');             // id | en | both
  UP.sound = jget('up:sound', true);
  UP.names = jget('up:names', ['Pemain 1', 'Pemain 2', 'Pemain 3', 'Pemain 4']);
  UP.reg = g => UP.games.push(g);
  /* Scroll ke atas: window (HP) dan #app (frame ponsel di layar besar). */
  UP.top = () => { window.scrollTo(0, 0); const a = document.getElementById('app'); if (a && a.scrollTo) a.scrollTo(0, 0); };
  UP.setLang = l => { UP.lang = l; jset('up:lang', l); };
  UP.setSound = s => { UP.sound = s; jset('up:sound', s); };
  /* Kata/konten disimpan sebagai "Indonesia|English". */
  UP.w = s => { const [a, b] = String(s).split('|'); return UP.lang === 'en' ? (b || a) : UP.lang === 'both' && b ? a + ' · ' + b : a; };
  UP.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* Judul game: satu blok teks tebal (warna diatur CSS mengikuti tema). */
  UP.title = (name, cls) => '<span class="tt ' + (cls || '') + '">' + UP.esc(name) + '</span>';
  /* Tema warna halaman: beranda atau id game (lihat css bagian 2). */
  UP.theme = id => { document.documentElement.dataset.theme = id || 'home'; };
  UP.rand = (a, b) => a + Math.random() * (b - a);
  UP.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  UP.pick = a => a[Math.floor(Math.random() * a.length)];
  UP.vibrate = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  /* ---- SUARA --------------------------------------------------------------
     File ada di assets/sounds/<nama>.mp3. Dipakai lewat UP.sfx('nama').
     Dimainkan lewat WebAudio (cepat, bisa tumpang tindih); jika gagal, cadangannya
     elemen <audio>. Peta "klik -> suara" otomatis ada di SFX_RULES di bawah. */
  const SOUNDS = ['button', 'button1', 'button2', 'panel_tap', 'select_blobby', 'switch_on', 'switch_off', 'minus', 'remove', 'reset',
    'hot_open', 'hot_close', 'start_the_timer', 'stop_the_timer', 'clock_chime', 'imposter_timer', 'imposter_vote', 'reveal_civilian', 'reveal_imposter'];
  const VOL = { panel_tap: .7, button: .8, button1: .8, button2: .8, switch_on: .8, switch_off: .8, clock_chime: .8, reveal_civilian: .9, reveal_imposter: .9 };
  const SND_BASE = 'assets/sounds/';
  const noAudio = typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent || '');
  let ac, raw = {}, bufs = {}, live = [];
  const ctx = () => {
    if (ac || noAudio) return ac;
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
    return ac;
  };
  /* Unduh file lebih awal; didekode setelah ada sentuhan pertama (aturan autoplay browser). */
  if (!noAudio && typeof fetch === 'function') {
    SOUNDS.forEach(n => { raw[n] = fetch(SND_BASE + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null); });
  }
  const decodeAll = () => {
    const c = ctx(); if (!c) return;
    SOUNDS.forEach(n => {
      if (bufs[n] || !raw[n]) return;
      raw[n].then(ab => ab && c.decodeAudioData(ab.slice(0))).then(b => { if (b) bufs[n] = b; }).catch(() => {});
    });
  };
  const unlock = () => { const c = ctx(); if (!c) return; if (c.state === 'suspended') c.resume().catch(() => {}); decodeAll(); };
  document.addEventListener('pointerdown', unlock, true);
  document.addEventListener('keydown', unlock, true);

  UP.sfx = (name, o) => {
    o = o || {};
    if ((!UP.sound && !o.force) || noAudio) return null;
    try {
      const vol = o.vol != null ? o.vol : (VOL[name] != null ? VOL[name] : .9), c = ctx();
      if (c && bufs[name]) {
        if (c.state === 'suspended') c.resume().catch(() => {});
        const src = c.createBufferSource(), g = c.createGain(); src.buffer = bufs[name]; g.gain.value = vol;
        src.connect(g); g.connect(c.destination);
        const h = { name, stop() { try { src.stop(); } catch (e) {} } };
        live.push(h); src.onended = () => { live = live.filter(x => x !== h); };
        src.start(); return h;
      }
      if (typeof Audio === 'function') {                  /* cadangan: dekode belum siap / file:// */
        const a = new Audio(SND_BASE + name + '.mp3'); a.volume = Math.min(1, vol);
        const h = { name, stop() { try { a.pause(); } catch (e) {} } };
        live.push(h); a.onended = () => { live = live.filter(x => x !== h); };
        const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); return h;
      }
    } catch (e) {}
    return null;
  };
  /* Hentikan suara panjang (mis. pengumuman peran). Tanpa argumen = semuanya. */
  UP.sfxStop = name => { live.filter(h => !name || h.name === name).forEach(h => h.stop()); live = live.filter(h => name && h.name !== name); };

  /* Peta otomatis: elemen yang diketuk -> suara. Urutan penting, yang pertama cocok dipakai.
     Tambahkan data-sfx="nama" pada tombol untuk menimpa, atau data-sfx="none" untuk membisukan. */
  const SILENT_ACTIONS = ['ok', 'sk', 'bad', 'yes', 'no', 'pass'];   /* game memberi nada sendiri */
  const SFX_RULES = [
    [el => el.matches('.sw'), el => el.classList.contains('on') ? 'switch_off' : 'switch_on'],
    [el => el.matches('[data-yes]'), () => 'reset'],
    [el => el.matches('[data-reset]'), () => 'panel_tap'],
    [el => el.matches('[data-a="rsc"],[data-a="newgame"]'), () => 'reset'],
    [el => el.matches('.tile,.hero'), () => 'select_blobby'],
    [el => el.matches('.stepper button'), el => /^Kurangi/.test(el.getAttribute('aria-label') || '') ? 'minus' : 'button1'],
    [el => el.matches('.prow .x'), () => 'remove'],
    [el => el.matches('.chip,.cat,.seat,.seg button'), () => 'panel_tap'],
    [el => el.matches('.btn.big,.btn.pink'), () => 'button2'],
    [el => el.matches('button'), () => 'button']
  ];
  document.addEventListener('click', e => {
    const el = e.target.closest && e.target.closest('button');
    if (!el || el.disabled) return;
    if (el.dataset.sfx) return el.dataset.sfx === 'none' ? null : UP.sfx(el.dataset.sfx);
    if (el.dataset.a && SILENT_ACTIONS.includes(el.dataset.a)) return;
    for (const [test, pick] of SFX_RULES) if (test(el)) return UP.sfx(pick(el));
  }, true);

  /* Nada sintetis untuk umpan balik cepat (benar, salah, hitung mundur) yang tidak punya file suara. */
  UP.beep = (f = 660, d = .08, v = .12, type = 'sine') => {
    if (!UP.sound) return;
    try {
      const c = ctx(); if (!c) return;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(c.destination);
      o.start(); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + d); o.stop(c.currentTime + d);
    } catch (e) {}
  };
  /* Jingle: rangkaian nada pendek untuk momen besar (menang, kalah, skip, start).
     Tidak butuh file mp3 — disintesis dari oscillator agar ringan & tumpang tindih. */
  UP.jingle = (name) => {
    if (!UP.sound || noAudio) return;
    const c = ctx(); if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    const SEQ = {
      win:  [[523.25, 0, .16], [659.25, 130, .16], [783.99, 260, .16], [1046.5, 390, .22]],
      lose: [[392, 0, .18, 'sawtooth'], [349.23, 160, .18, 'sawtooth'], [261.63, 340, .24, 'sawtooth']],
      skip: [[440, 0, .12], [329.63, 140, .14]],
      start: [[440, 0, .1], [659.25, 110, .12]]
    };
    const seq = SEQ[name]; if (!seq) return;
    const t0 = c.currentTime;
    seq.forEach(([f, at, v, type]) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type || 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(.0001, t0 + at / 1000);
      g.gain.exponentialRampToValueAtTime(v, t0 + at / 1000 + .015);
      g.gain.exponentialRampToValueAtTime(.0001, t0 + at / 1000 + .26);
      o.connect(g); g.connect(c.destination);
      o.start(t0 + at / 1000); o.stop(t0 + at / 1000 + .28);
    });
  };
  UP.toast = msg => {
    document.querySelectorAll('.toast').forEach(t => t.remove());
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.remove(), 2400);
  };
  UP.modal = (html) => {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="sheet" role="dialog" aria-modal="true">' + html + '<button class="btn" data-close>Mengerti</button></div>';
    m.onclick = e => { if (e.target === m || e.target.closest('[data-close]')) m.remove(); };
    document.body.appendChild(m); return m;
  };
  UP.confirm = (title, text, okLabel, onOk) => {
    const m = UP.modal('<h2>' + title + '</h2><p class="mute">' + text + '</p><button class="btn pink" data-yes>' + okLabel + '</button>');
    m.querySelector('[data-close]').textContent = 'Batal';
    m.querySelector('[data-close]').className = 'btn ghost';
    m.querySelector('[data-yes]').onclick = () => { m.remove(); onOk(); };
  };

  /* Timer & cleanup yang otomatis dibersihkan saat keluar dari game. */
  let timers = [], cleanups = [], paused = false;
  /* Jeda singkat (default 0.5 detik) sebelum transisi besar antar layar, supaya
     suara/animasi umpan balik sempat terdengar & terlihat sebelum layar berganti.
     Saat jeda aktif, klik data-a diabaikan (lihat mountGame) agar tidak dobel-tap.
     Di lingkungan tes (jsdom) jeda dijalankan sinkron supaya tes tetap cepat. */
  UP.isPaused = () => paused;
  UP.pause = (fn, ms) => {
    if (noAudio) return fn();                          /* jsdom: langsung jalan */
    paused = true;
    const t = setTimeout(() => { paused = false; try { fn(); } catch (e) {} }, ms == null ? 500 : ms);
    timers.push(t); return t;
  };
  /* opsi o.start / o.end / o.stop / o.tickLast: nama suara atau null untuk membisukan.
     Bawaan: mulai = start_the_timer, habis = clock_chime, dihentikan manual = stop_the_timer.
     o.tickLast (detik, default 0 = mati): bunyikan "tik" sintetis tiap detik di detik terakhir. */
  UP.timer = (sec, onTick, onEnd, o) => {
    o = o || {};
    const end = Date.now() + sec * 1000; let done = false, lastSec = -1;
    const snd = (k, d) => { const n = o[k] === undefined ? d : o[k]; if (n) UP.sfx(n); };
    const stop = () => { if (done) return; done = true; clearInterval(iv); snd('stop', 'stop_the_timer'); };
    const iv = setInterval(() => {
      const r = end - Date.now();
      if (r <= 0) { if (!done) { done = true; clearInterval(iv); snd('end', 'clock_chime'); onEnd(); } }
      else {
        onTick(r);
        if (o.tickLast && o.tickLast > 0) {
          const s = Math.ceil(r / 1000);
          if (s <= o.tickLast && s > 0 && s !== lastSec) { lastSec = s; UP.beep(s <= 3 ? 1000 : 700, .05, .08); }
        }
      }
    }, 200);
    timers.push(iv); snd('start', 'start_the_timer'); onTick(sec * 1000); return { stop };
  };
  UP.interval = (fn, ms) => { const iv = setInterval(fn, ms); timers.push(iv); return () => clearInterval(iv); };
  UP.later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  UP.onCleanup = fn => cleanups.push(fn);
  const runCleanup = () => {
    timers.forEach(t => { clearInterval(t); clearTimeout(t); }); timers = [];
    paused = false;
    cleanups.forEach(f => { try { f(); } catch (e) {} }); cleanups = [];
  };
  UP.clearAll = runCleanup;

  /* Komponen pemain bersama (nama tersimpan lintas game). */
  UP.playersHTML = (min, max) =>
    '<div class="plist">' + UP.names.map((n, i) =>
      '<div class="prow"><span class="av c' + (i % 8) + '">' + (i + 1) + '</span>' +
      '<input data-pn="' + i + '" value="' + UP.esc(n) + '" maxlength="14" placeholder="Nama pemain ' + (i + 1) + '" autocomplete="off" aria-label="Nama pemain ' + (i + 1) + '">' +
      '<button class="x" data-a="pdel" data-i="' + i + '"' + (UP.names.length <= min ? ' disabled' : '') + ' aria-label="Hapus pemain">✕</button></div>').join('') +
    '</div><button class="btn ghost sm" data-a="padd"' + (UP.names.length >= max ? ' disabled' : '') + '>+ Tambah pemain</button>';
  UP.cleanNames = () => {
    const seen = {};
    return UP.names.map((n, i) => {
      const s = (n || '').trim() || 'Pemain ' + (i + 1), k = s.toLowerCase();
      seen[k] = (seen[k] || 0) + 1; return seen[k] > 1 ? s + ' ' + seen[k] : s;
    });
  };

  /* Router sederhana berbasis hash: #/ (beranda) dan #/g/<id> (game). */
  const $app = () => document.getElementById('app');
  /* Layar keterangan: tampil saat game dibuka. g.intro = {pills, roles:[{ic,tone,name,text}], notesTitle, notes}; tanpa intro dipakai g.how. */
  const TONE = { blue: '#38bdf8', pink: '#ff6b9d', white: '#ffffff', sun: '#ffd23f', ok: '#22d36b' };
  function introHTML(g) {
    const it = g.intro || {}, esc = UP.esc;
    const pills = (it.pills || ['👥 ' + g.players + ' pemain']).map(x => '<span class="pill">' + x + '</span>').join('');
    const roles = (it.roles || []).map(r => '<div class="rcard" style="--rc:' + (TONE[r.tone] || TONE.blue) + '"><span class="ri" aria-hidden="true">' + r.ic + '</span><div><h3>' + esc(r.name) + '</h3><p>' + r.text + '</p></div></div>').join('');
    const how = it.roles ? '' : '<div class="card"><h3>Cara bermain</h3><ol class="ol">' + g.how.map(h => '<li>' + h + '</li>').join('') + '</ol></div>';
    const notes = it.notes ? '<div class="card"><h3>' + esc(it.notesTitle || 'Catatan') + '</h3><ul class="ul">' + it.notes.map(n => '<li>' + n + '</li>').join('') + '</ul></div>' : '';
    return '<section class="scr intro"><div class="ihead" data-gc="' + g.id + '"><span class="ic" aria-hidden="true">' + g.emoji + '</span><div>' + UP.title(g.name) + '<p>' + esc(g.tagline) + '</p></div></div>' +
      '<div class="pills">' + pills + '</div>' + roles + how + notes +
      '<div class="vfoot"><button class="btn big" data-intro-go>Mulai</button></div></section>';
  }
  function mountGame(g, skipIntro) {
    const app = $app();
    app.innerHTML = '<header class="bar"><button class="ib" data-nav="home" aria-label="Kembali ke beranda">‹</button><div class="t">' + UP.esc(g.name) +
      '</div><button class="ib" data-help aria-label="Cara bermain">?</button><button class="ib" data-reset aria-label="Mulai ulang game ini">⟲</button></header><main class="gm" id="gm"></main>';
    const root = document.getElementById('gm');
    const key = 'up:s:' + g.id, handlers = {};
    const api = {
      save: s => jset(key, s), load: () => jget(key, null), clear: () => { try { localStorage.removeItem(key); } catch (e) {} },
      view(html, keep) { root.innerHTML = '<section class="scr">' + html + '</section>'; if (!keep) UP.top(); },
      on(h) { Object.assign(handlers, h); },
      pl(rerender, min, max) {
        return {
          padd() { if (UP.names.length < max) { UP.names.push('Pemain ' + (UP.names.length + 1)); jset('up:names', UP.names); rerender(); } },
          pdel(el) { if (UP.names.length > min) { UP.names.splice(+el.dataset.i, 1); jset('up:names', UP.names); rerender(); } }
        };
      },
      home() { location.hash = '#/'; }
    };
    root.onclick = e => {
      const el = e.target.closest('[data-a]');
      if (!el || !root.contains(el) || el.disabled) return;
      if (UP.isPaused()) return;                       /* lagi jeda transisi: abaikan tap */
      const f = handlers[el.dataset.a]; if (f) f(el, e);
    };
    root.oninput = e => {
      const t = e.target;
      if (t.dataset.pn != null) { UP.names[+t.dataset.pn] = t.value; jset('up:names', UP.names); }
      else if (t.dataset.in && handlers[t.dataset.in]) handlers[t.dataset.in](t, e);
    };
    app.querySelector('[data-nav="home"]').onclick = () => { location.hash = '#/'; };
    app.querySelector('[data-help]').onclick = () => UP.modal('<h2>' + UP.esc(g.name) + '</h2><ol class="ol">' + g.how.map(h => '<li>' + h + '</li>').join('') + '</ol>');
    app.querySelector('[data-reset]').onclick = () => UP.confirm('Mulai ulang?', 'Progres permainan ini akan dihapus. Game lain tidak terpengaruh.', 'Ya, mulai ulang', () => { runCleanup(); api.clear(); mountGame(g, true); });
    /* Game yang sedang berjalan langsung dilanjutkan; selain itu tampilkan keterangan dulu. */
    const saved = api.load(), resume = saved && saved.ph && saved.ph !== 'setup';
    if (skipIntro || resume) return g.mount(root, api);
    const base = root.onclick;
    root.innerHTML = introHTML(g); UP.top();
    root.onclick = e => { if (e.target.closest('[data-intro-go]')) { root.onclick = base; g.mount(root, api); } };
  }
  let enterTimer;
  UP.route = () => {
    runCleanup(); UP.sfxStop();
    const m = location.hash.match(/^#\/g\/([\w-]+)/);
    const g = m && UP.games.find(x => x.id === m[1]);
    UP.theme(g ? g.id : 'home');
    const app = $app();
    /* Transisi halaman: masuk game = geser dari kanan, kembali = dari kiri. */
    app.classList.remove('enter-fwd', 'enter-back');
    if (g) mountGame(g); else UP.home();
    void app.offsetWidth;
    app.classList.add(g ? 'enter-fwd' : 'enter-back');
    clearTimeout(enterTimer);
    enterTimer = setTimeout(() => app.classList.remove('enter-fwd', 'enter-back'), 700);
    UP.top();
  };
  window.addEventListener('hashchange', UP.route);
})();
