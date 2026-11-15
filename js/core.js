/* UnpicHe core: registri game, router, penyimpanan progres, komponen bersama.
   v2: sistem suara SFX lengkap, jeda 0.5 detik pada setiap aksi, theming warna per game. */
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
  /* Judul bergaya stiker: kata pertama putih, sisanya berwarna. Satu kata = berwarna saja. */
  UP.title = (name, cls) => {
    const [a, ...rest] = UP.esc(name).split(' ');
    return '<span class="tt ' + (cls || '') + '">' + (rest.length ? '<span class="t1">' + a + '</span><span class="t2">' + rest.join(' ') + '</span>' : '<span class="t2">' + a + '</span>') + '</span>';
  };
  UP.rand = (a, b) => a + Math.random() * (b - a);
  UP.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  UP.pick = a => a[Math.floor(Math.random() * a.length)];
  UP.vibrate = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

  /* === AUDIO ============================================================
     Satu AudioContext dipakai bersama. beep() = nada tunggal;
     sfx = kumpulan efek suara siap pakai untuk seluruh game. */
  let ac;
  function ctx() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
    if (ac && ac.state === 'suspended') { try { ac.resume(); } catch (e) {} }
    return ac;
  }
  /* Nada tunggal dengan ramp halus. f=frekuensi Hz, d=detik, v=volume, type=gelombang. */
  UP.beep = (f = 660, d = .08, v = .12, type = 'sine') => {
    if (!UP.sound) return;
    const c = ctx(); if (!c) return;
    try {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(c.destination);
      o.start(); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + d); o.stop(c.currentTime + d);
    } catch (e) {}
  };
  /* Nada berurutan (melodi pendek) — dipakai untuk fanfare menang/kalah. */
  UP.seq = (notes, gap = .11) => {
    if (!UP.sound) return;
    notes.forEach((n, i) => { const [f, d, v, t] = Array.isArray(n) ? n : [n, .15, .14, 'triangle']; UP.later(() => UP.beep(f, d, v, t), i * gap * 1000); });
  };

  /* Kumpulan efek suara siap pakai. Setiap game cukup panggil UP.sfx.xxx(). */
  UP.sfx = {
    click: () => UP.beep(720, .05, .06, 'triangle'),
    tap:   () => UP.beep(540, .05, .06, 'sine'),
    tick:  () => UP.beep(950, .04, .07, 'sine'),        // detik-detik terakhir
    pop:   () => UP.beep(620, .07, .08, 'triangle'),    // buka kartu / reveal
    pick:  () => UP.beep(660, .07, .08, 'triangle'),    // pilih kursi / pilih opsi
    correct: () => UP.seq([[660, .08, .13, 'triangle'], [990, .12, .13, 'triangle']], .09),
    wrong:   () => UP.beep(180, .26, .18, 'square'),
    pass:    () => UP.beep(520, .06, .07, 'sine'),
    skip:    () => UP.beep(380, .12, .1, 'sine'),
    reveal:  () => UP.seq([[440, .09, .12, 'triangle'], [660, .1, .12, 'triangle']], .08),
    eliminate: () => UP.seq([[330, .1, .14, 'sawtooth'], [220, .22, .14, 'sawtooth']], .1),
    start:   () => UP.beep(700, .14, .12, 'triangle'),
    countdown: (n) => UP.beep(n === 0 ? 1046 : 523, n === 0 ? .25 : .12, .14, 'triangle'),
    timeout: () => { UP.beep(220, .45, .2, 'square'); UP.vibrate(220); },
    boom:    () => {
      if (!UP.sound) return;
      const c = ctx(); if (!c) return;
      try {
        /* Ledakan: osilator turun dari 180Hz ke 35Hz dengan decay cepat. */
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(180, c.currentTime);
        o.frequency.exponentialRampToValueAtTime(35, c.currentTime + .5);
        g.gain.setValueAtTime(.32, c.currentTime);
        g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + .6);
        o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + .6);
      } catch (e) {}
      UP.vibrate([300, 100, 300, 100, 400]);
    },
    win:  () => UP.seq([[523, .12, .15, 'triangle'], [659, .12, .15, 'triangle'], [784, .12, .15, 'triangle'], [1047, .22, .15, 'triangle']], .12),
    lose: () => UP.seq([[392, .14, .14, 'sawtooth'], [330, .14, .14, 'sawtooth'], [262, .26, .14, 'sawtooth']], .13),
    fanfare: () => UP.seq([[523, .1, .13, 'triangle'], [659, .1, .13, 'triangle'], [784, .1, .13, 'triangle'], [1047, .1, .13, 'triangle'], [1319, .25, .13, 'triangle']], .1)
  };

  UP.toast = msg => {
    document.querySelectorAll('.toast').forEach(t => t.remove());
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.remove(), 2400);
  };
  UP.modal = (html) => {
    const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = '<div class="sheet" role="dialog" aria-modal="true">' + html + '<button class="btn" data-close>Mengerti</button></div>';
    m.onclick = e => { if (e.target === m || e.target.closest('[data-close]')) { UP.sfx.tap(); m.remove(); } };
    document.body.appendChild(m); return m;
  };
  UP.confirm = (title, text, okLabel, onOk) => {
    const m = UP.modal('<h2>' + title + '</h2><p class="mute">' + text + '</p><button class="btn pink" data-yes>' + okLabel + '</button>');
    m.querySelector('[data-close]').textContent = 'Batal';
    m.querySelector('[data-close]').className = 'btn ghost';
    m.querySelector('[data-yes]').onclick = () => { UP.sfx.tap(); m.remove(); onOk(); };
  };

  /* Timer & cleanup yang otomatis dibersihkan saat keluar dari game. */
  let timers = [], cleanups = [];
  UP.timer = (sec, onTick, onEnd) => {
    const end = Date.now() + sec * 1000; let done = false;
    const stop = () => { done = true; clearInterval(iv); };
    const iv = setInterval(() => { const r = end - Date.now(); if (r <= 0) { if (!done) { stop(); onEnd(); } } else onTick(r); }, 200);
    timers.push(iv); onTick(sec * 1000); return { stop };
  };
  UP.interval = (fn, ms) => { const iv = setInterval(fn, ms); timers.push(iv); return () => clearInterval(iv); };
  UP.later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  /* Hentikan semua timer aktif TANPA menjalankan cleanup hook — dipakai internal
     saat klik tombol aksi agar timer tidak ikut memicu handler ganda selama jeda. */
  UP.stopTimers = () => { timers.forEach(t => { clearInterval(t); clearTimeout(t); }); timers = []; };
  UP.onCleanup = fn => cleanups.push(fn);
  const runCleanup = () => {
    timers.forEach(t => { clearInterval(t); clearTimeout(t); }); timers = [];
    cleanups.forEach(f => { try { f(); } catch (e) {} }); cleanups = [];
  };
  UP.clearAll = runCleanup;

  /* JEDA Aksi: setiap klik tombol [data-a] memberi umpan balik bunyi + getar,
     lalu menunggu ACTION_DELAY (500 ms) sebelum handler benar-benar jalan.
     Flag `busy` mencegah klik ganda. Handler game bertanggung jawab mengecek
     S.ph (fase saat ini) di awal jika ada timer yang bisa memicu di tengah jeda.
     UP.actionDelay(n) mengembalikan nilai saat ini; kalau diberi angka, menetapkan
     nilai baru (dipakai tes untuk memperpendek jeda). */
  let ACTION_DELAY_MS = 500;
  UP.actionDelay = (ms) => { if (typeof ms === 'number') ACTION_DELAY_MS = ms; return ACTION_DELAY_MS; };
  function dispatchClick(root, handlers) {
    let busy = false;
    root.onclick = e => {
      const el = e.target.closest('[data-a]');
      if (!el || !root.contains(el) || el.disabled || busy) return;
      const f = handlers[el.dataset.a]; if (!f) return;
      UP.sfx.click();
      UP.vibrate(12);
      busy = true;
      el.classList.add('press');
      UP.later(() => {
        busy = false;
        el.classList.remove('press');
        try { f(el, e); } catch (err) {}
      }, ACTION_DELAY_MS);
    };
    return { isBusy: () => busy };
  }

  /* Komponen pemain bersama (nama tersimpan lintas game). */
  UP.playersHTML = (min, max) =>
    '<div class="plist">' + UP.names.map((n, i) =>
      '<div class="prow"><span class="av c' + (i % 6) + '">' + (i + 1) + '</span>' +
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
  const TONE = { blue: 'var(--blue)', pink: 'var(--pink)', white: '#fff', sun: 'var(--sun)', ok: 'var(--ok)', purple: 'var(--purple)', orange: 'var(--orange)', lblue: 'var(--blue-l)', dblue: 'var(--blue-d)' };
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
    app.dataset.game = g.id; /* theming warna per game pada seluruh halaman */
    app.innerHTML = '<header class="bar" data-gc="' + g.id + '"><button class="ib" data-nav="home" aria-label="Kembali ke beranda">‹</button><div class="t">' + UP.esc(g.name) +
      '</div><button class="ib" data-help aria-label="Cara bermain">?</button><button class="ib" data-reset aria-label="Mulai ulang game ini">⟲</button></header><main class="gm" id="gm" data-gc="' + g.id + '"></main>';
    const root = document.getElementById('gm');
    const key = 'up:s:' + g.id, handlers = {};
    const api = {
      save: s => jset(key, s), load: () => jget(key, null), clear: () => { try { localStorage.removeItem(key); } catch (e) {} },
      view(html, keep) { root.innerHTML = '<section class="scr">' + html + '</section>'; if (!keep) UP.top(); },
      on(h) { Object.assign(handlers, h); dispatchClick(root, handlers); },
      pl(rerender, min, max) {
        return {
          padd() { if (UP.names.length < max) { UP.names.push('Pemain ' + (UP.names.length + 1)); jset('up:names', UP.names); rerender(); } },
          pdel(el) { if (UP.names.length > min) { UP.names.splice(+el.dataset.i, 1); jset('up:names', UP.names); rerender(); } }
        };
      },
      home() { location.hash = '#/'; }
    };
    root.oninput = e => {
      const t = e.target;
      if (t.dataset.pn != null) { UP.names[+t.dataset.pn] = t.value; jset('up:names', UP.names); }
      else if (t.dataset.in && handlers[t.dataset.in]) handlers[t.dataset.in](t, e);
    };
    app.querySelector('[data-nav="home"]').onclick = () => { UP.sfx.tap(); location.hash = '#/'; };
    app.querySelector('[data-help]').onclick = () => { UP.sfx.tap(); UP.modal('<h2>' + UP.esc(g.name) + '</h2><ol class="ol">' + g.how.map(h => '<li>' + h + '</li>').join('') + '</ol>'); };
    app.querySelector('[data-reset]').onclick = () => { UP.sfx.tap(); UP.confirm('Mulai ulang?', 'Progres permainan ini akan dihapus. Game lain tidak terpengaruh.', 'Ya, mulai ulang', () => { runCleanup(); api.clear(); mountGame(g, true); }); };
    /* Game yang sedang berjalan langsung dilanjutkan; selain itu tampilkan keterangan dulu. */
    const saved = api.load(), resume = saved && saved.ph && saved.ph !== 'setup';
    if (skipIntro || resume) return g.mount(root, api);
    root.innerHTML = introHTML(g); UP.top();
    root.onclick = e => { if (e.target.closest('[data-intro-go]')) { UP.sfx.start(); root.onclick = null; g.mount(root, api); } };
  }
  let enterTimer;
  UP.route = () => {
    runCleanup();
    const m = location.hash.match(/^#\/g\/([\w-]+)/);
    const g = m && UP.games.find(x => x.id === m[1]);
    const app = $app();
    if (!g) delete app.dataset.game;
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
  /* Buka AudioContext setelah gestur pertama (kebijakan browser modern). */
  window.addEventListener('pointerdown', function once() {
    try { ctx(); } catch (e) {}
    window.removeEventListener('pointerdown', once);
  });
})();
