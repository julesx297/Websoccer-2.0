/* Isolated fixture regression for real completed-match editorial editions.
   npm-free VM harness, no DB/network writes; when integrated also exercises
   navigation from the actual home tile and match-report dialog/back. */
const F=require('node:fs'),P=require('node:path');
const src=F.readFileSync(P.join(__dirname,'stadium-smoke.cjs'),'utf8');
const head=src.slice(0,src.indexOf("run(`me='test_manager'"));
eval(head+`
if(!index.includes('js/magazine-9001.js'))run(fs.readFileSync('js/magazine-9001.js','utf8'),'js/magazine-9001.js');
run(\`me='fixture';S={season:2,md:4,paused:false,nst:true,nextSim:Date.now()+3600000,interval:60};D={status:'done'};clubs=Object.fromEntries(IDS.map(id=>[id,{id,name:id,owner:id==='c02'?me:'',lg:defLg(id),budget:50000000,players:[],formation:'442',lineup:{},mg:{}}]));rcApply(clubs);
const a='c02',b='c05',c='c06',d='c07';clubs[a].lg=clubs[b].lg=clubs[c].lg=clubs[d].lg=2;
globalThis.now=Date.now();
globalThis.rating=(prefix)=>['GK','DEF','DEF','DEF','DEF','MID','MID','MID','MID','FWD','FWD'].map((p,i)=>[prefix+i,'Spieler '+prefix+i,p,+(6.5+i*.3).toFixed(1)]);
globalThis.goals=[[12,'g',1,'away10','Gasttor'],[38,'g',0,'home10','Heimtor'],[53,'g',1,'away9','Gasttor 2'],[68,'g',0,'home9','Heimtor 2'],[89,'g',0,'home10','Heimtor']];
globalThis.finished=[a,b,3,2,goals,[rating('home'),rating('away')]];
globalThis.fini=now-LIVE-9000;
globalThis.future=now+3600000;
md={s2_1:{season:2,md:1,ko:fini-864e5,r:[[c,d,1,1,[],[[],[]]]]},s2_2:{season:2,md:2,ko:fini,r:[finished,[c,d,0,0,[],[[],[]]]]},s2_3:{season:2,md:3,ko:future,r:[[a,c,9,8,[],[[],[]]]]},s1_30:{season:1,md:30,ko:fini-10*864e5,r:[[a,b,2,0,[],[[],[]]]]}};
ARC=[{season:1,tables:{1:[{id:a},{id:b}],2:[{id:c},{id:d}],3:[]}}];
FEEDALL=[{ts:fini-1000,ty:'t',t:'Öffentlicher Wechsel <Spieler>'},{ts:fini-LIVE,ty:'a',t:'Öffentliche Auktion'},{ts:future,ty:'t',t:'ZUKUNFT'},{ts:fini-2000,ty:'x',t:'Nicht im Transfer-Ticker'},{ts:fini-1000,ty:'t',t:'Öffentlicher Wechsel <Spieler>'}];
offers=[{id:'secret',from:'c03',to:'c04',st:'open',pn:'PRIVATEANFRAGE'}];
ready={s:1,c:1,p:1,m:1};window._ini=1;
\`);
const snapshot=run('JSON.stringify({md,clubs,FEEDALL,offers,ARC,S})');
assert.deepEqual(JSON.parse(run('JSON.stringify(magEditions().map(d=>d.key))')),['s2_2','s2_1','s1_30']);
assert.equal(run('magMatchFacts(finished).late'),true);assert.equal(run('magMatchFacts(finished).comeback'),true);
assert.equal(run('magMatchFacts([finished[0],finished[1],3,0,goals]).complete'),false);
assert(!run('magMatchFacts([finished[0],finished[1],3,0,goals]).detail').includes('89'));
assert.equal(run('magScope(magEditions().at(-1),1).length'),1);assert.equal(run('magScope(magEditions().at(-1),2).length'),0);
let h=run('magazineHTML(mine())');
for(const t of ['90:01 MAGAZIN','Spieltag 2','dreht die Partie','89','img/stadien/c02.jpg','Elf des Spieltags','Spiele zu null','3 : 2'])assert(h.includes(t),t);
assert(!h.includes('9 : 8')&&!h.includes('PRIVATEANFRAGE')&&!h.includes('ZUKUNFT'));
run("MAG_VIEW='matches'");h=run('magazineHTML(mine())');
assert.equal((h.match(/class="mag-player"/g)||[]).length,11);
assert.deepEqual(JSON.parse(run('JSON.stringify(magRatings([finished]).xi.map(x=>[x.pos,x.list.length]))')),[['GK',1],['DEF',4],['MID',4],['FWD',2]]);
assert(h.includes('Alle Ergebnisse')&&h.includes('Spieler home'));
assert.equal(run('magRatings([finished]).xi.flatMap(x=>x.list.map(p=>p.id)).length'),11);
run("MAG_VIEW='transfers'");h=run('magazineHTML(mine())');
assert(h.includes('Öffentlicher Wechsel &lt;Spieler&gt;')&&h.includes('Öffentliche Auktion'));
assert.equal((h.match(/class="mag-transfer"/g)||[]).length,2);
assert(!h.includes('PRIVATEANFRAGE')&&!h.includes('ZUKUNFT')&&!h.includes('Nicht im Transfer-Ticker'));
assert(!h.includes('<Spieler>'));
run("MAG_EDITION='s1_30';MAG_VIEW='matches'");h=run('magazineHTML(mine())');assert(h.includes('Saison 1 · Spieltag 30')&&h.includes('keine Spielernoten'));
assert(h.includes('2 : 0')&&!h.includes('3 : 2'));
run("MAG_EDITION='';MAG_VIEW='highlights';tab='home'");
assert(run('magazineHomeTile(mine())').includes('Spieltagszeitung'));
assert.equal(run('magazineNeedsRefresh()'),false);
assert.equal(run('md.s2_3.ko=fini;magazineNeedsRefresh()'),true);
assert(run('magazineHomeTile(mine())').includes('Spieltag 3'));
assert.equal(run('magazineNeedsRefresh()'),false);
run("md.s2_3.ko=future");
assert.equal(run('JSON.stringify({md,clubs,FEEDALL,offers,ARC,S})'),snapshot);
if(run("VALIDTAB.includes('magazine')")){
 run("goRoot('home')");assert(el('#main').innerHTML.includes('magazineOpen()'));
 run("magazineOpen()");assert.equal(run('tab'),'magazine');assert(el('#main').innerHTML.includes('90:01 MAGAZIN'));
 run("showM('s2_2','c02','c05')");assert(el('#dlg').innerHTML.includes('3 : 2'));run("closeD()");assert.equal(run('tab'),'magazine');
 run("hcBack()");assert.equal(run('tab'),'home');
}
run("md={};MAG_EDITION='';MAG_VIEW='highlights';MAG_LEAGUE=0");
assert(run('magazineHTML(mine())').includes('Die erste Ausgabe ist in Arbeit'));
assert(run('magazineHomeTile(mine())').includes('Nach dem ersten Spieltag'));
console.log('Magazine: live spoiler gate, true comeback and late winner, real ratings 4-4-2, scores, public feed and escaping, archived edition, home tile and clock-refresh passed.');
`);
