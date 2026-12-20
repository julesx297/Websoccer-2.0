/* Aufstellung per Ziehen: Spieler (auf dem Feld oder in einer Liste) gedrückt halten und auf einen Platz auf dem Feld ziehen. Kurzes Antippen öffnet weiter die Auswahl. */
(()=>{let T=null,D=null,drag=false;
const slotAt=(x,y)=>{const e=document.elementFromPoint(x,y);return e&&e.closest?e.closest('[data-ds]'):null};
const clear=()=>{document.querySelectorAll('.dz').forEach(e=>e.classList.remove('dz'))};
function start(src,pid,t){const c=mine();const p=c&&c.players.find(z=>z.id===pid);if(!p)return;drag=true;window.__drag=true;D={pid,src};
  const g=document.createElement('div');g.id='dgh';g.style.cssText='position:fixed;z-index:9999;pointer-events:none;width:58px;height:58px;border-radius:50%;box-shadow:0 8px 22px rgba(0,0,0,.55),0 0 0 3px var(--y);transform:translate(-50%,-125%);left:'+t.clientX+'px;top:'+t.clientY+'px;background:#222';g.innerHTML=face(p,58);document.body.appendChild(g);
  src.classList.add('dsrc');try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}}
function end(){drag=false;D=null;clear();const g=document.getElementById('dgh');if(g)g.remove();document.querySelectorAll('.dsrc').forEach(e=>e.classList.remove('dsrc'));setTimeout(()=>{window.__drag=false},60)}
document.addEventListener('touchstart',e=>{clearTimeout(T);if(drag||e.touches.length!==1||typeof tab==='undefined'||tab!=='squad')return;
  const el=e.target.closest&&e.target.closest('[data-dp]');if(!el||!el.dataset.dp)return;const t=e.touches[0],sx=t.clientX,sy=t.clientY;
  el._sx=sx;el._sy=sy;T=setTimeout(()=>{T=null;start(el,el.dataset.dp,{clientX:el._sx,clientY:el._sy})},300);el._mv=ev=>{const q=ev.touches[0];if(Math.abs(q.clientX-sx)>9||Math.abs(q.clientY-sy)>9){if(T){clearTimeout(T);T=null}}};
  document.addEventListener('touchmove',el._mv,{passive:true,once:false});el._rm=()=>document.removeEventListener('touchmove',el._mv)},{passive:true});
document.addEventListener('touchmove',e=>{if(!drag)return;e.preventDefault();const t=e.touches[0],g=document.getElementById('dgh');if(g){g.style.left=t.clientX+'px';g.style.top=t.clientY+'px'}
  clear();const s=slotAt(t.clientX,t.clientY);if(s)s.classList.add('dz');const h=window.innerHeight;if(t.clientY>h-90)scrollBy(0,10);else if(t.clientY<110)scrollBy(0,-10)},{passive:false});
const fin=e=>{clearTimeout(T);T=null;document.querySelectorAll('[data-dp]').forEach(el=>{if(el._rm){el._rm();el._rm=null}});if(!drag)return;e.cancelable&&e.preventDefault();const t=e.changedTouches&&e.changedTouches[0],s=t&&e.type==='touchend'?slotAt(t.clientX,t.clientY):null,pid=D&&D.pid;end();
  if(s&&pid&&s.dataset.ds&&!(s.dataset.dp===pid))setSlot(s.dataset.ds,pid)};
document.addEventListener('touchend',fin,{passive:false});document.addEventListener('touchcancel',fin,{passive:false});
})();
