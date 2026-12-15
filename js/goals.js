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
 t30:_g(3,1,'30 Tore','Mindestens 30 Tore in der Saison','gf',30,1,1000000,3,4),
 t38:_g(3,2,'38 Tore','Mindestens 38 Tore in der Saison','gf',38,1,2500000,5,7),
 t46:_g(3,3,'46 Tore','Mindestens 46 Tore in der Saison','gf',46,1,4000000,8,10),
 g28:_g(3,1,'Max. 28 Gegentore','Höchstens 28 Gegentore','ga',28,-1,1000000,3,1),
 g22:_g(3,2,'Max. 22 Gegentore','Höchstens 22 Gegentore','ga',22,-1,2200000,6,3),
 g16:_g(3,3,'Max. 16 Gegentore','Höchstens 16 Gegentore','ga',16,-1,3800000,9,5),
 w9:_g(3,1,'9 Siege','Mindestens 9 Siege','w',9,1,1200000,4,3),
 w13:_g(3,2,'13 Siege','Mindestens 13 Siege','w',13,1,2800000,7,6),
 w16:_g(3,3,'16 Siege','Mindestens 16 Siege','w',16,1,5000000,10,9),
 p30:_g(3,1,'30 Punkte','Mindestens 30 Punkte','pts',30,1,1000000,4,2),
 p42:_g(3,2,'42 Punkte','Mindestens 42 Punkte','pts',42,1,2800000,7,5),
 p52:_g(3,3,'52 Punkte','Mindestens 52 Punkte','pts',52,1,4800000,11,8),
 h7:_g(3,1,'7 Heimsiege','Mindestens 7 Heimsiege','hw',7,1,1000000,3,6),
 h9:_g(3,2,'9 Heimsiege','Mindestens 9 Heimsiege','hw',9,1,2500000,5,9),
 a4:_g(3,2,'4 Auswärtssiege','Mindestens 4 Auswärtssiege','aw',4,1,2200000,5,4),
 a6:_g(3,3,'6 Auswärtssiege','Mindestens 6 Auswärtssiege','aw',6,1,3800000,8,7),
 c5:_g(3,2,'5 Spiele zu Null','In mindestens 5 Spielen kein Gegentor','cs',5,1,2000000,5,3),
 c8:_g(3,3,'8 Spiele zu Null','In mindestens 8 Spielen kein Gegentor','cs',8,1,3800000,8,5),
 s3:_g(3,1,'3 Siege in Folge','Eine Siegesserie von mindestens 3 Spielen','ws',3,1,900000,3,4),
 s5:_g(3,3,'5 Siege in Folge','Eine Siegesserie von mindestens 5 Spielen','ws',5,1,3500000,8,8),
 u8:_g(3,2,'8 Spiele ungeschlagen','Eine Serie von mindestens 8 Spielen ohne Niederlage','us',8,1,2400000,6,5),
 l5:_g(3,2,'Höchstens 5 Niederlagen','Nicht mehr als 5 Niederlagen','l',5,-1,2200000,6,3),
 d10:_g(3,2,'Tordifferenz +10','Eine Tordifferenz von mindestens +10','gd',10,1,2400000,6,4),
 j8:_g(3,1,'Torjäger 8','Ein Spieler erzielt mindestens 8 Tore','top',8,1,1300000,2,3),
 j12:_g(3,3,'Torjäger 12','Ein Spieler erzielt mindestens 12 Tore','top',12,1,2800000,5,6),
 v7:_g(3,2,'Vorlagenkönig 7','Ein Spieler legt mindestens 7 Tore auf','ast',7,1,1800000,4,3),
 fp:_g(3,2,'Fairplay','Höchstens 18 Gelbe Karten und keine Rote Karte','ys',18,-1,700000,8,3),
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
 k2:_g(5,1,'Viertelfinale','Erreiche im Pokal mindestens das Viertelfinale','cup',2,1,800000,3,3),
 k3:_g(5,2,'Halbfinale','Erreiche im Pokal mindestens das Halbfinale','cup',3,1,2000000,5,6),
 k4:_g(5,3,'Pokalfinale','Erreiche das Pokalfinale','cup',4,1,3500000,8,9),
 k5:_g(5,3,'Pokalsieger','Gewinne den Pokal','cup',5,1,6000000,12,14)
};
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
  o.cup=0;try{const cu=CUPS['s'+season];if(cu){const rd=cu.rd||{};for(let k=1;k<=4;k++){if((rd[k]||[]).some(x=>x[0]===id||x[1]===id))o.cup=k}if(cu.win===id)o.cup=5}}catch(e){}
  return o}
