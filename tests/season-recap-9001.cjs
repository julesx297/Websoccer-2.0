/* Season recap browser test: actual app scripts, isolated fake archive/squad.
   No Supabase or live app requests. Optional CHROME_EXEC=/path/to/chrome. */
const fs=require('fs'),path=require('path'),assert=require('assert');const {chromium}=require('playwright');
const cwd=path.resolve(__dirname,'..'),origin='http://head-coach-fixture.test/';
let html=fs.readFileSync(path.join(cwd,'index.html'),'utf8').replace(/<script src="https:\/\/[^>]+><\/script>/g,'').replace(/<script src="sb\.js[^>]+><\/script>/,'<script>window.claude={use:()=>new Promise(()=>{})};</script>').replace(/<script>if\('serviceWorker'[\s\S]*?<\/script>/,'');
html=html.replace('</body>',`<script>
me='browser_test';localStorage.setItem('ws_intro_9001','1');window._ini=1;
S={season:1,md:1,nextSim:Date.now()-400000,interval:60};
clubs=Object.fromEntries(IDS.map(id=>[id,{id,name:id,owner:id==='c06'?me:'',mgr:id==='c06'?'Testmanager':'',budget:50000000,formation:'442',lineup:{},players:[]} ]));rcApply(clubs);
const _own=clubs.c06;_own.players=slotsOf(_own).map((sl,i)=>({...newP(sl.pos,72,22,28),id:'rct'+i,n:i===0?'Torwart Beispiel':i===10?'Spieler Beispiel':'Testspieler '+i,dp:sl.role}));_own.players.forEach(p=>ensure(p));slotsOf(_own).forEach((s,i)=>_own.lineup[s.key]=_own.players[i].id);
hcRecapStart(clubs,S);
_own.players[0].s+=3;hcRecapStart(clubs,S); // retry must not overwrite start
_own.players[1].s+=1;
const snap=JSON.stringify(_own.mg.recapBase),opp='c02';
for(let n=1;n<=30;n++){let h=n%2?'c06':opp,a=n%2?opp:'c06',ours=n<=21?3:n<=26?1:0,theirs=n<=21?1:n<=26?1:2;const ev=[[1,'g',n%2?0:1,'rct10','Spieler Beispiel','rct1','Testspieler 1']];const ourNotes=[[ 'rct0','Torwart Beispiel','GK',8.5 ],[ 'rct10','Spieler Beispiel','FWD',8.3 ]];const m=[h,a,n%2?ours:theirs,n%2?theirs:ours,ours?ev:[],n%2?[ourNotes,[]]:[[],ourNotes]];md['s1_'+n]={season:1,md:n,ko:Date.now()-(35-n)*864e5,r:[m]}}
const finalArchive=hcSeasonArchive({...S,md:30},md.s1_30.r,clubs,Object.fromEntries(IDS.map(id=>[id,id==='c06'?1:2])));
if(finalArchive.recap.c06.games!==30||finalArchive.recap.c06.w!==21||finalArchive.recap.c06.d!==5||finalArchive.recap.c06.l!==4||finalArchive.recap.c06.unbeaten!==26||finalArchive.recap.c06.potY.id!=='rct0'||finalArchive.recap.c06.development.best.d!==3||finalArchive.recap.c06.development.gains!==2||snap!==JSON.stringify(_own.mg.recapBase))throw Error('wrong archive');
ARC=[finalArchive];ready={s:1,c:1,p:1,m:1};ADM=me;D=null;go('home');
</script></body>`);
const mime=p=>p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.webp')?'image/webp':p.endsWith('.jpg')?'image/jpeg':p.endsWith('.png')?'image/png':'application/octet-stream';
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_EXEC||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote']});try{const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin+'/'!==origin)return r.abort();if(u.pathname==='/fixture')return r.fulfill({contentType:'text/html',body:html});const f=path.resolve(cwd,'.'+u.pathname);if(!f.startsWith(cwd+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''});return r.fulfill({path:f,contentType:mime(f)})});await p.goto(origin+'fixture',{waitUntil:'load'});await p.locator('.hc-dashboard-grid').waitFor();
  // Current season and prematurely simulated final results are never exposed.
  assert(await p.evaluate(()=>recapData(mine(),1)===null));
  await p.evaluate(()=>{S.season=2;finalArchive.endAt=Date.now()+60000;render()});
  assert(await p.evaluate(()=>recapData(mine(),1)===null));
  await p.evaluate(()=>{clearTimeout(_recapTimer);_recapTimer=0;finalArchive.endAt=Date.now()-1;D={status:'running'};if(recapEligible())throw Error('draft eligible');D=null;const old=me;me='u_serverbot';if(recapEligible())throw Error('bot eligible');me=old;dlg('<div>Other dialog</div>');render()});
  await p.waitForTimeout(800);assert((await p.locator('#dlg').innerText()).includes('Other dialog'));
  await p.evaluate(()=>{closeD();render()});
  await p.locator('[data-recap-page="1"]').waitFor();
  assert((await p.locator('.hc-recap-body').innerText()).includes('68'));
  assert((await p.locator('.hc-recap-body').innerText()).includes('21'));
  const page=()=>p.locator('[data-recap-page]').getAttribute('data-recap-page'),next=()=>p.locator('.hc-recap-next').click();
  for(const [w,h] of [[320,568],[390,844],[768,1024],[1440,900]]){
    await p.setViewportSize({width:w,height:h});
    assert(await p.locator('#dlg .sheet').evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=window.innerWidth+1&&r.top>=-1&&r.bottom<=window.innerHeight+1&&e.scrollWidth<=e.clientWidth+2}));
    assert(await p.locator('.hc-recap-photo').evaluate(e=>e.complete&&e.naturalWidth>0));
  }
  await p.setViewportSize({width:390,height:844});if(process.env.HC_SHOT_DIR){fs.mkdirSync(process.env.HC_SHOT_DIR,{recursive:true});await p.screenshot({path:path.join(process.env.HC_SHOT_DIR,'90-01-Saisonrueckblick.png')})}
  await next();assert.equal(await page(),'2');assert((await p.locator('.hc-recap-body').innerText()).toLowerCase().includes('torwart beispiel'));await next();assert.equal(await page(),'3');assert((await p.locator('.hc-recap-body').innerText()).includes('26'));await next();assert.equal(await page(),'4');assert((await p.locator('.hc-recap-body').innerText()).includes('3:1'));
  await p.locator('.hc-recap-back').click();assert.equal(await page(),'3');await next();await next();assert.equal(await page(),'5');assert((await p.locator('.hc-recap-body').innerText()).includes('+3'));await next();assert.equal(await page(),'6');assert((await p.locator('.hc-recap-body').innerText()).toLowerCase().includes('meister'));
  await p.getByRole('button',{name:'Fertig',exact:true}).click();assert.equal(await p.locator('#dlg').count(),0);
  await p.evaluate(()=>{_recapSeen.clear();render()});await p.waitForTimeout(850);assert.equal(await p.locator('#dlg').count(),0);
  await p.evaluate(()=>go('hist'));
  await p.getByRole('button',{name:/Saison 1.*Rückblick ansehen/}).click();assert.equal(await page(),'1');await p.getByRole('button',{name:'Später ansehen'}).click();assert.equal(await p.locator('#dlg').count(),0);
  // Older archived tables still display confirmed data; no bogus new-season stats.
  await p.evaluate(()=>{const a=finalArchive;delete a.recap;md={};const d=recapData(mine(),1);if(d.complete||d.r.potY||d.development||d.r.best||d.row.pts!==68)throw Error('legacy data guessed');recapShow(1,4)});
  assert((await p.locator('.hc-recap-body').innerText()).includes('Keine vergleichbaren Startwerte'));
  await p.setViewportSize({width:320,height:568});await p.evaluate(()=>setZoom('1.2'));assert(await p.locator('#dlg .sheet').evaluate(e=>e.scrollWidth<=e.clientWidth+2));await p.getByRole('button',{name:'Rückblick schließen'}).click();
  assert.deepEqual(errors,[]);console.log('Season recap: complete historical match data, MD1 baseline/retry, eligibility, no premature/live results, all 6 chapters, replay from history, once per user/club/season, legacy data, mobile & desktop/zoom passed.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
