/* Local PGlite execution of the actual Supabase installment RPC, no network/production. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {PGlite}=require(process.env.PGLITE_PATH||'/tmp/hc-pglite/node_modules/@electric-sql/pglite');
(async()=>{
 const pg=new PGlite();await pg.exec("create role authenticated;create role anon;create schema auth;create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('role','authenticated','email',current_setting('test.email',true))$$;");
 const setup=fs.readFileSync(path.join(__dirname,'../supabase-setup.sql'),'utf8').replace('alter publication supabase_realtime add table public.docs;','');await pg.exec(setup);
 await pg.exec(fs.readFileSync(path.join(__dirname,'../supabase-transfer-installments.sql'),'utf8'));
 await pg.exec(fs.readFileSync(path.join(__dirname,'../supabase-transfer-installment-limits.sql'),'utf8'));
 const q=async(sql,params=[])=> (await pg.query(sql,params)).rows;
 const set=async(path,data)=>{await q('insert into public.docs(path,col,id,data) values($1,$2,$3,$4) on conflict(path) do update set data=excluded.data',[path,...path.split('/'),data])};
 // set helper has exact 4 placeholders, path + two segments + data.
 const p={id:'p0',n:'Teststar',p:'FWD',s:85,v:80000000,ls:{ask:60000000}},others=Array.from({length:16},(_,i)=>({id:'s'+i,p:i>1?'DEF':'GK',s:65}));
 await set('draft/state',{status:'done',startedAt:1});await set('game/state',{season:1,md:10});
 await set('clubs/c01',{owner:'u_buyer',name:'Buyer',budget:90000000,players:[]});
 await set('clubs/c02',{owner:'u_seller',name:'Seller',budget:10000000,players:[p,...others]});
 await pg.exec("set test.email='buyer@websoccer.app'");
 let id=(await q("select public.hc_installment_offer('c01','c02','p0',80000000) as id"))[0].id;
 await assert.rejects(q('select public.hc_installment_accept($1)',[id]),/Nur der Verkäufer/);
 await pg.exec("set test.email='seller@websoccer.app'");
 assert.equal((await q('select public.hc_installment_accept($1) as e',[id]))[0].e,'');
 const get=async id=>(await q('select data from public.docs where path=$1',[id]))[0].data;
 let b=await get('clubs/c01'),s=await get('clubs/c02');
 assert.equal(b.budget,50000000);assert.equal(s.budget,50000000);assert(b.players.some(x=>x.id==='p0'));assert(!s.players.some(x=>x.id==='p0'));
 assert.equal((await q('select public.hc_installment_accept($1) as e',[id]))[0].e,'');assert.equal((await get('clubs/c01')).budget,50000000);
 await set('game/state',{season:2,md:1});await pg.exec("select public.acquire_lock('game/lock','u_seller',120000)");
 assert.equal((await q('select public.hc_installment_settle() as n'))[0].n,1);
 assert.equal((await get('clubs/c01')).budget,30000000);assert.equal((await get('clubs/c02')).budget,70000000);
 assert.equal((await q('select public.hc_installment_settle() as n'))[0].n,0);
 await set('game/state',{season:3,md:1});assert.equal((await q('select public.hc_installment_settle() as n'))[0].n,1);
 assert.equal((await get('clubs/c01')).budget,10000000);assert.equal((await get('clubs/c02')).budget,90000000);
 assert.equal((await get('clubs/c01')).installments.length,0);

 // CPU approval cannot be accelerated or underpriced; reset-generation isolation.
 await set('clubs/c01',{owner:'u_buyer',name:'Buyer',budget:90000000,players:[]});
 await set('clubs/c02',{owner:'',name:'CPU',budget:10000000,players:[p,...others]});
 await pg.exec("set test.email='buyer@websoccer.app'");
 await assert.rejects(q("select public.hc_installment_offer('c01','c02','p0',60000000)"),/Mindestpreis/);
 let cpuId=(await q("select public.hc_installment_offer('c01','c02','p0',80000000) as id"))[0].id;
 await pg.exec("update public.locks set expires=now()-interval '1 second'");
 await assert.rejects(q('select public.hc_installment_accept($1)',[cpuId]),/Antwort steht noch aus/);
 // Changing mirror due/amount never changes canonical authorization.
 let cpuOffer=await get('offers/'+cpuId);assert.equal(cpuOffer.st,'inst_open');assert.equal([cpuOffer].filter(o=>o.st==='open').length,0,'Old clients must not process installment offers as cash');
 await set('offers/'+cpuId,{...cpuOffer,amt:90000000});
 await assert.rejects(q('select public.hc_installment_accept($1)',[cpuId]),/nicht autorisiert/);
 await set('offers/'+cpuId,cpuOffer);
 // Cancellation is canonical; a stale 'open' mirror cannot revive it.
 await q('select public.hc_installment_close($1,false)',[cpuId]);
 await set('offers/'+cpuId,cpuOffer);
 await assert.rejects(q('select public.hc_installment_accept($1)',[cpuId]),/nicht offen/);
 await set('offers/'+cpuId,{...cpuOffer,st:'cancelled'});
 // Unlisted top-three CPU offers require a 160% market-value premium; non-top 130%.
 const unlisted={...p};delete unlisted.ls;await set('clubs/c02',{owner:'',name:'CPU',budget:10000000,players:[unlisted,...others]});
 await set('clubs/c01',{owner:'u_buyer',name:'Buyer',budget:180000000,players:[]});
 await assert.rejects(q("select public.hc_installment_offer('c01','c02','p0',127000000)"),/Mindestpreis/);
 let unlistedId=(await q("select public.hc_installment_offer('c01','c02','p0',128000000) as id"))[0].id;
 assert.equal((await get('offers/'+unlistedId)).ls,undefined);
 // Advance the mock reply deadline in both canonical and mirror records only in this test.
 await q('update public.hc_installment_auth set data=data||$2::jsonb where oid=$1',[unlistedId,{due:1}]);
 await q('update public.docs set data=data||$2::jsonb where path=$1',['offers/'+unlistedId,{due:1}]);
 await pg.exec("update public.locks set expires=now()-interval '1 second'");
 assert.equal((await q('select public.hc_installment_accept($1) as e',[unlistedId]))[0].e,'');
 assert.equal((await get('clubs/c01')).budget,116000000);assert.equal((await get('clubs/c02')).budget,74000000);
 // Fresh draft generation isolates this separate CPU test from the overdue scenarios.
 await set('draft/state',{status:'done',startedAt:11});
 // CPU cannot sell below sixteen players or the backup keeper.
 assert.equal((await q("select public.hc_inst_cpu_squad($1,$2) as ok",[{players:[unlisted,...others.slice(0,15)]},unlisted]))[0].ok,false);
 assert.equal((await q("select public.hc_inst_cpu_squad($1,$2) as ok",[{players:[unlisted,...others]},others[0]]))[0].ok,false);
 const third=[{...others[2],id:'top1',s:95},{...others[3],id:'top2',s:94},{...others[4],id:'top3',s:93}];
 assert.equal(Number((await q("select public.hc_inst_cpu_floor($1,$2) as floor",[{players:[unlisted,...third,...others]},unlisted]))[0].floor),104000000);
 await set('clubs/c01',{owner:'u_buyer',name:'Buyer',budget:90000000,players:[]});
 // Test overdue both installments, negative cash, stale mirror reconstruction.
 await set('clubs/c02',{owner:'u_seller',name:'Seller',budget:10000000,players:[p,...others]});
 let lateId=(await q("select public.hc_installment_offer('c01','c02','p0',80000000) as id"))[0].id;
 await pg.exec("set test.email='seller@websoccer.app';update public.locks set expires=now()-interval '1 second'");
 assert.equal((await q('select public.hc_installment_accept($1) as e',[lateId]))[0].e,'');
 let lateB=await get('clubs/c01');await set('clubs/c01',{...lateB,budget:1000000,installments:[]});
 await set('game/state',{season:5,md:1});await pg.exec("select public.acquire_lock('game/lock','u_seller',120000)");
 assert.equal((await q('select public.hc_installment_settle() as n'))[0].n,2);
 assert.equal((await get('clubs/c01')).budget,-39000000);assert.equal((await get('clubs/c02')).budget,90000000);
 // New draft generation must not charge old obligations.
 await set('clubs/c01',{owner:'u_buyer',name:'Buyer',budget:90000000,players:[]});
 await set('clubs/c02',{owner:'u_seller',name:'Seller',budget:10000000,players:[p,...others]});
 await pg.exec("set test.email='buyer@websoccer.app'");
 let resetId=(await q("select public.hc_installment_offer('c01','c02','p0',80000000) as id"))[0].id;
 await pg.exec("set test.email='seller@websoccer.app';update public.locks set expires=now()-interval '1 second'");
 assert.equal((await q('select public.hc_installment_accept($1) as e',[resetId]))[0].e,'');
 await set('draft/state',{status:'done',startedAt:2});await set('game/state',{season:10,md:1});
 await pg.exec("select public.acquire_lock('game/lock','u_seller',120000)");
 assert.equal((await q('select public.hc_installment_settle() as n'))[0].n,0);
 assert.equal((await get('clubs/c01')).budget,50000000);
 // Quota: one pending offer, one accepted purchase/year, at most two active debts;
 // a cancelled offer and a paid contract never consume an extra slot.
 await set('draft/state',{status:'done',startedAt:99});await set('game/state',{season:1,md:4});
 const stars=[0,1,2,3].map(i=>({...p,id:'quota'+i,n:'Quota '+i}));
 await set('clubs/c01',{owner:'u_buyer',name:'Buyer',budget:500000000,players:[]});
 await set('clubs/c02',{owner:'u_seller',name:'Seller',budget:10000000,players:[...stars,...others]});
 await pg.exec("set test.email='buyer@websoccer.app';update public.locks set expires=now()-interval '1 second'");
 const qtOffer=pid=>q("select public.hc_installment_offer('c01','c02',$1,80000000) as id",[pid]);
 const qtAccept=async id=>{await pg.exec("set test.email='seller@websoccer.app';update public.locks set expires=now()-interval '1 second'");const r=await q('select public.hc_installment_accept($1) as e',[id]);await pg.exec("set test.email='buyer@websoccer.app'");return r[0].e};
 const q0=(await qtOffer('quota0'))[0].id;
 await assert.rejects(qtOffer('quota1'),/offenes Ratenangebot/);
 await q('select public.hc_installment_close($1,false)',[q0]);
 const q1=(await qtOffer('quota0'))[0].id;
 assert.equal(await qtAccept(q1),'');
 assert.equal(await qtAccept(q1),'','Idempotent replay still works under the quota');
 await assert.rejects(qtOffer('quota1'),/Ratenkauf pro Saison/);
 await set('game/state',{season:2,md:4});
 const q2=(await qtOffer('quota1'))[0].id;assert.equal(await qtAccept(q2),'');
 await set('game/state',{season:3,md:1});
 await assert.rejects(qtOffer('quota2'),/zwei laufende Ratenkäufe/);
 await pg.exec("select public.acquire_lock('game/lock','u_buyer',120000)");
 assert.equal((await q('select public.hc_installment_settle() as n'))[0].n,3);
 assert.equal((await get('clubs/c01')).installments.length,1);
 const q3=(await qtOffer('quota2'))[0].id;assert(q3);
 // The private quota helper cannot be called directly by authenticated clients.
 await pg.exec("set role authenticated");
 await assert.rejects(q("select * from public.hc_installment_auth"),/permission denied/);
 await assert.rejects(q("select public.hc_inst_quota('c01','99',3,true)"),/permission denied/);
 await assert.rejects(q("update public.hc_installment_auth set data='{}'"),/permission denied/);
 await pg.exec("reset role;set role anon");
 await assert.rejects(q("select public.hc_installment_settle()"),/permission denied/);
 await pg.exec("reset role");
 console.log('Atomic SQL: authorization, 50/25/25, annual and outstanding quotas, repeated acceptance and settlement, final balances passed');
 await pg.close();
})().catch(e=>{console.error(e);process.exitCode=1});
