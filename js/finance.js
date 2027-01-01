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
  if(Math.abs(extra)>=1000)l.push([t,d+': Prämien/Sonstiges',Math.round(extra)]);
  return l.slice(-100)}
function merchOf(c,m,pos){
  const top=c.players.slice().sort((a,b)=>b.s-a.s).slice(0,3),star=top.reduce((s,p)=>s+Math.max(0,p.s-65)/10,0);
  return Math.round((25000+18000*star)*(m.fans/60)*(1+.6*eLv(m,'shop'))*(pos<=3?1.15:1)/1000)*1000}
const stName=(m,c)=>m.sp&&m.sp.name&&m.sp.name.left>0?esc(m.sp.name.n)+' Arena':esc(stadOf(c)||'Stadion');
const rowK=(a,b)=>`<div class="match"><span>${a}</span><span>${b}</span></div>`;

/* ---- Kredite ---- */
const LOANS=[2e6,5e6,10e6];
const loanRate=m=>Math.max(.04,.12-m.trust/100*.07);
const mgLoan=amt=>mgTx((c,m)=>{if(m.loan)throw new Error('Du hast schon einen Kredit');if(m.trust<30)throw new Error('Der Vorstand traut dir keinen Kredit zu (Vertrauen unter 30 %)');if(c.budget<-3e6)throw new Error('Mit so hohen Schulden gibt die Bank keinen Kredit');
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
const stExtra=(c,m)=>{
  const ex=m.st.ex,keys=Object.keys(EXN).filter(k=>ns(m)?NSX.includes(k):!NSN2.includes(k)),built=keys.filter(k=>ex[k]>0).length,projects=keys.filter(k=>m.bd[k]).length;
  return `<section class="hc-facilities"><div class="hc-facility-intro">${facilityPic('campus')}<div><div class="hc-facility-kicker">INFRASTRUKTUR</div><h2>Stadionumfeld</h2><p>${built} von ${keys.length} Einrichtungen gebaut · ${projects} im Ausbau</p></div></div>
    <p class="hc-facility-note">Beispielbilder der Einrichtungen. Bauzeiten laufen in echten Tagen; Unterhaltskosten gelten ab Fertigstellung.</p>
    <div class="hc-facility-list">${keys.map(k=>{const lv=ex[k]||0,mx=EXM[k],b=m.bd[k],role=ns(m)&&BRL[k]?ROL[BRL[k]]:null,staff=role?(m.em?.[BRL[k]]||0):0;
      const status=b?'Im Bau':!lv?'Nicht gebaut':mx>1?'Stufe '+lv+'/'+mx:'Gebaut';
      return `<article class="hc-facility-card" data-facility="${k}"><div class="hc-facility-visual">${facilityPic(k)}<span class="hc-facility-status ${b?'building':lv?'active':'inactive'}">${status}</span></div><div class="hc-facility-content"><div class="hc-facility-title"><h3>${EXN[k]}</h3>${mx>1?`<div class="hc-facility-level" aria-label="Stufe ${lv} von ${mx}">${Array.from({length:mx},(_,i)=>`<i class="${i<lv?'on':''}"></i>`).join('')}</div>`:''}</div><p class="hc-facility-effect">${EXD[k]}</p>${lv?`<div class="hc-facility-meta">Unterhalt: <b>${eur(EXU[k][lv])} / Spieltag</b></div>`:''}${role?`<div class="hc-facility-meta">Mitarbeiter: ${esc(role.n)} <b>${staff} / ${role.mx(m)}</b>${lv&&!staff?' <span class="hc-facility-warning">Nicht besetzt, keine Wirkung</span>':''}</div>`:''}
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
const RENEW_RATE=.035;
const renewRateLabel=()=>((RENEW_RATE*100).toLocaleString('de-DE',{maximumFractionDigits:2})+' %');
const renewFee=(p,y,scale=1)=>Math.round(Math.max(0,+p.v||0)*RENEW_RATE*y*scale/1000)*1000;
const WOPT=[['s','Sparsam',.85,'Gehalt −15 %, der Spieler stimmt nur manchmal zu'],['m','Marktüblich',1,'normales Gehalt, sichere Zusage'],['g','Großzügig',1.2,'Gehalt +20 %, dafür nur halbes Handgeld']];
const renewDlg=pid=>{const c=mine(),p=c&&c.players.find(x=>x.id===pid);if(!p)return;
  const base=wageB(p)*advM(p,c),yrs=[1,2].filter(y=>ctOf(p)+y<=4);
  dlg(`<div class="row" style="justify-content:space-between"><b style="font-size:18px">${esc(p.n)} verlängern</b><button onclick="backD()">✕</button></div><div class="mut" style="margin:6px 0 10px">Aktuelles Gehalt ${eur(wage(p))}/Spieltag · Vertrag noch ${ctOf(p)} Saison${ctOf(p)>1?'s':''}</div>`+advNote(p,c)+yrs.map(y=>`<div class="mut" style="margin:10px 0 4px">+${y} Saison${y>1?'s':''}</div>`+WOPT.map(([k,l,f,d])=>{const w=Math.max(35000,Math.round(base*f/1000)*1000),hg=renewFee(p,y,k==='g'?.5:1);return`<button style="width:100%;text-align:left;margin-bottom:6px" onclick="closeD();mgRenew2('${pid}',${y},'${k}')"><b>${l}</b> · Gehalt ${eur(w)} · Handgeld ${eur(hg)}<div class="mut" style="font-size:12px">${d}</div></button>`}).join('')).join(''))};
const mgRenew2=(pid,y,k)=>mgTx((c,m)=>{const p=c.players.find(x=>x.id===pid);if(!p)return;const o=WOPT.find(x=>x[0]===k),stamp=S.season+'_'+S.md;
  if(ctOf(p)+y>4)throw new Error('Längstens 4 Saisons');if(p.rj===stamp)throw new Error(p.n+' verhandelt erst nach dem nächsten Spieltag wieder');
  const f=renewFee(p,y,k==='g'?.5:1);if(c.budget<f)throw new Error('Nicht genug Budget');
  if(k==='s'&&Math.random()>.45+(m.trust-60)/250-(wishOf(p)[0]==='spiel'&&advM(p,c)>1?.2:0)){p.rj=stamp;return p.n+' lehnt das Angebot ab. Versuch es nach dem nächsten Spieltag nochmal.'}
  c.budget-=f;p.ct=ctOf(p)+y;p.wg=Math.max(35000,Math.round(wageB(p)*advM(p,c)*o[2]/1000)*1000);return p.n+' verlängert: Gehalt '+eur(p.wg)+', Handgeld '+eur(f)});

/* ---- Scouting ---- */
function genScout(pos,maxAge,lv){
  const n=1+lv+(lv>=3?0:1),out=[];
  for(let i=0;i<n;i++){const ps=pos&&pos!=='ANY'?pos:pick(['GK','DEF','DEF','MID','MID','FWD','FWD']),a=rnd(16,maxAge),s=cl(Math.round(40+rnd(0,12)+(a-16)*1.8+lv*2),38,72),
    p={id:'y'+Math.random().toString(36).slice(2,9),n:pick(FN)+' '+pick(LN),p:ps,a,s,v:val(s,a),dp:rdp(ps),dv:DEV_VERSION};p.bd=devSyntheticBirth(p);p.pt=p.bp=devScoutPotential(p,lv);ensure(p);p.ct=3;out.push(p)}
  return out}
const scoutCost=250000;
const mgScout=()=>mgTx((c,m)=>{if(!(m.sc>0))throw new Error('Baue zuerst das Scouting aus (Stufe 1)');if(eLv(m,'sc')<1)throw new Error('Stelle zuerst einen Scout ein (Stadion → Mitarbeiter)');if(m.scm)throw new Error('Es ist schon ein Scout unterwegs');if(c.budget<scoutCost)throw new Error('Nicht genug Budget');
  const pos=($('#scp')||{}).value||'ANY',age=+(($('#sca')||{}).value||20);c.budget-=scoutCost;m.scm={pos,age,left:2};m.scr=[];return'Scout losgeschickt, Bericht in 2 Spieltagen (−'+eur(scoutCost)+')'});
const mgScoutSign=pid=>mgTx((c,m)=>{const p=(m.scr||[]).find(x=>x.id===pid);if(!p)return;const fee=Math.max(300000,Math.round(p.v*1.2/1e4)*1e4);if(c.budget<fee)throw new Error('Nicht genug Budget ('+eur(fee)+')');if(c.players.length>=24)throw new Error('Kader voll (max. 24)');if(c.budget<0)throw new Error('Mit negativem Kontostand nicht möglich');
  c.budget-=fee;c.players.push(p);m.scr=m.scr.filter(x=>x.id!==pid);m.news.unshift('Scouting: '+p.n+' verpflichtet.');return p.n+' kommt für '+eur(fee)});
const scoutHTML=(c,m)=>{
  const lv=eLv(m,'sc'),PO=[['ANY','Alle Positionen'],['GK','Torhüter'],['DEF','Abwehr'],['MID','Mittelfeld'],['FWD','Angriff']];
  let h=`<div class="card"><b>🔭 Scouting-Auftrag</b><div class="mut" style="margin:4px 0 8px">Ein Scout sucht ${lv?(1+lv+(lv>=3?0:1)):'–'} junge Talente nach deinen Vorgaben und meldet sich nach 2 Spieltagen. Du siehst ihr Potenzial und kannst sie gegen eine Ablöse verpflichten. Der Auftrag kostet ${eur(scoutCost)}.</div>`;
  if(!lv)h+=`<div class="mut">Baue oben das Scouting auf Stufe 1 aus, um Aufträge zu vergeben.</div>`;
  else if(m.scm)h+=`<div>🔎 Scout unterwegs (${m.scm.pos==='ANY'?'alle Positionen':PO.find(x=>x[0]===m.scm.pos)[1]}, bis ${m.scm.age} Jahre): noch ${m.scm.left} Spieltag${m.scm.left>1?'e':''}</div>`;
  else h+=`<select id="scp" style="width:100%;margin-bottom:6px">${PO.map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select><select id="sca" style="width:100%;margin-bottom:8px">${[[18,'bis 18 Jahre'],[20,'bis 20 Jahre'],[22,'bis 22 Jahre']].map(([v,l])=>`<option value="${v}" ${v===20?'selected':''}>${l}</option>`).join('')}</select><button class="pri" onclick="mgScout()">Scout losschicken</button>`;
  h+=`</div>`;
  if((m.scr||[]).length)h+=`<div class="card"><b>Scouting-Bericht</b><div class="mut" style="margin:4px 0 6px">Bleibt bis zum nächsten Auftrag stehen.</div>`+m.scr.map(p=>{const fee=Math.max(300000,Math.round(p.v*1.2/1e4)*1e4);return`<div class="pr" onclick="showP('${p.id}')"><div class="av ${p.p}">${face(p,42)}</div><div class="pm"><div class="pn">${esc(p.n)}</div><div class="ps">${PX(p)} · ${p.a} J. · Stärke ${p.s} · Potenzial ${p.pt}</div></div><button class="pri" style="padding:4px 8px;font-size:12px" onclick="event.stopPropagation();mgScoutSign('${p.id}')">${eur(fee)}</button></div>`}).join('')+`</div>`;
  return h};
