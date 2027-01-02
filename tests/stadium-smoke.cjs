const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const cwd=path.resolve(__dirname,'..'); process.chdir(cwd); const index=fs.readFileSync('index.html','utf8');
// Run: node tests/stadium-smoke.cjs (Node.js + Python 3 with lxml).
// Isolated VM smoke test: no database, networking, timers or browser required.
// Tests app script loading, generated markup and navigation state; not a DOM/layout test.
const els=new Map();
const {execFileSync}=require('child_process');
const parseCode=`import sys,json
from lxml import html,etree
r=html.fragment_fromstring(sys.stdin.read(),create_parent=True)
def cv(e):
 if not isinstance(e.tag,str): return None
 return dict(tag=e.tag.upper(),attrs=dict(e.attrib),html=etree.tostring(e,encoding='unicode',method='html',with_tail=False),inner=(e.text or '')+''.join(etree.tostring(c,encoding='unicode',method='html') for c in e),text=e.text_content(),first=e.text or (e[0].text_content() if len(e) else ''),children=[cv(c) for c in e if isinstance(c.tag,str)])
print(json.dumps([cv(c) for c in r if isinstance(c.tag,str)]))`
function parsed(o,parent){const n={tagName:o.tag,outerHTML:o.html,innerHTML:o.inner,textContent:o.text,parentElement:parent,classList:{contains:k=>(o.attrs.class||'').split(' ').includes(k)},firstChild:{textContent:o.first}};n.children=o.children.map(x=>parsed(x,n));n.querySelectorAll=q=>{const out=[];function visit(e){for(const x of e.children){if(q===x.tagName.toLowerCase()||(q.startsWith('.')&&x.classList.contains(q.slice(1))))out.push(x);visit(x)}}visit(n);return out};n.querySelector=q=>n.querySelectorAll(q)[0]||null;return n}
function makeEl(detached=false){let html='';const node={textContent:'',style:{setProperty(){},removeProperty(){}},dataset:{},classList:{add(){},remove(){},contains(){return false},toggle(){}},addEventListener(){},remove(){if(this.id)els.delete('#'+this.id)},appendChild(n){if(n.id)els.set('#'+n.id,n)},insertAdjacentHTML(pos,v){html=pos==='afterbegin'?v+html:html+v},querySelector(q){if(q==='.sheet'&&html.includes('class="card sheet"')){return {innerHTML:html.replace(/^.*?<div class="card sheet"[^>]*>/s,'').replace(/<\/div>$/,''),insertAdjacentHTML(pos,v){html=html.replace(/(<div class="card sheet"[^>]*>)/,'$1'+v)},parentNode:this}}return null},querySelectorAll(){return []},scrollTop:0};
Object.defineProperty(node,'innerHTML',{get:()=>html,set:v=>{html=v}});Object.defineProperty(node,'children',{get(){if(!detached||!html)return[];return JSON.parse(execFileSync('python',['-c',parseCode],{input:html,encoding:'utf8'})).map(o=>parsed(o,node))}});return node}
function el(s){if(!els.has(s))els.set(s,makeEl());return els.get(s)}
const roots=new Set(['body','html','#main','#ttl','#top','#pgt','#sub','#nav']);
function query(s){if(roots.has(s))return el(s);if(s==='#dlg .sheet')return els.get('#dlg')?.querySelector('.sheet')||null;if(/^#[\w-]+$/.test(s)){if(els.has(s)&&s==='#dlg')return els.get(s);if(el('#main').innerHTML.includes('id="'+s.slice(1)+'"'))return el(s)}return null}
const document={body:el('body'),documentElement:el('html'),querySelector:query,getElementById:s=>query('#'+s),querySelectorAll:()=>[],addEventListener(){},createElement:()=>makeEl(true),activeElement:null};
const local=new Map([['ws_intro_9001','1']]);const localStorage={getItem:k=>local.get(k)||null,setItem(k,v){local.set(k,String(v))},removeItem(k){local.delete(k)}};
const context={console,document,localStorage,navigator:{userAgent:'test',platform:'test'},location:{protocol:'http:'},matchMedia:()=>({matches:false}),setTimeout:()=>0,setInterval:()=>0,clearTimeout(){},clearInterval(){},requestAnimationFrame:()=>0,MutationObserver:class{observe(){}},HTMLInputElement:class{},claude:{use:()=>new Promise(()=>{})},scrollTo(){},addEventListener(){},Notification:{permission:'denied'},alert(){},confirm(){return false},prompt(){return null},Date,Math,JSON};
Object.defineProperty(context.HTMLInputElement.prototype,'value',{get(){return ''},set(v){}});
context.window=context;context.globalThis=context;vm.createContext(context);
const run=(s,name='test')=>vm.runInContext(s,context,{filename:name});
for(const [,file] of index.matchAll(/<script src="([^"]+)"/g)){if(file.startsWith('http')||file==='sb.js')continue;const p=file.split('?')[0];try{run(fs.readFileSync(p,'utf8'),p)}catch(e){console.error('Script load:',p,e);throw e}}
run(`me='test_manager'; S={season:1,md:6,nextSim:Date.now()+3600000,interval:60,tmp:1};
clubs=Object.fromEntries(IDS.map(id=>[id,{id,name:id,owner:id==='c06'?me:'',mgr:id==='c06'?'Testmanager':'',budget:14270000,formation:'442',lineup:{},players:[],mg:{hist:[[1,1,12800000],[1,2,13200000],[1,3,13000000],[1,4,15000000],[1,5,14600000]]}}]));
rcApply(clubs);
const c=clubs.c06; c.players=slotsOf(c).map((sl,i)=>({...newP(sl.pos,72,22,28),id:'test'+i,n:i===10?'Ange-Yoan Bonny':'Testspieler '+i,dp:sl.role})); c.players.forEach((p,i)=>{ensure(p);p.no=i+1});slotsOf(c).forEach((sl,i)=>c.lineup[sl.key]=c.players[i].id);
for(let i=1;i<=5;i++){const rs=fixt(i).map(([h,a])=>[h,a,h==='c06'?3:1,a==='c06'?3:0,[],[h==='c06'?[['test10','Ange-Yoan Bonny','FWD',8.4]]:[],a==='c06'?[['test10','Ange-Yoan Bonny','FWD',8.4]]:[]]]);md['s1_'+i]={season:1,md:i,ko:Date.now()-(6-i)*864e5,r:rs};}
ready={s:1,c:1,p:1,m:1};tab='home';window._ini=1;render();`);
const snapshots={},screens={};
const capture=(name)=>{const d=els.get('#dlg');screens[name]={main:el('#main').innerHTML.replace(/<div([^>]* id="(lvfr|lvh|lvg|lvf|msgs)"[^>]*)><\/div>/g,(_,a,id)=>'<div'+a+'>'+el('#'+id).innerHTML+'</div>'),ttl:el('#ttl').innerHTML,top:el('#top').innerHTML,pgt:el('#pgt').innerHTML,sub:el('#sub').innerHTML,nav:el('#nav').innerHTML,tab:document.body.dataset.tab,view:document.body.dataset.view,draftMode:document.body.dataset.draftMode,draftLive:document.body.dataset.draftLive,dlg:d?{html:d.innerHTML,style:d.style.cssText,k:d.dataset.k}:null}};
// Populate non-empty market and bench states with fictional test data only.
run(`clubs.c06.players.push(...['MID','DEF','FWD','GK'].map((pos,i)=>({...newP(pos,68,22,28),id:'bench'+i,n:'Maximilian Testspieler '+(i+1)})));clubs.c06.players.forEach(p=>ensure(p));clubs.c06.bench=['bench0','bench1'];clubs.c05.players=[{...newP('FWD',69,22,28),id:'market1',n:'Alexander Beispielspieler',ls:{ask:1200000,md:6,s:1}}];ensure(clubs.c05.players[0]);pool=[{...newP('MID',65,22,28),id:'free1',n:'Freier Testspieler'}];ensure(pool[0]);render()`);
const baseline=run("JSON.stringify({md,hist:clubs.c06.mg.hist})");capture('home');
const initial=el('#main').innerHTML;
assert(!initial.includes('Spieler der Woche')&&!initial.includes('hc-week'));assert(initial.includes('Spieltagszeitung'));
for(const t of ['hc-hud','14,27','hc-spark','hc-match','Aufstellung festlegen'])assert(initial.includes(t),t);
// Each registered club has an actual stadium asset; use the fixture's home team.
for(const id of run('Object.keys(RCL)'))assert(fs.existsSync('img/stadien/'+id+'.jpg'),id);
const host=run("fixt(S.md).find(p=>p.includes('c06'))[0]");
assert(initial.includes('url(img/stadien/'+host+'.jpg)'), 'upcoming fixture home venue');
assert.equal(run("stadUrl('unknown')"),'');
assert.equal(run("stadUrl('toString')"),'');
assert(run("stadPic('c06',170)").includes('img/stadien/c06.jpg'));
assert.equal((el('#nav').innerHTML.match(/hud-nav-item/g)||[]).length,5);
assert(el('#top').innerHTML.includes("go('inbox')"));
assert(el('#ttl').innerHTML.includes('hudMenu()'));assert(el('#ttl').innerHTML.includes('90:01'));assert(el('#top').innerHTML.includes('hc-desktop-link'));assert(el('#main').innerHTML.includes('hc-dashboard-grid'));
run('hudMenu()');assert((els.get('#dlg')?.innerHTML||'').includes("go('teamhub')"));assert((els.get('#dlg')?.innerHTML||'').includes("go('homeinfo')"));capture('Menü');run('closeD()');
run("go('homeinfo')");for(const t of ['Zu erledigen','Gegner','Letztes Spiel','Tagesblatt','Weitere Vereinsinfos','Aufstellung bis'])assert(el('#main').innerHTML.includes(t),t);run("hcBack()");
assert(el('#sub').innerHTML==='');
// Matchday cockpit retains the real fixture while paused; no stale kickoff deadline or timer.
const expectedPair=run("fixt(S.md).find(p=>p.includes('c06'))"),expectedOpp=expectedPair.find(id=>id!=='c06');
assert(initial.includes('data-hc-match-state="upcoming"'));assert(!initial.includes('hc-match-opponent'));
assert(initial.includes('Aufstellung bis'));assert(initial.includes(expectedPair[0]==='c06'?'Heimspiel':'Auswärtsspiel'));
// Quick club profiles are linked directly from both match crests, not a separate shortcut.
assert.equal((initial.match(/data-match-club=/g)||[]).length,2);
assert(initial.includes('data-match-club="'+expectedPair[0]+'"'));assert(initial.includes('data-match-club="'+expectedPair[1]+'"'));
const profileBaseline=run('JSON.stringify({clubs,md,S})');
for(const id of expectedPair){run("showClubBrief("+JSON.stringify(id)+")");const profile=els.get('#dlg').innerHTML;
 assert(profile.includes('data-club-brief="'+id+'"'));assert(profile.includes('img/stadien/'+id+'.jpg'));assert(profile.includes('data-kit="'+id+'_home"'));assert(profile.includes('data-kit="'+id+'_away"'));
 for(const label of ['Ø Kaderstärke','Kaderwert','Ø Alter','Spieler','Trikots'])assert(profile.includes(label),label);
 assert(!profile.includes('Spieler wählen'));assert(!profile.includes('Spieler verkaufen'));assert(!profile.includes('class="lst"'));capture('Vereinsprofil – '+id);run('closeD()');}
assert.equal(run('JSON.stringify({clubs,md,S})'),profileBaseline);
assert(run("(()=>{const c=clubs.c06,d=hcClubBriefData(c);return d.count===c.players.length&&d.strength===c.players.reduce((a,p)=>a+p.s,0)/c.players.length&&d.value===c.players.reduce((a,p)=>a+p.v,0)})()"));
for(const id of run('IDS')){const text=run("hcClubBriefHTML(clubs["+JSON.stringify(id)+"])");assert(text.includes('data-original-kits="'+id+'"'));assert(text.includes('img/stadien/'+id+'.jpg'))}
run("showClubBrief('c34')");assert(els.get('#dlg').innerHTML.includes('Decathlon Arena – Stade Pierre-Mauroy'));capture('Vereinsprofil – langer Stadionname');run('closeD()');
run("showClubBrief('c29')");capture('Vereinsprofil – langer Vereinsname');run('closeD()');
run("S.paused=true;render()");const pausedHome=el('#main').innerHTML;
assert(pausedHome.includes('data-hc-match-state="paused"'));assert(pausedHome.includes('Anstoß noch offen'));
assert(pausedHome.includes('url(img/stadien/'+host+'.jpg)'));assert(pausedHome.includes('Aufstellung vorbereiten'));assert(pausedHome.includes(run('clubs.'+expectedOpp+'.name')));
assert(!pausedHome.includes('class="acd"'));assert(!pausedHome.includes('Aufstellung bis'));assert(!pausedHome.includes('Uhr'));assert(!el('#top').innerHTML.includes('hud-cd'));capture('home – pausiert');
run("go('homeinfo')");assert(el('#main').innerHTML.includes('Anstoß noch offen'));assert(!el('#main').innerHTML.includes('Aufstellung bis'));run("go('home')");
run("S.paused=false;S.nextSim=Date.now()+60000;render()");assert(el('#main').innerHTML.includes('Aufstellungsfrist erreicht'));capture('home – Aufstellungsschluss');
run("S.nextSim=Date.now()+3600000;S.md=Array.from({length:30},(_,i)=>i+1).find(n=>fixt(n).some(p=>p[1]==='c06'));render()");
const awayHost=run("fixt(S.md).find(p=>p[1]==='c06')[0]");assert(el('#main').innerHTML.includes('Auswärtsspiel'));assert(el('#main').innerHTML.includes('url(img/stadien/'+awayHost+'.jpg)'));capture('home – auswärts');
run("S.md=Array.from({length:30},(_,i)=>i+1).find(n=>fixt(n).some(p=>p[0]==='c06'));render()");assert(el('#main').innerHTML.includes('Heimspiel'));assert(el('#main').innerHTML.includes('url(img/stadien/c06.jpg)'));capture('home – heim');
run("S.paused=true;render()");const longSample=run("hcMatchHero(clubs.c06,['c34','c06'],1,Date.now())");assert(longSample.includes('Decathlon Arena – Stade Pierre-Mauroy'));assert(longSample.includes('url(img/stadien/c34.jpg)'));assert(longSample.includes('Auswärtsspiel'));el('#main').innerHTML=el('#main').innerHTML.replace(/<section class="hc-panel hc-match hc-match-cockpit[\s\S]*?<\/section>/,longSample);capture('home – langer Stadionname');
run("S.md=6;S.nextSim=Date.now()+3600000;S.paused=false;render()");
if(process.env.HC_PREVIEW_DATA)fs.writeFileSync(process.env.HC_PREVIEW_DATA,JSON.stringify({main:initial,ttl:el('#ttl').innerHTML,top:el('#top').innerHTML,pgt:el('#pgt').innerHTML,nav:el('#nav').innerHTML}));console.log('normal state, ratings, finance, preserved sections: OK');
for(const [expr,result] of [
["S.paused=true;render()",'Liga pausiert'],["S.paused=false;S.nextSim=9e15;render()",'Nach dem Draft'],["S.nextSim=Date.now()+3600000;md={};clubs.c06.mg.hist=[];render()",'Hier erscheint deine erste Ausgabe.'],["md={test:{season:1,md:5,ko:Date.now()+60000,r:[['c06','c05',1,0,[],[[],[]]]]}};render()",'Aufstellung gesperrt'],["md.test.ko=Date.now()-40000;md.test.r[0][4]=[[1,'g',0,'test10']];render()",'LIVE'],["md={};S.md=0;render()",'Spielfrei']]){
 run(expr);assert(el('#main').innerHTML.includes(result),result);if(result==='Aufstellung gesperrt'||result==='LIVE')assert(el('#main').innerHTML.includes('url(img/stadien/c06.jpg)'),result+' venue');capture('home – '+result);console.log('state',result,'OK')
}
run("S.md=6;S.nextSim=Date.now()+3600000;md=JSON.parse("+JSON.stringify(baseline)+").md;clubs.c06.mg.hist=JSON.parse("+JSON.stringify(baseline)+").hist;render()");

const keys=run("GR.flatMap(g=>g[2].map(x=>x[0]))");
for(const t of keys){
 run("go("+JSON.stringify(t)+")");assert.equal(run("tab+(tab==='mgr'?':'+mgT:'')"),t);
 assert(el('#main').innerHTML.length>0,t);
 assert.equal((el('#nav').innerHTML.match(/hud-nav-item/g)||[]).length,5,t);
 snapshots[t]=el('#main').innerHTML+el('#nav').innerHTML+el('#pgt').innerHTML+el('#sub').innerHTML+el('#top').innerHTML;
 capture(t);
 console.log('route',t,'OK');
}
run("go('matches')");assert(el('#nav').innerHTML.includes('onclick="goRoot(\'gameshub\')"'));assert(!el('#nav').innerHTML.includes('onclick="go(\'matches\')"'));assert(el('#nav').innerHTML.includes('>Wettbewerbe</span>'));
for(const [g,k] of [['home','home'],['team','teamhub'],['games','gameshub'],['club','clubhub']]){
 run("goG("+JSON.stringify(g)+")");assert.equal(run("tab"),k);
 assert.equal(el('#sub').innerHTML,'');
}
for(const [t,k] of [['market','transferhub'],['mgr:tr','teamhub'],['stats','gameshub'],['mgr:ac','clubhub'],['inbox','home']]){
 run("goRoot("+JSON.stringify(k)+");go("+JSON.stringify(t)+")");assert(el('#sub').innerHTML.includes('hcBack()'),t);assert.equal(run('hcNavPrevious(hcRoute()).k'),k);
}
run("go('teamhub')");assert(el('#main').innerHTML.includes("go('transferhub')"));
run("go('transferhub')");for(const t of ['offers','market','auction','search','wl'])assert(el('#main').innerHTML.includes("go('"+t+"')"),t);
run("go('clubhub')");assert(!el('#main').innerHTML.includes("go('set')"));assert(!el('#main').innerHTML.includes("go('admin')"));assert(el('#main').innerHTML.includes("go('chat')"));assert(el('#main').innerHTML.includes("go('clubteam')"));assert(el('#main').innerHTML.includes('hc-club-management'));assert(el('#main').innerHTML.includes('hc-club-league'));assert(el('#main').innerHTML.includes("go('table')"));assert(!el('#main').innerHTML.includes("go('squad')"));assert(!el('#main').innerHTML.includes("go('kader')"));run("go('clubteam')");assert(el('#main').innerHTML.includes('hc-club-subpage'));assert(el('#main').innerHTML.includes("go('squad')"));assert(el('#main').innerHTML.includes("go('kader')"));assert.equal((el('#main').innerHTML.match(/class="clean-row"/g)||[]).length,2);run("go('squad')");assert(el('#main').innerHTML.includes('hud-pitch'));assert.equal(run('hcNavPrevious(hcRoute()).k'),'clubteam');run("go('clubteam');go('kader')");assert(el('#main').innerHTML.includes('hud-kader'));assert.equal(run('hcNavPrevious(hcRoute()).k'),'clubteam');run("go('teamhub');go('squad')");assert.equal(run('hcNavPrevious(hcRoute()).k'),'teamhub');
// Navigation regression: previous page, not category parent. Root nav and
// swipe/back semantics share the same route trail and nested contexts.
const backRoutes=(origin,chain)=>{run("goRoot("+JSON.stringify(origin)+")");for(const k of chain)run("go("+JSON.stringify(k)+")");for(const k of [origin,...chain.slice(0,-1)].reverse()){assert.equal(run('hcNavPrevious(hcRoute()).k'),k);run('hcBack()');assert.equal(run('hcRoute()'),k)}};
backRoutes('home',['mgr:fin','market','search']);
backRoutes('clubhub',['table','matches','cup','supercup']);
backRoutes('teamhub',['search','mgr:observe','mgr:devloan']);
backRoutes('inbox',['offers','market','wl']);
backRoutes('clubhub',['clubteam','squad']);
backRoutes('teamhub',['kader']);
run("goRoot('clubhub');go('mgr:ov');go('mgr:fin');tvOpen('mgfin',2)");assert.equal(run('hcNavPrevious(hcRoute()).inner'),'tile');run('hcBack()');assert.equal(run('TV.mgfin'),null);run('hcBack()');assert.equal(run('hcRoute()'),'mgr:ov');
run("goRoot('gameshub');go('matches');mdSel=7;LV=3;go('table');LV=1;hcBack()");assert.equal(run('hcRoute()'),'matches');assert.equal(run('mdSel'),7);assert.equal(run('LV'),3);run('hcBack()');assert.equal(run('hcRoute()'),'gameshub');
run("goRoot('gameshub');go('fr');go('squad',{friendly:true})");assert.equal(run('FM'),true);run('hcBack()');assert.equal(run('hcRoute()'),'fr');run("goRoot('teamhub');go('squad')");assert.equal(run('FM'),false);
run("ADM=me;goRoot('set');go('admin');admOpen('daten');ADMA='fixture'");assert.equal(run('hcNavPrevious(hcRoute()).inner'),'admin');run('hcBack()');assert.equal(run('ADMA'),null);run('hcBack()');assert.equal(run('ADMV'),null);run('hcBack()');assert.equal(run('hcRoute()'),'set');
run("goRoot('home');go('news');goRoot('clubhub')");assert.equal(run('hcNavTrail.length'),0);assert.equal(el('#sub').innerHTML,'');
console.log('Back trail: actual origin, nested pages, finance tiles, league filter, friendly lineup, admin levels and root reset OK');
console.log('all application scripts loaded in isolated VM (no Supabase, no timers)');

// Verified real secondary positions: stable identities and market values, with legacy learned positions.
assert.equal(run('mkReal().length'),1534);assert.equal(run('Object.keys(REAL_SECONDARY).length'),1189);
assert.equal(run('mkReal().filter(p=>secondaryOf(p).length).length'),1188);
assert.equal(run('mkReal().reduce((n,p)=>n+secondaryOf(p).length,0)'),1949);
assert.equal(run("PX(mkReal().find(p=>p.id==='r16'))"),'OM/ZM/LA');
assert.equal(run("fit(mkReal().find(p=>p.id==='r16'),'ZM')"),1);
assert.equal(run("fit(mkReal().find(p=>p.id==='r16'),'LA')"),1);
assert.equal(run("fit(mkReal().find(p=>p.id==='r16'),'OM')"),1);
assert.equal(run("fit(mkReal().find(p=>p.id==='r7'),'HS')"),1);
assert(run("mkReal().every(p=>[dpOf(p),...secondaryOf(p)].every(r=>fit(p,r)===1&&efs(p,r)===ef(p)))"),'all known roles have full effective strength');
assert(run("(()=>{const p={id:'test-role',p:'FWD',dp:'LA',dp2:'LM',dps:['OM']};return fit(p,'LM')===1&&fit(p,'OM')===1&&fit(p,'GK')===.4&&fit(p,'IV')<1})()"),'learned, custom and adjacent listed roles have full strength, unsuitable roles retain penalties');
assert(run("fit({id:'test-role',p:'FWD',dp:'LA'},'LM')===.985"),'unlisted adjacent roles retain the existing penalty');
assert(run("(()=>{const p=mkReal().find(p=>p.id==='r16');const a=engOn(p,'OM','MID').a,b=engOn(p,'LA','FWD').a;return a.every((v,i)=>v===b[i])})()"),'engine attributes match on a listed secondary role');
assert(run("slotsOf({formation:'442',rl:{FWD0:'HS'}}).find(x=>x.key==='FWD0').role==='HS'"));
assert(run("engOn(mkReal().find(p=>p.id==='r7'),'HS','FWD').hy===69"));
assert(run("(()=>{const p=mkReal().find(p=>p.id==='r16');p.dp2='DM';return secondaryOf(p).join('/')==='ZM/LA/DM'&&p.dp2==='DM'})()"));
assert(run("hasPositionGroup(mkReal().find(p=>p.id==='r17'),'MID')"));
run("window._npPool=pool;pool=mkReal().filter(p=>['r16','r17','r7'].includes(p.id));PSF={q:'',pos:'MID',dp:'OM',src:'free',smin:'',smax:'',amin:'',amax:'',vmin:'',vmax:'',pmin:'',sort:'s',n:30}");
assert(run("splFilter().some(x=>x.p.id==='r17')"),'cross-group secondary search includes defender at OM');
run("showP('r16')");assert((els.get('#dlg')?.innerHTML||'').includes('Nebenpositionen:'));assert((els.get('#dlg')?.innerHTML||'').includes('Zentrales Mittelfeld, Linksaußen'));
run("closeD();pool=_npPool;splReset()");
console.log('Secondary positions: 1,189 verified profiles, 1,949 distinct extra roles, cross-group search, HS simulation, and legacy training: OK');


run("go('squad')");assert(el('#main').innerHTML.includes('class="hud-pitch"'));assert(el('#main').innerHTML.includes('class="hc-lineup-board"'));assert(el('#main').innerHTML.includes('onchange="setForm(this.value)"'));assert.equal((el('#main').innerHTML.match(/data-ds=/g)||[]).length,11);assert(el('#main').innerHTML.includes('bestElf()'));
run("go('kader')");assert(el('#main').innerHTML.includes('class="hud-grid"'));assert(el('#main').innerHTML.includes('hc-player-tile'));run("setKaderView('list')");assert(el('#main').innerHTML.includes('class="hud-list"'));run("setKaderView('grid')");assert(el('#main').innerHTML.includes('class="hud-grid"'));capture('Kader – Kacheln');run("setKaderView('list')");assert(el('#main').innerHTML.includes('class="hud-list"'));
run("go('search')");assert(el('#main').innerHTML.includes('hc-player-grid'));assert(el('#main').innerHTML.includes('hc-player-tile'));run("splSetView('list');render()");assert(el('#main').innerHTML.includes('class="hc-search-list card lst"'));run("splSetView('grid');render()");assert(el('#main').innerHTML.includes('hc-player-grid'));assert(el('#main').innerHTML.includes('Weitere Filter'));assert(el('#main').innerHTML.includes("splSet('smin'"));assert(el('#main').innerHTML.includes('splSort(this.value)'));run("PSF.smin='99';render()");assert(el('#main').innerHTML.includes('1 aktiv'));run("splReset()");capture('Spielersuche – Karten');run("splSetView('list');render()");capture('Spielersuche – Liste');run("splSetView('grid');ACCS['hud-player-filters']=true;render()");capture('Spielersuche – Filter');run("ACCS['hud-player-filters']=false;splReset()");
assert.equal(run("splNameScore(splNorm('Kylian Mbappé'),splNorm('mbappe kylian'))"),1);
assert(run("splNameScore(splNorm('Jean-Philippe Mateta'),splNorm('jeanphilippe'))")>=0);
assert(run("splNameScore(splNorm('Møller Wolfe'),splNorm('moller wolfe'))")>=0);
run("window._savedSearchPool=pool;pool=mkReal().filter(p=>!Object.values(clubs).some(c=>c.players.some(x=>x.id===p.id)));PSF=splDefault();PSF.q='endrick'");
assert.equal(run("splFilter().filter(x=>x.p.n==='Endrick').length"),1);
run("PSF.q='';PSF.src='pool';PSF.vmax='10';PSF.sort='cheap'");
assert(run("splFilter().length>0&&splFilter().every(x=>x.src==='pool'&&x.p.v<=1e7)"));
assert(run("splFilter().every((x,i,a)=>!i||a[i-1].p.v<=x.p.v)"));
run("PSF=splDefault();PSF.src='available';PSF.amax='23';PSF.pmin='80'");
assert.equal(run("splFilter().length"),0);
run("window._obOld=mine().mg.obReports;const known=pool.find(p=>p.a<=23&&p.pt>=80);mine().mg.obReports=[{pid:known.id,level:3,lo:known.pt,hi:known.pt,season:S.season,md:1,visibleAt:0}]");
assert(run("splFilter().length===1&&splFilter().every(x=>splAvailable(x)&&x.p.a<=23&&x.pt>=80)"));
run("mine().mg.obReports=_obOld");
run("pool=_savedSearchPool;splReset()");
run("go('transferhub')");capture('Transfers – Übersicht');
assert.equal((el('#main').innerHTML.match(/data-transfer-to=/g)||[]).length,5);
for(const k of ['offers','market','auction','scouting','watchlist'])assert(fs.existsSync('img/transfers/'+k+'.webp'));
run("go('market')");assert(el('#main').innerHTML.includes('Von Computervereinen angeboten'));assert(el('#main').innerHTML.includes('data-transfer-player="market1"'));assert(el('#main').innerHTML.includes('data-transfer-player="free1"'));capture('Transfers – Markt');
run("hcMarketCat('free');render()");assert(el('#main').innerHTML.includes('data-transfer-player="free1"'));assert(!el('#main').innerHTML.includes('data-transfer-player="market1"'));
run("HCMARK.name='freier';render()");assert.equal(run("hcMarketFiltered(mine()).free.length"),1);run("hcMarketReset()");
run("window._oldOffers=offers;window._oldAucs=auctions;window._oldAb=abids;window._oldWl=mine().wl;offers=[{id:'hc-in',to:'c06',from:'c05',pn:mine().players[0].n,pid:mine().players[0].id,fn:clubs.c05.name,amt:2200000,st:'open',ts:Date.now()},{id:'hc-out',from:'c06',to:'c05',pn:'Alexander Beispielspieler',pid:'market1',amt:1200000,cn:1500000,st:'counter',ts:Date.now()}];mine().wl=['market1','free1'];auctions={'hc-auc':{id:'hc-auc',p:{...pool[0],id:'hc-aucp'},st:'open',end:Date.now()+3600000,min:1200000}};abids={};go('offers')");
assert(el('#main').innerHTML.includes("ans('hc-in',1)"));assert(el('#main').innerHTML.includes("ansCounter('hc-out',1)"));capture('Transfers – Angebote');
run("go('auction')");assert(el('#main').innerHTML.includes('id="ba_hc-auc"'));assert(el('#main').innerHTML.includes("bid('hc-auc')"));capture('Transfers – Auktion');
run("go('wl')");assert.equal((el('#main').innerHTML.match(/data-transfer-player=/g)||[]).length,2);capture('Transfers – Beobachtungsliste');
run("offers=_oldOffers;auctions=_oldAucs;abids=_oldAb;mine().wl=_oldWl;go('market')");
run("go('table');tbSet('form')");assert(el('#main').innerHTML.includes('hud-form-table'));assert(el('#main').innerHTML.includes('Serie'));capture('Tabelle – Form');run("tbSet('home')");capture('Tabelle – Heim');run("tbSet('away')");capture('Tabelle – Auswärts');run("tbSet('sc')");capture('Tabelle – Torjäger');run("tbSet('all')");assert(el('#main').innerHTML.includes('Alle Spalten'));capture('Tabelle – kompakt');run("TFULL=true;render()");capture('Tabelle – alle Spalten');run("TFULL=false;render()");
run("LV=0;mdSel=null;go('matches')");assert.equal(run('hcScheduleDay()'),6);assert.equal((el('#main').innerHTML.match(/data-fixture=/g)||[]).length,8);assert(el('#main').innerHTML.includes('DEIN SPIEL'));assert(el('#main').innerHTML.includes('Anstoß'));capture('Spielplan – Anstoß');
run("S.paused=true;render()");assert(el('#main').innerHTML.includes('Liga pausiert · Anstoß offen'));assert(!el('#main').innerHTML.includes('Anstoß '+run('hcKickoff(S.nextSim)')));capture('Spielplan – pausiert');run("S.paused=false;hcScheduleSet(5)");assert(el('#main').innerHTML.includes('Beendet'));assert(el('#main').innerHTML.includes('Spielbericht / Ticker'));capture('Spielplan – Ergebnisse');run("mdGo(1)");assert.equal(run('hcScheduleDay()'),6);run("hcScheduleSet(30)");assert.equal(run('hcScheduleDay()'),30);assert(el('#main').innerHTML.includes('Anstoß noch offen'));
run("hcScheduleSet('auto');LV=1;render()");assert.equal((el('#main').innerHTML.match(/data-fixture=/g)||[]).length,8);assert(!el('#main').innerHTML.includes('DEIN SPIEL'));capture('Spielplan – andere Liga');run("LV=0;go('live')");capture('Live – beendet');
run("const _oldmatch=md.s1_5;md.s1_5={..._oldmatch,ko:Date.now()+60000};render()");assert(el('#lvg').innerHTML.includes('– : –'));assert(!el('#lvg').innerHTML.includes('3 : 0'));assert(!el('#lvf').innerHTML.includes('Tor für'));capture('Live – vor Anstoß');run("md.s1_5={..._oldmatch,ko:Date.now()-40000,r:_oldmatch.r.map((r,i)=>i===0?[...r.slice(0,4),[[1,'g',0,'test10','Testtor'],[89,'g',1,'test11','Zukunftstor']],...r.slice(5)]:r)};render()");assert(el('#lvh').innerHTML.includes('LIVE'));assert(!el('#lvf').innerHTML.includes('Zukunftstor'));capture('Live – laufend');run("md.s1_5=_oldmatch;mdSel=null;go('table')");

run("go('home')");assert(el('#main').innerHTML.includes('hud-shortcuts'));assert(el('#top').innerHTML.includes('hud-kickoff'));
run("D={status:'lobby'};go('draft')");assert.equal(run("tab"),'draft');assert(!el('#nav').innerHTML.includes("goG("));capture('Draft');run("D=null;go('home')");
run("ADM='someone_else';go('admin')");assert.equal(run("tab"),'home');run("ADM=null");run("ADM=me;go('set')");assert(el('#main').innerHTML.includes('settings-admin'));assert(el('#main').innerHTML.includes("go('admin')"));run("go('admin')");assert.equal(run('tab'),'admin');assert.equal(run('hcNavPrevious(hcRoute()).k'),'set');assert(el('#nav').innerHTML.includes('hud-nav-item on')&&run("cleanGroup('admin')[0]")==='settings');run("go('clubhub');go('cmore')");assert(!el('#main').innerHTML.includes("go('admin')"));assert(!el('#main').innerHTML.includes("go('set')"));run("ADM='someone_else';go('set')");assert(!el('#main').innerHTML.includes('settings-admin'));run("go('admin')");assert.equal(run('tab'),'home');run("ADM=null");
console.log('Stadium: formation, 11 slots, roster views, search filters, table modes, market, dashboard, draft & admin gate OK');

run("showP('test10')");const pd=els.get('#dlg')?.innerHTML||'';assert(pd.includes('Ange-Yoan Bonny'));assert(pd.includes('Attribute'));assert(pd.indexOf('hc-pp-attribute-panel')<pd.indexOf('hc-pp-season-stats'));assert(pd.indexOf('hc-pp-attribute-panel')<pd.indexOf('hc-pp-transfer'));assert(pd.includes('listP'));snapshots.player=pd;capture("Spielerprofil");run("closeD()");
run("showC('c06')");const cd=els.get('#dlg')?.innerHTML||'';assert(cd.includes('data-club-detail="c06"'));assert(cd.includes('data-club-tab="lineup"'));assert(cd.includes('data-club-tab="roster"'));assert(cd.includes('data-club-brief="c06"'));assert.equal((cd.match(/class="hc-cd-roster-row"/g)||[]).length,15);assert.equal((cd.match(/class="hc-cd-dot"/g)||[]).length,11);assert.equal((cd.match(/data-live-portrait=/g)||[]).length,26);snapshots.club=cd;capture("Vereinsprofil");
for(const [kind,label] of [['lineup','Aufstellung'],['roster','Kader']]){els.get('#dlg').innerHTML=cd.replace('data-club-panel="overview"','data-club-panel="overview" hidden').replace('data-club-panel="'+kind+'" hidden','data-club-panel="'+kind+'"');capture('Vereinsdetails – '+label)}
run("closeD()");run("showC('c29')");capture('Vereinsdetails – langer Name');run('closeD()');
for(const [id,label,keys] of [['market1','Transferangebot',['id="oa"','sendOffer','id="tw"','sendTrade','Vormerken']],['free1','Vereinslos',['id="oa"','sendOffer','Vereinslos']],['test0','Torwart',['Attribute','Potenzial','Spielerprofil']],['test10','Eigener Spieler',['id="la"','listP','sell(','noSet','cmpPick','ntSave']]]){run("showP("+JSON.stringify(id)+")");const h=els.get('#dlg').innerHTML;for(const k of keys)assert(h.toLowerCase().includes(k.toLowerCase()),id+' '+k);assert(h.includes('data-player-profile="'+id+'"'));capture('Spielerprofil – '+label);run('closeD()')}
run("const _ownHistory=JSON.stringify(mine().players.find(p=>p.id==='test10'));let _pr=mine().players.find(p=>p.id==='test10');_pr.h=[10000000,12000000,14000000];_pr.q=[65,67,69];_pr.nh=[6.5,7.2,8.4];_pr.th=[{s:1,m:1,f:'Verein A',t:'Verein B',a:12000000}];showP('test10')");assert(els.get('#dlg').innerHTML.includes('Transferhistorie (1)'));assert(els.get('#dlg').innerHTML.includes('Entwicklung'));capture('Spielerprofil – Entwicklung');run("closeD();Object.assign(_pr,JSON.parse(_ownHistory));for(const k of ['h','q','nh','th'])if(!(k in JSON.parse(_ownHistory)))delete _pr[k]");

if(process.env.HC_ROUTE_SNAPSHOTS)fs.writeFileSync(process.env.HC_ROUTE_SNAPSHOTS,JSON.stringify(snapshots));
console.log('Player and club details rendered');
for(const [route,key,count] of [['mgr:fin','mgfin',7]]){
 for(let i=0;i<count;i++){run(`go('${route}');TV['${key}']=${i};render()`);capture(route+' – Detail '+(i+1))}
 run(`TV['${key}']=null`);
}
// Real trophy count, no duplicate seasons and no premature cup-final spoilers.
run(`window._histSave={arc:cp(ARC),cups:cp(CUPS),state:cp(S)};ARC=[];CUPS={};S.hof=[];go('hist')`);
assert.equal((el('#main').innerHTML.match(/class="hc-trophy-card locked"/g)||[]).length,3);
assert(el('#main').innerHTML.includes('0 Titel gewonnen'));assert(el('#main').innerHTML.includes('Trikots'));assert(el('#main').innerHTML.includes('Rückennummern'));assert.equal(run('KITS.size'),48);assert.equal(run('KIT_2526.size'),14);for(const id of JSON.parse(run('JSON.stringify(IDS)'))){const markup=run(`hcOriginalKits(clubs[${JSON.stringify(id)}])`);for(const v of ['home','away']){const f='img/trikots/'+id+'_'+v+'.webp';assert(markup.includes(f));assert(fs.statSync(path.join(cwd,f)).size>1000)}}assert(!el('#main').innerHTML.includes('Eigene Spieltrikots'));assert(!el('#main').innerHTML.includes('hc-kit-own'));assert(!el('#main').innerHTML.includes('<figcaption>Heimtrikot'));assert(!el('#main').innerHTML.includes('Originale Vereinsdesigns'));assert.equal((fs.readFileSync(path.join(cwd,'css/kit-clips.css'),'utf8').match(/clip-path:polygon/g)||[]).length,28);assert(el('#main').innerHTML.includes('img/trikots/c06_home.webp'));assert(el('#main').innerHTML.includes('img/trikots/c06_away.webp'));assert.equal(fs.readFileSync(path.join(cwd,'data/original-kits-sources-2026-12-31.csv'),'utf8').trim().split(/\r?\n/).length,29);
for(const k of ['room','league','cup']){assert(el('#main').innerHTML.includes('img/history/'+k+'.webp'));assert(fs.statSync(path.join(cwd,'img/history/'+k+'.webp')).size>1000)}
capture('Historie – leerer Trophäenraum');
run(`S.season=4;ARC=[{season:1,tab:[{id:mine().id,pos:1}],cup:mine().id,gl:[{c:mine().name,n:'Test Torjäger',v:25}]},{season:2,tab:[{id:'c01',pos:1},{id:mine().id,pos:4}],cup:'c01'},{season:3,tab:[{id:mine().id,pos:1}],cup:mine().id}];S.hof=[{season:1,id:mine().id},{season:3,id:mine().id},{season:2,id:'c01'}];CUPS={s1:{season:1,win:mine().id},s2:{season:2,win:'c01'},s3:{season:3,win:mine().id},s4:{season:4,win:mine().id,rd:{[CUPK]:{ko:Date.now()+60000}}}};render()`);
assert.deepEqual(JSON.parse(run('JSON.stringify(hcHistoryData(mine()).league)')),[3,1]);assert.deepEqual(JSON.parse(run('JSON.stringify(hcHistoryData(mine()).cup)')),[3,1]);assert(el('#main').innerHTML.includes('4 Titel gewonnen'));assert(el('#main').innerHTML.includes('Test Torjäger'));assert.equal((el('#main').innerHTML.match(/class="hc-trophy-card won"/g)||[]).length,2);
run('CUPS.s4.rd[CUPK].ko=Date.now()-LIVE-1000;render()');assert.deepEqual(JSON.parse(run('JSON.stringify(hcHistoryData(mine()).cup)')),[4,3,1]);assert(el('#main').innerHTML.includes('5 Titel gewonnen'));capture('Historie – gewonnene Titel');
run('ARC=_histSave.arc;CUPS=_histSave.cups;S=_histSave.state;go("clubhub")');console.log('Trophy room: verified champion and cup counts, deduplication, delayed final reveal, archive record and preserved kits/numbers: OK');
// Dedicated manager and stadium views with both historic and current stadium systems.
run("go('mgr:ov')");assert.equal((el('#main').innerHTML.match(/class="clean-row hc-overview-tile"/g)||[]).length,4);for(const r of ['fin','goals','board','fans'])assert(el('#main').innerHTML.includes("go('mgr:"+r+"')"));for(const k of ['finance','goals','board','fans']){assert(el('#main').innerHTML.includes('img/club-overview/'+k+'.webp'));assert(fs.statSync(path.join(cwd,'img/club-overview/'+k+'.webp')).size>1000)}assert(el('#main').innerHTML.includes(run('hcMoney(mine().budget)')));assert(el('#main').innerHTML.includes(run('Math.round(MGD(mine()).trust)+" %"')));assert(el('#main').innerHTML.includes(run('Math.round(MGD(mine()).fans)+" %"')));capture('Vereinsübersicht – Bilder');run(`window._ovBudget=mine().budget;mine().budget=-123456;render()`);assert(el('#main').innerHTML.includes('is-negative'));run('mine().budget=_ovBudget;render()');
run("goRoot('mgr:ov');go('mgr:goals')");assert(el('#main').innerHTML.includes('mgGoal('));assert(el('#main').innerHTML.includes('Ziel: Finanzen'));assert.equal(run('hcNavPrevious(hcRoute()).k'),'mgr:ov');
capture('Ziele – Auswahl');assert.equal((el('#main').innerHTML.match(/class="hc-goal-card"/g)||[]).length,5);
run("window._goalPreviewMg=cp(mine().mg);S.md=1;mine().mg=MGD(mine());mine().mg.gver=2;mine().mg.g2='o6';render()");assert(el('#main').innerHTML.includes('Bisherige Auswahl'));assert(el('#main').innerHTML.includes('Pokal & Supercup'));capture('Ziele – neue Saison');run("mine().mg=_goalPreviewMg;S.md=6;render()");

run("gAsk=1;render()");assert(el('#main').innerHTML.includes('mgGoalsLock()'));capture('Ziele – Bestätigung');run("gAsk=0;S.md=7;render()");assert(!el('#main').innerHTML.includes('mgGoalX('));assert(!el('#main').innerHTML.includes('mgGoalsLock()'));capture('Ziele – Gesperrt');run("S.md=6;render()");
run("go('mgr:board')");assert(el('#main').innerHTML.includes('Vorstand'));assert(!el('#main').innerHTML.includes('mgGoal('));run("go('mgr:fans')");assert(el('#main').innerHTML.includes('mgAtmo()'));assert(el('#main').innerHTML.includes("go('rivalries')"));assert(!el('#main').innerHTML.includes('rvSet('));
run("go('mgr:st')");assert.equal((el('#main').innerHTML.match(/class="clean-row"/g)||[]).length,3);run("go('mgr:stadium')");assert.equal((el('#main').innerHTML.match(/class="clean-row"/g)||[]).length,2);run("go('mgr:stadexp')");assert(el('#main').innerHTML.includes('mgStad()'));assert(el('#main').innerHTML.includes('mgPrice(5)'));assert.equal(run('hcNavPrevious(hcRoute()).k'),'mgr:stadium');run("go('mgr:stadrepair')");assert(el('#main').innerHTML.includes('nur im neuen Stadion-System'));run("go('mgr:stadenv')");assert(el('#main').innerHTML.includes('Stadionumfeld'));assert.deepEqual([...el('#main').innerHTML.matchAll(/data-facility="(\w+)"/g)].map(x=>x[1]),['shop','vip','food','lf','hz']);for(const k of ['shop','vip','food','lf','hz'])assert(el('#main').innerHTML.includes('img/facilities/'+k+'.webp'));capture('Stadionumfeld – alt');
run(`window._stadS0=cp(S);window._stadC0=cp(clubs.c06);S.nst=true;clubs.c06.mg=MGD(clubs.c06);clubs.c06.mg.st2.z=93;go('mgr:stadexp')`);
for(const r of ['s','t','v'])assert(el('#main').innerHTML.includes("mgNsBuild('"+r+"')"));assert(!el('#main').innerHTML.includes('mgNsRepair('));assert(el('#main').innerHTML.includes('Rückbau beantragen'));capture('Stadionausbau – neu');
run("go('mgr:stadrepair')");assert(el('#main').innerHTML.includes('mgNsRepair(100)'));assert(el('#main').innerHTML.includes('+7 ·'));assert(!el('#main').innerHTML.includes('mgNsBuild('));capture('Stadion reparieren – neu');
run("go('mgr:stadenv')");assert(el('#main').innerHTML.includes('Geschäftsstelle'));assert(el('#main').innerHTML.includes('mgEx('));assert.deepEqual([...el('#main').innerHTML.matchAll(/data-facility="(\w+)"/g)].map(x=>x[1]),['gs','shop','pk','bh','bg','ra','wz']);for(const k of ['gs','shop','pk','bh','bg','ra','wz','campus'])assert(el('#main').innerHTML.includes('img/facilities/'+k+'.webp'));assert.equal(run('Object.keys(FACILITY_IMG).length'),16);for(const k of JSON.parse(run('JSON.stringify(Object.keys(FACILITY_IMG))')))assert(fs.statSync(path.join(cwd,'img/facilities/'+k+'.webp')).size>1000);
assert(run(`(()=>{const c=mine(),m=MGD(c);m.st.ex.pk=3;m.em.pw=1;m.st.ex.shop=2;m.em.fl=0;return hcFacilityBenefit(c,m,'pk',3).includes('+5 Prozentpunkte')&&hcFacilityBenefit(c,m,'pk',4,true).includes('+20 Prozentpunkte')&&hcFacilityBenefit(c,m,'pk',4,true).includes('145 %')&&hcFacilityBenefit(c,m,'shop',2).includes('Fanshop-Leiter fehlt')&&hcFacilityBenefit(c,m,'shop',3,true).includes('+180 %')&&hcFacilityBenefit(c,m,'gs',2,true).includes('10 Mitarbeiterstellen')})()`),'current stadium benefits use actual staff; next level labelled as planned');
capture('Stadionumfeld – neu');run(`window._facilitySave=cp(mine().mg);mine().mg.st.ex.pk=4;mine().mg.bd.shop=bdNew(1,3);render()`);assert(el('#main').innerHTML.includes('Voll ausgebaut'));assert(el('#main').innerHTML.includes('Stufe 1 wird gebaut'));assert(!el('#main').innerHTML.includes("mgEx('shop')"));assert(!el('#main').innerHTML.includes("mgEx('pk')"));capture('Stadionumfeld – Bauprojekt');run('mine().mg=_facilitySave;render()');
run("go('mgr:ac')");for(const k of ['co','dr','ac','sc'])assert(el('#main').innerHTML.includes('img/facilities/'+k+'.webp'));capture('Jugend & Stab – Fotos');run("stDlg('dr')");assert(els.get('#dlg').innerHTML.includes('img/facilities/dr.webp'));assert(els.get('#dlg').innerHTML.includes("mgStaff('dr')"));run('closeD()');
console.log('All 16 infrastructure photos, current and legacy facilities, build state and staff detail: OK');run("go('mgr:stadstaff')");assert(el('#main').innerHTML.includes('Mitarbeiter'));assert(el('#main').innerHTML.includes('mgFire('));capture('Stadionpersonal – neu');
// Sponsor overview and detail, including pagination, safe main sponsor goal choices, and legacy compatibility.
run("go('mgr:sp')");assert.equal((el('#main').innerHTML.match(/data-sp-tier=/g)||[]).length,7);assert(!el('#main').innerHTML.includes('mgSySign('));assert(el('#main').innerHTML.includes('0 / 28'));capture('Sponsoren – Pyramide');
run("spOpen('b')");assert.equal(run('mgT'),'spdetail');assert.equal(run('hcNavPrevious(hcRoute()).k'),'mgr:sp');assert.equal((el('#main').innerHTML.match(/data-sp-offer=/g)||[]).length,6);assert(el('#main').innerHTML.includes('Weitere Angebote anzeigen'));const allB=run("spData(mine(),MGD(mine())).tiers.find(x=>x.t==='b').offers.length");run('spMore()');assert.equal((el('#main').innerHTML.match(/data-sp-offer=/g)||[]).length,Math.min(allB,12));run("spSort('name')");assert.equal(run('SP_SORT'),'name');assert.equal((el('#main').innerHTML.match(/data-sp-offer=/g)||[]).length,6);capture('Sponsoren – Bandenangebote');
// New sponsor names, AI brand marks and diverse contracts: all bonus types are
// tested against actual per-match statistics, without touching live data.
assert.equal(run('SYBRANDS.length'),64);
assert.equal(run('new Set(SYBRANDS.map(b=>b[0])).size'),64);
assert.equal(run('new Set(SYBRANDS.map(b=>SPC[b[0]].logo)).size'),64);
assert.equal(run('new Set(SYBRANDS.map(b=>b[2])).size'),8);
assert(el('#main').innerHTML.includes('hc-brand-logo'));
assert(el('#main').innerHTML.includes('Bonuslimit:'));
run(`window._syTest=(()=>{const c=cp(mine()),m=MGD(c);m.sy=syNew(S.season);c.budget=1e9;c.mg=m;const old=cp(m.sy);syAuto(c,m);
 return{c,m,old,contracts:sySlots(m).filter(Boolean)}})()`);
assert.equal(run('_syTest.contracts.length'),28);assert.equal(run('new Set(_syTest.contracts.map(x=>x.n)).size'),28);
assert(run('_syTest.contracts.every(x=>x.bt&&x.bonus>0&&x.max>0&&x.hz===0)'));
assert(run(`SYBRANDS.every(([n])=>{const si=SPC[n],b=100000,x=syTerms(b,si,_syTest.m);return Math.abs(syExpected(x)-115000)<=600&&x.gf===300000})`));
assert(run(`(()=>{const a=syOffers(mine(),MGD(mine()),'b'),b=syOffers(mine(),MGD(mine()),'p');return a.every(x=>!b.some(y=>x.key===y.key))})()`));
// Event data uses actual minutes, not roster membership or lifetime cards.
const facts=JSON.parse(run(`JSON.stringify(syFacts(4,0,Object.assign([],{played:[{id:'y',a:20}],mins:{y:44}}),true))`));assert.equal(facts.youth,false);assert.equal(facts.fair,true);
assert(run(`syFacts(1,1,Object.assign([[1,'y',0,'p']],{played:[{id:'y',a:20}],mins:{y:45}}),false).youth`));
assert.equal(run(`syFacts(1,1,[[1,'y',0,'p']],false).fair`),false);
assert.equal(run(`syFacts(1,1,[[1,'r',0,'p']],false).fair`),false);
assert.equal(run(`syFacts(1,1,Object.assign([],{played:[{id:'p',a:21}],mins:{p:90}}),false).youth`),false);
const types=['win','goal','clean','crowd','cup','youth','fair','target'];
const cases=[
 ['win',{won:true},1],['win',{won:false},0],['goal',{gf:7},3],['goal',{gf:0},0],['clean',{ga:0},1],['clean',{ga:1},0],
 ['crowd',{home:true,att:22500,cap:30000},1],['crowd',{home:true,att:22499,cap:30000},0],['crowd',{home:false,att:30000,cap:30000},0],['crowd',{cup:true,home:true,att:30000,cap:30000},0],
 ['cup',{won:true,cup:true},1],['cup',{won:true,cup:false},0],['youth',{youth:true},1],['youth',{youth:false},0],
 ['fair',{known:true,fair:true},1],['fair',{known:true,fair:false},0],['fair',{known:false,fair:true},0],
 ['target',{pos:6},1],['target',{pos:7},0],['target',{won:true},0]
];
for(const [bt,f,n] of cases)assert.equal(run(`syUnits({bt:${JSON.stringify(bt)},target:6},${JSON.stringify(f)})`),n,bt);
run(`window._syPayout=(()=>{const c=cp(mine()),m=MGD(c);m.sy=syNew(S.season);m.sy.sl.b[0]={n:'Old',pm:10000,hz:3000,gf:30000};m.sy.sl.b[1]={n:'STRYDE Sports',bt:'goal',pm:5000,hz:0,gf:10000,bonus:1000,max:4000,earned:0};c.mg=m;return{c,m}})()`);
assert.equal(run(`(()=>{const {c,m}=_syPayout,fx={att:0};syDay(c,m,fx,true,{gf:5});return fx.sp+fx.bn})()`),21000);
assert.equal(run(`(()=>{const {c,m}=_syPayout,fx={att:0};syDay(c,m,fx,false,{gf:5});return fx.sp+fx.bn})()`),16000);
assert.equal(run('_syPayout.m.sy.sl.b[1].earned'),4000);
assert.equal(run(`(()=>{const {c,m}=_syPayout,fx={att:0};syDay(c,m,fx,false,{gf:8});return fx.bn})()`),0);
assert.equal(run('_syPayout.m.sy.sl.b[0].hz'),3000);assert.equal(run('_syPayout.m.sy.sl.b[0].bt'),undefined);
assert(run(`(()=>{const c=cp(mine()),m=MGD(c);m.sy=syNew(S.season);m.sy.sl.b[0]={n:'FALKEN Finanz',bt:'target',target:6,pm:10000,hz:0,bonus:100000,max:100000,earned:0};c.mg=m;let b=c.budget;syEnd(c,6,0,8,false);if(c.budget!==b+100000)return false;syEnd(c,6,0,8,false);return c.budget===b+100000})()`));
assert(run(`(()=>{const c=cp(mine()),m=MGD(c);m.sy=syNew(S.season);m.sy.sl.b[0]={n:'PULSE Media',bt:'cup',pm:10000,hz:0,bonus:100000,max:100000,earned:0};c.mg=m;const b=c.budget;syCup(c,1,true,false,{gf:1,ga:0});return c.budget===b+110000&&c.mg.sy.sl.b[0].earned===100000&&syCup(c,2,true,false,{gf:2,ga:1})===10000})()`));
assert(run(`(()=>{const old=syNew(1);old.sl.h[0]={n:'A',bt:'win',max:1000,earned:0,pd:5};const sim=cp(old);sim.sl.h[0].earned=100;sim.sl.h[0].pd=25;const now=cp(old);now.sl.t[0]={n:'B',bt:'goal',earned:0};const merged=syMergeProgress(now,sim,old);return merged.sl.h[0].earned===100&&merged.sl.h[0].pd===25&&merged.sl.t[0].n==='B'})()`));
delete context._syTest;delete context._syPayout;
console.log('64 fictional marks, all 8 bonus types, balanced expected revenue, all 28 slots, payouts, caps, season/cup accounting, and concurrent signature preservation: OK');
run("spOpen('h')");assert(el('#main').innerHTML.includes('Vertrag wählen'));assert(!el('#main').innerHTML.includes('Sicher annehmen'));const hKey=run("syOffers(mine(),MGD(mine()),'h')[0].key");run(`spHauptDlg(${JSON.stringify(hKey)})`);assert((els.get('#dlg')?.innerHTML||'').includes('Sicher annehmen'));assert((els.get('#dlg')?.innerHTML||'').includes('Normal annehmen'));assert((els.get('#dlg')?.innerHTML||'').includes('Ambitioniert annehmen'));capture('Sponsoren – Hauptsponsor Vertragsziel');run('closeD()');run(`syCtr('h',${JSON.stringify(hKey)})`);assert((els.get('#dlg')?.innerHTML||'').includes('Gegenangebot senden'));run("syStep('pm',5)");assert.equal(run('SYC.pm'),5);capture('Sponsoren – Gegenangebot');run('closeD()');
run(`let sample=syOffers(mine(),MGD(mine()),'h')[0];mine().mg=MGD(mine());mine().mg.sy.sl.h[0]=syHaupt(mine(),mine().mg,sample,'N');render()`);assert(el('#main').innerHTML.includes('Laufende Verträge'));assert(el('#main').innerHTML.includes('25 % Rückzahlung'));assert(el('#main').innerHTML.includes('Alle Plätze dieser Kategorie sind belegt.'));capture('Sponsoren – aktiver Hauptsponsor');
run('S=_stadS0;clubs.c06=_stadC0;go("mgr:sp")');assert.equal((el('#main').innerHTML.match(/data-sp-tier=/g)||[]).length,5);run("spOpen('shirt')");assert(el('#main').innerHTML.includes('mgSign('));assert(el('#main').innerHTML.includes('mgNeg('));capture('Sponsoren – vorheriges System');console.log('Sponsor overview, seven tiers, paginated offers, negotiation and contract-goal modal, and legacy display: OK');
run('S=_stadS0;clubs.c06=_stadC0');console.log('Manager hierarchy: four overview tiles, three stadium tiles, separate expansion and repair, all stadium categories and legacy fallback: OK');
run("go('mgr:ac');stDlg('co')");capture('Trainer – Ausbau');run("closeD()");
run("go('matches');showM('s1_5','c01','c12')");assert((els.get('#dlg')?.innerHTML||'').includes('img/stadien/c01.jpg'),'match report home venue');capture('Spielbericht');run("closeD()");
run("go('mgr:ct');renewDlg('test10')");capture('Vertragsverlängerung');run("closeD()");
run("ADM=me;go('admin')");capture('Admin – berechtigt');run("ADM=null");
run("clubs.c06.owner='';go('claim')");capture('Verein wählen');

// Further design-system states: populated friendlies, statistics, news, expanded tactics.
run("clubs.c06.owner=me;D=null;go('tak');ACCS.tk=true;render()");capture('Taktik – geöffnet');run("ACCS.tk=false;go('mgr:tr');hcTrGroup='DEF';render()");capture('Training – Abwehrgruppe');run("hcTrGroup='GK';go('mgr:ct')");
assert(el('#main').innerHTML.includes('hc-contract-list'));assert(el('#main').innerHTML.includes('Vertragsübersicht'));
run("let _oldF=FRS;FRS=[{id:'fr1',from:'c05',to:'c06',fn:clubs.c05.name,tn:clubs.c06.name,st:'open',ko:Date.now()+86400000},{id:'fr2',from:'c06',to:'c08',fn:clubs.c06.name,tn:clubs.c08.name,st:'accepted',ko:Date.now()+172800000},{id:'fr3',from:'c06',to:'c09',fn:clubs.c06.name,tn:clubs.c09.name,st:'played',ko:Date.now()-86400000,r:[['c06','c09',2,1]]}];go('fr')");
assert(el('#main').innerHTML.includes("frAns('fr1',1)"));assert(el('#main').innerHTML.includes("frCancel('fr2')"));assert(el('#main').innerHTML.includes("showF('fr3')"));capture('Freundschaftsspiele – Einladungen und Ergebnisse');
run("frNew()");capture('Freundschaftsspiel – Einladung');run("closeD();FRS=_oldF;sCat='s';go('stats')");assert(el('#main').innerHTML.includes('Top 20'));capture('Statistiken – Stärke');
run("let _oldFeed=FEED;FEED=[{t:'Spieltag 5: RB Leipzig schlägt Juventus F.C. mit 3:1',ts:Date.now()-3600000,k:'m'},{t:'Tor des Spieltags',ts:Date.now()-7200000,k:'m'}];go('news')");capture('News – Meldungen');run("FEED=_oldFeed;go('chat')");
run("chat=[{uid:me,name:'Testmanager',text:'Viel Erfolg am Spieltag!',ts:Date.now()-1000,id:'preview1'},{uid:'test_other',name:'Mitspieler',text:'Danke, dir auch!',ts:Date.now()-500,id:'preview2'}];drawChat()");capture('Chat – Nachrichten');run("chat=[];drawChat()");
if(process.env.HC_APP_PREVIEW_DATA)fs.writeFileSync(process.env.HC_APP_PREVIEW_DATA,JSON.stringify(screens));

// Draft lobby: free choice across all clubs, then a constrained random draw.
run(`D={status:'lobby'};me='lobby_test';cf=null;IDS.forEach(id=>{clubs[id].owner='';clubs[id].mgr=''});clubs.c20.owner='other';clubs.c20.mgr='Anderer Manager';go('claim')`);
assert.equal((el('#main').innerHTML.match(/class="dh-club-row claim-tile/g)||[]).length,48);
assert(el('#main').innerHTML.includes('Anderer Manager'));
assert.equal(run('freeClaimIds().length'),47);
assert(run("freeClaimIds().includes('c40')&&!freeClaimIds().includes('c20')"));
assert.equal(run(`freeClaimIds(clubs,{status:'running'}).length`),0);
assert.equal(run(`freeClaimIds(clubs,{status:'done'}).length`),16);
const lottery=run(`(()=>{const seen=new Set(),roles=new Set();for(let i=0;i<200;i++){const m=drawDraftLeagues(clubs);if(Object.keys(m).length!==48||[1,2,3].some(l=>IDS.filter(id=>m[id]===l).length!==16)||m.c20!==2)return false;seen.add(JSON.stringify(m));roles.add(m.c40)}return seen.size>100&&roles.size===3})()`);
assert(lottery,'balanced random league draw with fixed manager clubs');
assert(run(`(()=>{const cs=cp(clubs);IDS.slice(0,16).forEach(id=>cs[id].owner='owner'+id);cs.c20.owner='';if(freeClaimIds(cs,{status:'lobby'}).length!==0)return false;const m=drawDraftLeagues(cs);if(!IDS.slice(0,16).every(id=>m[id]===2))return false;cs.c20.owner='overflow';try{drawDraftLeagues(cs);return false}catch(e){return true}})()`),'16-manager cap');
run(`window._lobbyStore=Object.fromEntries(IDS.map(id=>['clubs/'+id,cp(clubs[id])]));_lobbyStore['draft/state']={status:'lobby'};window._lobbyWrites=[];db={doc:p=>({get:async()=>({data:()=>cp(_lobbyStore[p])}),update:async v=>{_lobbyWrites.push(p);_lobbyStore[p]=Object.assign({},_lobbyStore[p],cp(v))},set:async v=>{_lobbyWrites.push(p);_lobbyStore[p]=cp(v)},acquire:async()=>({acquired:true})}),collection:col=>({get:async()=>({docs:IDS.map(id=>({id,data:()=>cp(_lobbyStore['clubs/'+id])}))})})}`);
(async()=>{
 run("cf={id:'c20',m:'Mein Manager'}");await run('claimClub()');assert.equal(run('_lobbyWrites.length'),0,'taken club cannot be replaced');
 run("cf={id:'c40',m:'Mein Manager'}");await run('claimClub()');assert.equal(run("_lobbyStore['clubs/c40'].owner"),'lobby_test');assert.equal(run("_lobbyStore['clubs/c20'].owner"),'other');assert.equal(run("_lobbyStore['draft/state'].status"),'lobby');
 run("cf={id:'c41',m:'Doppelter Manager'}");await run('claimClub()');assert.equal(run("_lobbyStore['clubs/c41'].owner"),'','one club per manager');
 run("ADM=me");await run('startDraft(false)');
 const result=JSON.parse(run(`JSON.stringify({d:_lobbyStore['draft/state'],clubs:IDS.map(id=>_lobbyStore['clubs/'+id]),dp:_lobbyStore['dsets/all'].players.map(p=>p.id),reserve:_lobbyStore['market/reserve'].list.map(p=>p.id)})`));
 assert.equal(result.d.status,'running');assert.equal(result.d.ring.length,16);assert.equal(new Set(result.d.ring).size,16);assert(result.d.ring.includes('c20')&&result.d.ring.includes('c40'));
 assert.equal(result.d.total,256);assert.equal(result.d.ord.length,16);assert.equal(new Set(result.d.ord.map(x=>x[0])).size,16);for(const order of result.d.ord)assert.equal(new Set(order).size,16);
 for(const lg of [1,2,3])assert.equal(result.clubs.filter(c=>c.lg===lg).length,16);
 const by=Object.fromEntries(result.clubs.map(c=>[c.id,c]));assert.equal(by.c40.owner,'lobby_test');assert.equal(by.c40.mgr,'Mein Manager');assert.equal(by.c20.owner,'other');
 assert(result.clubs.filter(c=>c.owner).every(c=>c.lg===2));assert(result.clubs.filter(c=>c.lg===2).every(c=>c.players.length===0));
 assert(result.clubs.filter(c=>c.lg!==2).every(c=>c.players.length>0));assert(result.clubs.every(c=>c.budget===(c.lg===1?80e6:c.lg===2?50e6:30e6)));
 const ids=result.clubs.flatMap(c=>c.players.map(p=>p.id)).concat(result.dp,result.reserve);assert.equal(new Set(ids).size,ids.length,'players never assigned twice');
 console.log('Free club selection, 16 manager cap, 200 lottery runs, concurrent-claim guard and full mock draft start: OK');
 // Live draft UI and pick transactions, using only the isolated mock database.
 run(`window._liveOriginal=cp(_lobbyStore);window._oldCollection=db.collection;clubs=Object.fromEntries(IDS.map(id=>[id,cp(_lobbyStore['clubs/'+id])]));D=cp(_lobbyStore['draft/state']);let ownIndex=D.ord[0].indexOf('c40');[D.ord[0][0],D.ord[0][ownIndex]]=[D.ord[0][ownIndex],D.ord[0][0]];D.deadline=Date.now()+120000;_lobbyStore['draft/state']=cp(D);dsets={all:cp(_lobbyStore['dsets/all'].players)};dpicks={};db.collection=col=>col==='dpicks'?{get:async()=>({docs:Object.entries(_lobbyStore).filter(([k])=>k.startsWith('dpicks/')).map(([id,data])=>({id,data:()=>cp(data)}))})}:_oldCollection(col);go('draft')`);
 const live=el('#main').innerHTML;assert(live.includes('draft-live'));assert(live.includes('DU BIST DRAN!'));assert(live.includes('PICK BESTÄTIGEN'));assert(live.includes('Wunschliste'));assert.equal((live.match(/data-draft-player=/g)||[]).length,16);assert.equal((live.match(/data-pick=/g)||[]).length,16);assert(live.includes('dl-roster-panel'));assert(live.includes('dl-rec'));assert(el('#ttl').innerHTML.includes('90:01'));assert.equal(run('document.body.dataset.draftLive'),'true');capture('Draft – live');
 const beforeDraftUI=run('_lobbyWrites.length');const wishId=run('dCurrent().set.find(p=>dCanSelect(mine(),p,dCurrent())).id');assert(wishId);
 run(`dWishToggle(${JSON.stringify(wishId)});dSetPanel('wish')`);assert.equal(run('dPanel'),'wish');assert(run(`dWishGet(mine()).includes(${JSON.stringify(wishId)})`));assert(el('#main').innerHTML.includes('data-live-panel="wish"'));assert(el('#main').innerHTML.includes('Wunschliste 1'));
 run(`dWishMemory={};dSetPanel('roster');dSetFormation('433')`);assert(run(`dWishGet(mine()).includes(${JSON.stringify(wishId)})`));assert.equal(run('dFormation'),'433');assert.equal(run('dPreview(mine()).length'),11);assert.equal((el('#main').innerHTML.match(/class="dl-empty-slot"/g)||[]).length,11);
 run(`dSetPanel('players');dSetFilter('GK')`);assert.equal((el('#main').innerHTML.match(/data-draft-player=/g)||[]).length,run("dCurrent().set.filter(p=>hasPositionGroup(p,'GK')).length"));run("dSetFilter('ALL');dView='list';render()");assert(el('#main').innerHTML.includes('dl-list-view'));run("dView='tile';render()");
 run(`dSelect(${JSON.stringify(wishId)})`);assert.equal(run('dSel'),wishId);assert(el('#main').innerHTML.includes('dl-selected'));assert.equal(run('_lobbyWrites.length'),beforeDraftUI,'browsing, wish list and selection never write server data');
 run(`window._oldTurn=cp(D);D.pick=1;render()`);assert.equal(run('dSel'),null);assert(!el('#main').innerHTML.includes('PICK BESTÄTIGEN'));run('D=cp(_oldTurn);render()');
 run(`dSelect(${JSON.stringify(wishId)})`);await run(`dCommit(${JSON.stringify(wishId)})`);assert.equal(run("_lobbyStore['draft/state'].pick"),1);assert.equal(run("_lobbyStore['clubs/c40'].players.length"),1);assert.equal(run("_lobbyStore['dpicks/k000'].pid"),wishId);assert.equal(run("_lobbyStore['dpicks/k000'].auto"),false);
 const writesAfterPick=run('_lobbyWrites.length');await run(`dCommit(${JSON.stringify(wishId)})`);assert.equal(run('_lobbyWrites.length'),writesAfterPick,'duplicate pick blocked');
 run(`clubs=Object.fromEntries(IDS.map(id=>[id,cp(_lobbyStore['clubs/'+id])]));D=cp(_lobbyStore['draft/state']);dpicks={k000:cp(_lobbyStore['dpicks/k000'])};render()`);assert(el('#main').innerHTML.includes('dl-taken'));assert(el('#main').innerHTML.includes('LETZTER PICK'));assert.equal(run('dPreview(mine()).filter(s=>s.p).length'),1);
 assert(run("(()=>{const p=mkReal().find(p=>p.id==='r16'),z=dPreview({players:[p]},'442');return z.filter(s=>s.p).length===1&&z.some(s=>s.p===p&&hasRole(p,s.role))})()"),'secondary position fills exactly one native slot');
 run(`window._doneDraft=cp(D);_doneDraft.status='done';D=_doneDraft;clubs.c40.players=mkReal().slice(0,NR);render()`);assert((els.get('#dlg')?.innerHTML||'').includes('Dein Team steht!'));assert((els.get('#dlg')?.innerHTML||'').includes('Wertvollster Spieler'));run('closeD()');
 run(`window._lobbyStore=_liveOriginal;db.collection=_oldCollection;dsets={};dpicks={};dPanel='players';dView='tile';dpf='ALL';D={status:'lobby'}`);
 run(`window._stadActionStore=cp(_lobbyStore);window._stadActionClubs=cp(clubs);window._stadActionState=cp(S);window._stadActionWrites=_lobbyWrites.slice();S.nst=true;D=null;clubs=Object.fromEntries(IDS.map(id=>[id,cp(_lobbyStore['clubs/'+id])]));_lobbyStore['clubs/c40'].mg=MGD(_lobbyStore['clubs/c40']);_lobbyStore['clubs/c40'].mg.st2.z=93;_lobbyStore['clubs/c40'].budget=80e6;clubs.c40=cp(_lobbyStore['clubs/c40'])`);
 for(const role of ['s','t','v']){const pre=run(`_lobbyStore['clubs/c40'].mg.st2.${role}`),cost=run(`nsCost(_lobbyStore['clubs/c40'].mg,'${role}')`),cash=run("_lobbyStore['clubs/c40'].budget");await run(`mgNsBuild('${role}')`);assert.equal(run(`_lobbyStore['clubs/c40'].mg.st2.${role}`),pre+1000);assert.equal(run("_lobbyStore['clubs/c40'].budget"),cash-cost)}
 const costRepair=run("nsRep(_lobbyStore['clubs/c40'].mg,7)"),cashRepair=run("_lobbyStore['clubs/c40'].budget");await run('mgNsRepair(10)');assert.equal(run("_lobbyStore['clubs/c40'].mg.st2.z"),100);assert.equal(run("_lobbyStore['clubs/c40'].budget"),cashRepair-costRepair);
 run(`_lobbyStore=_stadActionStore;clubs=_stadActionClubs;S=_stadActionState;_lobbyWrites=_stadActionWrites;D={status:'lobby'}`);console.log('All three stadium builds and actual partial repair cost passed against the isolated mock database');
 run(`window._spActionStore=cp(_lobbyStore);window._spActionClubs=cp(clubs);window._spActionState=cp(S);window._spActionWrites=_lobbyWrites.slice();S.nst=true;D=null;clubs=Object.fromEntries(IDS.map(id=>[id,cp(_lobbyStore['clubs/'+id])]));_lobbyStore['clubs/c40'].mg=MGD(_lobbyStore['clubs/c40']);_lobbyStore['clubs/c40'].budget=80e6;clubs.c40=cp(_lobbyStore['clubs/c40'])`);
 const tOffer=JSON.parse(run("JSON.stringify(syOffers(mine(),MGD(mine()),'t')[0])")),beforeSign=run("_lobbyStore['clubs/c40'].budget");await run(`mgSySign('t',${JSON.stringify(tOffer.key)})`);assert.equal(run("_lobbyStore['clubs/c40'].mg.sy.sl.t.filter(Boolean).length"),1);assert.equal(run("_lobbyStore['clubs/c40'].budget"),beforeSign+tOffer.gf);
 run("clubs.c40=cp(_lobbyStore['clubs/c40'])");const decline=JSON.parse(run("JSON.stringify(syOffers(mine(),MGD(mine()),'b')[0])"));await run(`mgSyNo('b',${JSON.stringify(decline.key)})`);assert(run(`_lobbyStore['clubs/c40'].mg.sy.dead.some(x=>x.n===${JSON.stringify(decline.n)})`));
 run("clubs.c40=cp(_lobbyStore['clubs/c40'])");const hoofd=JSON.parse(run("JSON.stringify(syOffers(mine(),MGD(mine()),'h')[0])"));const expectMain=JSON.parse(run(`JSON.stringify(syHaupt(mine(),MGD(mine()),syOffers(mine(),MGD(mine()),'h')[0],'S'))`));await run(`spHauptChoose(${JSON.stringify(hoofd.key)},'S')`);assert.equal(run("_lobbyStore['clubs/c40'].mg.sy.sl.h[0].pk"),'S');assert.equal(run("_lobbyStore['clubs/c40'].mg.sy.sl.h[0].pm"),expectMain.pm);
 run(`_lobbyStore=_spActionStore;clubs=_spActionClubs;S=_spActionState;_lobbyWrites=_spActionWrites;D={status:'lobby'}`);console.log('Sponsor signing, declined offer, and selected main sponsor contract unchanged in mock transactions: OK');


 console.log('Live draft: 16 cards and picks, filters, mobile tabs, persistent wishes, unique native-role preview, manual pick, duplicate/stale guard, completion summary: OK');

  run(`clubs=Object.fromEntries(IDS.map(id=>[id,cp(_lobbyStore['clubs/'+id])]));D={status:'lobby'};ADM=me;go('set')`);
  assert(el('#main').innerHTML.includes('Klein'));assert(el('#main').innerHTML.includes('Mein Manager'));assert(!el('#main').innerHTML.includes('id="mgn"'));
  run("setZoom('0.9')");assert.equal(run('document.body.style.zoom'),'0.9');assert.equal(run("localStorage.getItem('ws_zoom')"),'0.9');
  run("setZoom('0.3')");assert.equal(run('prefZoom()'),'0.9');run("setZoom('1')");assert.equal(run('document.body.style.zoom'),'');
  run("go('admin');admBack()");assert(el('#main').innerHTML.includes('Draft-Lobby'));assert.equal((el('#main').innerHTML.match(/class="admin-tile(?: caution)?"/g)||[]).length,7);
  const beforeAdmin=run('_lobbyWrites.length');
  run(`window._auditEntries=[];db.adminLogAdd=async e=>_auditEntries.push({...e,ts:new Date().toISOString()});db.adminLogList=async()=>cp(_auditEntries);`);
  const groups=run('ADG');
  run("admOpen('spieler')");assert(!el('#main').innerHTML.includes('Porträts'));assert(el('#main').innerHTML.includes('Spieler bearbeiten oder löschen'));
  run("admBack()");assert(!el('#main').innerHTML.includes('Weitere Funktionen'));
  for(const [key,,, ,titles] of groups){
    run(`admOpen(${JSON.stringify(key)})`);assert.equal((el('#main').innerHTML.match(/class="admin-action(?: caution)?"/g)||[]).length,titles.length,key);
    capture('Admin – '+key);for(const title of titles){run(`admTool(${JSON.stringify(title)})`);capture('Admin – '+title);assert(el('#main').innerHTML.includes('class="admin-form'),title);assert.equal((el('#main').innerHTML.match(/<div class="admin-form(?: caution)?">/g)||[]).length,1);const ids=[...el('#main').innerHTML.matchAll(/ id="([^"]+)"/g)].map(x=>x[1]);assert.equal(ids.length,new Set(ids).size,title+' unique field ids');}
  }
  assert.equal(run('_lobbyWrites.length'),beforeAdmin,'admin browsing never writes game data');
  run("admOpen('vereine')");assert(el('#main').innerHTML.includes('Manager verwalten'));assert(!el('#main').innerHTML.includes('id="admMC"'));run("admTool('Manager verwalten')");assert(el('#main').innerHTML.includes('id="admMC"'));assert(el('#main').innerHTML.includes('Verein freigeben'));assert(el('#main').innerHTML.includes('Verwarnen'));assert(el('#main').innerHTML.includes('Sperren'));
  console.log('Admin: all 19 actions reachable, isolated forms, unique field IDs, no writes while navigating: OK');
  el('#admMC').value='c20';el('#admMN').value='Neuer Manager';await run('admManagerRename()');assert.equal(run("_lobbyStore['clubs/c20'].mgr"),'Neuer Manager');assert.equal(run("_lobbyStore['clubs/c20'].owner"),'other');assert.equal(run('_auditEntries.length'),1);assert.equal(run('_auditEntries[0].action'),'Managername geändert');
  run("admOpen('system');admTool('Admin-Protokoll')");await run('admAuditRefresh()');await new Promise(r=>setImmediate(r));assert(el('#main').innerHTML.includes('Managername geändert'));
  run("admTool('Systemstatus')");assert(el('#main').innerHTML.includes('Doppelte Spieler'));assert(el('#main').innerHTML.includes('Nächster Anpfiff'));
  run("pool=[{id:'dupe',n:'Testduplikat'}];clubs.c20.players.push({id:'dupe',n:'Testduplikat'});render()");assert(el('#main').innerHTML.includes('Testduplikat'));run("clubs.c20.players=clubs.c20.players.filter(p=>p.id!=='dupe');pool=[]");
  run("admOpen('daten');admTool('Neue Runde starten')");assert(el('#main').innerHTML.includes('rasDraft()'));const writesBeforeCancel=run('_lobbyWrites.length');await run('rasDraft()');assert.equal(run('_lobbyWrites.length'),writesBeforeCancel,'cancelled reset changes nothing');assert(!run('!!RAS[2]'),'cancelled reset is not marked completed');
  run("ADM='other_user'");el('#admMN').value='Nicht erlaubt';await run('admManagerRename()');assert.equal(run("_lobbyStore['clubs/c20'].mgr"),'Neuer Manager');
  run("go('set')");assert(!el('#main').innerHTML.includes('id="mgn"'));assert(!el('#main').innerHTML.includes('admManagerRename'));assert(!el('#main').innerHTML.includes('Wechsel-Protokoll'));assert.equal(run('_auditEntries.length'),1,'unauthorized attempts not logged as admin actions');
  console.log('Settings: persisted 90% zoom, read-only manager profile and admin-only rename: OK');
  if(process.env.HC_APP_PREVIEW_DATA)fs.writeFileSync(process.env.HC_APP_PREVIEW_DATA,JSON.stringify(screens));
})().catch(err=>{console.error(err);process.exitCode=1});
