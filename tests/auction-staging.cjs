const src=require('fs').readFileSync(require('path').join(__dirname,'stadium-smoke.cjs'),'utf8');
eval(src.slice(0,src.indexOf('const baseline=run'))+`
(async()=>{
run(\`(()=>{
const p=cp(pool[0]),id='stage-auction',a={id,p,source:{kind:'p'},season:S.season,created:Date.now()-120000,end:Date.now()+3600000,min:1e6,st:'creating'};
const store=Object.fromEntries(Object.values(clubs).map(c=>['clubs/'+c.id,cp(c)]));store['auction/'+id]=a;store['market/pool']={list:cp(pool)};store['game/stars']={list:[]};globalThis.stageStore=store;
db={doc:path=>({acquire:async()=>({acquired:true}),get:async()=>({data:()=>cp(store[path])}),set:async x=>{store[path]=cp(x)},update:async x=>{store[path]={...store[path],...cp(x)}}}),collection:col=>({get:async()=>({docs:Object.entries(store).filter(([k])=>k.startsWith(col+'/')).map(([k,v])=>({id:k.split('/')[1],data:()=>cp(v)}))})})};auctions={[id]:cp(a)};
})()\`);
await run('resolveAuctions()');assert(run("stageStore['auction/stage-auction'].st==='open'&&!stageStore['market/pool'].list.some(p=>p.id===stageStore['auction/stage-auction'].p.id)"));console.log('Interrupted auction creation resumes from the staging marker without losing or duplicating the player.');
})().catch(e=>{console.error(e);process.exitCode=1});
`);
