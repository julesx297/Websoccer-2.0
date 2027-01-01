/* Förderleihe: separate simulated partner club matches, actual game XP,
   no fake clubs or statistics are inserted in the real competitions. */
const FLOAN_LIMIT=3,FLOAN_MAX_AGE=23,FLOAN_MIN_SQUAD=14;
// The development partner supplies extra position-calibrated practice. Match EXP remains based on actual minutes and the normal match note.
const FLOAN_MATCH_XP={GK:1.8,DEF:2.6,MID:2.4,FWD:2.4};
const FLOAN_CLUBS=[
  {id:'north',n:'FC Nordhafen',s:60,co:1},
  {id:'oak',n:'SV Eichenwald',s:65,co:1},
  {id:'river',n:'SC Rheintal',s:70,co:1},
  {id:'west',n:'Union Weststadt',s:75,co:1}
];
const floanActive=c=>Array.isArray(c?.mg?.fLoans)?c.mg.fLoans:[];
const floanQueue=c=>Array.isArray(c?.mg?.fQueue)?c.mg.fQueue:[];
const floanAllPlayers=c=>(c?.players||[]).concat(floanActive(c).map(r=>r.p).filter(Boolean));
const clubRosterCount=c=>floanAllPlayers(c).length;
const clubWages=c=>(c?.players||[]).reduce((s,p)=>s+wage(p),0);
const floanPartnerWages=c=>floanActive(c).reduce((s,r)=>s+wage(r.p),0);
const floanPartner=p=>FLOAN_CLUBS.reduce((a,b)=>Math.abs(b.s-(p.s-4))<Math.abs(a.s-(p.s-4))?b:a,FLOAN_CLUBS[0]);
const floanClub=r=>FLOAN_CLUBS.find(q=>q.id===r.partner)||FLOAN_CLUBS[0];
function floanCanStart(c,p,m=c.mg){
  if(!p||p.ln)return 'Spieler nicht verfügbar oder bereits regulär ausgeliehen';
  if(p.a>FLOAN_MAX_AGE)return 'Förderleihe nur bis 23 Jahre';
  if((p.ct??3)<2)return 'Der Vertrag muss über das Saisonende hinaus laufen';
  if(p.ls)return 'Spieler zuerst vom Transfermarkt nehmen';
  if((m?.fLoans||[]).length>=FLOAN_LIMIT)return 'Maximal 3 aktive Förderleihen';
  if(c.players.length<=FLOAN_MIN_SQUAD)return 'Mindestens 14 aktive Spieler müssen im Kader bleiben';
  if(p.p==='GK'&&c.players.filter(q=>q.p==='GK').length<=2)return 'Mindestens zwei Torhüter müssen im Kader bleiben';
  return ''
}
function floanCanQueue(c,p,season){
  if(!p||p.ln)return 'Spieler nicht verfügbar oder bereits regulär ausgeliehen';
  if(p.a>FLOAN_MAX_AGE)return 'Förderleihe nur bis 23 Jahre';
  if((p.ct??3)<3)return 'Für die kommende Saison muss der Vertrag noch mindestens 3 Saisons laufen';
  if(p.ls)return 'Spieler zuerst vom Transfermarkt nehmen';
  if(floanQueue(c).some(q=>q.pid===p.id))return 'Bereits vorgemerkt';
  if(floanQueue(c).filter(q=>q.season===season).length>=FLOAN_LIMIT)return 'Maximal 3 Vormerkungen je Saison';
  return ''
}
const floanNow=st=>st.md===1&&(st.paused||Number(st.nextSim)-Date.now()>PRE);
function floanCleanRefs(c,ids){
  const skip=new Set(ids),filter=o=>Object.fromEntries(Object.entries(o||{}).filter(([,v])=>!skip.has(v)));
  return {lineup:filter(c.lineup),bench:(c.bench||[]).filter(id=>!skip.has(id)),sp:(c.sp||[]).filter(v=>!skip.has(v.o)&&!skip.has(v.i)),
    cap:skip.has(c.cap)?'':c.cap||'',pk:skip.has(c.pk)?'':c.pk||'',fk:skip.has(c.fk)?'':c.fk||'',ck:skip.has(c.ck)?'':c.ck||''}
}
function floanBegin(c,m,p,season){
  const error=floanCanStart(c,p,m);if(error)throw new Error(error);
  ensure(p);const partner=floanPartner(p),q=cp(p);delete q.xs;delete q.xk;delete q.ls;
  m.fLoans=(m.fLoans||[]).concat({p:q,partner:partner.id,season,startS:p.s,startPt:p.pt,startAt:p.at.slice(),startV:p.v,rows:[],last:0,yc:0,sus:0});
  m.fQueue=(m.fQueue||[]).filter(x=>x.pid!==p.id);
  c.players=c.players.filter(x=>x.id!==p.id);
  m.news=([p.n+' sammelt diese Saison Spielpraxis bei '+partner.n+'.',...(m.news||[])]).slice(0,8);
  c._floanMoved=(c._floanMoved||[]).concat(p.id);Object.assign(c,floanCleanRefs(c,[p.id]));
}
async function floanTx(fn){
  return guard(async()=>{const mine0=mine();if(!mine0)return;const ref=db.doc('game/lock'),h=me+':development-loan:'+Date.now()+':'+Math.random().toString(36).slice(2,7),lk=await ref.acquire({holder:h,ttlMs:15000});if(!lk.acquired)throw new Error('Ein Spieltag wird gerade verarbeitet. Bitte erneut versuchen.');
    try{const cRef=db.doc('clubs/'+mine0.id),c=cp((await W(()=>cRef.get())).data()),st=(await W(()=>db.doc('game/state').get())).data();if(!c||!st||c.owner!==me)throw new Error('Verein nicht verfügbar');c.id=mine0.id;devNormalizeClub(c);c.mg=MGD(c);const msg=fn(c,c.mg,st);const patch={players:c.players,mg:c.mg};if(c._floanMoved?.length)Object.assign(patch,floanCleanRefs(c,c._floanMoved));await W(()=>cRef.update(patch));if(msg)toast(msg);closeD()}
    finally{try{await ref.acquire({holder:h,ttlMs:1})}catch(e){console.warn('Förderleihe-Sperre läuft automatisch ab.')}}
  })
}
const floanSend=pid=>floanTx((c,m,st)=>{
  const p=c.players.find(x=>x.id===pid);if(floanNow(st)){floanBegin(c,m,p,st.season);return p.n+' wurde verliehen'}
  const sn=st.season+1,e=floanCanQueue(c,p,sn);if(e)throw new Error(e);m.fQueue=(m.fQueue||[]).concat({pid,season:sn});return p.n+' für Saison '+sn+' vorgemerkt'
});
const floanCancel=pid=>floanTx((c,m)=>{m.fQueue=(m.fQueue||[]).filter(x=>x.pid!==pid);return 'Vormerkung entfernt'});
function floanActivate(c,m,season){
  if(!c.owner){m.fQueue=[];return}const Q=(m.fQueue||[]).slice();for(const q of Q){if(q.season>season)continue;const p=c.players.find(x=>x.id===q.pid),e=floanCanStart(c,p,m);if(!e)floanBegin(c,m,p,season);else{m.fQueue=(m.fQueue||[]).filter(x=>x.pid!==q.pid);m.news=([((p&&p.n)||'Talent')+': Förderleihe nicht gestartet ('+e+').',...(m.news||[])]).slice(0,8)}}
}
const FLOAN_STATS=['gp','gl','as','mn','ys','rs','ij','yc','zn','nt','nn','Gp','Gl','As','Mn','Ys','Rs','Ij','Zn','Nt','Nn','nh','sus'];
function floanFake(role,pos,strength,seed){
  const r=rng(seed),s=cl(Math.round(strength+(r()+r()+r()-1.5)*9),35,90),p={id:'floan-'+seed,n:'Partner-Spieler',p:pos,dp:role,a:24,s,v:val(s,24),dv:DEV_VERSION,pt:s+4,bp:s+4,ft:96,fm:70};p.bd=devSyntheticBirth(p);ensure(p);return p
}
function floanFormation(p){const r=dpOf(p);return ['LM','RM'].includes(r)?'442':r==='OM'?'4231':r==='HS'?'442':'433'}
function floanTeam(loan,day,opponent=false,q=null){
  const club=floanClub(loan),seed=(opponent?'opp-':'partner-')+loan.p.id+'-'+loan.season+(opponent?'-'+day:''),r=rng(seed+'-fixture-'+day),mean=opponent?cl(club.s+(r()-.5)*12,40,85):club.s;
  const c={id:'floan-'+seed,name:opponent?'Entwicklungsliga-Gegner':club.n,formation:q?floanFormation(q):'433',players:[],lineup:{},bench:[],sp:[],owner:'',mg:{co:club.co,dr:1},tk:{},tr:'N'};
  if(q&&dpOf(q)==='HS')c.rl={FWD0:'HS'};
  const slots=slotsOf(c),target=q&&(slots.find(s=>s.role===dpOf(q))||slots.find(s=>s.pos===q.p)),healthy=q&&avail(q);
  const start=healthy&&r()<(q.p==='GK'?.93:cl(.85+(q.s-club.s)*.009,.72,.95));
  slots.forEach((s,i)=>{const p=start&&s.key===target.key?q:floanFake(s.role,s.pos,mean,seed+'-'+s.key);c.players.push(p);c.lineup[s.key]=p.id});
  for(const [role,pos] of [['GK','GK'],['IV','DEF'],['ZM','MID'],['MS','FWD']]){const p=floanFake(role,pos,mean-4,seed+'-bench-'+pos);c.players.push(p);c.bench.push(p.id)}
  if(q){if(!start)c.players.push(q);if(healthy&&!start&&q.p!=='GK'){c.bench.unshift(q.id);if(r()<.8)c.sp.push({m:55+Math.floor(r()*21),o:c.lineup[target.key],i:q.id})}else if(start&&q.p!=='GK'&&r()<.32){const b=c.players.find(p=>c.bench.includes(p.id)&&p.p===q.p);if(b)c.sp.push({m:72+Math.floor(r()*12),o:q.id,i:b.id})}}
  return c
}
function floanSimDay(r,st){
  if(r.season!==st.season||r.last>=st.md)return;
  const p=r.p,partner=floanClub(r),oldPEND=PEND,oldAuto=AUTOF,oldRandom=Math.random;
  Math.random=rng('floan-match-v1-'+p.id+'-'+st.season+'-'+st.md);PEND=[];AUTOF=true;
  try{
    devNormalize(p,st.nextSim);devBirthday(p,st.nextSim);const q=cp(p);delete q.xs;delete q.xk;q.yc=r.yc||0;q.sus=r.sus||0;q.Nn=(r.rows||[]).filter(x=>x.mins>0).length;
    const a=floanTeam(r,st.md,false,q),b=floanTeam(r,st.md,true),isHome=st.md%2===1,h=isHome?a:b,v=isHome?b:a;
    const sm=simMatch(h,v,[rate(h),rate(v)]);if(!sm)throw new Error('Keine Förderleih-Aufstellung');
    const ev=isHome?sm.eh:sm.ea,hg=isHome?sm.hg:sm.ag,ag=isHome?sm.ag:sm.hg,notes=upd(a,ev,hg-ag,'league'),note=notes.find(x=>x[0]===q.id)?.[3]||0;
    const minutes=ev.mins?.[q.id]||0,g=ev.filter(x=>x[1]==='g'&&x[3]===q.id).length,as=ev.filter(x=>x[1]==='g'&&x[5]===q.id).length,y=ev.filter(x=>x[1]==='y'&&x[3]===q.id).length,red=ev.filter(x=>x[1]==='r'&&x[3]===q.id).length,inj=ev.some(x=>x[1]==='i'&&x[3]===q.id);
    // Reha and sanctions use the same timing as the league, but the partner
    // competition's card ban is kept separate from domestic suspensions.
    reha({players:[q],owner:'',mg:{dr:1}});
    for(const z of PEND)if(z.p===q){if(z.i){q.inj=Math.max(q.inj||0,z.i);q.i0=q.inj;q.it=injName(q.inj)}if(z.s)q.sus=Math.max(q.sus||0,z.s)}
    r.yc=q.yc||0;r.sus=q.sus||0;
    const key=st.season+':'+st.md,focus=devFocus(q,q.p==='DEF'?'V':q.p==='FWD'?'A':q.p==='MID'?'S':'T');
    const extraXp=minutes>0?(q.xg||0)*(FLOAN_MATCH_XP[q.p]||1):0;
    q.xg=extraXp+(Number(p.xg)||0);if(!(q.inj>0)&&q.dt!==key){devTrainOnce(q,key,'N',partner.co,focus);q.ft=Math.max(30,(q.ft??100)-1)}
    train(q,null,partner.co,focus);devDecline(q,st.nextSim);
    // External appearances belong only to the report; keep the real player's
    // career/league stats exactly as before this simulated partner match.
    for(const k of FLOAN_STATS){if(k in p)q[k]=p[k];else delete q[k]}delete q.xs;delete q.xk;
    r.p=q;r.rows=(r.rows||[]).concat({md:st.md,s:q.s,pt:q.pt,mins:minutes,note,g,as,y,red,inj:inj?1:0,hg,ag,partnerWage:wage(q)});r.last=st.md;
  }finally{Math.random=oldRandom;PEND=oldPEND;AUTOF=oldAuto}
}
function floanDay(c,st){if(!c.mg?.fLoans?.length)return;for(const r of c.mg.fLoans)floanSimDay(r,st)}
function floanFinish(c,m,season){
  if(!m.fLoans?.length)return;
  const remaining=[];for(const r of m.fLoans){if(r.season>season){remaining.push(r);continue}const p=r.p;delete p.xs;delete p.xk;
    if(!c.players.some(x=>x.id===p.id))c.players.push(p);
    m.fReports=([cp({...r,ended:true}),...(m.fReports||[])]).slice(0,15);
    m.news=([p.n+' kehrt von '+floanClub(r).n+' zurück (Stärke '+r.startS+' → '+p.s+').',...(m.news||[])]).slice(0,8)
  }m.fLoans=remaining
}
function floanTotals(r){const rows=r.rows||[];return rows.reduce((a,x)=>{a.days++;if(x.mins>0){a.gp++;a.mins+=x.mins;a.note+=x.note}for(const k of ['g','as','y','red','inj','partnerWage'])a[k]+=x[k]||0;return a},{days:0,gp:0,mins:0,note:0,g:0,as:0,y:0,red:0,inj:0,partnerWage:0})}
const floanDelta=x=>x>0?'+'+x:String(x);
function floanReport(r){const p=r.p,t=floanTotals(r),delta=p.s-r.startS,gains=(p.at||[]).map((v,i)=>[anF(p)[i],v-(r.startAt?.[i]??v)]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]),hist=[r.startS,...(r.rows||[]).map(x=>x.s)];
 const metric=(label,v)=>`<div><small>${label}</small><b>${v}</b></div>`;
 return `<section class="card hc-fl-report" data-floan-report="${esc(p.id)}"><div class="hc-fl-report-head"><span class="hc-fl-photo">${face(p,66)}</span><div><small>${r.ended?'SAISONABSCHLUSS':'LAUFENDE FÖRDERLEIHE'} · SAISON ${r.season}</small><b>${esc(p.n)}</b><span>${PX(p)} · ${p.a} J. · ${esc(floanClub(r).n)}</span></div><span class="hc-fl-status">${r.ended?'Zurück':t.days+' / '+NMD+' ST'}</span></div>
 <div class="hc-fl-ratings"><div><small>Ausgangsstärke</small><b>${r.startS}</b></div><span>→</span><div><small>Aktuelle Stärke</small><b>${p.s} <em class="${delta<0?'negative':''}">${floanDelta(delta)}</em></b></div><div><small>Potenzial</small><b>${p.pt}</b></div></div>
 ${hist.length>1?`<div class="hc-fl-curve"><small>STÄRKEVERLAUF</small>${curve(hist,'#29efd1',v=>v)}</div>`:''}
 <div class="hc-fl-metrics">${metric('Einsätze',t.gp+' / '+NMD)}${metric('Minuten',t.mins.toLocaleString('de-DE'))}${metric('Ø Note',t.gp?(t.note/t.gp).toFixed(2).replace('.',','):'–')}${metric('Tore',t.g)}${metric('Vorlagen',t.as)}${metric('Gelb / Rot',t.y+' / '+t.red)}</div>
 <div class="hc-fl-gains"><b>Attributentwicklung</b>${gains.length?gains.map(([n,d])=>`<div><span>${esc(n)}</span><strong class="${d<0?'negative':''}">${floanDelta(d)}</strong></div>`).join(''):'<p class="mut">Noch keine Attributänderung.</p>'}</div>
 <small class="mut">Verletzungen: ${t.inj} · Spielstatistiken ausschließlich aus der Entwicklungsliga.</small>
 ${t.partnerWage?`<div class="mut" style="font-size:12px;margin-top:6px">Übernommenes Gehalt durch Partner: <b>${eur(t.partnerWage)}</b></div>`:''}
 ${!r.ended?`<button class="ghost" style="width:100%;margin-top:8px" onclick="showP('${p.id}')">Spielerprofil</button>`:''}
 ${r.rows?.length?`<details class="hc-fl-games"><summary>Einzelne Spieltage (${t.days})</summary>${r.rows.map(x=>`<div><span>ST ${x.md} · ${x.hg}:${x.ag}</span><span>${x.mins} Min. · ${x.note?x.note.toFixed(1):'–'}</span><span>Stärke ${x.s}</span></div>`).join('')}</details>`:''}</section>`
}
function floanDlg(pid){const c=mine(),p=c?.players.find(x=>x.id===pid);if(!p)return;const now=floanNow(S),sn=S.season+(now?0:1),e=now?floanCanStart(c,p):floanCanQueue(c,p,sn),partner=floanPartner(p);dlg(`<div class="card"><b>${esc(p.n)} · Förderleihe</b><div class="mut" style="margin:8px 0">Partner: ${esc(partner.n)} · Saison ${sn} · 30 Spieltage. Der Partnerverein übernimmt das komplette Gehalt. Keine Leihgebühr. ${now?'Der Spieler verlässt den aktiven Kader sofort.':'Bis Saisonende bleibt der Spieler im Kader. Die Leihe startet automatisch zur neuen Saison, wenn die Voraussetzungen erfüllt sind.'}</div>${e?`<div class="mut">${esc(e)}</div>`:`<button class="pri" style="width:100%" onclick="floanSend('${p.id}')">${now?'Förderleihe bestätigen':'Für nächste Saison vormerken'}</button>`}<button class="ghost" style="width:100%;margin-top:8px" onclick="closeD()">Abbrechen</button></div>`)}
function floanHTML(c,m){const active=m.fLoans||[],queue=m.fQueue||[],archive=m.fReports||[],now=floanNow(S),sn=S.season+(now?0:1);const ps=c.players.filter(p=>p.a<=FLOAN_MAX_AGE&&!p.ln&&!queue.some(q=>q.pid===p.id)).sort((a,b)=>b.pt-a.pt||b.s-a.s);
 return hcPageSignal('training','ENTWICKLUNGSLIGA','Förderleihe',[['Aktiv',active.length+' / '+FLOAN_LIMIT],['Vorgemerkt',queue.length],['Berichte',archive.length]],'img/facilities/co.webp','Spielpraxis bei Partnervereinen')+
 `<div class="card hc-fl-intro"><b>Spielpraxis außerhalb der Liga</b><p class="mut">Maximal drei Talente bis 23 Jahre. Jeweils eine komplette Saison. Der Partnerverein übernimmt das Gehalt vollständig. Spielpraxis bringt zusätzliche Entwicklungs-EXP, begrenzt durch das Potenzial. Die Spieler belegen weiter einen Kaderplatz.</p><small>${now?'Die aktuelle Saison ist noch nicht gestartet.':'Jetzt für Saison '+sn+' vormerken.'}</small></div>`+
 (active.length?active.map(floanReport).join(''):'<div class="card mut">Keine laufenden Förderleihen.</div>')+
 (queue.length?`<div class="card"><b>Vorgemerkt</b>${queue.map(q=>{const p=c.players.find(x=>x.id===q.pid);return`<div class="hc-fl-row"><span><b>${esc(p?.n||'Nicht mehr im Kader')}</b><small>Saison ${q.season}</small></span><button class="ghost" onclick="floanCancel('${q.pid}')">Entfernen</button></div>`}).join('')}</div>`:'')+
 `<div class="card"><b>${now?'Talent verleihen':'Talent vormerken'}</b><div class="mut" style="font-size:12px;margin:6px 0">Partnerverein wird passend zur Stärke ausgewählt. Rückkehr zum Saisonende.</div>${ps.length?ps.map(p=>{const e=now?floanCanStart(c,p,m):floanCanQueue(c,p,sn);return`<div class="hc-fl-row"><span class="av ${p.p}">${face(p,35)}</span><span><b>${esc(p.n)}</b><small>${p.a} J. · ${PX(p)} · ${p.s} / ${p.pt}</small></span><button class="ghost" ${e?'disabled title="'+esc(e)+'"':''} onclick="floanDlg('${p.id}')">${now?'Verleihen':'Vormerken'}</button></div>`}).join(''):'<p class="mut">Keine geeigneten Spieler im Kader.</p>'}</div>`+
 (archive.length?`<div class="hc-heading"><span>${hcI('file')} Abgeschlossene Förderleihen</span></div>`+archive.map(r=>`<details class="hc-fl-archive"><summary>${esc(r.p.n)} · Saison ${r.season} · Stärke ${r.startS} → ${r.p.s}</summary>${floanReport(r)}</details>`).join(''):'')
}
