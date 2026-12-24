/* The question bank has no pictures for some quantum questions ("the pattern shown", "in the table").
   This reads them from the game (quantumchemistry) and saves tools/quantum-figs-1a.json {id: html}. Read only for the game.
   Run: node tools/quantum-figs.js   (needs Playwright in github/node_modules) */
const {chromium}=require('../../node_modules/playwright'),fs=require('fs'),path=require('path'),R=path.join(__dirname,'../..'),REN=require('./renamed-ids.json');
const WANT=/pictured|Four light waves|pattern shown|overlap as shown|levels below|Which curve describes|energies in the table|removal is in the table|data in the table|schematic graph shows/;
(async()=>{const arr=JSON.parse(fs.readFileSync(R+'/questionbank/bank/quantum.json')),b=await chromium.launch(),p=await b.newPage();
 await p.route('**/*',r=>/^(file|data):/.test(r.request().url())?r.continue():r.abort());
 await p.goto('file://'+encodeURI(R)+'/quantumchemistry/index.html?preview=1&mute=1');await p.waitForTimeout(1200);
 const B=await p.evaluate(()=>JSON.parse(JSON.stringify(bank)));await b.close();
 const key=s=>String(s).replace(/<[^>]*>/g,'').replace(/[⁰¹²³⁴-⁹]/g,c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).replace(/\W/g,'');
 const plain=s=>String(s).replace(/<[^>]*>/g,'').slice(0,60),out={};
 for(const q of arr){if(!WANT.test(q.prompt))continue;const g=B[q.from.index];if(plain(g.q)!==plain(q.prompt)||key(g.why)!==key(q.explain))throw Error('game and bank differ: '+q.id);
  const id=REN[q.id]||q.id; // the id the worksheets use
  if(/<table/.test(g.data||''))out[id]={html:g.data.replace(/ class="ie-table"/,'')};
  else if(g.hwVisual)out[id]={svg:g.hwVisual.svg};
  else if(g.visualKind)out[id]={kind:g.visualKind,loops:g.loops,ie:g.ieValues};
  else throw Error('no picture for '+q.id)}
 fs.writeFileSync(__dirname+'/quantum-figs-1a.json',JSON.stringify(out));console.log(Object.keys(out).length,'pictures')})();
