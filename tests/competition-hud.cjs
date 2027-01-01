/* Fixture regression: competition views, no result spoilers, real title derivation and separate statistics. */
const F=require('node:fs'),P=require('node:path');
const src=F.readFileSync(P.join(__dirname,'stadium-smoke.cjs'),'utf8');
const head=src.slice(0,src.indexOf("run(`me='test_manager'"));
eval(head+`
run(\`me='fixture';S={season:2,md:20,paused:false,nst:true,nextSim:Date.now()+3600000,interval:60};D={status:'done'};clubs=Object.fromEntries(IDS.map(id=>[id,{id,name:id,owner:id==='c06'?me:'',lg:defLg(id),budget:50000000,players:[],formation:'442',lineup:{},mg:{}}]));rcApply(clubs);
const a='c06',b='c05';globalThis.fini=Date.now()-LIVE-120000;globalThis.future=Date.now()+60000;
globalThis.cupFixture=[a,b,2,1,[[10,'g',0,'pCup','Pokaltorjäger','pPass','Pokalvorlage'],[13,'y',1,'pYellow','Pokalgelb'],[40,'g',1,'pAway','Gastspieler'],[80,'g',0,'pCup','Pokaltorjäger']], [[],[]],null];
globalThis.leagueFixture=[a,b,1,0,[[10,'g',0,'pLeague','Ligastürmer','','']], [[],[]]];
CUPS={s1:{season:1,win:a,rd:{1:{ko:fini,ms:[cupFixture]},6:{ko:fini,ms:[cupFixture]}}},s2:{season:2,win:a,rd:{1:{ko:fini,ms:[cupFixture]},6:{ko:future,ms:[cupFixture]}},kos:{6:future}}};
ARC=[{season:1,tab:[{id:'c01',pos:1}],tables:{1:[{id:'c01',pos:1}],2:[{id:a,pos:1}],3:[{id:'c03',pos:1}]},cup:a}];
S.hof=[{season:1,id:'c01'}];
S.schof=[{id:'supercup_s1',s:1,w:a,from:a,to:b,ko:fini,score:[1,0]},{id:'supercup_s2',s:2,w:a,from:a,to:b,ko:future,score:[2,0]}];
FRS=[];md={s2_1:{season:2,md:1,ko:fini,r:[leagueFixture]}};clubs[b].lg=clubs[a].lg;ready={s:1,c:1,p:1,m:1};window._ini=1;
\`);
assert.equal(run('hcHistoryData(mine()).total'),3,'Liga 2 title, cup and finished Supercup; no future titles');
assert.equal(run('hcHistoryData(mine()).league2.length'),1);
assert.deepEqual(JSON.parse(run('JSON.stringify(hcLeagueChampions(2).map(x=>x.id))')),['c06']);
assert(run('hcHistoryRoom(mine(),hcHistoryData(mine()))').includes('img/history/supercup.webp'));
assert(run('histHTML(mine())').includes('Saisonchronik'));
assert(run('hcClubHonors(mine())').includes('3 Titel'));
assert.equal(run('hcCupWinner(CUPS.s2)'),null);
run("HCCUP_ROUND=6;HCCUP_VIEW='matches';HCCUP_SEASON=0");
let h=run('cupHTML(mine())');assert(h.includes('– : –')&&!h.includes('POKALSIEGER · SAISON 2'));
run("HCCUP_VIEW='stats'");h=run('cupHTML(mine())');assert(h.includes('Pokaltorjäger')&&!h.includes('Ligastürmer'));
const l=run('scorersHTML(lgOf(mine().id))');assert(l.includes('Ligastürmer')&&!l.includes('Pokaltorjäger'));
run("HCCUP_SEASON=1;HCCUP_VIEW='matches'");assert(run('cupHTML(mine())').includes('POKALSIEGER · SAISON 1'));
run("HCCUP_SEASON=0;CUPS.s2.rd[6].ko=fini;CUPS.s2.kos[6]=fini");
assert.equal(run('hcHistoryData(mine()).total'),4);
assert(run('hcCupLiveHTML(mine())')==='');
run("CUPS.s2.rd[6].ko=Date.now()+60000");
assert(run('hcCupLiveHTML(mine())').includes('– : –'));
assert(run('hcCompetitionCalendar(mine())').includes('Supercup'));
assert(run('hcTableHTML(mine())').includes('Pokale & Qualifikation'));
assert(run('scHTML(mine())').includes('img/history/supercup.webp'));
if(process.env.HC_COMP_PREVIEW_DATA&&process.env.HC_APP_PREVIEW_DATA){
 const base=JSON.parse(F.readFileSync(process.env.HC_APP_PREVIEW_DATA,'utf8')),out={};
 const add=(name,key,markup)=>out[name]={...base[key],main:markup};
 run("HCCUP_VIEW='matches';HCCUP_ROUND=6");add('Live – Pokalfinale','cup',run('cupHTML(mine())'));
 run("HCCUP_VIEW='stats'");add('Live – Pokalstatistiken','cup',run('cupHTML(mine())'));
 run("CUPS.s2.rd[6].ko=fini;S.schof[1].ko=fini");add('Historie – neue Titel','hist',run('histHTML(mine())'));
 add('Live – Supercup','supercup',run('scHTML(mine())'));
 add('Live – Table Wettbewerbe','table',run('hcTableHTML(mine())'));
 F.writeFileSync(process.env.HC_COMP_PREVIEW_DATA,JSON.stringify(out));
}
console.log('Competition HUD: current and archived cup, no premature winner/results, separated league/cup stats, league tiers and supercup title chronology, navigation and calendar passed.');
`);
