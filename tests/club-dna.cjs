/* Automatic identity: actual match minutes and finances, persistence,
   gradual emergence across seasons and no forecast spoilers. */
const src=require('fs').readFileSync(require('path').join(__dirname,'stadium-smoke.cjs'),'utf8');
eval(src.slice(0,src.indexOf('const baseline=run'))+`
const r=JSON.parse(run(\`(()=>{
 const c=cp(clubs.c06);c.mg={identity:{key:'youth',chosen:1}};const old=hcIdentityKey(c.mg)==='balanced'&&hcIdentityTraining(c.mg,{a:18})===1;
 const st=(md,season=1)=>({season,md,nextSim:Date.now()-LIVE-1000});
 const cases={
 youth:{f:{mins:990,youthMins:650,noteMins:6.4*990,points:1},finc:[2000000,1900000],wage:1300000,budget:10000000},
 performance:{f:{mins:990,youthMins:0,noteMins:7.7*990,points:3},finc:[2000000,1900000],wage:1300000,budget:10000000},
 economy:{f:{mins:990,youthMins:0,noteMins:6.45*990,points:1},finc:[2000000,1000000],wage:500000,budget:10000000},
 balanced:{f:{mins:990,youthMins:0,noteMins:6.45*990,points:1},finc:[2000000,1900000],wage:1300000,budget:10000000}};
 const apply=(c,k,day,season=1,time)=>{const a=cases[k];c.budget=a.budget;c.fin=a.finc;c.fx={wage:a.wage};hcDNADay(c,{...st(day,season),...(time?{nextSim:time}:{})},a.f)};
 const result={};for(const k of Object.keys(cases)){const q=cp(c);for(let n=1;n<10;n++){apply(q,k,n);if(hcIdentityKey(q.mg)!=='balanced')throw Error('zu früh '+k+n)}apply(q,k,10);result[k]={key:hcIdentityKey(q.mg),score:hcDNAView(q.mg).scores};if(result[k].key!==k)throw Error('falsche DNA '+k);const before=JSON.stringify(q.mg);apply(q,k,10);if(before!==JSON.stringify(q.mg))throw Error('doppelte Wertung')}
 const q=cp(c);for(let n=21;n<=30;n++)apply(q,'youth',n);const carry=hcIdentityKey(q.mg)==='youth';apply(q,'performance',1,2);const stable=hcIdentityKey(q.mg)==='youth';for(let n=2;n<=17;n++)apply(q,'performance',n,2);const changed=hcIdentityKey(q.mg)==='performance'&&q.mg.dna.rows.length===13;
 const spoiler=cp(c);for(let i=1;i<=9;i++)apply(spoiler,'youth',i);apply(spoiler,'youth',10,1,Date.now()+1000);const hidden=hcIdentityKey(spoiler.mg)==='youth'&&hcIdentity(spoiler.mg).n==='Ausgeglichen'&&hcDNAView(spoiler.mg).n===9&&hcIdentityTraining(spoiler.mg,{a:19})===1;
 const reveal=hcDNAView(spoiler.mg,Date.now()+LIVE+2000).key==='youth';
 const match=hcDNAMatch({played:[{id:'p1',a:19},{id:'p2',a:29}],mins:{p1:45,p2:90}},[['p1','A','MID',8],['p2','B','GK',6]],3);const actual=match.mins===135&&match.youthMins===45&&match.noteMins===900;
 const html=hcIdentityHTML(q,q.mg);return JSON.stringify({result,old,carry,stable,changed,hidden,reveal,actual,view:html.includes('VEREINS-DNA')&&html.includes('role="progressbar"')&&!html.includes('Auswählen')});
})()\`));for(const [k,v] of Object.entries(r))if(typeof v==='boolean')assert(v,k);console.log(JSON.stringify(r,null,2));
`);
