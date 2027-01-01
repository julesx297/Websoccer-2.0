/* Finanzen, Stadion-Ausbauten, Merchandise, Kredite, Scouting, Gehaltsverhandlung */
const SCU=[0,2e6,6e6,12e6],SCK=[0,40e3,90e3,160e3];
const VIPI=[0,250e3,550e3,900e3],FOODI=[0,8,13,18];
const EXN={gs:'Geschäftsstelle',shop:'Fanshop',pk:'Parkplatz',bh:'Bahnhof',bg:'Biergarten',ra:'Rechtsabteilung',wz:'Wellness-Zentrum',vip:'VIP-Logen',food:'Gastronomie',lf:'Flutlicht',hz:'Rasenheizung'};
const NSX=['gs','shop','pk','bh','bg','ra','wz'],NSN2=['gs','pk','bh','bg','ra','wz'];
const EXM={gs:3,pk:4,bh:1,bg:1,ra:1,wz:1,shop:3,vip:3,food:3,lf:1,hz:1};
const EXC={gs:[0,.8e6,1.6e6,3.2e6],pk:[0,.4e6,.8e6,1.4e6,2.2e6],bh:[0,.8e6],bg:[0,.45e6],ra:[0,3.5e6],wz:[0,2.5e6],shop:[0,1.5e6,3e6,6e6],vip:[0,3e6,6e6,12e6],food:[0,2e6,4e6,8e6],lf:[0,4e6],hz:[0,5e6]};
const EXU={gs:[0,6e3,10e3,16e3],pk:[0,4e3,7e3,10e3,14e3],bh:[0,9e3],bg:[0,5e3],ra:[0,15e3],wz:[0,20e3],shop:[0,15e3,30e3,55e3],vip:[0,25e3,55e3,90e3],food:[0,15e3,30e3,50e3],lf:[0,30e3],hz:[0,25e3]};
const EXD={pk:'Auslastung +5 / +10 / +15 / +20 Prozentpunkte, ab Stufe 2 höhere Preisobergrenze (+5 / +10 / +15 %)',bh:'Auslastung +10 Prozentpunkte, Fanfest',bg:'Fanfest, Catering +1 € je Zuschauer',ra:'Einspruch gegen Sperren: 3 je Saison, je 1 Spiel kürzer, 100.000 € je Einspruch',wz:'Nach jedem Pflichtspiel +2 Frische für jeden eingesetzten Spieler',gs:'Grundlage für alle Mitarbeiter: Limit 6 / 10 / 20 Mitarbeiter',shop:'Mehr Merchandise-Einnahmen pro Spieltag (bis +180 %)',vip:'Zusatzeinnahmen bei Heimspielen, besonders mit guter Stimmung',food:'Einnahmen pro Zuschauer bei Heimspielen',lf:'+4 % Auslastung des Stadions',hz:'−10 % Verletzungsrisiko'};
const exUp=ex=>Object.keys(EXU).reduce((s,k)=>s+EXU[k][(ex&&ex[k])||0],0);
const lgAdd=(o,label,amt)=>{if(!o||!o.owner)return;o.led=(o.led||[]).concat([[Date.now(),String(label).slice(0,60),Math.round(amt)]]).slice(-100)};
function ledDay(cur,c,o,st){
  const l=(cur.led||[]).slice(),fin=c.fin;if(!fin)return l;const net=fin[0]-fin[1],extra=(c.budget-o.budget)-net,t=Date.now(),d='Spieltag '+st.md;
  l.push([t,d+': Einnahmen',Math.round(fin[0])]);l.push([t,d+': Ausgaben',-Math.round(fin[1])]);
  if(Math.round(extra)!==0)l.push([t,d+': Prämien/Sonstiges',Math.round(extra)]);
  return l.slice(-100)}
function merchOf(c,m,pos){
  const top=c.players.slice().sort((a,b)=>b.s-a.s).slice(0,3),star=top.reduce((s,p)=>s+Math.max(0,p.s-65)/10,0);
  return Math.round((25000+18000*star)*(m.fans/60)*(1+.6*eLv(m,'shop'))*(pos<=3?1.15:1)*hcIdentityMerch(m)/1000)*1000}
const stName=(m,c)=>m.sp&&m.sp.name&&m.sp.name.left>0?esc(m.sp.name.n)+' Arena':esc(stadOf(c)||'Stadion');
const rowK=(a,b)=>`<div class="match"><span>${a}</span><span>${b}</span></div>`;

/* ---- Kredite ---- */
const LOANS=[2e6,5e6,10e6];
const loanRate=m=>Math.max(.04,.12-m.trust/100*.07);
const mgLoan=amt=>mgTx((c,m)=>{if(!LOANS.includes(amt))throw new Error('Ungültiger Kreditbetrag');if(m.loan)throw new Error('Du hast schon einen Kredit');if(m.trust<30)throw new Error('Der Vorstand traut dir keinen Kredit zu (Vertrauen unter 30 %)');if(c.budget<-3e6)throw new Error('Mit so hohen Schulden gibt die Bank keinen Kredit');
  const r=loanRate(m),pm=Math.ceil(amt*(1+r)/NMD/1000)*1000;c.budget+=amt;m.loan={amt,pm,left:NMD,r:Math.round(r*1000)/10};return'Kredit über '+eur(amt)+' aufgenommen, Rate '+eur(pm)+' pro Spieltag'});
const mgRepay=()=>mgTx((c,m)=>{if(!m.loan)return;const rest=Math.round(m.loan.amt*m.loan.left/NMD/1000)*1000;if(c.budget<rest)throw new Error('Nicht genug Budget (Restschuld '+eur(rest)+')');c.budget-=rest;m.loan=null;return'Kredit vorzeitig getilgt: '+eur(rest)});

/* ---- Ausbauten ---- */
const mgEx=k=>mgTx((c,m)=>{if(!ns(m)&&NSN2.includes(k))throw new Error('Dieses Gebäude gibt es nur im neuen Stadion-System');if(ns(m)&&!NSX.includes(k))throw new Error('Diesen Ausbau gibt es im neuen Stadion-System nicht mehr');const lv=m.st.ex[k]||0;if(lv>=EXM[k])throw new Error('Schon voll ausgebaut');if(m.bd[k])throw new Error('Hier wird schon gebaut');const cost=EXC[k][lv+1];if(c.budget<cost)throw new Error('Nicht genug Budget');c.budget-=cost;m.bd[k]=bdNew(lv+1,BDU[k][lv+1]);return EXN[k]+': Bau gestartet für '+eur(cost)+', dauert '+bdDur(BDU[k][lv+1])});
/* Facility images are illustrative, neutral architectural photographs, shared
   across clubs. The actual level/status and all costs still use the save. */
