/* Freundschaftsspiele: Einladung, eigene Aufstellung, Simulation ohne Folgen */
let FM=false;
const FDEF=c=>({formation:c.formation,lineup:c.lineup||{},bench:c.bench||[],style:c.style||'B',rl:c.rl||{}});
const luGet=c=>FM?Object.assign(FDEF(c),c.fr||{}):c;
/* Verein, wie er für die Aufstellung angezeigt wird (Freundschaft: alle fit und spielberechtigt) */
const vc=c=>{if(!FM||!c)return c;const f=luGet(c);return Object.assign({},c,{formation:f.formation,lineup:f.lineup,bench:f.bench,style:f.style,rl:f.rl||{},players:c.players.map(p=>Object.assign({},p,{inj:0,sus:0,ft:100}))})};
const luUpd=async patch=>{if(!window._noUndo)undoPush();const ref=db.doc('clubs/'+mine().id);if(!FM){await ref.update(patch);return}const cur=cp((await ref.get()).data());await ref.update({fr:Object.assign(FDEF(cur),cur.fr||{},patch)})};
const luBase=async()=>{const cur=cp((await db.doc('clubs/'+mine().id).get()).data());return luGet(cur)};
const setFM=v=>{FM=!!v;sel='';render()};
const frBar=c=>`<div class="card row" style="justify-content:space-between;gap:8px"><b>Aufstellung für</b><span><button class="${FM?'':'on'}" onclick="setFM(0)">Liga</button> <button class="${FM?'on':''}" onclick="setFM(1)">Freundschaft</button></span></div>`+(FM?`<div class="card warn" style="border-color:var(--acc)"><b>🤝 Aufstellung für Freundschaftsspiele</b><div class="mut">Diese Aufstellung gilt nur für Freundschaftsspiele und wird getrennt gespeichert. Hier sind alle Spieler einsetzbar, auch Verletzte und Gesperrte. Freundschaftsspiele kosten keine Fitness und ändern nichts an Spielern, Form oder Tabelle.</div></div>`:'');

/* ---- Spiele ---- */
const frDT=t=>new Date(t).toLocaleString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const frAct=c=>FRS.filter(f=>(f.from===c.id||f.to===c.id)&&(f.st==='open'||f.st==='accepted')&&f.ko>Date.now()-LIVE-PRE);
const frKey=f=>'F_'+f.id;
const frHTML=c=>{
  const now=Date.now(),inv=FRS.filter(f=>f.to===c.id&&f.st==='open'&&f.ko>now),
   mineAct=FRS.filter(f=>(f.from===c.id||f.to===c.id)&&(f.st==='accepted'||(f.st==='open'&&f.from===c.id)||(f.st==='played'&&now<f.ko+LIVE))).sort((a,b)=>a.ko-b.ko),
   done=FRS.filter(f=>(f.from===c.id||f.to===c.id)&&f.st==='played'&&now>=f.ko+LIVE).slice(0,6),
   opp=f=>f.from===c.id?f.tn:f.fn;
  return`<div class="card"><div class="row" style="justify-content:space-between"><b class="ct">🤝 Freundschaftsspiele</b><button class="pri" onclick="frNew()">＋ Einladen</button></div><div class="mut" style="margin-top:4px">Lade einen Verein zu einem Testspiel ein. Kein Einfluss auf Fitness, Form, Verletzungen, Statistik oder Tabelle. Aufstellung unter Kader → Freundschaft.</div>`
  +(inv.length?`<div class="sec" style="margin-top:12px">Einladungen an dich</div>`+inv.map(f=>`<div class="pr" style="padding:10px 0"><div class="pm"><div class="pn">${esc(f.fn)}</div><div class="ps">${frDT(f.ko)} Uhr</div></div><div class="row"><button class="pri" onclick="frAns('${f.id}',1)">Annehmen</button><button onclick="frAns('${f.id}',0)">Ablehnen</button></div></div>`).join(''):'')
  +(mineAct.length?`<div class="sec" style="margin-top:12px">Geplant</div>`+mineAct.map(f=>{const ready=f.r&&now>=f.ko-PRE;return`<div class="pr" style="padding:10px 0"><div class="pm"><div class="pn">${f.sc?'🏆 Supercup · ':''}${f.from===c.id?esc(c.name)+' – '+esc(f.tn):esc(f.fn)+' – '+esc(c.name)}</div><div class="ps">${frDT(f.ko)} Uhr · ${f.st==='open'?'wartet auf Antwort':f.err&&!f.r?'Fehler beim Berechnen: '+esc(f.err):!f.r&&now>=f.ko-PRE?'wird berechnet …':now>=f.ko?'läuft':'zugesagt'}</div></div><div class="row">${f.r&&now>=f.ko-3*6e4?`<button class="pri" onclick="showF('${f.id}')">${now>=f.ko?'Live ansehen':'Zum Ticker'}</button>`:f.st==='accepted'&&!f.r&&now>=f.ko-PRE?`<button onclick="frRun()">Jetzt berechnen</button>`:''}${f.st==='played'?'':`<button onclick="frCancel('${f.id}')">Absagen</button>`}</div></div>`}).join(''):'')
  +(done.length?`<div class="sec" style="margin-top:12px">Gespielt</div>`+done.map(f=>{const r=f.r&&f.r[0];return`<div class="match" style="cursor:pointer" onclick="showF('${f.id}')"><span>${cn(f.from)}</span><b>${r?r[2]+' : '+r[3]:'–'}</b><span>${cn(f.to)}</span></div>`}).join(''):'')
  +`</div>`};
