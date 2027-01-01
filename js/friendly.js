/* Freundschaftsspiele: Einladung, eigene Aufstellung, Simulation ohne Folgen */
let FM=false;
const FDEF=c=>({formation:c.formation,lineup:c.lineup||{},bench:c.bench||[],style:c.style||'B',rl:c.rl||{}});
const luGet=c=>FM?Object.assign(FDEF(c),c.fr||{}):c;
/* Verein, wie er für die Aufstellung angezeigt wird (Freundschaft: alle fit und spielberechtigt) */
const vc=c=>{if(!FM||!c)return c;const f=luGet(c);return Object.assign({},c,{formation:f.formation,lineup:f.lineup,bench:f.bench,style:f.style,rl:f.rl||{},players:c.players.map(p=>Object.assign({},p,{inj:0,sus:0,ft:100}))})};
const luUpd=async patch=>{if(FM)scAssertLineupOpen(mine());if(!window._noUndo)undoPush();const ref=db.doc('clubs/'+mine().id);if(!FM){await ref.update(patch);return}const cur=cp((await ref.get()).data());await ref.update({fr:Object.assign(FDEF(cur),cur.fr||{},patch)})};
const luBase=async()=>{const cur=cp((await db.doc('clubs/'+mine().id).get()).data());return luGet(cur)};
const setFM=v=>{FM=!!v;sel='';render()};
const frBar=c=>`<div class="card row" style="justify-content:space-between;gap:8px"><b>Aufstellung für</b><span><button class="${FM?'':'on'}" onclick="setFM(0)">Liga</button> <button class="${FM?'on':''}" onclick="setFM(1)">Freundschaft</button></span></div>`+(FM?`<div class="card warn" style="border-color:var(--acc)"><b>🤝 Aufstellung für Freundschaftsspiele</b><div class="mut">Diese Aufstellung gilt nur für Freundschaftsspiele und wird getrennt gespeichert. Hier sind alle Spieler einsetzbar, auch Verletzte und Gesperrte. Freundschaftsspiele kosten keine Fitness und ändern nichts an Spielern, Form oder Tabelle. ${scOwnPending(c)?'Für den Supercup gilt diese Aufstellung ebenfalls; Frist: '+frDT(scOwnPending(c).ko-PRE)+' Uhr. Bis zur Berechnung nach Ablauf der Frist ist die Aufstellung gesperrt.':''}</div></div>`:'');

