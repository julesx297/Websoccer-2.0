/* Service Worker: Netz zuerst (damit Updates sofort ankommen), Cache als Rückfall */
const V='ws-v323-development-v2-20261231',SHELL=['./','index.html','sb.js?v=4','css/app.css?v=1','css/arena.css?v=12','css/cockpit.css?v=11','css/clean-app.css?v=1','css/stadium-app.css?v=1','css/mobile-hud.css?v=1','css/reference-hud.css?v=3','css/reference-pages.css?v=8','css/draft-hud.css?v=4','css/live-app.css?v=13','css/kit-clips.css?v=1','img/neon-stadium.webp','img/sponsor-brands.webp','img/club-overview/finance.webp','img/club-overview/goals.webp','img/club-overview/board.webp','img/club-overview/fans.webp','img/history/room.webp','img/history/league.webp','img/history/cup.webp'].concat(['gs','shop','pk','bh','bg','ra','wz','vip','food','lf','hz','co','dr','ac','sc','campus'].map(k=>'img/facilities/'+k+'.webp')).concat(['core','state','sim','engine','ui','match','draft','manager','development','visual','market','friendly','admin','admin2','cup','trade','finance','sponsors','cpumgr','home','qol','team','comm','ico','fmt','dragpitch','tactics','goals','league','matchday','deals','mkt','history','search','stats','push','xlog','pdata','realclubs'].map(n=>'js/'+n+'.js?v='+(n==='home'?18:n==='admin'?6:n==='qol'?7:n==='admin2'?5:n==='core'?6:n==='visual'?7:n==='history'?5:n==='realclubs'?3:n==='match'?2:n==='state'?6:n==='sim'?13:n==='draft'?5:n==='ui'?6:n==='xlog'?2:n==='manager'?9:n==='sponsors'?3:n==='cup'?3:n==='friendly'?2:n==='goals'||n==='finance'?2:n==='engine'?2:n==='team'?4:n==='league'?3:n==='search'||n==='stats'?4:['qol','team','search','league','ui','admin','stats','trade'].includes(n)?2:1))).concat(['manifest.json','icons/icon-192.png','icons/icon-512.png']);
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL).catch(()=>{})).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET')return;
  if(u.hostname.endsWith('supabase.co'))return; /* Daten nie cachen */
  const same=u.origin===location.origin,cdn=/jsdelivr|googleapis|gstatic/.test(u.hostname);
  if(!same&&!cdn)return;
  e.respondWith(fetch(same?(r.mode==='navigate'?r.url:r):r,same?{cache:'no-cache'}:undefined).then(res=>{if(res&&res.ok){const c=res.clone();caches.open(V).then(ch=>ch.put(r,c))}return res}).catch(()=>caches.match(r).then(m=>m||(r.mode==='navigate'?caches.match('index.html'):Response.error()))));
});
/* Push (Schritt 4) */
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch(_){d={title:'Head Coach',body:e.data?e.data.text():''}}
  e.waitUntil(self.registration.showNotification(d.title||'Head Coach',{body:d.body||'',icon:'icons/icon-192.png',badge:'icons/icon-192.png',tag:d.tag||'ws',data:{url:d.url||'./'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{for(const c of l){if('focus' in c)return c.focus()}return clients.openWindow(e.notification.data.url||'./')}))});
