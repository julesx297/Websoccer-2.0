/* Mitteilungen aufs Handy (Web Push) */
const pushOK=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const isIOS=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isStandalone=()=>window.navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
const pushOn=()=>{try{return localStorage.getItem('ws_push')==='1'&&Notification.permission==='granted'}catch(e){return false}};
const pushChip=()=>pushOK()||isIOS()?(pushOn()?'':`<span class="chip" style="cursor:pointer" onclick="pushSetup()">🔔 Mitteilungen</span>`):'';
const b64u=s=>{const p='='.repeat((4-s.length%4)%4),b=(s+p).replace(/-/g,'+').replace(/_/g,'/'),r=atob(b);return Uint8Array.from([...r].map(c=>c.charCodeAt(0)))};
const pushSetup=()=>guard(async()=>{
  if(isIOS()&&!isStandalone())throw new Error('Zuerst installieren: Teilen-Symbol, dann „Zum Home-Bildschirm“. Danach die App vom Icon öffnen.');
  if(!pushOK())throw new Error('Dieses Gerät unterstützt keine Mitteilungen');
  const perm=await Notification.requestPermission();if(perm!=='granted')throw new Error('Mitteilungen wurden nicht erlaubt');
  const cfg=(await db.doc('config/vapid').get());if(!cfg.exists)throw new Error('Der Server ist noch nicht bereit. Bitte später erneut versuchen.');
  const reg=await navigator.serviceWorker.ready;
  let sub=await reg.pushManager.getSubscription();
  if(sub){try{await sub.unsubscribe()}catch(e){}}
  sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(cfg.data().pub)});
  let pf={};try{pf=JSON.parse(localStorage.getItem('ws_pf')||'{}')}catch(e){}await db.doc('push/'+me).set({sub:sub.toJSON(),ts:Date.now(),pf});
  try{localStorage.setItem('ws_push','1')}catch(e){}
  toast('Mitteilungen sind an');render()});
