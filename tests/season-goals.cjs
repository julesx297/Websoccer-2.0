/* Goal regression: actual stored match records and accounting, no network. */
const F=require('node:fs'), P=require('node:path');
const src=F.readFileSync(P.join(__dirname,'stadium-smoke.cjs'),'utf8'),head=src.slice(0,src.indexOf("run(`me='test_manager'"));
eval(head+String.raw`
run(\`me='goal_manager';S={season:1,md:1,nextSim:Date.now()+3600000,interval:60,nst:true};
clubs=Object.fromEntries(IDS.map((id,i)=>[id,{id,name:id,owner:id==='c01'?me:'',mgr:'',lg:1+Math.floor(i/16),budget:30000000,formation:'442',lineup:{},players:[],mg:{}}]));rcApply(clubs);
const c=clubs.c01;const q=mkReal().slice(0,18);c.players=q.map(p=>({...p,ct:3,ft:90}));c.mg=MGD(c);
ready={s:1,c:1,p:1,m:1};D=null;window._ini=1;\`);
assert(run(\`(()=>{for(let season=1;season<=12;season++)for(const id of IDS)for(const sl of GSLOTS){const c=clubs[id],a=gOffer(c,sl,season,{}),b=gOffer(c,sl,season,{});if(a.join()!=b.join()||a.length<5||new Set(a).size!==a.length||a.some(k=>!GNEW.includes(k))||![1,2,3].every(df=>a.some(k=>GDEF[k].df===df)))return false}return true})()\`),'deterministic diverse choices across 48 clubs, 12 seasons');
assert(run("gOffer(clubs.c01,5,1,{}).includes('ps3')"),'Supercup qualification always offered');
assert.equal(run("gDef('fop3',1).n"),36e6);assert.equal(run("gDef('fop3',2).n"),26e6);assert.equal(run("gDef('fop3',3).n"),12e6);assert.equal(run("gDef('o6',2).n"),6e6);assert.equal(run("gDef('o6',2).rw.m"),4500000);
assert(run("gOffer(clubs.c01,2,1,{g2:'o6'}).includes('o6')&&gSel(clubs.c01,{g2:'o6'},2,1)==='o6'"),'old selected goal preserved');
assert(run("!GNEW.includes('fp')&&GNEW.includes('sfp2')"),'impossible historic fairplay removed from new offers');
assert(run("gDef('pw3',3).n===1&&gDef('pw3',2).n===2&&gDef('pw3',1).n===3"),'cup victories tiered by league');
run(\`
const now=Date.now(),h='c01',a='c02';
c.players[0].gl=99;c.players[0].as=99;c.players[0].ys=99;
md={s1_1:{season:1,md:1,ko:now-864e5,r:[[h,a,2,0,[[10,'g',0,'p_1','A','p_2','B'],[35,'g',0,'p_1','A','p_2','B'],[45,'y',0,'p_3','C'],[80,'r',1,'o_1','Other']]]]},
s1_2:{season:1,md:2,ko:now-600000,r:[[a,h,1,1,[[70,'g',1,'p_1','A','p_2','B'],[73,'y',1,'p_3','C'],[89,'r',1,'p_4','D']]]]},
s1_3:{season:1,md:3,ko:now+60000,r:[[h,a,4,0,[[10,'g',0,'p_1','A','p_2','B']]]]}};
CUPS={s1:{season:1,rd:{1:{ko:now-864e5,bye:[h],ms:[]},2:{ko:now-600000,ms:[[h,a,1,1,[],[],[5,4]]]},3:{ko:now+60000,ms:[[h,a,0,2,[],[],null]]}}}};
let gm=MGD(c);gm.loan={amt:6000000,left:15};gm.op=12000000;c.mg=gm;c.fin=[1000000,500000];c.fx={wage:400000};c.installments=[{dir:'out',paid:0,r2:5000000,r3:5000000,next:5000000},{dir:'in',paid:0,r2:8000000,r3:8000000,next:8000000}];
gRecordLeague(c,cp(c),1,1,{youth:syFacts(1,0,Object.assign([],{played:[{a:20}],mins:{undefined:44}}),true).youth});
gRecordLeague(c,cp(c),1,1,{youth:true});gRecordLeague(c,cp(c),2,1,{youth:true});
globalThis.gs=gSt(h,1,null,c,MGD(c));
\`);
assert.equal(run('gs.gf'),3);assert.equal(run('gs.w'),1);assert.equal(run('gs.pts'),4);
assert.equal(run('gs.lgTop'),3);assert.equal(run('gs.lgAst'),3);assert.equal(run('gs.lgY'),2);assert.equal(run('gs.lgR'),1);assert.equal(run('gs.top'),99);
assert.equal(run('gs.cupWins'),1);assert.equal(run('gs.cupGF'),1);assert.equal(run('gs.cupStage'),3);assert.equal(run('gs.cupFirstGa'),1);assert.equal(run('gs.cupFirstMargin'),0);
assert.equal(run('gs.youthDays'),1);assert.equal(run('gs.wratio'),40);assert.equal(run('gs.debt'),13000000);assert.equal(run('c.mg.goalRun.games'),2);assert.equal(run('c.mg.goalRun.income'),2000000);assert.equal(run('c.mg.goalRun.wages'),800000);
assert.equal(run("gRes('st1',gs).ok"),false);assert.equal(run("gRes('sfp2',{...gs,lgY:61,lgR:3}).ok"),true);assert.equal(run("gRes('sfp2',{...gs,lgY:61,lgR:4}).ok"),false);
assert.equal(run("gRes('fd0',gs).ok"),false);assert.equal(run("gRes('fw3',{...gs,wratio:35}).ok"),true);
assert.equal(run("gRes('ku2',{...gs,youthDays:null}).known"),false);
assert.equal(run("gRes('pc1',{...gs,cupFirstGa:null}).ok"),false);
run(\`CUPS.s1.win=h;CUPS.s1.rd[6]={ko:Date.now()-1e6,ms:[[h,a,1,0,[],[],null]]};const FP=Object.fromEntries(IDS.map((id,i)=>[id,i%16+1]));globalThis.ticket1=gSt(h,1,[],c,MGD(c),FP);globalThis.ticket2=gSt(a,1,[],clubs[a],MGD(clubs[a]),FP);globalThis.ticket3=gSt('c03',1,[],clubs.c03,MGD(clubs.c03),FP);\`);
assert.equal(run('ticket1.scTicket'),1);assert.equal(run('ticket2.scTicket'),1);assert.equal(run('ticket3.scTicket'),0);
assert.equal(run("gRes('ps3',ticket2).ok"),true);
run("S.md=6;c.mg.g2='o6';mgT='goals';go('mgr:goals')");
assert(el('#main').innerHTML.includes('Betriebsgewinn 6 Mio. €'));assert.equal((el('#main').innerHTML.match(/class="hc-goal-card"/g)||[]).length,5);
run("S.md=7;render()");assert(!el('#main').innerHTML.includes('hc-goal-options'));assert(run('gLock(MGD(c))'));
console.log('Season goals: stable offers, legacy selection, real league event attribution, cup byes/shootouts, double qualification, salary/debt/youth tracking, no premature goals and locking passed.');
`.replace(/\\\x60/g,'\x60'));
