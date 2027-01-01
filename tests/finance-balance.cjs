const source=require('fs').readFileSync(require('path').join(__dirname,'stadium-smoke.cjs'),'utf8');
const head=source.slice(0,source.indexOf("run(`me='test_manager'"));
eval(head+`
(async()=>{
run("me='fixture-manager';S={season:1,md:4,nst:true,nextSim:Date.now()+3600000};clubs={};")
run(\`
globalThis.mkClubFin=()=>({id:'c01',name:'Fixture',owner:me,lg:2,budget:20000000,players:[newP('GK',66,25,30),newP('DEF',70,25,30),newP('MID',72,25,30),newP('FWD',74,25,30)],formation:'442',mg:{fans:60,trust:60,st2:{s:12000,t:16000,v:2000,ps:100,pt:100,pv:100,z:100},st:{lv:2,tp:40,ex:{gs:1,shop:1,pk:1}},em:{gf:1,fl:1,pw:1},sy:syNew(1)}});
globalThis.finTestA=mkClubFin();globalThis.finTestM=MGD(finTestA);finTestM.sy.sl.h[0]={n:'Fixture',pm:200000,hz:30000,gf:0,pk:'S',pd:0};
finTestA.mg=finTestM;clubs.c01=finTestA;
globalThis.finTestB=cp(finTestA);finTestB.owner='';
globalThis.finBefore=finTestA.budget;globalThis.cpuMgr0=cpuMgr;cpuMgr=()=>{};
econDay(finTestA,true,'U',6,4,1,null);econDay(finTestB,true,'U',6,4,1,null);
cpuMgr=cpuMgr0;
\`);
const a=JSON.parse(run("JSON.stringify(finTestA)")),b=JSON.parse(run("JSON.stringify(finTestB)"));
assert.equal(a.fx.sp,230000);assert.equal(b.fx.sp,230000);assert(a.fx.exu>0&&a.fx.merch>0);assert.equal(a.fx.exu,b.fx.exu);assert.equal(a.fx.merch,b.fx.merch);assert.equal(a.fin[1],b.fin[1]);assert.equal(a.fin[0],b.fin[0]);
assert.equal(a.budget-20000000,a.fin[0]-a.fin[1]);assert.equal(b.budget,a.budget);
assert.equal(a.fx.ops,Math.round(30000+.18*a.fx.tix+.35*a.fx.food));
assert.equal(run("finMatchOps(false)"),45000);
assert.equal(run("renewFee({v:10000000},1)"),200000);
assert.equal(run("renewFee({v:10000000},2,.5)"),200000);
assert.equal(run("renewRateLabel()"),"2 %");
assert.equal(run("nsUp({st2:{s:12000,t:16000,v:2000}})"),164000);
assert.equal(run("finTestA.mg.sy.sl.h[0].pm"),200000);
run("mgT='fin';TV.mgfin=null");
assert(run("mgrHTML(finTestA)").includes('Finanzbereiche'));
run("TV.mgfin=1");assert(run("mgrHTML(finTestA)").includes('Spielbetrieb'));
run("TV.mgfin=2");const html=run("mgrHTML(finTestA)");
for(const s of ['Spielbetrieb','Prognose','Fixkosten']) assert(html.includes(s),s);
run('TV.mgfin=null');
run("mgT='ct'");
const ct=run("mgrHTML(finTestA)");
assert(ct.includes("2 %"));assert(!ct.includes("12 % des Marktwerts"));
// Debt does not stop a no-fee standard sponsor from signing its actual advertised contract once.
run("globalThis.debtClub=mkClubFin();debtClub.budget=-1000000;globalThis.debtM=MGD(debtClub);globalThis.debtOffer=syOffers(debtClub,debtM,'t')[0];globalThis.debtSigned=sySign(debtClub,debtM,'t',debtOffer.key,'S')");
assert.equal(run("debtClub.budget"),-1000000+run("debtOffer.gf"));
assert.equal(run("debtSigned.pm"),run("debtOffer.pm"));
assert.equal(run("debtSigned.earned"),0);
assert(!run("syOffers(debtClub,debtM,'t').some(o=>o.key===debtOffer.key)"));
const l=JSON.parse(run("JSON.stringify(ledDay({led:[]},finTestA,{budget:finBefore},{md:4}))"));
assert.equal(l[1][2],-a.fin[1]);
console.log('Finance: same stadium and contract cost rules for CPU/human, stored sponsor unchanged, exact income/expense ledger, future fees, finance forecasts and UI passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
`);
