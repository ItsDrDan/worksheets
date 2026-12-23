/* Builds data.js from ../questionbank (questions) and ../finalexam (figure drawing code).
   Run: node tools/build-data.js        Never edit data.js or the files in data/ by hand.
   data.js = chapters and topics; data/3A-1.js and so on = the questions, loaded only when that chapter is picked.
   Every topic lists the kinds of questions in it. Version B takes its question from the same kind as version A. */
const fs=require('fs'),path=require('path'),vm=require('vm'),R=path.join(__dirname,'..','..');
const all=[];for(const f of fs.readdirSync(R+'/questionbank/bank'))all.push(...JSON.parse(fs.readFileSync(R+'/questionbank/bank/'+f)));
const FX=JSON.parse(fs.readFileSync(__dirname+'/exam-topics.json')); // Final Boss questions sorted by hand
/* figures: take the functions from Final Boss so there is only one copy of the drawing code */
const src=fs.readFileSync(R+'/finalexam/index.html','utf8').split('\n'),grab=n=>{const a=src.findIndex(l=>l.startsWith('function '+n+'(')||l.startsWith('const '+n+'='));if(a<0)throw Error('no '+n);let s=src[a],i=a;for(;;){try{new vm.Script(s);return s}catch(e){s+='\n'+src[++i];if(i-a>300)throw Error('parse '+n)}}};
// Pictures have to read on a black and white copier.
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
  if(/\bneut:exam|\bnet:exam/.test(o.k))for(const s in by)[...by[s]].slice(1).forEach(c=>{o.f=o.f.split(`fill="${c}"`).join('fill="#fff"')});
  if(o.i==='3439fcc6'){const c=o.f.match(/<circle cx="([\d.]+)" cy="([\d.]+)" r="[\d.]+" fill="[^"]+"[^>]*\/><text[^>]*>C</),X=+c[1],Y=+c[2],dx=105-X,dy=152-Y;
   o.f=o.f.replace(/<circle cx="([\d.]+)" cy="([\d.]+)"([^>]*\/>)<text x="([\d.]+)" y="([\d.]+)"([^>]*)>([OC])</g,(m,a,b,r,x,y,s,l,at,all)=>at>all.indexOf('</svg>')||Math.hypot(a-X,b-Y)>17?m:`<circle cx="${(+a+dx).toFixed(1)}" cy="${(+b+dy).toFixed(1)}"${r}<text x="${(+x+dx).toFixed(1)}" y="${(+y+dy).toFixed(1)}"${s}>${l}<`)}}
 if(/Phase diagram of water/.test(o.p))o.p=o.p.replace(/<text[^>]*>(?:<tspan[^>]*>)?(?:SUPER-?|CRITICAL)[\s\S]*?<\/text>/g,'');
}
const box=vm.createContext({});vm.runInContext(['FS','svgSub','svgT','PCOL','niceTicks','seedRand','fTable','fPlot','molParticle','fParticles','fScale','fTargets','fPtGrid','fOrbitals','fSpectrum','esc','rxLab','MOLU','molSVG','skelSVG','attrEsc','molDesc','arrowDesc'].map(grab).join('\n').replace(/^const /gm,'var ')+'\nvar draw=f=>({table:fTable,plot:fPlot,particles:fParticles,cylinder:fScale,buret:fScale,ruler:fScale,balance:fScale,targets:fTargets,ptgrid:fPtGrid,orbitals:fOrbitals,spectrum:fSpectrum,eq:f=>`<div class="eqn">${f.text}</div>`})[f.type](f);',box);
const L={'#3b82b4':'B','#e0675a':'R'};
const tint=c=>/^#[0-9a-f]{6}$/i.test(c)?'#'+[1,3,5].map(i=>Math.round(255-(255-parseInt(c.slice(i,i+2),16))*.5).toString(16).padStart(2,'0')).join(''):c;
const fig=f=>{f=JSON.parse(JSON.stringify(f));if(f.key)for(const k in f.key)if(!f.key[k].q){if(f.key[k].n)f.key[k].q=k.length<3?k:'';else f.key[k].q=L[f.key[k].c]||''}
 if(f.key)for(const k in f.key)f.key[k].c=tint(f.key[k].c);/* light fills and dark letters, so it still reads on a black and white copier */
 return f.key?box.draw(f).replace(/fill="#fff" font-family/g,'fill="#2d3f4b" font-family'):box.draw(f)};
