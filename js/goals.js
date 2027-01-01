/* Saisonziele: grosser Pool, pro Saison gewuerfeltes Angebot, 4 Bereiche */
const GSLOTS=[2,3,4,5],GSN={2:'Finanzen',3:'Sport',4:'Kader',5:'Pokal'};
const GDF=['','Leicht','Mittel','Schwer'];
const _g=(c,df,l,d,k,n,dir,m,t,f,mo)=>({c,df,l,d,k,n,dir,mo,rw:{m,t,f},ms:{t:Math.max(1,Math.round(t*.6)),f:Math.round(f*.5)}});
const GDEF={
 /* Finanzen: Ergebnis aus dem Spielbetrieb (ohne Transfers) */
 o5:_g(2,1,'Minus unter 5 Mio. €','Das Ergebnis aus dem Spielbetrieb (Einnahmen minus Kosten, ohne Transfers) liegt über −5 Mio. €','op',-5e6,1,500000,4,0,'€'),
 o2:_g(2,1,'Minus unter 2 Mio. €','Das Ergebnis aus dem Spielbetrieb liegt über −2 Mio. €','op',-2e6,1,800000,5,0,'€'),
 o0:_g(2,2,'Schwarze Null','Das Ergebnis aus dem Spielbetrieb ist mindestens 0 (Transfers zählen nicht)','op',0,1,1500000,7,1,'€'),
 o3:_g(2,2,'Betriebsgewinn 3 Mio. €','Das Ergebnis aus dem Spielbetrieb liegt bei mindestens +3 Mio. €','op',3e6,1,2500000,9,1,'€'),
 o6:_g(2,3,'Betriebsgewinn 6 Mio. €','Das Ergebnis aus dem Spielbetrieb liegt bei mindestens +6 Mio. €','op',6e6,1,4500000,12,2,'€'),
 b25:_g(2,1,'Konto über 25 Mio. €','Der Kontostand liegt am Saisonende bei mindestens 25 Mio. €','bal',25e6,1,700000,4,0,'€'),
 b35:_g(2,2,'Konto über 35 Mio. €','Der Kontostand liegt am Saisonende bei mindestens 35 Mio. €','bal',35e6,1,1800000,7,1,'€'),
 b50:_g(2,3,'Konto über 50 Mio. €','Der Kontostand liegt am Saisonende bei mindestens 50 Mio. €','bal',50e6,1,4000000,12,2,'€'),
 nl:_g(2,1,'Schuldenfrei','Am Saisonende hast du keinen Kredit laufen','loan',0,-1,600000,4,0),
 wg:_g(2,2,'Gehaltsbremse','Die Gehaltssumme liegt am Saisonende unter 1,0 Mio. € pro Spieltag','wage',1e6,-1,1500000,6,0,'€'),
 /* Sport */
 t30:_g(3,1,'46 Tore','Mindestens 46 Tore in der Saison','gf',46,1,1000000,3,4),
 t38:_g(3,2,'59 Tore','Mindestens 59 Tore in der Saison','gf',59,1,2500000,5,7),
 t46:_g(3,3,'71 Tore','Mindestens 71 Tore in der Saison','gf',71,1,4000000,8,10),
 g28:_g(3,1,'Max. 43 Gegentore','Höchstens 43 Gegentore','ga',43,-1,1000000,3,1),
 g22:_g(3,2,'Max. 34 Gegentore','Höchstens 34 Gegentore','ga',34,-1,2200000,6,3),
 g16:_g(3,3,'Max. 25 Gegentore','Höchstens 25 Gegentore','ga',25,-1,3800000,9,5),
 w9:_g(3,1,'14 Siege','Mindestens 14 Siege','w',14,1,1200000,4,3),
 w13:_g(3,2,'20 Siege','Mindestens 20 Siege','w',20,1,2800000,7,6),
 w16:_g(3,3,'25 Siege','Mindestens 25 Siege','w',25,1,5000000,10,9),
 p30:_g(3,1,'46 Punkte','Mindestens 46 Punkte','pts',46,1,1000000,4,2),
 p42:_g(3,2,'65 Punkte','Mindestens 65 Punkte','pts',65,1,2800000,7,5),
 p52:_g(3,3,'80 Punkte','Mindestens 80 Punkte','pts',80,1,4800000,11,8),
 h7:_g(3,1,'11 Heimsiege','Mindestens 11 Heimsiege','hw',11,1,1000000,3,6),
 h9:_g(3,2,'14 Heimsiege','Mindestens 14 Heimsiege','hw',14,1,2500000,5,9),
 a4:_g(3,2,'6 Auswärtssiege','Mindestens 6 Auswärtssiege','aw',6,1,2200000,5,4),
 a6:_g(3,3,'9 Auswärtssiege','Mindestens 9 Auswärtssiege','aw',9,1,3800000,8,7),
 c5:_g(3,2,'8 Spiele zu Null','In mindestens 8 Spielen kein Gegentor','cs',8,1,2000000,5,3),
 c8:_g(3,3,'12 Spiele zu Null','In mindestens 12 Spielen kein Gegentor','cs',12,1,3800000,8,5),
 s3:_g(3,1,'3 Siege in Folge','Eine Siegesserie von mindestens 3 Spielen','ws',3,1,900000,3,4),
 s5:_g(3,3,'5 Siege in Folge','Eine Siegesserie von mindestens 5 Spielen','ws',5,1,3500000,8,8),
 u8:_g(3,2,'8 Spiele ungeschlagen','Eine Serie von mindestens 8 Spielen ohne Niederlage','us',8,1,2400000,6,5),
 l5:_g(3,2,'Höchstens 8 Niederlagen','Nicht mehr als 8 Niederlagen','l',8,-1,2200000,6,3),
 d10:_g(3,2,'Tordifferenz +15','Eine Tordifferenz von mindestens +15','gd',15,1,2400000,6,4),
 j8:_g(3,1,'Torjäger 11','Ein Spieler erzielt mindestens 11 Tore','top',11,1,1300000,2,3),
 j12:_g(3,3,'Torjäger 17','Ein Spieler erzielt mindestens 17 Tore','top',17,1,2800000,5,6),
 v7:_g(3,2,'Vorlagenkönig 10','Ein Spieler legt mindestens 10 Tore auf','ast',10,1,1800000,4,3),
 fp:_g(3,2,'Fairplay','Höchstens 27 Gelbe Karten und keine Rote Karte','ys',27,-1,700000,8,3),
 /* Kader */
 s10:_g(4,1,'Kaderwert +10 %','Der Marktwert des Kaders steigt um mindestens 10 % gegenüber Saisonstart','svg',10,1,1000000,4,1),
 s25:_g(4,2,'Kaderwert +25 %','Der Marktwert des Kaders steigt um mindestens 25 %','svg',25,1,2600000,7,2),
 s50:_g(4,3,'Kaderwert +50 %','Der Marktwert des Kaders steigt um mindestens 50 %','svg',50,1,4500000,10,4),
 av60:_g(4,1,'Kader-Ø 60','Der Durchschnitt der besten 16 Spieler liegt bei mindestens 60','avg',60,1,800000,3,1),
 av65:_g(4,2,'Kader-Ø 65','Der Durchschnitt der besten 16 Spieler liegt bei mindestens 65','avg',65,1,2200000,6,2),
 av70:_g(4,3,'Kader-Ø 70','Der Durchschnitt der besten 16 Spieler liegt bei mindestens 70','avg',70,1,4000000,9,4),
 y2:_g(4,1,'2 junge Talente','Mindestens 2 Spieler bis 21 Jahre mit Stärke ab 58','y21',2,1,900000,3,2),
 y4:_g(4,3,'4 junge Talente','Mindestens 4 Spieler bis 21 Jahre mit Stärke ab 58','y21',4,1,3000000,7,5),
 st1:_g(4,2,'Ein Star','Mindestens ein Spieler mit Stärke ab 78','top1',78,1,2000000,5,4),
 fit:_g(4,2,'Fit bleiben','Am Saisonende liegt der Kader-Ø bei der Fitness über 85 %','fitn',85,1,1500000,4,1),
 /* Pokal */
 k2:_g(5,1,'Viertelfinale','Erreiche im Pokal mindestens das Viertelfinale','cup',4,1,800000,3,3),
 k3:_g(5,2,'Halbfinale','Erreiche im Pokal mindestens das Halbfinale','cup',5,1,2000000,5,6),
 k4:_g(5,3,'Pokalfinale','Erreiche das Pokalfinale','cup',6,1,3500000,8,9),
 k5:_g(5,3,'Pokalsieger','Gewinne den Pokal','cup',7,1,6000000,12,14)
};
/* Ziele auf die kürzere Saison (30 statt 34 Spieltage) umrechnen; Serien bleiben */
Object.values(GDEF).forEach(g=>{if(!['gf','ga','w','pts','hw','aw','cs','l','gd','top','ast','ys'].includes(g.k))return;const o=g.n,n=Math.max(1,Math.round(o*30/34));if(n===o)return;g.n=n;const rp=t=>t.replace(new RegExp('(^|[^0-9+−-])'+Math.abs(o)+'(?![0-9])'),(m,a)=>a+n);g.l=rp(g.l);g.d=rp(g.d)});
const _h=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const _rg=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* Angebot: pro Saison und Verein andere Auswahl (4 bis 5 Ziele, alle Schwierigkeiten dabei) */
function gOffer(c,sl,season){const ids=Object.keys(GDEF).filter(k=>GDEF[k].c===sl),r=_rg(_h(c.id+'|'+season+'|'+sl)),sh=ids.slice().sort(()=>r()-.5),n=sl===5?4:5,out=[];
  [1,2,3].forEach(df=>{const x=sh.find(k=>GDEF[k].df===df&&!out.includes(k));if(x)out.push(x)});sh.forEach(k=>{if(out.length<Math.min(n,ids.length)&&!out.includes(k))out.push(k)});
  return out.sort((a,b)=>GDEF[a].df-GDEF[b].df||GDEF[a].rw.m-GDEF[b].rw.m)}
