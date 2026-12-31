/* Optional real-browser layout regression. No Supabase, network, or game writes.
   First run HC_APP_PREVIEW_DATA=/tmp/hc-routes.json node tests/stadium-smoke.cjs
   Then HC_APP_PREVIEW_DATA=/tmp/hc-routes.json CHROME_EXEC=/path/to/chrome node tests/hud-layout.cjs
   Requires an externally installed Playwright and Chromium (no app dependency). */
const fs=require('fs'),path=require('path'),assert=require('assert');
const {chromium}=require('playwright');
const cwd=path.resolve(__dirname,'..'),screens=JSON.parse(fs.readFileSync(process.env.HC_APP_PREVIEW_DATA,'utf8'));
const css=[...fs.readFileSync(path.join(cwd,'index.html'),'utf8').matchAll(/<link rel="stylesheet" href="(css\/[^"?]+)\?v=\d+">/g)].map(m=>m[1]);
const type=p=>p.endsWith('.css')?'text/css':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.webp')?'image/webp':p.endsWith('.png')?'image/png':p.endsWith('.jpg')?'image/jpeg':'application/octet-stream';
const origin='http://head-coach-fixture.test/';
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_EXEC||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--single-process','--no-zygote']});try {
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
  let current='';await page.route('**/*',async r=>{const url=new URL(r.request().url());if(url.origin+'/'!==origin)return r.abort();if(url.pathname==='/fixture')return r.fulfill({contentType:'text/html',body:current});const p=path.resolve(cwd,'.'+url.pathname);if(!p.startsWith(cwd+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile())return r.fulfill({status:404,body:''});return r.fulfill({path:p,contentType:type(p)})});
  const out=[],shots=new Set(['home','squad','Kader – Kacheln','search','table','Admin – berechtigt','Spielerprofil','Draft','chat','set','live','mgr:fin','teamhub','Sponsoren – Pyramide','Sponsoren – Bandenangebote','Sponsoren – Hauptsponsor Vertragsziel','Sponsoren – aktiver Hauptsponsor','Stadionumfeld – neu','Stadionumfeld – alt','Stadionumfeld – Bauprojekt','Jugend & Stab – Fotos','Trainer – Ausbau','Vereinsübersicht – Bilder','Historie – leerer Trophäenraum','Historie – gewonnene Titel']);
  current=`<!doctype html><html lang="de" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${css.map(p=>`<link rel="stylesheet" href="/${p}">`).join('')}</head><body></body></html>`;
  await page.goto(origin+'fixture',{waitUntil:'load',timeout:15000});console.log('Fixture styles loaded');
  for(const w of [320,390,1024,1440]){await page.setViewportSize({width:w,height:w<500?844:900});for(const [name,v] of Object.entries(screens)){
    const dm=(name==='Draft'||name==='Verein wählen')?'true':'false';const dialog=v.dlg?`<div id="dlg" style="${v.dlg.style||''}">${v.dlg.html}</div>`:'';
    await page.evaluate(({v,dm,dialog})=>{document.body.dataset.tab=v.tab;document.body.dataset.view=v.view;document.body.dataset.draftMode=dm;document.body.dataset.draftLive='false';document.body.innerHTML=`<header><div class="ttl" id="ttl">${v.ttl}</div><div id="top">${v.top}</div><div id="pgt" class="pgt">${v.pgt}</div><div id="sub" class="cats">${v.sub}</div></header><nav id="nav">${v.nav}</nav><main id="main">${v.main}</main>${dialog}`;document.body.style.setProperty('--hc-nav-top',document.querySelector('header').offsetHeight+'px');window.scrollTo(0,0)},{v,dm,dialog});
    const metrics=await page.evaluate(()=>{const root=document.documentElement;const main=document.getElementById('main');const h=document.querySelector('header'),nav=document.querySelector('#nav');let bad=[];for(const e of document.querySelectorAll('body *')){if(!e.getClientRects().length||e.tagName==='path'||e.tagName==='svg'||e.closest('svg')||e.closest('.tw,.cats,.dl-order-strip,.atg'))continue;const r=e.getBoundingClientRect();if(r.right>root.clientWidth+3||r.left<-3){bad.push([e.tagName,(e.className||'').toString().slice(0,55),Math.round(r.left),Math.round(r.right)]);if(bad.length>=6)break}}return{w:root.clientWidth,scroll:root.scrollWidth,main:Math.round(main.getBoundingClientRect().width),header:Math.round(h.getBoundingClientRect().height),nav:Math.round(nav.getBoundingClientRect().height),bad}});
    if(metrics.scroll>metrics.w+2||metrics.bad.length)out.push({name,w,...metrics});
    if(process.env.HC_SHOT_DIR&&shots.has(name)&&[390,1440].includes(w)){fs.mkdirSync(process.env.HC_SHOT_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.HC_SHOT_DIR,`${w}-${name.replace(/[^\w-]/g,'_')}.png`),animations:'disabled'})}
  }console.log('Viewport',w,'checked',Object.keys(screens).length,'screens');}
  console.log('Layout overflow candidates:',JSON.stringify(out,null,2));if(process.env.HC_STRICT_LAYOUT==='1')assert(!out.length,'layout overflow');
} finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