/* ---- Spiele ---- */
const frDT=t=>new Date(t).toLocaleString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const frAct=c=>FRS.filter(f=>!f.sc&&(f.from===c.id||f.to===c.id)&&(f.st==='open'||f.st==='accepted')&&f.ko>Date.now()-LIVE-PRE);
const frKey=f=>'F_'+f.id;
const frHTML=c=>{
  const now=Date.now(),inv=FRS.filter(f=>f.to===c.id&&f.st==='open'&&f.ko>now),
   mineAct=FRS.filter(f=>!f.sc&&(f.from===c.id||f.to===c.id)&&(f.st==='accepted'||(f.st==='open'&&f.from===c.id)||(f.st==='played'&&now<f.ko+LIVE))).sort((a,b)=>a.ko-b.ko),
   done=FRS.filter(f=>!f.sc&&(f.from===c.id||f.to===c.id)&&f.st==='played'&&now>=f.ko+LIVE).slice(0,6),
   opp=f=>f.from===c.id?f.tn:f.fn;
  return hcPageSignal('people','TESTSPIELE','Freundschaftsspiele',[['Einladungen',inv.length],['Geplant',mineAct.length],['Letzte Spiele',done.length]],'','Ohne Einfluss auf Fitness, Form, Statistik und Tabelle')+`<div class="card hc-friendly-actions"><button class="pri" onclick="frNew()">＋ Einladen</button><button onclick="go('squad',{friendly:true})">${hcI('pitch')} Aufstellung</button></div>`+(!inv.length&&!mineAct.length&&!done.length?`<div class="card">${hcEmptyState('calendar','Keine Freundschaftsspiele','Lade einen Verein ein und teste deine Aufstellung.')}</div>`:'')
  +(inv.length?`<section class="card hc-friendly-list"><div class="hc-section-label">${hcI('people')} <b>Einladungen an dich</b></div>`+inv.map(f=>`<div class="pr" style="padding:10px 0">${crest(f.from,36)}<div class="pm"><div class="pn">${esc(f.fn)}</div><div class="ps">${frDT(f.ko)} Uhr</div></div><div class="row"><button class="pri" onclick="frAns('${f.id}',1)">Annehmen</button><button onclick="frAns('${f.id}',0)">Ablehnen</button></div></div>`).join('')+'</section>':'')
  +(mineAct.length?`<section class="card hc-friendly-list"><div class="hc-section-label">${hcI('calendar')} <b>Geplant</b></div>`+mineAct.map(f=>{const ready=f.r&&now>=f.ko-PRE;return`<div class="pr" style="padding:10px 0"><div class="pm"><div class="pn">${f.sc?'🏆 Supercup · ':''}${f.from===c.id?esc(c.name)+' – '+esc(f.tn):esc(f.fn)+' – '+esc(c.name)}</div><div class="ps">${frDT(f.ko)} Uhr · ${f.st==='open'?'wartet auf Antwort':f.err&&!f.r?'Fehler beim Berechnen: '+esc(f.err):!f.r&&now>=f.ko-PRE?'wird berechnet …':now>=f.ko?'läuft':'zugesagt'}</div></div><div class="row">${f.r&&now>=f.ko-3*6e4?`<button class="pri" onclick="showF('${f.id}')">${now>=f.ko?'Live ansehen':'Zum Ticker'}</button>`:f.st==='accepted'&&!f.r&&now>=f.ko-PRE?`<button onclick="frRun()">Jetzt berechnen</button>`:''}${f.st==='played'?'':`<button onclick="frCancel('${f.id}')">Absagen</button>`}</div></div>`}).join('')+'</section>':'')
  +(done.length?`<section class="card hc-friendly-list"><div class="hc-section-label">${hcI('chart')} <b>Gespielt</b></div>`+done.map(f=>{const r=f.r&&f.r[0];return`<div class="match" style="cursor:pointer" onclick="showF('${f.id}')"><span>${cn(f.from)}</span><b>${r?r[2]+' : '+r[3]:'–'}</b><span>${cn(f.to)}</span></div>`}).join('')+'</section>':'')
  };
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
  await hcPrepFriendlyTx(ko,o.owner?[c.id]:[c.id,to],null,()=>db.collection('friendlies').add({from:c.id,to,fn:c.name,tn:o.name,ko,st:o.owner?'open':'accepted',ts:Date.now()}));
  closeD();toast(o.owner?'Einladung gesendet':'Der Computer-Verein hat zugesagt')});
const frAns=(id,yes)=>guard(async()=>{const f=FRS.find(x=>x.id===id);if(!f||f.st!=='open')return;if(yes&&f.ko<Date.now()+60000)throw new Error('Der Anpfiff ist zu nah, das Spiel kann nicht mehr angenommen werden');if(yes)await hcPrepFriendlyTx(f.ko,[f.from,f.to],id,()=>db.doc('friendlies/'+id).update({st:'accepted'}));else await db.doc('friendlies/'+id).update({st:'declined'});toast(yes?'Zugesagt':'Abgelehnt')});
const frCancel=id=>guard(async()=>{const f=FRS.find(x=>x.id===id);if(!f||(f.st!=='open'&&f.st!=='accepted'))return;if(f.sc)throw new Error('Der Supercup kann nicht abgesagt werden');await db.doc('friendlies/'+id).update({st:'cancelled'});toast('Abgesagt')});
const frRun=()=>guard(async()=>{await maybeFriendly();toast('Wird berechnet …')});
const showF=id=>{const f=FRS.find(x=>x.id===id);if(!f||!f.r)return;FX[frKey(f)]={md:f.sc?'Supercup':'Freundschaftsspiel',ko:f.ko,r:f.r,pen:f.sc?f.pen:null,w:f.sc?f.w:null};showM(frKey(f),f.from,f.to)};

