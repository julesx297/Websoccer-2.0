/* Complete restart and re-claim regression in an isolated VM. No live DB. */
const fs=require('fs'),path=require('path'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'stadium-smoke.cjs'),'utf8'),header=src.slice(0,src.indexOf("run(`me='test_manager'"));
eval(header+`
(async()=>{
context.confirm=()=>true;
run(\`me='ownerA';ADM=me;window._ini=1;D={status:'done',startedAt:1};S={season:1,md:1,paused:true,nextSim:9e15,nst:true,fan0:80};ready={s:1,c:1,p:1,m:1};
clubs=Object.fromEntries(IDS.map(id=>[id,{id,name:id,owner:id==='c06'?'ownerA':id==='c20'?'ownerB':'',mgr:id==='c06'?'Name A':id==='c20'?'Name B':'',budget:1,formation:'442',lineup:{},players:[{id:'p'+id}],lg:defLg(id),nt:{secret:'old private note'},wl:['p1']}]));
rcApply(clubs);
const store=new Map(Object.values(clubs).map(c=>['clubs/'+c.id,cp(c)]));store.set('game/state',cp(S));store.set('draft/state',cp(D));store.set('config/admin',{uid:me});store.set('draft/error',{msg:'stale'});store.set('dpicks/k1',{n:1});store.set('matches/s1_1',{r:[]});store.set('market/pool',{list:[{id:'old'}]});store.set('market/reserve',{list:[{id:'old2'}]});store.set('game/stars',{list:[{id:'old3'}]});
globalThis.calls=[];globalThis.sdb=store;globalThis.refresh=()=>{S=cp(store.get('game/state'));D=cp(store.get('draft/state'));clubs=Object.fromEntries(IDS.map(id=>[id,cp(store.get('clubs/'+id))]));rcApply(clubs);cf=null;render()};
let release=false,gate=false;
db={doc:p=>({get:async()=>({exists:store.has(p),data:()=>cp(store.get(p))}),set:async x=>{calls.push([p,'set',x.status||'']);store.set(p,cp(x));if(p==='draft/state'&&x.status==='resetting')gate=freeClaimIds(clubs,x).length===0},update:async x=>{calls.push([p,'update']);store.set(p,{...cp(store.get(p)||{}),...cp(x)})},delete:async()=>{calls.push([p,'delete']);store.delete(p)},acquire:async x=>({acquired:true})}),collection:col=>({get:async()=>({docs:[...store.entries()].filter(([k])=>k.startsWith(col+'/')).map(([k,v])=>({id:k.split('/')[1],data:()=>cp(v)}))})}),adminLogAdd:async()=>true};
globalThis.wasGate=()=>gate;
\`);
await run('admDraftReset()');
assert.equal(run("sdb.get('draft/state').status"),'lobby');
assert.equal(run("sdb.get('config/admin').uid"),'ownerA');
assert(run("IDS.every(id=>{const c=sdb.get('clubs/'+id);return c.owner===''&&c.mgr===''&&c.players.length===0&&c.wl.length===0&&Object.keys(c.nt).length===0})"));
assert(run("!sdb.has('dpicks/k1')&&!sdb.has('matches/s1_1')&&!sdb.has('draft/error')"));
assert(run("sdb.get('market/pool').list.length===0&&sdb.get('market/reserve').list.length===0&&sdb.get('game/stars').list.length===0"));
assert(run("sdb.get('game/state').paused&&sdb.get('game/state').season===1"));
assert(run("wasGate()"));
assert.equal(run("calls.findIndex(x=>x[0]==='draft/state'&&x[2]==='lobby')"),run("calls.length-1"));
run('refresh()');assert.equal(run('freeClaimIds().length'),48);
assert(el('#main').innerHTML.includes('readonly aria-label="Gespeicherter Managername"'));assert(el('#main').innerHTML.includes('Name A'));
run("cf={id:'c48',m:'Veränderter Name'}");await run('claimClub()');
assert.equal(run("sdb.get('clubs/c48').owner"),'ownerA');assert.equal(run("sdb.get('clubs/c48').mgr"),'Name A');
context.confirm=()=>false;
run('refresh()');await run('startDraft(false)');assert.equal(run("sdb.get('draft/state').status"),'lobby','missing manager may stop premature draft');
context.confirm=()=>true;

run("me='ownerB';refresh();cf={id:'c07',m:'Neuer Name'}");await run('claimClub()');
assert.equal(run("sdb.get('clubs/c07').owner"),'ownerB');assert.equal(run("sdb.get('clubs/c07').mgr"),'Name B');
run("me='ownerA';refresh()");assert(run("freeClaimIds().length===46"));
await run('startDraft(false)');assert.equal(run("sdb.get('draft/state').status"),'running');
assert(run("sdb.get('clubs/c48').lg===2&&sdb.get('clubs/c07').lg===2"));
assert(run("[1,2,3].every(l=>IDS.filter(id=>sdb.get('clubs/'+id).lg===l).length===16)"));
console.log('Full restart: all 48 clubs freed, admin login preserved, old manager names kept, claims unique, new draft league draw balanced.');
})().catch(e=>{console.error(e);process.exitCode=1});
`)
