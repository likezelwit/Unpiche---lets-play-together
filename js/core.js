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
  /* Judul bergaya stiker: kata pertama putih, sisanya berwarna. Satu kata = berwarna saja. */
  UP.title = (name, cls) => {
    const [a, ...rest] = UP.esc(name).split(' ');
    return '<span class="tt ' + (cls || '') + '">' + (rest.length ? '<span class="t1">' + a + '</span><span class="t2">' + rest.join(' ') + '</span>' : '<span class="t2">' + a + '</span>') + '</span>';
  };
  UP.rand = (a, b) => a + Math.random() * (b - a);
  UP.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  UP.pick = a => a[Math.floor(Math.random() * a.length)];
  UP.vibrate = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  let ac;
  UP.beep = (f = 660, d = .08, v = .12, type = 'sine') => {
    if (!UP.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(ac.destination);
      o.start(); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + d); o.stop(ac.currentTime + d);
    } catch (e) {}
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
    document.body.appendChild(m); UP.sfx('open'); return m;
  };
  UP.confirm = (title, text, okLabel, onOk) => {
    const m = UP.modal('<h2>' + title + '</h2><p class="mute">' + text + '</p><button class="btn pink" data-yes>' + okLabel + '</button>');
    m.querySelector('[data-close]').textContent = 'Batal';
    m.querySelector('[data-close]').className = 'btn ghost';
    m.querySelector('[data-yes]').onclick = () => { m.remove(); onOk(); };
  };

  /* Timer ring (SVG circular progress) — dipakai game bertimer untuk tampilan wow. */
  const RING_R = 54, RING_C = 2 * Math.PI * RING_R;
  UP.ringHTML = (id, label) =>
    '<div class="ring" data-ring="' + id + '"><svg viewBox="0 0 128 128" aria-hidden="true">' +
    '<circle class="bg" cx="64" cy="64" r="' + RING_R + '"/>' +
    '<circle class="fg" cx="64" cy="64" r="' + RING_R + '" data-ring-fg="' + id + '"/></svg>' +
    '<span class="timer" data-t>' + (label == null ? '' : label) + '</span></div>';
  UP.ringUpdate = (id, frac) => {
    const fg = document.querySelector('[data-ring-fg="' + id + '"]');
    if (fg) fg.style.strokeDashoffset = RING_C * (1 - Math.max(0, Math.min(1, frac)));
  };
  /* Suara ketukan global: tiap tap elemen interaktif bunyi "click"/"back"/"start".
     Dipasang di fase capture agar bunyi seketika, sebelum handler game. */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-a],.btn,.chip,.seat,.ib,.tile,.hero,.sw,[data-intro-go],[data-game]');
    if (!el || el.disabled) return;
    const d = el.dataset || {};
    if (d.nav === 'home') UP.sfx('back');
    else if (el.classList.contains('tile') || el.classList.contains('hero') || el.hasAttribute('data-intro-go')) UP.sfx('start');
    else UP.sfx('click');
  }, true);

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
  UP.onCleanup = fn => cleanups.push(fn);
  const runCleanup = () => {
    timers.forEach(t => { clearInterval(t); clearTimeout(t); }); timers = [];
    cleanups.forEach(f => { try { f(); } catch (e) {} }); cleanups = [];
  };
  UP.clearAll = runCleanup;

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
  const TONE = { blue: 'var(--blue)', pink: 'var(--pink)', white: '#fff', sun: 'var(--sun)', ok: 'var(--ok)' };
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
    runCleanup();
    const m = location.hash.match(/^#\/g\/([\w-]+)/);
    const g = m && UP.games.find(x => x.id === m[1]);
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
