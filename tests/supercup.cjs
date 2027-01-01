const source=require('fs').readFileSync(require('path').join(__dirname,'stadium-smoke.cjs'),'utf8');
const head=source.slice(0,source.indexOf("run(`me='test_manager'"));
eval(head+`
(async()=>{
let now=Date.parse('2027-01-02T18:00:00Z');context.Date=class extends Date{constructor(...a){super(...(a.length?a:[now]))}static now(){return now}};
run(\`
me='fixture';S={season:1,md:30,nst:true,nextSim:Date.parse('2027-01-02T17:00:00Z')};clubs=Object.fromEntries(IDS.map(id=>[id,{id,name:id,owner:id==='c01'?me:'',lg:defLg(id),players:[],mgr:'',budget:10000000,formation:'442',lineup:{},bench:[],mg:{}}]));rcApply(clubs);
const league=IDS.filter(id=>lgOf(id)===1),champ=league[0],runner=league[1],cupwin=IDS.find(id=>lgOf(id)===2),fp={[champ]:1,[runner]:2};const store=Object.fromEntries(IDS.map(id=>['clubs/'+id,cp(clubs[id])]));store['game/state']=cp(S);store['cup/s1']={win:cupwin};globalThis.mockStore=store;
db={doc:p=>({get:async()=>({exists:!!store[p],data:()=>cp(store[p])}),update:async x=>{store[p]=Object.assign({},store[p],cp(x))},set:async x=>{store[p]=cp(x)},acquire:async()=>({acquired:true})}),collection:col=>({add:async()=>({id:'feed'})})};
const sync=()=>{S=cp(store['game/state']);FRS=Object.entries(store).filter(([k])=>k.startsWith('friendlies/')).map(([k,v])=>({id:k.split('/')[1],...cp(v)}))};
\`);
await run('scHook(S,clubs,champ,fp)');await run('scHook(S,clubs,champ,fp)');
assert.equal(run("Object.keys(store).filter(k=>k.startsWith('friendlies/')).length"),1);
assert(run("store['friendlies/supercup_s1'].to===cupwin"));
assert(run("store['friendlies/supercup_s1'].ko>S.nextSim+PRE+LIVE&&store['friendlies/supercup_s1'].ko<nextKO(S.nextSim)-PRE-LIVE"));
await run("(()=>{store['cup/s2']={win:champ};return scHook({...S,season:2},clubs,champ,fp)})()");
assert(run("store['friendlies/supercup_s2'].to===runner&&store['friendlies/supercup_s2'].double"));
run("delete store['friendlies/supercup_s2'];sync();S.season=2;S.md=1;store['game/state']=cp(S);");
const ko=run("FRS[0].ko");now=ko-run("PRE")-1;
assert(run("scHTML(clubs[champ]).includes('Aufstellung bis')"));assert(!run("frHTML(clubs[champ]).includes('Supercup')"));
await run('maybeFriendly()');assert(run("store['friendlies/supercup_s1'].st==='accepted'"));
run("simMatch=function(h,a){const e=Object.assign([],{mins:{},played:[]});return {hg:0,ag:0,eh:e,ea:e,ms:{}}};");
now=ko-run("PRE");assert.throws(()=>run('scAssertLineupOpen(clubs[champ])'),/Aufstellungsfrist/);await run('maybeFriendly()');
assert(run("store['friendlies/supercup_s1'].st==='played'&&store['friendlies/supercup_s1'].pen&&store['friendlies/supercup_s1'].paid"));
assert(run("store['clubs/'+champ].budget+store['clubs/'+cupwin].budget===24000000"));
assert.equal(run("store['game/state'].schof.length"),1);
run("sync()");assert.equal(run("scRecords().length"),0);
const winner=run("FRS[0].w");
await run("scFinalize(FRS[0].id,FRS[0])");
assert(run("store['clubs/'+champ].budget+store['clubs/'+cupwin].budget===24000000"));
now=ko+run("LIVE")+1;run("sync()");assert.equal(run("scRecords().length"),1);
assert(run("scHTML(clubs[champ]).includes('Supercup-Sieger')"));
assert(run("hcHistoryData(clubs['"+winner+"']).supercup.length===1"));
run("FRS=[]");assert(run("hcHistoryData(clubs['"+winner+"']).supercup.length===1"));
console.log('Supercup: unique fixtures, champion/cup and double winner rules, lineup cutoff, actual penalty path, retry-safe cash and persistent trophy history passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
`);
