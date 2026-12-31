const SC={gl:['Tore',p=>p.gl||0,p=>p.Gl||0],as:['Vorlagen',p=>p.as||0,p=>p.As||0],sc:['Scorer',p=>(p.gl||0)+(p.as||0),p=>(p.Gl||0)+(p.As||0)],nt:['Note',p=>p.nn>=3?p.nt/p.nn:0,p=>p.Nn>=5?p.Nt/p.Nn:0],zn:['Zu Null',p=>p.zn||0,p=>p.Zn||0],ys:['Gelb',p=>p.ys||0,p=>p.Ys||0],rs:['Rot',p=>p.rs||0,p=>p.Rs||0],mn:['Minuten',p=>p.mn||0,p=>p.Mn||0],v:['Marktwert',p=>p.v,p=>p.v],s:['Stärke',p=>p.s,p=>p.s]};
Object.values(SC).forEach(a=>{const f1=a[1],f2=a[2];a[1]=p=>f1(pvw(p));a[2]=p=>f2(pvw(p))});
const setCat=k=>{sCat=k;render()},setScope=k=>{sScope=k;render()};
let sLg=0;
function zuHTML(){
  const T={};Object.values(md||{}).filter(x=>x.season===S.season&&x.at&&(!x.ko||Date.now()>=x.ko+LIVE)).forEach(x=>Object.entries(x.at).forEach(([id,n])=>{if(!clubs[id]||(sLg&&lgOf(id)!==sLg))return;const t=T[id]=T[id]||{n:0,s:0,mx:0};t.n++;t.s+=n;t.mx=Math.max(t.mx,n)}));
  const L=Object.entries(T).map(([id,t])=>({id,avg:Math.round(t.s/t.n),mx:t.mx,n:t.n})).sort((a,b)=>b.avg-a.avg).slice(0,10);
  if(!L.length)return'';
  return`<div class="card lst"><b>Zuschauer (Schnitt pro Heimspiel)</b>${L.map((x,i)=>`<div class="match"><span>${i+1}. ${crest(x.id,14)} ${esc(clubs[x.id].name)}</span><span><b>${x.avg.toLocaleString('de-DE')}</b> <span class="mut">Max. ${x.mx.toLocaleString('de-DE')}</span></span></div>`).join('')}</div>`}
