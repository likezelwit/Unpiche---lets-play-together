/* Sebut 3 (gaya Name 3): sebutkan tiga hal sebelum waktu habis. */
(function () {
  const CARDS = ['Sebutkan 3 hewan yang hidup di laut|Name 3 sea animals', 'Sebutkan 3 merek sepatu|Name 3 shoe brands', 'Sebutkan 3 pelajaran di sekolah|Name 3 school subjects', 'Sebutkan 3 hal yang ada di kulkas|Name 3 things in a fridge', 'Sebutkan 3 lagu daerah|Name 3 regional songs', 'Sebutkan 3 provinsi di Pulau Sumatra|Name 3 provinces in Sumatra', 'Sebutkan 3 alat tulis|Name 3 stationery items', 'Sebutkan 3 bagian di kepala|Name 3 parts of the head', 'Sebutkan 3 merek minuman kemasan|Name 3 bottled drink brands', 'Sebutkan 3 hal yang dibawa ke pantai|Name 3 things to bring to the beach', 'Sebutkan 3 superhero|Name 3 superheroes', 'Sebutkan 3 negara di Asia Tenggara|Name 3 Southeast Asian countries', 'Sebutkan 3 permainan tradisional|Name 3 traditional games', 'Sebutkan 3 hal yang bikin bahagia|Name 3 things that make you happy', 'Sebutkan 3 buah berwarna kuning|Name 3 yellow fruits', 'Sebutkan 3 hal yang dilakukan di bioskop|Name 3 things you do in a cinema', 'Sebutkan 3 sayuran hijau|Name 3 green vegetables', 'Sebutkan 3 hewan peliharaan|Name 3 pets', 'Sebutkan 3 pekerjaan berseragam|Name 3 jobs with a uniform', 'Sebutkan 3 makanan berkuah|Name 3 soupy dishes', 'Sebutkan 3 aplikasi belanja online|Name 3 online shopping apps', 'Sebutkan 3 gunung di Indonesia|Name 3 mountains in Indonesia', 'Sebutkan 3 benda yang berisik|Name 3 noisy things', 'Sebutkan 3 minuman hangat|Name 3 warm drinks', 'Sebutkan 3 kendaraan roda dua atau tiga|Name 3 two- or three-wheeled vehicles', 'Sebutkan 3 pulau di Indonesia|Name 3 Indonesian islands', 'Sebutkan 3 hal di kamar mandi|Name 3 things in a bathroom', 'Sebutkan 3 jenis kue|Name 3 kinds of cake', 'Sebutkan 3 barang yang dibawa saat mudik|Name 3 things to bring when going home for Eid', 'Sebutkan 3 nama sungai|Name 3 rivers', 'Sebutkan 3 merek sepeda motor|Name 3 motorcycle brands', 'Sebutkan 3 lagu anak-anak|Name 3 children songs', 'Sebutkan 3 hewan berkaki empat|Name 3 four-legged animals', 'Sebutkan 3 jenis pasta|Name 3 pasta types', 'Sebutkan 3 profesi di lapangan|Name 3 outdoor jobs', 'Sebutkan 3 merek kopi|Name 3 coffee brands', 'Sebutkan 3 bahasa daerah|Name 3 regional languages', 'Sebutkan 3 olahraga air|Name 3 water sports', 'Sebutkan 3 benda dari kertas|Name 3 paper things', 'Sebutkan 3 merek sabun|Name 3 soap brands', 'Sebutkan 3 tempat wisata di Bali|Name 3 Bali attractions', 'Sebutkan 3 jenis sepatu|Name 3 shoe types', 'Sebutkan 3 alat tulis selain pensil|Name 3 stationery besides pencil', 'Sebutkan 3 merek mi instan|Name 3 instant noodle brands', 'Sebutkan 3 warna sekunder|Name 3 secondary colors', 'Sebutkan 3 hal di pesawat|Name 3 things on a plane', 'Sebutkan 3 pekerjaan di kantor|Name 3 office jobs', 'Sebutkan 3 hewan laut|Name 3 sea animals', 'Sebutkan 3 topping es krim|Name 3 ice cream toppings'];
  UP.reg({
    id: 'sebut-tiga', name: 'Sebut 3', tagline: 'Tiga jawaban, sepuluh detik. Berani?', emoji: '🔟', cat: 'tebak', players: '2–12',
    how: ['Setiap giliran, pemain mendapat kartu tantangan, misalnya "Sebutkan 3 buah berwarna kuning".', 'Tekan mulai, lalu sebutkan tiga jawaban sebelum waktu habis.', 'Teman-teman menilai jujur: ketuk <b>Berhasil</b> (+1 poin) atau <b>Gagal</b>.', 'Setelah semua pemain mendapat giliran, jika ada yang mencapai target poin, game selesai.'],
    intro: {
      pills: ['👥 2–12 pemain', '⏱️ 3 jawaban dalam 10 detik'],
      roles: [
        { ic: '🃏', tone: 'blue', name: 'Kartu tantangan', text: 'Tiap giliran kamu mendapat satu kartu, misalnya \"Sebutkan 3 buah berwarna kuning\".' },
        { ic: '🔟', tone: 'pink', name: 'Sebut tiga jawaban', text: 'Tekan mulai, lalu sebutkan tiga jawaban sebelum waktu habis.' },
        { ic: '⚖️', tone: 'sun', name: 'Teman-teman menilai', text: 'Ketuk <b>Berhasil</b> (+1 poin) atau <b>Gagal</b> dengan jujur.' }
      ],
      notesTitle: 'Cara menang',
      notes: ['Pilih target poin di awal: 3, 5, atau 7', 'Setelah semua pemain mendapat giliran, game selesai jika ada yang mencapai target']
    },
    mount(root, api) {
      const { esc } = UP;
      let S = api.load() || { ph: 'setup', target: 5, time: 10 };
      if (S.ph === 'run') S.ph = 'turn';
      const save = () => api.save(S);
      function card() { const pool = CARDS.filter(c => !S.used.includes(c)); const c = UP.pick(pool.length ? pool : (S.used = [], CARDS)); S.used.push(c); S.card = c; }
      const board = () => '<div class="pills">' + S.p.map((n, i) => '<span class="pill ' + (i === S.turn ? 'pk' : '') + '">' + esc(n) + ' ' + S.sc[i] + '</span>').join('') + '</div>';
      function setup() {
        S.ph = 'setup';
        api.view('<h2>Pemain</h2>' + UP.playersHTML(2, 12) + '<h3>Target poin</h3><div class="seg">' + [3, 5, 7].map(t => '<button class="' + (S.target === t ? 'on' : '') + '" data-a="tg" data-i="' + t + '">' + t + ' poin</button>').join('') + '</div>' +
          '<h3>Waktu menjawab</h3><div class="seg">' + [7, 10, 15].map(t => '<button class="' + (S.time === t ? 'on' : '') + '" data-a="tm" data-i="' + t + '">' + t + ' detik</button>').join('') + '</div><button class="btn big" data-a="start">Mulai</button>', true);
      }
      function start() { S.p = UP.cleanNames(); S.sc = S.p.map(() => 0); S.turn = 0; S.used = []; card(); turn(); }
      function turn() {
        S.ph = 'turn'; save();
        api.view(board() + '<div class="center"><span class="av big c' + (S.turn % 6) + '">' + (S.turn + 1) + '</span><h2>Giliran ' + esc(S.p[S.turn]) + '</h2><div class="card" style="width:100%"><div class="word" style="font-size:clamp(1.5rem,7vw,2.2rem);color:var(--blue)">' + esc(UP.w(S.card)) + '</div></div><p class="mute">Baca dulu kartunya, lalu tekan mulai.</p></div><button class="btn big" data-a="run">Mulai ' + S.time + ' detik</button>');
      }
      function run() {
        S.ph = 'run';
        api.view('<div class="stage pink" id="st"><div>' + UP.ringHTML('s3', S.time) + '</div><div class="word" style="font-size:clamp(1.5rem,7vw,2.2rem)">' + esc(UP.w(S.card)) + '</div><div class="row" style="gap:12px"><button class="btn bad" data-a="no">Gagal</button><button class="btn ok" data-a="yes">Berhasil ✓</button></div></div>');
        UP.timer(S.time, r => { const t = root.querySelector('[data-t]'); if (!t) return; const s = Math.ceil(r / 1000); t.textContent = s; UP.ringUpdate('s3', r / (S.time * 1000)); if (s <= 3 && t._l !== s) { t._l = s; UP.sfx('tick'); } },
          () => { UP.vibrate(250); UP.toast('Waktu habis!'); judge(false); });
      }
      function judge(ok) {
        UP.clearAll(); if (ok) { S.sc[S.turn]++; UP.sfx('correct'); } else { UP.sfx('wrong'); }
        S.turn++;
        if (S.turn >= S.p.length) {
          S.turn = 0; const mx = Math.max(...S.sc);
          if (mx >= S.target) return finish();
        }
        card(); turn();
      }
      function finish() {
        S.ph = 'end'; save();
        const o = S.p.map((n, i) => ({ n, s: S.sc[i], i })).sort((a, b) => b.s - a.s), top = o[0].s;
        UP.confetti(); UP.sfx('win'); UP.stats.record('sebut-tiga', { winners: o.filter(x => x.s === top).map(x => x.n) });
        api.view('<div class="center"><h2>' + o.filter(x => x.s === top).map(x => esc(x.n)).join(' & ') + ' menang! 🏆</h2></div><div class="score">' +
          o.map(x => '<div class="s ' + (x.s === top ? 'first' : '') + '"><span class="av c' + (x.i % 6) + '">' + (x.i + 1) + '</span>' + esc(x.n) + '<b>' + x.s + '</b></div>').join('') + '</div><button class="btn big" data-a="again">Main lagi</button><button class="btn ghost" data-a="home">Ke beranda</button>');
      }
      api.on({
        ...api.pl(setup, 2, 12), tg(el) { S.target = +el.dataset.i; setup(); }, tm(el) { S.time = +el.dataset.i; setup(); },
        start, run, yes() { judge(true); }, no() { judge(false); },
        again() { S = { ph: 'setup', target: S.target, time: S.time }; setup(); }, home() { api.home(); }
      });
      if (S.ph === 'turn') turn(); else if (S.ph === 'end') finish(); else setup();
    }
  });
})();