const FACILITY_IMG={
 gs:'Geschäftsstelle',shop:'Fanshop',pk:'Parkplatz',bh:'Bahnhof',bg:'Biergarten',ra:'Rechtsabteilung',wz:'Wellness-Zentrum',
 vip:'VIP-Logen',food:'Gastronomie',lf:'Flutlicht',hz:'Rasenheizung',
 co:'Trainingsgelände',dr:'Medizinzentrum',ac:'Jugendakademie',sc:'Scouting',campus:'Stadionumgebung'
};
const facilityPic=(k,cls='')=>FACILITY_IMG[k]?`<img class="hc-facility-photo ${cls}" data-facility-image="${k}" src="img/facilities/${k}.webp" alt="Beispielbild: ${esc(FACILITY_IMG[k])}" width="360" height="270" loading="lazy" decoding="async">`:'';
/* Keep these presentation-only benefits aligned with nsFill, nsPmax, nsCat,
   merchOf, nsFest, mgAppeal, upd, attOf and econDay. Never simulate a purchase. */
function hcFacilityBenefit(c,m,k,lv,planned=false){
  if(!lv)return 'Noch kein Effekt';
  const modern=ns(m),eff=planned?lv:modern?(k==='shop'?eLv(m,'shop'):exEff(m,k)):lv;
  const role=modern&&BRL[k]?ROL[BRL[k]]:null,staff=role?(m.em?.[BRL[k]]||0):0;
  let benefit='';
  switch(k){
    case 'gs':benefit=EMLIM[lv]+' Mitarbeiterstellen insgesamt';if(!planned&&!staff)benefit+=' · Geschäftsführer fehlt, Einstellungen gesperrt';break;
    case 'shop':benefit=eff?'+'+(60*eff)+' % Merchandise-Einnahmen':'Kein Bonus · Fanshop-Leiter fehlt';break;
    case 'pk':benefit=eff?'+'+(5*eff)+' Prozentpunkte Grundauslastung · Ticketpreis bis '+(130+[0,0,5,10,15][eff])+' % · Fanfest ST 8/23':'Keine Wirkung · Parkwächter fehlt';
      if(!planned&&eff<lv&&eff)benefit+=' · nur '+eff+' von '+lv+' Parkwächtern';break;
    case 'bh':benefit=eff?'+10 Prozentpunkte Grundauslastung · Fanfest ST 8/23':'Keine Wirkung · Fahrdienstleiter fehlt';break;
    case 'bg':benefit=eff?'+1 € Catering je Heimzuschauer · Fanfest ST 1/16':'Keine Wirkung · Wirt fehlt';break;
    case 'ra':{const left=planned?3:Math.max(0,3-((m.ap&&m.ap.s===S.season)?m.ap.n||0:0));benefit=eff?left+' von 3 Einsprüchen pro Saison verfügbar · Sperre −1 Spiel · '+eur(1e5)+' je Einspruch':'Keine Wirkung · Jurist fehlt';break}
    case 'wz':benefit=eff?'+2 Fitness nach einem Pflichtspiel für eingesetzte Spieler':'Keine Wirkung · Physiotherapeut fehlt';break;
    case 'vip':benefit=eur(Math.round(VIPI[lv]*(.6+m.fans/100*.6)))+' VIP-Einnahmen / Heimspiel bei aktueller Fanbeliebtheit';break;
    case 'food':benefit=FOODI[lv]+' € Gastronomie-Einnahmen je Heimzuschauer';break;
    case 'lf':benefit='+4 % auf die Grundauslastung (bis 100 %)';break;
    case 'hz':benefit='−10 % Verletzungsrisiko im Spiel';break;
    default:benefit=EXD[k]||'';
  }
  if(planned&&role&&k!=='gs'&&staff<(k==='pk'?lv:1))benefit+=' · mit '+(k==='pk'?lv+' Parkwächtern':role.n);
  if(planned&&k==='gs'&&!staff)benefit+=' · Geschäftsführer für weitere Einstellungen erforderlich';
  return benefit;
}
const stExtra=(c,m)=>{
  const ex=m.st.ex,keys=Object.keys(EXN).filter(k=>ns(m)?NSX.includes(k):!NSN2.includes(k)),built=keys.filter(k=>ex[k]>0).length,projects=keys.filter(k=>m.bd[k]).length;
  return `<section class="hc-facilities"><div class="hc-facility-intro">${facilityPic('campus')}<div><div class="hc-facility-kicker">INFRASTRUKTUR</div><h2>Stadionumfeld</h2><p>${built} von ${keys.length} Einrichtungen gebaut · ${projects} im Ausbau</p></div></div>
    <p class="hc-facility-note">Beispielbilder. Wirkung der nächsten Stufe gilt nach Fertigstellung und mit erforderlichem Personal.</p>
    <div class="hc-facility-list">${keys.map(k=>{const lv=ex[k]||0,mx=EXM[k],b=m.bd[k],role=ns(m)&&BRL[k]?ROL[BRL[k]]:null,staff=role?(m.em?.[BRL[k]]||0):0;
      const status=b?'Im Bau':!lv?'Nicht gebaut':mx>1?'Stufe '+lv+'/'+mx:'Gebaut',next=b?b.lv:lv<mx?lv+1:null;
      const inactive=!lv||(role&&k!=='gs'&&staff===0),current=hcFacilityBenefit(c,m,k,lv),future=next!==null?hcFacilityBenefit(c,m,k,next,true):'Höchste Stufe erreicht';
      return `<article class="hc-facility-card" data-facility="${k}"><div class="hc-facility-visual">${facilityPic(k)}<span class="hc-facility-status ${b?'building':lv?'active':'inactive'}">${status}</span></div><div class="hc-facility-content"><div class="hc-facility-title"><h3>${EXN[k]}</h3>${mx>1?`<div class="hc-facility-level" aria-label="Stufe ${lv} von ${mx}">${Array.from({length:mx},(_,i)=>`<i class="${i<lv?'on':''}"></i>`).join('')}</div>`:''}</div>
      <div class="hc-facility-benefits"><div class="hc-facility-benefit ${inactive?'hc-benefit-inactive':'hc-benefit-current'}"><small>Aktuell ${lv?'· Stufe '+lv:''}</small><b>${esc(current)}</b></div><div class="hc-facility-benefit hc-benefit-next"><small>${b?'Nach Fertigstellung':next!==null?'Nächste Stufe '+next:'Nächste Stufe'}</small><b>${esc(future)}</b></div></div>
      ${lv?`<div class="hc-facility-meta">Unterhalt: <b>${eur(EXU[k][lv])} / Spieltag</b></div>`:''}${role?`<div class="hc-facility-meta">Mitarbeiter: ${esc(role.n)} <b>${staff} / ${role.mx(m)}</b>${lv&&!staff?' <span class="hc-facility-warning">Nicht besetzt</span>':''}</div>`:''}
      <div class="hc-facility-action">${b?bdProg('Stufe '+b.lv+' wird gebaut',b):lv<mx?`<button class="pri bld" onclick="mgEx('${k}')">${lv?'Ausbauen auf Stufe '+(lv+1):'Bauen'} · ${eur(EXC[k][lv+1])}</button><small>Bauzeit ${bdDur(BDU[k][lv+1])} · danach ${eur(EXU[k][lv+1])} / Spieltag Unterhalt</small>`:`<small class="hc-facility-complete">✓ ${mx>1?'Voll ausgebaut':'Fertiggestellt'}</small>`}</div></div></article>`
    }).join('')}</div></section>`
};

