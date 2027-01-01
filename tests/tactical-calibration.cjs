/* Controlled tactical sensitivity study. Actual engine, synthetic identical 72-rated
   players per native role; no external service or live game state. */
const F=require('node:fs'),P=require('node:path');
const src=F.readFileSync(P.join(__dirname,'stadium-smoke.cjs'),'utf8');
const head=src.slice(0,src.indexOf("run(`me='test_manager'"));
eval(head+`
const n=Number(process.env.GAMES||120),seed=Number(process.env.SIM_SEED||20270101);
let randomState=seed>>>0;
context.Math=Object.create(Math);Object.defineProperty(context.Math,'random',{value:()=>{randomState=(randomState+0x6D2B79F5)>>>0;let t=randomState;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}});
context.setseed=(x)=>{randomState=x>>>0};context.baseSeed=seed;
run("S={season:1,md:1,nextSim:Date.now(),paused:false};AUTOF=true;");
run(\`
globalThis.mkTeam=(id,opt)=>{
 const c={id,name:id,owner:'',formation:opt.f||'442',lineup:{},players:[],bench:[],sp:[],style:opt.s||'N',tk:{pr:opt.p||'M',li:opt.l||'M',bu:opt.b||'B'},tr:'N'};
 const sl=slotsOf(c);
 c.players=sl.map((x,i)=>{const p={...newP(x.pos,72,25,25),id:id+'p'+i,dp:x.role,n:id+'p'+i,ft:opt.ft??90,fm:70};ensure(p);p.at=(p.p==='GK'?Array(8):Array(20)).fill(opt.v??72);p.s=ovr(p);p.pt=Math.max(p.s,90);return p});
 if(opt.speed!==undefined)c.players.forEach(p=>{if(p.p==='DEF'){p.at[0]=opt.speed;p.s=ovr(p)}});
 sl.forEach((s,i)=>c.lineup[s.key]=c.players[i].id);return c};
globalThis.oneGame=(a,b,i)=>{const [h,aw]=i%2?[mkTeam('c06',b),mkTeam('c01',a)]:[mkTeam('c01',a),mkTeam('c06',b)];setseed(baseSeed+i*104729);PEND=[];
 const pre=[h,aw].map(c=>rate(c));const r=simMatch(h,aw,pre,null);if(!r)throw Error('engine returned null');
 const [own,opp]=i%2?[aw,h]:[h,aw],[e,d]=i%2?[r.ea,r.eh]:[r.eh,r.ea],gf=i%2?r.ag:r.hg,ga=i%2?r.hg:r.ag;
 const m=i%2?r.ms.a:r.ms.h,o=i%2?r.ms.h:r.ms.a;const before=own.players.filter(p=>p.p!=='GK').reduce((s,p)=>s+p.ft,0)/10;
 upd(own,e,gf-ga);const after=own.players.filter(p=>p.p!=='GK').reduce((s,p)=>s+p.ft,0)/10;
 return {g:gf,ga,xg:m.xg,xa:o.xg,sh:m.sh,sha:o.sh,po:m.po,fo:m.fo,y:m.y,r:m.r,pass:m.pc/m.pa,oc:o.pc/o.pa,off:m.off,offa:o.off,ft:after-before,pts:gf>ga?3:gf===ga?1:0};
};
\`);
const M=[
 ['neutral',{},{}],
 ['offensive',{s:'O'},{}],['defensive',{s:'D'},{}],
 ['high pressing',{p:'H'},{}],['low pressing',{p:'L'},{}],
 ['short passes',{b:'S'},{}],['long balls',{b:'L'},{}],
 ['high line',{l:'H'},{}],['deep line',{l:'T'},{}],
 ['433',{f:'433'},{}],['541',{f:'541'},{}],['424',{f:'424'},{}],['352',{f:'352'},{}],
 ['high line against long',{l:'H'},{b:'L'}],['deep line against long',{l:'T'},{b:'L'}],
 ['high line slow',{l:'H',speed:52},{b:'L'}],['deep line slow',{l:'T',speed:52},{b:'L'}],
 ['high press low fitness',{p:'H',ft:68},{ft:68}],['low press low fitness',{p:'L',ft:68},{ft:68}]
];
const results=[];for(const [name,a,b] of M){if(process.env.FILTER&&!new RegExp(process.env.FILTER).test(name))continue;const arr=[];for(let i=0;i<n;i++){randomState=(seed+i*19477)>>>0;arr.push(run('oneGame('+JSON.stringify(a)+','+JSON.stringify(b)+','+i+')'));}const out={name,n};for(const k of Object.keys(arr[0]))out[k]=Math.round(1000*arr.reduce((s,p)=>s+p[k],0)/n)/1000;console.log(JSON.stringify(out));results.push(out)}
assert.equal(run("pressIntensity([{ft:60}])"),0);
assert.equal(run("pressIntensity([{ft:85}])"),1);
assert.equal(run("pressFitnessCost({pr:'H'},'DEF',45)"),1.5);
assert.equal(run("pressFitnessCost({pr:'L'},'MID',90)"),-2);
assert.equal(run("pressFitnessCost({pr:'H'},'GK',90)"),0);
if(!process.env.FILTER&&n>=120&&seed===20270101){
 const r=Object.fromEntries(results.map(x=>[x.name,x])),hi=r['high pressing'],lo=r['low pressing'],neu=r.neutral,ti=r['high press low fitness'],li=r['high line'],slow=r['high line slow'],deep=r['deep line slow'],short=r['short passes'],long=r['long balls'];
 // Controlled broad relationships, not exact simulation outcomes.
 assert(lo.ft>neu.ft+1.4 && neu.ft>hi.ft+2);
 assert(hi.fo>lo.fo && hi.oc<lo.oc);
 assert(hi.xg-hi.xa>ti.xg-ti.xa+.15);
 assert(li.offa>li.off+.8 && li.off<neu.off+1);
 assert(slow.xa>deep.xa+.1);
 assert(short.po>long.po+4 && short.pass>long.pass+.02);
 assert(r.offensive.xg+r.offensive.xa>r.defensive.xg+r.defensive.xa+.25);
 assert(r['424'].sh>r['541'].sh+1);
 console.log('Tactical sensitivity passed: fatigue, pressing, offside trap, pace-dependent risk, passing, mentality and formations.');
}
if(process.env.OUTPUT)F.writeFileSync(process.env.OUTPUT,JSON.stringify(results,null,2))
`);
