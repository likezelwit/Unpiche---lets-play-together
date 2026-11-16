/* Beranda, katalog, & pengaturan UnpicHe v2. */
(function () {
  const LANGS = [['id', 'Indonesia'], ['en', 'English'], ['both', 'Dua bahasa']];
  const FEATURED = 'penyusup'; // game yang tampil di banner utama

  const title = UP.title;

  function settings() {
    const m = UP.modal(
      '<h2>Pengaturan</h2>' +
      '<h3>Bahasa konten</h3><div class="seg" role="group" aria-label="Bahasa konten">' +
      LANGS.map(([k, n]) => '<button data-lang="' + k + '" class="' + (UP.lang === k ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' +
      '<div class="row set-row"><span>🔊 Efek suara</span><button class="sw ' + (UP.sound ? 'on' : '') + '" data-snd aria-label="Efek suara"></button></div>' +
      '<div class="row set-row"><span>🎵 Musik latar</span><button class="sw ' + (UP.musicEnabled() ? 'on' : '') + '" data-mus aria-label="Musik latar"></button></div>' +
      '<div class="row set-row"><span>📳 Getaran</span><button class="sw ' + (UP.jget('up:vibrate', true) ? 'on' : '') + '" data-vib aria-label="Getaran"></button></div>' +
      '<div class="row set-row"><span>📊 Statistik</span><button class="btn ghost sm" data-stat>Lihat</button></div>'
    );
    m.querySelector('[data-close]').textContent = 'Selesai';
    m.addEventListener('click', e => {
      const t = e.target.closest('[data-lang],[data-snd],[data-mus],[data-vib],[data-stat]'); if (!t) return;
      if (t.dataset.lang) {
        UP.setLang(t.dataset.lang);
        m.querySelectorAll('[data-lang]').forEach(b => b.classList.toggle('on', b === t));
        UP.toast('Bahasa: ' + LANGS.find(l => l[0] === UP.lang)[1]);
      } else if (t.hasAttribute('data-snd')) {
        UP.setSound(!UP.sound); t.classList.toggle('on', UP.sound);
        if (UP.sound) { UP.setMusic(UP.musicEnabled()); UP.sfx('select'); }
      } else if (t.hasAttribute('data-mus')) {
        UP.setMusic(!UP.musicEnabled()); t.classList.toggle('on', UP.musicEnabled());
        if (UP.musicEnabled()) UP.sfx('start');
      } else if (t.hasAttribute('data-vib')) {
        UP.setVibrate(!UP.jget('up:vibrate', true)); t.classList.toggle('on', UP.jget('up:vibrate', true));
        UP.vibrate(40);
      } else if (t.hasAttribute('data-stat')) {
        statsModal();
      }
    });
  }

  function statsModal() {
    const s = UP.stats.get();
    const top = Object.entries(s.wins || {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const perGame = Object.entries(s.perGame || {}).sort((a, b) => b[1] - a[1]);
    UP.modal(
      '<h2>Statistik</h2>' +
      '<div class="stat-grid"><div class="stat-box"><b>' + (s.games || 0) + '</b><small>Total main</small></div>' +
      '<div class="stat-box"><b>' + (perGame.length) + '</b><small>Game dicoba</small></div></div>' +
      (top.length ? '<h3>🏆 Pemenang terbanyak</h3><div class="score">' + top.map(([n, c]) => '<div class="s first"><span class="who">' + UP.esc(n) + '</span><b>' + c + '</b></div>').join('') + '</div>' : '') +
      (perGame.length ? '<h3>🎲 Game termainkan</h3><div class="score">' + perGame.map(([id, c]) => { const g = UP.games.find(x => x.id === id); return '<div class="s"><span class="who">' + (g ? g.emoji + ' ' + UP.esc(UP.w(g.name)) : id) + '</span><b>' + c + '</b></div>'; }).join('') + '</div>' : '<p class="mute">Belum ada permainan tercatat. Yuk mulai!</p>') +
      '<button class="btn ghost sm" data-reset-stat>Reset statistik</button>'
    ).addEventListener('click', e => {
      if (e.target.closest('[data-reset-stat]')) { UP.confirm('Reset statistik?', 'Semua catatan permainan dihapus.', 'Ya, reset', () => { UP.stats.reset(); UP.toast('Statistik direset.'); }); }
    });
  }

  function statsStrip() {
    const s = UP.stats.get(), g = s.games || 0;
    if (!g) return '';
    const top = Object.entries(s.wins || {}).sort((a, b) => b[1] - a[1])[0];
    return '<div class="stat-strip"><span>🎲 <b>' + g + '</b> main</span>' + (top ? '<span>🏆 <b>' + UP.esc(top[0]) + '</b> (' + top[1] + ')</span>' : '') + '</div>';
  }

  UP.home = function () {
    const app = document.getElementById('app'), { esc } = UP;
    const feat = UP.games.find(g => g.id === FEATURED) || UP.games[0];
    const st = UP.stats.get();
    app.innerHTML = '<header class="bar bar-home"><span class="logo">UnpicHe</span>' +
      '<button class="ib gear" data-settings aria-label="Pengaturan">⚙️</button></header>' +
      '<div class="home">' +
      (feat ? '<button class="hero" data-game="' + feat.id + '" aria-label="Main ' + esc(feat.name) + '"><span class="ic" aria-hidden="true">' + feat.emoji + '</span>' + title(feat.name) + '<span class="go">▶ Main</span></button>' : '') +
      statsStrip() +
      '<h2 class="sec-h"><span class="em" aria-hidden="true">🎲</span>Semua Game</h2>' +
      '<div class="grid">' + UP.games.map(g => {
        const played = (st.perGame && st.perGame[g.id]) || 0;
        return '<button class="tile" data-game="' + g.id + '" aria-label="' + esc(g.name + '. ' + g.tagline) + '">' + title(g.name) +
          '<span class="ic" aria-hidden="true">' + g.emoji + '</span>' +
          (played ? '<span class="played">' + played + '×</span>' : '') +
          '<span class="cnt">👥 ' + esc(g.players) + '</span></button>';
      }).join('') + '</div></div>';
    app.onclick = e => {
      const t = e.target.closest('[data-game],[data-settings]'); if (!t) return;
      if (t.dataset.game) location.hash = '#/g/' + t.dataset.game; else settings();
    };
  };
  const start = () => UP.route();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
