/* Run actual league simulation in the isolated stadium VM harness, without Supabase. */
const fs2=require('node:fs');const source=fs2.readFileSync(require('node:path').join(__dirname,'stadium-smoke.cjs'),'utf8');const header=source.slice(0,source.indexOf('run(`me=\'test_manager\''));
eval(header+String.raw`
(async()=>{
run(\`me='fixture';S={season:1,md:1,nextSim:Date.now()-20*60000,interval:60,tmp:1,nst:true};
clubs=Object.fromEntries(IDS.map(id=>[id,{id,name:id,owner:id==='c01'?me:'',mgr:id==='c01'?'Fixture':'',budget:80000000,formation:'442',lineup:{},players:[],lg:defLg(id),mg:{co:2,ac:2}}]));rcApply(clubs);
const fixtureAll=mkReal(), by=Object.fromEntries(['GK','DEF','MID','FWD'].map(g=>[g,fixtureAll.filter(p=>p.p===g)]));
IDS.forEach(id=>{const c=clubs[id];for(let [g,n] of [['GK',1],['DEF',4],['MID',4],['FWD',2]])for(let k=0;k<n;k++){const p=by[g].shift();ensure(p);c.players.push(p)}slotsOf(c).forEach((sl,i)=>c.lineup[sl.key]=c.players[i].id);c.mg=MGD(c)});
const own=clubs.c01,target=clubs.c02.players[0];own.mg.sc=3;own.mg.em={...own.mg.em,sc:3};globalThis.obTarget=target.id;hcObStart(own,own.mg,S,target,clubs.c02);
const store=Object.fromEntries(IDS.map(id=>['clubs/'+id,cp(clubs[id])]));store['game/state']=cp(S);store['market/pool']={list:[]};globalThis.mockStore=store;
db={doc:p=>({acquire:async()=>({acquired:true}),get:async()=>({exists:!!store[p],data:()=>cp(store[p])}),update:async x=>{store[p]=Object.assign({},store[p],cp(x))},set:async x=>{store[p]=cp(x)},delete:async()=>{delete store[p]}}),collection:col=>({get:async()=>({docs:Object.entries(store).filter(([k])=>k.startsWith(col+'/')).map(([k,v])=>({id:k.split('/')[1],data:()=>cp(v)}))}),add:async x=>{store[col+'/fixture']=cp(x)}})};
ready={s:1,c:1,p:1,m:1};md={};D={status:'done'};pool=[];window._ini=1;\`);
const due=run("mockStore['clubs/c01'].mg.obOrder.dueAt");
await run('playDay({...S})');assert.equal(run("mockStore['clubs/c01'].mg.obOrder.dueAt"),due);run("S=cp(mockStore['game/state']);for(const id of IDS)clubs[id]={...cp(mockStore['clubs/'+id]),id};md.s1_1=mockStore['matches/s1_1'];");
await run('playDay({...S})');assert.equal(run("mockStore['clubs/c01'].mg.obOrder.dueAt"),due);run("S=cp(mockStore['game/state']);S.paused=true;mockStore['game/state']=cp(S);for(const id of IDS)clubs[id]={...cp(mockStore['clubs/'+id]),id};");
await run('maybeScoutClock('+String(due-1)+')');assert(run("!!mockStore['clubs/c01'].mg.obOrder"));await run('maybeScoutClock('+String(due)+')');
const result=JSON.parse(run("JSON.stringify({order:mockStore['clubs/c01'].mg.obOrder,report:mockStore['clubs/c01'].mg.obReports[0],target:mockStore['clubs/c02'].players.find(p=>p.id===obTarget),md:mockStore['game/state'].md,paused:mockStore['game/state'].paused})"));assert.equal(result.order,null);assert.equal(result.report.pid,result.target.id);assert.equal(result.report.lo,result.target.pt);assert.equal(result.report.hi,result.target.pt);assert.equal(result.md,3);assert(result.paused);console.log('Two actual playDays do not shorten observation; clock completes it with exact potential even while paused.');
})().catch(e=>{console.error(e);process.exitCode=1});
`.replace(/\\\x60/g,'\x60'));
