/* Real 48-hour jobs, migration of already paid orders, simultaneous private
   reports on a paused league and deduplication of actual catalogue players. */
const src=require('fs').readFileSync(require('path').join(__dirname,'stadium-smoke.cjs'),'utf8');
eval(src.slice(0,src.indexOf('const baseline=run'))+`
(async()=>{
run(\`(()=>{
const now=Date.now(),start=now-HC_SCOUT_DURATION,one=clubs.c06,two=clubs.c05,third=clubs.c04,fourth=clubs.c03;two.owner='second';third.owner='third';fourth.owner='fourth';
for(const c of [one,two,third,fourth]){c.mg=MGD(c);c.mg.sc=3;c.mg.em={...c.mg.em,sc:3};c.budget=10e6;c.led=[]}
const target=pool[0];scoutStart(one,one.mg,'ANY',20,1,start);scoutStart(two,two.mg,'ANY',20,1,start);hcObStart(third,third.mg,S,target,null,start);
fourth.mg.scm={left:1,pos:'ANY',age:20,real:true,lv:3};fourth.led=[[now-30*3600e3,'Scout losgeschickt, Bericht in 2 Spieltagen',-250000]];
const old={left:1};hcScoutMigrateClock({led:[]},old,'observe',now);globalThis.noLedger=old.dueAt===now+864e5;
S.paused=true;D={status:'done'};globalThis.clockNow=now;
const store=Object.fromEntries(IDS.map(id=>['clubs/'+id,cp(clubs[id])]));store['game/state']=cp(S);store['draft/state']=cp(D);store['market/pool']={list:cp(pool)};globalThis.clockStore=store;
db={doc:p=>({acquire:async()=>({acquired:true}),get:async()=>({data:()=>cp(store[p])}),update:async x=>{store[p]=Object.assign({},store[p],cp(x))}}),collection:col=>({get:async()=>({docs:Object.entries(store).filter(([k])=>k.startsWith(col+'/')).map(([k,v])=>({id:k.split('/')[1],data:()=>cp(v)}))})}),scoutTaken:async()=>[]};
globalThis.syncClock=()=>{for(const id of IDS)clubs[id]={...cp(store['clubs/'+id]),id}};
})()\`);
await run('maybeScoutClock(clockNow-1)');assert(run("clockStore['clubs/c06'].mg.scm&&clockStore['clubs/c05'].mg.scm&&clockStore['clubs/c04'].mg.obOrder"));assert(run("Math.abs(clockStore['clubs/c03'].mg.scm.dueAt-(clockNow+18*3600e3))<2"));assert(run('noLedger'));run('syncClock()');
await run('maybeScoutClock(clockNow)');const result=JSON.parse(run(\`JSON.stringify({one:clockStore['clubs/c06'].mg.scr,two:clockStore['clubs/c05'].mg.scr,report:clockStore['clubs/c04'].mg.obReports[0],legacy:clockStore['clubs/c03'].mg.scm,paused:clockStore['game/state'].paused,cost:clockStore['clubs/c06'].budget})\`));
assert.equal(result.one.length,4);assert.equal(result.two.length,4);assert.equal(new Set([...result.one,...result.two].map(p=>p.id)).size,8);assert(result.report&&result.report.reportedAt);assert(result.legacy);assert(result.paused);assert.equal(result.cost,9750000);
run('syncClock()');await run('maybeScoutClock(clockNow+1)');assert.equal(run("clockStore['clubs/c04'].mg.obReports.length"),1);assert.equal(run("clockStore['clubs/c06'].mg.scr.length"),4);
console.log('Wall-clock scouting: 48 hours exactly, migration preserves paid progress, paused league, distinct simultaneous reports and retry idempotency passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
`);