const gSel=(c,m,sl,season)=>{const o=gOffer(c,sl,season),v=m['g'+sl];return v&&o.includes(v)?v:o[0]};
/* Statistik der laufenden Saison */
function gSt(id,season,extra,c,m){
  const o={gf:0,ga:0,hw:0,aw:0,w:0,d:0,l:0,pts:0,cs:0,gd:0,ws:0,us:0},seq=[];
  Object.values(md||{}).filter(x=>x.season===season).sort((a,b)=>a.md-b.md).forEach(x=>x.r.forEach(r=>seq.push(r)));
  (extra||[]).forEach(r=>seq.push(r));
  let w=0,u=0;seq.forEach(r=>{let f,a,home;if(r[0]===id){f=r[2];a=r[3];home=1}else if(r[1]===id){f=r[3];a=r[2];home=0}else return;
    o.gf+=f;o.ga+=a;if(a===0)o.cs++;
    if(f>a){o.w++;o.pts+=3;if(home)o.hw++;else o.aw++;w++;u++}else if(f===a){o.d++;o.pts++;w=0;u++}else{o.l++;w=0;u=0}
    o.ws=Math.max(o.ws,w);o.us=Math.max(o.us,u)});
  o.gd=o.gf-o.ga;
  o.top=Math.max(0,...c.players.map(p=>p.gl||0));o.ast=Math.max(0,...c.players.map(p=>p.as||0));
  o.ys=c.players.reduce((t,p)=>t+(p.ys||0),0);o.rs=c.players.reduce((t,p)=>t+(p.rs||0),0);
  o.op=m.op||0;o.bal=c.budget;o.loan=m.loan?1:0;o.wage=c.players.reduce((s,p)=>s+wage(p),0);
  const tv=c.players.reduce((s,p)=>s+p.v,0);o.svg=m.sv0?Math.round((tv/m.sv0-1)*100):0;
  const top16=c.players.slice().sort((a,b)=>b.s-a.s).slice(0,16);o.avg=top16.length?Math.round(top16.reduce((s,p)=>s+p.s,0)/top16.length*10)/10:0;
  o.y21=c.players.filter(p=>p.a<=21&&p.s>=58).length;o.top1=Math.max(0,...c.players.map(p=>p.s));
  o.fitn=top16.length?Math.round(top16.reduce((s,p)=>s+(p.ft??100),0)/top16.length):100;
  o.cup=0;try{const cu=CUPS['s'+season];if(cu){const rd=cu.rd||{};for(let k=1;k<=CUPK;k++){const q=rd[k];if(q&&((q.ms||[]).some(x=>x[0]===id||x[1]===id)||(q.bye||[]).includes(id)))o.cup=k}if(cu.win===id)o.cup=CUPK+1}}catch(e){}
  return o}
