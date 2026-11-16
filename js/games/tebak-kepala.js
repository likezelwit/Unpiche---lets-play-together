/* Tebak Kepala (gaya Heads Up): tebak kata di dahi berdasarkan petunjuk teman. */
(function () {
  const CATS = [
    { id: 'hewan', n: 'Hewan|Animals', e: '🐘', w: 'Gajah|Elephant;Kucing|Cat;Jerapah|Giraffe;Kelinci|Rabbit;Ular|Snake;Katak|Frog;Kupu-kupu|Butterfly;Hiu|Shark;Penguin|Penguin;Monyet|Monkey;Buaya|Crocodile;Lebah|Bee;Kuda|Horse;Burung Hantu|Owl;Kepiting|Crab;Komodo|Komodo Dragon;Ayam|Chicken;Lumba-lumba|Dolphin;Kura-kura|Turtle;Semut|Ant' },
    { id: 'makanan', n: 'Makanan & Minuman|Food & Drinks', e: '🍜', w: 'Bakso|Meatballs;Nasi Goreng|Fried Rice;Es Teh|Iced Tea;Pizza|Pizza;Sate|Satay;Es Krim|Ice Cream;Kopi|Coffee;Mie Instan|Instant Noodles;Martabak|Stuffed Pancake;Rendang|Rendang;Pisang Goreng|Fried Banana;Cokelat|Chocolate;Semangka|Watermelon;Burger|Burger;Gado-gado|Gado-gado;Boba|Bubble Tea;Soto|Soto Soup;Donat|Donut;Kerupuk|Crackers;Durian|Durian' },
    { id: 'tempat', n: 'Tempat|Places', e: '🏝️', w: 'Pantai|Beach;Bandara|Airport;Sekolah|School;Rumah Sakit|Hospital;Pasar|Market;Bioskop|Cinema;Perpustakaan|Library;Gunung|Mountain;Kebun Binatang|Zoo;Mal|Mall;Stasiun|Train Station;Masjid|Mosque;Candi Borobudur|Borobudur Temple;Bali|Bali;Menara Eiffel|Eiffel Tower;Dapur|Kitchen;Kamar Mandi|Bathroom;Taman|Park;Lapangan Bola|Football Field;Gua|Cave' },
    { id: 'profesi', n: 'Profesi|Jobs', e: '👩‍⚕️', w: 'Dokter|Doctor;Guru|Teacher;Polisi|Police Officer;Koki|Chef;Pilot|Pilot;Petani|Farmer;Penyanyi|Singer;Pemadam Kebakaran|Firefighter;Astronot|Astronaut;Ojek Online|Ride-hailing Driver;Tukang Cukur|Barber;Fotografer|Photographer;Pelukis|Painter;Satpam|Security Guard;Pelaut|Sailor;Dalang|Puppeteer;Programmer|Programmer;Detektif|Detective;Penjahit|Tailor;Badut|Clown' },
    { id: 'benda', n: 'Benda Sehari-hari|Everyday Objects', e: '☂️', w: 'Payung|Umbrella;Kacamata|Glasses;Sandal Jepit|Flip-flops;Kipas Angin|Fan;Remote TV|TV Remote;Sikat Gigi|Toothbrush;Sepeda|Bicycle;Gitar|Guitar;Jam Dinding|Wall Clock;Ember|Bucket;Dompet|Wallet;Kunci|Key;Cermin|Mirror;Helm|Helmet;Charger|Charger;Gunting|Scissors;Sapu|Broom;Kompor|Stove;Bantal|Pillow;Lilin|Candle' },
    { id: 'aksi', n: 'Aksi (Peragakan!)|Actions (Act It Out!)', e: '🤸', w: 'Berenang|Swimming;Menari|Dancing;Tidur|Sleeping;Memancing|Fishing;Bersin|Sneezing;Menyetir|Driving;Selfie|Taking a Selfie;Mencuci Baju|Washing Clothes;Bermain Gitar|Playing Guitar;Tinju|Boxing;Naik Motor|Riding a Motorbike;Menangis|Crying;Memasak|Cooking;Mendaki|Hiking;Menggosok Gigi|Brushing Teeth;Tertawa|Laughing;Menelepon|Making a Call;Terbang|Flying;Menjahit|Sewing;Karaoke|Karaoke' },
    { id: 'film', n: 'Film & Dongeng|Movies & Tales', e: '🎬', w: 'Cinderella|Cinderella;Si Kancil|The Mouse-deer;Malin Kundang|Malin Kundang;Superman|Superman;Spider-Man|Spider-Man;Frozen|Frozen;Harry Potter|Harry Potter;Titanic|Titanic;Batman|Batman;Upin & Ipin|Upin & Ipin;Doraemon|Doraemon;Shrek|Shrek;Lion King|The Lion King;Bawang Merah Bawang Putih|Bawang Merah & Bawang Putih;Finding Nemo|Finding Nemo;Aladdin|Aladdin;Toy Story|Toy Story;Avatar|Avatar;Naruto|Naruto;Sangkuriang|Sangkuriang' },
    { id: 'olahraga', n: 'Olahraga|Sports', e: '⚽', w: 'Sepak Bola|Football;Bulu Tangkis|Badminton;Basket|Basketball;Renang|Swimming;Voli|Volleyball;Tenis Meja|Table Tennis;Balap Motor|MotoGP;Panjat Tebing|Rock Climbing;Sepak Takraw|Sepak Takraw;Pencak Silat|Pencak Silat;Golf|Golf;Yoga|Yoga;Lari Maraton|Marathon;Skateboard|Skateboarding;Angkat Besi|Weightlifting;Catur|Chess;Selancar|Surfing;Tinju|Boxing' },
    { id: 'khas', n: 'Khas Indonesia|Very Indonesian', e: '🇮🇩', w: 'Becak|Pedicab;Batik|Batik;Angklung|Angklung;Wayang Kulit|Shadow Puppet;Gudeg|Gudeg;Kopi Tubruk|Tubruk Coffee;Tahu Tempe|Tofu & Tempeh;Kebaya|Kebaya;Garuda|Garuda;Panjat Pinang|Greased Pole Climb;Lomba Makan Kerupuk|Cracker Eating Contest;Gotong Royong|Mutual Cooperation;Mudik|Going Home for Eid;Warung|Small Shop;Angkot|Minibus;Ondel-ondel|Ondel-ondel;Reog Ponorogo|Reog Ponorogo;Rujak|Rujak;Dangdut|Dangdut;Monas|National Monument' }
  ];
  const WORDS = id => CATS.find(c => c.id === id).w.split(';');
  UP.reg({
    id: 'tebak-kepala', name: 'Tebak Kepala', tagline: 'Kata di dahimu, petunjuk dari teman.', emoji: '🤔', cat: 'tebak', players: '2–12',
    how: ['Pilih satu atau beberapa kategori, lalu tentukan waktu per giliran.',
      'Pemain yang beraksi memegang HP di dahi dengan layar menghadap teman.',
      'Teman-temanmu memberi petunjuk atau memperagakan kata di layar. Jangan sebut katanya!',
      'Ketuk <b>Benar</b> jika tebakanmu tepat atau <b>Lewati</b> untuk kata berikutnya. Mode miring: miringkan ke bawah = benar, ke atas = lewati.',
      'Setelah semua pemain mendapat giliran, skor tertinggi menang.'],
    intro: {
      pills: ['👥 2–12 pemain', '⏱️ 30, 60, atau 90 detik per giliran'],
      roles: [
        { ic: '📱', tone: 'blue', name: 'Pemain yang beraksi', text: 'Pegang HP di dahi dengan layar menghadap teman. Kamu tidak boleh melihat kata di layar, jadi tebak dari petunjuk teman.' },
        { ic: '🗣️', tone: 'pink', name: 'Teman-teman', text: 'Beri petunjuk atau peragakan kata di layar. Dilarang menyebut katanya langsung!' },
        { ic: '✅', tone: 'sun', name: 'Benar atau lewati', text: 'Ketuk <b>Benar</b> kalau tebakan tepat, atau <b>Lewati</b> untuk kata berikutnya. Ada mode miring: miring ke bawah = benar, ke atas = lewati.' }
      ],
      notesTitle: 'Cara menang',
      notes: ['Pilih satu atau beberapa kategori kata di awal', 'Semua pemain mendapat giliran, skor tertinggi menang']
    },
    mount(root, api) {
      const { esc } = UP;
      let S = api.load() || { ph: 'setup', sel: ['hewan'], dur: 60, tilt: false };
      if (S.ph === 'count' || S.ph === 'play') S.ph = 'ready';
      const save = () => api.save(S);
      let cur = null, R = null, tl = null, armed = true, base = null, lastAct = 0;

      function setup() {
        S.ph = 'setup';
        api.view('<div class="row"><h2>Pilih kategori</h2><span class="pill pk">' + S.sel.length + ' dipilih</span></div><div class="cats">' + CATS.map(c => '<button class="cat ' + (S.sel.includes(c.id) ? 'on' : '') + '" data-a="cat" data-i="' + c.id + '" aria-pressed="' + S.sel.includes(c.id) + '"><span class="ce" aria-hidden="true">' + c.e + '</span><span class="cn">' + esc(UP.w(c.n)) + '</span><span class="ck">' + c.w.split(';').length + ' kata</span><i class="tick" aria-hidden="true"></i></button>').join('') + '</div>' +
          '<h3>Waktu per giliran</h3><div class="seg">' + [30, 60, 90].map(d => '<button class="' + (S.dur === d ? 'on' : '') + '" data-a="dur" data-i="' + d + '">' + d + ' detik</button>').join('') + '</div>' +
          '<div class="row"><span>Mode miring HP<br><small class="mute">Eksperimental, perlu sensor gerak</small></span><button class="sw ' + (S.tilt ? 'on' : '') + '" data-a="tilt" aria-label="Mode miring"></button></div>' +
          '<h3>Pemain</h3>' + UP.playersHTML(2, 12) + '<button class="btn big" data-a="start">Mulai main</button>', true);
      }
      function start() {
        if (!S.sel.length) return UP.toast('Pilih minimal satu kategori.');
        UP.pause(() => {
          S.p = UP.cleanNames(); S.sc = S.p.map(() => 0); S.turn = 0; S.qi = 0;
          S.queue = UP.shuffle(S.sel.flatMap(WORDS)); S.ph = 'ready'; save(); ready();
        }, 500);
      }
      function ready() {
        S.ph = 'ready'; save();
        api.view('<div class="center"><span class="av big c' + (S.turn % 8) + '">' + (S.turn + 1) + '</span><h2>Giliran ' + esc(S.p[S.turn]) + '</h2><p class="mute">Pegang HP di dahi, layar menghadap teman. Tekan siap, hitung mundur dimulai.</p></div><div class="score">' +
          S.p.map((n, i) => '<div class="s ' + (i === S.turn ? 'first' : '') + '">' + esc(n) + '<b>' + S.sc[i] + '</b></div>').join('') + '</div><button class="btn big" data-a="go">Siap!</button>');
      }
      function count() {
        S.ph = 'count'; let n = 3;
        (function tick() {
          api.view('<div class="stage"><div class="big-num" style="margin:auto">' + n + '</div></div>'); UP.beep(520, .12);
          if (n > 1) { n--; UP.later(tick, 900); } else UP.later(play, 900);
        })();
      }
      function nextWord() {
        if (S.qi >= S.queue.length) { S.queue = UP.shuffle(S.queue); S.qi = 0; }
        cur = S.queue[S.qi++]; const el = root.querySelector('#w'); if (el) el.textContent = UP.w(cur);
      }
      function play() {
        S.ph = 'play'; R = { ok: [], sk: [] }; armed = true; base = null;
        api.view('<div class="stage" id="st"><div><div class="timer" id="tm">' + S.dur + '</div><div class="tbar"><i id="tb"></i></div></div><div class="word" id="w"></div>' +
          '<div class="row" style="gap:12px"><button class="btn white" data-a="sk">Lewati</button><button class="btn ok" data-a="ok">Benar ✓</button></div></div>');
        nextWord();
        tl = UP.timer(S.dur, r => { const t = root.querySelector('#tm'); if (!t) return; t.textContent = Math.ceil(r / 1000); root.querySelector('#tb').style.width = (r / (S.dur * 1000) * 100) + '%'; if (r < 6000 && Math.ceil(r / 1000) !== t._l) { t._l = Math.ceil(r / 1000); UP.beep(900, .05, .08); } }, finishRound);
        if (S.tilt) tiltOn();
      }
      function flash(c) { const st = root.querySelector('#st'); if (!st) return; st.classList.add(c); setTimeout(() => st.classList.remove(c), 260); }
      function act(good) { if (S.ph !== 'play') return; (good ? R.ok : R.sk).push(cur); flash(good ? 'flash-ok' : 'flash-bad'); UP.beep(good ? 880 : 300, .1); UP.vibrate(good ? 40 : 15); nextWord(); }
      function tiltOn() {
        const h = e => {
          if (e.beta == null || S.ph !== 'play') return;
          if (base == null) { base = e.beta; return; }
          const d = e.beta - base, now = Date.now();
          if (Math.abs(d) < 18) armed = true;
          else if (armed && now - lastAct > 800) { if (d > 40) { armed = false; lastAct = now; act(true); } else if (d < -40) { armed = false; lastAct = now; act(false); } }
        };
        window.addEventListener('deviceorientation', h); UP.onCleanup(() => window.removeEventListener('deviceorientation', h));
      }
      function finishRound() {
        if (S.ph !== 'play') return; if (tl) tl.stop();
        UP.vibrate([200, 80, 200]);
        S.sc[S.turn] += R.ok.length; S.last = { ok: R.ok, sk: R.sk }; S.ph = 'result'; save();
        UP.jingle(R.ok.length > 0 ? 'win' : 'lose');
        UP.pause(result, 500);
      }
      function result() {
        const L = S.last, lastTurn = S.turn + 1 >= S.p.length;
        api.view('<div class="center"><h2>Waktu habis!</h2><p class="mute">' + esc(S.p[S.turn]) + ' menebak</p><div class="big-num" style="font-size:5rem;color:var(--blue)">' + L.ok.length + '</div></div>' +
          '<div class="card"><h3>Benar</h3><p>' + (L.ok.length ? L.ok.map(w => esc(UP.w(w))).join(', ') : '—') + '</p></div><div class="card"><h3>Dilewati</h3><p>' + (L.sk.length ? L.sk.map(w => esc(UP.w(w))).join(', ') : '—') + '</p></div>' +
          '<button class="btn big" data-a="nextturn">' + (lastTurn ? 'Lihat hasil akhir' : 'Giliran ' + esc(S.p[S.turn + 1])) + '</button>');
      }
      function final() {
        S.ph = 'final'; save(); UP.jingle('win');
        UP.pause(() => {
          const order = S.p.map((n, i) => ({ n, s: S.sc[i], i })).sort((a, b) => b.s - a.s), top = order[0].s;
          api.view('<div class="center"><h2>' + order.filter(o => o.s === top).map(o => esc(o.n)).join(' & ') + ' menang! 🏆</h2></div><div class="score">' +
            order.map(o => '<div class="s ' + (o.s === top ? 'first' : '') + '"><span class="av c' + (o.i % 8) + '">' + (o.i + 1) + '</span>' + esc(o.n) + '<b>' + o.s + '</b></div>').join('') + '</div><button class="btn big" data-a="again">Main lagi</button><button class="btn ghost" data-a="home">Ke beranda</button>');
        }, 600);
      }
      api.on({
        ...api.pl(setup, 2, 12),
        cat(el) { const id = el.dataset.i, i = S.sel.indexOf(id); i >= 0 ? S.sel.splice(i, 1) : S.sel.push(id); setup(); },
        dur(el) { S.dur = +el.dataset.i; setup(); }, tilt() { S.tilt = !S.tilt; setup(); },
        start,
        go() {
          if (S.tilt && typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') DeviceOrientationEvent.requestPermission().catch(() => {});
          UP.pause(count, 400);
        },
        ok() { act(true); }, sk() { act(false); },
        nextturn() { UP.pause(() => { S.turn++; if (S.turn >= S.p.length) final(); else ready(); }, 450); },
        again() { UP.pause(() => { S = { ph: 'setup', sel: S.sel, dur: S.dur, tilt: S.tilt }; setup(); }, 400); }, home() { api.home(); }
      });
      if (S.ph === 'ready') ready(); else if (S.ph === 'result') result(); else if (S.ph === 'final') final(); else setup();
    }
  });
})();