function statsHTML(){
  const cat=SC[sCat],fn=sScope==='s'?cat[1]:cat[2],all=[];
  Object.values(clubs).filter(c=>!sLg||lgOf(c.id)===sLg).forEach(c=>c.players.forEach(p=>{const v=fn(p);if(v>0)all.push({p,c,v})}));
  all.sort((a,b)=>b.v-a.v||a.p.n.localeCompare(b.p.n));
  const fmt=v=>sCat==='nt'?v.toFixed(1):sCat==='v'?eur(v):sCat==='mn'?v+"'":v,medal=['#d4a017','#9aa7a0','#b0713a'];
  const rows=all.slice(0,20).map((x,i)=>`<div class="pr" onclick="showP('${x.p.id}')"><div class="rk" style="${i<3?'color:'+medal[i]:''}">${i+1}</div><div class="av ${x.p.p}">${face(x.p,42)}</div><div class="pm"><div class="pn">${esc(x.p.n)}</div><div class="ps">${crest(x.c.id,14)}${esc(x.c.name)} · ${PX(x.p)} · ${x.p.a} J.</div></div><div class="sv">${fmt(x.v)}</div></div>`).join('');
  const noScope=sCat==='v'||sCat==='s';
  return`<div class="cats">${[0,1,2,3].map(l=>`<button class="${l===sLg?'on':''}" onclick="sLg=${l};render()">${l?LGN[l]:'Alle Ligen'}</button>`).join('')}</div><div class="cats">${Object.keys(SC).map(k=>`<button class="${k===sCat?'on':''}" onclick="setCat('${k}')">${SC[k][0]}</button>`).join('')}</div>${noScope?'':`<div class="row" style="margin-bottom:10px"><button class="${sScope==='s'?'on':''}" onclick="setScope('s')">Diese Saison</button><button class="${sScope==='g'?'on':''}" onclick="setScope('g')">Gesamt</button></div>`}<div class="card lst">${rows||'<div class="mut" style="padding:14px 0">Noch keine Daten. Die Listen füllen sich ab dem ersten Spieltag.</div>'}</div>${ptsHTML()}${zuHTML()}${sCat==='nt'?'<p class="mut">Für die Notenliste zählen mindestens 3 Einsätze in der Saison, gesamt mindestens 5.</p>':''}`;
}
let sel='';
let pkAll=false;
const slotSheet=(key,sw)=>{const c=vc(mine()),L=effLineup(c),sl=L.find(x=>x.key===key);if(!sl)return;const ids=new Set(L.filter(x=>x.p).map(x=>x.p.id)),p=sl.p;
  let h=`<div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:10px;margin-bottom:10px"><div class="row" style="flex-wrap:nowrap;gap:10px;min-width:0">${p?`<div style="width:46px;height:46px;flex:none;border-radius:50%;overflow:hidden">${face(p,46)}</div>`:''}<div style="min-width:0"><div style="font-size:20px;font-weight:700;line-height:1.15">${p?esc(p.n):'Freier Platz'}</div><div class="mut">${DPN[sl.role]}${p?' · Stärke '+p.s+(fit(p,sl.role)<1?' · −'+Math.round((1-fit(p,sl.role))*100)+' % auf dieser Position':''):''}</div></div></div><button onclick="closeD()">✕</button></div>`;
  if(sl.opts&&sl.opts.length>1)h+=`<div class="row" style="gap:6px;margin-bottom:10px"><span class="mut">Rolle</span>${sl.opts.map(r=>`<button class="${sl.role===r?'on':''}" onclick="setRole('${key}','${r}');closeD()">${PD[r]}</button>`).join('')}</div>`;
  if(p&&!sw){h+=`<div class="row" style="gap:8px"><button class="pri" style="flex:1" onclick="slotSheet('${key}',1)">Austauschen</button><button style="flex:1" onclick="showP('${p.id}')">Profil</button></div>`}
  else{const cand=c.players.filter(q=>avail(q)&&!ids.has(q.id)).sort((x,y)=>efs(y,sl.role)-efs(x,sl.role)),all=c.players.filter(q=>q.id!==(p&&p.id)).sort((x,y)=>efs(y,sl.role)-efs(x,sl.role)),show=pkAll?all:cand.slice(0,6),bn=c.bench||[];
    h+=`<div class="mut" style="margin:0 0 4px">${p?'Tausche mit:':'Wer soll hier spielen?'}</div>${show.map(q=>{const f=fit(q,sl.role);return`<div class="bq" onclick="setSlot('${key}','${q.id}');closeD()"><span class="bqp">${PB(q)}</span><span class="bqn">${esc(q.n)}${stIcon(q)}</span><span class="bqa mut">${ids.has(q.id)?'in der Elf':bn.includes(q.id)?'Bank':''}${hasRole(q,sl.role)&&dpOf(q)!==sl.role?' · NP':''}${f<1?' −'+Math.round((1-f)*100)+' %':''}</span>${sb(q.s)}</div>`}).join('')||'<div class="mut" style="padding:8px 0">Niemand verfügbar.</div>'}<button style="width:100%;margin-top:8px" onclick="pkAll=!pkAll;slotSheet('${key}',${p?1:0})">${pkAll?'Nur die besten zeigen':'Alle Spieler zeigen'}</button>`}
  DK='sl';dlg(h)};
const pickSlot=k=>{sel='';pkAll=false;slotSheet(k,0)};
const setSlot=(key,pid)=>guard(async()=>{const c=vc(mine()),L=effLineup(c),cur=L.find(x=>x.key===key),map=Object.assign({},c.lineup||{});L.forEach(x=>{if(x.p)map[x.key]=x.p.id});const prev=map[key]||'',o=L.find(x=>x.p&&x.p.id===pid);if(o)map[o.key]=prev;map[key]=pid;sel='';await luUpd({lineup:map})});
function drawChat(){const el=$('#msgs');if(!el)return;const bottom=el.scrollHeight-el.scrollTop-el.clientHeight<40;const CH=chat.filter(x=>x.uid&&x.uid!=='sys'&&x.uid!=='u_serverbot'&&x.ts<=Date.now());el.innerHTML=CH.length?CH.map(x=>`<div class="match" style="display:block"><b>${esc(x.name)}</b> <span class="mut">${new Date(x.ts).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</span><br>${esc(x.text)}${rxHTML(x)}</div>`).join(''):'<span class="mut">Noch keine Nachrichten.</span>';if(bottom)el.scrollTop=el.scrollHeight}
const sendChat=()=>guard(async()=>{const i=$('#ci'),t=i.value.trim();if(!t)return;const c=mine();i.value='';await db.collection('chat').add({name:c&&c.mgr?c.mgr:'Gast',text:t.slice(0,300),ts:Date.now(),uid:me})});
init();