/* ---- Finanzen: Kredit, Kontoauszug, Bilanz ---- */
const finExtra=(c,m)=>{
  let h='';
  if(m.loan){const rest=Math.round(m.loan.amt*m.loan.left/NMD/1000)*1000;h+=`<div class="card"><b>Kredit</b>${rowK('Aufgenommen',eur(m.loan.amt))}${rowK('Zinssatz',m.loan.r+' %')}${rowK('Rate pro Spieltag',eur(m.loan.pm))}${rowK('Läuft noch',m.loan.left+' Spieltage')}<button style="margin-top:8px" onclick="mgRepay()">Vorzeitig tilgen · ${eur(rest)}</button></div>`}
  else h+=`<div class="card"><b>Kredit</b><div class="mut" style="margin:4px 0 8px">Kurzfristig Geld holen, in ${NMD} Spieltagen zurückzahlen. Zinssatz ${Math.round(loanRate(m)*1000)/10} % (je höher das Vertrauen des Vorstands, desto günstiger). Nur ein Kredit gleichzeitig.</div><div class="row">${LOANS.map(a=>`<button onclick="mgLoan(${a})">${eur(a)}</button>`).join('')}</div></div>`;
  const l=(c.led||[]).slice().reverse(),inn=l.filter(x=>x[2]>0).reduce((s,x)=>s+x[2],0),out=l.filter(x=>x[2]<0).reduce((s,x)=>s-x[2],0);
  h+=`<div class="card"><b>Kontoauszug</b>`+(l.length?`<div class="mut" style="margin:4px 0">Letzte ${l.length} Buchungen: Einnahmen ${eur(inn)}, Ausgaben ${eur(out)}</div>`+l.slice(0,30).map(x=>`<div class="match"><span style="min-width:0"><span class="mut" style="font-size:11px">${new Date(x[0]).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})}</span> ${esc(x[1])}</span><b style="color:${x[2]<0?'var(--bad)':'var(--acc)'};white-space:nowrap">${x[2]<0?'−':'+'}${eur(Math.abs(x[2]))}</b></div>`).join(''):'<div class="mut" style="margin-top:4px">Noch keine Buchungen. Nach dem ersten Spieltag erscheint hier jede Einnahme und Ausgabe.</div>')+`</div>`;
  return h};

/* ---- Gehaltsverhandlung ---- */
// Contracts run for compressed seasons (30 days each), not real calendar years.
const RENEW_RATE=.02;
const renewRateLabel=()=>((RENEW_RATE*100).toLocaleString('de-DE',{maximumFractionDigits:2})+' %');
const renewFee=(p,y,scale=1)=>Math.round(Math.max(0,+p.v||0)*RENEW_RATE*y*scale/1000)*1000;
const WOPT=[['s','Sparsam',.85,'Gehalt −15 %, der Spieler stimmt nur manchmal zu'],['m','Marktüblich',1,'normales Gehalt, sichere Zusage'],['g','Großzügig',1.2,'Gehalt +20 %, dafür nur halbes Handgeld']];
const renewDlg=pid=>{const c=mine(),p=c&&c.players.find(x=>x.id===pid);if(!p)return;
  const base=wageB(p)*advM(p,c),yrs=[1,2].filter(y=>ctOf(p)+y<=4);
  dlg(`<div class="row" style="justify-content:space-between"><b style="font-size:18px">${esc(p.n)} verlängern</b><button onclick="backD()">✕</button></div><div class="mut" style="margin:6px 0 10px">Aktuelles Gehalt ${eur(wage(p))}/Spieltag · Vertrag noch ${ctOf(p)} Saison${ctOf(p)>1?'s':''}</div>`+advNote(p,c)+yrs.map(y=>`<div class="mut" style="margin:10px 0 4px">+${y} Saison${y>1?'s':''}</div>`+WOPT.map(([k,l,f,d])=>{const w=Math.max(35000,Math.round(base*f/1000)*1000),hg=renewFee(p,y,k==='g'?.5:1);return`<button style="width:100%;text-align:left;margin-bottom:6px" onclick="closeD();mgRenew2('${pid}',${y},'${k}')"><b>${l}</b> · Gehalt ${eur(w)} · Handgeld ${eur(hg)}<div class="mut" style="font-size:12px">${d}</div></button>`}).join('')).join(''))};
const mgRenew2=(pid,y,k)=>mgTx((c,m)=>{if(![1,2].includes(y)||!WOPT.some(x=>x[0]===k))throw new Error('Ungültiges Vertragsangebot');const p=c.players.find(x=>x.id===pid);if(!p)return;const o=WOPT.find(x=>x[0]===k),stamp=S.season+'_'+S.md;
  if(ctOf(p)+y>4)throw new Error('Längstens 4 Saisons');if(p.rj===stamp)throw new Error(p.n+' verhandelt erst nach dem nächsten Spieltag wieder');
  const f=renewFee(p,y,k==='g'?.5:1);if(c.budget<f)throw new Error('Nicht genug Budget');
  if(k==='s'&&Math.random()>.45+(m.trust-60)/250-(wishOf(p)[0]==='spiel'&&advM(p,c)>1?.2:0)){p.rj=stamp;return p.n+' lehnt das Angebot ab. Versuch es nach dem nächsten Spieltag nochmal.'}
  c.budget-=f;p.ct=ctOf(p)+y;p.wg=Math.max(35000,Math.round(wageB(p)*advM(p,c)*o[2]/1000)*1000);return p.n+' verlängert: Gehalt '+eur(p.wg)+', Handgeld '+eur(f)});

