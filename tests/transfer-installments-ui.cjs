/* Offline frontend regression for the actual installment menu and RPC routing. */
const F=require('node:fs'),P=require('node:path');
const src=F.readFileSync(P.join(__dirname,'stadium-smoke.cjs'),'utf8');
const head=src.slice(0,src.indexOf("run(`me='test_manager'"));
eval(head+`
(async()=>{
run(\`me='buyer';S={season:1,md:4,nst:true,nextSim:Date.now()+3600000};D={status:'done'};clubs={c01:{id:'c01',name:'Buyer',owner:'buyer',budget:90000000,players:[],formation:'442',lineup:{},mg:{}},c02:{id:'c02',name:'Seller',owner:'seller',budget:10000000,players:[],formation:'442',lineup:{},mg:{}}};globalThis.p=Object.assign(newP('FWD',85,24,28),{id:'p0',n:'Testspieler',v:80000000});ensure(p);clubs.c02.players=[p];ready={s:1,c:1,p:1,m:1};offers=[];window._ini=1;
globalThis.rpcCalls=[];db={installmentOffer:async(...a)=>rpcCalls.push(['offer',...a]),installmentAccept:async(id)=>{rpcCalls.push(['accept',id]);return ''},installmentClose:async(...a)=>rpcCalls.push(['close',...a]),doc:k=>({update:async v=>rpcCalls.push(['update',k,v])}),collection:k=>({get:async()=>({docs:offers.map(o=>({id:o.id,data:()=>o}))}),add:async v=>rpcCalls.push(['add',k,v])})};
\`);
assert(run('installmentChoice(clubs.c02,80000000)').includes('oaInst'));
assert.equal(run('installmentMinCash(clubs.c01,80000000)'),50000000);
assert(run('installmentPreviewText(clubs.c01,150000000)').includes('93,75 Mio'));
run("showP('p0')");
assert(el('#dlg').innerHTML.includes('oaInst')&&el('#dlg').innerHTML.includes('Mindestbudget'));
const orig=document.querySelector;const choice={checked:true},amount={value:'80000000'},preview={textContent:''};
document.querySelector=s=>s==='#oa'?amount:s==='#oaInst'?choice:s==='#oaInstPreview'?preview:orig(s);
run('installmentPreview()');assert(preview.textContent.includes('40 Mio'));
await run("sendOffer('p0','c02')");
assert.deepEqual(JSON.parse(run('JSON.stringify(rpcCalls[0])')),['offer','c01','c02','p0',80000000]);
run("globalThis.io={id:'inst-test',from:'c01',to:'c02',pid:'p0',pn:'Testspieler',amt:80000000,st:'open',inst:true};offers=[io]");
const h=run("hcOffCard(io,clubs.c02,'in')");
assert(h.includes('Ratenzahlung')&&h.includes('40 Mio')&&h.includes('Saison +1')&&!h.includes('Gegenangebot'));
assert(run("cpReady({...io,st:'inst_open',cp:1,due:0})"));
assert.equal(await run('transfer(io)'),'');
assert.deepEqual(JSON.parse(run('JSON.stringify(rpcCalls[1])')),['accept','inst-test']);
await run("cancelOffer('inst-test')");
assert.deepEqual(JSON.parse(run('JSON.stringify(rpcCalls[2])')),['close','inst-test',false]);
run("clubs.c01.installments=[{dir:'out',other:'c02',pn:'Testspieler',r2:20000000,r3:20000000,paid:0,next:20000000,season:1}]");
assert(run('installmentFinance(clubs.c01)').includes('Offene Transferraten'));
assert.equal(run('installmentMinCash(clubs.c01,80000000)'),60000000);
const s=F.readFileSync('js/state.js','utf8');assert(s.includes("o.inst&&o.st==='inst_open'"));
run("offers=[{id:'failed-old',from:'c01',to:'c02',st:'failed',inst:true,cp:1},{id:'other',from:'c02',to:'c01',st:'failed',inst:true,cp:1},{id:'human-rejection',from:'c01',to:'c02',st:'rejected',inst:true}]");
await run('hcClearFailedInstallments(true)');await run('hcClearFailedInstallments(true)');assert.equal(run("rpcCalls.filter(x=>x[0]==='close'&&x[1]==='failed-old').length"),1);assert.equal(run("rpcCalls.filter(x=>x[0]==='close'&&(x[1]==='other'||x[1]==='human-rejection')).length"),0);
console.log('Installment UI: player profile, live reserve preview, distinct offer terms, atomic RPC routing, cancellation and finance panel passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
`);
