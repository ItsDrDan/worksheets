/* Builds data.js from ../questionbank (questions) and ../finalexam (figure drawing code).
   Run: node tools/build-data.js        Never edit data.js or the files in data/ by hand.
   data.js = chapters and topics for each course; data/3A-1.js, data/1A-1.js and so on = the questions, loaded only when that chapter is picked.
   Every topic lists the kinds of questions in it. Version B takes its question from the same kind as version A. */
const fs=require('fs'),path=require('path'),vm=require('vm'),R=path.join(__dirname,'..','..');
const all=[];for(const f of fs.readdirSync(R+'/questionbank/bank'))all.push(...JSON.parse(fs.readFileSync(R+'/questionbank/bank/'+f)));
/* a bank id changes when the answer's wording changes. {new id: id the worksheets already use}, so the topic lists and saved links keep working */
const REN=JSON.parse(fs.readFileSync(__dirname+'/renamed-ids.json'));for(const q of all)if(REN[q.id])q.id=REN[q.id];
const FXS={'3A':JSON.parse(fs.readFileSync(__dirname+'/exam-topics.json')),'1A':JSON.parse(fs.readFileSync(__dirname+'/exam-topics-1a.json'))}; // Final Boss questions sorted by hand
/* figures: take the functions from Final Boss so there is only one copy of the drawing code */
const src=fs.readFileSync(R+'/finalexam/index.html','utf8').split('\n'),grab=n=>{const a=src.findIndex(l=>l.startsWith('function '+n+'(')||l.startsWith('const '+n+'='));if(a<0)throw Error('no '+n);let s=src[a],i=a;for(;;){try{new vm.Script(s);return s}catch(e){s+='\n'+src[++i];if(i-a>300)throw Error('parse '+n)}}};
// Pictures have to read on a black and white copier.
/* CHEM 1A: change wording and drawings made for the game screens into paper ones */
/* pictures the bank leaves out (tools/quantum-figs.js reads them from the game), redrawn for black and white paper */
const QF=JSON.parse(fs.readFileSync(__dirname+'/quantum-figs-1a.json'));
const wave=(x,y,w,n,a,f=1)=>{let d='';for(let i=0;i<=n*24;i++)d+=(i?'L':'M')+(x+w*i/(n*24)).toFixed(1)+' '+(y-f*a*Math.sin(2*Math.PI*i/24)).toFixed(1);return d};
const ink=(w,h,b,l)=>`<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${l}" font-family="Helvetica,Arial,sans-serif" font-size="13" fill="#222">${b}</svg>`;
function qfig(q,o){const z=QF[q.id];if(!z)return;
 const P=(d,x='')=>`<path d="${d}" fill="none" stroke="#222" stroke-width="1.8" ${x}/>`,T=(x,y,t,k='middle')=>`<text x="${x}" y="${y}" text-anchor="${k}">${t}</text>`;
 if(z.html){o.f=z.html.replace(/<small>[\s\S]*?<\/small>/,'').replace('<table>','<table class="iet"><caption>Ionization energies (kJ/mol)</caption>');return}
 if(z.kind==='standing'){const n=z.loops;o.f=ink(300,70,P(wave(20,35,260,n/2,24))+P(wave(20,35,260,n/2,24,-1),'stroke-dasharray="4 3"')+'<circle cx="20" cy="35" r="4"/><circle cx="280" cy="35" r="4"/>','Standing wave on a string fixed at both ends');return}
 if(/structive/.test(z.kind)){const d=z.kind==='destructive';o.f=ink(320,86,P(wave(10,43,300,3,d?26:26))+P(wave(10,43,300,3,d?26:26,d?-1:1).replace(/ ([\d.]+)(?=L|$)/g,(m,y)=>' '+(d?y:(+y+4).toFixed(1))),'stroke-dasharray="5 3"'),'Two overlapping waves, one solid and one dashed');return}
 if(z.kind==='ionization-graph'){const m=Math.max(...z.ie);o.f=ink(300,150,z.ie.map((v,i)=>{const h=100*v/m;return `<rect x="${52+i*48}" y="${120-h}" width="28" height="${h}" fill="#bbb" stroke="#222"/>`+T(66+i*48,137,'IE<tspan dy="3" font-size="9">'+(i+1)+'</tspan>')}).join('')+P('M40 14V120H290')+`<text transform="translate(26 118) rotate(-90)" font-size="11">Energy (relative)</text>`,'Bar graph of successive ionization energies');return}
 const s=z.svg;
 if(/Waves A/.test(s)){const n=[...s.matchAll(/<path d="(M100[^"]*)/g)].map(m=>{const y=[...m[1].matchAll(/[ML][\d.]+ ([\d.]+)/g)].map(a=>+a[1]-+m[1].match(/ ([\d.]+)/)[1]);let c=0;for(let j=1;j<y.length-1;j++)if(y[j]*y[j+1]<0||Math.abs(y[j])<.01)c++;return Math.round((c+1)/2)});
  const want=/highest energy/.test(o.p)?Math.max(...n):Math.min(...n);if(n.length!==4||'ABCD'[n.indexOf(want)]!==q.answer)bad.push(q.id+' waves do not match the answer');
  o.f=ink(340,176,n.map((k,i)=>T(10,28+i*42,'ABCD'[i])+P(wave(28,24+i*42,300,k,13))).join(''),'Waves A to D drawn over the same distance');return}
 if(/Three allowed/.test(s)){const y=[...s.matchAll(/M165 ([\d.]+)H/g)].map(m=>+m[1]*.5);if((y[1]-y[2]<y[0]-y[1]?'III → II':'II → I')!==q.answer)bad.push(q.id+' levels do not match the answer');
  o.f=ink(230,140,P('M20 132V10M15 18L20 9L25 18')+`<text transform="translate(12 92) rotate(-90)" font-size="11">Energy</text>`+y.map((v,i)=>P(`M45 ${v}H190`)+T(198,v+4,['I','II','III'][i],'start')).join(''),'Three energy levels');return}
 if(/Orbital energy/.test(s)){const g=[...s.matchAll(/<text[^>]*>(\d[spd])<\/text>((?:<g>[\s\S]*?<\/g>)+)/g)].map(m=>[m[1],[...m[2].matchAll(/<g>[\s\S]*?<\/g>/g)].map(b=>(b[0].match(/>([↑↓]*)<\/text>/)||[,''])[1])]);if(!g.length)bad.push(q.id+' orbital boxes');
  o.f=`<div class="obs">${g.map(([n,b])=>`<span class="ob"><span class="obx">${b.map(x=>`<i>${x}</i>`).join('')}</span><b>${n}</b></span>`).join('')}</div>`;
  const e=g.reduce((a,x)=>a+x[1].join('').length,0);o.p=o.p.replace(/Classify the pictured (\w+) arrangement\. [\s\S]*/,(m,el)=>`A student fills the orbitals of a neutral ${el} atom as shown. Classify this arrangement. (Forbidden means that it breaks the Pauli exclusion principle.)`);
  const zed={B:5,C:6,N:7,O:8,F:9,Ne:10,Cr:24,Cu:29}[(o.p.match(/neutral (\w+) atom/)||[])[1]];if(zed!==e)bad.push(q.id+' has '+e+' electrons');return}
 bad.push(q.id+' picture not used')}
