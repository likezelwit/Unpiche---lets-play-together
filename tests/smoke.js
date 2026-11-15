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
const click=(w,a,i)=>{const el=w.document.querySelector('[data-a="'+a+'"]'+(i!=null?'[data-i="'+i+'"]':''));if(!el)throw new Error('tombol tidak ada: '+a);el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}))};
const go=async(w,id)=>{w.location.hash='#/g/'+id;await sleep(30)};
const txt=w=>w.document.getElementById('app').textContent.replace(/\s+/g,' ').slice(0,90);
(async()=>{
  let w=boot(); w.UP.route(); await sleep(20);
  console.log('Beranda: tile =',w.document.querySelectorAll('.tile').length);
  // bahasa
  w.document.querySelector('[data-lang="both"]').click(); console.log('Dua bahasa ->',w.UP.w('Bakso|Meatballs'));
  w.document.querySelector('[data-lang="id"]').click();

  // Penyusup (5 pemain + Mr White)
  await go(w,'penyusup'); w.UP.names=['A','B','C','D','E'];w.UP.jset('up:names',w.UP.names);await go(w,'');await go(w,'penyusup');
  click(w,'mw'); click(w,'start'); let n=0;
  while(!has(w,'again')&&n++<200){
    if(has(w,'show'))click(w,'show'); else if(has(w,'next'))click(w,'next'); else if(has(w,'tovote'))click(w,'tovote');
    else if(has(w,'vp')){const rows=[...w.document.querySelectorAll('[data-a="vp"]')];rows[0].click();click(w,'elim')}
    else if(has(w,'cont'))click(w,'cont'); else if(has(w,'gno'))click(w,'gno'); else throw new Error('buntu: '+txt(w));
    await sleep(2);
  }
  console.log('Penyusup selesai:',txt(w));
  // tie test
  click(w,'again'); click(w,'start'); for(let i=0;i<5;i++){click(w,'show');click(w,'next')} click(w,'tovote');
  const vps=[...w.document.querySelectorAll('[data-a="vp"]')]; vps[0].click(); vps[1].click(); click(w,'elim'); console.log('Seri ditolak:',/Seri/.test(w.document.body.textContent), has(w,'elim'));

  // Tebak Kepala
  await go(w,'tebak-kepala'); click(w,'cat','makanan'); click(w,'dur','30'); click(w,'padd'); click(w,'start'); click(w,'go');
  await sleep(3800); console.log('Tebak main:',has(w,'ok')); click(w,'ok');click(w,'sk');click(w,'ok'); w.__bump(31000); await sleep(400);
  console.log('Hasil:',txt(w)); n=0; while(!has(w,'again')&&n++<20){ if(has(w,'nextturn'))click(w,'nextturn'); else if(has(w,'go')){click(w,'go');await sleep(3800);w.__bump(31000);await sleep(400)} else throw new Error('buntu '+txt(w)); }
  console.log('Tebak selesai:',txt(w));
  // lanjut dari beranda (resume)
  await go(w,'tebak-kepala'); click(w,'again'); click(w,'start'); await go(w,''); console.log('Badge Lanjutkan:',!!w.document.querySelector('.badge'));
  await go(w,'tebak-kepala'); console.log('Resume:',txt(w));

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
