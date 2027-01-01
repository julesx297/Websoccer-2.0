/* End-to-end automatic negotiations with the actual transfer code. */
const src=require('fs').readFileSync(require('path').join(__dirname,'stadium-smoke.cjs'),'utf8');
eval(src.slice(0,src.indexOf('const baseline=run'))+`
(async()=>{
run(\`(()=>{
const make=(id)=>{const c={id,owner:'',name:id,formation:'442',players:[],budget:5e7,mg:{}};for(const [i,s] of slotsOf(c).entries()){for(let k=0;k<2;k++){const p={...newP(s.pos,k?64:77,k?30:24,k?30:24),id:id+'-'+i+'-'+k,dp:s.role,v:5e7,s:k?64:77,a:k?30:24,pt:k?70:83,ct:k?1:3};p.bd=devSyntheticBirth(p);ensure(p);p.s=k?64:77;p.v=5e7;p.pt=k?70:83;c.players.push(p)}}return c};

const seller=make('c05'),seller2=make('c03'),seller3=make('c04'),buyer1=make('c06'),buyer2=make('c07');buyer1.owner=me;buyer2.owner='fixture-other';buyer1.budget=buyer2.budget=500e6;[seller,seller2,seller3,buyer1,buyer2].forEach(c=>clubs[c.id]=c);
const can=c=>c.players.find(p=>p.p==='FWD'&&!hcSaleBlock(c,p));
const p=can(seller),q=can(seller2);seller3.players=seller3.players.slice(0,14);const z=seller3.players[0];
const target=hcSalePolicy(p,seller).target,quote=hcSalePolicy(q,seller2).target;
const mk=(id,from,to,p,amt)=>({id,from,to,pid:p.id,pn:p.n,fn:clubs[from].name,amt,cp:1,cpV:2,st:'open',ts:Date.now()-3*3600e3,due:0});
offers=[mk('best',buyer1.id,seller.id,p,target+1000000),mk('lower',buyer2.id,seller.id,p,target),mk('counter',buyer1.id,seller2.id,q,Math.floor(quote*.97)),mk('blocked',buyer1.id,seller3.id,z,100e6)];
const store=Object.fromEntries(Object.values(clubs).map(c=>['clubs/'+c.id,cp(c)]));for(const o of offers)store['offers/'+o.id]=cp(o);store['market/pool']={list:cp(pool)};globalThis.negStore=store;globalThis.negPid=p.id;globalThis.negQuote=quote;globalThis.negTarget=target;globalThis.negBuyer=buyer1.id;
db={doc:p=>({acquire:async()=>({acquired:true}),get:async()=>({data:()=>cp(store[p])}),update:async x=>{store[p]=Object.assign({},store[p],cp(x))},set:async x=>{store[p]=cp(x)}}),collection:col=>({get:async()=>({docs:Object.entries(store).filter(([k])=>k.startsWith(col+'/')).map(([k,v])=>({id:k.split('/')[1],data:()=>cp(v)}))}),add:async x=>{store[col+'/fixture']=cp(x)}})};
})()\`);
await run('resolveCpu0(true)');const r=JSON.parse(run(\`JSON.stringify({best:negStore['offers/best'],lower:negStore['offers/lower'],counter:negStore['offers/counter'],blocked:negStore['offers/blocked'],buyer:negStore['clubs/'+negBuyer],seller:negStore['clubs/c05'],pid:negPid,target:negTarget,quote:negQuote})\`));
assert.equal(r.best.st,'accepted');assert.equal(r.lower.st,'rejected');assert.equal(r.counter.st,'counter');assert(r.counter.cn>r.counter.amt&&r.counter.cn<=r.quote);assert.equal(r.blocked.st,'rejected');assert.match(r.blocked.note,/14 aktive/);assert(r.best.note);assert(r.buyer.players.some(p=>p.id===r.pid));assert(!r.seller.players.some(p=>p.id===r.pid));assert.equal(r.buyer.budget,500e6-r.best.amt);assert.equal(r.seller.budget,5e7+r.best.amt);console.log('Actual computer resolver: highest qualifying bid, real roster and budget updates, counteroffer, unsafe roster rejection and transparent reasons passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
`);