/* second fixes for paper: whole answers, realistic thermometer readings, wording */
function whole1A(q,o){qfig(q,o);o.p=o.p.replace(/the highlighted (double|triple|single)? ?bond/g,(m,w)=>'the shaded '+(w?w+' ':'')+'bond');o.p=o.p.replace(/reaction\.\s*((?:<[^>]+>)*)Target:/,(m,g)=>'reaction.<br>'+g+'Target:');
 if(/\(1\)[\s\S]*\(2\)/.test(o.p)&&!o.c){const t=/molar photon energy/.test(o.p)?/= ([\d.]+) kJ\/mol/:/vmax = √[^=]*= ([\d.]+ × 10<sup>\d+<\/sup> m\/s)/,m=o.x.match(t);if(!m)bad.push(q.id+' second answer');else{const r=v=>(+v).toPrecision(3);
   o.a='(1) '+o.a.replace(/^[\d.]+/,r)+'; (2) '+(/kJ/.test(t)?r(m[1])+' kJ/mol':m[1].replace(/^[\d.]+/,r));o.l=/kJ/.test(t)?['(1)','(2)']:['(1)','(2)'];o.u=''}}
 if(/spectrum reference/.test(o.p)){const m=o.x.match(/in the (.*?) region/);o.p=o.p.replace('then use the spectrum reference to identify its electromagnetic region','then name its region of the electromagnetic spectrum');o.x=o.x.replace('Gamma rays region','gamma ray region').replace(/the (Ultraviolet|Visible|Infrared|Microwave|Radio) region/,(z,w)=>'the '+w.toLowerCase()+' region');if(m)o.a+=', '+m[1].toLowerCase().replace('x-ray','X-ray').replace('gamma rays','gamma ray');o.l=['Value','Region'];o.u=''}
 if(/common final temperature is \d+\.\d{3,}/.test(o.p)){const t=o.p.replace(/<[^>]*>/g,''),f=(re)=>+(t.match(re)||[,NaN])[1],Tf=+f(/final temperature is ([\d.]+)/).toFixed(2),m=f(/A ([\d.]+) g/),mw=f(/placed in ([\d.]+) g water/),tw=f(/water initially at ([\d.]+)/),q1=mw*4.184*(Tf-tw);
   let v,u;if(/unknown metal/.test(t)){const ti=f(/sample at ([\d.]+) °C/);v=q1/(m*(ti-Tf));u=' J/(g·°C)'}else{v=Tf+q1/(m*f(/c\(metal\) = ([\d.]+)/));u=' °C'}
   if(!(Math.abs(v/+q.answer-1)<.012))bad.push(q.id+' calorimetry '+v+' '+q.answer);
   /* sig figs from the temperatures printed here (two decimal places), not from the bank's rounded ones */
   const dT=(Tf-tw).toFixed(2),sf=Math.min(3,dT.replace('.','').replace(/^0+/,'').length),dm=Math.abs(v-Tf),dms=dm.toPrecision(sf);
   const old=o.a.replace(/ .*/,''),neu=u===' °C'?v.toFixed(Math.min(2,Math.max(0,sf-1-Math.floor(Math.log10(dm))))):v.toPrecision(sf);o.a=neu+u;const f1=x=>x.toFixed(1),f2=x=>x.toFixed(2),long=t.match(/final temperature is (\d+\.\d+)/)[1];
   o.p=o.p.split(long).join(f2(Tf)).replace(/A ([\d.]+) g/,(z,a)=>'A '+f1(+a)+' g').replace(/placed in ([\d.]+) g/,(z,a)=>'placed in '+f1(+a)+' g').replace(/(sample at|initially at) ([\d.]+) °C/g,(z,a,b)=>a+' '+f2(+b)+' °C');
   o.x=o.x.replace(/[\d.]+ × 4\.184 × \([^)]*\) = [\d.]+ J/,`${f1(mw)} × 4.184 × (${f2(Tf)} − ${f2(tw)}) = ${(+q1.toPrecision(3)).toLocaleString('en-US')} J`);o.x=o.x.replace(/= [\d.]+(?=(?: °C| J\/\(g·°C\))(?:<[^>]*>|\s)*(?:Sig figs|$))/g,'= '+neu).replace(/(Final answer:(?:<[^>]*>|\s)*)[\d.]+/,'$1'+neu)
    .replace(/temperature change is [\d.]+ °C, so this heat is good to \d sig figs?/,`temperature change is ${dT} °C, so this heat is good to ${sf} sig figs`).replace(/water warms by [\d.]+ °C, which has \d\. The answer has \d/,`water warms by ${dT} °C, which has ${sf} sig figs. The answer has ${sf}`)
    .replace(/water warms by [\d.]+ °C \(\d sig figs?\), so the metal cools by [\d.]+ °C/,`water warms by ${dT} °C (${sf} sig figs), so the metal cools by ${dms} °C`)}
 for(const k of['p','x','h'])if(o[k])o[k]=o[k].replace(/The reaction below has Determine ΔH from the formation table after balancing\./,'Balance the equation below. Then find ΔH from the table.').replace(/\bEphoton\b/g,'E<sub>photon</sub>').replace(/KEmax\b/g,'KE<sub>max</sub>').replace(/\bvmax\b/g,'v<sub>max</sub>').replace(/KE<sub>max<\/sub>\/me\)/g,'KE<sub>max</sub>/m<sub>e</sub>)').replace(/hνNA/g,'hνN<sub>A</sub>').replace(/\bq(hot|cold)\b/g,'q<sub>$1</sub>').replace(/T<sub>([if])<\/sub>,metal/g,'T<sub>$1,metal</sub>').replace(/ Use the nonrelativistic model\./,'').replace('The first 1 electron is valence electron;','Only the first electron is a valence electron;');
 if(q.id.endsWith('ed53dfdc')){o.a='4.18 J/(g·°C)';o.x=o.x.replace(/= 4 (?=J)/g,'= 4.18 ').replace(/= 4(<\/b>| <)/g,'= 4.18$1')}
}
const SKIP1A=/-(3b1a7712|3e8197cd|8d50b9ac|44ef0906)$/;/* labels give the answer away; rounding that adds a zero; not settled by the forces shown */
function paper1A(q,o){
 const all=(re,t)=>{for(const f of['p','x','h'])if(typeof o[f]==='string')o[f]=o[f].replace(re,t)};
 all(/ from the Green Sheet/g,' from your ion list');all(/ on the green sheet/g,' by the solubility rules');all(/Yellow-sheet check:/g,'Electronegativity check:');all(/ \(Yellow Sheet\)/g,'');all(/on the Yellow Sheet/g,'on your reference sheet');
 all(/then type its/g,'then write its');all(/Enter (IE|the factor)/g,(m,a)=>'Give '+a);all(/It is a Greek letter\. No µ key\? Type u\./g,'It is a Greek letter.');all(/Start from the neutral diagram above:/g,'Start from the neutral diagram:');all(/ ?Plan: Flip and scale the cards[^.]*\./g,'');
 all(/([σπ\d])((?:<\/[^>]+>)*) \.(?=\s|<|$)/g,'$1$2.');
 if(/shape:angle/.test(q.skill+' '+(o.k||''))||/^(?:[A-Z][a-z]? ){2,}\d/.test(o.x||''))o.x=(o.x||'').replace(/^(?:[A-Z][a-z]? ){2,}[\d.<~≈ ]+° (?=[A-Z])/,'');
 /* significant figures: the generators drop a last zero from the given values, and the quantum answers show an extra digit */
 if(/^thermochemistry\.(heat-work|calorimetry)$/.test(q.skill)&&!q.choices)o.p=o.p.replace(/(?<![\d.])(\d+(?:\.\d)?)(?= (?:kJ|L|°C|mL)(?![·\w]))/g,(m,v)=>{const n=v.replace('.','').replace(/^0+/,'').length;
   if(q.skill.endsWith('heat-work'))return(+v).toFixed(2);if(n>=3)return v;return/warms|ΔT|capacity|mL|constant/.test(o.p)&&!/initially $/.test(o.p.slice(0,o.p.indexOf(v)))?(+v).toPrecision(3):v});
 if(q.skill==='thermochemistry.heat-work'&&!q.choices){const f2=v=>v.toFixed(2).replace('-','−'),g=[...o.p.replace(/<[^>]*>/g,'').replace(/−/g,'-').matchAll(/(-?\d+\.\d\d) kJ/g)].map(m=>+m[1]),t=o.p,A=+q.answer;
  if(/ΔH = ΔU/.test(t)){o.a=f2(A)+' kJ';o.x=o.x.replace(/[−\d.]+ \+ \(([−\d.]+)\) = [−\d.]+ kJ/,(m,w)=>f2(g[0])+' + ('+w+') = '+f2(A)+' kJ')}
  else if(/heat|of work|Find q/.test(t)&&!/constant external/.test(t)){const rel=/releases/.test(t)?-1:1,does=/does/.test(t)?-1:1;let U,Q,w;if(/Find q/.test(t)){U=g[0];w=does*g[1];Q=A}else if(/Find w/.test(t)){U=g[0];Q=rel*g[1];w=A}else{Q=rel*g[0];w=does*g[1];U=A}
   if(Math.abs(Q+w-U)>.006)throw Error('first law '+o.p);o.a=f2(A)+' kJ';o.x=o.x.replace(/ΔU = \([^)]*\) \+ \([^)]*\) = [−\d.]+ kJ/,'ΔU = ('+f2(Q)+') + ('+f2(w)+') = '+f2(U)+' kJ')}}
 if(!q.choices&&o.a&&/^(quantum\.|thermochemistry\.(reaction-enthalpy|advanced-challenge)$)/.test(q.skill)&&isFinite(+q.answer)&&q.unit){const t=o.p.replace(/<table[\s\S]*?<\/table>/g,'').replace(/<sup>[^<]*<\/sup>/g,'').replace(/<[^>]*>/g,'').replace(/ × 10/g,'').replace(/multiply every coefficient by [\d.]+/,''),n=(t.match(/(?<![\w.])\d+\.\d*|(?<![\w.])\d{3,}(?= (?:nm|pm|g|kg|m)\b)/g)||[]).map(z=>z.replace('.','').replace(/^0+/,'').length),k=n.length?Math.min(...n):0,shown=(o.a.replace(/<sup>.*|×.*/g,'').match(/[\d.]+/)||[''])[0].replace('.','').replace(/^0+/,'').length;
  if(k>=2&&shown>k){const old=o.a.replace(/ (?:<[^>]*>)*[^\d×<].*$/,''),neu=fix(num(+q.answer,k))[0];if(neu!==old){o.a=o.a.replace(old,neu);const i=(o.x||'').lastIndexOf(old);if(i>=0)o.x=o.x.slice(0,i)+neu+o.x.slice(i+old.length)}}}
 /* one sub-question, asked as a full sentence */
 o.p=o.p.replace(/ How many atoms are bonded to it, and how many lone pairs does it have\?<\/div>\s*<p><b>(Bonded atoms|Lone pairs)\?<\/b><\/p>/i,(m,w)=>(/lone/i.test(w)?' How many lone pairs does it have?':' How many atoms are bonded to it?')+'</div>').replace(/How many hydrogen bonds per molecule will the box show\?/,'How many hydrogen bonds can it form with other methane molecules?');
 if(q.skill==='reactions.neutralization'&&/^(Predict|<)/.test(o.p)&&/H<sub>[23]<\/sub>(PO|SO|CO|S)/.test(o.p)&&!/complete/i.test(o.p))o.p=o.p.replace('Predict the products, then balance.','Predict the products of complete neutralization, then balance.');
 o.p=o.p.replace(/Count the σ and π bonds in (.*?)\.<\/div>\s*<p><b>([σπ]) bonds\?<\/b><\/p>/,'How many $2 bonds are in $1?</div>')
  .replace(/In (.{1,60}?), the (.{1,20}?) bonds are all equivalent\. Find their average bond order\.<\/div>\s*<p><b>(Total bonds|Number of|Average)[^<]*<\/b><\/p>/,(m,f,b,w)=>'In '+f+', the '+b+' bonds are all equivalent. '+(w==='Total bonds'?'How many bonds are in the '+b+' positions in one resonance structure? (A double bond counts as 2.)':w==='Number of'?'How many '+b+' positions share those bonds?':'What is their average bond order?')+'</div>')
  .replace(/<div><p[^>]*>Use MO theory for .*?Draw the MO diagram\.<\/p><\/div><div>Find the bond order and the number of unpaired electrons in (.*?)\.<\/div>\s*<p><b>([^<]*)\?<\/b><\/p>/,(m,f,w)=>'<div>Draw the valence MO diagram for <b>'+f+'</b>. '+(/order/i.test(w)?'What is its bond order?':/unpaired/i.test(w)?'How many unpaired electrons does it have?':w+'?')+'</div>')
  .replace(/<div><p[^>]*>Draw the Lewis structures on paper, then count\.<\/p><\/div><div>(How many[\s\S]*?)<\/div>\s*<p><b>How many\?<\/b><\/p>/,'<div>$1<br>Draw each Lewis structure first, then count.</div>')
  .replace(/(Include the sign\.)<\/div>\s*<p><b>ΔH \(kJ\)\?<\/b><\/p>/,'$1</div>').replace(/Determine geometry about (\w+), then explain bonding and molecular polarity\./,'Work from the electron groups around $1.');
 if(q.skill==='chem1bready.mo-theory'){const ion=/[A-Z][a-z]?(?:<sub>2<\/sub>)?<sup>[^<]*[+−]<\/sup>/.test(o.p.split('molecular orbital')[0]);if(!ion)o.p=o.p.replace(/ ?Fill neutral atoms first; adjust the combined electron total for the molecular ion charge\./,'');else o.p=o.p.replace(/Fill neutral atoms first; adjust[^.]*\./,'Count the electrons of both neutral atoms, then adjust for the charge.');
  for(const f of['p','x','h'])if(o[f])o[f]=o[f].split(/(<[^>]*>)/).map((z,i)=>i%2?z:z.replace(/([σπ]\*?)(\d[sp])/g,'$1<sub>$2</sub>')).join('')}
 /* a bond marked in pale pink: thick black dashes on gray print in black and white */
 o.p=o.p.replace(/stroke="#ffd6df"/g,'stroke="#c9c9c9"').replace(/stroke="#d9577f"/g,'stroke="#000"').replace(/Which( overlap makes| describes) the highlighted/,'Which$1 the shaded');
 /* crop tall empty drawings to what is in them */
 o.p=o.p.replace(/<svg viewBox="0 -40 440 360"([^>]*)>([\s\S]*?)<\/svg>/g,(m,a,b)=>{const X=[],Y=[];b.replace(/(?:cx|x1|x2|\bx)="([-\d.]+)"/g,(z,v)=>X.push(+v)).replace(/(?:cy|y1|y2|\by)="([-\d.]+)"/g,(z,v)=>Y.push(+v));if(!X.length)return m;const x=Math.min(...X)-26,y=Math.min(...Y)-22,w=Math.max(...X)-x+26,h=Math.max(...Y)-y+22;return'<svg viewBox="'+[x,y,w,h].map(v=>v.toFixed(0)).join(' ')+'" style="width:'+Math.round(w*.8)+'px;max-width:100%;height:auto;display:block;margin:0 auto"'+a+'>'+b+'</svg>'});
 if(q.skill.startsWith('thermochemistry.')&&typeof o.a==='string'&&/^[−\d]+0 /.test(o.a)){const m=(o.x||'').match(/Final answer:(?:<[^>]*>|\s)*(−?[\d.]+ × 10<sup>[^<]*<\/sup>)/);if(m)o.a=o.a.replace(/^[−\d]+/,m[1])} /* 1.0 × 10² J, not 100 J */
 if(o.a==='CCaO<sub>3</sub>'){o.a='CaCO<sub>3</sub>';all(/CCaO<sub>3<\/sub>/g,'CaCO<sub>3</sub>')}
}
function gray(o){
 if(/pbox/.test(o.p)){const names=[...o.p.slice(o.p.indexOf('legend')).matchAll(/<span>(.*?)<\/span>/g)].map(m=>m[1]),col=[],n=[];
  const L={'N<sub>2</sub>':'N','O<sub>2</sub>':'O'};
  o.p=o.p.replace(/<circle cx="([\d.]+)" cy="([\d.]+)" r="9" fill="(#\w+)"([^>]*)\/>/g,(m,x,y,c,rest)=>{let k=col.indexOf(c);if(k<0)k=col.push(c)-1;n[k]=(n[k]||0)+1;const l=L[names[k]]||names[k];
   return `<circle cx="${x}" cy="${y}" r="11" fill="#fff"${rest}/><text x="${x}" y="${+y+4}" text-anchor="middle" font-size="11" font-weight="700" font-family="Helvetica,Arial,sans-serif" fill="#222">${l}</text>`});
  o.p=o.p.replace('Each dot is one gas particle.','Each circle is one gas particle.').replace(/<div class="legend"[\s\S]*?<\/div>/,`<div>${names.filter(x=>L[x]).map(x=>`${L[x]} = ${x}`).join(', ')}</div>`);
  const P=+text(o.p).match(/total pressure is ([\d.]+)/)[1],ask=text(o.p).match(/partial pressure of (\w+)\?/)[1],k=names.findIndex(x=>text(x)===ask),v=P*n[k]/n.reduce((a,b)=>a+b);
  if(!(Math.abs(v/parseFloat(o.a)-1)<.01))bad.push(o.i+' particle count does not match the answer')}
 if(!o.f&&!/<svg/.test(o.p))return;
 if(o.f){o.f=o.f.replace(/(stroke="hsl\([\d.]+ 90%) 50%/g,'$1 78%');
  // two kinds of + or - in one box: make the second kind white
  const key=[...o.f.matchAll(/fill="(#\w+)"[^>]*\/><text[^>]*>([+−])<\/text>/g)],by={};key.forEach(m=>(by[m[2]]=by[m[2]]||new Set()).add(m[1]));
  if(/\bneut:exam|\bnet:exam/.test(o.k))for(const s in by)[...by[s]].slice(1).forEach(c=>{o.f=o.f.split(`fill="${c}"`).join('fill="#fff"')});}
 if(/Phase diagram of water/.test(o.p))o.p=o.p.replace(/<text[^>]*>(?:<tspan[^>]*>)?(?:SUPER-?|CRITICAL)[\s\S]*?<\/text>/g,'');
}
const box=vm.createContext({});vm.runInContext(['FS','svgSub','svgT','PCOL','niceTicks','seedRand','fTable','fPlot','molParticle','boxPlace','fParticles','fScale','fTargets','fPtGrid','fOrbitals','fSpectrum','esc','rxLab','MOLU','molSVG','skelSVG','attrEsc','molDesc','arrowDesc','fMO','fMODiag','fEnergy','fVSEPR','fHybrid','fLattice'].map(grab).join('\n').replace(/^const /gm,'var ')+'\nvar draw=f=>({table:fTable,plot:fPlot,particles:fParticles,cylinder:fScale,buret:fScale,ruler:fScale,balance:fScale,targets:fTargets,ptgrid:fPtGrid,orbitals:fOrbitals,spectrum:fSpectrum,mo:fMO,modiag:fMODiag,energy:fEnergy,vsepr:fVSEPR,hybrid:fHybrid,lattice:fLattice,eq:f=>`<div class="eqn">${f.text}</div>`})[f.type](f);',box);
/* a figure may use another helper from Final Boss: fetch it the first time it is missing */
const dig=f=>{for(let i=0;i<60;i++)try{return f()}catch(e){const m=/^(\w+) is not defined/.exec(e.message);if(!m)throw e;vm.runInContext(grab(m[1]).replace(/^const /gm,'var '),box)}};
const L={'#3b82b4':'B','#e0675a':'R'};
const tint=c=>/^#[0-9a-f]{6}$/i.test(c)?'#'+[1,3,5].map(i=>Math.round(255-(255-parseInt(c.slice(i,i+2),16))*.5).toString(16).padStart(2,'0')).join(''):c;
const fig=f=>{f=JSON.parse(JSON.stringify(f));if(f.key)for(const k in f.key)if(!f.key[k].q){if(f.key[k].n)f.key[k].q=k.length<3?k:'';else f.key[k].q=L[f.key[k].c]||''}
 if(f.key)for(const k in f.key)f.key[k].c=tint(f.key[k].c);/* light fills and dark letters, so it still reads on a black and white copier */
 const out=dig(()=>box.draw(f));return f.key?out.replace(/fill="#fff" font-family/g,'fill="#2d3f4b" font-family'):out};
/* CHEM 3A topics; the CHEM 1A ones are in topics-1a.js. skill: work space 0/1/2, or [work space, only prompts that match, but not those that match] */
const T={'3A':{
 '3A-1':[
  ['matter','Matter and changes',{exam:0}],
  ['read','Reading measurements',{exam:0}],
  ['count','Significant figures and rounding',{'sigfig.count':0,'sigfig.round-sigfigs':0,'sigfig.round-decimals':0,exam:0}],
  ['math','Significant figures in calculations',{'sigfig.add-subtract':1,'sigfig.multiply-divide':1,'sigfig.multi-step':2,exam:1}],
  ['sci','Scientific notation',{'sigfig.scientific-notation':0,exam:0}],
  ['prefix','Metric prefixes',{'metric.prefixtonumber+metric.symboltonumber':0,'metric.prefixtosymbol+metric.symboltoprefix':0,'metric.scientifictoprefix+metric.standardtoprefix':0}],
  ['metric','Metric conversions',{'metric.tobase+metric.frombase':1,'metric.twoprefix':1,'metric.dose+metric.iv':1,exam:1}],
  ['cube','Squared and cubed units',{'metric.area':2,'metric.volume':2,'metric.cm3ml':1,exam:2}],
  ['density','Density',{'algebratrainer.md':1,exam:2}],
  ['temp','Temperature conversions',{'algebratrainer.as':1,'algebratrainer.mx':1,exam:1}],
  ['words','Conversion and percent word problems',{exam:2}],
  ['dose','Dosage and IV calculations',{'dosage.weight':2,'dosage.iv':2,'dosage.percent':1,'dosage.syringe':1,'dosage.setup':1,exam:2}]],
 '3A-2':[
  ['names','Element names and symbols',{'elements.nametosymbol':0,'elements.symboltoname':0,'elements.tricky':0,exam:0}],
  ['table','The periodic table',{'elements.where':0,exam:0}],
  ['theory','Atomic theory and structure',{exam:0}],
  ['count2','Protons, neutrons and electrons',{exam:0}],
  ['iso','Isotopes',{'nuclear.isotopes-nuclide-symbols':0,exam:0}],
  ['avg','Average atomic mass',{'algebratrainer.mx':2,exam:2}],
  ['ions','Ions',{'elements.ions':0,exam:0}]],
 '3A-3':[
  ['light','Light and photon energy',{'quantum.light':1,'algebratrainer.md':1,exam:1}],
  ['bohr','The Bohr model and line spectra',{'quantum.bohr':0,exam:0}],
  ['orb','Shells, subshells and orbitals',{'quantum.numbers':0,'quantum.orbitals#mc':0,exam:0}],
  ['odiag','Orbital diagrams',{'quantum.orbitals#box':0,exam:0}],
  ['config','Electron configurations',{'quantum.config#input':0,'quantum.config#num':0,'quantum.config#mc':0,exam:0}],
  ['fam','Valence electrons and families',{exam:0}],
  ['trend','Periodic trends',{'quantum.trends':0,exam:0}]],
 '3A-4':[
  ['poly','Polyatomic ions',{'polyatomic.nametoformula':0,'polyatomic.formulatoname':0,'polyatomic.ate-ite-family':0,'polyatomic.charge':0,exam:0}],
  ['iform','Writing ionic formulas',{'ionicformula.binaryionic':[0,/^Write the formula/],'ionicformula.polyatomicionic':[0,/^Write the formula/],exam:0}],
  ['iname','Naming ionic compounds',{'ionicformula.binaryionic':[0,/^Name/],'ionicformula.polyatomicionic':[0,/^Name/],exam:0}],
  ['cov','Molecular compounds: names and formulas',{'ionicformula.covalent':0,exam:0}],
  ['acid','Acids: names and formulas',{'ionicformula.acids':0,exam:0}],
  ['ctype','Ionic and molecular compounds',{exam:0}]],
 '3A-5':[
  ['mole','What a mole means',{'moles.sense':0,exam:0}],
  ['mm','Molar mass',{'moles.molar':[1,/molar mass of/i],exam:1}],
  ['mmol','Converting grams and moles',{'moles.molar':[1,/^((?!molar mass of).)*$/is],'algebratrainer.md':1,'moles.health':1,exam:1}],
  ['part','Moles, atoms and molecules',{'moles.road':2,exam:2}],
  ['pct','Percent composition',{'moles.percent':2,exam:2}],
  ['emp','Empirical and molecular formulas',{'moles.formula':2,exam:2}]],
 '3A-6':[
  ['vale','Valence electrons and Lewis symbols',{'lewisstructures.valence-electrons':0,exam:0}],
  ['lewis','Lewis structures and resonance',{exam:0}],
  ['bond','Electronegativity and bond type',{'lewisstructures.bond-category':0,'lewisstructures.bond-delta-en':0,'lewisstructures.polarity-trends':0,exam:0}],
  ['shape','Molecular shape (VSEPR)',{'lewisstructures.vsepr-electron-groups':0,'lewisstructures.vsepr-electron-geometry':0,'lewisstructures.vsepr-molecular-shape':0,exam:0}],
  ['polar','Polar and nonpolar molecules',{'lewisstructures.molecular-polarity':0,'IMF.polar':0,'IMF.shape':0,exam:0}],
  ['imf','Intermolecular forces',{'IMF.concept+IMF.hbond+IMF.iondipole+IMF.simhb+IMF.simcoin+IMF.simwell':0,'IMF.strongest':0,'IMF.forces':0,exam:0}],
  ['bp','Comparing boiling points',{'IMF.bppair':0,'IMF.disp':0}]],
 '3A-7':[
  ['energy','Energy, calories and temperature',{exam:1}],
  ['heat','Specific heat and calorimetry',{'thermochemistry.specific-heat':2,'thermochemistry.heat-explorer':1,'algebratrainer.md+algebratrainer.mx+algebratrainer.as':1,exam:2}],
  ['endo','Endothermic and exothermic',{'IMF.endoexo':0,'thermochemistry.concepts':0,'thermochemistry.phase-energy-detective':0,exam:1}],
  ['phase','Phase changes and heating curves',{'IMF.phasename+IMF.simcurve':0,'IMF.curve':0,'IMF.pdiagram':0,exam:0}],
  ['pheat','Heat in a phase change',{'thermochemistry.phase-change-heat':2,'thermochemistry.total-heat':2,exam:2}],
  ['liquid','Properties of liquids and solids',{'IMF.liquids+IMF.simpd':0,'IMF.vapor':0,exam:0}],
  ['mixq','Will it mix?',{'IMF.mixing':0,'IMF.simmix':0}]],
 '3A-8':[
  ['kmt','Kinetic molecular theory',{'gaslaws.kmt':0,exam:0}],
  ['press','Pressure units',{'gaslaws.units':1,exam:1}],
  ['laws','Boyle, Charles, Gay-Lussac and Avogadro',{'gaslaws.boyle':2,'gaslaws.charles-gay-lussac':2,'gaslaws.avogadro':2,'algebratrainer.md':[1,/Boyle|Charles|Lussac|Avogadro/],exam:2}],
  ['comb','Combined gas law',{'gaslaws.combined':2,'algebratrainer.md':[1,/Combined/],exam:2}],
  ['ideal','Ideal gas law and molar mass',{'gaslaws.ideal':2,'gaslaws.molar-mass':2,'algebratrainer.md':[1,/Ideal/],exam:2}],
  ['stp','Molar volume at STP',{'gaslaws.stp-molar-volume':1,exam:1}],
  ['partial','Partial pressures and gas over water',{'gaslaws.partial-pressure':1,'gaslaws.gas-over-water':2,'algebratrainer.as':1,exam:1}],
  ['gasrx','Gases in reactions',{'gaslaws.gas-stoichiometry':2,exam:2}]],
 '3A-9':[
  ['elec','Electrolytes',{exam:0}],
  ['solub','Solubility',{exam:1}],
  ['conc','Percent and ppm concentration',{'dosage.percent':1,'algebratrainer.as':1,exam:1}],
  ['molar','Molarity',{'algebratrainer.md':[1,/Molarity/],exam:2}],
  ['dilute','Dilution',{'algebratrainer.md':[1,/Dilution/],'algebratrainer.mx':1,exam:2}],
  ['solrx','Solutions in reactions',{exam:2}],
  ['osmo','Osmosis and tonicity',{'IMF.osmosis+IMF.simcell':0,'IMF.tonicity':0,exam:0}],
  ['colli','Freezing point and osmolarity',{exam:1}]],
 '3A-10':[
  ['balance','Balancing equations',{'reactions#bal':0,exam:0}],
  ['rtype','Types of reactions',{'reactions#type':0,exam:0}],
  ['predict','Predicting products',{'reactions.combination':0,'reactions.decomposition':0,'reactions.combustion':0,'reactions.single-displacement':0,'reactions.double-displacement':0,'reactions.neutralization':0,'reactions.gas-evolution':0,exam:0}],
  ['rules','Solubility rules and the activity series',{exam:0}],
  ['net','Net ionic equations',{exam:0}],
  ['oxnum','Oxidation numbers',{'redox.oxidation-numbers#chart':0,'redox.oxidation-numbers#num':0,exam:0}],
  ['redox','Oxidation and reduction',{'redox.identify':0,'redox.concepts':0,exam:0}]],
 '3A-11':[
  ['ratio','Mole ratios',{'stoichiometry.learn-ratio':0,'stoichiometry.learn-molmol':1,exam:1}],
  ['molg','Moles to grams, grams to moles',{'stoichiometry.learn-gmol':2,exam:2}],
  ['gg','Grams to grams',{'stoichiometry.learn-gg':2,'stoichiometry.mass':2,exam:2}],
  ['limit','Limiting reactants',{'stoichiometry.learn-recipe':1,'stoichiometry.learn-limit':2,'stoichiometry.limiting':2,exam:2}],
  ['yield','Percent yield',{'stoichiometry.learn-yield':2,'stoichiometry.yield':2,'algebratrainer.md':1,exam:2}],
  ['solst','Solution stoichiometry',{'stoichiometry.learn-soln':2,'stoichiometry.solution':2,exam:2}],
  ['gasst','Gas stoichiometry',{'stoichiometry.learn-stp':2,'stoichiometry.gas':2,exam:2}],
  ['rxheat','Heat in reactions',{exam:1}]],
 '3A-12':[
  ['abdef','Acids, bases and conjugate pairs',{'acidbase.pairs':0,exam:0}],
  ['strong','Strong and weak acids and bases',{'acidbase.id':0,exam:0}],
  ['ph','The pH scale',{'acidbase.ph#mc':0,exam:0}],
  ['phcalc','pH, pOH and Kw calculations',{'acidbase.calc':1,'acidbase.ph#num':1,'algebratrainer.lg+algebratrainer.as+algebratrainer.md':1,exam:1}],
  ['neut','Neutralization and titration',{'acidbase.titrate#mc':0,'acidbase.titrate#num':2,exam:1}],
  ['buffer','Buffers',{'acidbase.buffer':0,exam:0}],
  ['side','Which side is favored?',{'equilibrium.acid-base-equilibrium':0}]],
 '3A-13':[
  ['rate','Reaction rates and energy diagrams',{exam:0}],
  ['dynam','Dynamic equilibrium',{'equilibrium.dynamic-equilibrium':0,exam:0}],
  ['kexp','Writing K expressions',{'equilibrium.k-expressions':0,exam:0}],
  ['kcalc','Calculating K and concentrations',{'equilibrium.calculating-k':2,exam:2}],
  ['ksize','What the size of K tells you',{'equilibrium.size-of-k':0,exam:0}],
  ['lechat',"Le Chatelier's principle",{'equilibrium.le-chatelier-concentration':0,'equilibrium.le-chatelier-temperature':0,'equilibrium.le-chatelier-pressure-catalyst':0,'equilibrium.equilibrium-in-real-life':0,exam:0}]],
 '3A-14':[
  ['radtype','Types of radiation and shielding',{'nuclear.types-of-radiation':0,'nuclear.penetrating-power-shielding':0,exam:0}],
  ['nuceq','Nuclear equations and stability',{'nuclear.identifying-decay-type':0,exam:0}],
  ['half','Half-life and dating',{'nuclear.half-life-calculations':1,'nuclear.half-life-radiocarbon':0,exam:1}],
  ['rdose','Radiation units and dose',{'nuclear.radiation-units-dose':1,exam:1}],
  ['rhealth','Radiation, health and medicine',{'nuclear.radiation-health-medicine':0,exam:0}],
  ['fission','Fission and fusion',{'nuclear.fission-fusion':0,exam:0}]]},'1A':require('./topics-1a.js')};
/* official titles, the same ones the resource library and Study Hub use */
const CHS=(()=>{const h=fs.readFileSync(R+'/resources/index.html','utf8'),o={};for(const c in T)o[c]=JSON.parse(h.slice(h.indexOf('"chapters":{')).match(new RegExp('"'+c+'":(\\[\\[.*?\\]\\])'))[1]).filter(z=>T[c][c+'-'+z[0]]);return o})();
vm.runInContext(grab('PT').replace('const ','var '),box);if(box.PT.length!==118)throw Error('periodic table is not complete');
const text=h=>String(h).replace(/<sup>/g,'^').replace(/<br\s*\/?>|<\/(div|p|li)>/g,' ').replace(/<[^>]*>/g,'').replace(/&times;/g,'×').replace(/&minus;/g,'−').replace(/&nbsp;/g,' ').replace(/&deg;/g,'°').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
const sup=e=>`<sup>${String(e).replace('-','−')}</sup>`;
const num=(v,sf)=>{v=+v;const a=Math.abs(v);if(a&&(a>=1e5||a<1e-3)){const [m,e]=(sf?v.toExponential(sf-1):v.toExponential()).split('e');return `${m} × 10${sup(+e)}`.replace('-','−')}
 let s=sf?(+v.toPrecision(sf)).toFixed(Math.max(0,sf-1-Math.floor(Math.log10(a||1)))):String(v);if(sf&&a>=1&&!s.includes('.')){const z=s.match(/0+$/);const l=s.replace('-','');if(z&&l.length===sf)s+='.';else if(z&&l.replace(/0+$/,'').length<sf){const [m,e]=v.toExponential(sf-1).split('e');return `${m} × 10${sup(+e)}`.replace('-','−')}}return s.replace('-','−')};
const val=s=>{s=text(String(s).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g,m=>'^'+[...m].map(c=>'0123456789-'['⁰¹²³⁴⁵⁶⁷⁸⁹⁻'.indexOf(c)]).join(''))).replace(/−/g,'-').replace(/,/g,'');const m=s.match(/-?\d*\.?\d+(?:\s*×\s*10\^?(-?\d+))?/);return m?parseFloat(m[0])*(m[1]?10**+m[1]:1):NaN};
/* unrounded answers: use the rounded value the explanation ends with */
const near=(x,a)=>{const l=[...text(x).matchAll(/([-−]?)(\d[\d,]*\.?\d*)(?:\s*×\s*10\^?([-−]?\d+))?/g)].map(m=>{const e=m[3]&&m[3].replace('−','-');return [parseFloat(m[2].replace(/,/g,''))*(e?10**+e:1)*(m[1]&&a<0?-1:1),(a<0?'−':'')+m[2].replace(/[.,]$/,'')+(e?' × 10'+sup(e):''),m[2].replace(/[.,]|^0\.0*/g,'').length]}).filter(z=>Math.abs(z[0]-a)<=.006*Math.abs(a)&&z[2]<=5);return l.length?l[l.length-1][1]:''};
/* the bank's sig fig explanations lost their colors: put the exponent, the marked digit and the spacing back */
const tidy=h=>String(h).replace(/× 10 ([-−]?\d+)( \.)?/g,(m,e,p)=>'× 10'+sup(e.replace('−','-'))+(p?'.':'')).replace(/\d (?:[\d.] )+(?=has \d+ (?:sig|significant))/g,m=>m.replace(/ /g,'')+' ').replace(/\d \. (?:\d )+(?=× 10)/g,m=>m.replace(/ /g,'')+' ')
 .replace(/(Keep [^:]*: )(\S*?) ?(\d) (\S*?)(\.? The next digit)/g,(m,a,b,c,d,e)=>`${a}${b}<u>${c}</u>${d}${e}`).replace(/(= -?[\d.]*) (\d)(?: (\d+))?(?= ?[:(])/g,(m,a,b,c)=>`${a}<u>${b}</u>${c||''}`)
 .replace(/ ?Green digits count; gray (\w)/g,(m,c)=>' '+c.toUpperCase()).replace(/ ?Green digits count\./g,'').replace(/ +([.,:])(?=\s|$)/g,'$1');
let course='3A',out=[],used=new Set;const bad=[],EL=new Set(box.PT.map(e=>e[1]));
/* balance a redox reaction by half-reactions, then check every atom and the charge */
function redoxBal(d,med){const ch=f=>{const m=String(f).match(/\^(\d*)([+-])$/);return m?(+m[1]||1)*(m[2]==='+'?1:-1):0},gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a),lcm=(a,b)=>a*b/gcd(a,b);
 const half=z=>{const a=atoms(z.from),b=atoms(z.to),n=lcm(a[z.el],b[z.el]),L={[z.from]:n/a[z.el]},R={[z.to]:n/b[z.el]};const tot=(S,e)=>Object.keys(S).reduce((s,f)=>s+(atoms(f)[e]||0)*S[f],0),q=S=>Object.keys(S).reduce((s,f)=>s+(f==='e'?-1:ch(f))*S[f],0);
  let o=tot(L,'O')-tot(R,'O');if(o)(o>0?R:L)['H2O']=((o>0?R:L)['H2O']||0)+Math.abs(o);let h=tot(L,'H')-tot(R,'H');if(h)(h>0?R:L)['H^+']=((h>0?R:L)['H^+']||0)+Math.abs(h);const c=q(L)-q(R);if(c)(c>0?L:R).e=Math.abs(c);return {L,R,n:Math.abs(c),lose:c<0}};
 const O=half(d.ox),E=half(d.red);if(!O.lose||E.lose||!O.n||!E.n)return {ok:0,why:'electrons on the wrong side'};
 const m=lcm(O.n,E.n),a=m/O.n,b=m/E.n,L={},R={};const put=(S,T,k)=>{for(const f in S)if(f!=='e')T[f]=(T[f]||0)+S[f]*k};put(O.L,L,a);put(E.L,L,b);put(O.R,R,a);put(E.R,R,b);
 const cancel=()=>{for(const f in L)if(R[f]){const k=Math.min(L[f],R[f]);L[f]-=k;R[f]-=k;if(!L[f])delete L[f];if(!R[f])delete R[f]}};cancel();
 let oh=0;if(med==='basic'){oh=L['H^+']||R['H^+']||0;if(oh){const [S,U]=L['H^+']?[L,R]:[R,L];delete S['H^+'];S['H2O']=(S['H2O']||0)+oh;U['OH^-']=(U['OH^-']||0)+oh;cancel()}}
 const g=[...Object.values(L),...Object.values(R)].reduce(gcd);for(const S of[L,R])for(const f in S)S[f]/=g;
 const T=S=>{const t={};let q=0;for(const f in S){atoms(f,S[f],t);q+=ch(f)*S[f]}return [t,q]},[ta,qa]=T(L),[tb,qb]=T(R);if(qa!==qb||Object.keys({...ta,...tb}).some(e=>ta[e]!==tb[e]))return {ok:0,why:'does not balance '+JSON.stringify([L,R])};
 if(med!=='basic'&&(L['OH^-']||R['OH^-'])||med==='basic'&&(L['H^+']||R['H^+'])||med==='half-reactions'&&(L.H2O||R.H2O))return {ok:0,why:'wrong medium'};
 const w=S=>Object.keys(S).map(f=>(S[f]>1?S[f]+' ':'')+(f==='e'?'e<sup>−</sup>':chem(f))).join(' + '),cq=v=>v>0?'+'+v:String(v).replace('-','−');
 return {ok:1,L,R,eq:w(L)+' → '+w(R),x:`<b>Oxidation${a>1?` (× ${a})`:''}:</b> ${w(O.L)} → ${w(O.R)}<br><b>Reduction${b>1?` (× ${b})`:''}:</b> ${w(E.L)} → ${w(E.R)}<br>${a>1||b>1?`Multiply so ${m} electrons cancel, then add.`:`The ${m===1?'electron cancels':m+' electrons cancel'}. Add the two.`}${oh?` There are ${oh} H<sup>+</sup> left, so add ${oh} OH<sup>−</sup> to both sides. H<sup>+</sup> and OH<sup>−</sup> make water; cancel any extra water.`:''}<br><b>Check:</b> ${Object.keys(ta).map(e=>`${e}&nbsp;${ta[e]}&nbsp;=&nbsp;${tb[e]}`).join(', ')}; charge ${cq(qa)} on each side.`}}
/* chemistry helpers: H2O -> H<sub>2</sub>O, SO4^2- -> charge as a superscript */
const chg=c=>'<sup>'+c.replace('-','−')+'</sup>',sub=f=>f.replace(/\d+/g,'<sub>$&</sub>'),chem=f=>{const [a,b]=String(f).split('^');return sub(a)+(b?chg(b):'')};
const TOK=/(?<![A-Za-z0-9^.])((?:\d+ )?)((?:[A-Z][a-z]?\d*|\((?:[A-Z][a-z]?\d*)+\)\d*)+)(\^\d?[+-])?(?![A-Za-z0-9])/g;
const isF=f=>/\d/.test(f)&&!/^[VPCM]\d$/.test(f)&&(f.match(/[A-Z][a-z]?/g)||[]).every(e=>EL.has(e));
const chemText=s=>s.replace(TOK,(m,n,f,c)=>isF(f)||(c&&(f.match(/[A-Z][a-z]?/g)||[]).every(e=>EL.has(e)))?n+sub(f)+(c?chg(c.slice(1)):''):m);
const atoms=(f,k=1,o={})=>{f=String(f).split('^')[0];const st=[{}];f.replace(/\(|\)(\d*)|([A-Z][a-z]?)(\d*)/g,(m,p,e,n)=>{if(m==='(')st.push({});else if(m[0]===')'){const a=st.pop(),b=st[st.length-1];for(const x in a)b[x]=(b[x]||0)+a[x]*(+p||1)}else{const b=st[st.length-1];b[e]=(b[e]||0)+(+n||1)}});for(const x in st[0])o[x]=(o[x]||0)+st[0][x]*k;return o};
const side=(l,c,st)=>l.map((f,i)=>(c&&c[i]>1?c[i]+' ':'')+chem(f)+(st&&st[f]?`(${st[f]})`:'')).join(' + ');
const boxes=(g,fill)=>`<div class="obs">${g.map(([n,b,e])=>`<span class="ob"><span class="obx">${[...Array(b)].map((_,i)=>`<i>${fill?(e>b+i?'↑↓':e>i?'↑':''):''}</i>`).join('')}</span><b>${n}</b></span>`).join('')}</div>`;
const cfg=s=>String(s).replace(/(\d[spdf])(\d+)/g,'$1<sup>$2</sup>');
const fix=h=>{let s=String(h);const u=s;
 s=s.replace(/<br\s*\/?>\s*Enter the number, e\.g\.[^<]*(<sup>[^<]*<\/sup>)?[^<]*/g,'').replace(/<[a-z]+[^>]*>\s*Enter the number, e\.g\.[^<]*<\/[a-z]+>/g,'').replace(/Enter the number, e\.g\.[^<]*/g,'')
  .replace(/<p[^>]*>\s*Math practice only\.[^<]*<\/p>/g,'').replace(/(<i>|<em>)?Math practice only; always follow the order and facility policy\.(<\/i>|<\/em>)?\s*/g,'').replace(/(<i>|<em>)?Context only; a math example\.(<\/i>|<\/em>)?\s*/g,'')
  
  .replace(/\s*\(Built with the Green Sheet naming rules\.\)/g,'').replace(/\bType the\b/g,'Write the').replace(/\^&minus;(\d+)/g,'<sup>−$1</sup>').replace(/\^&minus;/g,'<sup>−</sup>').replace(/O\^2(?:&minus;|−)/g,'O<sup>2−</sup>').replace(/P\^3(?:&minus;|−)/g,'P<sup>3−</sup>').trim();
 s=s.replace(/<span[^>]*aria-label="yields"[^>]*>[^<]*<\/span>/g,'<span style="margin:0 4px">→</span>').replace(/ \(introductory Lewis model\)/g,'').replace(/^Right, that is how/,'That is how').replace(/<sup[^>]*>(\d+)<\/sup><sub[^>]*>([−+-]?\d+)<\/sub>(?=(?:<[^>]*>)*[A-Zeγβαnp])/g,(m,a,b,i,all)=>/ss pre">$|column[^>]*>$/.test(all.slice(0,i))?m:`<span class="ss pre"><sup>${a}</sup><sub>${b.replace('-','−')}</sub></span>`).replace(/(<\/b>\. )(?!sp[<\d²³])([a-z])/g,(m,a,b)=>a+b.toUpperCase());
 const sv=[];s=s.replace(/<svg[\s\S]*?<\/svg>/g,m=>{sv.push(m);return '\u0001'+(sv.length-1)+'\u0002'});
 s=s.replace(/<br\s*\/?>\s*(?:Type it like|(?:Type|Write) the formula with)[\s\S]*$/,'').replace(/(?:<p>)?\s*(?:Tap|Click) each box to cycle[^<]*(?:<\/p>)?/g,'').replace(/<p>\s*Select the best answer\.\s*<\/p>|Select the best answer\.\s*/g,'').replace(/<b>Enter:<\/b>/g,'<b>Find:</b>').replace(/<p>\s*<b>Prediction:<\/b>\s*<\/p>\s*$/,'').replace(/The pink dot is/g,'The large dot is').replace(/<p>\s*(?:<small>)?\s*Type sp, sp2, sp3[^<]*(?:<\/small>)?\s*<\/p>/g,'').replace(/ ?Tap the MO boxes to fill the diagram[^<]*/g,' Draw the MO diagram.').replace(/<div id="scratchMO">[\s\S]*?Clear diagram<\/button>\s*<\/div>\s*<\/div>/g,'').replace(/Blue and coral are the two phases\./g,'The shaded and white lobes are the two phases.')
  .replace(/🧪\s*From the lab practical\s*·\s*Exp \w+/g,'').replace(/(\p{Extended_Pictographic}\uFE0F?\s*Patient case)(?!:)/gu,'$1:').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]+\s*(?!\d*[()])/gu,m=>/^[↔→←⇌©®™▶]/.test(m)?m:'').replace(/for atomic ([A-Z])([a-z]+) \((\w+)\)/,(m,a,b,c)=>`for ${/[AEIO]/.test(a)?'an':'a'} ${a.toLowerCase()}${b} (${c}) atom`).replace(/orbital energy diagram/g,'orbital diagram').replace(/Which color best matches the activity’s reference\?/,'What color is it?').replace(/is the activity’s representative wavelength for/,'light is').replace(/Use the activity’s representative wavelength of/,'Use a wavelength of').replace(/\(blue = hybrid orbitals, yellow = unhybridized p orbitals\)/,'(shaded = hybrid orbitals, white = unhybridized p orbitals)').replace(/hybrid orbitals \(blue\) and unhybridized p orbitals \(yellow\)/,'hybrid orbitals (shaded) and unhybridized p orbitals (white)').replace(/Gold outline = HOMO\./,'The thick outline marks the HOMO.').replace(/ \(no noble-gas shorthand\)\./,' Do not use the noble-gas shorthand.')
  .replace(/(<(?:div|span|p|small|b|i|strong|em)\b[^>]*style=")([^"]*)"/g,(m,a,b)=>a+b.replace(/&quot;/g,"'").replace(/(?:^|;)\s*(?:font-size|line-height|letter-spacing|font-family|background-color|color|margin-?[a-z]*)\s*:[^;]*(?=;|$)/g,'').replace(/^;/,'').replace(/flow-end/g,'flex-end')+'"').replace(/<(p|div|small|span)[^>]*>\s*<\/\1>/g,'');
 s=s.split(/(<[^>]*>)/).map((x,i)=>i%2?x:chemText(x.replace(/(^|[\s(=×,])-(?=\d)/g,'$1−').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g,m=>'<sup>'+[...m].map(c=>'0123456789+−'['⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻'.indexOf(c)]).join('')+'</sup>').replace(/[₀-₉]+/g,m=>'<sub>'+[...m].map(c=>'₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).join('')+'</sub>').replace(/\n/g,'<br>'))).join('');
 s=s.replace(/\u0001(\d+)\u0002/g,(m,k)=>sv[k]).trim();
 return [s,/Math practice only|Context only; a math/.test(u)]};
/* question first, then its picture */
const figLast=p=>{if(!/<svg/.test(p.slice(0,1500))||!p.startsWith('<div'))return p;const parts=[];let d=0,s=0;for(const m of p.matchAll(/<(\/?)div\b[^>]*>/g)){d+=m[1]?-1:1;if(d===0){parts.push(p.slice(s,m.index+m[0].length));s=m.index+m[0].length}}const rest=p.slice(s);if(rest.trim())parts.push(rest);const f=parts.filter(z=>/<svg/.test(z)),q=parts.filter(z=>!/<svg/.test(z));return f.length&&q.length&&/<svg/.test(parts[0])?q.join('')+f.join(''):p};
/* long lists of choices: keep the answer and the four most useful others */
const SHAPES=['Linear','Trigonal planar','Bent or Angular','Tetrahedral','Trigonal pyramidal','Trigonal bipyramidal','Octahedral'];
const trim=(c,a)=>{if(c.length<8)return [c,a];const w=c.map((z,i)=>[SHAPES.indexOf(text(z)),i]).filter(z=>z[1]!==a).sort((x,y)=>(x[0]<0?99:x[0])-(y[0]<0?99:y[0])).slice(0,4).map(z=>z[1]),k=c.map((_,i)=>i).filter(i=>i===a||w.includes(i));return [k.map(i=>c[i]),k.indexOf(a)]};
function add(q,topic,kind,w){const [p,dose]=fix(((q.html||{}).prompt)||q.prompt),o={i:q.id.replace(/^.*-/,''),t:topic,k:kind,w,p},d=q.data||{},mode=kind.split('#')[1];let done=1;
 if(dose||q.skill.startsWith('dosage'))o.d=1;
 const F=(q.type==='finalboss-mc'?(d.f||[]).map(fig).join('')+(d.s?`<div class="mols">${d.s.map(m=>typeof m==='string'?`<b class="mop">${m}</b>`:`<span class="mol">${dig(()=>box.molSVG(m))}${m.cap?`<b>${m.cap}</b>`:''}</span>`).join('')}</div>`:''):'');if(F)o.f=F;
 const x=((q.html||{}).explain)||q.explain||'';o.x=fix(q.skill.startsWith('sigfig.')?tidy(x):x)[0];if(q.hint)o.h=fix(((q.html||{}).hint)||q.hint)[0];
 if(q.type==='quantum-configinput'){o.wide=1;o.a=cfg(d.answer);o.s=o.a}
 else if(q.type==='quantum-orbital'){o.p=o.p.replace(/\.?\s*$/,'.')+' Draw an arrow for each electron.';o.f=boxes(d.groups);o.a=boxes(d.groups,1);o.none=1;const n=d.groups.reduce((a,g)=>a+g[2],0);if(d.groups.some(g=>g[2]>2*g[1])||n>40)bad.push(q.id+' orbital count')}
 else if(q.type==='reaction'){const R=d.r.length,L=side(d.r),eq=side(d.r,d.coef,d.states)+' → '+side(d.p,d.coef.slice(R),d.states),l={},rr={};d.r.forEach((f,i)=>atoms(f,d.coef[i],l));d.p.forEach((f,i)=>atoms(f,d.coef[R+i],rr));
  const el=Object.keys(l);if(el.some(e=>l[e]!==rr[e])||Object.keys(rr).length!==el.length)bad.push(q.id+' is not balanced: '+q.answer);const count='<b>Check the atoms on each side:</b> '+el.map(e=>`${e}&nbsp;${l[e]}&nbsp;=&nbsp;${rr[e]}`).join(', ')+'.';o.s=d.r.join('+');o.h=fix(d.hint)[0];
  if(mode==='bal'){if(d.coef.every(c=>c===1))return;o.i+='b';o.p=`Balance this equation.<div class="eqn">${side(d.r).split(' + ').map(z=>'____ '+z).join(' + ')} → ${side(d.p).split(' + ').map(z=>'____ '+z).join(' + ')}</div>`;o.none=1;o.a=side(d.r,d.coef)+' → '+side(d.p,d.coef.slice(R));o.x=count;o.h='Count the atoms of each element on both sides. Change only the coefficients, never the subscripts.'}
  else if(mode==='type'){const C=['Combination','Decomposition','Combustion','Single displacement','Double displacement'],W=['Two or more reactants join to make one product.','One reactant breaks apart into two or more products.','A fuel burns in O<sub>2</sub> and makes CO<sub>2</sub> and H<sub>2</sub>O.','One element takes the place of another element in a compound.','Two compounds swap ions.'],a=C.indexOf(d.cat);if(a<0||(d.r.includes('O2')&&d.cat==='Combination'))return;o.i+='t';o.p=`What type of reaction is this?<div class="eqn">${eq}</div>`;o.c=C;o.a=a;o.x=W[a];o.h='Look at how many reactants and products there are, and what changed places.'}
  else{o.p=`Predict the products, then balance. Include the states.<div class="eqn">${L} →</div>`;o.wide=1;o.a=eq;o.x=`<b>${d.cat}.</b> ${o.h} ${count}`}}
 else if(q.type==='redox-identify'){const f=d.final,S=x=>{const k=Object.keys(x);return side(k,k.map(z=>x[z]))},l={},rr={};for(const z in f.L)atoms(z,f.L[z],l);for(const z in f.R)atoms(z,f.R[z],rr);for(const e in l)if(l[e]!==rr[e])bad.push(q.id+' redox not balanced '+e);const n=v=>v>0?'+'+v:String(v).replace('-','−');
  o.p=`Which element is oxidized, and which is reduced?<div class="eqn">${S(f.L)} → ${S(f.R)}</div>`;o.l=['Oxidized','Reduced'];o.a=`Oxidized: ${d.ox.el} in ${chem(d.ox.from)}; reduced: ${d.red.el} in ${chem(d.red.from)}`;o.x=`${d.ox.el} goes from ${n(d.ox.before)} to ${n(d.ox.after)}, so it loses electrons. ${d.red.el} goes from ${n(d.red.before)} to ${n(d.red.after)}, so it gains electrons.`;if(!(d.ox.after>d.ox.before&&d.red.after<d.red.before))bad.push(q.id+' redox direction');o.s=Object.keys(f.L).join('+');o.h='Write the oxidation number of each element on both sides. Oxidation is loss of electrons (the number goes up). Reduction is gain (the number goes down).'}
 else if(q.type==='redox-balance'){const med=q.skill.split('.')[1],r=redoxBal(d,med);if(!r.ok){bad.push(q.id+' redox: '+r.why);return}
  o.p=`Balance this redox reaction${{acidic:' in acidic solution',basic:' in basic solution'}[med]||' with half-reactions'}.<div class="eqn">${side(d.reactants)} → ${side(d.products)}</div>`;o.wide=1;o.a=r.eq;o.x=r.x;o.s=d.reactants.join('+');o.h='Split it into two half-reactions. Balance the main element, then O with H<sub>2</sub>O, then H with H<sup>+</sup>, then the charge with electrons. Multiply so the electrons cancel, then add.'+(med==='basic'?' For basic solution, add the same number of OH<sup>−</sup> to both sides to turn the H<sup>+</sup> into water.':'')}
 else if(q.type==='oxidation-chart'){const n=v=>v>0?'+'+v:String(v).replace('-','−'),a=atoms(d.f),k=Object.keys(d.states),c=(String(d.f).split('^')[1]||'0'),ch=c==='0'?0:(c.endsWith('-')?-1:1)*(parseInt(c)||1),sum=k.reduce((s,e)=>s+a[e]*d.states[e],0);if(sum!==ch||k.length!==Object.keys(a).length)bad.push(q.id+' oxidation sum '+d.f);
  o.p=`Write the oxidation number of each element in <b>${chem(d.f)}</b>.${d.note&&/AVERAGE/.test(d.note)?' Give the average for sulfur.':''}`;o.l=k;o.s=d.f;o.a=k.map(e=>`${e} ${n(d.states[e])}`).join(', ');o.x=(d.note?chemText(d.note).replace(/^Enter the AVERAGE sulfur oxidation state \(\+2\)\./,'The average for sulfur is +2.')+' ':'')+`<b>Check:</b> ${k.map(e=>`${a[e]}(${n(d.states[e])})`).join(' + ')} = ${n(sum)}, ${ch?'the charge on the ion':'because the compound is neutral'}.`;o.h='Start with the elements you know: O is usually −2, H is usually +1, group 1 is +1. The numbers add up to the overall charge.'}
 else done=0;
 if(done);else if(/mc$/.test(q.type)){const c=d.cs?q.choices.map((z,i)=>dig(()=>box.molSVG(d.cs[i]))):((q.html||{}).choices)||q.choices,a=q.choices.indexOf(q.answer);if(a<0)bad.push(q.id+' answer not in choices');[o.c,o.a]=trim(c.map(z=>fix(z)[0]),a);o.w=q.skill.startsWith('finalexam')?(q.calc&&w?w:0):(/^(thermochemistry\.(specific-heat|phase-change-heat)|stoichiometry\.learn-(limit|recipe)|gaslaws\.molar-mass|acidbase\.calc)$/.test(q.skill)?w:0)}
 else if(q.type==='number'){let d;
  if(q.skill.startsWith('metric.')&&q.unit){const m=[...x.matchAll(/<b>([^<]*(?:<sup>[^<]*<\/sup>[^<]*)*)<\/b>/g)].map(m=>m[1]).filter(z=>/\d/.test(z));d=m[0]&&m[0].split(' = ').map(z=>z.trim());if(d){const v=Math.abs(+q.answer);d=d.length>1&&v<1e5&&v>=1e-3?d[1]:d[0]}}
  if(q.skill.startsWith('algebratrainer.')){const m=[...x.matchAll(/<b[^>]*>([^<]*\d[^<]*)<\/b>/g)].pop();if(m)d=m[1].trim()}
  if(!d&&!/^(sigfig|metric|dosage|algebratrainer)\./.test(q.skill)&&(!q.sigfigs||String(q.answer).replace(/[-.]|e.*$/g,'').replace(/^0+/,'').length>4)){const z=near(x,+q.answer);if(z)d=z+(q.unit?' '+q.unit:'');else if(String(q.answer).replace(/[-.]|e.*$/g,'').replace(/^0+/,'').length>4)d=num(q.answer,q.sigfigs||3)+(q.unit?' '+q.unit:'')}
  if(!d||isNaN(val(d)))d=(/^[\d.,−-]+$/.test(q.answer)&&typeof q.answer==='string'?q.answer:num(q.answer,q.skill==='sigfig.count'?0:q.sigfigs))+(q.unit?' '+q.unit:'');
  if(q.skill==='sigfig.scientific-notation'){const [m,e]=(+q.answer).toExponential(q.sigfigs-1).split('e');d=`${m} × 10${sup(+e)}`.replace(/^-/,'−')}
  if(q.skill==='redox.oxidation-numbers')d=(+q.answer>0?'+':'')+d;o.a=fix(d)[0].replace(/ %$/,'%');if(q.unit)o.u=fix(q.unit)[0];const v=val(d),e=+q.answer,tol=Math.max(q.tolerance||0,.006,q.sigfigs?.6*10**(1-q.sigfigs):0);if(!(Math.abs(v-e)<=tol*Math.abs(e)+1e-12)&&num(e,(d.match(/^[^ ]*/)[0].replace(/[.,−-]|^0\.0*/g,'')).length)!==num(v,(d.match(/^[^ ]*/)[0].replace(/[.,−-]|^0\.0*/g,'')).length))bad.push(`${q.id} shows ${text(d)} but the answer is ${e}`)}
 else {o.a=/^sp[23]?$/.test(q.answer)?String(q.answer).replace(/\d/,m=>`<sup>${m}</sup>`):chem(q.answer);if(q.skill==='moles.formula'||q.skill==='stoichiometry.gas')o.w=w}
 if(/^(ionicformula|polyatomic)\./.test(q.skill)){const m=text(x).split(' = ');o.s=(m[0]||'').toLowerCase()}
 /* s = subject (element or prefix): one sheet never asks about the same one twice */
 o.p=figLast(o.p);if(q.skill==='IMF.tonicity')o.p=o.p.replace(/<div style="[^"]*">/g,'<div>');if(q.skill==='equilibrium.equilibrium-in-real-life')o.p=o.p.replace(/^(<div[^>]*>\s*)<span[^>]*>[^<]{3,24}<\/span>\s*/,'$1');
 if(q.skill==='gaslaws.gas-stoichiometry')o.p=o.p.replace(/^([^:<]*(?:<[^>]*>[^:<]*)*?): (.*?)(<div><span class="rxn">[\s\S]*<\/span><\/div>)$/,'$1:$3<div style="">$2</div>');
 if(/looks like the tube/.test(text(o.p)))return;/* needs color */
 if(course==='3A'&&/^(a9af4fd1|672969c0|7233a4c0|09e01d8f|ba3f4a15|66ad1655|aad8ee09|e3f9c7ce|dc65dfe7|d4992b26)$/.test(o.i))return;/* CHEM 1A/1B level: work, ΔE, bomb calorimeter, ΔHf°, electrochemical cells */
 if(q.skill.startsWith('bondingtheories.')||q.skill.startsWith('finalexam.1a.advanced')){const mo=s=>s.split(/(<[^>]*>)/).map((z,i)=>i%2?z:z.replace(/([σπ]\*?)(\d[spd])/g,'$1<sub>$2</sub>')).join('');o.x=mo(o.x);if(o.h)o.h=mo(o.h);
  if(o.f)o.f=o.f.replace(/#f2c14e/g,'#fff').replace(/#8fbde6/g,'#9db4cf');
  o.p=o.p.replace(/#f6a99a/g,'#fff').replace(/#8fb8f0/g,'#9db4cf').replace(/blue and coral show/g,'shaded and white show');
  if(o.h&&text(o.x).replace(/[ .]/g,'')===text(o.c?o.c[o.a]:String(o.a)).replace(/[ .]/g,''))o.x=o.h}
 // subscripts drawn at a fixed size, and text split up inside a flex row, both print flat
 for(const k of ['p','f','x','a'])if(typeof o[k]==='string')o[k]=o[k].replace(/<(su[bp]) style="font-size:[^"]*">/g,'<$1>').replace(/(<div style="display:flex[^"]*">)([^<>]*[A-Za-z0-9]<su[bp]>[^<]*<\/su[bp]>[^<]*)/g,'$1<span>$2</span>');
 const nuc=s=>s.replace(/<sup>(\d+)<\/sup>(?:([₋₊])<sub>|<sub>([−+]?))(\d+)<\/sub>(?=(?:<[^>]*>)*[A-Zeγβαnp])/g,(m,a,u,v,b,i,all)=>/ss pre">$/.test(all.slice(0,i))?m:`<span class="ss pre"><sup>${a}</sup><sub>${u==='₋'?'−':u==='₊'?'+':v||''}${b}</sub></span>`);
 for(const k of ['p','x','a','h'])if(typeof o[k]==='string')o[k]=nuc(o[k]);if(o.c)o.c=o.c.map(nuc);
 if(o.c)o.c=o.c.map(c=>c.replace(/<(su[bp]) style="font-size:[^"]*">/g,'<$1>'));
 gray(o);if(/pbox/.test(o.p))o.p=o.p.replace('<div><svg','<div style="margin:6px 0"><svg');
if(q.skill.startsWith('thermochemistry.'))for(const f of['p','x','h'])if(o[f])o[f]=o[f].split(/(<svg[\s\S]*?<\/svg>|<[^>]*>)/).map((z,i)=>i%2?z:z.replace(/\b(c)(ice|liquid|steam|solid|gas)\b|\b(q)(\d|total|metal|water)\b|(?<![A-Za-zΔ])(T)([if])\b/g,(m,a,b,c,d,e,f)=>(a||c||e)+'<sub>'+(b||d||f)+'</sub>')).join('');
 if(q.skill.startsWith('lewisstructures.'))o.p=o.p.replace(/<(b|strong)>([A-Z])([a-z][^<]*)<\/\1>(?= \()/g,(m,t,a,b)=>`<${t}>${a.toLowerCase()}${b}</${t}>`);
 if(q.skill==='chem1bready.mo-theory')o.x=o.x.replace(/(\d) displayed electrons/g,'$1 valence electrons').replace(/ ?Atomic electron arrows use blue[^.]*\./g,'').replace(/ ?Molecular electrons are delocalized; colors[^.]*\./g,'');
 if(q.skill.startsWith('bondingtheories.'))o.p=o.p.replace(/<\/div>\s*<p>/g,'</div> <p>');
 /* CHEM 1B Ready wording made for the screen */
 if(q.skill.startsWith('chem1bready.')||q.skill.startsWith('bridge.'))for(const f of['p','x','h'])if(o[f])o[f]=o[f].replace(/<div class="equation">/g,'<div class="eqn" style="">').replace(/Enter the smallest whole-number coefficient for every formula, including 1\./g,'').replace(/; enter 0 at equivalence\./g,'. It is 0 at equivalence.').replace(/<p>\s*<\/p>/g,'').replace(/(<\/b>\s*)<div class="da"/g,'$1<div class="da"');
 if(q.skill.startsWith('bridge.')){const ion=s=>s.split(/(<[^>]*>)/).map((z,i)=>i%2?z:z.replace(/(?<![A-Za-z])((?:[A-Z][a-z]?\d*)+)([+−])(?![A-Za-z0-9])/g,(m,f,c)=>{const one=(f.match(/[A-Z][a-z]?/g)||[]).length===1,[,a,n]=one?f.match(/^(\D+)(\d*)$/):/\d\d$/.test(f)?f.match(/^(.*\d)(\d)$/):[0,f,''];return sub(a)+'<sup>'+n+c+'</sup>'})).join('').replace(/([A-Z][a-z]?)<sub>(\d)<\/sub>([+−])/g,'$1<sub>$2</sub><sup>$3</sup>');for(const f of['p','x','h'])if(o[f])o[f]=ion(o[f]);if(o.c)o.c=o.c.map(ion)}
 if(q.skill==='bondingtheories.bequick'){if(!/kJ/.test(o.a))o.a+=' kJ';o.u='kJ'}
 if(q.skill.startsWith('bondingtheories.'))o.p=o.p.replace(/padding:5px 8px;/g,'').replace(/vertical-align:middle;/g,'').replace(/border-(top|right|bottom|left):1px solid rgb\(217, 214, 234\);?/g,'').replace(/border-collapse:collapse;?/g,'').replace(/ style=""/g,'');
 if(course==='1A')for(const f of['p','x','h'])if(o[f])o[f]=o[f].split(/(<svg[\s\S]*?<\/svg>|<[^>]*>)/).map((z,i)=>i%2?z:z.replace(/\bq_?(reaction|rxn|soln|solution|cal|metal|water|surr|sys)\b/g,'q<sub>$1</sub>').replace(/(?<![A-Za-z])([mcTVn])(hot|cold|metal|water)\b/g,'$1<sub>$2</sub>').replace(/(?<![A-Za-z])([A-Za-zΔχ]|KE|PE)_([a-z]+|\d)\b/g,'$1<sub>$2</sub>')).join('');
 if(course==='1A')o.a=typeof o.a==='string'?o.a.replace(/^1 (orbital|electron|node|proton|neutron|bond|atom|ion)s$/,'1 $1'):o.a;
 if(course==='1A'){if(SKIP1A.test(q.id))return;whole1A(q,o);paper1A(q,o)}
 if(course==='1A')o.p=o.p.replace(/ ?Use the (?:<[^>]*>)*Yellow Sheet(?:<[^>]*>)*\./,'');
 const pt=text(p);if(q.skill.startsWith('metric.')&&!q.unit)o.s=text(x).split(' ')[0];
 if(q.skill.startsWith('elements.')){const m=pt.match(/\(([A-Z][a-z]?)\)/)||pt.match(/symbol ([A-Z][a-z]?)\b/);o.s=m?m[1]:q.skill.endsWith('nametosymbol')?q.answer:''}
 o.m=pt.replace(/[\d.,×^−-]+/g,'#').slice(0,60);
 for(const f of['p','x','h','f'])if(o[f]){const n=t=>(String(o[f]).match(new RegExp('<'+t,'g'))||[]).length;for(const t of['div','span','p[ >]','table','b[ >]','sub','sup','svg'])if(n(t)!==n('/'+t.replace(/\[.*/,'>')))bad.push(q.id+' '+f+' has an open '+t)}
 const k=text(o.p)+(o.f||'')+(o.c||'').toString();if(used.has(k))return;used.add(k);out.push(o)}
const TY={num:'number',mc:'mc',input:'quantum-configinput',box:'quantum-orbital',chart:'oxidation-chart'};
function pickKind(q,k,o){const [s,m]=k.split('#');if(s==='reactions')return q.type==='reaction';return s.split('+').includes(q.skill)&&(!m||q.type===TY[m])&&(!Array.isArray(o)||o[1].test(text(q.prompt)))}
const ALLT={},D=__dirname+'/../data';fs.mkdirSync(D,{recursive:true});
for(course in T){out=[];used=new Set;const FX=FXS[course],topics=ALLT[course]={},exam=new RegExp('^finalexam\\.'+course.toLowerCase()+'\\.');
 for(const ch in T[course]){topics[ch]=T[course][ch].map(([id,name,kinds])=>{const ks=[];for(const k in kinds){const any=k[0]==='*',s=k.replace('*',''),l=k==='exam'?all.filter(q=>FX[q.id.slice(10)]===id&&exam.test(q.skill)):all.filter(q=>(any||q.courses.includes(course)&&q.chapters.includes(ch))&&pickKind(q,s,kinds[k]));
  if(!l.length)bad.push('empty '+ch+' '+id+' '+k);const kk=id+':'+s.split('.').pop();const n=out.length;l.forEach(q=>add(q,id,kk,Array.isArray(kinds[k])?kinds[k][0]:kinds[k]));if(out.length>n)ks.push(kk)}return [id,name,ks]})}
 out.filter(q=>q.k==='sci:scientific-notation'&&!/× 10<sup>/.test(q.a)).forEach(q=>bad.push(q.i+' is not in scientific notation'));
 out.forEach(q=>{const z=text(q.x),y=text(q.p);if(/\b(green|gray|grey|tap|click)\b/i.test(z)||/\d\. \d \d/.test(z)||/× 10 \d/.test(z))console.log('look at',q.i,q.k,z.slice(0,170));if(/\b(tap|click|Type (?:it|sp|the)|drag|select|displayed|on screen|coral|pink)\b/i.test(y))console.log('look at question',q.i,q.k,y.slice(0,170))});
 const inFX=all.filter(q=>q.courses.includes(course)&&exam.test(q.skill)&&!(q.id.slice(10) in FX));if(inFX.length)bad.push('not sorted: '+inFX.map(q=>q.id).join());
 const names=new Set(Object.values(topics).flat().map(t=>t[0]));for(const i in FX)if(!names.has(FX[i]))bad.push('no topic named '+FX[i]+' for '+i);
 const chOf={};for(const ch in topics)topics[ch].forEach(x=>{chOf[x[0]]=ch;x.push(out.filter(q=>q.t===x[0]).length)});const ids=new Set;out.forEach(q=>{if(ids.has(q.i))bad.push('same id twice '+q.i+' '+q.k);ids.add(q.i)});
 let kb=0;for(const ch in topics){const s='/* Built by tools/build-data.js. Do not edit. */\nWSadd('+JSON.stringify(ch)+','+JSON.stringify(out.filter(q=>chOf[q.t]===ch))+');\n';kb+=s.length/1024;fs.writeFileSync(`${D}/${ch}.js`,s)}
 console.log(course,out.length,'questions',Math.round(kb)+' KB');for(const ch in topics)for(const t of topics[ch])console.log(' ',ch,t[1],out.filter(q=>q.t===t[0]).length,t[2].map(k=>k.split(':')[1]+' '+out.filter(q=>q.k===k).length).join(', '))}
/* chapters in the order each course covers them */
const topics=Object.assign({},...Object.values(ALLT)),chapters=Object.fromEntries(Object.keys(topics).map(k=>{const [c,n]=k.split('-'),z=CHS[c].find(z=>z[0]===n);return [k,`Chapter ${n}: ${z[2]}`]}));
fs.writeFileSync(__dirname+'/../data.js','/* Built by tools/build-data.js. Do not edit. */\nwindow.WS='+JSON.stringify({chapters,topics,el:box.PT})+';\n');
console.log(bad.length?'PROBLEMS\n'+bad.join('\n'):'no problems');
