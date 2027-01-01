/* CPU planning: isolated VM, no production db. Run node tests/cpu-managers.cjs. */
const source=require('fs').readFileSync(require('path').join(__dirname,'stadium-smoke.cjs'),'utf8');
const header=source.slice(0,source.indexOf("run(`me='test_manager'"));
eval(header+`
run("me='fixture';S={season:1,md:20,nst:true,nextSim:Date.now(),paused:true};clubs={};globalThis.mkP=(id,pos,role,s=70,a=25)=>({id,n:id,p:pos,dp:role,s,a,pt:s+4,v:5e6,ct:1});globalThis.mkTest={id:'c01',name:'Test',formation:'442',owner:'',budget:80e6,players:[mkP('g1','GK','GK'),mkP('g2','GK','GK',65),mkP('lb','DEF','LV'),mkP('cb1','DEF','IV'),mkP('cb2','DEF','IV'),mkP('rb','DEF','RV'),mkP('lm','MID','LM'),mkP('cm1','MID','ZM'),mkP('cm2','MID','ZM'),mkP('rm','MID','RM'),mkP('st1','FWD','MS'),mkP('st2','FWD','MS'),...Array.from({length:6},(_,i)=>mkP('extra'+i,'MID','ZM',60+i,31))]};clubs.c01=mkTest;mkTest.mg=MGD(mkTest)");
assert.equal(run('mkCover(mkTest)'),11);
assert.equal(run("mkCanSell(mkTest,mkTest.players.find(p=>p.id==='lb'))"),false,'Only native left back protected');
assert.equal(run("mkCanSell(mkTest,mkTest.players.find(p=>p.id==='g2'))"),false,'Second keeper protected');
assert.equal(run("mkCanSell(mkTest,mkTest.players.find(p=>p.id==='extra0'))"),true);
assert(run("mkNeed(mkPlan(mkTest),mkP('star','FWD','MS',91,23))")>0,'An affordable elite striker can be a meaningful upgrade');
assert(run("mkCandidate(mkPlan(mkTest),mkP('talent','FWD','MS',79,21),5e6,50e6)>mkCandidate(mkPlan(mkTest),mkP('older','FWD','MS',79,34),5e6,50e6)"),'Younger potential preferred at equal quality/price');
assert(run("mkCover({...mkTest,players:mkTest.players.filter(p=>p.id!=='lb')})")<11);
assert(run("mkNeed(mkPlan({...mkTest,players:mkTest.players.filter(p=>p.id!=='lb')}),mkP('backup','DEF','LV',69))")>5);
run("globalThis.renewBefore=mkTest.budget;globalThis.ret=cpuRenewContracts(mkTest,mkTest.mg)");
assert(run('ret.fees>0&&mkTest.budget===renewBefore-ret.fees'),'Renewals actually debit the balance');
assert(run('mkTest.players.every(p=>p.ct>0)&&mkTest.players.length>=16&&mkCover(mkTest)===11'),'Renewals preserve first-XI coverage and minimum depth');
assert(run('mkTest.players.filter(p=>p.p==="GK").length>=2'),'Protect backup keeper');
assert(run('cpuBud(mkTest)>=0&&cpuBud(mkTest)<=mkTest.budget'));
run('mkTest.budget=-12e6;cpuMgr(mkTest,mkTest.mg,1,1)');
assert.equal(run('mkTest.budget'),-12e6,'No invented bailout money');
console.log('CPU planning: native role coverage and protection, elite upgrade, talent, actual contract fees, reserve, no money creation passed.');
`);
