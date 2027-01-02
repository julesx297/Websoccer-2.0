/* Optional local Chromium integration test; all network except the intercepted fixture is blocked.
   Run: CHROME_EXEC=/path/to/chrome node tests/navigation-ui.cjs */
const fs=require('fs'),path=require('path'),assert=require('assert');const {chromium}=require('playwright');
const cwd=path.resolve(__dirname,'..'),origin='http://head-coach-fixture.test/';
let html=fs.readFileSync(path.join(cwd,'index.html'),'utf8').replace(/<script src="https:\/\/[^>]+><\/script>/g,'').replace(/<script src="sb\.js[^>]+><\/script>/,'<script>window.claude={use:()=>new Promise(()=>{})};</script>').replace(/<script>if\('serviceWorker'[\s\S]*?<\/script>/,'');
html=html.replace('</body>',`<script>
me='browser_test';localStorage.setItem('ws_intro','1');window._ini=1;S={season:1,md:1,nextSim:Date.now()+3600000,interval:60};clubs=Object.fromEntries(IDS.map(id=>[id,{id,name:id,owner:id==='c06'?me:'',mgr:id==='c06'?'Testmanager':'',budget:50000000,formation:'442',lineup:{},players:[]} ]));rcApply(clubs);const _mockAll=mkReal(),_own=clubs.c06;_own.players=[_mockAll.find(p=>p.id==='r16'),_mockAll.find(p=>p.p==='GK'),..._mockAll.filter(p=>p.p==='DEF').slice(0,5),..._mockAll.filter(p=>p.p==='MID'&&p.id!=='r16').slice(0,4),..._mockAll.filter(p=>p.p==='FWD').slice(0,4)];_own.players.forEach(p=>ensure(p));pool=_mockAll.filter(p=>!_own.players.some(q=>q.id===p.id)).slice(0,40);slotsOf(_own).forEach((s,i)=>_own.lineup[s.key]=_own.players[i].id);ready={s:1,c:1,p:1,m:1};ADM=me;D=null;go('home');
</script></body>`);
const mime=p=>p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.webp')?'image/webp':p.endsWith('.jpg')?'image/jpeg':p.endsWith('.png')?'image/png':'application/octet-stream';
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_EXEC||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote']});try{const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin==='https://xewbfpaufqenztvclxyq.supabase.co'&&u.pathname.startsWith('/storage/v1/object/sign/Spielerbilder/')&&u.searchParams.get('token')==='hc-fixture')return r.fulfill({path:path.join(cwd,'icons/icon-192.png'),contentType:'image/png'});if(u.origin+'/'!==origin)return r.abort();if(u.pathname==='/fixture')return r.fulfill({contentType:'text/html',body:html});const f=path.resolve(cwd,'.'+u.pathname);if(!f.startsWith(cwd+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''});return r.fulfill({path:f,contentType:mime(f)})});await p.goto(origin+'fixture',{waitUntil:'load'});await p.locator('.hc-dashboard-grid').waitFor();await p.locator('[data-intro-page="1"]').waitFor();

  const page=()=>p.locator('[data-intro-page]').getAttribute('data-intro-page');
  const next=()=>p.getByRole('button',{name:'Weiter',exact:true}).click();
  assert.equal(await page(),'1');assert.equal(await p.evaluate(()=>localStorage.getItem('ws_intro_9001')),'1');
  for(const [w,h] of [[320,568],[390,844],[768,1024],[1440,900]]){
    await p.setViewportSize({width:w,height:h});
    assert(await p.locator('#dlg .sheet').evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=window.innerWidth+1&&r.top>=-1&&r.bottom<=window.innerHeight+1&&e.scrollWidth<=e.clientWidth+2}));
    assert(await p.locator('.hc-intro-art img').evaluate(e=>e.complete&&e.naturalWidth>0));
  }
  await p.setViewportSize({width:390,height:844});if(process.env.HC_SHOT_DIR){fs.mkdirSync(process.env.HC_SHOT_DIR,{recursive:true});await p.screenshot({path:path.join(process.env.HC_SHOT_DIR,'90-01-Intro-Willkommen.png')})}
  await next();assert.equal(await page(),'2');assert((await p.locator('.hc-intro-copy').innerText()).includes('24 Stunden'));
  await next();assert.equal(await page(),'3');assert((await p.locator('.hc-intro-copy').innerText()).includes('19:50 Uhr'));
  await p.getByRole('button',{name:'Zurück',exact:true}).click();assert.equal(await page(),'2');await next();await next();assert.equal(await page(),'4');assert((await p.locator('.hc-intro-copy').innerText()).includes('48 echte Stunden'));
  await next();assert.equal(await page(),'5');await next();assert.equal(await page(),'6');assert((await p.locator('.hc-intro-copy').innerText()).includes('Supercup'));
  await p.getByRole('button',{name:'Los geht’s',exact:true}).click();assert.equal(await p.locator('#dlg').count(),0);
  await p.evaluate(()=>{_is=0;render()});await p.waitForTimeout(600);assert.equal(await p.locator('#dlg').count(),0);
  await p.locator('#nav').getByRole('button',{name:'Einstellungen',exact:true}).click();
  await p.getByRole('button',{name:'Einführung ansehen'}).click();assert.equal(await page(),'1');await p.getByRole('button',{name:'Überspringen',exact:true}).click();assert.equal(await p.locator('#dlg').count(),0);
  assert.equal(await p.locator('body').getAttribute('data-view'),'set');
  await p.evaluate(()=>{const old=D;D={status:'running'};if(hcIntroEligible())throw Error('interrupts active draft');D=old});
  await p.evaluate(()=>{localStorage.removeItem(HC_INTRO_KEY);_is=0;goRoot('home');dlg('<div>Other dialog</div>')});await p.waitForTimeout(600);assert((await p.locator('#dlg').innerText()).includes('Other dialog'));await p.evaluate(()=>closeD());
  await p.evaluate(()=>{render()});await p.locator('[data-intro-page="1"]').waitFor();
  await p.setViewportSize({width:320,height:568});await p.evaluate(()=>setZoom('1.2'));assert(await p.locator('#dlg .sheet').evaluate(e=>e.scrollWidth<=e.clientWidth+2));await p.getByRole('button',{name:'Überspringen',exact:true}).click();
  assert.deepEqual(errors,[]);console.log('Intro: one-time version update, all 6 chapters, replay from settings, back/skip/complete, no interruption during draft or other modal, 4 viewports and text zoom passed.');
  }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