/* ---- Simulation (verändert keine Vereinsdaten) ---- */
const frClub=c=>{const x=cp(c),f=Object.assign(FDEF(c),c.fr||{});x.formation=f.formation;x.lineup=f.lineup;x.bench=f.bench;x.style=f.style;x.rl=f.rl||{};x.players.forEach(p=>{p.inj=0;p.sus=0;p.ft=100});return x};
const frSim=(ca,cb)=>{
  const a=frClub(ca),b=frClub(cb),P0=PEND;PEND=[];AUTOF=true;
  try{const H=rate(a),A=rate(b),sm=simMatch(a,b,[H,A],null);if(sm){const n1=upd(a,sm.eh,sm.hg-sm.ag,'friendly'),n2=upd(b,sm.ea,sm.ag-sm.hg,'friendly');return[ca.id,cb.id,sm.hg,sm.ag,[...sm.eh,...sm.ea].sort((x,y)=>x[0]-y[0]),[n1,n2],null,sm.ms]}const hg=pois(cl(1.54*Math.pow(H.att/A.def,3)*A.gx,.2,4.5)),ag=pois(cl(1.4*Math.pow(A.att/H.def,3)*H.gx,.2,4.5)),e1=stat(a,hg,0),e2=stat(b,ag,1);return[ca.id,cb.id,hg,ag,[...e1,...e2].sort((x,y)=>x[0]-y[0])]}
  finally{PEND=P0;AUTOF=false}};
let frBusy=false;
async function maybeFriendly(){
  if(frBusy||!db||!FRS.length)return;
  const now=Date.now(),pz=!!(S&&S.paused),due=FRS.filter(f=>!(pz&&f.sc)&&((f.st==='accepted'&&!f.r&&now>=f.ko-PRE)||(f.st==='open'&&now>=f.ko)||(f.sc&&f.scp&&f.r&&!f.paid)));
  if(!due.length)return;
  frBusy=true;
  try{
    const lk=await db.doc('game/flock').acquire({holder:me,ttlMs:60000});if(!lk.acquired)return;
    for(const f of due){
      const cur=cp((await db.doc('friendlies/'+f.id).get()).data()||{});
      if(cur.st==='open'&&Date.now()>=cur.ko){await db.doc('friendlies/'+f.id).update({st:'expired'});continue}
      // The Supercup moves money, unlike friendlies. Coordinate with league, cup and installment transactions.
      if(cur.sc){const sl=await db.doc('game/lock').acquire({holder:me+':supercup',ttlMs:60000});if(!sl.acquired)continue}
      if(cur.sc&&cur.scp&&cur.r&&!cur.paid){await scFinalize(f.id,cur);continue}
      if(cur.st!=='accepted'||cur.r)continue;
      const ca=cp((await db.doc('clubs/'+cur.from).get()).data()),cb=cp((await db.doc('clubs/'+cur.to).get()).data());ca.id=cur.from;cb.id=cur.to;
      let r;try{r=frSim(ca,cb)}catch(e){console.error('Freundschaft Sim',e);await db.doc('friendlies/'+f.id).update({err:String(e&&e.message||e).slice(0,120),errAt:Date.now()});continue}
      if(cur.sc){let w=r[2]>r[3]?cur.from:r[2]<r[3]?cur.to:null,pen=null;if(!w){pen=cupShoot();w=pen[0]>pen[1]?cur.from:cur.to}
        const result={st:'played',r:[r],w,pen,scp:1};await db.doc('friendlies/'+f.id).update(result);
        await scFinalize(f.id,{...cur,...result})}
      else await db.doc('friendlies/'+f.id).update({st:'played',r:[r]})}
  }catch(e){console.error('Freundschaft',e)}finally{frBusy=false}
}