/* ---- Scouting ---- */
const SCOUT_ORDER_LIMIT=3;
const scoutOrdersUsed=(m,season=S.season)=>m.sco?.s===season?Math.max(0,Number(m.sco.n)||0):0;
function genScout(pos,maxAge,lv){
  lv=cl(Math.floor(Number(lv)||1),1,3);maxAge=cl(Math.floor(Number(maxAge)||20),16,22);
  const n=1+lv+(lv>=3?0:1),t=scoutTier(lv),out=[];
  for(let i=0;i<n;i++){const ps=pos&&pos!=='ANY'?pos:pick(['GK','DEF','DEF','MID','MID','FWD','FWD']),a=rnd(16,maxAge),s=cl(Math.round(t.s[0]+(t.s[1]-t.s[0])*(.75*Math.random()+.25*(a-16)/6)),t.s[0],t.s[1]),
    p={id:'y'+Math.random().toString(36).slice(2,9),n:pick(FN)+' '+pick(LN),p:ps,a,s,v:val(s,a),dp:rdp(ps),dv:DEV_VERSION};p.bd=devSyntheticBirth(p);p.pt=p.bp=devScoutPotential(p,lv);ensure(p);p.ct=3;out.push(p)}
  return out}
// Real prospects are catalogue references, not players in the league until signed.
const REAL_SCOUT_CAP={1:1000000,2:2500000,3:5000000},REAL_SCOUT_SIGN_LIMIT=2;
const scoutFee=p=>Math.max(300000,Math.round((p.tmid?p.mv:p.v)*1.2/1e4)*1e4);
const scoutSignedUsed=(m,season=S.season)=>m.scs?.s===season?Math.max(0,Number(m.scs.n)||0):0;
const scoutRoleGroup=r=>r==='GK'?'GK':['IV','LV','RV'].includes(r)?'DEF':['DM','ZM','OM','LM','RM'].includes(r)?'MID':'FWD';
const scoutCatalogTier=v=>v<=REAL_SCOUT_CAP[1]?1:v<=REAL_SCOUT_CAP[2]?2:3;
const scoutRealId=p=>p&&p.tmid?'tm'+p.tmid:p?.id;
function scoutMakeReal(row,ts=Date.now()){
  const [tmid,n,bd,dp,mv,srcClub]=row,a=devAge(bd,ts),id='tm'+tmid,lv=scoutCatalogTier(mv),t=scoutTier(lv),r=rng('scout-real-strength-v1-'+id),s=cl(Math.round(t.s[0]+(t.s[1]-t.s[0])*(.75*r()+.25*cl((a-16)/6,0,1))),t.s[0],t.s[1]);
  const p={id,tmid,n,p:scoutRoleGroup(dp),dp,a,bd,s,v:mv,mv,srcClub,scoutSource:SCOUT_CATALOG_DATE,dv:DEV_VERSION};p.pt=p.bp=devScoutPotential(p,lv);ensure(p);p.ct=3;return p
}
function genRealScout(pos,maxAge,lv,excluded=new Set(),ts=Date.now()){
  lv=cl(Math.floor(Number(lv)||1),1,3);const count=1+lv+(lv>=3?0:1);
  const rows=SCOUT_REAL_CATALOG.filter(row=>{const a=devAge(row[2],ts);return a>=16&&a<=maxAge&&a<=22&&row[4]<=REAL_SCOUT_CAP[lv]&&(pos==='ANY'||scoutRoleGroup(row[3])===pos)&&!excluded.has('tm'+row[0])});
  // Prefer the best affordable tier; occasionally discover a lower-priced prospect.
  const out=[];while(rows.length&&out.length<count){let eligible=rows.filter(q=>scoutCatalogTier(q[4])===lv);if(!eligible.length||Math.random()<.18)eligible=rows;const row=pick(eligible);rows.splice(rows.indexOf(row),1);const p=scoutMakeReal(row,ts);excluded.add(p.id);out.push(p)}return out
}
function scoutReserved(clubs,pool,taken=[]){const used=new Set(taken);for(const p of pool||[])used.add(scoutRealId(p));for(const c of Object.values(clubs||{})){for(const p of c.players||[])used.add(scoutRealId(p));for(const p of c.mg?.scr||[])if(p.tmid)used.add(scoutRealId(p))}return used}
const scoutCost=250000;
function scoutStart(c,m,pos,age,season=S.season,now=Date.now()){
  if(!(m.sc>0))throw new Error('Baue zuerst das Scouting aus (Stufe 1)');if(eLv(m,'sc')<1)throw new Error('Stelle zuerst einen Scout ein (Stadion → Mitarbeiter)');if(m.scm||m.obOrder)throw new Error('Es ist schon ein Scout unterwegs');if(scoutSignedUsed(m,season)>=REAL_SCOUT_SIGN_LIMIT)throw new Error('Zwei Scouting-Verpflichtungen in dieser Saison bereits erreicht');const used=scoutOrdersUsed(m,season);if(used>=SCOUT_ORDER_LIMIT)throw new Error('Alle 3 Scouting-Aufträge dieser Saison sind verbraucht');if(c.budget<scoutCost)throw new Error('Nicht genug Budget');
  if(!['ANY','GK','DEF','MID','FWD'].includes(pos)||![18,20,22].includes(age))throw new Error('Ungültiger Scouting-Auftrag');
  c.budget-=scoutCost;m.sco={s:season,n:used+1};m.scm={pos,age,...hcScoutNewClock(now),real:true,lv:eLv(m,'sc')};m.scr=[];return'Scout losgeschickt, Bericht in 48 Stunden (−'+eur(scoutCost)+')'
}
const mgScout=()=>hcScoutDiscoveryTx(($('#scp')||{}).value||'ANY',+(($('#sca')||{}).value||20));
const mgScoutSign=pid=>guard(async()=>{const c=mine(),p=c?.mg?.scr?.find(x=>x.id===pid);if(!c||!p)return;
  if(p.tmid){if(clubRosterCount(c)>=24)throw new Error('Kader voll (inklusive Förderleihen)');if(!db.scoutSign)throw new Error('Bitte lade die App erneut, um echte Talente zu verpflichten');const r=await W(()=>db.scoutSign(c.id,pid));if(r==='BUSY')throw new Error('Spieltag wird verarbeitet. Bitte erneut versuchen.');if(r==='TAKEN')throw new Error('Dieses Talent ist bereits verpflichtet');toast(p.n+' verpflichtet');closeD();return}
  await mgTx((cur,m)=>{const q=(m.scr||[]).find(x=>x.id===pid);if(!q||q.tmid)throw new Error('Talent nicht mehr verfügbar');const fee=scoutFee(q);if(cur.budget<fee)throw new Error('Nicht genug Budget ('+eur(fee)+')');if(clubRosterCount(cur)>= 24)throw new Error('Kader voll (max. 24)');cur.budget-=fee;cur.players.push(q);m.scr=m.scr.filter(x=>x.id!==pid);m.news.unshift('Scouting: '+q.n+' verpflichtet.');return q.n+' kommt für '+eur(fee)});closeD()
});
function mgScoutDlg(pid){const c=mine(),p=c?.mg?.scr?.find(x=>x.id===pid);if(!p)return;dlg(`<div class="card"><b>Vertrag anbieten: ${esc(p.n)}</b><div class="mut" style="margin:8px 0">Ablöse ${eur(scoutFee(p))} · 3 Saisons Vertrag · Gehalt ${eur(wage(p))} / Spieltag</div><div class="row"><button class="pri" onclick="mgScoutSign('${p.id}')">Verpflichtung bestätigen</button><button onclick="backD()">Abbrechen</button></div></div>`)}
const scoutHTML=(c,m)=>{
  const lv=eLv(m,'sc'),used=scoutOrdersUsed(m),signed=scoutSignedUsed(m),PO=[['ANY','Alle Positionen'],['GK','Torhüter'],['DEF','Abwehr'],['MID','Mittelfeld'],['FWD','Angriff']];
  let h=`<div class="card"><b>🔭 Scouting-Auftrag</b><div class="mut" style="margin:4px 0 8px">Ein Scout sucht ${lv?(1+lv+(lv>=3?0:1)):'–'} junge Talente nach deinen Vorgaben und meldet sich nach 48 echten Stunden. Du siehst ihr Potenzial und kannst sie gegen eine Ablöse verpflichten. Der Auftrag kostet ${eur(scoutCost)}.</div><div class="hc-scout-quota"><b>${used} / ${SCOUT_ORDER_LIMIT}</b> Aufträge · <b>${signed} / ${REAL_SCOUT_SIGN_LIMIT}</b> echte Talente verpflichtet</div>`;
  if(!lv)h+=`<div class="mut">Baue oben das Scouting auf Stufe 1 aus, um Aufträge zu vergeben.</div>`;
  else if(m.obOrder)h+='<div class="mut">Dein Scout beobachtet '+esc(m.obOrder.name)+' · '+esc(hcScoutClockLabel(m.obOrder))+'.</div>';
  else if(m.scm)h+=`<div>🔎 Scout unterwegs (${m.scm.pos==='ANY'?'alle Positionen':PO.find(x=>x[0]===m.scm.pos)[1]}, bis ${m.scm.age} Jahre): ${hcScoutClockLabel(m.scm)}</div>`;
  else if(signed>=REAL_SCOUT_SIGN_LIMIT)h+='<div class="mut">Zwei echte Scouting-Verpflichtungen in dieser Saison erreicht. Neue Aufträge ab nächster Saison.</div>';
  else if(used>=SCOUT_ORDER_LIMIT)h+='<div class="mut">Deine drei Aufträge sind verbraucht. Neue Suche ab nächster Saison möglich. Der vorhandene Bericht bleibt nutzbar.</div>';
  else h+=`<select id="scp" style="width:100%;margin-bottom:6px">${PO.map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select><select id="sca" style="width:100%;margin-bottom:8px">${[[18,'bis 18 Jahre'],[20,'bis 20 Jahre'],[22,'bis 22 Jahre']].map(([v,l])=>`<option value="${v}" ${v===20?'selected':''}>${l}</option>`).join('')}</select><button class="pri" onclick="mgScout()">Scout losschicken</button>`;
  if(lv){const t=scoutTier(lv);h+=`<div class="mut" style="font-size:12px;margin-top:8px">Echte Spieler bis ${eur(REAL_SCOUT_CAP[lv])} Referenzmarktwert. Stärke/Potenzial sind Head-Coach-Werte. Datenstand Juli 2026; keine Live-Schnittstelle.</div>`}
  h+=`</div>`;
  if((m.scr||[]).length)h+=`<div class="card"><b>Scouting-Bericht</b><div class="mut" style="margin:4px 0 6px">Tippe einen Spieler an, um alle Attribute zu sehen. Der Bericht bleibt bis zum nächsten Auftrag.</div>`+m.scr.map(p=>{const fee=scoutFee(p),blocked=p.tmid&&(signed>=REAL_SCOUT_SIGN_LIMIT||Object.values(clubs).some(q=>q.players.some(x=>x.id===p.id))||pool.some(x=>x.id===p.id));return`<div class="pr" onclick="showP('${p.id}')"><div class="av ${p.p}">${face(p,42)}</div><div class="pm"><div class="pn">${esc(p.n)}</div><div class="ps">${PX(p)} · ${p.a} J. · Stärke ${p.s} · Potenzial ${p.pt}</div>${p.tmid?`<div class="mut" style="font-size:11px">${esc(p.srcClub||'')} · Referenz ${eur(p.mv)}</div>`:''}</div><button class="pri" ${blocked?'disabled':''} style="padding:4px 8px;font-size:12px" onclick="event.stopPropagation();mgScoutDlg('${p.id}')">${blocked?'Nicht verfügbar':eur(fee)}</button></div>`}).join('')+`</div>`;
  return h};

