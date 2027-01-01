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
const hcIdentityKey=m=>Object.hasOwn(HC_IDENTITY,m?.identity?.key)?m.identity.key:'balanced';
const hcIdentity=m=>HC_IDENTITY[hcIdentityKey(m)];
const hcIdentityTraining=(m,p)=>({youth:p.a<=21?1.2:.95,performance:.9,economy:.92})[hcIdentityKey(m)]??1;
const hcIdentityMatch=m=>hcIdentityKey(m)==='performance'?1.12:1;
const hcIdentityMerch=m=>hcIdentityKey(m)==='economy'?1.1:1;
const hcPrepOpen=st=>!!st&&st.md===1&&(st.paused||Number(st.nextSim)-Date.now()>PRE);
const hcCampDone=(m,st)=>m?.campReport?.season===st?.season;
const hcIdentityOpen=(m,st)=>hcPrepOpen(st)&&m?.identity?.chosen!==st.season&&!hcCampDone(m,st);
function hcChooseIdentity(c,m,st,key){
  if(!Object.hasOwn(HC_IDENTITY,key))throw new Error('Unbekannte Vereinsidentität');
  if(!hcIdentityOpen(m,st))throw new Error('Die Vereinsidentität ist für diese Saison festgelegt');
  m.identity={key,chosen:st.season};return 'Vereinsidentität: '+HC_IDENTITY[key].n;
}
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
const hcIdentitySelect=key=>hcPrepTx((c,m,st)=>hcChooseIdentity(c,m,st,key));
function hcIdentityConfirm(key){
  const v=HC_IDENTITY[key];if(!v)return;
  dlg('<div class="card"><b>'+esc(v.n)+' als Vereinsidentität festlegen?</b><p>'+esc(v.plus)+'<br>'+esc(v.minus)+'</p><p class="mut">Gilt für die gesamte laufende Saison und kann erst in der nächsten Saison geändert werden.</p><div class="row"><button onclick="closeD()">Abbrechen</button><button class="pri" onclick="hcIdentitySelect(\''+key+'\')">Festlegen</button></div></div>');
}
let hcCampFocus='K';
function hcCampFocusSet(k){if(Object.hasOwn(TF,k)){hcCampFocus=k;render()}}
const hcCampSelect=key=>hcPrepTx((c,m,st)=>hcBookCamp(c,m,st,key,hcCampFocus));
function hcCampConfirm(key){
  const v=HC_CAMPS[key];if(!v)return;
  dlg('<div class="card"><b>'+esc(v.n)+' buchen?</b><p>'+esc(TF[hcCampFocus][0])+' · '+v.days+' simulierte Vorbereitungstage · '+eur(v.fee)+'</p><p class="mut">Einmal pro Saison, gesunde aktive Spieler nehmen teil. Das Lager wird sofort ausgewertet; die Spieltermine ändern sich nicht.</p><div class="row"><button onclick="closeD()">Abbrechen</button><button class="pri" onclick="hcCampSelect(\''+key+'\')">Buchen</button></div></div>');
}
function hcIdentityHTML(c,m){
  const chosen=hcIdentityKey(m),open=hcIdentityOpen(m,S);
  return hcPageSignal('trophy','VEREINSPHILOSOPHIE',hcIdentity(m).n,[['Gültig','Saison '+S.season],['Status',open?'Wählbar':'Festgelegt']],'',open?'Vor Trainingslager und Spieltag 1 festlegen':'Nächste Änderung vor Spieltag 1 der Folgesaison')+
    '<div class="hc-prep-grid">'+Object.entries(HC_IDENTITY).map(([k,v])=>'<section class="card hc-prep-option'+(k===chosen?' hc-prep-selected':'')+'"><div class="hc-prep-title">'+hcI(v.icon)+'<div><small>'+esc(v.tag)+'</small><b>'+esc(v.n)+'</b></div>'+(k===chosen?'<span class="hc-prep-pill">AKTIV</span>':'')+'</div><div class="hc-prep-effect hc-prep-positive">'+esc(v.plus)+'</div><div class="hc-prep-effect mut">'+esc(v.minus)+'</div>'+(open?'<button class="pri" onclick="hcIdentityConfirm(\''+k+'\')">'+(k===chosen?'Bestätigen':'Auswählen')+'</button>':'')+'</section>').join('')+'</div>';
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