/* Laufende Freundschaftsspiele im Live-Tab */
const frLiveHTML=()=>{
  const now=Date.now(),L=FRS.filter(f=>f.st==='played'&&f.r&&f.r[0]&&now>=f.ko-PRE&&now<f.ko+LIVE+60000).sort((a,b)=>a.ko-b.ko);
  if(!L.length)return'';
  return`<div class="card"><b>Weitere Spiele</b>`+L.map(f=>{const r=f.r[0],s=mstate({ko:f.ko},r),st=s.st==='pre'?'Anpfiff um '+new Date(f.ko).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}):s.st==='live'?`<span style="color:var(--bad)">●</span> LIVE ${s.min}'`:'beendet';
    const evs=(r[4]||[]).filter(e=>(e[1]==='g'||e[1]==='r')&&(s.st==='fin'||e[0]<=s.min)).sort((a,b)=>b[0]-a[0]).slice(0,3);
    return`<div style="padding:8px 0;border-top:1px solid var(--line);cursor:pointer" onclick="showF('${f.id}')"><div class="match"><span>${cn(f.from)}</span><b>${s.st==='pre'?'– : –':s.hg+' : '+s.ag}</b><span>${cn(f.to)}</span></div><div class="mut" style="font-size:12px;text-align:center">${f.sc?'🏆 Supercup · ':''}${st}${f.sc&&s.st==='fin'&&f.pen?' · '+f.pen.join(':')+' i. E.':''}</div>${evs.map(e=>`<div style="font-size:13px;padding-top:3px">${e[0]}' ${evLine(e,clubs[f.from].name,clubs[f.to].name)}</div>`).join('')}</div>`}).join('')+`<div class="mut" style="font-size:12px;margin-top:6px">Tippe auf ein Spiel für den Einzel-Ticker.</div></div>`};

// Supercup reuses the friendly lineup and engine without changing league stats, fitness or EXP.
const SC_WIN=3e6,SC_LOSE=1e6;
async function scHook(st,cs,ch,positions){
  const cup=(await db.doc('cup/s'+st.season).get()).data()||CUPS['s'+st.season];const cw=cup?.win;if(!cw||!cs[cw])return;
  const b=cw!==ch?cw:IDS.find(id=>positions[id]===2&&lgOf(id)===1);
  if(!b||!cs[b]||b===ch)return;
  const nk=nextKO(st.nextSim),su=sunKO(st.nextSim),ko=su<nk-2*3600e3?su:nk-3*3600e3,
    ref=db.doc('friendlies/supercup_s'+st.season),existing=await ref.get();
  if(existing.exists||FRS.some(f=>f.sc&&f.from===ch&&f.to===b&&f.ko===ko))return;
  await ref.set({from:ch,to:b,fn:cs[ch].name,tn:cs[b].name,ko,st:'accepted',sc:1,scs:st.season,double:cw===ch,ts:Date.now()});
}
async function scFinalize(id,f){
  // Payout marker stored with cash; a failed second write can safely retry.
  for(const cid of [f.from,f.to]){
    const ref=db.doc('clubs/'+cid),c=cp((await ref.get()).data()),paid=c.scPaid||[];
    if(paid.includes(id))continue;
    const amt=cid===f.w?SC_WIN:SC_LOSE;c.budget+=amt;
    lgAdd(c,'Supercup: '+(cid===f.w?'Siegprämie':'Finalteilnahme'),amt);
    await ref.update({budget:c.budget,led:c.led||[],scPaid:paid.concat(id)});
  }
  const ref=db.doc('game/state'),state=(await ref.get()).data()||{},hof=state.schof||[];
  if(!hof.some(h=>h.id===id)){
    const r=f.r[0],entry={id,s:f.scs||null,from:f.from,to:f.to,fn:f.fn,tn:f.tn,ko:f.ko,w:f.w,score:[r[2],r[3]],pen:f.pen||null,double:!!f.double};
    await ref.update({schof:hof.concat(entry)});
  }
  await db.doc('friendlies/'+id).update({paid:1});
  feed('🏆 Supercup: '+cn(f.w)+' gewinnt'+(f.pen?' im Elfmeterschießen':'')+'.','c',f.ko+LIVE);
}
function scRecords(){
  const map=new Map();
  for(const x of S?.schof||[])if(x.w&&Date.now()>=x.ko+LIVE)map.set(x.id,x);
  for(const f of FRS)if(f.sc&&f.w&&f.r&&Date.now()>=f.ko+LIVE&&!map.has(f.id))map.set(f.id,{id:f.id,s:f.scs||null,from:f.from,to:f.to,fn:f.fn,tn:f.tn,ko:f.ko,w:f.w,score:[f.r[0][2],f.r[0][3]],pen:f.pen||null,double:!!f.double});
  return [...map.values()].sort((a,b)=>b.ko-a.ko);
}
const scOwnPending=c=>c&&FRS.find(f=>f.sc&&(f.from===c.id||f.to===c.id)&&f.st==='accepted'&&!f.r);
const scAssertLineupOpen=c=>{const f=scOwnPending(c);if(f&&!S?.paused&&Date.now()>=f.ko-PRE)throw new Error('Die Aufstellungsfrist für den Supercup ist erreicht.')};
const scLineup=()=>{scAssertLineupOpen(mine());go('squad',{friendly:true})};
function scHTML(c){
  const now=Date.now(),active=hcActiveSupercup(),records=scRecords(),latest=records[0];
  const head=`<div class="hc-comp-hero supercup"><img src="img/history/supercup.webp" alt="Supercup-Trophäe" loading="eager"><div><small>MEISTER GEGEN POKALSIEGER</small><h2>Supercup</h2><b>${active?'Nächster Supercup':latest?'Letzter Sieger: '+esc(clubs[latest.w]?.name||latest.w):'Noch kein Supercup'}</b><span>Ein Spiel · ein Titel</span></div></div><div class="hc-comp-prize-grid"><div><small>SIEGER</small><b>${eur(SC_WIN)}</b></div><div><small>FINALIST</small><b>${eur(SC_LOSE)}</b></div></div>`;
  const team=(id,w)=>`<button class="hc-comp-team${id===w?' winner':''}" onclick="showC('${id}')">${crest(id,36)}<b>${esc(clubs[id]?.name||id)}</b></button>`;
  const pair=(h,a,score,detail='',w=null,onclick='')=>`<div class="hc-knockout-row">${team(h,w)}${onclick?`<button class="hc-knockout-score" onclick="${onclick}"><b>${score}</b><small>${detail}</small></button>`:`<span class="hc-knockout-score"><b>${score}</b><small>${detail}</small></span>`}${team(a,w)}</div>`;
  let h=head;
  if(active){const f=active,r=f.r?.[0],s=r?mstate({ko:f.ko},r):null,own=c&&(c.id===f.from||c.id===f.to),open=!r&&(S?.paused||now<f.ko-PRE);
    const status=S?.paused?'Liga pausiert':s?.st==='live'?'LIVE '+s.min+"′":r?'Anstoß '+hcKickoff(f.ko)+' Uhr':'Anstoß '+hcKickoff(f.ko)+' Uhr';
    h+=`<div class="card hc-comp-round-card"><div class="hc-game-list-heading"><b>${f.scs?'Supercup Saison '+f.scs:'Nächster Supercup'}</b><span>${status}</span></div><div class="mut">${f.double?'Meister und Pokalsieger · gegen Liga-1-Zweiten':'Meister · gegen Pokalsieger'}</div>${pair(f.from,f.to,s&&s.st!=='pre'?s.hg+' : '+s.ag:'– : –',s?.st==='live'?s.min+"′":'Ausstehend',null,r?"showF('"+f.id+"')":'')}<small class="mut">${S?.paused?'Liga pausiert':'Aufstellung bis '+hcKickoff(f.ko-PRE)+' Uhr'}</small>${own&&open?'<button class="pri hc-comp-action" onclick="scLineup()">Aufstellung vorbereiten</button>':''}${own&&!open&&!r?'<div class="mut">Aufstellungsfrist erreicht.</div>':''}${r?`<button class="pri hc-comp-action" onclick="showF('${f.id}')">Spiel ansehen</button>`:''}</div>`;
  }else if(!records.length)h+='<div class="card hc-comp-rule"><b>Noch kein Supercup</b><div class="mut">Der Termin wird nach dem 30. Ligaspieltag festgelegt. Der abrufbare Spielbericht und der Titel erscheinen hier.</div></div>';
  if(records.length)h+=`<div class="card hc-comp-round-card"><b>Supercup-Sieger</b>${records.map(f=>`<div class="hc-sc-history"><div class="hc-game-list-heading"><small>${f.s?'Saison '+f.s:frDT(f.ko)}</small><b>🏆 ${esc(clubs[f.w]?.name||f.w)}</b></div>${pair(f.from,f.to,f.score.join(' : '),f.pen?f.pen.join(':')+' i. E.':'Beendet',f.w,FRS.some(q=>q.id===f.id&&q.r)?"showF('"+f.id+"')":'')}</div>`).join('')}</div>`;
  h+=acc('hc-sc-rules','Modus und Qualifikation','<p class="mut">Liga-1-Meister gegen Pokalsieger. Gewinnt ein Verein beide Titel, spielt er gegen den Liga-1-Zweiten. Bei Gleichstand entscheidet das Elfmeterschießen. Eigene Aufstellung, keine Auswirkungen auf Fitness, EXP, Spielerstatistik oder Ligatabelle.</p>');
  return '<div class="hc-competition-page">'+hcCompetitionNav('supercup')+h+'</div>';
}
