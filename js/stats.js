const SC={gl:['Tore',p=>p.gl||0,p=>p.Gl||0],as:['Vorlagen',p=>p.as||0,p=>p.As||0],sc:['Scorer',p=>(p.gl||0)+(p.as||0),p=>(p.Gl||0)+(p.As||0)],nt:['Note',p=>p.nn>=3?p.nt/p.nn:0,p=>p.Nn>=5?p.Nt/p.Nn:0],zn:['Zu Null',p=>p.zn||0,p=>p.Zn||0],ys:['Gelb',p=>p.ys||0,p=>p.Ys||0],rs:['Rot',p=>p.rs||0,p=>p.Rs||0],mn:['Minuten',p=>p.mn||0,p=>p.Mn||0],v:['Marktwert',p=>p.v,p=>p.v],s:['Stärke',p=>p.s,p=>p.s]};
const setCat=k=>{sCat=k;render()},setScope=k=>{sScope=k;render()};
let sLg=0;
function statsHTML(){
  const cat=SC[sCat],fn=sScope==='s'?cat[1]:cat[2],all=[];
  Object.values(clubs).filter(c=>!sLg||lgOf(c.id)===sLg).forEach(c=>c.players.forEach(p=>{const v=fn(p);if(v>0)all.push({p,c,v})}));
  all.sort((a,b)=>b.v-a.v||a.p.n.localeCompare(b.p.n));
  const fmt=v=>sCat==='nt'?v.toFixed(1):sCat==='v'?eur(v):sCat==='mn'?v+"'":v,medal=['#d4a017','#9aa7a0','#b0713a'];
  const rows=all.slice(0,20).map((x,i)=>`<div class="pr" onclick="showP('${x.p.id}')"><div class="rk" style="${i<3?'color:'+medal[i]:''}">${i+1}</div><div class="av ${x.p.p}">${face(x.p,42)}</div><div class="pm"><div class="pn">${esc(x.p.n)}</div><div class="ps">${crest(x.c.id,14)}${esc(x.c.name)} · ${PX(x.p)} · ${x.p.a} J.</div></div><div class="sv">${fmt(x.v)}</div></div>`).join('');
  const noScope=sCat==='v'||sCat==='s';
  return`<div class="cats">${[0,1,2,3].map(l=>`<button class="${l===sLg?'on':''}" onclick="sLg=${l};render()">${l?LGN[l]:'Alle Ligen'}</button>`).join('')}</div><div class="cats">${Object.keys(SC).map(k=>`<button class="${k===sCat?'on':''}" onclick="setCat('${k}')">${SC[k][0]}</button>`).join('')}</div>${noScope?'':`<div class="row" style="margin-bottom:10px"><button class="${sScope==='s'?'on':''}" onclick="setScope('s')">Diese Saison</button><button class="${sScope==='g'?'on':''}" onclick="setScope('g')">Gesamt</button></div>`}<div class="card lst">${rows||'<div class="mut" style="padding:14px 0">Noch keine Daten. Die Listen füllen sich ab dem ersten Spieltag.</div>'}</div>${sCat==='nt'?'<p class="mut">Für die Notenliste zählen mindestens 3 Einsätze in der Saison, gesamt mindestens 5.</p>':''}`;
}
let sel='';
let pkAll=false;const pickSlot=k=>{sel=sel===k?'':k;pkAll=false;render();if(sel){const e=document.getElementById('pkp');if(e)e.scrollIntoView({behavior:'smooth',block:'start'})}};
const setSlot=(key,pid)=>guard(async()=>{const c=vc(mine()),L=effLineup(c),cur=L.find(x=>x.key===key),map=Object.assign({},c.lineup||{});L.forEach(x=>{if(x.p)map[x.key]=x.p.id});const prev=map[key]||'',o=L.find(x=>x.p&&x.p.id===pid);if(o)map[o.key]=prev;map[key]=pid;sel='';await luUpd({lineup:map})});
function drawChat(){const el=$('#msgs');if(!el)return;const bottom=el.scrollHeight-el.scrollTop-el.clientHeight<40;const CH=chat.filter(x=>x.ts<=Date.now());el.innerHTML=CH.length?CH.map(x=>`<div class="match" style="display:block"><b>${esc(x.name)}</b> <span class="mut">${new Date(x.ts).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</span><br>${esc(x.text)}</div>`).join(''):'<span class="mut">Noch keine Nachrichten.</span>';if(bottom)el.scrollTop=el.scrollHeight}
const sendChat=()=>guard(async()=>{const i=$('#ci'),t=i.value.trim();if(!t)return;const c=mine();i.value='';await db.collection('chat').add({name:c&&c.mgr?c.mgr:'Gast',text:t.slice(0,300),ts:Date.now(),uid:me})});
init();
