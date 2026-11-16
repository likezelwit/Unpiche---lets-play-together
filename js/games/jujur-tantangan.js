/* Jujur atau Tantangan (gaya Truth or Dare) dengan tiga tingkat keseruan. */
(function () {
  const T = [
    ['Apa makanan favoritmu yang jarang kamu akui?|What is your favorite food that you rarely admit to?', 'Siapa teman di sini yang paling sering telat?|Who here is always late?', 'Apa kebiasaan anehmu saat sendirian?|What is your weirdest habit when you are alone?', 'Lagu apa yang kamu putar saat sedang senang?|What song do you play when you are happy?', 'Apa hal paling memalukan yang pernah terjadi di sekolah?|What is the most embarrassing thing that happened at school?', 'Aplikasi apa yang paling lama kamu buka tiap hari?|Which app do you spend the most time on each day?', 'Film apa yang pernah bikin kamu menangis?|Which movie has made you cry?', 'Apa mimpi kecilmu yang belum kesampaian?|What small dream of yours has not come true yet?', 'Pernah makan sambil tidur? Ceritakan|Ever eaten while falling asleep? Tell us', 'Apa hadiah ulang tahun yang paling berkesan?|Most memorable birthday gift?', 'Lagu apa yang kamu hafal liriknya sampai sekarang?|Which song lyrics do you still know by heart?', 'Pernah ketipu April Mop? Ceritakan|Ever been fooled on April Fools? Tell us', 'Makanan apa yang kamu tidak suka padahal semua orang suka?|What food do you dislike that everyone loves?'],
    ['Kapan terakhir kali kamu berbohong, dan soal apa?|When did you last lie, and about what?', 'Siapa orang di ruangan ini yang paling kamu percaya?|Who in this room do you trust the most?', 'Apa rahasia kecil yang belum pernah kamu ceritakan?|What small secret have you never told anyone?', 'Pernah pura-pura sakit supaya tidak masuk? Ceritakan!|Ever faked being sick to skip something? Tell the story!', 'Apa hal yang paling kamu sesali tahun ini?|What do you regret the most this year?', 'Siapa yang paling sering kamu intip di media sosial?|Whose social media do you check the most?', 'Apa hal yang paling kamu takut orang lain ketahui?|What are you most afraid of people finding out?', 'Menurutmu siapa di sini yang paling pelit?|Who here do you think is the stingiest?', 'Siapa di sini yang paling banyak drama?|Who here causes the most drama?', 'Pernah ngirim chat ke grup yang salah?|Ever sent a chat to the wrong group?', 'Apa kebohongan putih yang sering kamu ucapkan?|What white lie do you often tell?', 'Siapa orang yang paling sering kamu ghosting?|Who do you ghost the most?', 'Pernah pura-pura senang dapat hadiah padahal tidak?|Ever faked liking a gift?'],
    ['Hal paling nekat apa yang pernah kamu lakukan?|What is the craziest thing you have ever done?', 'Siapa di sini yang akan kamu ajak ke pulau terpencil, dan kenapa?|Who here would you take to a deserted island, and why?', 'Apa kelemahan terbesarmu menurut orang terdekat?|What is your biggest weakness according to those closest to you?', 'Pernah menyimpan dendam? Pada siapa?|Ever held a grudge? Against whom?', 'Apa pendapat jujurmu tentang pemain di sebelah kirimu?|What is your honest opinion about the player on your left?', 'Hal apa yang kamu pura-pura suka padahal tidak?|What do you pretend to like but actually do not?', 'Siapa mantan atau gebetan yang masih sering kamu ingat?|Which ex or crush do you still think about often?', 'Apa kebohongan terbesar yang pernah kamu ucapkan ke orang tua?|What is the biggest lie you ever told your parents?', 'Apa rahasia yang akan hancur jika terbongkar?|What secret would destroy you if revealed?', 'Siapa di sini yang kamu curiga tidak suka padamu?|Who here do you suspect dislikes you?', 'Pernah ambil kredit untuk ide orang lain?|Ever taken credit for someone else idea?', 'Apa pendapatmu yang tidak populer tentang sahabatmu?|What unpopular opinion do you have about your best friend?', 'Pernah baca diary HP orang lain?|Ever read someone else phone diary?']
  ];
  const D = [
    ['Tirukan suara kucing sampai ada yang tertawa|Meow like a cat until someone laughs', 'Joget 15 detik tanpa musik|Dance for 15 seconds without music', 'Ceritakan satu lelucon garing|Tell one corny joke', 'Bicara seperti robot selama 2 putaran|Talk like a robot for 2 turns', 'Pijat bahu pemain di sebelah kananmu selama 20 detik|Massage the shoulders of the player on your right for 20 seconds', 'Berjalan seperti model di catwalk|Walk like a runway model', 'Peragakan sebuah profesi, biar yang lain menebak|Act out a job and let the others guess', 'Nyanyikan lagu anak-anak dengan gaya opera|Sing a children\'s song in opera style', 'Tirukan iklan produk acak selama 30 detik|Imitate a random product ad for 30 seconds', 'Bicara seperti pemberita 1 menit|Talk like a news anchor for 1 minute', 'Peragakan cara jalanmu saat terburu-buru|Act out your rushed walking style', 'Nyanyikan lagu nasional dengan gaya dangdut|Sing the national anthem dangdut style', 'Tirukan 3 emoji dengan muka|Imitate 3 emojis with your face'],
    ['Telepon temanmu dan nyanyikan lagu selamat ulang tahun|Call a friend and sing happy birthday', 'Tunjukkan 5 foto terakhir di galerimu|Show the last 5 photos in your gallery', 'Lakukan 10 push-up atau squat|Do 10 push-ups or squats', 'Bicara tanpa membuka mulut selama 1 putaran|Talk without opening your mouth for 1 round', 'Tulis nama pemain lain di udara dengan hidungmu|Write another player\'s name in the air with your nose', 'Buat pantun lucu untuk setiap pemain|Make a funny pantun for each player', 'Tirukan gaya jalan pemain lain, biar yang lain menebak|Imitate another player\'s walk and let the others guess', 'Pura-pura jadi pembawa acara kuis selama 30 detik|Pretend to be a quiz show host for 30 seconds', 'Telepon kontak acak dan bilang "aku kangen kamu"|Call a random contact and say I miss you', 'Foto selfie gaya paling aneh lalu tunjukkan|Take the weirdest selfie and show it', 'Bicara seperti presenter cuaca 1 menit|Talk like a weather presenter for 1 minute', 'Tirukan cara makan 3 orang di sini|Imitate how 3 people here eat', 'Joget mengikuti lagu yang dilempar teman|Dance to a song a friend picks'],
    ['Kirim stiker lucu ke 3 kontak acak tanpa penjelasan|Send a funny sticker to 3 random contacts with no explanation', 'Rekam video 10 detik berakting sebagai pembawa berita|Record a 10-second video acting as a news anchor', 'Ucapkan alfabet mundur dari Z|Say the alphabet backwards from Z', 'Pidato 30 detik tentang pentingnya kerupuk|Give a 30-second speech about the importance of crackers', 'Tahan ekspresi paling jelek selama 20 detik sambil difoto|Hold your ugliest face for 20 seconds while being photographed', 'Bicara seperti dalang wayang selama 2 putaran|Talk like a shadow-puppet master for 2 turns', 'Berjoget mengikuti lagu pilihan pemain lain|Dance to a song chosen by another player', 'Rayu satu benda di ruangan ini seolah itu gebetanmu|Flirt with an object in the room as if it were your crush', 'Beri tahu pemain di depanmu 3 hal yang kamu kurang suka|Tell the player in front of you 3 things you dislike about them', 'Telepon ortu dan bilang kamu menikah|Call your parents and say you got married', 'Rekam video dirimu memuji diri sendiri 30 detik|Record a 30-second video praising yourself', 'Bicara dengan logat daerah yang kamu tidak kuasai 2 putaran|Talk in a regional accent you do not master for 2 turns', 'Peragakan adegan ciuman ke tangan sendiri|Act out a kiss scene on your own hand']
  ];
  const PEN = 'Hukuman lewati: minum segelas air atau 5 squat|Skip penalty: drink a glass of water or do 5 squats';
  const LV = [['Santai', '😊'], ['Seru', '😜'], ['Berani', '🔥']];
  UP.reg({
    id: 'jujur-tantangan', name: 'Jujur atau Tantangan', tagline: 'Pilih jujur atau berani, tanpa mundur.', emoji: '🎭', cat: 'ngobrol', players: '2–12',
    how: ['Pilih tingkat keseruan: Santai, Seru, atau Berani.', 'Pemain yang mendapat giliran memilih <b>Jujur</b> atau <b>Tantangan</b>.', 'Baca kartunya keras-keras, lalu jawab atau lakukan tantangannya.', 'Kalau menyerah, pemain menjalankan hukuman lewati. Semua konten bersifat aman untuk umum, tetap saling menghormati.'],
    intro: {
      pills: ['👥 2–12 pemain', '🎚️ Santai, Seru, atau Berani'],
      roles: [
        { ic: '🎭', tone: 'blue', name: 'Pilih Jujur atau Tantangan', text: 'Pemain yang mendapat giliran memilih salah satu. Tidak boleh mundur setelah memilih!' },
        { ic: '📖', tone: 'pink', name: 'Baca dan lakukan', text: 'Baca kartunya keras-keras, lalu jawab pertanyaan jujur atau lakukan tantangannya.' },
        { ic: '🏳️', tone: 'sun', name: 'Menyerah', text: 'Kalau menyerah, pemain menjalankan hukuman lewati.' }
      ],
      notesTitle: 'Catatan',
      notes: ['Semua konten aman untuk umum', 'Tetap saling menghormati dan boleh berhenti kapan saja']
    },
    mount(root, api) {
      const { esc } = UP;
      let S = api.load() || { ph: 'setup', lv: 0 };
      const save = () => api.save(S);
      const pills = () => '<div class="pills"><span class="pill pk">' + LV[S.lv][1] + ' ' + LV[S.lv][0] + '</span><span class="pill">Lewati: ' + S.skips[S.turn] + 'x</span></div>';
      function setup() {
        S.ph = 'setup';
        api.view('<h2>Pemain</h2>' + UP.playersHTML(2, 12) + '<h3>Tingkat keseruan</h3><div class="seg">' + LV.map((l, i) => '<button class="' + (S.lv === i ? 'on' : '') + '" data-a="lv" data-i="' + i + '">' + l[1] + ' ' + l[0] + '</button>').join('') + '</div><button class="btn big" data-a="start">Mulai</button>', true);
      }
      function start() { S.p = UP.cleanNames(); S.turn = 0; S.skips = S.p.map(() => 0); S.used = { t: [], d: [] }; choose(); }
      function choose() {
        S.ph = 'choose'; save();
        api.view(pills() + '<div class="center"><span class="av big c' + (S.turn % 6) + '">' + (S.turn + 1) + '</span><h2>' + esc(S.p[S.turn]) + ', pilih!</h2></div><button class="btn big" data-a="t">Jujur</button><button class="btn pink big" data-a="d">Tantangan</button>');
      }
      function draw(kind) {
        const src = (kind === 't' ? T : D)[S.lv], used = S.used[kind], pool = src.filter(x => !used.includes(x));
        const q = UP.pick(pool.length ? pool : (S.used[kind] = [], src)); S.used[kind].push(q); S.cur = { kind, q, skipped: false }; UP.sfx('open'); show();
      }
      function show() {
        S.ph = 'card'; save(); const c = S.cur;
        api.view(pills() + '<div class="stage ' + (c.kind === 'd' ? 'pink' : '') + '"><div><p>' + esc(S.p[S.turn]) + '</p><h2>' + (c.kind === 't' ? 'Jujur' : 'Tantangan') + '</h2></div><div class="word" style="font-size:clamp(1.4rem,6.5vw,2rem)">' + esc(UP.w(c.q)) + '</div>' +
          (c.skipped ? '<div class="card" style="background:#fff;color:var(--ink)">' + esc(UP.w(PEN)) + '</div>' : '') + '</div><button class="btn big" data-a="done">Selesai, giliran berikutnya</button>' + (c.skipped ? '' : '<button class="btn ghost" data-a="skip">Menyerah (kena hukuman)</button>'));
      }
      api.on({
        ...api.pl(setup, 2, 12), lv(el) { S.lv = +el.dataset.i; setup(); }, start,
        t() { draw('t'); }, d() { draw('d'); },
        skip() { S.cur.skipped = true; S.skips[S.turn]++; UP.sfx('penalty'); show(); },
        done() { S.turn = (S.turn + 1) % S.p.length; choose(); }
      });
      if (S.ph === 'choose') choose(); else if (S.ph === 'card' && S.cur) show(); else setup();
    }
  });
})();
