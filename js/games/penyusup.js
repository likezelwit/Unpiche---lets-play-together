/* Penyusup (gaya Undercover): warga, penyusup, dan Mr. White. */
(function () {
  const PAIRS = [
    ['Bakso|Meatballs', 'Mie Ayam|Chicken Noodles'], ['Kopi|Coffee', 'Teh|Tea'], ['Kucing|Cat', 'Anjing|Dog'],
    ['Motor|Motorbike', 'Sepeda|Bicycle'], ['Pantai|Beach', 'Kolam Renang|Swimming Pool'], ['Gitar|Guitar', 'Ukulele|Ukulele'],
    ['Nasi Goreng|Fried Rice', 'Mie Goreng|Fried Noodles'], ['Hujan|Rain', 'Banjir|Flood'], ['Dokter|Doctor', 'Perawat|Nurse'],
    ['Pizza|Pizza', 'Martabak|Stuffed Pancake'], ['Sekolah|School', 'Kampus|University'], ['Bioskop|Cinema', 'Teater|Theater'],
    ['Kereta|Train', 'Bus|Bus'], ['Es Krim|Ice Cream', 'Es Teler|Es Teler'], ['Raja|King', 'Presiden|President'],
    ['Pensil|Pencil', 'Pulpen|Pen'], ['Sandal|Sandals', 'Sepatu|Shoes'], ['Kulkas|Fridge', 'Freezer|Freezer'],
    ['Handphone|Mobile Phone', 'Laptop|Laptop'], ['Susu|Milk', 'Yogurt|Yogurt'], ['Sungai|River', 'Danau|Lake'],
    ['Harimau|Tiger', 'Singa|Lion'], ['Kerupuk|Crackers', 'Keripik|Chips'], ['Gunung|Mountain', 'Bukit|Hill'],
    ['Donat|Donut', 'Bagel|Bagel'], ['Mal|Mall', 'Pasar|Market'], ['Bantal|Pillow', 'Guling|Bolster'],
    ['Jam Tangan|Wristwatch', 'Gelang|Bracelet'], ['Ayam Goreng|Fried Chicken', 'Bebek Goreng|Fried Duck'], ['Sabun|Soap', 'Sampo|Shampoo']
  ];
  UP.reg({
    id: 'penyusup', name: 'Penyusup', tagline: 'Satu orang punya kata yang beda. Siapa dia?', emoji: '🕵️', cat: 'deduksi', players: '3–12',
    how: ['Setiap pemain melihat kata rahasia secara bergantian. Warga dapat kata yang sama, <b>Penyusup</b> dapat kata mirip, dan <b>Mr. White</b> tidak dapat kata sama sekali.',
      'Tiap orang memberi satu petunjuk singkat tanpa menyebut katanya langsung.',
      'Ketuk + untuk menghitung suara, lalu singkirkan pemain dengan suara terbanyak.',
      'Warga menang jika semua penyusup tersingkir. Penyusup menang jika jumlahnya menyamai warga. Mr. White yang tersingkir boleh menebak kata warga untuk menang sendiri.'],
    mount(root, api) {
      const { esc } = UP;
      let S = api.load() || { ph: 'setup', mw: false, uc: 1 };
      const save = () => api.save(S);
      const maxU = () => Math.max(1, Math.floor((UP.names.length - 1 - 2 * (S.mw ? 1 : 0)) / 2));
      const aliveIdx = () => S.p.map((x, i) => i).filter(i => S.p[i].a);
      const roleName = r => r === 'c' ? 'Warga' : r === 'u' ? 'Penyusup' : 'Mr. White';

      function setup() {
        S.ph = 'setup'; if (UP.names.length < 5) S.mw = false; S.uc = Math.min(S.uc, maxU());
        const n = UP.names.length;
        api.view('<h2>Siapa saja yang main?</h2>' + UP.playersHTML(3, 12) +
          '<div class="card col"><div class="row"><span>Jumlah penyusup</span><div class="stepper"><button data-a="ucm" ' + (S.uc <= 1 ? 'disabled' : '') + ' aria-label="Kurangi">−</button><b>' + S.uc + '</b><button data-a="ucp" ' + (S.uc >= maxU() ? 'disabled' : '') + ' aria-label="Tambah">+</button></div></div>' +
          '<div class="row"><span>Ada Mr. White<br><small class="mute">' + (n < 5 ? 'Butuh minimal 5 pemain' : 'Pemain tanpa kata') + '</small></span><button class="sw ' + (S.mw ? 'on' : '') + '" data-a="mw" ' + (n < 5 ? 'disabled' : '') + ' aria-label="Mr. White"></button></div></div>' +
          '<button class="btn big" data-a="start">Bagikan kata</button>', true);
      }
      function start() {
        const names = UP.cleanNames(), n = names.length, w = S.mw ? 1 : 0;
        const roles = UP.shuffle([...Array(S.uc).fill('u'), ...Array(w).fill('w'), ...Array(n - S.uc - w).fill('c')]);
        const pair = UP.pick(PAIRS).slice(); if (Math.random() < .5) pair.reverse();
        S = { ...S, ph: 'reveal', p: names.map((nm, i) => ({ n: nm, r: roles[i], a: true })), civ: pair[0], und: pair[1], idx: 0, shown: false, votes: {} };
        save(); reveal();
      }
      function reveal() {
        const p = S.p[S.idx], total = S.p.length;
        if (!S.shown) return api.view('<div class="center"><span class="av big c' + (S.idx % 6) + '">' + (S.idx + 1) + '</span><h2>' + esc(p.n) + '</h2><p class="mute">Pegang HP sendiri dan pastikan pemain lain tidak mengintip.</p></div><button class="btn big" data-a="show">Lihat kata saya</button><p class="dots">Pemain ' + (S.idx + 1) + ' dari ' + total + '</p>');
        const body = p.r === 'w'
          ? '<span class="role">Kamu Mr. White</span><p>Kamu tidak punya kata. Dengarkan petunjuk teman, lalu berpura-pura tahu!</p>'
          : '<p class="mute">Kata rahasiamu</p><div class="word">' + esc(UP.w(p.r === 'c' ? S.civ : S.und)) + '</div><p class="mute">Beri petunjuk tanpa menyebut katanya langsung.</p>';
        api.view('<div class="center card-reveal">' + body + '</div><button class="btn big" data-a="next">' + (S.idx + 1 < total ? 'Sembunyikan, oper ke pemain berikutnya' : 'Sembunyikan, mulai diskusi') + '</button>');
      }
      function talk() {
        S.ph = 'talk';
        if (!S.order) {
          S.order = UP.shuffle(aliveIdx());
          if (S.order.length > 1 && S.p[S.order[0]].r === 'w') [S.order[0], S.order[1]] = [S.order[1], S.order[0]];
        }
        save();
        const inf = S.p.filter(x => x.a && x.r !== 'c').length;
        api.view('<h2>Giliran memberi petunjuk</h2><p class="mute">Satu per satu, sebutkan satu kata atau frasa pendek. Urutan:</p><ol class="ol">' + S.order.map(i => '<li>' + esc(S.p[i].n) + '</li>').join('') + '</ol>' +
          '<div class="pills"><span class="pill">' + aliveIdx().length + ' pemain tersisa</span><span class="pill pk">' + inf + ' penyusup tersisa</span></div><div style="flex:1"></div><button class="btn pink big" data-a="tovote">Mulai voting</button>');
      }
      function vote() {
        S.ph = 'vote'; save();
        api.view('<h2>Voting</h2><p class="mute">Hitung tangan yang terangkat, lalu ketuk + untuk tiap pemain.</p><div class="votes">' +
          aliveIdx().map(i => '<div class="v" data-row="' + i + '"><span class="av c' + (i % 6) + '">' + (i + 1) + '</span><span class="n">' + esc(S.p[i].n) + '</span><div class="stepper"><button data-a="vm" data-i="' + i + '" aria-label="Kurangi suara">−</button><b data-c="' + i + '">' + (S.votes[i] || 0) + '</b><button data-a="vp" data-i="' + i + '" aria-label="Tambah suara">+</button></div></div>').join('') +
          '</div><button class="btn pink big" data-a="elim">Singkirkan suara terbanyak</button>', true);
        paintVotes();
      }
      function paintVotes() {
        const max = Math.max(0, ...aliveIdx().map(i => S.votes[i] || 0));
        root.querySelectorAll('[data-row]').forEach(r => { const i = +r.dataset.row; r.classList.toggle('lead', max > 0 && (S.votes[i] || 0) === max); r.querySelector('[data-c]').textContent = S.votes[i] || 0; });
      }
      function elim() {
        const al = aliveIdx(), max = Math.max(...al.map(i => S.votes[i] || 0));
        if (max === 0) return UP.toast('Belum ada suara.');
        const top = al.filter(i => (S.votes[i] || 0) === max);
        if (top.length > 1) return UP.toast('Seri: ' + top.map(i => S.p[i].n).join(', ') + '. Hitung ulang atau diskusi lagi.');
        S.p[top[0]].a = false; S.last = top[0]; S.ph = 'elim'; save(); elimView();
      }
      function elimView() {
        const p = S.p[S.last];
        api.view('<div class="center"><span class="av big c' + (S.last % 6) + '">' + (S.last + 1) + '</span><h2>' + esc(p.n) + ' tersingkir!</h2><span class="role">' + roleName(p.r) + '</span>' +
          (p.r === 'w' ? '<p class="mute">Mr. White punya satu kesempatan menebak kata warga.</p>' : '<p class="mute">Katanya: <b>' + esc(UP.w(p.r === 'c' ? S.civ : S.und)) + '</b></p>') + '</div><button class="btn big" data-a="cont">Lanjut</button>');
      }
      function guess() {
        S.ph = 'guess'; save();
        api.view('<div class="center"><h2>Tebakan Mr. White</h2><p class="mute">Apa kata yang dipegang para warga?</p><input class="txt" id="gv" placeholder="Ketik tebakanmu" autocomplete="off" autocapitalize="off"></div><button class="btn big" data-a="gok">Tebak</button><button class="btn ghost" data-a="gno">Tidak tahu</button>');
      }
      function after() {
        const a = S.p.filter(x => x.a), c = a.filter(x => x.r === 'c').length, o = a.length - c;
        if (o === 0) { S.winner = 'civ'; return finish(); }
        if (c <= o) { S.winner = 'inf'; return finish(); }
        S.ph = 'talk'; S.order = null; S.votes = {}; talk();
      }
      function finish() { S.ph = 'end'; save(); end(); }
      function end() {
        const t = { civ: ['Warga menang! 🎉', 'Semua penyusup berhasil dibongkar.'], inf: ['Penyusup menang! 😈', 'Mereka berhasil berbaur sampai akhir.'], w: ['Mr. White menang! 🤯', 'Tebakannya tepat sasaran.'] }[S.winner];
        api.view('<div class="center"><h2>' + t[0] + '</h2><p class="mute">' + t[1] + '</p></div><div class="card col"><div class="row"><span class="mute">Kata warga</span><b>' + esc(UP.w(S.civ)) + '</b></div><div class="row"><span class="mute">Kata penyusup</span><b>' + esc(UP.w(S.und)) + '</b></div></div>' +
          '<div class="score">' + S.p.map((p, i) => '<div class="s ' + (p.r !== 'c' ? 'first' : '') + '"><span class="av c' + (i % 6) + '">' + (i + 1) + '</span>' + esc(p.n) + '<b>' + roleName(p.r) + '</b></div>').join('') + '</div>' +
          '<button class="btn big" data-a="again">Main lagi</button><button class="btn ghost" data-a="home">Ke beranda</button>');
      }
      api.on({
        ...api.pl(setup, 3, 12),
        mw() { if (UP.names.length >= 5) { S.mw = !S.mw; setup(); } },
        ucm() { S.uc = Math.max(1, S.uc - 1); setup(); }, ucp() { S.uc = Math.min(maxU(), S.uc + 1); setup(); },
        start, show() { S.shown = true; save(); reveal(); },
        next() { S.idx++; S.shown = false; if (S.idx >= S.p.length) { S.order = null; talk(); } else { save(); reveal(); } },
        tovote() { S.votes = {}; vote(); },
        vp(el) { const i = +el.dataset.i; S.votes[i] = (S.votes[i] || 0) + 1; save(); paintVotes(); },
        vm(el) { const i = +el.dataset.i; S.votes[i] = Math.max(0, (S.votes[i] || 0) - 1); save(); paintVotes(); },
        elim, cont() { S.p[S.last].r === 'w' ? guess() : after(); },
        gok() {
          const g = (root.querySelector('#gv').value || '').trim().toLowerCase(); if (!g) return UP.toast('Ketik tebakanmu dulu.');
          const ok = S.civ.split('|').some(x => x.trim().toLowerCase() === g);
          if (ok) { S.winner = 'w'; finish(); } else { UP.toast('Salah! Permainan berlanjut.'); after(); }
        },
        gno() { after(); },
        again() { S = { ph: 'setup', mw: S.mw, uc: S.uc }; setup(); }, home() { api.home(); }
      });
      ({ setup, reveal, talk, vote, elim: elimView, guess, end })[S.ph === 'reveal' ? 'reveal' : S.ph]();
    }
  });
})();
