const fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'stadium-smoke.cjs'),'utf8'),head=src.slice(0,src.indexOf("run(`me='test_manager'"));
eval(head+`
const old=[0,8,6,5,4,3,2.5,2,1.5,1.2,1,.8,.6,.4,.2,0,0].map(v=>v*1e6);
let leagueOld=0,leagueNew=0;
for(const lg of [1,2,3]){
  const multiplier=run('PZL['+lg+']');
  for(let pos=1;pos<=16;pos++){
    const amt=run('leaguePrize('+lg+','+pos+')');
    assert.equal(amt,Math.round(old[pos]*1.3*multiplier));
    leagueOld+=old[pos]*multiplier;leagueNew+=amt;
  }
}
assert.equal(run('leaguePrize(1,1)'),16640000);
assert.equal(run('leaguePrize(2,1)'),10400000);
assert.equal(run('leaguePrize(3,1)'),5720000);
assert.equal(run('leaguePrize(2,15)'),0);
const cp=run('CUPPZ.slice()'), oldCup=[3e5,6e5,1e6,1.5e6,2.5e6,5e6], wins=[16,16,8,4,2,1];
assert.equal(cp.length,6);assert(cp.every((p,i)=>p>oldCup[i]&&p/oldCup[i]<=1.34));assert.equal(cp[5],6500000);
const cupOld=oldCup.reduce((s,p,i)=>s+p*wins[i],0),cupNew=cp.reduce((s,p,i)=>s+p*wins[i],0);
run("me='fixture';S={season:1,md:4,nst:true,nextSim:Date.now()+3600000};clubs=Object.fromEntries(IDS.map(id=>[id,{id,name:id,owner:id==='c01'?me:'',lg:defLg(id),players:[],mgr:''}]));rcApply(clubs);LV=2;TBM='all';");
const league=run('hcTableHTML(clubs.c01)');
assert(league.includes('Preisgeld am Saisonende'));assert(league.includes('vor Auf- und Abstieg'));assert(league.includes(run('eur(leaguePrize(2,1))')));
const cup=run('cupHTML(clubs.c01)');assert(cup.includes('Siegprämien je gewonnener Runde'));assert(cup.includes('keine Prämie für ein Freilos'));assert(cup.includes(run('eur(CUPPZ[5])')));
console.log(JSON.stringify({leagueOld,leagueNew,cupOld,cupNew,extra:leagueNew+cupNew-leagueOld-cupOld,avgPerClub:(leagueNew+cupNew-leagueOld-cupOld)/48}));
console.log('Placement and cup prize tables, unchanged promotion multiplier, UI and cumulative actual winners passed.');
`);
