/* Tabu (gaya Taboo): jelaskan kata tanpa menyebut kata terlarang. Dua tim. */
(function () {
  const CARDS = ['Kopi|Coffee#Hitam|Black#Pahit|Bitter#Cangkir|Cup#Kafein|Caffeine#Susu|Milk', 'Hujan|Rain#Air|Water#Awan|Cloud#Basah|Wet#Payung|Umbrella#Turun|Fall', 'Sepeda|Bicycle#Roda|Wheel#Kayuh|Pedal#Rantai|Chain#Gowes|Cycle#Setang|Handlebar', 'Sekolah|School#Guru|Teacher#Murid|Student#Belajar|Study#Kelas|Class#Seragam|Uniform', 'Pantai|Beach#Pasir|Sand#Laut|Sea#Ombak|Wave#Renang|Swim#Liburan|Holiday', 'Handphone|Mobile Phone#Telepon|Call#Layar|Screen#Pesan|Message#Pulsa|Credit#Sinyal|Signal', 'Pizza|Pizza#Keju|Cheese#Italia|Italy#Bulat|Round#Roti|Bread#Saus|Sauce', 'Ulang Tahun|Birthday#Kue|Cake#Lilin|Candle#Kado|Gift#Pesta|Party#Umur|Age', 'Dokter|Doctor#Rumah Sakit|Hospital#Sakit|Sick#Obat|Medicine#Suntik|Injection#Periksa|Check', 'Banjir|Flood#Hujan|Rain#Air|Water#Sungai|River#Tenggelam|Drown#Surut|Recede', 'Kucing|Cat#Hewan|Animal#Meong|Meow#Tikus|Mouse#Bulu|Fur#Peliharaan|Pet', 'Bioskop|Cinema#Film|Movie#Popcorn|Popcorn#Tiket|Ticket#Layar|Screen#Menonton|Watch', 'Macet|Traffic Jam#Mobil|Car#Jalan|Road#Lampu Merah|Red Light#Klakson|Horn#Kendaraan|Vehicle', 'Mie Instan|Instant Noodles#Rebus|Boil#Bumbu|Seasoning#Kuah|Broth#Telur|Egg#Seduh|Brew', 'Pelangi|Rainbow#Warna|Color#Hujan|Rain#Langit|Sky#Tujuh|Seven#Cahaya|Light', 'Gitar|Guitar#Musik|Music#Senar|String#Petik|Pluck#Nada|Note#Band|Band', 'Kulkas|Fridge#Dingin|Cold#Makanan|Food#Pintu|Door#Es|Ice#Listrik|Electricity', 'Liburan|Vacation#Pantai|Beach#Tiket|Ticket#Hotel|Hotel#Jalan-jalan|Travel#Koper|Suitcase', 'Mudik|Going Home for Eid#Lebaran|Eid#Kampung|Hometown#Pulang|Return#Macet|Traffic#Keluarga|Family', 'Superhero|Superhero#Kekuatan|Power#Jubah|Cape#Pahlawan|Hero#Film|Movie#Terbang|Fly', 'Tidur|Sleep#Kasur|Bed#Mimpi|Dream#Bantal|Pillow#Malam|Night#Ngantuk|Sleepy', 'Roti|Bread#Tepung|Flour#Oven|Oven#Panggang|Bake#Roti Tawar|Loaf#Iris|Slice', 'Sepatu|Shoes#Kaki|Foot#Tali|Lace#Sol|Sole#Kulit|Leather#Jalan|Walk', 'Kamera|Camera#Foto|Photo#Lensa|Lens#Jepret|Snap#Rekam|Record#Film|Film', 'Sepak Bola|Football#Bola|Ball#Gol|Goal#Tendang|Kick#Lapangan|Field#Wasit|Referee', 'Es Krim|Ice Cream#Dingin|Cold#Manis|Sweet#Cone|Cone#Rasa|Flavor#Leleh|Melt', 'Sikat Gigi|Toothbrush#Gigi|Tooth#Bulu|Bristle#Pasta|Paste#Bersih|Clean#Mulut|Mouth', 'Pesawat|Airplane#Terbang|Fly#Sayap|Wing#Pilot|Pilot#Bandara|Airport#Tiket|Ticket', 'Pelajar|Student#Sekolah|School#Belajar|Study#Buku|Book#Seragam|Uniform#Ujian|Exam', 'Pembalap|Racer#Mobil|Car#Balap|Race#Trek|Track#Helm|Helmet#Cepat|Fast', 'Penyanyi|Singer#Lagu|Song#Vokal|Vocal#Panggung|Stage#Mikrofon|Microphone#Nada|Note', 'Pemandangan|Scenery#Indah|Beautiful#Pegunungan|Mountains#Foto|Photo#Wisata|Tour#Alam|Nature'];
  const parse = c => c.split('#');
  UP.reg({
    id: 'tabu', name: 'Tabu', tagline: 'Jelaskan kata tanpa menyebut kata terlarang.', emoji: '🚫', cat: 'tebak', players: '4–12',
    how: ['Bagi pemain jadi dua tim. Tiap giliran, satu orang dari tim yang main menjadi pemberi petunjuk, dan HP hanya boleh dilihat olehnya.', 'Jelaskan kata utama tanpa menyebut kata itu atau kata-kata terlarang di bawahnya.', '<b>Benar</b> +1 poin, <b>Lewati</b> tanpa poin, <b>Terlarang</b> −1 poin jika pemberi petunjuk keceplosan. Tim lawan mengawasi.', 'Setelah semua ronde selesai, tim dengan poin terbanyak menang.'],
    intro: {
      pills: ['👥 4–12 pemain', '🛡️ 2 tim, tim lawan mengawasi'],
      roles: [
        { ic: '👥', tone: 'blue', name: 'Dua tim', text: 'Bagi pemain jadi dua tim. Tiap giliran, satu orang dari tim yang main menjadi pemberi petunjuk. Hanya dia yang boleh melihat HP.' },
        { ic: '🗣️', tone: 'pink', name: 'Pemberi petunjuk', text: 'Jelaskan kata utama tanpa menyebut kata itu atau kata-kata terlarang di bawahnya.' },
        { ic: '🚫', tone: 'sun', name: 'Tim lawan mengawasi', text: 'Kalau pemberi petunjuk keceplosan, tim lawan menekan <b>Terlarang</b>.' }
      ],
      notesTitle: 'Poin',
      notes: ['Benar +1 poin', 'Lewati tanpa poin', 'Terlarang −1 poin', 'Setelah semua ronde selesai, tim dengan poin terbanyak menang']
    },
    mount(root, api) {
      const { esc } = UP;
      let S = api.load() || { ph: 'setup', rounds: 3, dur: 60, t: ['Tim Biru', 'Tim Pink'] };
      if (S.ph === 'play') S.ph = 'ready';
      const save = () => api.save(S);
      let R = null;
      function setup() {
        S.ph = 'setup';
        api.view('<h2>Nama tim</h2><div class="plist">' + [0, 1].map(i => '<div class="prow"><span class="av c' + i + '">' + (i + 1) + '</span><input data-in="tn" data-i="' + i + '" value="' + esc(S.t[i]) + '" maxlength="14" aria-label="Nama tim ' + (i + 1) + '"></div>').join('') + '</div>' +
          '<h3>Jumlah ronde (tiap tim main sebanyak ini)</h3><div class="seg">' + [2, 3, 5].map(r => '<button class="' + (S.rounds === r ? 'on' : '') + '" data-a="rd" data-i="' + r + '">' + r + ' ronde</button>').join('') + '</div>' +
          '<h3>Waktu per giliran</h3><div class="seg">' + [45, 60, 90].map(d => '<button class="' + (S.dur === d ? 'on' : '') + '" data-a="dur" data-i="' + d + '">' + d + ' detik</button>').join('') + '</div><button class="btn big" data-a="start">Mulai</button>', true);
      }
      function start() {
        S.t = S.t.map((n, i) => (n || '').trim() || 'Tim ' + (i + 1)); if (S.t[0].toLowerCase() === S.t[1].toLowerCase()) S.t[1] += ' 2';
        S.sc = [0, 0]; S.turn = 0; S.queue = UP.shuffle(CARDS.slice()); S.qi = 0; ready();
      }
      const team = () => S.turn % 2;
      function ready() {
        S.ph = 'ready'; save();
        const total = S.rounds * 2;
        api.view('<div class="score">' + S.t.map((n, i) => '<div class="s ' + (i === team() ? 'first' : '') + '"><span class="av c' + i + '">' + (i + 1) + '</span>' + esc(n) + '<b>' + S.sc[i] + '</b></div>').join('') + '</div>' +
          '<div class="center"><h2>Giliran ' + esc(S.t[team()]) + '</h2><p class="mute">Pilih satu pemberi petunjuk. Hanya dia yang boleh melihat layar. Tim lawan mengawasi kata terlarang.</p><span class="pill">Giliran ' + (S.turn + 1) + ' dari ' + total + '</span></div><button class="btn big" data-a="go">Mulai ' + S.dur + ' detik</button>');
      }
      function card() { if (S.qi >= S.queue.length) { S.queue = UP.shuffle(S.queue); S.qi = 0; } R.cur = parse(S.queue[S.qi++]); paint(); }
      function paint() {
        const [w, ...f] = R.cur; root.querySelector('#w').textContent = UP.w(w);
        root.querySelector('#f').innerHTML = f.map(x => '<div class="pill pk" style="font-size:1rem;padding:8px 14px;background:#fff">' + esc(UP.w(x)) + '</div>').join('');
        root.querySelector('#sc').textContent = R.pts;
      }
      function go() {
        S.ph = 'play'; R = { pts: 0, ok: 0, sk: 0, bad: 0 };
        api.view('<div class="stage" id="st"><div><div class="row" style="gap:16px;align-items:center;justify-content:center">' + UP.ringHTML('tb2', S.dur) + '<div class="big-num" id="sc" style="font-size:2.6rem;color:var(--sun);line-height:1">0</div></div></div><div><div class="word" id="w" style="margin-bottom:14px"></div><p style="opacity:.85;margin-bottom:8px">Jangan sebut:</p><div class="pills" id="f" style="justify-content:center"></div></div>' +
          '<div class="col"><button class="btn ok" data-a="ok">Benar ✓</button><div class="row" style="gap:12px"><button class="btn white" data-a="sk">Lewati</button><button class="btn bad" data-a="bad">Terlarang ✗</button></div></div></div>');
        card();
        UP.timer(S.dur, r => { const t = root.querySelector('[data-t]'); if (!t) return; const s = Math.ceil(r / 1000); t.textContent = s; UP.ringUpdate('tb2', r / (S.dur * 1000)); if (s <= 5 && t._l !== s) { t._l = s; UP.sfx('tick'); } }, endTurn);
      }
      function flash(c) { const st = root.querySelector('#st'); if (st) { st.classList.add(c); setTimeout(() => st.classList.remove(c), 240); } }
      function act(k) {
        if (S.ph !== 'play') return;
        if (k === 'ok') { R.pts++; R.ok++; flash('flash-ok'); UP.sfx('correct'); } else if (k === 'bad') { R.pts--; R.bad++; flash('flash-bad'); UP.sfx('wrong'); UP.vibrate(60); } else { R.sk++; UP.sfx('pass'); }
        card();
      }
      function endTurn() {
        if (S.ph !== 'play') return; UP.clearAll(); UP.sfx('wrong'); UP.vibrate([200, 80, 200]);
        S.sc[team()] += R.pts; S.res = R; S.ph = 'result'; save(); result();
      }
      function result() {
        const r = S.res, over = S.turn + 1 >= S.rounds * 2;
        api.view('<div class="center"><h2>Waktu habis!</h2><p class="mute">' + esc(S.t[team()]) + ' mendapat</p><div class="big-num" style="font-size:5rem;color:' + (r.pts < 0 ? 'var(--bad)' : 'var(--blue)') + '">' + (r.pts > 0 ? '+' : '') + r.pts + '</div><div class="pills"><span class="pill">Benar ' + r.ok + '</span><span class="pill">Dilewati ' + r.sk + '</span><span class="pill pk">Terlarang ' + r.bad + '</span></div></div><button class="btn big" data-a="next">' + (over ? 'Lihat hasil akhir' : 'Giliran ' + esc(S.t[(S.turn + 1) % 2])) + '</button>');
      }
      function final() {
        S.ph = 'end'; save();
        const [a, b] = S.sc, draw = a === b;
        UP.confetti(); UP.sfx('win'); UP.stats.record('tabu', { winners: draw ? S.t.slice() : [S.t[a > b ? 0 : 1]] });
        const win = draw ? 'Seri! 🤝' : esc(S.t[a > b ? 0 : 1]) + ' menang! 🏆';
        api.view('<div class="center"><h2>' + win + '</h2></div><div class="score">' + S.t.map((n, i) => '<div class="s ' + (S.sc[i] >= Math.max(a, b) ? 'first' : '') + '"><span class="av c' + i + '">' + (i + 1) + '</span>' + esc(n) + '<b>' + S.sc[i] + '</b></div>').join('') + '</div><button class="btn big" data-a="again">Main lagi</button><button class="btn ghost" data-a="home">Ke beranda</button>');
      }
      api.on({
        tn(el) { S.t[+el.dataset.i] = el.value; }, rd(el) { S.rounds = +el.dataset.i; setup(); }, dur(el) { S.dur = +el.dataset.i; setup(); },
        start, go, ok() { act('ok'); }, sk() { act('sk'); }, bad() { act('bad'); },
        next() { S.turn++; if (S.turn >= S.rounds * 2) final(); else ready(); },
        again() { S = { ph: 'setup', rounds: S.rounds, dur: S.dur, t: S.t }; setup(); }, home() { api.home(); }
      });
      if (S.ph === 'ready') ready(); else if (S.ph === 'result') result(); else if (S.ph === 'end') final(); else setup();
    }
  });
})();