function gRes(gid,st){const d=GDEF[gid],v=st[d.k],ok=(d.dir>0?v>=d.n:v<=d.n)&&(gid!=='fp'||st.rs===0);return{d,v,ok}}
const gLock=m=>!S||S.md>6||m.gls===S.season;
function gTxt(r,st){const d=r.d,f=x=>d.mo==='€'?(x<0?'−':'')+eur(Math.abs(x)):String(x);
  if(d.k==='cup')return['nicht dabei','Runde 1','Viertelfinale','Halbfinale','Finale','Pokalsieger'][r.v||0];
  if(d.k==='loan')return r.v?'Kredit läuft':'schuldenfrei';
  if(d.k==='svg')return(r.v>=0?'+':'')+r.v+' % von +'+d.n+' %';
  if(d.k==='fitn')return r.v+' % (Ziel '+d.n+' %)';
  return d.dir>0?f(r.v)+' von '+f(d.n):f(r.v)+' (Limit '+f(d.n)+')'+(d.l==='Fairplay'?', Rote: '+st.rs:'')}
const mgGoalsLock=()=>mgTx((c,m)=>{if(m.gls===S.season)throw new Error('Die Ziele sind schon festgelegt');m.gls=S.season;return'Die Saisonziele sind jetzt verbindlich'});
const mgGoalX=(slot,id)=>mgTx((c,m)=>{if(gLock(m))throw new Error('Die Saisonziele sind festgelegt und lassen sich nicht mehr ändern');if(!GDEF[id]||GDEF[id].c!==slot||!gOffer(c,slot,S.season).includes(id))return;m['g'+slot]=id;return'Ziel gesetzt: '+GDEF[id].l});
function gProg(r){const d=r.d;if(d.k==='cup')return Math.min(100,(r.v||0)/d.n*100);if(d.k==='loan')return r.ok?100:0;if(d.dir>0){if(d.k==='op'||d.k==='bal'||d.k==='svg'){const lo=d.k==='op'?d.n-6e6:0;return Math.max(0,Math.min(100,(r.v-lo)/(d.n-lo||1)*100))}return Math.max(0,Math.min(100,r.v/(d.n||1)*100))}return r.ok?100:Math.max(0,Math.min(100,d.n/(r.v||1)*100))}
const goalsHTML=(c,m)=>{const st=gSt(c.id,S.season,null,c,m),lk=gLock(m);
  return boardCard(m)+atmoCard(c,m)+rivalCard(c)+GSLOTS.map(sl=>{const sel=gSel(c,m,sl,S.season),r=gRes(sel,st),d=r.d,ids=gOffer(c,sl,S.season);
    return`<div class="card"><b>Ziel: ${GSN[sl]}</b><div class="row" style="flex-wrap:wrap;margin:8px 0;gap:6px">${ids.map(k=>`<button class="${k===sel?'on':''}" ${lk?'disabled':''} onclick="mgGoalX(${sl},'${k}')">${GDEF[k].l}<span class="mut" style="font-size:11px"> · ${GDF[GDEF[k].df]}</span></button>`).join('')}</div><div>${d.d}</div><div style="margin:6px 0">${r.ok?'✅':'⏳'} Stand: <b>${gTxt(r,st)}</b></div><div style="height:6px;border-radius:4px;background:var(--chip);overflow:hidden"><div style="height:100%;width:${Math.round(gProg(r))}%;background:${r.ok?'var(--acc)':'var(--blue)'}"></div></div><div class="mut" style="font-size:12px;margin-top:6px">Belohnung: ${eur(d.rw.m)}, Vertrauen +${d.rw.t}${d.rw.f?', Fans +'+d.rw.f:''}. Bei Verfehlen: Vertrauen −${d.ms.t}${d.ms.f?', Fans −'+d.ms.f:''}.</div></div>`}).join('')
  +(m.gls===S.season?`<div class="card">🔒 <b>Deine Saisonziele sind festgelegt</b> und lassen sich bis zum Saisonende nicht mehr ändern.</div>`:`<div class="card">${gAsk?`<div><b>Alle Ziele wirklich festlegen?</b> Danach sind sie bis zum Saisonende gesperrt.</div><div class="row" style="margin-top:8px"><button class="pri" onclick="gAsk=0;mgGoalsLock()">Ja, festlegen</button><button onclick="gAsk=0;render()">Abbrechen</button></div>`:`<button class="pri" onclick="gAsk=1;render()">🔒 Ziele verbindlich festlegen</button>`}<div class="mut" style="font-size:12px;margin-top:6px">Bis dahin kannst du alle Ziele (auch das Tabellenziel) noch ändern. Spätestens ab Spieltag 7 werden sie automatisch gesperrt. Jede Saison gibt es ein neues Angebot an Zielen. „Finanzen“ zählt nur das Ergebnis aus dem Spielbetrieb, Transfers belasten das Ziel nicht.</div></div>`)};
let gAsk=0;