/* skill: work space 0/1/2, or [work space, only prompts that match, but not those that match] */
const T={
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
  ['fission','Fission and fusion',{'nuclear.fission-fusion':0,exam:0}]]};
/* official titles, the same ones the resource library and Study Hub use */
const CH=JSON.parse(fs.readFileSync(R+'/resources/index.html','utf8').match(/"chapters":(\{"3A":\[\[.*?\]\])/)[1]+'}')['3A'].filter(c=>+c[0]);
vm.runInContext(grab('PT').replace('const ','var '),box);if(box.PT.length!==118)throw Error('periodic table is not complete');
const text=h=>String(h).replace(/<sup>/g,'^').replace(/<br\s*\/?>|<\/(div|p|li)>/g,' ').replace(/<[^>]*>/g,'').replace(/&times;/g,'×').replace(/&minus;/g,'−').replace(/&nbsp;/g,' ').replace(/&deg;/g,'°').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
const sup=e=>`<sup>${String(e).replace('-','−')}</sup>`;
const num=(v,sf)=>{v=+v;const a=Math.abs(v);if(a&&(a>=1e5||a<1e-3)){const [m,e]=(sf?v.toExponential(sf-1):v.toExponential()).split('e');return `${m} × 10${sup(+e)}`.replace('-','−')}
 let s=sf?(+v.toPrecision(sf)).toFixed(Math.max(0,sf-1-Math.floor(Math.log10(a||1)))):String(v);if(sf&&a>=1&&!s.includes('.')){const z=s.match(/0+$/);if(z&&s.length===sf)s+='.';else if(z&&s.replace(/0+$/,'').length<sf){const [m,e]=v.toExponential(sf-1).split('e');return `${m} × 10${sup(+e)}`.replace('-','−')}}return s.replace('-','−')};
const val=s=>{s=text(String(s).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g,m=>'^'+[...m].map(c=>'0123456789-'['⁰¹²³⁴⁵⁶⁷⁸⁹⁻'.indexOf(c)]).join(''))).replace(/−/g,'-').replace(/,/g,'');const m=s.match(/-?\d*\.?\d+(?:\s*×\s*10\^?(-?\d+))?/);return m?parseFloat(m[0])*(m[1]?10**+m[1]:1):NaN};
/* unrounded answers: use the rounded value the explanation ends with */
const near=(x,a)=>{const l=[...text(x).matchAll(/([-−]?)(\d[\d,]*\.?\d*)(?:\s*×\s*10\^?([-−]?\d+))?/g)].map(m=>{const e=m[3]&&m[3].replace('−','-');return [parseFloat(m[2].replace(/,/g,''))*(e?10**+e:1)*(m[1]&&a<0?-1:1),(a<0?'−':'')+m[2].replace(/[.,]$/,'')+(e?' × 10'+sup(e):''),m[2].replace(/[.,]|^0\.0*/g,'').length]}).filter(z=>Math.abs(z[0]-a)<=.006*Math.abs(a)&&z[2]<=5);return l.length?l[l.length-1][1]:''};
/* the bank's sig fig explanations lost their colors: put the exponent, the marked digit and the spacing back */
const tidy=h=>String(h).replace(/× 10 ([-−]?\d+)( \.)?/g,(m,e,p)=>'× 10'+sup(e.replace('−','-'))+(p?'.':'')).replace(/\d (?:[\d.] )+(?=has \d+ (?:sig|significant))/g,m=>m.replace(/ /g,'')+' ').replace(/\d \. (?:\d )+(?=× 10)/g,m=>m.replace(/ /g,'')+' ')
 .replace(/(Keep [^:]*: )(\S*?) ?(\d) (\S*?)(\.? The next digit)/g,(m,a,b,c,d,e)=>`${a}${b}<u>${c}</u>${d}${e}`).replace(/(= -?[\d.]*) (\d)(?: (\d+))?(?= ?[:(])/g,(m,a,b,c)=>`${a}<u>${b}</u>${c||''}`)
 .replace(/ ?Green digits count; gray (\w)/g,(m,c)=>' '+c.toUpperCase()).replace(/ ?Green digits count\./g,'').replace(/ +([.,:])(?=\s|$)/g,'$1');
const out=[],used=new Set,bad=[],EL=new Set(box.PT.map(e=>e[1]));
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
 s=s.replace(/<span[^>]*aria-label="yields"[^>]*>[^<]*<\/span>/g,'<span style="margin:0 4px">→</span>').replace(/ \(introductory Lewis model\)/g,'').replace(/^Right, that is how/,'That is how').replace(/<sup[^>]*>(\d+)<\/sup><sub[^>]*>([−+-]?\d+)<\/sub>(?=(?:<[^>]*>)*[A-Zeγβαnp])/g,(m,a,b,i,all)=>/ss pre">$|column[^>]*>$/.test(all.slice(0,i))?m:`<span class="ss pre"><sup>${a}</sup><sub>${b.replace('-','−')}</sub></span>`).replace(/(<\/b>\. )([a-z])/g,(m,a,b)=>a+b.toUpperCase());
 const sv=[];s=s.replace(/<svg[\s\S]*?<\/svg>/g,m=>{sv.push(m);return '\u0001'+(sv.length-1)+'\u0002'});
 s=s.replace(/<br\s*\/?>\s*(?:Type it like|(?:Type|Write) the formula with)[\s\S]*$/,'').replace(/(?:<p>)?\s*(?:Tap|Click) each box to cycle[^<]*(?:<\/p>)?/g,'').replace(/<p>\s*Select the best answer\.\s*<\/p>|Select the best answer\.\s*/g,'').replace(/<b>Enter:<\/b>/g,'<b>Find:</b>').replace(/<p>\s*<b>Prediction:<\/b>\s*<\/p>\s*$/,'').replace(/The pink dot is/g,'The large dot is')
  .replace(/🧪\s*From the lab practical\s*·\s*Exp \w+/g,'').replace(/(\p{Extended_Pictographic}\uFE0F?\s*Patient case)(?!:)/gu,'$1:').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]+\s*(?!\d*[()])/gu,m=>/^[↔→←⇌©®™]/.test(m)?m:'').replace(/for atomic ([A-Z])([a-z]+) \((\w+)\)/,(m,a,b,c)=>`for ${/[AEIO]/.test(a)?'an':'a'} ${a.toLowerCase()}${b} (${c}) atom`).replace(/orbital energy diagram/g,'orbital diagram').replace(/Which color best matches the activity’s reference\?/,'What color is it?').replace(/is the activity’s representative wavelength for/,'light is').replace(/ \(no noble-gas shorthand\)\./,' Do not use the noble-gas shorthand.')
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
 const F=(q.type==='finalboss-mc'?(d.f||[]).map(fig).join('')+(d.s?`<div class="mols">${d.s.map(m=>`<span class="mol">${box.molSVG(m)}${m.cap?`<b>${m.cap}</b>`:''}</span>`).join('')}</div>`:''):'');if(F)o.f=F;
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
 else if(q.type==='oxidation-chart'){const n=v=>v>0?'+'+v:String(v).replace('-','−'),a=atoms(d.f),k=Object.keys(d.states),c=(String(d.f).split('^')[1]||'0'),ch=c==='0'?0:(c.endsWith('-')?-1:1)*(parseInt(c)||1),sum=k.reduce((s,e)=>s+a[e]*d.states[e],0);if(sum!==ch||k.length!==Object.keys(a).length)bad.push(q.id+' oxidation sum '+d.f);
  o.p=`Write the oxidation number of each element in <b>${chem(d.f)}</b>.${d.note&&/AVERAGE/.test(d.note)?' Give the average for sulfur.':''}`;o.l=k;o.s=d.f;o.a=k.map(e=>`${e} ${n(d.states[e])}`).join(', ');o.x=(d.note?chemText(d.note).replace(/^Enter the AVERAGE sulfur oxidation state \(\+2\)\./,'The average for sulfur is +2.')+' ':'')+`<b>Check:</b> ${k.map(e=>`${a[e]}(${n(d.states[e])})`).join(' + ')} = ${n(sum)}, ${ch?'the charge on the ion':'because the compound is neutral'}.`;o.h='Start with the elements you know: O is usually −2, H is usually +1, group 1 is +1. The numbers add up to the overall charge.'}
 else done=0;
 if(done);else if(/mc$/.test(q.type)){const c=d.cs?q.choices.map((z,i)=>box.molSVG(d.cs[i])):((q.html||{}).choices)||q.choices,a=q.choices.indexOf(q.answer);if(a<0)bad.push(q.id+' answer not in choices');[o.c,o.a]=trim(c.map(z=>fix(z)[0]),a);o.w=q.skill.startsWith('finalexam')?(q.calc&&w?w:0):(/^(thermochemistry\.(specific-heat|phase-change-heat)|stoichiometry\.learn-(limit|recipe)|gaslaws\.molar-mass|acidbase\.calc)$/.test(q.skill)?w:0)}
 else if(q.type==='number'){let d;
  if(q.skill.startsWith('metric.')&&q.unit){const m=[...x.matchAll(/<b>([^<]*(?:<sup>[^<]*<\/sup>[^<]*)*)<\/b>/g)].map(m=>m[1]).filter(z=>/\d/.test(z));d=m[0]&&m[0].split(' = ').map(z=>z.trim());if(d){const v=Math.abs(+q.answer);d=d.length>1&&v<1e5&&v>=1e-3?d[1]:d[0]}}
  if(q.skill.startsWith('algebratrainer.')){const m=[...x.matchAll(/<b[^>]*>([^<]*\d[^<]*)<\/b>/g)].pop();if(m)d=m[1].trim()}
  if(!d&&!/^(sigfig|metric|dosage|algebratrainer)\./.test(q.skill)&&(!q.sigfigs||String(q.answer).replace(/[-.]|e.*$/g,'').replace(/^0+/,'').length>4)){const z=near(x,+q.answer);if(z)d=z+(q.unit?' '+q.unit:'');else if(String(q.answer).replace(/[-.]|e.*$/g,'').replace(/^0+/,'').length>4)d=num(q.answer,q.sigfigs||3)+(q.unit?' '+q.unit:'')}
  if(!d||isNaN(val(d)))d=(/^[\d.,−-]+$/.test(q.answer)&&typeof q.answer==='string'?q.answer:num(q.answer,q.skill==='sigfig.count'?0:q.sigfigs))+(q.unit?' '+q.unit:'');
  if(q.skill==='sigfig.scientific-notation'){const [m,e]=(+q.answer).toExponential(q.sigfigs-1).split('e');d=`${m} × 10${sup(+e)}`.replace(/^-/,'−')}
  if(q.skill==='redox.oxidation-numbers')d=(+q.answer>0?'+':'')+d;o.a=fix(d)[0].replace(/ %$/,'%');if(q.unit)o.u=fix(q.unit)[0];const v=val(d),e=+q.answer,tol=Math.max(q.tolerance||0,.006,q.sigfigs?.6*10**(1-q.sigfigs):0);if(!(Math.abs(v-e)<=tol*Math.abs(e)+1e-12)&&num(e,(d.match(/^[^ ]*/)[0].replace(/[.,−-]|^0\.0*/g,'')).length)!==num(v,(d.match(/^[^ ]*/)[0].replace(/[.,−-]|^0\.0*/g,'')).length))bad.push(`${q.id} shows ${text(d)} but the answer is ${e}`)}
 else {o.a=chem(q.answer);if(q.skill==='moles.formula'||q.skill==='stoichiometry.gas')o.w=w}
 if(/^(ionicformula|polyatomic)\./.test(q.skill)){const m=text(x).split(' = ');o.s=(m[0]||'').toLowerCase()}
 /* s = subject (element or prefix): one sheet never asks about the same one twice */
 o.p=figLast(o.p);if(q.skill==='IMF.tonicity')o.p=o.p.replace(/<div style="[^"]*">/g,'<div>');if(q.skill==='equilibrium.equilibrium-in-real-life')o.p=o.p.replace(/^(<div[^>]*>\s*)<span[^>]*>[^<]{3,24}<\/span>\s*/,'$1');
 if(q.skill==='gaslaws.gas-stoichiometry')o.p=o.p.replace(/^([^:<]*(?:<[^>]*>[^:<]*)*?): (.*?)(<div><span class="rxn">[\s\S]*<\/span><\/div>)$/,'$1:$3<div style="">$2</div>');
 if(/looks like the tube/.test(text(o.p)))return;/* needs color */
 if(/^(a9af4fd1|672969c0|7233a4c0|09e01d8f|ba3f4a15|66ad1655|aad8ee09|e3f9c7ce|dc65dfe7|d4992b26)$/.test(o.i))return;/* CHEM 1A/1B level: work, ΔE, bomb calorimeter, ΔHf°, electrochemical cells */
 // subscripts drawn at a fixed size, and text split up inside a flex row, both print flat
 for(const k of ['p','f','x','a'])if(typeof o[k]==='string')o[k]=o[k].replace(/<(su[bp]) style="font-size:[^"]*">/g,'<$1>').replace(/(<div style="display:flex[^"]*">)([^<>]*[A-Za-z0-9]<su[bp]>[^<]*<\/su[bp]>[^<]*)/g,'$1<span>$2</span>');
 const nuc=s=>s.replace(/<sup>(\d+)<\/sup>(?:([₋₊])<sub>|<sub>([−+]?))(\d+)<\/sub>(?=(?:<[^>]*>)*[A-Zeγβαnp])/g,(m,a,u,v,b,i,all)=>/ss pre">$/.test(all.slice(0,i))?m:`<span class="ss pre"><sup>${a}</sup><sub>${u==='₋'?'−':u==='₊'?'+':v||''}${b}</sub></span>`);
 for(const k of ['p','x','a','h'])if(typeof o[k]==='string')o[k]=nuc(o[k]);if(o.c)o.c=o.c.map(nuc);
 if(o.c)o.c=o.c.map(c=>c.replace(/<(su[bp]) style="font-size:[^"]*">/g,'<$1>'));
 gray(o);if(/pbox/.test(o.p))o.p=o.p.replace('<div><svg','<div style="margin:6px 0"><svg');
if(q.skill.startsWith('thermochemistry.'))for(const f of['p','x','h'])if(o[f])o[f]=o[f].split(/(<svg[\s\S]*?<\/svg>|<[^>]*>)/).map((z,i)=>i%2?z:z.replace(/\b(c)(ice|liquid|steam|solid|gas)\b|\b(q)(\d|total|metal|water)\b|(?<![A-Za-zΔ])(T)([if])\b/g,(m,a,b,c,d,e,f)=>(a||c||e)+'<sub>'+(b||d||f)+'</sub>')).join('');
 if(q.skill.startsWith('lewisstructures.'))o.p=o.p.replace(/<(b|strong)>([A-Z])([a-z][^<]*)<\/\1>(?= \()/g,(m,t,a,b)=>`<${t}>${a.toLowerCase()}${b}</${t}>`);
 const pt=text(p);if(q.skill.startsWith('metric.')&&!q.unit)o.s=text(x).split(' ')[0];
 if(q.skill.startsWith('elements.')){const m=pt.match(/\(([A-Z][a-z]?)\)/)||pt.match(/symbol ([A-Z][a-z]?)\b/);o.s=m?m[1]:q.skill.endsWith('nametosymbol')?q.answer:''}
 o.m=pt.replace(/[\d.,×^−-]+/g,'#').slice(0,60);
 const k=text(o.p)+(o.f||'')+(o.c||'').toString();if(used.has(k))return;used.add(k);out.push(o)}
const topics={},TY={num:'number',mc:'mc',input:'quantum-configinput',box:'quantum-orbital',chart:'oxidation-chart'};
function pickKind(q,k,o){const [s,m]=k.split('#');if(s==='reactions')return q.type==='reaction';return s.split('+').includes(q.skill)&&(!m||q.type===TY[m])&&(!Array.isArray(o)||o[1].test(text(q.prompt)))}
for(const ch in T){topics[ch]=T[ch].map(([id,name,kinds])=>{const ks=[];for(const k in kinds){let l=k==='exam'?all.filter(q=>FX[q.id.slice(10)]===id&&q.id.startsWith('finalexam-')):all.filter(q=>q.courses.includes('3A')&&q.chapters.includes(ch)&&pickKind(q,k,kinds[k]));if(k==='exam'&&id==='avg'&&0)l=[];
  if(!l.length)bad.push('empty '+id+' '+k);const kk=id+':'+k.split('.').pop();const n=out.length;l.forEach(q=>add(q,id,kk,Array.isArray(kinds[k])?kinds[k][0]:kinds[k]));if(out.length>n)ks.push(kk)}return [id,name,ks]})}
out.filter(q=>q.k==='sci:scientific-notation'&&!/× 10<sup>/.test(q.a)).forEach(q=>bad.push(q.i+' is not in scientific notation'));
out.forEach(q=>{const z=text(q.x);if(/\b(green|gray|grey|tap|click)\b/i.test(z)||/\d\. \d \d/.test(z)||/× 10 \d/.test(z))console.log('look at',q.i,q.k,z.slice(0,170))});
const inFX=all.filter(q=>q.courses.includes('3A')&&/^finalexam\.3a\./.test(q.skill)&&!(q.id.slice(10) in FX));if(inFX.length)bad.push('not sorted: '+inFX.map(q=>q.id).join());
const chOf={};for(const ch in topics)topics[ch].forEach(x=>{chOf[x[0]]=ch;x.push(out.filter(q=>q.t===x[0]).length)});const ids=new Set;out.forEach(q=>{if(ids.has(q.i))bad.push('same id twice '+q.i);ids.add(q.i)});
const D=__dirname+'/../data';fs.mkdirSync(D,{recursive:true});let kb=0;for(const ch in topics){const s='/* Built by tools/build-data.js. Do not edit. */\nWSadd('+JSON.stringify(ch)+','+JSON.stringify(out.filter(q=>chOf[q.t]===ch))+');\n';kb+=s.length/1024;fs.writeFileSync(`${D}/${ch}.js`,s)}
fs.writeFileSync(__dirname+'/../data.js','/* Built by tools/build-data.js. Do not edit. */\nwindow.WS='+JSON.stringify({chapters:Object.fromEntries(CH.map(c=>['3A-'+c[0],`Chapter ${c[0]}: ${c[2]}`])),topics,el:box.PT})+';\n');
console.log(out.length,'questions',Math.round(kb)+' KB');for(const ch in topics)for(const t of topics[ch])console.log(' ',ch,t[1],out.filter(q=>q.t===t[0]).length,t[2].map(k=>k.split(':')[1]+' '+out.filter(q=>q.k===k).length).join(', '));console.log(bad.length?'PROBLEMS\n'+bad.join('\n'):'no problems');
