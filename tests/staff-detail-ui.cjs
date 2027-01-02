/* Optional local Chromium integration test; all network except the intercepted fixture is blocked.
   Run: CHROME_EXEC=/path/to/chrome node tests/hud-interaction.cjs */
const fs=require('fs'),path=require('path'),assert=require('assert');const {chromium}=require('playwright');
const cwd=path.resolve(__dirname,'..'),origin='http://head-coach-fixture.test/';
let html=fs.readFileSync(path.join(cwd,'index.html'),'utf8').replace(/<script src="https:\/\/[^>]+><\/script>/g,'').replace(/<script src="sb\.js[^>]+><\/script>/,'<script>window.claude={use:()=>new Promise(()=>{})};</script>').replace(/<script>if\('serviceWorker'[\s\S]*?<\/script>/,'');
html=html.replace('</body>',`<script>
me='browser_test';localStorage.setItem('ws_intro_9001','1');window._ini=1;S={season:1,md:1,nextSim:Date.now()+3600000,interval:60};clubs=Object.fromEntries(IDS.map(id=>[id,{id,name:id,owner:id==='c06'?me:'',mgr:id==='c06'?'Testmanager':'',budget:50000000,formation:'442',lineup:{},players:[]} ]));rcApply(clubs);const _mockAll=mkReal(),_own=clubs.c06;_own.players=[_mockAll.find(p=>p.id==='r16'),_mockAll.find(p=>p.p==='GK'),..._mockAll.filter(p=>p.p==='DEF').slice(0,5),..._mockAll.filter(p=>p.p==='MID'&&p.id!=='r16').slice(0,4),..._mockAll.filter(p=>p.p==='FWD').slice(0,4)];_own.players.forEach(p=>ensure(p));pool=_mockAll.filter(p=>!_own.players.some(q=>q.id===p.id)).slice(0,40);slotsOf(_own).forEach((s,i)=>_own.lineup[s.key]=_own.players[i].id);ready={s:1,c:1,p:1,m:1};ADM=me;D=null;go('home');
</script></body>`);
const mime=p=>p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.webp')?'image/webp':p.endsWith('.jpg')?'image/jpeg':p.endsWith('.png')?'image/png':'application/octet-stream';
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_EXEC||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote']});try{const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin==='https://xewbfpaufqenztvclxyq.supabase.co'&&u.pathname.startsWith('/storage/v1/object/sign/Spielerbilder/')&&u.searchParams.get('token')==='hc-fixture')return r.fulfill({path:path.join(cwd,'icons/icon-192.png'),contentType:'image/png'});if(u.origin+'/'!==origin)return r.abort();if(u.pathname==='/fixture')return r.fulfill({contentType:'text/html',body:html});const f=path.resolve(cwd,'.'+u.pathname);if(!f.startsWith(cwd+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''});return r.fulfill({path:f,contentType:mime(f)})});await p.goto(origin+'fixture',{waitUntil:'load'});await p.locator('.hc-dashboard-grid').waitFor();

  await p.evaluate(()=>{S.nst=true;const c=mine();c.mg=MGD(c);c.mg.co=1;c.mg.dr=0;c.mg.ac=1;c.mg.sc=0;c.mg.em={gf:1,tr:1};c.mg.bd={};go('mgr:ac');});
  for(const w of [320,390,1440]){
    await p.setViewportSize({width:w,height:844});
    for(const k of ['co','dr','ac','sc']){
      await p.locator('.hc-staff-facility').filter({has:p.locator('[data-facility-image="'+k+'"]')}).click();
      const dlg=p.locator('[data-staff-detail="'+k+'"]');assert(await dlg.isVisible());
      await dlg.locator('img').evaluate(i=>i.decode());assert.equal(await dlg.locator('img').evaluate(i=>i.naturalWidth>0),true);
      assert.equal(await dlg.locator('.hc-staff-upgrade .hc-staff-cta').count(),1);
      assert.equal(await dlg.locator('.hc-staff-facts').count(),2);
      assert(await dlg.locator('.hc-staff-panel').first().innerText().then(s=>s.includes('Unterhalt')));
      assert.equal(await p.locator('#dlg .sheet').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
      if(k==='co')assert((await dlg.innerText()).includes('+6 %')&&(await dlg.innerText()).includes('+12 %'));
      if(k==='ac')assert((await dlg.innerText()).includes('56–64')&&(await dlg.innerText()).includes('60–68'));
      if(k==='sc')assert((await dlg.innerText()).includes('3 Tage'));
      if(process.env.HC_STAFF_SHOT&&w===390&&k==='co'){await p.waitForTimeout(500);await p.screenshot({path:process.env.HC_STAFF_SHOT})}
      await dlg.getByRole('button',{name:'Detailansicht schließen'}).click();assert.equal(await p.locator('#dlg').count(),0);
    }
  }
  await p.evaluate(()=>{const c=mine();c.mg.co=1;c.mg.em.tr=0;c.mg.bd.co=bdNew(2,5);render()});
  await p.locator('.hc-staff-facility').filter({has:p.locator('[data-facility-image="co"]')}).click();
  assert(await p.locator('.hc-staff-progress').isVisible());assert(await p.locator('.hc-staff-notice').isVisible());assert.equal(await p.locator('.hc-staff-cta').count(),0);
  await p.getByRole('button',{name:'Detailansicht schließen'}).click();
  await p.evaluate(()=>{const c=mine();c.mg.co=3;c.mg.em.tr=3;c.mg.bd={};render()});
  await p.locator('.hc-staff-facility').filter({has:p.locator('[data-facility-image="co"]')}).click();assert(await p.locator('.hc-staff-done').isVisible());await p.getByRole('button',{name:'Detailansicht schließen'}).click();
  await p.evaluate(()=>{const c=mine();c.mg.co=0;c.mg.em.tr=0;c.budget=100;render()});
  await p.locator('.hc-staff-facility').filter({has:p.locator('[data-facility-image="co"]')}).click();assert(await p.locator('.hc-staff-cta').isDisabled());await p.getByRole('button',{name:'Detailansicht schließen'}).click();
  // Actual button action via isolated document fixture. No live writes.
  await p.evaluate(()=>{const c=mine();c.budget=5e6;window._staffWrite=null;db={doc:()=>({get:async()=>({data:()=>cp(c)}),update:async x=>{window._staffWrite=cp(x)}})};render()});
  await p.locator('.hc-staff-facility').filter({has:p.locator('[data-facility-image="sc"]')}).click();await p.locator('.hc-staff-cta').click();
  await p.waitForFunction(()=>window._staffWrite!==null);assert.equal(await p.evaluate(()=>_staffWrite.budget),3e6);assert.equal(await p.evaluate(()=>_staffWrite.mg.bd.sc.len),3);assert.equal(await p.locator('#dlg').count(),0);
  assert.deepEqual(errors,[]);console.log('Staff HUD: all four photos and three viewport widths, real bonuses, upgrades, construction progress, max level, no funds, existing action and return tested.');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
