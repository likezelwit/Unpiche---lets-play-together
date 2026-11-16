const fs=require('fs'),path=require('path'),{JSDOM}=require('jsdom');
const root=path.join(__dirname,'..');
let html=fs.readFileSync(root+'/index.html','utf8').replace(/<link[^>]*>/g,'').replace(/<script[^>]*src[^>]*><\/script>/g,'');
const errors=[];
function boot(){
  const dom=new JSDOM(html,{url:'http://localhost/',runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window; w.scrollTo=()=>{}; w.console.error=(...a)=>errors.push(a.join(' '));
  w.addEventListener('error',e=>errors.push('ERR '+e.message));
  let off=0; const real=w.Date.now; w.Date.now=()=>real.call(w.Date)+off; w.__bump=ms=>{off+=ms};
  for(const f of ['js/core.js','js/games/penyusup.js','js/games/tebak-kepala.js','js/games/bom-estafet.js','js/games/sebut-tiga.js','js/games/jujur-tantangan.js','js/games/tabu.js','js/app.js']) w.eval(fs.readFileSync(path.join(root,f),'utf8'));
  return w;
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const has=(w,a)=>!!w.document.querySelector('[data-a="'+a+'"]:not([disabled])');
const click=(w,a,i)=>{let el;if(i!=null){el=[...w.document.querySelectorAll('[data-a="'+a+'"]')].find(x=>x.getAttribute('data-i')==i||x.getAttribute('data-s')==i)}else{el=w.document.querySelector('[data-a="'+a+'"]')}if(!el)throw new Error('tombol tidak ada: '+a+(i!=null?' ['+i+']':''));el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const go=async(w,id)=>{if(id){try{w.localStorage.removeItem('up:s:'+id)}catch(e){}}w.location.hash='#/g/'+id;await sleep(30);const b=w.document.querySelector('[data-intro-go]');if(b){b.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));await sleep(5)}};
const txt=w=>w.document.getElementById('app').textContent.replace(/\s+/g,' ').slice(0,90);
(async()=>{
  let w=boot(); w.UP.route(); await sleep(20);
  console.log('Beranda: tile =',w.document.querySelectorAll('.tile').length);
  // bahasa
w.UP.setLang('both'); console.log('Dua bahasa ->',w.UP.w('Bakso|Meatballs'));
  w.UP.setLang('id');

  // Penyusup: layar keterangan, setup, kartu tarik, kursi acak, voting, poin
  w.location.hash='#/g/penyusup'; await sleep(30);
  console.log('Keterangan tampil:',!!w.document.querySelector('[data-intro-go]'),/maksimal 3/.test(w.document.body.textContent),/maksimal 30/.test(w.document.body.textContent));
  w.document.querySelector('[data-intro-go]').dispatchEvent(new w.MouseEvent('click',{bubbles:true})); await sleep(5);
  w.UP.names=['A','B','C','D','E'];w.UP.jset('up:names',w.UP.names);await go(w,'');await go(w,'penyusup');
  console.log('Setup:',/Pemainnya siapa aja/.test(txt(w)+w.document.body.textContent));
  click(w,'wcp'); click(w,'cd1'); click(w,'cds','60'); // sel via data-s
  click(w,'start'); n=0; let seatsOk=false;
  const drag=()=>{const cv=w.document.querySelector('[data-cover]');const ev=(t,y)=>{const e=new w.MouseEvent(t,{bubbles:true});Object.defineProperty(e,'clientY',{value:y});cv.dispatchEvent(e)};ev('pointerdown',500);ev('pointermove',100);ev('pointerup',100)};
  while(!has(w,'again')&&n++<300){
    if(w.document.querySelector('[data-cover]')){const b=w.document.querySelector('[data-a="nextrv"]');if(!b.hidden)throw new Error('tombol muncul sebelum kartu ditarik');drag();if(b.hidden)throw new Error('tombol tidak muncul setelah ditarik');click(w,'nextrv')}
    else if(has(w,'startround')){const seats=[...w.document.querySelectorAll('.seat .sn')].map(x=>+x.textContent);seatsOk=seats.every((v,i)=>v===i+1);click(w,'startround')}
    else if(has(w,'clued'))click(w,'clued');
    else if(has(w,'pick')){const t=[...w.document.querySelectorAll('[data-a="pick"]')];if(n%7===0){click(w,'skip')}else{t[0].click();click(w,'elim')}}
    else if(has(w,'cont'))click(w,'cont'); else if(has(w,'gno'))click(w,'gno'); else throw new Error('buntu: '+txt(w));
    await sleep(2);
  }
  console.log('Kursi bernomor 1..n:',seatsOk,'| Penyusup selesai:',txt(w),'| ada poin:',!!w.document.querySelector('.score .pt'));
  const tot1=w.document.querySelectorAll('.score .s b').length;
  click(w,'again'); console.log('Lanjut main langsung ke bagi kata:',!!w.document.querySelector('[data-cover]'));
  // hitung mundur habis -> giliran otomatis lanjut
  for(let i=0;i<5;i++){drag();click(w,'nextrv')} click(w,'startround'); const t0=txt(w);w.__bump(61000);await sleep(400);console.log('Timer habis -> pemain berikutnya:',txt(w)!==t0);
  // BUG FIX verifikasi: hitung mundur VOTING habis -> dianggap skip (lanjut ronde otomatis)
  for(let i=0;i<8 && !has(w,'pick') && !has(w,'again');i++){ if(has(w,'clued'))click(w,'clued'); await sleep(2); }
  if(has(w,'pick')){ const v0=txt(w); w.__bump(61000); await sleep(450); console.log('Voting timer habis -> skip otomatis:', txt(w)!==v0 && !/Ruang voting/.test(w.document.body.textContent)); }
  // jumlah peran bebas, warga minimal 2
  w.UP.names=['A','B','C'];w.UP.jset('up:names',w.UP.names);await go(w,'');await go(w,'penyusup');
  console.log('3 pemain: penyusup+MrWhite tidak melebihi 1:',!w.document.querySelector('[data-a="ucp"]:not([disabled])'),!w.document.querySelector('[data-a="wcp"]:not([disabled])'));
  click(w,'ucm'); console.log('Penyusup boleh 0:',!w.document.querySelector('[data-a="ucm"]:not([disabled])'),'| Mulai nonaktif bila 0 & 0:',!!w.document.querySelector('[data-a="start"][disabled]'));
  click(w,'wcp'); console.log('Mr. White saja (tanpa penyusup):',has(w,'start')); click(w,'start'); console.log('Mulai:',!!w.document.querySelector('[data-cover]'));
  w.UP.names=Array.from({length:30},(_,i)=>'P'+(i+1));w.UP.jset('up:names',w.UP.names);await go(w,'');await go(w,'penyusup');
  for(let i=0;i<40;i++){const e=w.document.querySelector('[data-a="ucp"]:not([disabled])');if(!e)break;e.click()}
  console.log('30 pemain, penyusup bisa sampai 28 (warga sisa 2):',/28/.test(w.document.querySelector('.stepper b').textContent+[...w.document.querySelectorAll('.stepper b')].map(x=>x.textContent).join(' ')),'| tambah pemain nonaktif di 30:',!w.document.querySelector('[data-a="padd"]:not([disabled])'));
  w.UP.names=['A','B','C','D'];w.UP.jset('up:names',w.UP.names);
  // game lain juga punya layar keterangan
  w.location.hash='#/g/tabu'; await sleep(30); console.log('Keterangan game lain:',!!w.document.querySelector('[data-intro-go]'));

  // Tebak Kepala
  await go(w,'tebak-kepala'); click(w,'cat','makanan'); click(w,'dur','30'); click(w,'padd'); click(w,'start'); click(w,'go');
  await sleep(3800); console.log('Tebak main:',has(w,'ok')); click(w,'ok');click(w,'sk');click(w,'ok'); w.__bump(31000); await sleep(400);
  console.log('Hasil:',txt(w)); n=0; while(!has(w,'again')&&n++<20){ if(has(w,'nextturn'))click(w,'nextturn'); else if(has(w,'go')){click(w,'go');await sleep(3800);w.__bump(31000);await sleep(400)} else throw new Error('buntu '+txt(w)); }
  console.log('Tebak selesai:',txt(w));
  // lanjut dari beranda (resume)
await go(w,'tebak-kepala'); click(w,'again'); click(w,'start'); await go(w,''); console.log('Tidak ada badge:',!w.document.querySelector('.badge'));

  // Bom Estafet
  await go(w,'bom-estafet'); click(w,'start'); click(w,'light'); click(w,'pass'); click(w,'pass'); w.__bump(90000); await sleep(300);
  console.log('Bom:',txt(w)); click(w,'again'); click(w,'light'); w.__bump(90000); await sleep(300); click(w,'score'); console.log('Skor:',txt(w));
  // Sebut 3
  await go(w,'sebut-tiga'); click(w,'tg','3'); click(w,'start'); n=0; while(!has(w,'again')&&n++<60){ if(has(w,'run')){click(w,'run');click(w,'yes')} else throw new Error('buntu '+txt(w)); }
  console.log('Sebut3:',txt(w));
  await go(w,'sebut-tiga'); click(w,'again'); click(w,'start'); click(w,'run'); w.__bump(11000); await sleep(300); console.log('Timeout -> lanjut:',has(w,'run'));
  // Jujur
  await go(w,'jujur-tantangan'); click(w,'lv','2'); click(w,'start'); click(w,'t'); click(w,'done'); click(w,'d'); click(w,'skip'); console.log('Skip:',/Hukuman/.test(w.document.body.textContent)); click(w,'done'); console.log('Giliran:',txt(w));
  // Tabu
  await go(w,'tabu'); click(w,'rd','2'); click(w,'start'); n=0; while(!has(w,'again')&&n++<20){ if(has(w,'go')){click(w,'go');click(w,'ok');click(w,'ok');click(w,'bad');click(w,'sk');w.__bump(61000);await sleep(400)} else if(has(w,'next'))click(w,'next'); else throw new Error('buntu '+txt(w)); }
  console.log('Tabu:',txt(w));
  // navigasi: kembali ke home tidak merusak game lain
  await go(w,''); console.log('Kembali ke beranda:',w.document.querySelectorAll('.tile').length,'tile');
  console.log('ERRORS:',errors.length?errors:'tidak ada'); process.exit(0);
})().catch(e=>{console.error('GAGAL',e.message,errors);process.exit(1)});
