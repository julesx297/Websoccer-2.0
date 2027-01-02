/* Optional local Chromium integration test; all network except the intercepted fixture is blocked.
   Run: CHROME_EXEC=/path/to/chrome node tests/navigation-ui.cjs */
const fs=require('fs'),path=require('path'),assert=require('assert');const {chromium}=require('playwright');
const cwd=path.resolve(__dirname,'..'),origin='http://head-coach-fixture.test/';
let html=fs.readFileSync(path.join(cwd,'index.html'),'utf8').replace(/<script src="https:\/\/[^>]+><\/script>/g,'').replace(/<script src="sb\.js[^>]+><\/script>/,'<script>window.claude={use:()=>new Promise(()=>{})};</script>').replace(/<script>if\('serviceWorker'[\s\S]*?<\/script>/,'');
html=html.replace('</body>',`<script>
me='browser_test';localStorage.setItem('ws_intro_9001','1');window._ini=1;S={season:1,md:1,nextSim:Date.now()+3600000,interval:60};clubs=Object.fromEntries(IDS.map(id=>[id,{id,name:id,owner:id==='c06'?me:'',mgr:id==='c06'?'Testmanager':'',budget:50000000,formation:'442',lineup:{},players:[]} ]));rcApply(clubs);const _mockAll=mkReal(),_own=clubs.c06;_own.players=[_mockAll.find(p=>p.id==='r16'),_mockAll.find(p=>p.p==='GK'),..._mockAll.filter(p=>p.p==='DEF').slice(0,5),..._mockAll.filter(p=>p.p==='MID'&&p.id!=='r16').slice(0,4),..._mockAll.filter(p=>p.p==='FWD').slice(0,4)];_own.players.forEach(p=>ensure(p));pool=_mockAll.filter(p=>!_own.players.some(q=>q.id===p.id)).slice(0,40);slotsOf(_own).forEach((s,i)=>_own.lineup[s.key]=_own.players[i].id);ready={s:1,c:1,p:1,m:1};ADM=me;D=null;go('home');
</script></body>`);
const mime=p=>p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.webp')?'image/webp':p.endsWith('.jpg')?'image/jpeg':p.endsWith('.png')?'image/png':'application/octet-stream';
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_EXEC||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote']});try{const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin==='https://xewbfpaufqenztvclxyq.supabase.co'&&u.pathname.startsWith('/storage/v1/object/sign/Spielerbilder/')&&u.searchParams.get('token')==='hc-fixture')return r.fulfill({path:path.join(cwd,'icons/icon-192.png'),contentType:'image/png'});if(u.origin+'/'!==origin)return r.abort();if(u.pathname==='/fixture')return r.fulfill({contentType:'text/html',body:html});const f=path.resolve(cwd,'.'+u.pathname);if(!f.startsWith(cwd+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''});return r.fulfill({path:f,contentType:mime(f)})});await p.goto(origin+'fixture',{waitUntil:'load'});await p.locator('.hc-dashboard-grid').waitFor();
  assert.equal(await p.title(),'90:01');
  for(const w of [320,390]){await p.setViewportSize({width:w,height:844});assert(await p.locator('.hc-mobile-brand').isVisible());assert((await p.locator('.hc-mobile-brand').innerText()).includes('90:01'))}
  await p.setViewportSize({width:1024,height:844});assert(await p.locator('header .hc-brand .brand-9001').isVisible());assert(await p.locator('header .hc-brand img').evaluate(e=>e.complete&&e.naturalWidth>0));
  await p.setViewportSize({width:390,height:844});await p.locator('.hud-hamburger').click();assert(await p.locator('.hc-menu-brand .brand-9001').isVisible());await p.getByRole('button',{name:'Menü schließen'}).click();


  const back=()=>p.locator('#sub .clean-back').click();
  const view=()=>p.locator('body').getAttribute('data-view');
  await p.locator('#nav').getByRole('button',{name:'Verein & Liga',exact:true}).click();
  await p.locator('.hc-club-league').getByRole('button',{name:/Tabelle/}).click();
  assert.equal(await view(),'table');assert((await p.locator('#sub').innerText()).includes('Verein & Liga'));
  await p.locator('.hc-comp-nav').getByRole('button',{name:'Pokal',exact:true}).click();
  assert.equal(await view(),'cup');await back();assert.equal(await view(),'table');await back();assert.equal(await view(),'clubhub');
  await p.locator('#nav').getByRole('button',{name:'Team',exact:true}).click();
  await p.locator('#main .clean-list').getByRole('button',{name:/Spielersuche/}).click();assert.equal(await view(),'search');await back();assert.equal(await view(),'teamhub');
  await p.locator('#main .clean-list').getByRole('button',{name:/Spielerbeobachtung/}).click();assert.equal(await view(),'mgr:observe');await back();assert.equal(await view(),'teamhub');
  await p.locator('#nav').getByRole('button',{name:'Start',exact:true}).click();
  await p.getByRole('button',{name:'Aufstellung festlegen'}).click();assert.equal(await view(),'squad');await back();assert.equal(await view(),'home');
  // New editorial views are reachable through the requested entry points.
  for(const w of [320,390,1440]){
    await p.setViewportSize({width:w,height:844});
    const newspaper=p.locator('#main').getByRole('button',{name:/Spieltagszeitung/}).first();
    assert(await newspaper.isVisible(),'Spieltagszeitung on home '+w);assert.equal(await p.locator('.hc-week').count(),0);
    await newspaper.click();assert.equal(await view(),'magazine');
    assert((await p.locator('#main').innerText()).includes('Magazin')||(await p.locator('#main').innerText()).includes('MAGAZIN')||(await p.locator('#main').innerText()).includes('Spieltagszeitung'));
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w);
    await back();assert.equal(await view(),'home');
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w);
  }
  await p.setViewportSize({width:390,height:844});
  await p.locator('#nav').getByRole('button',{name:'Verein & Liga',exact:true}).click();
  await p.locator('.hc-club-management').getByRole('button',{name:/Historie/}).click();
  await p.locator('#main button[onclick="go(\'rivalries\')"]').first().click();assert.equal(await view(),'rivalries');
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),390);
  await back();assert.equal(await view(),'hist');await back();assert.equal(await view(),'clubhub');

  await p.locator('#nav').getByRole('button',{name:'Verein & Liga',exact:true}).click();
  await p.locator('.hc-club-management').getByRole('button',{name:/Vereinsübersicht/}).click();
  await p.locator('.hc-overview-tile[data-overview="finance"]').click();assert.equal(await view(),'mgr:fin');
  await p.locator('[data-finance-tile="1"]').click();assert.equal(await p.locator('[data-finance-detail="1"]').count(),1);await back();assert.equal(await p.locator('[data-finance-tile]').count(),7);await back();assert.equal(await view(),'mgr:ov');await back();assert.equal(await view(),'clubhub');
  await p.locator('#nav').getByRole('button',{name:'Wettbewerbe',exact:true}).click();
  await p.locator('#main .clean-list').getByRole('button',{name:/Freundschaftsspiele/}).click();
  await p.locator('.hc-friendly-actions').getByRole('button',{name:'Aufstellung'}).click();assert.equal(await p.evaluate(()=>FM),true);await back();assert.equal(await view(),'fr');
  await p.locator('#nav').getByRole('button',{name:'Team',exact:true}).click();await p.locator('.hud-team-feature').click();assert.equal(await p.evaluate(()=>FM),false);
  await p.evaluate(()=>{goRoot('clubhub');go('table');showC('c06');hcClubDetailTab('roster')});
  await p.locator('.hc-cd-roster-row').first().click();const id=await p.locator('[data-player-profile]').getAttribute('data-player-profile');
  await p.getByRole('button',{name:/Vergleichen/}).click();await p.getByRole('button',{name:'Beliebiger Spieler'}).click();await p.locator('#cmq').fill('Musiala');
  await p.locator('#cmr .match').first().click();await p.getByRole('button',{name:'‹ Zurück'}).click();assert.equal(await p.locator('#cmq').inputValue(),'Musiala');
  await p.locator('#dlg button').filter({hasText:'✕'}).first().click();assert.equal(await p.locator('[data-player-profile]').getAttribute('data-player-profile'),id);
  await p.getByRole('button',{name:'Spielerprofil schließen'}).click();assert(await p.locator('[data-club-panel="roster"]').isVisible());
  await p.getByRole('button',{name:'Vereinsdetails schließen'}).click();assert.equal(await view(),'table');await back();assert.equal(await view(),'clubhub');
  // The actual profile restores progress at the attributes, with pooled XP instead of invented attribute XP.
  await p.evaluate(()=>{const c=mine(),g=c.players.find(q=>q.p==='GK');g.xp=52.9;g.lv=4;g.pt=Math.min(g.s+7,99);g.lu=[1,1,[0,0,3],g.s-1,g.s];c.mg=c.mg||{};c.mg.tgPlan={GK:{f:'GR'}};showP(g.id)});
  for(const w of [320,390,1440]){await p.setViewportSize({width:w,height:844});assert.equal(await p.locator('#dlg [data-training-progress]').count(),1);assert((await p.locator('#dlg [data-training-progress]').innerText()).includes('52 / 100 EXP'));assert.equal(await p.locator('#dlg [data-attribute-index="0"] .hc-pp-attr-gain').innerText(),'+2');assert(await p.locator('#dlg [data-attribute-index="0"] .hc-pp-attr-focus').isVisible());assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w)}
  await p.setViewportSize({width:390,height:844});if(process.env.HC_ATTRIBUTES_SHOT)await p.locator('.hc-pp-attribute-panel').screenshot({path:process.env.HC_ATTRIBUTES_SHOT});
  await p.getByRole('button',{name:'Spielerprofil schließen'}).click();
  // A fresh reset must move former owners into the 48-club selection, not the old team dashboard.
  await p.evaluate(()=>{D={status:'resetting',managerNames:[{owner:me,mgr:'Testmanager'}]};render()});
  assert((await p.locator('#main').innerText()).includes('Neue Runde wird vorbereitet'));
  await p.evaluate(()=>{IDS.forEach(id=>{clubs[id].owner='';clubs[id].mgr='';clubs[id].players=[]});D.status='lobby';cf=null;render()});
  for(const w of [320,390,1440]){await p.setViewportSize({width:w,height:844});assert.equal(await view(),'claim');assert.equal(await p.locator('.claim-tile').count(),48);assert.equal(await p.locator('.claim-tile:disabled').count(),0);assert(await p.locator('#cfm').evaluate(e=>e.readOnly&&e.value==='Testmanager'));assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w)}
  await p.locator('.claim-tile').filter({hasText:'PSV Eindhoven'}).click();assert((await p.locator('.claim-selection').innerText()).includes('PSV Eindhoven'));
  assert.deepEqual(errors,[]);console.log('Browser navigation: real click paths, finance detail, friendly vs league lineup, modal compare and filtered roster origin passed.');
  }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
