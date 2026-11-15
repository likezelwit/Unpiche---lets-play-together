/* Beranda & katalog UnpicHe. */
(function () {
  const CATS = { all: 'Semua', deduksi: 'Deduksi', tebak: 'Tebak Kata', panik: 'Panik!', ngobrol: 'Ngobrol' };
  let cat = 'all';
  const resumable = g => { const s = UP.jget('up:s:' + g.id, null); return !!(s && s.ph && !['setup', 'end', 'final', 'score'].includes(s.ph)); };
  UP.home = function () {
    const app = document.getElementById('app'), { esc } = UP;
    const list = UP.games.filter(g => cat === 'all' || g.cat === cat);
    app.innerHTML = '<div class="home"><div class="hero"><div class="row"><span class="logo">Unpic<i>He</i></span>' +
      '<button class="ib" data-snd aria-label="Suara ' + (UP.sound ? 'menyala' : 'mati') + '">' + (UP.sound ? '🔊' : '🔇') + '</button></div>' +
      '<p>Satu HP, banyak permainan. Kumpulkan teman dan keluarga, pilih game, langsung main.</p></div>' +
      '<div class="tools"><div class="seg" role="group" aria-label="Bahasa konten">' +
      [['id', 'Indonesia'], ['en', 'English'], ['both', 'Dua bahasa']].map(([k, n]) => '<button data-lang="' + k + '" class="' + (UP.lang === k ? 'on' : '') + '">' + n + '</button>').join('') + '</div></div>' +
      '<div class="cats">' + Object.entries(CATS).map(([k, n]) => '<button class="chip ' + (cat === k ? 'on' : '') + '" data-cat="' + k + '">' + n + '</button>').join('') + '</div>' +
      '<div class="grid">' + list.map((g, i) =>
        '<button class="tile ' + (i % 2 ? 'pk' : '') + '" data-game="' + g.id + '">' + (resumable(g) ? '<span class="badge">Lanjutkan</span>' : '') +
        '<span class="ic" aria-hidden="true">' + g.emoji + '</span><h3>' + esc(g.name) + '</h3><p>' + esc(g.tagline) + '</p>' +
        '<div class="pills"><span class="pill">' + g.players + ' pemain</span><span class="pill pk">' + esc(CATS[g.cat]) + '</span></div></button>').join('') +
      '</div><p class="foot">Progres tiap game tersimpan otomatis di perangkat ini.</p></div>';
    app.onclick = e => {
      const t = e.target.closest('[data-game],[data-lang],[data-cat],[data-snd]'); if (!t) return;
      if (t.dataset.game) location.hash = '#/g/' + t.dataset.game;
      else if (t.dataset.lang) { UP.setLang(t.dataset.lang); UP.home(); }
      else if (t.dataset.cat) { cat = t.dataset.cat; UP.home(); }
      else { UP.setSound(!UP.sound); UP.beep(880, .1); UP.home(); }
    };
  };
  const start = () => UP.route();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) { /* opsional: tambahkan service worker untuk mode offline */ }
})();
