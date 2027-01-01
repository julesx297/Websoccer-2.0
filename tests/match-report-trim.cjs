/* Match report: no shot maps, heatmaps or pass networks; all actual match
   statistics and player notes survive, including older stored match records. */
const F=require('node:fs'),P=require('node:path');
const src=F.readFileSync(P.join(__dirname,'stadium-smoke.cjs'),'utf8');
let head=src.slice(0,src.indexOf("run(`me='test_manager'"));
if(process.env.HC_BASELINE_ENGINE){
  head=head.replace("run(fs.readFileSync(p,'utf8'),p)","run(fs.readFileSync(p==='js/engine.js'?process.env.HC_BASELINE_ENGINE:p,'utf8'),p)");
}
eval(head+String.raw`
const crypto=require('node:crypto'),seed=172901;let randomState=seed;
context.Math=Object.create(Math);context.Math.random=()=>{randomState=(randomState+0x6D2B79F5)>>>0;let t=randomState;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
context.setseed=n=>randomState=n>>>0;
run("S={season:1,md:1,nextSim:Date.now(),paused:false};AUTOF=true;me='fixture'");
run(\`
globalThis.mkTeam=(id,opt)=>{const c={id,name:id,owner:'',formation:opt.f,players:[],lineup:{},bench:[],sp:[],style:opt.s,tk:{pr:opt.p,li:opt.l,bu:opt.b},tr:'N'};
const sl=slotsOf(c);c.players=sl.map((x,i)=>{const p={...newP(x.pos,72,25,25),id:id+'p'+i,dp:x.role,n:id+'p'+i,ft:90,fm:70};ensure(p);p.at=(p.p==='GK'?Array(8):Array(20)).fill(72);p.s=ovr(p);p.pt=Math.max(p.s,90);return p});sl.forEach((s,i)=>c.lineup[s.key]=c.players[i].id);return c};
globalThis.runMatch=(i)=>{setseed(172901+i*104729);PEND=[];const a=mkTeam('c01',{f:['442','433','541','424'][i%4],s:['N','O','D'][i%3],p:['L','M','H'][i%3],l:['N','H','T'][i%3],b:['S','B','L'][i%3]}),b=mkTeam('c06',{f:'442',s:'B',p:'M',l:'M',b:'B'});const r=simMatch(a,b,[rate(a),rate(b)],null);if(!r)throw Error('Engine returned no result');
const no1=upd(a,r.eh,r.hg-r.ag),no2=upd(b,r.ea,r.ag-r.hg);return {r,a,b,no1,no2,pend:PEND}};
\`);
const digest=crypto.createHash('sha256');let shots=0,penalties=0,last;
for(let i=0;i<240;i++){const o=run('runMatch('+i+')'),{r}=o;shots+=r.ms.h.sh+r.ms.a.sh;penalties+=r.eh.concat(r.ea).filter(e=>e[1]==='g'&&e[7]==='p').length;
  if(!process.env.HC_BASELINE_ENGINE){for(const k of ['sh','hm','pn','av'])assert(!(k in r.ms),'no obsolete map data: '+k)}
  assert(r.ms.h.pa>0&&r.ms.a.pa>0);assert(r.ms.h.po+r.ms.a.po===100);
  digest.update(JSON.stringify({g:[r.hg,r.ag],e:[r.eh,r.ea],mins:[r.eh.mins,r.ea.mins],performance:[r.eh.performance,r.ea.performance],stats:[r.ms.h,r.ms.a,r.ms.p],notes:[o.no1,o.no2],p:[o.a.players,o.b.players],pend:o.pend}));
  last=o;
}
assert(shots>0);assert(penalties>0);
context.lastTest=last;
run(\`clubs={c01:lastTest.a,c06:lastTest.b};const r=lastTest.r;window.rr=['c01','c06',r.hg,r.ag,[...r.eh,...r.ea],[lastTest.no1,lastTest.no2],null,r.ms];window.reportA=reportHTML(rr,'c01','c06');rr[7]={...rr[7],sh:[[],[]],hm:[[],[]],pn:[[],[]],av:[{},{}]};window.reportB=reportHTML(rr,'c01','c06');\`);
const html=run('reportB');assert.equal(run('reportA'),html);
for(const label of ['Ballbesitz','Torschüsse','Torchancen (xG)','Pässe','Passquote','Passstärkste Spieler','Gelbe Karten','Rote Karten'])assert(html.includes(label),label);
for(const label of ['Schusskarte','Heatmap','Passnetz','rpFld','id="rpf"','Spielfeld'])assert(!html.includes(label),label);
assert(run("notesHTML(rr,'c01','c06').includes('Spielnoten')"));console.log('DETERMINISTIC RESULT',digest.digest('hex'),'shots',shots,'penalties',penalties);
`.replace(/\\\x60/g,'\x60'));