const frNew=()=>{
  const c=mine();if(!c)return;
  const opts=Object.keys(clubs).filter(id=>id!==c.id).sort((a,b)=>(clubs[b].owner?1:0)-(clubs[a].owner?1:0)||clubs[a].name.localeCompare(clubs[b].name)).map(id=>`<option value="${id}">${esc(clubs[id].name)}${clubs[id].owner?' · '+esc(clubs[id].mgr||'Manager'):' (Computer)'}</option>`).join('');
  const d=new Date(Date.now()+864e5),p=n=>String(n).padStart(2,'0'),ds=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());
  dlg(`<div class="row" style="justify-content:space-between"><b style="font-size:18px">Freundschaftsspiel</b><button onclick="backD()">✕</button></div><div class="mut" style="margin:6px 0 10px">Wähle den Gegner und den Anpfiff. Menschliche Manager müssen die Einladung annehmen, Computer-Vereine sagen sofort zu.</div><div class="mut">Gegner</div><select id="frO" style="width:100%;margin:4px 0 10px">${opts}</select><div class="mut">Datum</div><input id="frD" type="date" value="${ds}" style="width:100%;box-sizing:border-box;margin:4px 0 10px"><div class="mut">Uhrzeit</div><input id="frT" type="time" value="19:00" style="width:100%;box-sizing:border-box;margin:4px 0 14px"><button class="pri" style="width:100%" onclick="frSend()">Einladung senden</button>`)};
const frSend=()=>guard(async()=>{
  const c=mine(),to=$('#frO').value,dv=$('#frD').value,tv=$('#frT').value,o=clubs[to];
  if(!o||!c)throw new Error('Bitte einen Gegner wählen');
  const ko=new Date(dv+'T'+tv).getTime();
  if(!(ko>0))throw new Error('Bitte Datum und Uhrzeit wählen');
  if(ko<Date.now()+3*60000)throw new Error('Der Anpfiff muss mindestens 3 Minuten in der Zukunft liegen');
  if(ko>Date.now()+30*864e5)throw new Error('Höchstens 30 Tage im Voraus');
  if(frAct(c).length>=4)throw new Error('Du hast schon 4 offene Freundschaftsspiele');
  if(FRS.some(f=>(f.st==='open'||f.st==='accepted')&&f.ko>Date.now()&&((f.from===c.id&&f.to===to)||(f.from===to&&f.to===c.id))&&Math.abs(f.ko-ko)<36e5))throw new Error('Mit diesem Verein gibt es um diese Zeit schon ein Spiel');
  await db.collection('friendlies').add({from:c.id,to,fn:c.name,tn:o.name,ko,st:o.owner?'open':'accepted',ts:Date.now()});
  closeD();toast(o.owner?'Einladung gesendet':'Der Computer-Verein hat zugesagt')});
const frAns=(id,yes)=>guard(async()=>{const f=FRS.find(x=>x.id===id);if(!f||f.st!=='open')return;if(yes&&f.ko<Date.now()+60000)throw new Error('Der Anpfiff ist zu nah, das Spiel kann nicht mehr angenommen werden');await db.doc('friendlies/'+id).update({st:yes?'accepted':'declined'});toast(yes?'Zugesagt':'Abgelehnt')});
const frCancel=id=>guard(async()=>{const f=FRS.find(x=>x.id===id);if(!f||(f.st!=='open'&&f.st!=='accepted'))return;if(f.sc)throw new Error('Der Supercup kann nicht abgesagt werden');await db.doc('friendlies/'+id).update({st:'cancelled'});toast('Abgesagt')});
const frRun=()=>guard(async()=>{await maybeFriendly();toast('Wird berechnet …')});
const showF=id=>{const f=FRS.find(x=>x.id===id);if(!f||!f.r)return;FX[frKey(f)]={md:'Freundschaftsspiel',ko:f.ko,r:f.r};showM(frKey(f),f.from,f.to)};

