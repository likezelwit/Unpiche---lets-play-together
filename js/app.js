/* Beranda & katalog UnpicHe. */
(function () {
  const LANGS = [['id', 'Indonesia'], ['en', 'English'], ['both', 'Dua bahasa']];
  const FEATURED = 'penyusup'; // game yang tampil di banner utama

  const title = UP.title;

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
      } else { UP.setSound(!UP.sound); t.classList.toggle('on', UP.sound); if (UP.sound) UP.sfx('switch_on'); }
    });
  }

  UP.home = function () {
    const app = document.getElementById('app'), { esc } = UP;
    const feat = UP.games.find(g => g.id === FEATURED) || UP.games[0];
    const rest = UP.games.filter(g => g !== feat);
    app.innerHTML = '<header class="bar bar-home"><span class="logo">UnpicHe</span>' +
      '<button class="ib gear" data-settings aria-label="Pengaturan">⚙️</button></header>' +
      '<div class="home">' +
      '<h1 class="lead">Satu HP,<br>ramai-ramai.</h1>' +
      (feat ? '<button class="hero" data-game="' + feat.id + '" aria-label="Main ' + esc(feat.name) + '"><span class="ic" aria-hidden="true">' + feat.emoji + '</span>' + title(feat.name) +
        '<span class="tg">' + esc(feat.tagline) + '</span><span class="go">Main</span></button>' : '') +
      '<h2 class="sec-h">Game lainnya</h2>' +
      '<div class="grid">' + rest.map(g =>
        '<button class="tile" data-game="' + g.id + '" aria-label="' + esc(g.name + '. ' + g.tagline) + '"><span class="ic" aria-hidden="true">' + g.emoji + '</span>' +
        '<span class="tx">' + title(g.name) + '<span class="tg">' + esc(g.tagline) + '</span></span><span class="cnt">👥 ' + esc(g.players) + '</span></button>').join('') +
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
