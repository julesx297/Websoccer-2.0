/* Club philosophy and optional training camp. No new season days are inserted. */
const HC_IDENTITY={
  balanced:{n:'Ausgeglichen',icon:'pitch',tag:'Flexibel',plus:'Keine Vorgaben',minus:'Keine Spezialboni'},
  youth:{n:'Talentschmiede',icon:'people',tag:'Nachwuchs fördern',plus:'+20 % Trainings-EXP und +10 % Spiel-EXP bis 21 Jahre',minus:'−8 % Trainings-EXP ab 27 Jahren'},
  performance:{n:'Leistungsverein',icon:'trophy',tag:'Spielpraxis zählt',plus:'+12 % Spiel-EXP in Liga und Pokal · +1 Fitness nach Pflichtspielen',minus:'−10 % Trainings-EXP ohne Einsatz am letzten Ligaspieltag'},
  economy:{n:'Wirtschaftsverein',icon:'cash',tag:'Finanzielle Stabilität',plus:'+10 % Merchandise-Einnahmen · −5 % Stadion- und Umfeldunterhalt',minus:'−8 % Trainings-EXP'}
};
const HC_CAMPS={
  local:{n:'Heimatcamp',place:'Vereinsgelände',fee:0,xp:40,days:2,form:2},
  alps:{n:'Alpencamp',place:'Österreich',fee:350000,xp:100,days:4,form:4,recovery:2},
  coast:{n:'Küstencamp',place:'Spanien',fee:750000,xp:180,days:6,form:6}
};
// The identity is earned, never selected. A rolling 12-match window carries
// across season boundaries. Three consecutive qualifying evaluations prevent
// switching after one big win, signing or profitable home game.
const HC_DNA_WINDOW=12,HC_DNA_MIN=8,HC_DNA_CONFIRM=3,HC_DNA_THRESHOLD=70,HC_DNA_LEAD=8;
const HC_DNA_KEYS=['youth','performance','economy'];
const hcIdentityKey=m=>HC_DNA_KEYS.includes(m?.dna?.key)?m.dna.key:'balanced';
function hcDNAStats(rows){
  const r=(rows||[]).slice(-HC_DNA_WINDOW),n=r.length,avg=k=>n?r.reduce((s,x)=>s+(Number(x[k])||0),0)/n:0,sum=k=>r.reduce((s,x)=>s+(Number(x[k])||0),0);
  const youth=avg('youthMins')/990,loans=avg('loanMins'),points=avg('points'),mins=sum('mins'),note=mins?sum('noteMins')/mins:0,income=sum('income'),expense=sum('expense'),margin=income?(income-expense)/income:0,wage=income?sum('wage')/income:1,reserve=avg('reserve');
  const scores=n?{
    youth:Math.round(85*cl(youth/.4,0,1)+15*cl(loans/180,0,1)),
    performance:Math.round(45*cl(points/3,0,1)+45*cl((note-6.25)/1.1,0,1)+10*cl(avg('mins')/990,0,1)),
    economy:Math.round(55*cl(margin/.4,0,1)+30*cl(reserve/5,0,1)+15*cl((.6-wage)/.3,0,1))
  }:{youth:0,performance:0,economy:0};
  return {n,scores,youth,loans,points,note,margin,wage,reserve};
}
function hcDNAMatch(ev,notes,point){
  const ns=new Map((notes||[]).map(x=>[x[0],x[3]]));let mins=0,youthMins=0,noteMins=0;const played=[];
  for(const p of ev?.played||[]){const m=cl(Number(ev.mins?.[p.id]??90)||0,0,90);mins+=m;if(m>0)played.push(p.id);if(p.a<=21)youthMins+=m;noteMins+=m*(Number(ns.get(p.id))||0)}
  return {mins,youthMins,noteMins,points:point,played};
}
function hcDNADay(c,st,facts){
  if(!facts||!c.mg)return;
  const m=c.mg,d=m.dna&&Array.isArray(m.dna.rows)?m.dna:{key:'balanced',rows:[],candidate:null,streak:0},last=d.rows.at(-1);
  if(last&&(last.season>st.season||last.season===st.season&&last.md>=st.md))return;
  const expense=Math.max(0,c.fin?.[1]||0),income=Math.max(0,c.fin?.[0]||0),loanMins=floanActive(c).reduce((s,r)=>s+(r.p.a<=21&&r.last===st.md&&r.season===st.season?(r.rows.at(-1)?.mins||0):0),0);
  const row={...facts,season:st.season,md:st.md,visibleAt:Number(st.nextSim||0)+LIVE,loanMins,expense,income,wage:Math.max(0,c.fx?.wage||0),reserve:cl(Math.max(0,c.budget)/Math.max(1e6,expense),0,5)};
  d.rows=d.rows.concat(row).slice(-(HC_DNA_WINDOW+1));
  const {n,scores}=hcDNAStats(d.rows),key=hcIdentityKey({dna:d}),rank=HC_DNA_KEYS.slice().sort((a,b)=>scores[b]-scores[a]),top=rank[0],lead=scores[top]-scores[rank[1]];
  // A strong clear leader can replace the current identity. Without one,
  // retain a well-supported identity; only a sustained fading score returns to neutral.
  const target=n<HC_DNA_MIN?key:scores[top]>=HC_DNA_THRESHOLD&&lead>=HC_DNA_LEAD?top:key!=='balanced'&&scores[key]>=55?key:'balanced';
  if(target===key){d.candidate=null;d.streak=0}
  else{d.streak=d.candidate===target?(d.streak||0)+1:1;d.candidate=target;if(d.streak>=HC_DNA_CONFIRM){d.key=target;d.candidate=null;d.streak=0}}
  // Persist the decision on each finished match row so pending pre-sims do
  // not reveal the next match's sporting outcome in the public profile.
  row.key=hcIdentityKey({dna:d});row.candidate=d.candidate;row.streak=d.streak;m.dna=d;
}
function hcDNAView(m,now=Date.now()){
  const rows=(m?.dna?.rows||[]).filter(r=>!r.visibleAt||r.visibleAt<=now),last=rows.at(-1),key=HC_DNA_KEYS.includes(last?.key)?last.key:'balanced';
  return {...hcDNAStats(rows),key,last};
}
const hcVisibleIdentityKey=(m,now=Date.now())=>{const rows=m?.dna?.rows||[];for(let i=rows.length-1;i>=0;i--){const r=rows[i];if(!r.visibleAt||r.visibleAt<=now)return HC_DNA_KEYS.includes(r.key)?r.key:'balanced'}return 'balanced'};
const hcIdentity=m=>HC_IDENTITY[hcVisibleIdentityKey(m)];
const hcLastPlayed=m=>{const rows=m?.dna?.rows||[];for(let i=rows.length-1;i>=0;i--)if((!rows[i].visibleAt||rows[i].visibleAt<=Date.now())&&Array.isArray(rows[i].played))return rows[i].played;return null};
const hcIdentityTraining=(m,p)=>{const k=hcVisibleIdentityKey(m);if(k==='youth')return p.a<=21?1.2:p.a>=27?.92:1;if(k==='performance'){const played=hcLastPlayed(m);return played&&!played.includes(p.id)?.9:1}return k==='economy'?.92:1};
const hcIdentityMatch=(m,p,kind='league')=>{if(kind!=='league'&&kind!=='cup')return 1;const k=hcVisibleIdentityKey(m);return k==='performance'?1.12:k==='youth'&&p?.a<=21?1.1:1};
const hcIdentityMerch=m=>hcVisibleIdentityKey(m)==='economy'?1.1:1;
const hcIdentityUpkeep=m=>hcVisibleIdentityKey(m)==='economy'?.95:1;
const hcIdentityRecovery=(c,p,kind)=>{if(kind!=='league'&&kind!=='cup')return 0;let n=hcVisibleIdentityKey(c.mg)==='performance'?1:0;const r=c.mg?.campReport;if(kind==='league'&&r?.key==='alps'&&r?.recovery===2&&r.season===CURS&&CURMD>=1&&CURMD<=3&&r.rows?.some(x=>x.id===p.id))n+=2;return n};
const HC_PREP_DAY=86400000;
function hcPrepSchedule(season,start=Date.now()){
  const prep={season,start,bookUntil:start+HC_PREP_DAY,end:start+7*HC_PREP_DAY};
  return {prep,nextSim:nextKO(prep.end+PRE-1)};
}
const hcPrepPeriod=st=>st?.md===1&&st?.prep?.season===st.season&&Number.isFinite(st.prep.start)&&Number.isFinite(st.prep.end)&&st.prep.end>st.prep.start?st.prep:null;
const hcPrepOpen=(st,now=Date.now())=>{const p=hcPrepPeriod(st);return !!p&&now>=p.start&&now<p.bookUntil};
const hcPrepActive=(st,now=Date.now())=>{const p=hcPrepPeriod(st);return !!p&&now>=p.start&&now<p.end};
const hcCampDone=(m,st)=>m?.campReport?.season===st?.season;
const hcCampPlan=(m,st)=>m?.campPlan?.season===st?.season?m.campPlan:null;
const hcPrepDate=t=>new Date(t).toLocaleString('de-DE',{timeZone:'Europe/Berlin',weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
function hcBookCamp(c,m,st,key,focus,now=Date.now()){
  if(!hcPrepOpen(st,now))throw new Error('Das Trainingslager ist nur am ersten Vorbereitungstag buchbar');
  if(hcCampDone(m,st)||hcCampPlan(m,st))throw new Error('In dieser Saison wurde bereits ein Trainingslager gebucht');
  if(!Object.hasOwn(HC_CAMPS,key)||!Object.hasOwn(TF,focus))throw new Error('Ungültiges Trainingslager');
  const camp=HC_CAMPS[key];if(camp.fee&&c.budget<camp.fee)throw new Error('Nicht genug Kontostand');
  const pids=c.players.map(p=>p.id);if(!pids.length||!c.players.some(p=>!(p.inj>0)))throw new Error('Keine gesunden Spieler im Kader');
  const start=st.prep.bookUntil,end=start+camp.days*HC_PREP_DAY;
  if(end>st.prep.end)throw new Error('Das Lager passt nicht in die Vorbereitung');
  c.budget-=camp.fee;m.campPlan={season:st.season,key,focus,fee:camp.fee,start,end,pids,booked:now};
  m.news=([camp.n+' gebucht. Start '+hcPrepDate(start)+', Abschluss '+hcPrepDate(end)+'.',...(m.news||[])]).slice(0,8);
  return 'Trainingslager '+camp.n;
}
function hcCompleteCamp(c,m,st,now=Date.now()){
  const plan=hcCampPlan(m,st);if(!plan||hcCampDone(m,st)||now<plan.end)return false;
  const camp=HC_CAMPS[plan.key];if(!camp||!Object.hasOwn(TF,plan.focus))throw new Error('Ungültiges gebuchtes Trainingslager');
  const rows=[],ids=new Set(plan.pids||[]),healthy=c.players.filter(p=>ids.has(p.id)&&!(p.inj>0));
  for(const p of healthy){ensure(p);const before=p.s,oldXP=Number(p.xp)||0,oldLv=p.lv||1,oldFm=p.fm??70;
    const gains=devGrant(p,camp.xp*hcIdentityTraining(m,p),eLv(m,'co'),devFocus(p,plan.focus),rng('camp-v2:'+c.id+':'+st.season+':'+p.id));
    p.fm=cl(oldFm+camp.form,0,100);rows.push({id:p.id,n:p.n,before,after:p.s,attrs:gains.length,xp:Math.round(Math.max(0,(p.xp||0)-oldXP+100*((p.lv||1)-oldLv))),form:p.fm-oldFm});
  }
  m.campReport={season:st.season,key:plan.key,focus:plan.focus,fee:plan.fee,start:plan.start,end:plan.end,recovery:camp.recovery||0,rows,skipped:Math.max(0,ids.size-healthy.length)};m.campPlan=null;
  m.news=([camp.n+' abgeschlossen: '+rows.length+' Spieler, '+rows.reduce((s,p)=>s+p.attrs,0)+' Attributsteigerungen.',...(m.news||[])]).slice(0,8);return true;
}
let hcCampBusy=false;
async function maybeCamp(){
  if(hcCampBusy||!db||!S||S.md!==1||!Object.values(clubs).some(c=>{const p=hcCampPlan(c.mg,S);return p&&Date.now()>=p.end&&!hcCampDone(c.mg,S)}))return;
  hcCampBusy=true;const ref=db.doc('game/lock'),h=me+':camp:'+Date.now()+':'+Math.random().toString(36).slice(2,7);let acquired=false;
  try{const lk=await ref.acquire({holder:h,ttlMs:30000});if(!lk.acquired)return;acquired=true;const st=(await db.doc('game/state').get()).data();if(!st||st.md!==1)return;
    for(const id of IDS){const cached=clubs[id],p=hcCampPlan(cached?.mg,st);if(!p||Date.now()<p.end)continue;const cr=db.doc('clubs/'+id),c=cp((await cr.get()).data());if(!c)continue;c.id=id;devNormalizeClub(c);c.mg=MGD(c);if(hcCompleteCamp(c,c.mg,st))await cr.update({mg:c.mg,players:c.players})}
  }catch(e){console.error('Trainingslager',e)}finally{if(acquired)try{await ref.acquire({holder:h,ttlMs:1})}catch(e){}hcCampBusy=false}
}
// Enforce the agreed preparation week even if a stale client requests an early kickoff.
const hcPrepEarliest=st=>{const p=hcPrepPeriod(st);return p?p.end+PRE:0};
const hcPrepFriendlyWindow=(st,ko)=>{const p=hcPrepPeriod(st);return !!p&&ko>=p.start&&ko<Math.min(p.end,st.nextSim-PRE)};
function hcPrepFriendlyCount(list,st,id,exclude=null){return list.filter(f=>f.id!==exclude&&!f.sc&&hcPrepFriendlyWindow(st,f.ko)&&(f.from===id||f.to===id)&&(['accepted','played'].includes(f.st)||f.st==='open'&&f.from===id)).length}
async function hcPrepFriendlyTx(ko,ids,exclude,fn){
  if(!hcPrepFriendlyWindow(S,ko))return fn();
  const ref=db.doc('game/flock'),h=me+':prep-friendly:'+Date.now()+':'+Math.random().toString(36).slice(2,7),lk=await ref.acquire({holder:h,ttlMs:15000});if(!lk.acquired)throw new Error('Bitte gleich erneut versuchen');
  try{const st=(await db.doc('game/state').get()).data(),list=(await db.collection('friendlies').get()).docs.map(d=>({...d.data(),id:d.id}));if(hcPrepFriendlyWindow(st,ko)&&ids.some(id=>hcPrepFriendlyCount(list,st,id,exclude)>=2))throw new Error('Maximal zwei Testspiele während der Saisonvorbereitung');return await fn()}
  finally{try{await ref.acquire({holder:h,ttlMs:1})}catch(e){}}
}
async function hcPrepTx(fn){
  return guard(async()=>{
    const own=mine();if(!own)return;const ref=db.doc('game/lock'),h=me+':preseason:'+Date.now()+':'+Math.random().toString(36).slice(2,7);
    const lk=await ref.acquire({holder:h,ttlMs:15000});if(!lk.acquired)throw new Error('Ein Spieltag wird gerade verarbeitet. Bitte erneut versuchen.');
    try{
      const cRef=db.doc('clubs/'+own.id),c=cp((await W(()=>cRef.get())).data()),st=(await W(()=>db.doc('game/state').get())).data(),draft=(await W(()=>db.doc('draft/state').get())).data();
      if(!c||!st||c.owner!==me||['lobby','running'].includes(draft?.status))throw new Error('Saisonvorbereitung erst nach dem Draft möglich');
      c.id=own.id;devNormalizeClub(c);c.mg=MGD(c);const b=c.budget,msg=fn(c,c.mg,st);
      if(c.budget!==b)lgAdd(c,msg,c.budget-b);
      await W(()=>cRef.update({mg:c.mg,players:c.players,budget:c.budget,led:c.led||[]}));
      closeD();if(msg)toast(msg);
    }finally{try{await ref.acquire({holder:h,ttlMs:1})}catch(e){console.warn('Sperre läuft automatisch ab.')}}
  });
}
let hcCampFocus='K';
function hcCampFocusSet(k){if(Object.hasOwn(TF,k)){hcCampFocus=k;render()}}
const hcCampSelect=key=>hcPrepTx((c,m,st)=>hcBookCamp(c,m,st,key,hcCampFocus));
function hcCampConfirm(key){
  const v=HC_CAMPS[key];if(!v)return;
  dlg('<div class="card"><b>'+esc(v.n)+' buchen?</b><p>'+esc(TF[hcCampFocus][0])+' · '+v.days+' reale Vorbereitungstage · '+eur(v.fee)+'</p><p class="mut">Einmal pro Saison, gesunde aktive Spieler nehmen teil. Das Lager startet nach der Buchungsfrist und wird nach Ablauf automatisch ausgewertet.</p><div class="row"><button onclick="closeD()">Abbrechen</button><button class="pri" onclick="hcCampSelect(\''+key+'\')">Buchen</button></div></div>');
}
function hcIdentityHTML(c,m){
  const d=hcDNAView(m),chosen=d.key,percent=v=>Math.round(v*100)+' %',num=v=>v.toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1}), detail={
    youth:d.n?percent(d.youth)+' U21-Spielzeit · Ø '+Math.round(d.loans)+' Förderleih-Minuten':'Einsätze junger Spieler und Spielpraxis in Förderleihen',
    performance:d.n?num(d.points)+' Punkte/Spiel · Ø Note '+num(d.note):'Punkte, Spielnoten und vollständige Spielzeit',
    economy:d.n?percent(d.margin)+' Überschussquote · '+percent(d.wage)+' Gehaltsquote · '+(d.reserve>=5?'5+':num(d.reserve))+' Spieltage Reserve':'Operative Erträge, Gehälter und finanzieller Puffer'
  };
  return hcPageSignal('trophy','VEREINS-DNA',HC_IDENTITY[chosen].n,[['Ausgewertete Spieltage',d.n+' / '+HC_DNA_WINDOW],['Status',d.n<HC_DNA_MIN?'Entwickelt sich':'Aktiv']],'',d.last?'Entwickelt sich automatisch durch deine Entscheidungen':'Deine ersten Ligaeinsätze formen die Identität')+
    '<section class="card hc-prep-option hc-prep-selected"><div class="hc-prep-title">'+hcI(HC_IDENTITY[chosen].icon)+'<div><small>Aktuelle Identität</small><b>'+esc(HC_IDENTITY[chosen].n)+'</b></div></div><div class="hc-prep-effect hc-prep-positive">'+esc(HC_IDENTITY[chosen].plus)+'</div><div class="hc-prep-effect mut">'+esc(HC_IDENTITY[chosen].minus)+'</div></section>'+
    '<section class="clean-section" style="margin-top:12px"><h2>Entwicklung der Ausrichtung</h2><div class="hc-prep-grid">'+HC_DNA_KEYS.map(k=>{const v=HC_IDENTITY[k],score=d.scores[k];return '<section class="card hc-prep-option"><div class="hc-prep-title">'+hcI(v.icon)+'<div><small>'+esc(v.tag)+'</small><b>'+esc(v.n)+'</b></div><span class="hc-prep-pill">'+score+' / 100</span></div><div class="hc-dna-meter" role="progressbar" aria-label="'+esc(v.n)+'" aria-valuenow="'+score+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+score+'%"></i></div><div class="hc-prep-effect">'+esc(detail[k])+'</div><div class="hc-prep-effect hc-prep-positive">'+esc(v.plus)+'</div><div class="hc-prep-effect mut">'+esc(v.minus)+'</div></section>'}).join('')+'</div></section>'+
    '<p class="mut">Ausgewertet werden die letzten 12 Ligaspieltage, auch über Saisonwechsel hinweg. Eine neue Richtung muss mindestens 70 Punkte und 8 Punkte Vorsprung erreichen und an drei aufeinanderfolgenden Auswertungen dominieren. Frühestens nach 10 Spieltagen kann die erste Identität entstehen. Eine bestehende Identität bleibt bei mindestens 55 Punkten erhalten, bis eine andere Richtung dauerhaft dominiert. Fällt sie länger darunter, wird der Verein wieder ausgeglichen.</p>';
}
function hcCampReportHTML(report){
  if(!report||!HC_CAMPS[report.key])return '';
  const rows=report.rows||[],camp=HC_CAMPS[report.key],attrs=rows.reduce((s,p)=>s+p.attrs,0),strength=rows.reduce((s,p)=>s+p.after-p.before,0);
  return hcPageSignal('training','TRAININGSLAGER · BERICHT',camp.n,[['Teilnehmer',rows.length],['Attribute','+'+attrs],['Stärkepunkte','+'+strength]],'img/facilities/co.webp','Saison '+report.season+' · '+(TF[report.focus]?.[0]||'Training')+' · '+eur(report.fee)+(report.recovery?' · +2 Fitness an ST 1–3':'')+(report.skipped?' · '+report.skipped+' verletzt/ausgesetzt':''))+
    '<section class="clean-section"><h2>Entwicklung je Spieler</h2><div class="clean-list">'+rows.slice().sort((a,b)=>(b.after-b.before)-(a.after-a.before)||b.attrs-a.attrs||b.xp-a.xp).map(p=>'<div class="hc-prep-report-row"><div><b>'+esc(p.n)+'</b><small>'+p.xp+' EXP · +'+p.attrs+' Attribute · Form +'+p.form+'</small></div><strong>'+p.before+' → '+p.after+'</strong></div>').join('')+'</div></section>';
}
function hcPrepHTML(c,m){
  const period=hcPrepPeriod(S),open=hcPrepOpen(S),done=hcCampDone(m,S),report=m.campReport,plan=hcCampPlan(m,S),now=Date.now(),status=done?'Lager absolviert':plan?(now<plan.start?'Lager gebucht':now<plan.end?'Trainingslager läuft':'Auswertung ausstehend'):open?'Buchung offen':period&&now<period.start?'Beginnt nach Abpfiff':hcPrepActive(S)?'Vorbereitung läuft':S.md===1?'Kein Lager gebucht':'Saison läuft';
  let h=hcPageSignal('training','SAISON '+S.season,'Saisonvorbereitung',[['Status',status],[S.md===1?'Saisonstart':'Nächster Spieltag',S.nextSim<8e15?hcPrepDate(S.nextSim):'Offen']],'img/facilities/co.webp',period?'7 reale Tage · bis '+hcPrepDate(period.end):'Die Vorbereitungswoche beginnt nach dem Draft oder Saisonwechsel');
  if(period&&now<period.end)h+=hcPageSignal('calendar','ZEITPLAN','Vorbereitungswoche',[['Buchen bis',hcPrepDate(period.bookUntil)],['Woche endet',hcPrepDate(period.end)],['Aufstellung bis',hcPrepDate(S.nextSim-PRE)]]);
  const tests=period?hcPrepFriendlyCount(FRS,S,c.id):0;
  h+=cleanList('Vorbereitung',[
    cleanRow('mgr:identity','Vereinsidentität',hcIdentity(m).n,'trophy'),
    cleanRow('mgr:goals','Saisonziele',m.gls===S.season?'Ziele festgelegt':'Ziele und Prämien festlegen','trophy'),
    cleanRow('mgr:ct','Verträge',c.players.filter(p=>ctOf(p)<=1).length+' auslaufend','file'),
    cleanRow('fr','Testspiele',period?tests+' / 2 vereinbart oder angefragt':'Freundschaftsspiele vereinbaren','calendar'),
    cleanRow('squad','Aufstellung',effLineup(c).filter(x=>x.p).length+' / 11 Plätze belegt','pitch')
  ]);
  if(plan){const v=HC_CAMPS[plan.key],progress=Math.round(cl((now-plan.start)/Math.max(1,plan.end-plan.start),0,1)*100);h+='<section class="card hc-prep-option hc-prep-selected"><div class="hc-prep-title">'+hcI('training')+'<div><small>'+esc(status)+'</small><b>'+esc(v.n)+'</b></div><span class="hc-prep-pill">'+progress+' %</span></div><div class="hc-dna-meter"><i style="width:'+progress+'%"></i></div><div class="hc-prep-effect">'+esc(TF[plan.focus][0])+' · '+eur(plan.fee)+' bezahlt</div><div class="mut">Beginn '+hcPrepDate(plan.start)+' · Ende '+hcPrepDate(plan.end)+'<br>'+plan.pids.length+' vorgemerkte Spieler. Nur gesunde Spieler, die noch im Kader sind, nehmen teil.</div></section>'}
  if(open&&!done&&!plan){
    h+='<section class="clean-section"><h2>Trainingsschwerpunkt</h2><div class="hc-prep-focus">'+Object.entries(TF).map(([k,f])=>'<button class="'+(k===hcCampFocus?'on':'')+'" onclick="hcCampFocusSet(\''+k+'\')">'+esc(f[0])+'</button>').join('')+'</div></section><section class="clean-section"><h2>Trainingslager wählen</h2><div class="hc-prep-grid">'+Object.entries(HC_CAMPS).map(([k,v])=>'<section class="card hc-prep-option"><div class="hc-prep-title">'+hcI('training')+'<div><small>'+esc(v.place)+'</small><b>'+esc(v.n)+'</b></div><span class="hc-prep-pill">'+(v.fee?eur(v.fee):'Kostenlos')+'</span></div><div class="hc-prep-effect">'+v.days+' reale Tage · '+v.xp+' Basis-EXP je gesundem Spieler</div><div class="hc-prep-effect hc-prep-positive">Form bis +'+v.form+(v.recovery?' · +2 Fitness an ST 1–3':'')+'</div><button class="pri" '+(v.fee&&c.budget<v.fee?'disabled':'')+' onclick="hcCampConfirm(\''+k+'\')">Lager buchen</button></section>').join('')+'</div><p class="mut">Die Entwicklung hängt von Alter, Trainer, Vereinsidentität und freiem Potenzial ab. Kein automatischer Stärkegewinn.</p></section>';
  }
  if(report)h+=hcCampReportHTML(report);
  if(!open&&!plan&&!done)h+=hcEmptyState('calendar',period&&now<period.start?'Vorbereitung beginnt nach Abpfiff':period?'Buchungsfrist abgelaufen':'Keine offene Vorbereitung',period&&now<period.start?'Buchung ab '+hcPrepDate(period.start):period?'Du kannst die restliche Vorbereitungszeit für Kader, Ziele und Testspiele nutzen.':'Bei der nächsten Vorbereitungswoche kannst du ein Lager buchen.');
  return h;
}