/* ---- Simulation (verändert keine Vereinsdaten) ---- */
const frClub=c=>{const x=cp(c),f=Object.assign(FDEF(c),c.fr||{});x.formation=f.formation;x.lineup=f.lineup;x.bench=f.bench;x.style=f.style;x.rl=f.rl||{};x.players.forEach(p=>{p.inj=0;p.sus=0;p.ft=100});return x};
const frSim=(ca,cb)=>{
  const a=frClub(ca),b=frClub(cb),P0=PEND;PEND=[];AUTOF=true;
  try{const H=rate(a),A=rate(b),sm=simMatch(a,b,[H,A],null);if(sm){const n1=upd(a,sm.eh,sm.hg-sm.ag,'friendly'),n2=upd(b,sm.ea,sm.ag-sm.hg,'friendly');return[ca.id,cb.id,sm.hg,sm.ag,[...sm.eh,...sm.ea].sort((x,y)=>x[0]-y[0]),[n1,n2],null,sm.ms]}const hg=pois(cl(1.54*Math.pow(H.att/A.def,3)*A.gx,.2,4.5)),ag=pois(cl(1.4*Math.pow(A.att/H.def,3)*H.gx,.2,4.5)),e1=stat(a,hg,0),e2=stat(b,ag,1);return[ca.id,cb.id,hg,ag,[...e1,...e2].sort((x,y)=>x[0]-y[0])]}
  finally{PEND=P0;AUTOF=false}};
let frBusy=false;
async function maybeFriendly(){
  if(frBusy||!db||!FRS.length)return;
  const now=Date.now(),pz=!!(S&&S.paused),due=FRS.filter(f=>!(pz&&f.sc)&&((f.st==='accepted'&&!f.r&&now>=f.ko-PRE)||(f.st==='open'&&now>=f.ko)));
  if(!due.length)return;
  frBusy=true;
  try{
    const lk=await db.doc('game/flock').acquire({holder:me,ttlMs:60000});if(!lk.acquired)return;
    for(const f of due){
      const cur=cp((await db.doc('friendlies/'+f.id).get()).data()||{});
      if(cur.st==='open'&&Date.now()>=cur.ko){await db.doc('friendlies/'+f.id).update({st:'expired'});continue}
      if(cur.st!=='accepted'||cur.r)continue;
      const ca=cp((await db.doc('clubs/'+cur.from).get()).data()),cb=cp((await db.doc('clubs/'+cur.to).get()).data());ca.id=cur.from;cb.id=cur.to;
      let r;try{r=frSim(ca,cb)}catch(e){console.error('Freundschaft Sim',e);await db.doc('friendlies/'+f.id).update({err:String(e&&e.message||e).slice(0,120),errAt:Date.now()});continue}
      if(cur.sc){let w=r[2]>r[3]?cur.from:r[2]<r[3]?cur.to:null,pen=null;if(!w){pen=cupShoot();w=pen[0]>pen[1]?cur.from:cur.to}const wc=w===cur.from?ca:cb,l=w===cur.from?cb:ca;await db.doc('friendlies/'+f.id).update({st:'played',r:[r],w,pen});wc.budget+=1500000;lgAdd(wc,'Supercup: Prämie',1500000);await db.doc('clubs/'+w).update({budget:wc.budget,led:wc.led||[]});feed('🏆 Supercup: '+wc.name+' schlägt '+l.name+' '+Math.max(r[2],r[3])+':'+Math.min(r[2],r[3])+(pen?' ('+Math.max(...pen)+':'+Math.min(...pen)+' i. E.)':'')+'.','c',cur.ko+LIVE)}
      else await db.doc('friendlies/'+f.id).update({st:'played',r:[r]})}
  }catch(e){console.error('Freundschaft',e)}finally{frBusy=false}
}

/* Laufende Freundschaftsspiele im Live-Tab */
const frLiveHTML=()=>{
  const now=Date.now(),L=FRS.filter(f=>f.st==='played'&&f.r&&f.r[0]&&now>=f.ko-PRE&&now<f.ko+LIVE+60000).sort((a,b)=>a.ko-b.ko);
  if(!L.length)return'';
  return`<div class="card"><b>🤝 Freundschaftsspiele</b>`+L.map(f=>{const r=f.r[0],s=mstate({ko:f.ko},r),st=s.st==='pre'?'Anpfiff um '+new Date(f.ko).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}):s.st==='live'?`<span style="color:var(--bad)">●</span> LIVE ${s.min}'`:'beendet';
    const evs=(r[4]||[]).filter(e=>(e[1]==='g'||e[1]==='r')&&(s.st==='fin'||e[0]<=s.min)).sort((a,b)=>b[0]-a[0]).slice(0,3);
    return`<div style="padding:8px 0;border-top:1px solid var(--line);cursor:pointer" onclick="showF('${f.id}')"><div class="match"><span>${cn(f.from)}</span><b>${s.st==='pre'?'– : –':s.hg+' : '+s.ag}</b><span>${cn(f.to)}</span></div><div class="mut" style="font-size:12px;text-align:center">${st}</div>${evs.map(e=>`<div style="font-size:13px;padding-top:3px">${e[0]}' ${evLine(e,clubs[f.from].name,clubs[f.to].name)}</div>`).join('')}</div>`}).join('')+`<div class="mut" style="font-size:12px;margin-top:6px">Tippe auf ein Spiel für den Einzel-Ticker.</div></div>`};