function gRes(gid,st){const d=GDEF[gid],v=st[d.k],ok=(d.dir>0?v>=d.n:v<=d.n)&&(gid!=='fp'||st.rs===0);return{d,v,ok}}
const gLock=m=>!S||S.md>6||m.gls===S.season;
function gTxt(r,st){const d=r.d,f=x=>d.mo==='€'?(x<0?'−':'')+eur(Math.abs(x)):String(x);
  if(d.k==='cup')return['nicht dabei','Runde 1','Runde 2','Achtelfinale','Viertelfinale','Halbfinale','Finale','Pokalsieger'][r.v||0];
  if(d.k==='loan')return r.v?'Kredit läuft':'schuldenfrei';
  if(d.k==='svg')return(r.v>=0?'+':'')+r.v+' % von +'+d.n+' %';
  if(d.k==='fitn')return r.v+' % (Ziel '+d.n+' %)';
  return d.dir>0?f(r.v)+' von '+f(d.n):f(r.v)+' (Limit '+f(d.n)+')'+(d.l==='Fairplay'?', Rote: '+st.rs:'')}
const mgGoalsLock=()=>mgTx((c,m)=>{if(m.gls===S.season)throw new Error('Die Ziele sind schon festgelegt');m.gls=S.season;return'Die Saisonziele sind jetzt verbindlich'});
const mgGoalX=(slot,id)=>mgTx((c,m)=>{if(gLock(m))throw new Error('Die Saisonziele sind festgelegt und lassen sich nicht mehr ändern');if(!GDEF[id]||GDEF[id].c!==slot||!gOffer(c,slot,S.season).includes(id))return;m['g'+slot]=id;return'Ziel gesetzt: '+GDEF[id].l});
function gProg(r){const d=r.d;if(d.k==='cup')return Math.min(100,(r.v||0)/d.n*100);if(d.k==='loan')return r.ok?100:0;if(d.dir>0){if(d.k==='op'||d.k==='bal'||d.k==='svg'){const lo=d.k==='op'?d.n-6e6:0;return Math.max(0,Math.min(100,(r.v-lo)/(d.n-lo||1)*100))}return Math.max(0,Math.min(100,r.v/(d.n||1)*100))}return r.ok?100:Math.max(0,Math.min(100,d.n/(r.v||1)*100))}
/* Saisonziele-Dashboard: Selection, lock, outcomes and prizes still use the original rules. */
const hcGoalRankOptions=[['1','Meister',10],['2','Aufstieg / Top 2',7],['3','Top 3',6],['6','Top 6',3],['9','Top 9',1.5],['12','Top 12',.6],['14','Klassenerhalt',.3]];
const hcGoalRankPrize=(rank,lg)=>Math.round(({1:10e6,2:7e6,3:6e6,6:3e6,8:1.5e6,9:1.5e6,10:.6e6,12:.6e6,14:.3e6}[rank]||0)*PZL[lg]);
const hcGoalIcon={2:'cash',3:'pitch',4:'people',5:'trophy'};
const hcGoalStatus=(ok,waiting=false)=>`<span class="hc-goal-status ${waiting?'waiting':ok?'good':'pending'}">${waiting?'Noch offen':ok?'Im Soll':'Offen'}</span>`;
const hcGoalReward=(reward,miss)=>`<div class="hc-goal-reward"><span>${hcI('cash')}<b>${eur(reward.m)}</b><small>Prämie</small></span><span><b>+${reward.t}</b><small>Vertrauen</small></span><span><b>+${reward.f}</b><small>Fans</small></span></div><p class="hc-goal-penalty">Bei Verfehlen: Vertrauen −${miss.t}${miss.f?', Fans −'+miss.f:''}</p>`;
function hcGoalChoices(items){return `<details class="hc-goal-choices"><summary>Ziel auswählen ${hcI('down')}</summary><div class="hc-goal-options">${items.join('')}</div></details>`}
function hcGoalOption(label,prize,selected,action,df=''){return `<button class="hc-goal-option ${selected?'on':''}" aria-pressed="${selected?'true':'false'}" onclick="${action}"><span><b>${esc(label)}</b>${df?'<small>'+esc(df)+'</small>':''}</span><strong>${eur(prize)}</strong></button>`}
const goalsHTML=(c,m,includeExtras=true)=>{
  const st=gSt(c.id,S.season,null,c,m),lk=gLock(m),lg=lgOf(c.id),tb=table(lg),place=tb.findIndex(x=>x.id===c.id)+1,played=tb.find(x=>x.id===c.id)?.sp||0,rank=+m.goal,rankOk=!!played&&place>0&&place<=rank,rankPrize=hcGoalRankPrize(rank,lg),rankLabel=hcGoalRankOptions.find(x=>+x[0]===rank)?.[1]||('Top '+rank);
  const items=GSLOTS.map(sl=>{const sel=gSel(c,m,sl,S.season);return{sl,sel,r:gRes(sel,st),ids:gOffer(c,sl,S.season)}});
  // Live results can already be in the database. Do not expose their derived values before full time.
  const now=Date.now(),own=r=>r[0]===c.id||r[1]===c.id,updating=Object.values(md||{}).some(x=>x.season===S.season&&x.ko&&now<x.ko+LIVE&&(x.r||[]).some(own))||Object.values(CUPS?.['s'+S.season]?.rd||{}).some(x=>x.ko&&now<x.ko+LIVE&&((x.ms||[]).some(own)||(x.bye||[]).includes(c.id)));
  const total=rankPrize+items.reduce((sum,x)=>sum+x.r.d.rw.m,0),inTarget=Number(rankOk)+items.filter(x=>x.r.ok).length;
  const header=hcPageSignal('star','SAISONZIELE · SAISON '+S.season,lk?'Verbindliche Saisonziele':'Dein Weg zum Saisonziel',[['Aktuell im Soll',updating?'–':inTarget+' / 5','positive'],['Mögliche Prämien',eur(total)],['Auswahl',lk?'Gesperrt':'Noch änderbar']],'img/club-overview/goals.webp','Spieltag '+S.md+' · Auswertung am Saisonende');
  const rankCard=`<article class="hc-goal-card"><div class="hc-goal-card-head"><span class="hc-goal-icon">${hcI('chart')}</span><div><small>Ziel 1: Tabellenplatz</small><h3>${esc(rankLabel)}</h3></div>${hcGoalStatus(rankOk,!played)}</div><p class="hc-goal-desc">Die Abschlusstabelle entscheidet über die Prämie.</p><div class="hc-goal-rank"><span><small>Aktuell</small><b>${played&&place?'Platz '+place:'–'}</b></span><span><small>Ziel</small><b>Top ${rank}</b></span></div>${hcGoalReward({m:rankPrize,t:10,f:4},{t:15,f:3})}${lk?'':hcGoalChoices(hcGoalRankOptions.map(([v,label])=>hcGoalOption(label,hcGoalRankPrize(+v,lg),rank===+v,"mgGoal('"+v+"')")))}</article>`;
  const cards=items.map(({sl,sel,r,ids})=>{const d=r.d,limit=d.dir<0&&d.n>0,remain=limit?Math.max(0,Math.min(100,(d.n-r.v)/d.n*100)):gProg(r),pct=sel==='fp'&&st.rs?0:Math.round(remain);
    return `<article class="hc-goal-card"><div class="hc-goal-card-head"><span class="hc-goal-icon">${hcI(hcGoalIcon[sl])}</span><div><small>Ziel: ${GSN[sl]}</small><h3>${esc(d.l)}</h3></div>${hcGoalStatus(r.ok,updating)}</div><p class="hc-goal-desc">${esc(d.d)}</p><div class="hc-goal-progress"><span><small>${limit?'Aktueller Stand · Limit':'Aktueller Stand'}</small><b>${updating?'Nach Abpfiff verfügbar':esc(gTxt(r,st))}</b></span><div class="hc-goal-bar" role="progressbar" aria-label="${limit?'Verbleibender Spielraum':'Aktueller Fortschritt'}" aria-valuenow="${updating?0:pct}" aria-valuemin="0" aria-valuemax="100"><i class="${!updating&&r.ok?'good':''}" style="width:${updating?0:pct}%"></i></div></div><div class="hc-goal-difficulty"><small>Schwierigkeit</small><b data-level="${d.df}">${GDF[d.df]}</b></div>${hcGoalReward(d.rw,d.ms)}${lk?'':hcGoalChoices(ids.map(k=>hcGoalOption(GDEF[k].l,GDEF[k].rw.m,k===sel,"mgGoalX("+sl+",'"+k+"')",GDF[GDEF[k].df])))}</article>`;
  }).join('');
  const lock=lk?`<section class="hc-goal-lock"><b>🔒 Saisonziele sind verbindlich</b><span>Die Auswahl ist bis zum Saisonende gesperrt.</span></section>`:`<section class="hc-goal-lock"><b>${gAsk?'Alle Ziele wirklich festlegen?':'Ziele verbindlich festlegen'}</b><span>${gAsk?'Danach sind auch Tabellenziele bis zum Saisonende gesperrt.':'Bis Spieltag 6 kannst du deine Ziele ändern. Ab Spieltag 7 wird die Auswahl automatisch gesperrt.'}</span><div>${gAsk?`<button class="pri" onclick="gAsk=0;mgGoalsLock()">Ja, festlegen</button><button onclick="gAsk=0;render()">Abbrechen</button>`:`<button class="pri" onclick="gAsk=1;render()">🔒 Ziele verbindlich festlegen</button>`}</div></section>`;
  return (includeExtras?boardCard(m)+atmoCard(c,m)+rivalCard(c):'')+`<section class="hc-goals-page">${header}<p class="hc-goal-intro">Der aktuelle Stand ist keine Garantie für die Auszahlung. Prämien und Auswirkungen werden erst am Saisonende berechnet.</p><div class="hc-goal-grid">${rankCard}${cards}</div>${lock}</section>`;
};
let gAsk=0;
