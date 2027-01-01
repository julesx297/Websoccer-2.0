const src=require('fs').readFileSync(require('path').join(__dirname,'stadium-smoke.cjs'),'utf8');
eval(src.slice(0,src.indexOf('const baseline=run'))+`
(async()=>{
run(\`(()=>{
const seller=clubs.c05,buyer=mine(),other=clubs.c04; seller.owner='seller-fixture';buyer.budget=100e6;other.budget=1e6;
const p=cp(pool[0]);p.Gp=20;p.Gl=5;p.gp=10;p.gl=3;pool=pool.filter(x=>x.id!==p.id);S.season=2;
const a={id:'auditAuction',season:1,p,min:5e6,end:Date.now()-1,st:'open',from:seller.id};
const result={};for(const c of [seller,buyer,other])result['clubs/'+c.id]=cp(c);result['market/pool']={list:cp(pool)};result['game/stars']={list:[]};result['auction/auditAuction']=cp(a);
const bids=[{a:a.id,club:seller.id,amt:30e6,ts:a.end-1},{a:a.id,club:other.id,amt:25e6,ts:a.end-1},{a:a.id,club:buyer.id,amt:10e6,ts:a.end-1},{a:a.id,club:buyer.id,amt:20e6,ts:a.end+1},{a:a.id,club:buyer.id,amt:-5e6,ts:a.end-1}];bids.forEach((b,i)=>result['abids/'+i]=b);
globalThis.aStore=result;globalThis.aBuyer=buyer.id;globalThis.aSeller=seller.id;globalThis.aSellerBudget=seller.budget;globalThis.aPid=p.id;globalThis.failSeller=true;globalThis.syncA=()=>{auctions={'auditAuction':cp(result['auction/auditAuction'])};for(const c of [seller,buyer,other])clubs[c.id]={...cp(result['clubs/'+c.id]),id:c.id}};
db={doc:path=>({acquire:async()=>({acquired:true}),get:async()=>({data:()=>cp(result[path])}),set:async x=>{result[path]=cp(x)},update:async x=>{if(path==='clubs/'+seller.id&&x.auctionReceipts&&failSeller){failSeller=false;throw Error('fixture interrupted seller credit')}result[path]={...result[path],...cp(x)}}}),collection:col=>({get:async()=>({docs:Object.entries(result).filter(([k])=>k.startsWith(col+'/')).map(([k,v])=>({id:k.split('/')[1],data:()=>cp(v)}))}),add:async()=>{}})};syncA();
})()\`);
await run('resolveAuctions()');assert(run("aStore['auction/auditAuction'].st==='settling'&&aStore['clubs/'+aBuyer].budget===90000000&&aStore['clubs/'+aBuyer].players.filter(p=>p.id===aPid).length===1"));run('syncA()');await run('resolveAuctions()');
const r=JSON.parse(run(\`JSON.stringify({a:aStore['auction/auditAuction'],buyer:aStore['clubs/'+aBuyer],seller:aStore['clubs/'+aSeller],pid:aPid,prior:aSellerBudget})\`));assert.equal(r.a.st,'sold');assert.equal(r.a.price,10000000);assert.equal(r.buyer.budget,90000000);assert.equal(r.buyer.players.filter(p=>p.id===r.pid).length,1);const p=r.buyer.players.find(p=>p.id===r.pid);assert.equal(p.gl,0);assert.equal(p.Gl,5);assert.equal(p.gp,0);assert.equal(p.Gp,20);assert.equal(r.seller.budget,r.prior+10000000);
run('syncA()');await run('resolveAuctions()');assert(run("aStore['clubs/'+aBuyer].budget===90000000&&aStore['clubs/'+aSeller].budget===aSellerBudget+10000000"));console.log('Auction audit: invalid/late bids rejected, affordable winner, cross-season reset, interrupted payout retries without duplicate charge or transfer.');
})().catch(e=>{console.error(e);process.exitCode=1});
`);
