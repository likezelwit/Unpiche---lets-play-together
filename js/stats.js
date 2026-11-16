/* UnpicHe Stats — catat & tampilkan statistik permainan lintas sesi.
   UP.stats.record(gameId, {winners, players}), UP.stats.get(), UP.stats.reset(). */
(function () {
  const UP = window.UP; if (!UP) return;
  const KEY = 'up:stats';
  const load = () => UP.jget(KEY, { games: 0, wins: {}, perGame: {}, last: null });
  const save = s => UP.jset(KEY, s);

  UP.stats = {
    get: load,
    record(gameId, info) {
      const s = load();
      s.games = (s.games || 0) + 1;
      s.perGame = s.perGame || {};
      s.perGame[gameId] = (s.perGame[gameId] || 0) + 1;
      (info && info.winners || []).forEach(n => { s.wins = s.wins || {}; s.wins[n] = (s.wins[n] || 0) + 1; });
      s.last = { game: gameId, at: Date.now() };
      save(s);
    },
    reset() { save({ games: 0, wins: {}, perGame: {}, last: null }); }
  };
})();
