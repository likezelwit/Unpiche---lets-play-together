/* Penyusup (gaya Undercover): warga, penyusup, dan Mr. White. Maks 30 pemain, maks 3 penyusup. */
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
    ['Jam Tangan|Wristwatch', 'Gelang|Bracelet'], ['Ayam Goreng|Fried Chicken', 'Bebek Goreng|Fried Duck'], ['Sabun|Soap', 'Sampo|Shampoo'],
    ['Coca Cola|Coca Cola', 'Pepsi|Pepsi'], ['Indomie|Indomie', 'Mie Sedaap|Mie Sedaap'], ['Gojek|Gojek', 'Grab|Grab'],
    ['Shopee|Shopee', 'Tokopedia|Tokopedia'], ['YouTube|YouTube', 'TikTok|TikTok'], ['Indomaret|Indomaret', 'Alfamart|Alfamart'],
    ['Aqua|Aqua', 'Le Minerale|Le Minerale'], ['WhatsApp|WhatsApp', 'Telegram|Telegram'], ['Burger|Burger', 'Hot Dog|Hot Dog'],
    ['Pesawat|Airplane', 'Helikopter|Helicopter'], ['Payung|Umbrella', 'Jas Hujan|Raincoat'],
    ['Sarapan|Breakfast', 'Makan Malam|Dinner'], ['Lemari|Cupboard', 'Rak Buku|Bookshelf'],
    ['Topi|Hat', 'Kupluk|Beanie'], ['Sikat|Brush', 'Sisir|Comb'],
    ['Kemeja|Shirt', 'Kaos|T-shirt'], ['Dompet|Wallet', 'Tas Punggung|Backpack'],
    ['Lampu|Lamp', 'Lilin|Candle'], ['Kipas|Fan', 'AC|Air Conditioner'],
    ['Spidol|Marker', 'Kapur|Chalk'], ['Buku|Book', 'Majalah|Magazine'],
    ['Piano|Piano', 'Biola|Violin'], ['Drum|Drum', 'Gitar|Guitar'],
    ['Gula|Sugar', 'Garam|Salt'], ['Merah|Red', 'Jingga|Orange'],
    ['Senin|Monday', 'Selasa|Tuesday'], ['Pagi|Morning', 'Sore|Afternoon'],
    ['Dingin|Cold', 'Panas|Hot'], ['Trotoar|Sidewalk', 'Jalan|Road'],
    ['Kertas|Paper', 'Karton|Cardboard'], ['Sendok|Spoon', 'Garpu|Fork'],
    ['Piring|Plate', 'Mangkok|Bowl'], ['Jendela|Window', 'Pintu|Door'],
    ['Tangga|Stairs', 'Lift|Elevator'], ['Sapu|Broom', 'Pel|Mop'],
    ['Jam|Clock', 'Weker|Alarm Clock'], ['Sabuk|Belt', 'Dasi|Tie'],
    ['Kacamata|Glasses', 'Lens|Contact Lens'], ['Sarung|Sarong', 'Jubah|Robe']
  ];
  const MAXP = 30, MINC = 2; // maks pemain, minimal warga
  const CDS = [['10', '10 detik'], ['20', '20 detik'], ['30', '30 detik'], ['60', '1 menit'], ['180', '3 menit'], ['custom', 'Atur']];

  UP.reg({
    id: 'penyusup', name: 'Penyusup', tagline: 'Satu orang punya kata yang beda. Siapa dia?', emoji: '🕵️', cat: 'deduksi', players: '3–30',
    how: ['Tiap pemain mengintip kata rahasianya bergiliran: tarik kartu ke atas, lihat, lalu oper HP.',
      'Warga dapat kata yang sama, <b>Penyusup</b> dapat kata yang mirip, dan <b>Mr. White</b> tidak dapat kata sama sekali.',
      'Tiap babak kursi diacak. Semua memberi ciri-ciri bergantian tanpa menyebut katanya langsung.',
      'Masuk ruang voting: ketuk kursi si tertuduh lalu eliminasi, atau pilih <b>Semua pilih skip</b>.',
      'Warga menang jika semua penyusup dan Mr. White tersingkir. Penyusup menang jika jumlahnya menyamai warga. Mr. White yang tersingkir boleh menebak kata warga.'],
    intro: {
      pills: ['👥 Total pemain maksimal 30', '🕵️ Penyusup & Mr. White bebas diatur', '🙂 Warga minimal 2'],
      roles: [
        { ic: '🙂', tone: 'blue', name: 'Warga biasa (Civilian)', text: 'Kamu mendapat satu kata, benda, atau makhluk rahasia. Berikan ciri-cirinya tanpa menyebut katanya langsung. Tugasmu: temukan <b>Penyusup</b> dan <b>Mr. White</b>.' },
        { ic: '🕵️', tone: 'pink', name: 'Penyusup (Spy)', text: 'Katamu hampir mirip dengan warga. Contoh: warga dapat <b>Coca Cola</b>, kamu dapat <b>Pepsi</b>. Tugasmu: jangan sampai tersingkir, dan kalahkan warga biasa serta Mr. White.' },
        { ic: '🤷', tone: 'white', name: 'Mr. White', text: 'Kamu tidak mendapat kata sama sekali. Pakai insting dan tebak kata warga dari ciri-ciri yang mereka berikan. Tugasmu: selamat, dan kalahkan warga serta penyusup.' }
      ],
      notesTitle: 'Poin tiap permainan',
      notes: ['Warga menang: semua warga +2', 'Penyusup menang: tiap penyusup yang selamat +4', 'Mr. White selamat sampai akhir +3, tebakannya benar +6']
    },
    mount(root, api) {
      const { esc } = UP;
      const DEF = { ph: 'setup', uc: 1, wc: 0, cd: false, sel: '30', sec: 30, tot: {}, used: [] };
      let S = Object.assign({}, DEF, api.load() || {});
      if (S.ph !== 'setup' && !S.rev) S = Object.assign({}, DEF); // simpanan versi lama tidak cocok
      const save = () => api.save(S);
      let tm = null; const stopT = () => { if (tm) { tm.stop(); tm = null; } };
      const aliveIdx = () => S.p.map((x, i) => i).filter(i => S.p[i].a);
      const roleName = r => r === 'c' ? 'Warga' : r === 'u' ? 'Penyusup' : 'Mr. White';
      const avc = i => 'c' + (i % 6);
      const fmt = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
      const tick = total => r => {
        const t = root.querySelector('[data-t]'), b = root.querySelector('[data-bar]');
        if (t) t.textContent = fmt(r);
        UP.ringUpdate('pc', r / (total * 1000));
        if (b) b.style.width = Math.max(0, r / (total * 10)) + '%';
        if (r < 6000 && t && t._l !== Math.ceil(r / 1000)) { t._l = Math.ceil(r / 1000); UP.sfx('tick'); }
      };
      /* Penyusup dan Mr. White bebas (0 juga boleh), asal warga tetap minimal MINC. */
      function limits() {
        const n = UP.names.length, room = Math.max(0, n - MINC);
        S.uc = Math.max(0, S.uc | 0); S.wc = Math.max(0, S.wc | 0);
        if (S.uc + S.wc > room) { S.wc = Math.min(S.wc, room); S.uc = room - S.wc; }
        return { n, room };
      }

      /* 1. PENGATURAN ---------------------------------------------------- */
      function setup() {
        stopT(); S.ph = 'setup';
        while (UP.names.length < 3) UP.names.push('Pemain ' + (UP.names.length + 1));
        UP.jset('up:names', UP.names);
        const { n, room } = limits(), civ = n - S.uc - S.wc, canAdd = S.uc + S.wc < room, none = S.uc + S.wc === 0;
        const step = (label, sub, v, m, p, canMinus, canPlus) => '<div class="row"><span>' + label + '<br><small class="mute">' + sub + '</small></span><div class="stepper"><button data-a="' + m + '" ' + (canMinus ? '' : 'disabled') + ' aria-label="Kurangi ' + label + '">−</button><b>' + v + '</b><button data-a="' + p + '" ' + (canPlus ? '' : 'disabled') + ' aria-label="Tambah ' + label + '">+</button></div></div>';
        api.view('<h2>Pemainnya siapa aja?</h2>' + UP.playersHTML(3, MAXP) +
          '<div class="card col"><h3>Pembagian peran</h3>' +
          '<div class="row"><span>Warga biasa<br><small class="mute">Otomatis, minimal 2</small></span><b class="bign">' + civ + '</b></div>' +
          step('Penyusup', 'Bebas, 0 juga boleh', S.uc, 'ucm', 'ucp', S.uc > 0, canAdd) +
          step('Mr. White', 'Bebas, 0 juga boleh', S.wc, 'wcm', 'wcp', S.wc > 0, canAdd) + '</div>' +
          '<div class="card col"><div class="row"><span>Hitung mundur<br><small class="mute">Saat memberi ciri-ciri dan voting</small></span></div>' +
          '<div class="seg" role="group" aria-label="Hitung mundur"><button data-a="cd0" class="' + (S.cd ? '' : 'on') + '">Tidak</button><button data-a="cd1" class="' + (S.cd ? 'on' : '') + '">Ya</button></div>' +
          (S.cd ? '<div class="chips">' + CDS.map(([k, l]) => '<button class="chip ' + (S.sel === k ? 'on' : '') + '" data-a="cds" data-s="' + k + '">' + l + '</button>').join('') + '</div>' : '') +
          (S.cd && S.sel === 'custom' ? '<div class="row"><input class="txt" type="number" inputmode="numeric" min="5" max="600" data-in="cdin" value="' + (S.csec || S.sec) + '" aria-label="Detik hitung mundur"><span>detik</span></div>' : '') +
          '</div>' + (none ? '<p class="mute dots">Pilih minimal 1 penyusup atau 1 Mr. White.</p>' : '') + '<button class="btn big" data-a="start" ' + (none ? 'disabled' : '') + '>Mulai!</button>', true);
      }

      /* 2. BAGI KATA: pemain diacak, kartu ditarik ke atas ---------------- */
      function pickPair() {
        let idx = PAIRS.map((_, i) => i).filter(i => !S.used.includes(i));
        if (!idx.length) { S.used = []; idx = PAIRS.map((_, i) => i); }
        const k = UP.pick(idx); S.used.push(k);
        const pair = PAIRS[k].slice(); if (Math.random() < .5) pair.reverse(); return pair;
      }
      function start() {
        stopT(); limits(); if (S.uc + S.wc === 0) return UP.toast('Pilih minimal 1 penyusup atau Mr. White.');
        const names = UP.cleanNames().slice(0, MAXP), n = names.length;
        const roles = UP.shuffle([...Array(S.uc).fill('u'), ...Array(S.wc).fill('w'), ...Array(n - S.uc - S.wc).fill('c')]);
        const pair = pickPair();
        S = {
          ph: 'reveal', uc: S.uc, wc: S.wc, cd: S.cd, sel: S.sel, sec: S.sec, csec: S.csec, tot: S.tot, used: S.used,
          p: names.map((nm, i) => ({ n: nm, r: roles[i], a: true })), civ: pair[0], und: pair[1],
          rev: UP.shuffle(names.map((_, i) => i)), ri: 0, round: 1, order: null, ti: 0, pk: null
        };
        save(); reveal();
      }
      function reveal() {
        const i = S.rev[S.ri], p = S.p[i], total = S.p.length;
        const body = p.r === 'w'
          ? '<span class="role">Kamu Mr. White</span><p>Kamu tidak punya kata. Dengarkan ciri-ciri teman, lalu pakai insting dan berpura-pura tahu!</p>'
          : '<p class="mute">Kata rahasiamu</p><div class="word">' + esc(UP.w(p.r === 'c' ? S.civ : S.und)) + '</div><p class="mute">Beri ciri-ciri tanpa menyebut katanya langsung.</p>';
        api.view('<div class="rv" data-rv><div class="rv-under card-reveal">' + body + '</div>' +
          '<div class="rv-cover" data-gc="penyusup" data-cover tabindex="0" role="button" aria-label="Tarik ke atas untuk melihat kata ' + esc(p.n) + '">' +
          '<span class="av big ' + avc(i) + '">' + (i + 1) + '</span><h2>' + esc(p.n) + '</h2><p>Pegang HP sendiri dan pastikan pemain lain tidak mengintip.</p><span class="rv-hint">⬆️ Tarik layar ke atas</span></div></div>' +
          '<button class="btn big" data-a="nextrv" hidden>Udah liatkan? Kasih gih!</button><p class="dots">Pemain ' + (S.ri + 1) + ' dari ' + total + '</p>');
        wireCover();
      }
      /* Tarik kartu ke atas = kata terlihat. Dilepas = menutup lagi. Tombol muncul setelah pernah terbuka. */
      function wireCover() {
        const rv = root.querySelector('[data-rv]'), cv = rv.querySelector('[data-cover]'), btn = root.querySelector('[data-a="nextrv"]');
        let y0 = null, opened = false;
        const H = () => rv.clientHeight || 400;
        const set = (v, anim) => { cv.style.transition = anim ? 'transform .35s var(--ease)' : 'none'; cv.style.transform = 'translateY(' + (-v) + 'px)'; };
        const seen = () => { if (!opened) { opened = true; btn.hidden = false; UP.sfx('reveal'); UP.vibrate(25); } };
        cv.onpointerdown = e => { y0 = e.clientY; try { cv.setPointerCapture(e.pointerId); } catch (x) {} set(0, false); };
        cv.onpointermove = e => { if (y0 == null) return; const dy = Math.max(0, Math.min(H(), y0 - e.clientY)); set(dy, false); if (dy > H() * .4) seen(); };
        const up = () => { if (y0 == null) return; y0 = null; set(0, true); };
        cv.onpointerup = up; cv.onpointercancel = up;
        cv.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set(H() * .9, true); seen(); UP.later(() => set(0, true), 2500); } };
      }

      /* 3. BABAK: kursi diacak, lalu giliran memberi ciri-ciri ------------- */
      function newRound() {
        S.order = UP.shuffle(aliveIdx());
        const k = S.order.findIndex(i => S.p[i].r !== 'w');
        if (S.p[S.order[0]].r === 'w' && k > 0) [S.order[0], S.order[k]] = [S.order[k], S.order[0]]; // Mr. White tidak jalan duluan
        S.ti = 0; S.pk = null; seatView();
      }
      function seatView() {
        S.ph = 'seat'; save();
        const al = aliveIdx(), u = al.filter(i => S.p[i].r === 'u').length, w = al.filter(i => S.p[i].r === 'w').length;
        api.view('<h2>Babak ' + S.round + '</h2><p class="mute">Kursi diacak lagi. Duduk sesuai nomor:</p>' +
          '<div class="pills"><span class="pill">' + al.length + ' pemain tersisa</span>' + (S.uc ? '<span class="pill pk">' + u + ' penyusup</span>' : '') + (S.wc ? '<span class="pill">' + w + ' Mr. White</span>' : '') + '</div>' +
          '<div class="seats">' + S.order.map((i, k) => '<div class="seat"><span class="sn ' + avc(i) + '">' + (k + 1) + '</span><span class="nm">' + esc(S.p[i].n) + '</span></div>').join('') + '</div>' +
          '<div class="card first-up"><p class="mute">Putaran pertama dimulai dari</p><h2>' + esc(S.p[S.order[0]].n) + ' !</h2></div>' +
          '<button class="btn big" data-a="startround">Mulai putaran</button>');
      }
      function clue() {
        stopT(); S.ph = 'clue'; save();
        const i = S.order[S.ti], p = S.p[i], nxt = S.order[S.ti + 1];
        api.view('<div class="stage pink"><div class="pills"><span class="pill">Babak ' + S.round + '</span><span class="pill">Giliran ' + (S.ti + 1) + ' dari ' + S.order.length + '</span></div>' +
          '<div class="center"><span class="av big ' + avc(i) + '">' + (S.ti + 1) + '</span><h2>' + esc(p.n) + '</h2><p>Sebutkan ciri-ciri kata, benda, atau makhluk yang kamu dapat. Jangan menyebut katanya langsung!</p>' +
          (S.cd ? UP.ringHTML('pc', fmt(S.sec * 1000)) : '') + '</div>' +
          '<p>' + (nxt != null ? 'Berikutnya: <b>' + esc(S.p[nxt].n) + '</b>' : 'Giliran terakhir. Setelah ini voting!') + '</p></div>' +
          '<button class="btn big" data-a="clued">' + (S.cd ? 'Lewati sisa waktu' : 'Sudah beri ciri-ciri') + '</button>');
        if (S.cd) tm = UP.timer(S.sec, tick(S.sec), () => { UP.sfx('wrong'); UP.vibrate(200); clued(); });
      }
      function clued() { stopT(); S.ti++; S.ti >= S.order.length ? vote() : clue(); }

      /* 4. VOTING --------------------------------------------------------- */
      function vote() {
        stopT(); S.ph = 'vote'; S.pk = null; save();
        api.view('<h2>Ruang voting</h2><p class="mute">Diskusi dulu. Kalau sudah sepakat, ketuk kursi si tertuduh.</p>' +
          (S.cd ? '<div class="tmr"><b data-t>' + fmt(S.sec * 1000) + '</b><div class="tbar"><i data-bar></i></div></div>' : '') +
          '<div class="seats">' + S.order.map((i, k) => '<button class="seat" data-a="pick" data-i="' + i + '" aria-pressed="false"><span class="sn ' + avc(i) + '">' + (k + 1) + '</span><span class="nm">' + esc(S.p[i].n) + '</span></button>').join('') + '</div>' +
          '<div class="vfoot"><button class="btn ghost" data-a="skip">Semua pilih skip</button><button class="btn pink big" data-a="elim" disabled>Pilih tertuduh dulu</button></div>');
        if (S.cd) tm = UP.timer(S.sec, tick(S.sec), () => { UP.beep(330, .35, .15, 'square'); UP.vibrate(200); UP.toast('Waktu voting habis! Tentukan sekarang.'); });
      }
      function pick(el) {
        const i = +el.dataset.i; S.pk = S.pk === i ? null : i;
        root.querySelectorAll('.seat[data-i]').forEach(b => { const on = +b.dataset.i === S.pk; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        const e = root.querySelector('[data-a="elim"]');
        e.disabled = S.pk == null; e.textContent = S.pk == null ? 'Pilih tertuduh dulu' : 'Eliminasi ' + S.p[S.pk].n + '!';
      }
      function elim() {
        if (S.pk == null) return UP.toast('Ketuk kursi si tertuduh dulu.');
        stopT(); S.p[S.pk].a = false; S.last = S.pk; S.ph = 'elim'; save();
        UP.sfx('wrong'); UP.vibrate(120); elimView();
      }
      function elimView() {
        const p = S.p[S.last];
        api.view('<div class="center"><span class="av big ' + avc(S.last) + '">' + (S.last + 1) + '</span><h2>' + esc(p.n) + ' tersingkir!</h2><span class="role">' + roleName(p.r) + '</span>' +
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
        S.round++; newRound();
      }

      /* 5. POIN ------------------------------------------------------------ */
      function finish() {
        stopT();
        S.pts = S.p.map(p => S.winner === 'civ' ? (p.r === 'c' ? 2 : 0)
          : S.winner === 'inf' ? (!p.a ? 0 : p.r === 'u' ? 4 : p.r === 'w' ? 3 : 0)
          : (p.r === 'w' ? 6 : 0));
        UP.confetti(); UP.sfx('win');
        UP.stats.record('penyusup', { winners: S.p.filter((p, i) => S.pts[i] > 0).map(p => p.n) });
        S.p.forEach((p, i) => { S.tot[p.n] = (S.tot[p.n] || 0) + S.pts[i]; });
        S.ph = 'end'; save(); end();
      }
      function end() {
        const t = { civ: ['Warga menang!', 'Semua penyusup dan Mr. White berhasil dibongkar.'], inf: ['Penyusup menang!', 'Mereka berhasil berbaur sampai akhir.'], w: ['Mr. White menang!', 'Tebakannya tepat sasaran.'] }[S.winner];
        const order = S.p.map((p, i) => i).sort((a, b) => (S.tot[S.p[b].n] || 0) - (S.tot[S.p[a].n] || 0));
        api.view('<div class="center"><h2>' + t[0] + '</h2><p class="mute">' + t[1] + '</p></div>' +
          '<div class="card col"><div class="row"><span class="mute">Kata warga</span><b>' + esc(UP.w(S.civ)) + '</b></div><div class="row"><span class="mute">Kata penyusup</span><b>' + esc(UP.w(S.und)) + '</b></div></div>' +
          '<h3>Poin ronde ini dan total</h3><div class="score">' + order.map(i => {
            const p = S.p[i];
            return '<div class="s ' + (S.pts[i] > 0 ? 'first' : '') + '"><span class="av ' + avc(i) + '">' + (i + 1) + '</span><span class="who">' + esc(p.n) + '<small class="mute">' + roleName(p.r) + (p.a ? '' : ', tersingkir') + '</small></span><span class="pt">+' + S.pts[i] + '</span><b>' + (S.tot[p.n] || 0) + '</b></div>';
          }).join('') + '</div>' +
          '<button class="btn big" data-a="again">Lanjut main (pemain sama)</button>' +
          '<div class="row2"><button class="btn ghost sm" data-a="tosetup">Ubah pengaturan</button><button class="btn ghost sm" data-a="rsc">Reset skor</button></div>' +
          '<button class="btn ghost" data-a="home">Ke beranda</button>');
      }

      api.on({
        ...api.pl(setup, 3, MAXP),
        ucm() { S.uc = Math.max(0, S.uc - 1); setup(); }, ucp() { S.uc++; setup(); },
        wcm() { S.wc = Math.max(0, S.wc - 1); setup(); }, wcp() { S.wc++; setup(); },
        cd0() { S.cd = false; setup(); }, cd1() { S.cd = true; setup(); },
        cds(el) { S.sel = el.dataset.s; S.sec = S.sel === 'custom' ? (S.csec || 45) : +S.sel; setup(); },
        cdin(t) { const v = Math.round(+t.value); if (v > 0) { S.csec = Math.min(600, Math.max(5, v)); S.sec = S.csec; } },
        start,
        nextrv() { S.ri++; if (S.ri >= S.p.length) newRound(); else { save(); reveal(); } },
        startround() { S.ti = 0; clue(); },
        clued, pick, elim,
        skip() { stopT(); UP.toast('Semua skip. Tidak ada yang tersingkir.'); S.round++; newRound(); },
        cont() { S.p[S.last].r === 'w' ? guess() : after(); },
        gok() {
          const g = (root.querySelector('#gv').value || '').trim().toLowerCase(); if (!g) return UP.toast('Ketik tebakanmu dulu.');
          const ok = S.civ.split('|').some(x => x.trim().toLowerCase() === g);
          if (ok) { S.winner = 'w'; finish(); } else { UP.sfx('wrong'); UP.toast('Salah! Permainan berlanjut.'); after(); }
        },
        gno() { after(); },
        again: start, tosetup: setup,
        rsc() { UP.confirm('Reset skor?', 'Skor semua pemain kembali ke 0.', 'Ya, reset', () => { S.tot = {}; end(); }); },
        home() { api.home(); }
      });
      ({ setup, reveal, seat: seatView, clue, vote, elim: elimView, guess, end }[S.ph] || setup)();
    }
  });
})();
