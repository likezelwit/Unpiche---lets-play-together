/* Bom Estafet (gaya Picoboom klasik): jawab cepat, oper HP, jangan sampai meledak di tanganmu. */
(function () {
  const PACKS = {
    klasik: { n: 'Klasik|Classic', e: '💣', l: ['Sebutkan nama hewan berawalan huruf K|Name an animal starting with K', 'Sebutkan merek motor|Name a motorcycle brand', 'Sebutkan nama kota di Indonesia|Name a city in Indonesia', 'Sebutkan benda di kamar tidur|Name something in a bedroom', 'Sebutkan sebuah warna|Name a color', 'Sebutkan nama negara|Name a country', 'Sebutkan alat musik|Name a musical instrument', 'Sebutkan benda yang bisa dilipat|Name something foldable', 'Sebutkan nama buah|Name a fruit', 'Sebutkan hal yang ada di sekolah|Name something found at school', 'Sebutkan alat transportasi|Name a means of transport', 'Sebutkan nama sungai atau gunung|Name a river or a mountain'] },
    makanan: { n: 'Makanan|Food', e: '🍢', l: ['Sebutkan makanan pedas|Name a spicy food', 'Sebutkan jajanan pinggir jalan|Name a street snack', 'Sebutkan minuman dingin|Name a cold drink', 'Sebutkan sayuran|Name a vegetable', 'Sebutkan makanan berkuah|Name a soupy dish', 'Sebutkan bahan di dapur|Name a kitchen ingredient', 'Sebutkan makanan khas daerah|Name a regional dish', 'Sebutkan camilan manis|Name a sweet snack', 'Sebutkan menu sarapan|Name a breakfast dish', 'Sebutkan merek mi instan|Name an instant noodle brand', 'Sebutkan rasa es krim|Name an ice cream flavor', 'Sebutkan makanan dari telur|Name a dish made from eggs'] },
    seru: { n: 'Seru-seruan|Just for Fun', e: '🎉', l: ['Sebutkan hal yang bikin kesal di jalan|Name something annoying on the road', 'Sebutkan alasan telat masuk kerja|Name an excuse for being late to work', 'Sebutkan hal yang dibawa saat liburan|Name something you pack for a trip', 'Sebutkan judul film|Name a movie title', 'Sebutkan penyanyi Indonesia|Name an Indonesian singer', 'Sebutkan isi tasmu|Name something in your bag', 'Sebutkan aplikasi di HP|Name a phone app', 'Sebutkan kata berawalan huruf S|Name a word starting with S', 'Sebutkan pahlawan nasional|Name a national hero', 'Sebutkan hal yang bikin ngantuk|Name something that makes you sleepy', 'Sebutkan hal yang dilakukan saat hujan|Name something to do when it rains', 'Sebutkan permainan tradisional|Name a traditional game'] }
  };
  const FUSE = { short: [10, 25], mid: [20, 45], long: [35, 70] };
  const PENALTY = ['Joget 10 detik|Dance for 10 seconds', 'Tirukan suara hewan pilihan teman|Imitate an animal your friends choose', 'Ceritakan satu lelucon|Tell a joke', 'Bicara pakai logat daerah sampai ronde berikutnya|Talk in a regional accent until the next round', 'Puji pemain di sebelah kananmu dengan 3 kalimat|Give the player on your right a 3-sentence compliment', 'Nyanyikan reff lagu bebas|Sing the chorus of any song', 'Lakukan 5 push-up atau squat|Do 5 push-ups or squats', 'Peragakan jalan ala model catwalk|Strut like a catwalk model', 'Jadi pelayan: ambilkan minum untuk semua|Be the waiter: fetch drinks for everyone', 'Tunjukkan ekspresi paling lucu, difoto teman|Pull your funniest face for a photo'];
  UP.reg({
    id: 'bom-estafet', name: 'Bom Estafet', tagline: 'Jawab cepat, oper HP, jangan sampai meledak!', emoji: '💣', cat: 'panik', players: '2–12',
    how: ['Bom menyala dengan waktu rahasia. Tidak ada yang tahu kapan meledak.',
      'Pemain yang memegang HP harus menjawab tantangan di layar dengan lantang, lalu ketuk tombol dan oper HP ke pemain berikutnya.',
      'Jawaban tidak boleh sama dengan yang sudah disebut. Kalau ragu, dewan teman yang memutuskan.',
      'Siapa yang memegang HP saat bom meledak menerima hukuman dan satu poin ledakan. Yang paling sedikit meledak adalah pemenangnya.'],
    intro: {
      pills: ['👥 2–12 pemain', '💣 Waktu ledakan dirahasiakan'],
      roles: [
        { ic: '💣', tone: 'pink', name: 'Bom menyala', text: 'Bom punya waktu rahasia. Tidak ada yang tahu kapan meledak, jadi jangan menahan HP terlalu lama.' },
        { ic: '🗣️', tone: 'blue', name: 'Jawab lantang', text: 'Pemain yang memegang HP menjawab tantangan di layar dengan keras, lalu ketuk tombol dan oper HP ke pemain berikutnya.' },
        { ic: '🚫', tone: 'sun', name: 'Tidak boleh sama', text: 'Jawaban tidak boleh sama dengan yang sudah disebut. Kalau ragu, teman-teman yang memutuskan.' }
      ],
      notesTitle: 'Hukuman dan pemenang',
      notes: ['Yang memegang HP saat bom meledak menerima hukuman dan 1 poin ledakan', 'Yang paling sedikit meledak adalah pemenangnya']
    },
    mount(root, api) {
      const { esc } = UP;
      let S = api.load() || { ph: 'setup', packs: ['klasik', 'makanan', 'seru'], fuse: 'mid' };
      if (S.ph === 'play') S.ph = 'ready';
      const save = () => api.save(S);
      let stopLoop = null;

      function setup() {
        S.ph = 'setup';
        api.view('<h2>Pemain</h2>' + UP.playersHTML(2, 12) + '<h3>Paket tantangan</h3><div class="chips">' + Object.entries(PACKS).map(([k, p]) => '<button class="chip ' + (S.packs.includes(k) ? 'on' : '') + '" data-a="pack" data-i="' + k + '">' + p.e + ' ' + esc(UP.w(p.n)) + '</button>').join('') + '</div>' +
          '<h3>Panjang sumbu</h3><div class="seg">' + [['short', 'Pendek'], ['mid', 'Sedang'], ['long', 'Panjang']].map(([k, n]) => '<button class="' + (S.fuse === k ? 'on' : '') + '" data-a="fuse" data-i="' + k + '">' + n + '</button>').join('') + '</div><button class="btn big" data-a="start">Nyalakan bom</button>', true);
      }
      function start() {
        if (!S.packs.length) return UP.toast('Pilih minimal satu paket.');
        UP.pause(() => { S.p = UP.cleanNames(); S.boom = S.p.map(() => 0); S.hold = 0; S.used = []; S.rounds = 0; ready(); }, 500);
      }
      function prompt() {
        const all = S.packs.flatMap(k => PACKS[k].l), pool = all.filter(x => !S.used.includes(x));
        const q = UP.pick(pool.length ? pool : (S.used = [], all)); S.used.push(q); S.pr = q;
      }
      function ready() {
        S.ph = 'ready'; save();
        api.view('<div class="center"><span class="bomb">💣</span><h2>' + esc(S.p[S.hold]) + ' mulai duluan</h2><p class="mute">Setelah ditekan, sumbu menyala. Jangan sampai bom meledak di tanganmu.</p></div><button class="btn pink big" data-a="light">Mulai!</button><button class="btn ghost" data-a="score">Lihat skor</button>');
      }
      function light() {
        UP.pause(() => {
          S.ph = 'play'; prompt(); save(); UP.sfx('start_the_timer');
          const [a, b] = FUSE[S.fuse], boomAt = Date.now() + UP.rand(a, b) * 1000; let nextBeep = 0;
          draw();
          stopLoop = UP.interval(() => {
            const now = Date.now(), rem = boomAt - now;
            if (rem <= 0) return explode();
            const hot = rem < 6000, st = root.querySelector('#bm'); if (st) st.classList.toggle('hot', hot);
            if (now >= nextBeep) { UP.beep(hot ? 1000 : 700, .04, .07); nextBeep = now + Math.max(140, Math.min(800, rem / 9)); }
          }, 80);
        }, 400);
      }
      function draw() {
        const nx = (S.hold + 1) % S.p.length;
        api.view('<div class="stage pink" id="bm"><div class="center" style="gap:8px"><span class="bomb">💣</span><p>Giliran</p><h2 style="font-size:2rem">' + esc(S.p[S.hold]) + '</h2></div><div class="word" style="font-size:clamp(1.5rem,7vw,2.2rem)">' + esc(UP.w(S.pr)) + '</div><button class="btn white big" data-a="pass">Sudah jawab, oper ke ' + esc(S.p[nx]) + '</button></div>', true);
      }
      function explode() {
        if (stopLoop) stopLoop(); stopLoop = null;
        S.boom[S.hold]++; S.rounds++; S.pen = UP.pick(PENALTY); S.ph = 'boom'; save();
        UP.beep(120, .6, .25, 'sawtooth'); UP.jingle('lose'); UP.vibrate([300, 100, 300]);
        UP.pause(boomView, 500);
      }
      function boomView() {
        api.view('<div class="center"><div class="boom">💥</div><h2>' + esc(S.p[S.hold]) + ' kena ledakan!</h2><div class="card"><h3>Hukuman</h3><p style="font-size:1.2rem">' + esc(UP.w(S.pen)) + '</p></div></div><button class="btn big" data-a="again">Ronde baru</button><button class="btn ghost" data-a="score">Lihat skor</button>');
      }
      function scoreView() {
        S.ph = 'score'; save();
        const o = S.p.map((n, i) => ({ n, b: S.boom[i], i })).sort((a, b) => a.b - b.b), best = o[0].b;
        api.view('<h2>Papan skor</h2><p class="mute">Makin sedikit meledak, makin jago. ' + S.rounds + ' ronde dimainkan.</p><div class="score">' +
          o.map(x => '<div class="s ' + (x.b === best && S.rounds ? 'first' : '') + '"><span class="av c' + (x.i % 8) + '">' + (x.i + 1) + '</span>' + esc(x.n) + '<b>' + x.b + ' 💥</b></div>').join('') + '</div><button class="btn big" data-a="resume">Lanjut main</button><button class="btn ghost" data-a="newgame">Game baru</button><button class="btn ghost" data-a="home">Ke beranda</button>');
      }
      api.on({
        ...api.pl(setup, 2, 12),
        pack(el) { const k = el.dataset.i, i = S.packs.indexOf(k); i >= 0 ? S.packs.splice(i, 1) : S.packs.push(k); setup(); },
        fuse(el) { S.fuse = el.dataset.i; setup(); }, start, light,
        pass() { S.hold = (S.hold + 1) % S.p.length; prompt(); UP.beep(520, .05); draw(); },
        again() { UP.pause(ready, 450); }, score() { UP.pause(scoreView, 400); }, resume() { UP.pause(ready, 400); },
        newgame() { UP.pause(() => { S = { ph: 'setup', packs: S.packs, fuse: S.fuse }; setup(); }, 400); }, home() { api.home(); }
      });
      if (S.ph === 'ready') ready(); else if (S.ph === 'boom') boomView(); else if (S.ph === 'score') scoreView(); else setup();
    }
  });
})();
