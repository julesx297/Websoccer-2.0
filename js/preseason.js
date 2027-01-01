/* Club philosophy and optional training camp. No new season days are inserted. */
const HC_IDENTITY={
  balanced:{n:'Ausgeglichen',icon:'pitch',tag:'Flexibel',plus:'Keine Vorgaben',minus:'Keine Spezialboni'},
  youth:{n:'Talentschmiede',icon:'people',tag:'Nachwuchs fördern',plus:'+20 % Trainings-EXP bis einschließlich 21 Jahre',minus:'−5 % Trainings-EXP ab 22 Jahren'},
  performance:{n:'Leistungsverein',icon:'trophy',tag:'Spielpraxis zählt',plus:'+12 % Spiel-EXP in der Liga',minus:'−10 % Trainings-EXP'},
  economy:{n:'Wirtschaftsverein',icon:'cash',tag:'Finanzielle Stabilität',plus:'+10 % Merchandise-Einnahmen',minus:'−8 % Trainings-EXP'}
};
const HC_CAMPS={
  local:{n:'Heimatcamp',place:'Vereinsgelände',fee:0,xp:40,days:2,form:2},
  alps:{n:'Alpencamp',place:'Österreich',fee:350000,xp:100,days:4,form:4},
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
  const ns=new Map((notes||[]).map(x=>[x[0],x[3]]));let mins=0,youthMins=0,noteMins=0;
  for(const p of ev?.played||[]){const m=cl(Number(ev.mins?.[p.id]??90)||0,0,90);mins+=m;if(p.a<=21)youthMins+=m;noteMins+=m*(Number(ns.get(p.id))||0)}
  return {mins,youthMins,noteMins,points:point};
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
const hcIdentityTraining=(m,p)=>({youth:p.a<=21?1.2:.95,performance:.9,economy:.92})[hcVisibleIdentityKey(m)]??1;
const hcIdentityMatch=m=>hcVisibleIdentityKey(m)==='performance'?1.12:1;
const hcIdentityMerch=m=>hcVisibleIdentityKey(m)==='economy'?1.1:1;
const hcPrepOpen=st=>!!st&&st.md===1&&(st.paused||Number(st.nextSim)-Date.now()>PRE);
const hcCampDone=(m,st)=>m?.campReport?.season===st?.season;
function hcBookCamp(c,m,st,key,focus){
  if(!hcPrepOpen(st))throw new Error('Das Trainingslager ist nur vor Spieltag 1 möglich');
  if(hcCampDone(m,st))throw new Error('In dieser Saison wurde bereits ein Trainingslager absolviert');
  if(!Object.hasOwn(HC_CAMPS,key)||!Object.hasOwn(TF,focus))throw new Error('Ungültiges Trainingslager');
  const camp=HC_CAMPS[key];if(camp.fee&&c.budget<camp.fee)throw new Error('Nicht genug Kontostand');
  const healthy=c.players.filter(p=>!(p.inj>0));if(!healthy.length)throw new Error('Keine gesunden Spieler im Kader');
  const rows=[];for(const p of healthy){
    ensure(p);const before=p.s,oldXP=Number(p.xp)||0,oldLv=p.lv||1,oldFm=p.fm??70;
    // Genuine development with age, potential gap and coach modifiers. The
    // normal training and season counters are not consumed or inflated.
    const gains=devGrant(p,camp.xp*hcIdentityTraining(m,p),eLv(m,'co'),devFocus(p,focus),rng('camp-v1:'+c.id+':'+st.season+':'+p.id));
    p.fm=cl(oldFm+camp.form,0,100);
    rows.push({id:p.id,n:p.n,before,after:p.s,attrs:gains.length,xp:Math.round(Math.max(0,(p.xp||0)-oldXP+100*((p.lv||1)-oldLv))),form:p.fm-oldFm});
  }
  c.budget-=camp.fee;
  m.campReport={season:st.season,key,focus,fee:camp.fee,rows,skipped:c.players.length-healthy.length};
  m.news=([camp.n+' abgeschlossen: '+rows.length+' Spieler, '+rows.reduce((s,p)=>s+p.attrs,0)+' Attributsteigerungen.',...(m.news||[])]).slice(0,8);
  return 'Trainingslager '+camp.n;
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
  dlg('<div class="card"><b>'+esc(v.n)+' buchen?</b><p>'+esc(TF[hcCampFocus][0])+' · '+v.days+' simulierte Vorbereitungstage · '+eur(v.fee)+'</p><p class="mut">Einmal pro Saison, gesunde aktive Spieler nehmen teil. Das Lager wird sofort ausgewertet; die Spieltermine ändern sich nicht.</p><div class="row"><button onclick="closeD()">Abbrechen</button><button class="pri" onclick="hcCampSelect(\''+key+'\')">Buchen</button></div></div>');
}
function hcIdentityHTML(c,m){
  const d=hcDNAView(m),chosen=d.key,percent=v=>Math.round(v*100)+' %',num=v=>v.toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1}), detail={
    youth:d.n?percent(d.youth)+' U21-Spielzeit · Ø '+Math.round(d.loans)+' Förderleih-Minuten':'Einsätze junger Spieler und Spielpraxis in Förderleihen',
    performance:d.n?num(d.points)+' Punkte/Spiel · Ø Note '+num(d.note):'Punkte, Spielnoten und vollständige Spielzeit',
    economy:d.n?percent(d.margin)+' Überschussquote · '+percent(d.wage)+' Gehaltsquote · '+num(d.reserve)+' Spieltage Reserve':'Operative Erträge, Gehälter und finanzieller Puffer'
  };
  return hcPageSignal('trophy','VEREINS-DNA',HC_IDENTITY[chosen].n,[['Ausgewertete Spieltage',d.n+' / '+HC_DNA_WINDOW],['Status',d.n<HC_DNA_MIN?'Entwickelt sich':'Aktiv']],'',d.last?'Entwickelt sich automatisch durch deine Entscheidungen':'Deine ersten Ligaeinsätze formen die Identität')+
    '<section class="card hc-prep-option hc-prep-selected"><div class="hc-prep-title">'+hcI(HC_IDENTITY[chosen].icon)+'<div><small>Aktuelle Identität</small><b>'+esc(HC_IDENTITY[chosen].n)+'</b></div></div><div class="hc-prep-effect hc-prep-positive">'+esc(HC_IDENTITY[chosen].plus)+'</div><div class="hc-prep-effect mut">'+esc(HC_IDENTITY[chosen].minus)+'</div></section>'+
    '<section class="clean-section" style="margin-top:12px"><h2>Entwicklung der Ausrichtung</h2><div class="hc-prep-grid">'+HC_DNA_KEYS.map(k=>{const v=HC_IDENTITY[k],score=d.scores[k];return '<section class="card hc-prep-option"><div class="hc-prep-title">'+hcI(v.icon)+'<div><small>'+esc(v.tag)+'</small><b>'+esc(v.n)+'</b></div><span class="hc-prep-pill">'+score+' / 100</span></div><div class="hc-dna-meter" role="progressbar" aria-label="'+esc(v.n)+'" aria-valuenow="'+score+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+score+'%"></i></div><div class="hc-prep-effect">'+esc(detail[k])+'</div><div class="hc-prep-effect hc-prep-positive">'+esc(v.plus)+'</div><div class="hc-prep-effect mut">'+esc(v.minus)+'</div></section>'}).join('')+'</div></section>'+
    '<p class="mut">Ausgewertet werden die letzten 12 Ligaspieltage, auch über Saisonwechsel hinweg. Eine neue Richtung muss mindestens 70 Punkte und 8 Punkte Vorsprung erreichen und an drei aufeinanderfolgenden Auswertungen dominieren. Frühestens nach 10 Spieltagen kann die erste Identität entstehen. Eine bestehende Identität bleibt bei mindestens 55 Punkten erhalten, bis eine andere Richtung dauerhaft dominiert. Fällt sie länger darunter, wird der Verein wieder ausgeglichen.</p>';
}
function hcCampReportHTML(report){
  if(!report||!HC_CAMPS[report.key])return '';
  const rows=report.rows||[],camp=HC_CAMPS[report.key],attrs=rows.reduce((s,p)=>s+p.attrs,0),strength=rows.reduce((s,p)=>s+p.after-p.before,0);
  return hcPageSignal('training','TRAININGSLAGER · BERICHT',camp.n,[['Teilnehmer',rows.length],['Attribute','+'+attrs],['Stärkepunkte','+'+strength]],'img/facilities/co.webp','Saison '+report.season+' · '+(TF[report.focus]?.[0]||'Training')+' · '+eur(report.fee)+(report.skipped?' · '+report.skipped+' verletzt/ausgesetzt':''))+
    '<section class="clean-section"><h2>Entwicklung je Spieler</h2><div class="clean-list">'+rows.slice().sort((a,b)=>(b.after-b.before)-(a.after-a.before)||b.attrs-a.attrs||b.xp-a.xp).map(p=>'<div class="hc-prep-report-row"><div><b>'+esc(p.n)+'</b><small>'+p.xp+' EXP · +'+p.attrs+' Attribute · Form +'+p.form+'</small></div><strong>'+p.before+' → '+p.after+'</strong></div>').join('')+'</div></section>';
}
function hcPrepHTML(c,m){
  const open=hcPrepOpen(S),done=hcCampDone(m,S),report=m.campReport;
  let h=hcPageSignal('training','SAISON '+S.season,'Saisonvorbereitung',[['Status',done?'Lager absolviert':open?'Vorbereitung offen':'Saison läuft'],['Kontostand',mio(c.budget)]],'img/facilities/co.webp',open?'Bis zur Aufstellungsfrist am ersten Spieltag':'Nächste Buchung vor Spieltag 1');
  h+=cleanList('Vorbereitung',[
    cleanRow('mgr:identity','Vereinsidentität',hcIdentity(m).n,'trophy'),
    cleanRow('mgr:goals','Saisonziele','Ziele und Prämien festlegen','trophy'),
    cleanRow('mgr:ct','Verträge','Kaderplanung','file'),
    cleanRow('fr','Testspiele','Freundschaftsspiele vereinbaren','calendar')
  ]);
  if(open&&!done){
    h+='<section class="clean-section"><h2>Trainingsschwerpunkt</h2><div class="hc-prep-focus">'+Object.entries(TF).map(([k,f])=>'<button class="'+(k===hcCampFocus?'on':'')+'" onclick="hcCampFocusSet(\''+k+'\')">'+esc(f[0])+'</button>').join('')+'</div></section><section class="clean-section"><h2>Trainingslager wählen</h2><div class="hc-prep-grid">'+Object.entries(HC_CAMPS).map(([k,v])=>'<section class="card hc-prep-option"><div class="hc-prep-title">'+hcI('training')+'<div><small>'+esc(v.place)+'</small><b>'+esc(v.n)+'</b></div><span class="hc-prep-pill">'+(v.fee?eur(v.fee):'Kostenlos')+'</span></div><div class="hc-prep-effect">'+v.days+' Vorbereitungstage · '+v.xp+' Basis-EXP je gesundem Spieler</div><div class="hc-prep-effect hc-prep-positive">Form bis +'+v.form+'</div><button class="pri" '+(v.fee&&c.budget<v.fee?'disabled':'')+' onclick="hcCampConfirm(\''+k+'\')">Lager buchen</button></section>').join('')+'</div><p class="mut">Die Entwicklung hängt von Alter, Trainer, Vereinsidentität und freiem Potenzial ab. Kein automatischer Stärkegewinn, keine Änderung der Spieltermine.</p></section>';
  }
  if(report)h+=hcCampReportHTML(report);
  if(!open&&!report)h+=hcEmptyState('calendar','Keine offene Vorbereitung','Das nächste Trainingslager ist vor dem ersten Spieltag der kommenden Saison möglich.');
  return h;
}
