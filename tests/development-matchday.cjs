/* Run actual league simulation in the isolated stadium VM harness, without Supabase. */
const fs2=require('node:fs');const source=fs2.readFileSync(require('node:path').join(__dirname,'stadium-smoke.cjs'),'utf8');const header=source.slice(0,source.indexOf('run(`me=\'test_manager\''));
eval(header+String.raw`
(async()=>{
run(\`me='fixture';S={season:1,md:30,nextSim:Date.parse('2027-01-03T17:00:00Z'),interval:60,tmp:1,nst:true};
clubs=Object.fromEntries(IDS.map(id=>[id,{id,name:id,owner:id==='c01'?me:'',mgr:id==='c01'?'Fixture':'',budget:80000000,formation:'442',lineup:{},players:[],lg:defLg(id),mg:{co:2,ac:2}}]));rcApply(clubs);
const fixtureAll=mkReal(), by=Object.fromEntries(['GK','DEF','MID','FWD'].map(g=>[g,fixtureAll.filter(p=>p.p===g)]));
IDS.forEach(id=>{const c=clubs[id];for(let [g,n] of [['GK',1],['DEF',4],['MID',4],['FWD',2]])for(let k=0;k<n;k++){const p=by[g].shift();ensure(p);c.players.push(p)}slotsOf(c).forEach((sl,i)=>c.lineup[sl.key]=c.players[i].id);c.mg=MGD(c)});
const born=clubs.c01.players.find(p=>p.a<30);born.bd='2005-01-03';born.a=21;born.dy={a:21,d:0,m:0,n:0,g:0,t:0};born.dv=2; born.pt=Math.max(born.s+3,born.pt);born.bp=born.pt;born.xp=0;globalThis.bornId=born.id;
const steady=clubs.c02.players.find(p=>p.a<30);steady.bd='2005-10-12';steady.a=21;steady.dy={a:21,d:0,m:0,n:0,g:0,t:0};globalThis.steadyId=steady.id;
const store=Object.fromEntries(IDS.map(id=>['clubs/'+id,cp(clubs[id])]));store['game/state']=cp(S);store['market/pool']={list:[]};globalThis.mockStore=store;
db={doc:p=>({get:async()=>({exists:!!store[p],data:()=>cp(store[p])}),update:async x=>{store[p]=Object.assign({},store[p],cp(x))},set:async x=>{store[p]=cp(x)},delete:async()=>{delete store[p]}}),collection:col=>({get:async()=>({docs:Object.entries(store).filter(([k])=>k.startsWith(col+'/')).map(([k,v])=>({id:k.split('/')[1],data:()=>cp(v)}))}),add:async x=>{store[col+'/fixture']=cp(x)}})};
ready={s:1,c:1,p:1,m:1};md={};D={status:'done'};pool=[];window._ini=1;\`);
await run('playDay({...S})');const result=JSON.parse(run(\`JSON.stringify({season:mockStore['game/state'].season,md:mockStore['game/state'].md,born:mockStore['clubs/c01'].players.find(p=>p.id===bornId),steady:mockStore['clubs/c02'].players.find(p=>p.id===steadyId),match:mockStore['matches/s1_30']?.r?.length})\`));assert.equal(result.season,2);assert.equal(result.md,1);assert.equal(result.match,24);assert.equal(result.born.a,22);assert.equal(result.steady.a,21);assert(result.born.xp>0);assert(result.born.dt==='1:30');console.log('Real league simulation: season rollover does not age everyone; actual birthday, match EXP and one team training per matchday passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
`.replace(/\\\x60/g,'\x60'));
