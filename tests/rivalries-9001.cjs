/* Dynamic rivalry calculation + isolated application integration. No network/DB. */
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(path.join(__dirname,'stadium-smoke.cjs'),'utf8'),header=src.slice(0,src.indexOf("run(`me='test_manager'"));
eval(header+`
if(typeof context.hcRivalriesData!=='function')run(fs.readFileSync('js/rivalries-9001.js','utf8'),'js/rivalries-9001.js');
run(\`
  me='rival_manager';window._ini=1;
  S={season:2,md:20,nextSim:Date.now()+3600000,interval:60,tmp:1,nst:true};
  clubs=Object.fromEntries(IDS.map(id=>[id,{id,name:id,owner:id==='c02'?me:'',mgr:'',budget:50000000,formation:'442',lineup:{},players:[],lg:defLg(id)}]));rcApply(clubs);
  pool=[];md={};ARC=[];CUPS={};FRS=[];D={status:'done'};ready={s:1,c:1,p:1,m:1};
  const rr_H='c02',rr_A='c08',rr_R='c06',rr_K=hcRivalKey(rr_H,rr_A),rr_old=Date.now()-1e7,rr_future=Date.now()+1e7;
  const rr_ordinary=[rr_H,rr_A,2,1,[[20,'g',0],[65,'g',1],[89,'g',0]],[]],rr_draw=[rr_A,rr_H,1,1,[[40,'g',0],[60,'g',1]],[]],rr_cup=[rr_H,rr_A,0,1,[[83,'g',1]],[],null];
  const rr_sample=() => ({
    state:S,clubMap:clubs,records:{
       's1_2':{season:1,md:2,ko:rr_old,r:[rr_draw]},
       duplicate:{season:1,md:2,ko:rr_old,r:[rr_draw]},
       's2_13':{season:2,md:13,ko:rr_old,r:[rr_ordinary]},
       's2_20':{season:2,md:20,ko:rr_future,r:[[rr_H,rr_A,0,7,[],[]]]},
       's2_21':{season:2,md:21,ko:Date.now()-LIVE/2,r:[[rr_H,rr_A,0,3,[],[]]]}
    },
    cups:{s1:{season:1,rd:{5:{ko:rr_old,ms:[rr_cup]}}},s2:{season:2,rd:{6:{ko:rr_future,ms:[[rr_H,rr_A,0,0,[],[],[4,5]]]}}}},
    archives:[],friendlies:[{id:'fr',from:rr_H,to:rr_A,st:'played',ko:rr_old,r:[rr_ordinary],w:rr_H}],
    players:[{id:'p1',n:'Testtransfer',th:[{s:2,m:10,f:clubs[rr_H].name,t:clubs[rr_A].name,a:50e6},{s:2,m:10,f:clubs[rr_H].name,t:clubs[rr_A].name,a:50e6},{s:2,m:10,f:clubs[rr_H].name,t:clubs[rr_A].name,a:70e6,y:'L'},{s:2,m:10,f:clubs[rr_H].name,t:clubs[rr_R].name,a:2e6}]}],
    now:Date.now()
  });
  const a=rr_sample();a.state={...S,schof:[{id:'sc',s:1,from:rr_H,to:rr_A,ko:rr_old,w:rr_A,score:[1,1],pen:[4,5]}]};
  a.friendlies.push({id:'sc',sc:1,scs:1,st:'played',from:rr_H,to:rr_A,ko:rr_old,w:rr_A,r:[[rr_H,rr_A,1,1]],pen:[4,5]});
  const rr_result=hcRivalriesData(a).get(rr_K);
\`);
assert.equal(run('rr_result.meetings'),4,'only 2 completed league games, 1 cup and 1 deduplicated Supercup');
assert.equal(run('rr_result.winsA'),1);
assert.equal(run('rr_result.draws'),2);
assert.equal(run('rr_result.winsB'),1);
assert.equal(run('rr_result.events.filter(e=>e.type==="transfer").length'),1);
assert.equal(run('rr_result.events.filter(e=>e.type==="late").length'),1);
assert.equal(run('rr_result.events.filter(e=>e.type==="supercup").length'),1);
assert.equal(run('rr_result.events.find(e=>e.type==="cup").effective'),14);
assert.equal(run('hcRivalLateWinner([rr_H,rr_A,2,1,[[85,"g",0],[87,"g",1],[88,"g",0]]])'),88);
assert.equal(run('hcRivalLateWinner([rr_H,rr_A,2,1,[[5,"g",0],[10,"g",0],[89,"g",1]]])'),0);
assert.equal(run('hcRivalLateWinner([rr_H,rr_A,2,1,[[89,"g",0]]])'),0,'incomplete match events cannot invent a late winning goal');
assert.equal(run('hcRivalriesData({...rr_sample(),state:{season:9},records:{"s1_2":rr_sample().records.s1_2},cups:{},players:[]}).get(rr_K).score'),0);
assert.equal(run('hcRivalriesData({...rr_sample(),before:13}).get(rr_K).meetings'),2,'simulation excludes the current matchday');
assert.equal(run('hcRivalDemand(100,1)'),0);
assert.equal(run('hcRivalDemand(100,2)'),.05);
assert.equal(run('hcRivalDemand(0,8)'),0);
assert.equal(run('hcRivalAttendance(20000,21000,.05)'),21000);
assert.equal(run('hcRivalAttendance(20000,20200,1)'),20200);
assert.equal(run('hcRivalAttendance(999,5000,.05)'),1039);
assert.equal(run('hcRivalAttendance(20000,25000,-1)'),20000);
assert.equal(run('hcRivalAttendance(20000,19997,.05)'),19997);
// Actual roll-over season results are used for previous seasons (not current club status).
run(\`
  const rr_records={};for(let d=1;d<=30;d++){rr_records['s2_'+d]={season:2,md:d,ko:rr_old,r:fixt(d).map(([h,a])=>[h,a,0,0,[],[]])}}
  const rr_ranked=hcRivalriesData({state:S,clubMap:clubs,records:rr_records,players:[],now:Date.now()});
  const rr_titleEvents=[...rr_ranked.values()].flatMap(x=>x.events).filter(e=>e.type==='title');
  const rr_capped=hcRivalriesData({state:S,clubMap:clubs,records:rr_records,cups:CUPS,players:Array.from({length:5},(_,i)=>({id:'u'+i,n:'P'+i,th:[{s:2,m:i,f:clubs[rr_H].name,t:clubs[rr_A].name,a:40e6}]})),now:Date.now()});
\`);
assert(run('rr_titleEvents.length')>0,'complete tied standings yield verified direct duels late in the season');
assert(run('rr_titleEvents.every(e=>e.d>=17)'));
assert.equal(run('rr_capped.get(rr_K).events.filter(x=>x.type==="transfer").length'),2);
assert(run('[...rr_capped.values()].every(x=>x.score>=0&&x.score<=100&&x.bonus>=0&&x.bonus<=.05)'));
assert.equal(run('hcRivalriesData({state:S,clubMap:clubs,records:{"s2_27":{season:2,md:27,ko:rr_old,r:[rr_draw]}},now:Date.now()}).get(rr_K).events.some(e=>e.type==="title")'),false,'incomplete table cannot invent title rivalry');
// Legacy manual c.rv does not grant any effect; actual dynamic bonus is bounded in both stadium modes.
run(\`
  const rr_testClub={...clubs[rr_H],rv:rr_A,players:[]};let m=MGD(rr_testClub);m.fans=55;m.f5=['N','N','N'];m.st2.z=90;
  const rr_normal=nsAtt(rr_testClub,m,66,false),rr_legacy=nsAtt(rr_testClub,m,66,true),rr_boosted=nsAtt(rr_testClub,m,66,false,.05),rr_full=nsAtt(rr_testClub,{...m,st2:{...m.st2,ps:50,pt:50,pv:50,z:100},fans:100,f5:['S','S','S','S','S']},95,true,.05);
\`);
assert.equal(run('rr_normal.tot'),run('rr_legacy.tot'));
assert(run('rr_boosted.tot>rr_normal.tot&&rr_boosted.tot<=rr_normal.tot*1.05'));
assert(run('rr_boosted.tix>rr_normal.tix'));
assert(run('rr_full.tot<=capOf(m)'));
run(\`
  md={};CUPS={};FRS=[];pool=[];const rr_before=JSON.stringify(clubs);
  const rr_empty=rivalriesHTML(clubs[rr_H]);
  md=rr_sample().records;CUPS=rr_sample().cups;pool=rr_sample().players;const rr_filled=rivalriesHTML(clubs[rr_H]);
\`);
assert(run('rr_empty.includes("Noch keine Rivalität entstanden")'));
assert(run('rr_filled.includes("INTENSITÄT")&&rr_filled.includes("Spätes Siegtor")&&rr_filled.includes("Leverkusen")'));
assert(run('rr_filled.includes("s2_13")&&rr_filled.includes("showM")'),'competitive match links generated from actual records');
assert.equal(run('JSON.stringify(clubs)'),run('rr_before'),'display does not mutate live game state');
assert(!run('rivalCard(clubs[rr_H]).includes("rvSet")'));
console.log('Dynamic rivalry: completed matches only, late winners, deterministic title race, transfers, decay, capacity and legacy retirement, verified markup/navigation hooks passed.');
`);
