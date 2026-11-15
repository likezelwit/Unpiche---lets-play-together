/* Beranda & katalog UnpicHe. */
(function () {
  const LANGS = [['id', 'Indonesia'], ['en', 'English'], ['both', 'Dua bahasa']];
  const FEATURED = 'penyusup'; // game yang tampil di banner utama

  /* Judul bergaya stiker: kata pertama putih, sisanya berwarna. Satu kata = berwarna saja. */
  const title = (name, cls) => {
    const [a, ...rest] = UP.esc(name).split(' ');
    return '<span class="tt ' + (cls || '') + '">' + (rest.length ? '<span class="t1">' + a + '</span><span class="t2">' + rest.join(' ') + '</span>' : '<span class="t2">' + a + '</span>') + '</span>';
  };

  function settings() {
    const m = UP.modal('<h2>Pengaturan</h2><h3>Bahasa konten</h3><div class="seg" role="group" aria-label="Bahasa konten">' +
      LANGS.map(([k, n]) => '<button data-lang="' + k + '" class="' + (UP.lang === k ? 'on' : '') + '">' + n + '</button>').join('') +
      '</div><div class="row"><span>Suara</span><button class="sw ' + (UP.sound ? 'on' : '') + '" data-snd aria-label="Suara"></button></div>');
    m.querySelector('[data-close]').textContent = 'Selesai';
    m.addEventListener('click', e => {
      const t = e.target.closest('[data-lang],[data-snd]'); if (!t) return;
      if (t.dataset.lang) {
        UP.setLang(t.dataset.lang);
        m.querySelectorAll('[data-lang]').forEach(b => b.classList.toggle('on', b === t));
      } else { UP.setSound(!UP.sound); t.classList.toggle('on', UP.sound); UP.beep(880, .1); }
    });
  }

  UP.home = function () {
    const app = document.getElementById('app'), { esc } = UP;
    const feat = UP.games.find(g => g.id === FEATURED) || UP.games[0];
    app.innerHTML = '<header class="bar bar-home"><span class="logo">UnpicHe</span>' +
      '<button class="ib gear" data-settings aria-label="Pengaturan">⚙️</button></header>' +
      '<div class="home">' +
      (feat ? '<button class="hero" data-game="' + feat.id + '" aria-label="Main ' + esc(feat.name) + '"><span class="ic" aria-hidden="true">' + feat.emoji + '</span>' + title(feat.name) + '<span class="go">Main</span></button>' : '') +
      '<h2 class="sec-h"><span class="em" aria-hidden="true">🔥</span>Semua Game</h2>' +
      '<div class="grid">' + UP.games.map(g =>
        '<button class="tile" data-game="' + g.id + '" aria-label="' + esc(g.name + '. ' + g.tagline) + '">' + title(g.name) +
        '<span class="ic" aria-hidden="true">' + g.emoji + '</span><span class="cnt">👥 ' + esc(g.players) + '</span></button>').join('') +
      '</div></div>';
    app.onclick = e => {
      const t = e.target.closest('[data-game],[data-settings]'); if (!t) return;
      if (t.dataset.game) location.hash = '#/g/' + t.dataset.game; else settings();
    };
  };
  const start = () => UP.route();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) { /* opsional: tambahkan service worker untuk mode offline */ }
})();