// Finance terminal: a read-only presentation of the existing ledger, history and forecast.
let HCF_PERIOD=20,HCF_LEDGER='all',HCF_LIMIT=20;
const hcFinNum=v=>Number.isFinite(+v)?+v:0;
const hcFinText=v=>Number.isFinite(+v)?eur(Math.round(+v)):'–';
const hcFinExact=v=>Number.isFinite(+v)?Math.round(+v).toLocaleString('de-DE')+' €':'–';
const hcFinSigned=v=>`${v>0?'+':v<0?'−':''}${eur(Math.round(Math.abs(v)))}`;
const hcFinTone=v=>v<0?'loss':v>0?'gain':'flat';
const hcFinPeriod=n=>{HCF_PERIOD=[5,10,20,44].includes(n)?n:20;render()};
const hcFinLedger=(v,more=false)=>{HCF_LEDGER=['all','in','out'].includes(v)?v:'all';HCF_LIMIT=more?HCF_LIMIT+20:20;render()};
const hcFinMetric=(l,v,sub='',tone='')=>`<div class="hc-fin-metric ${tone}"><small>${esc(l)}</small><strong>${esc(v)}</strong>${sub?`<span>${esc(sub)}</span>`:''}</div>`;
const hcFinEmpty=t=>`<div class="hc-fin-empty">${hcI('cash')}<span>${esc(t)}</span></div>`;
const hcFinPanel=(title,body,sub='')=>`<section class="hc-fin-panel"><div class="hc-fin-panel-head"><b>${esc(title)}</b>${sub?`<small>${esc(sub)}</small>`:''}</div>${body}</section>`;
function hcFinHistory(c,m){
  const h=(Array.isArray(m.hist)?m.hist:[]).filter(r=>Array.isArray(r)&&r[2]!=null&&Number.isFinite(+r[2])&&Number.isInteger(+r[0])&&Number.isInteger(+r[1])).slice(-HCF_PERIOD).map(r=>({v:+r[2],l:'S'+r[0]+' · ST'+r[1]})),current=hcFinNum(c.budget);
  if(!h.length||h[h.length-1].v!==current)h.push({v:current,l:'Jetzt'});
  return h;
}
function hcFinChart(c,m){
  const h=hcFinHistory(c,m),last=h[h.length-1],delta=h.length>1?last.v-h[0].v:null,percent=delta==null||h[0].v<=0?null:delta/h[0].v*100;
  const tabs=[5,10,20,44].map(n=>`<button type="button" class="${HCF_PERIOD===n?'on':''}" aria-pressed="${HCF_PERIOD===n}" onclick="hcFinPeriod(${n})">${n===44?'Max':n+' ST'}</button>`).join('');
  let body=hcFinEmpty('Für den Verlauf werden mindestens zwei Kontostände benötigt. Weitere gespeicherte Stände erscheinen nach den Spieltagen.');
  if(h.length>1){
    const W=380,L=48,R=14,T=12,B=24,H=155,x=i=>L+(W-L-R)*i/(h.length-1),lo=Math.min(...h.map(q=>q.v)),hi=Math.max(...h.map(q=>q.v)),pad=Math.max(1000,(hi-lo)*.12,hi===lo?Math.abs(hi)*.02:0),mn=lo-pad,mx=hi+pad,y=v=>T+(H-T-B)*(mx-v)/(mx-mn),pts=h.map((q,i)=>`${x(i).toFixed(1)},${y(q.v).toFixed(1)}`).join(' '),ticks=Array.from({length:4},(_,i)=>mx-(mx-mn)*i/3),tone=hcFinTone(delta);
    const fmt=v=>Math.abs(v)>=1e6?(v/1e6).toLocaleString('de-DE',{maximumFractionDigits:1})+' M':Math.round(v/1000).toLocaleString('de-DE')+' T';
    body=`<svg class="hc-fin-chart ${tone}" role="img" aria-label="Gespeicherter Kontostandsverlauf von ${esc(h[0].l)} bis ${esc(last.l)}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet"><defs><linearGradient id="hcFinChartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".24"/><stop offset="1" stop-color="currentColor" stop-opacity=".015"/></linearGradient></defs>${ticks.map(v=>`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L-5}" y="${y(v)+3}" text-anchor="end">${fmt(v)}</text>`).join('')}${mn<0&&mx>0?`<line class="zero" x1="${L}" x2="${W-R}" y1="${y(0)}" y2="${y(0)}"/>`:''}<path d="M${x(0)},${H-B} L${pts.replaceAll(' ',' L')} L${x(h.length-1)},${H-B} Z" fill="url(#hcFinChartFill)"/><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>${h.map((q,i)=>`<circle cx="${x(i)}" cy="${y(q.v)}" r="${i===h.length-1?3:1.6}" fill="currentColor"><title>${esc(q.l)}: ${hcFinText(q.v)}</title></circle>`).join('')}<text x="${L}" y="${H-5}">${esc(h[0].l)}</text><text x="${W-R}" y="${H-5}" text-anchor="end">${esc(last.l)}</text></svg>`;
  }
  return `<section class="hc-fin-chart-panel"><div class="hc-fin-chart-head"><span class="hc-fin-kicker">KONTOSTAND · EUR</span><div class="hc-fin-ticker">${tabs}</div></div><div class="hc-fin-balance ${hcFinNum(c.budget)<0?'loss':''}">${hcFinExact(c.budget)}</div><div class="hc-fin-change ${hcFinTone(delta??0)}">${delta===null?'Keine Vergleichsdaten':hcFinSigned(delta)+(percent==null?'':' · '+(percent>0?'+':'')+percent.toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1})+' %')}${delta!==null?`<small>seit ${esc(h[0].l)}</small>`:''}</div>${body}<div class="hc-fin-chart-note">Gespeicherte Spieltagsstände${last.l==='Jetzt'?' und aktueller Kontostand':''}</div></section>`;
}
function hcFinBars(rows,tone){
  const total=rows.reduce((s,r)=>s+Math.max(0,hcFinNum(r[1])),0),valid=rows.filter(r=>hcFinNum(r[1])>0);
  return valid.length?`<div class="hc-fin-bars">${valid.map(([l,v])=>`<div class="hc-fin-bar"><div><span>${esc(l)}</span><b>${hcFinText(v)}</b></div><i class="${tone}"><em style="width:${cl(v/(total||1)*100,0,100)}%"></em></i></div>`).join('')}</div>`:hcFinEmpty('Keine aufgezeichneten Beträge.');
}
function hcFinFlow(inc,exp,label='Netto'){
  const max=Math.max(inc,exp,1);
  return `<div class="hc-fin-flow"><div><span>Einnahmen</span><b class="gain">${hcFinText(inc)}</b><i class="gain"><em style="width:${cl(inc/max*100,0,100)}%"></em></i></div><div><span>Ausgaben</span><b class="loss">${hcFinText(exp)}</b><i class="loss"><em style="width:${cl(exp/max*100,0,100)}%"></em></i></div><div class="hc-fin-flow-net"><small>${esc(label)}</small><strong class="${hcFinTone(inc-exp)}">${hcFinSigned(inc-exp)}</strong></div></div>`;
}
function hcFinLast(c,m){
  if(!c.fx||!Array.isArray(c.fin)||c.fin.length<2)return hcFinPanel('Letzter Spieltag',hcFinEmpty('Noch keine Spieltagsabrechnung verfügbar.'));
  const f=c.fx,[inc,exp]=c.fin.map(hcFinNum),income=[['TV-Gelder',f.tv],['Sponsoren',f.sp],[ns(m)?'Sponsor-Leistungsboni':'Siegprämien',f.bn],['Tickets'+(f.att?' · '+f.att.toLocaleString('de-DE')+' Zuschauer':''),f.tix],['VIP-Logen',f.vip],['Gastronomie',f.food],['Merchandise',f.merch]],out=[['Spielergehälter',f.wage],['Stadionbetrieb',f.up],['Spielbetrieb, Sicherheit & Anreise',f.ops],['Trainerstab, Akademie, Scouting',f.staff],['Mitarbeiter',f.sal],['Unterhalt Ausbauten',f.exu],['Kreditrate',f.loan]];
  return hcFinPanel('Spieltag · '+(f.home?'Heimspiel':'Auswärtsspiel'),hcFinFlow(inc,exp,'Operatives Ergebnis'))+`<div class="hc-fin-dual">${hcFinPanel('Einnahmen',hcFinBars(income,'gain'))}${hcFinPanel('Ausgaben',hcFinBars(out,'loss'))}</div>`;
}
function hcFinForecast(v,m){
  const inc=(v.perHome+v.perAway)/2,exp=v.cost+v.opsAvg;
  return hcFinPanel('Prognose pro Spieltag',hcFinFlow(inc,exp,'Ø Ergebnis')+'<p class="hc-fin-muted">Schätzung auf Grundlage der aktuellen Verträge und Kosten. Variable Leistungsboni, Transfers und Sonderzahlungen sind nicht enthalten.</p>')+
    `<div class="hc-fin-metrics">${hcFinMetric('Heimspiel (Ø)',hcFinText(v.perHome),'erwartete Einnahmen')}${hcFinMetric('Auswärtsspiel (Ø)',hcFinText(v.perAway),'erwartete Einnahmen')}${hcFinMetric('Fixkosten',hcFinText(v.cost),'je Spieltag','loss')}${hcFinMetric('Ø Spielbetrieb',hcFinText(v.opsAvg),'je Spieltag','loss')}</div>`+hcFinPanel('Kostenstruktur',hcFinBars([['Spielergehälter',v.wages],['Übrige Fixkosten',Math.max(0,v.cost-v.wages)],['Spielbetrieb (Ø)',v.opsAvg]],'loss'));
}
function hcFinWages(c,v){
  const rows=c.players.slice().sort((a,b)=>wage(b)-wage(a)),den=v.wages||1,group=['GK','DEF','MID','FWD'].map((g,i)=>[['Tor','Abwehr','Mittelfeld','Angriff'][i],rows.filter(p=>p.p===g).reduce((s,p)=>s+wage(p),0)]);
  return `<div class="hc-fin-metrics">${hcFinMetric('Gehälter / Spieltag',hcFinText(v.wages),'vom eigenen Verein gezahlt','loss')}${hcFinMetric('Spieler',String(rows.length),'mit Gehaltskosten')}${floanActive(c).length?hcFinMetric('Förderleihen',hcFinText(floanPartnerWages(c)),'durch Partner übernommen'):''}</div>`+hcFinPanel('Gehaltsstruktur',hcFinBars(group,'loss'))+hcFinPanel('Gehaltsliste',rows.length?`<div class="hc-fin-wages">${rows.map(p=>`<button class="hc-fin-wage" onclick="showP('${p.id}')"><span>${face(p,36)}<span><b>${esc(p.n)}</b><small>${esc(PX(p))} · ${ctOf(p)} Saison${ctOf(p)===1?'':'s'}</small></span></span><span class="hc-fin-wage-pay"><b>${hcFinText(wage(p))}</b><small>${(wage(p)/den*100).toLocaleString('de-DE',{maximumFractionDigits:1})} %</small></span></button>`).join('')}</div>`:hcFinEmpty('Noch keine Spieler im Kader.'));
}
function hcFinCredit(c,m){
  if(m.loan){const l=m.loan,rest=Math.round(l.amt*l.left/NMD/1000)*1000,p=cl((NMD-l.left)/NMD*100,0,100);
    return hcFinPanel('Aktiver Kredit',`<div class="hc-fin-metrics">${hcFinMetric('Aufgenommen',hcFinText(l.amt))}${hcFinMetric('Zinssatz',l.r+' %')}${hcFinMetric('Rate / Spieltag',hcFinText(l.pm),'','loss')}${hcFinMetric('Verbleibend',l.left+' Spieltage')}</div><div class="hc-fin-progress"><span>Tilgungszeitraum</span><b>${NMD-l.left} / ${NMD}</b><i><em style="width:${p}%"></em></i></div><button class="pri hc-fin-action" onclick="mgRepay()">Vorzeitig tilgen · ${hcFinText(rest)}</button>`)}
  const rate=Math.round(loanRate(m)*1000)/10,blocked=m.trust<30||c.budget<-3e6;
  return hcFinPanel('Kreditlinie',`<div class="hc-fin-metrics">${hcFinMetric('Zinssatz',rate.toLocaleString('de-DE')+' %','aktuelles Angebot')}${hcFinMetric('Laufzeit',NMD+' Spieltage','ein Kredit gleichzeitig')}</div><p class="hc-fin-muted">Kurzfristige Liquidität. Der Vorstand beeinflusst den Zinssatz.${blocked?' Derzeit ist kein neuer Kredit möglich.':''}</p><div class="hc-fin-loans">${LOANS.map(a=>`<button ${blocked?'disabled':''} onclick="mgLoan(${a})"><strong>${hcFinText(a)}</strong><small>Rate ${hcFinText(Math.ceil(a*(1+loanRate(m))/NMD/1000)*1000)} / Spieltag</small>${hcI('arrow')}</button>`).join('')}</div>`);
}
function hcLedgerRows(led){
  const rows=(Array.isArray(led)?led:[]).filter(x=>Array.isArray(x)&&Number.isFinite(+x[2])),out=[];
  for(const x of rows){const prev=out.at(-1),label=String(x[1]||''),old=String(prev?.[1]||''),sep=label.indexOf(' ist jetzt dein ');
    if(prev&&sep>0&&+x[2]>0&&+prev[2]===+x[2]&&Math.abs(+x[0]-+prev[0])<=1000&&old.endsWith(' '+label.slice(0,sep)+': Grundgebühr'))continue;
    out.push(x)
  }return out
}
function hcFinLedgerView(c){
  const rows=hcLedgerRows(c.led).slice().reverse(),inc=rows.reduce((s,r)=>s+Math.max(0,+r[2]),0),exp=rows.reduce((s,r)=>s+Math.max(0,-r[2]),0),sel=rows.filter(x=>HCF_LEDGER==='all'||(HCF_LEDGER==='in'?x[2]>0:x[2]<0));
  return hcFinPanel('Gespeicherte Buchungen · '+rows.length,rows.length?hcFinFlow(inc,exp,'Saldo dieser Buchungen')+'<p class="hc-fin-muted">Nur die gespeicherten Buchungen, kein vollständiger Kontoübertrag.</p>':hcFinEmpty('Noch keine Buchungen vorhanden.'))+hcFinPanel('Kontoauszug',`<div class="hc-fin-ticker">${[['all','Alle'],['in','Einnahmen'],['out','Ausgaben']].map(([k,l])=>`<button class="${HCF_LEDGER===k?'on':''}" aria-pressed="${HCF_LEDGER===k}" onclick="hcFinLedger('${k}')">${l}</button>`).join('')}</div>${sel.length?`<div class="hc-fin-ledger">${sel.slice(0,HCF_LIMIT).map(x=>`<div><span class="hc-fin-ledger-icon ${hcFinTone(x[2])}">${x[2]>=0?'+':'−'}</span><span><b>${esc(String(x[1]||'Buchung'))}</b><small>${Number.isFinite(+x[0])?new Date(+x[0]).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'2-digit'}):'Datum unbekannt'}</small></span><strong class="${hcFinTone(x[2])}">${x[2]>0?'+':x[2]<0?'−':''}${hcFinExact(Math.abs(+x[2]))}</strong></div>`).join('')}</div>${sel.length>HCF_LIMIT?`<button class="hc-fin-action" onclick="hcFinLedger('${HCF_LEDGER}',true)">Weitere Buchungen · ${Math.min(HCF_LIMIT,sel.length)} / ${sel.length}</button>`:''}`:hcFinEmpty('Keine passenden Buchungen.')}`);
}
function hcFinInstallments(c){
  const rows=c.installments||[],sum=dir=>rows.filter(r=>r.dir===dir).reduce((a,r)=>a+hcFinNum(r.paid===0?r.r2+r.r3:r.r3),0);
  return `<div class="hc-fin-metrics">${hcFinMetric('Offene Einnahmen',hcFinText(sum('in')),'Transferraten','gain')}${hcFinMetric('Offene Ausgaben',hcFinText(sum('out')),'Transferraten','loss')}</div>`+hcFinPanel('Offene Transferraten',rows.length?`<div class="hc-fin-ledger">${rows.map(r=>`<div><span class="hc-fin-ledger-icon ${r.dir==='out'?'loss':'gain'}">${r.dir==='out'?'−':'+'}</span><span><b>${esc(r.pn)} · ${esc(clubs[r.other]?.name||r.other)}</b><small>${r.dir==='out'?'Zahlung':'Einnahme'} zu Saison ${r.season+r.paid+1}${r.paid===0?' · danach '+hcFinText(r.r3)+' zu Saison '+(r.season+2):''}</small></span><strong class="${r.dir==='out'?'loss':'gain'}">${hcFinSigned((r.dir==='out'?-1:1)*hcFinNum(r.next))}</strong></div>`).join('')}</div><p class="hc-fin-muted">Raten werden zum Saisonwechsel automatisch gebucht, auch bei negativem Kontostand.</p>`:hcFinEmpty('Keine offenen Transferraten.'));
}
function hcFinanceHUD(c,m,v){
  const fin=Array.isArray(c.fin)&&c.fin.length>=2?c.fin:null,rows=c.led||[],debt=(c.installments||[]).length,cur=TV.mgfin,items=[
    ['Kontostand','cash',hcFinText(c.budget),'Verlauf und Liquidität',()=>hcFinChart(c,m)],
    ['Letzter Spieltag','chart',fin?hcFinSigned(fin[0]-fin[1]):'Noch ohne Bilanz','Einnahmen und Ausgaben',()=>hcFinLast(c,m)],
    ['Prognose','trend',hcFinSigned(v.avgNet),'Ø Ergebnis / Spieltag',()=>hcFinForecast(v,m)],
    ['Gehaltsliste','people',hcFinText(v.wages),'Spielergehälter / Spieltag',()=>hcFinWages(c,v)],
    ['Kredit','cash',m.loan?hcFinText(m.loan.pm):'Kein Kredit',m.loan?'Rate / Spieltag':'Kreditangebote',()=>hcFinCredit(c,m)],
    ['Kontoauszug','file',rows.length+' Buchungen','Einnahmen und Ausgaben',()=>hcFinLedgerView(c)],
    ['Transferraten','transfer',debt+' offen','Ratenzahlungen und Fälligkeiten',()=>hcFinInstallments(c)]];
  const title='<div class="hc-fin-title"><span>'+hcI('cash')+'</span><div><small>HEAD COACH · FINANZEN</small><h2>Vereinsfinanzen</h2></div><b>EUR</b></div>';
  if(cur!=null&&items[cur])return `<section class="hc-fin-hud" data-finance-detail="${cur}"><div class="hc-fin-detail-head"><button type="button" class="clean-back" onclick="tvBack('mgfin')">${hcI('back')} Finanzen</button><span class="hc-fin-kicker">FINANZTERMINAL · EUR</span></div><div class="hc-fin-section-title">${esc(items[cur][0])}</div>${items[cur][4]()}</section>`;
  return `<section class="hc-fin-hud" data-finance-detail="overview">${title}${hcFinChart(c,m)}<div class="hc-fin-metrics">${hcFinMetric('Ø Ergebnis / Spiel',hcFinSigned(v.avgNet),'Prognose',hcFinTone(v.avgNet))}${hcFinMetric('Letzter Spieltag',fin?hcFinSigned(fin[0]-fin[1]):'–','Operatives Ergebnis',fin?hcFinTone(fin[0]-fin[1]):'')}${hcFinMetric('Gehaltsbudget',hcFinText(v.wages),'pro Spieltag','loss')}${hcFinMetric('Kaderwert',hcFinText(c.players.reduce((s,p)=>s+hcFinNum(p.v),0)),'aktueller Marktwert')}</div><div class="hc-fin-section-title">Finanzbereiche</div><div class="hc-fin-menu">${items.map(([l,icon,val,sub],i)=>`<button type="button" data-finance-tile="${i}" onclick="tvOpen('mgfin',${i})"><span class="hc-fin-menu-icon">${hcI(icon)}</span><span><b>${esc(l)}</b><small>${esc(sub)}</small></span><strong>${esc(val)}</strong>${hcI('arrow')}</button>`).join('')}</div></section>`;
}
