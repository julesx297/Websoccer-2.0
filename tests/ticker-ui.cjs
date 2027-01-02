/* Optional local Chromium integration test; all network except the intercepted fixture is blocked.
   Run: CHROME_EXEC=/path/to/chrome node tests/ticker-ui.cjs */
const fs=require('fs'),path=require('path'),assert=require('assert');const {chromium}=require('playwright');
const cwd=path.resolve(__dirname,'..'),origin='http://head-coach-fixture.test/';
let html=fs.readFileSync(path.join(cwd,'index.html'),'utf8').replace(/<script src="https:\/\/[^>]+><\/script>/g,'').replace(/<script src="sb\.js[^>]+><\/script>/,'<script>window.claude={use:()=>new Promise(()=>{})};</script>').replace(/<script>if\('serviceWorker'[\s\S]*?<\/script>/,'');
html=html.replace('</body>',`<script>
me='browser_test';localStorage.setItem('ws_intro_9001','1');window._ini=1;S={season:1,md:1,nextSim:Date.now()+3600000,interval:60};clubs=Object.fromEntries(IDS.map(id=>[id,{id,name:id,owner:id==='c06'?me:'',mgr:id==='c06'?'Testmanager':'',budget:50000000,formation:'442',lineup:{},players:[]} ]));rcApply(clubs);const _mockAll=mkReal(),_own=clubs.c06;_own.players=[_mockAll.find(p=>p.id==='r16'),_mockAll.find(p=>p.p==='GK'),..._mockAll.filter(p=>p.p==='DEF').slice(0,5),..._mockAll.filter(p=>p.p==='MID'&&p.id!=='r16').slice(0,4),..._mockAll.filter(p=>p.p==='FWD').slice(0,4)];_own.players.forEach(p=>ensure(p));pool=_mockAll.filter(p=>!_own.players.some(q=>q.id===p.id)).slice(0,40);slotsOf(_own).forEach((s,i)=>_own.lineup[s.key]=_own.players[i].id);ready={s:1,c:1,p:1,m:1};ADM=me;D=null;go('home');
</script></body>`);
const mime=p=>p.endsWith('.js')?'application/javascript':p.endsWith('.css')?'text/css':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.webp')?'image/webp':p.endsWith('.jpg')?'image/jpeg':p.endsWith('.png')?'image/png':'application/octet-stream';
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_EXEC||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote']});try{const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin==='https://xewbfpaufqenztvclxyq.supabase.co'&&u.pathname.startsWith('/storage/v1/object/sign/Spielerbilder/')&&u.searchParams.get('token')==='hc-fixture')return r.fulfill({path:path.join(cwd,'icons/icon-192.png'),contentType:'image/png'});if(u.origin+'/'!==origin)return r.abort();if(u.pathname==='/fixture')return r.fulfill({contentType:'text/html',body:html});const f=path.resolve(cwd,'.'+u.pathname);if(!f.startsWith(cwd+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''});return r.fulfill({path:f,contentType:mime(f)})});await p.goto(origin+'fixture',{waitUntil:'load'});await p.locator('.hc-dashboard-grid').waitFor();
  const info=await p.evaluate(()=>{
    const club=mine(),pairs=fixt(1).filter(([h,a])=>lgOf(h)===lgOf(club.id)),pair=pairs.find(x=>x.includes(club.id)),other=pairs.find(x=>x!==pair);
    const [h,a]=pair,side=h===club.id?0:1,players=club.players,ev=[[8,'g',side,players[0].id,players[0].n,players[1].id,players[1].n,''],[12,'y',side,players[2].id,players[2].n],[22,'s',side,players[3].id,players[3].n,players[4].id,players[4].n],[75,'r',1-side,'future','Noch nicht aufdecken'],[88,'g',1-side,'future','Zukunftstreffer','','','p']];
    const totals={po:56,sh:15,so:6,xg:1.75,pa:400,pc:320,tk:18,dw:5,cr:7,co:4,fo:9,off:2,y:2,r:0},ratings=side?[[],[[players[0].id,players[0].n,players[0].p,8.5]]]:[[[players[0].id,players[0].n,players[0].p,8.5]],[]];
    const row=[h,a,1,1,ev,ratings,null,{h:totals,a:totals,p:{}}],otherRow=[other[0],other[1],1,0,[[9,'g',0,'other','Andere Begegnung']],[],null,null];
    window._tickerClock=Date.now();window._tickerKO=_tickerClock+60000;Date.now=()=>window._tickerClock;
    md.s1_1={season:1,md:1,ko:_tickerKO,r:[row,otherRow],at:{[h]:23000}};S.md=1;goRoot('live');return {h,a,side,player:players[0].n};
  });
  const advance=async seconds=>{await p.evaluate(t=>{window._tickerClock=window._tickerKO+t*1000;render()},seconds);await p.waitForTimeout(1100)};
  const content=()=>p.locator('#dlg').innerText();
  const report=()=>p.locator('#lvg .hc-game-row.is-own .hc-game-score').click();
  const close=()=>p.getByRole('button',{name:'Spielbericht schließen'}).click();
  assert.equal(await p.locator('#lvf .hc-tick-event').count(),0);
  await report();assert.equal(await p.locator('[data-tick-score]').innerText(),'– : –');assert(!(await content()).includes('Zukunftstreffer'));await close();
  await advance(30); // 15th minute; first goal and card only
  assert.equal(await p.locator('#lvf .hc-tick-event').count(),3);
  assert(!(await p.locator('#lvf').innerText()).includes('Zukunftstreffer'));
  await p.getByRole('button',{name:'Tore',exact:true}).click();assert.equal(await p.locator('#lvf .hc-tick-event').count(),2);assert.equal(await p.locator('#lvf [data-tick-type="y"]').count(),0);
  await p.getByRole('button',{name:'Mein Spiel',exact:true}).click();assert.equal(await p.locator('#lvf .hc-tick-event').count(),2);assert(!(await p.locator('#lvf').innerText()).includes('Andere Begegnung'));
  await p.getByRole('button',{name:'Alle',exact:true}).click();assert.equal(await p.locator('#lvf .hc-tick-event').count(),3);
  await report();assert.equal(await p.locator('[data-tick-score]').innerText(),info.side?'0 : 1':'1 : 0');
  assert.equal(await p.locator('#mb-events .hc-tick-event').count(),2);assert(!(await content()).includes('Noch nicht aufdecken'));assert(!(await content()).includes('Torschüsse'));
  // An unchanged minute should not replace interactive event nodes.
  assert(await p.locator('#mb-events .hc-tick-player').first().evaluate(async e=>{await new Promise(r=>setTimeout(r,1200));return e.isConnected}));
  await p.locator('#mb-events .hc-tick-player').filter({hasText:info.player}).first().click();assert.equal(await p.locator('#dlg').getAttribute('data-k'),'p');
  await p.getByRole('button',{name:'Spielerprofil schließen'}).click();assert.equal(await p.locator('#dlg').getAttribute('data-k'),'matchReport');assert.equal(await p.locator('[data-tick-score]').innerText(),info.side?'0 : 1':'1 : 0');
  for(const w of [320,390,1440]){
    await p.setViewportSize({width:w,height:844});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w);
    const bounds=await p.locator('#dlg .sheet').evaluate(e=>({outer:e.clientWidth,inner:e.scrollWidth}));assert(bounds.inner<=bounds.outer+1,'report overflow '+w+' '+JSON.stringify(bounds));
    assert(await p.locator('.hc-report-venue img').evaluate(e=>e.complete&&e.naturalWidth>0));
  }
  await p.setViewportSize({width:390,height:844});if(process.env.HC_TICKER_SHOTS){fs.mkdirSync(process.env.HC_TICKER_SHOTS,{recursive:true});await p.locator('#dlg .sheet').screenshot({path:path.join(process.env.HC_TICKER_SHOTS,'live-report.png')})}
  await advance(95);assert((await content()).includes('Halbzeit'));assert((await content()).includes('Wechsel'));assert(!(await content()).includes('Zukunftstreffer'));
  await advance(181);assert.equal(await p.locator('[data-tick-score]').innerText(),'1 : 1');assert((await content()).includes('Zukunftstreffer'));assert((await content()).includes('Abpfiff'));assert((await content()).includes('Torschüsse'));assert((await content()).includes('Spielnoten'));
  assert.equal(await p.locator('#mb-events [data-tick-type="g"]').count(),2);
  assert((await p.locator('#mb-events [data-tick-type="g"]').first().innerText()).includes('1:1'));
  await close();assert.equal(await p.locator('body').getAttribute('data-view'),'live');assert.equal(await p.locator('#lvf .hc-tick-event').count(),6);
  for(const w of [320,390,1440]){await p.setViewportSize({width:w,height:844});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),w);assert(await p.locator('#lvf').isVisible())}
  await p.setViewportSize({width:390,height:844});if(process.env.HC_TICKER_SHOTS)await p.locator('#lvf').screenshot({path:path.join(process.env.HC_TICKER_SHOTS,'live-center.png')});
  await p.locator('#lvf .hc-tick-open').first().click();assert.equal(await p.locator('#dlg').getAttribute('data-k'),'matchReport');await close();
  assert.equal(await p.locator('#dlg').count(),0);assert.deepEqual(errors,[]);
  console.log('Ticker: pre/live/halftime/finished gating, score, filters, stable event nodes, profile↔report navigation and 320/390/1440 layout passed.');
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
