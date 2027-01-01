/* Saisonziele: grosser Pool, pro Saison gewuerfeltes Angebot, 4 Bereiche */
const GSLOTS=[2,3,4,5],GSN={2:'Finanzen',3:'Sport',4:'Kader',5:'Pokal & Supercup'};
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
/* Season goal pool v2: thresholds for exactly 30 league fixtures. Legacy IDs
   remain immutable so an already selected goal keeps its target and reward. */
const GLEGACY=new Set(Object.keys(GDEF)),GNEW=[];
function gAdd(id,c,df,l,d,k,n,dir,m,t,f,mo='',opt={}){
  const g=_g(c,df,l,d,k,n,dir,m,t,f,mo);GDEF[id]=Object.assign(g,opt);GNEW.push(id);
}
// Finances: league operations, not player sales or season prizes. Tiered targets.
gAdd('fop1',2,1,'Betriebsplus {n}','Mindestens {n} aus dem Ligaspielbetrieb, ohne Transfers, Pokal- und Saisonprämien.','op',[24e6,12e6,5e6],1,800000,4,0,'€');
gAdd('fop2',2,2,'Betriebsplus {n}','Mindestens {n} aus dem Ligaspielbetrieb, ohne Transfers, Pokal- und Saisonprämien.','op',[29e6,20e6,8e6],1,1800000,7,1,'€');
gAdd('fop3',2,3,'Betriebsplus {n}','Mindestens {n} aus dem Ligaspielbetrieb, ohne Transfers, Pokal- und Saisonprämien.','op',[36e6,26e6,12e6],1,3600000,11,2,'€');
gAdd('fw1',2,1,'Gehaltsquote ≤ {n}','Spielergehälter betragen höchstens {n} der tatsächlichen Ligaspieleinnahmen.', 'wratio',[48,47,54],-1,700000,4,0,'%');
gAdd('fw2',2,2,'Gehaltsquote ≤ {n}','Spielergehälter betragen höchstens {n} der tatsächlichen Ligaspieleinnahmen.', 'wratio',[41,42,48],-1,1500000,7,0,'%');
gAdd('fw3',2,3,'Gehaltsquote ≤ {n}','Spielergehälter betragen höchstens {n} der tatsächlichen Ligaspieleinnahmen.', 'wratio',[36,39,44],-1,3000000,10,1,'%');
gAdd('fd0',2,1,'Ohne offene Schulden','Am Saisonende ist kein Kredit und keine ausstehende Transfer-Kaufrate mehr offen.','debt',0,-1,500000,4,0,'€');
gAdd('fr1',2,2,'Liquiditätsreserve','Vor Saisonprämien mindestens {n} Spieltage Spielergehälter verfügbar haben, nach Abzug der nächsten offenen Kaufraten.', 'reserve',[34,33,26],1,1600000,7,1);
gAdd('fr2',2,3,'Starke Liquidität','Vor Saisonprämien mindestens {n} Spieltage Spielergehälter verfügbar haben, nach Abzug der nächsten offenen Kaufraten.', 'reserve',[43,40,30],1,3000000,10,1);
// Sport: all achievements below count league fixtures only, including
// individual scorers and cards attributed to the actual team in the event.
for(const [i,n,m] of [[1,38,800000],[2,48,1800000],[3,58,3500000]])gAdd('sg'+i,3,i,'{n} Ligatore','Mindestens {n} Tore in der Liga.','gf',n,1,m,3+i,2+i);
for(const [i,n,m] of [[1,9,800000],[2,13,1800000],[3,16,3600000]])gAdd('sw'+i,3,i,'{n} Ligasiege','Mindestens {n} Siege in der Liga.','w',n,1,m,3+i*2,2+i);
for(const [i,n,m] of [[1,33,800000],[2,44,1900000],[3,54,3500000]])gAdd('sp'+i,3,i,'{n} Ligapunkte','Mindestens {n} Punkte aus 30 Ligaspielen.','pts',n,1,m,3+i,2+i);
for(const [i,n,m] of [[1,54,800000],[2,44,1900000],[3,36,3500000]])gAdd('sd'+i,3,i,'Max. {n} Gegentore','Höchstens {n} Gegentore in der Liga.','ga',n,-1,m,3+i,1+i);
for(const [i,n,m] of [[1,5,800000],[2,8,1800000],[3,11,3300000]])gAdd('scs'+i,3,i,'{n} weiße Westen','In mindestens {n} Ligaspielen ohne Gegentor bleiben.','cs',n,1,m,3+i,2+i);
gAdd('sh1',3,1,'5 Heimsiege','Mindestens 5 Siege in 15 Liga-Heimspielen.','hw',5,1,700000,4,4);
gAdd('sh2',3,2,'7 Heimsiege','Mindestens 7 Siege in 15 Liga-Heimspielen.','hw',7,1,1500000,6,5);
gAdd('sa2',3,2,'6 Auswärtssiege','Mindestens 6 Siege in 15 Liga-Auswärtsspielen.','aw',6,1,1700000,6,4);
gAdd('sa3',3,3,'8 Auswärtssiege','Mindestens 8 Siege in 15 Liga-Auswärtsspielen.','aw',8,1,3100000,9,6);
gAdd('ss2',3,2, '4 Siege in Serie','Mindestens 4 Ligasiege in Folge.','ws',4,1,1300000,5,4);
gAdd('ss3',3,3,'5 Siege in Serie','Mindestens 5 Ligasiege in Folge.','ws',5,1,2900000,8,6);
gAdd('su2',3,2,'6 Spiele ungeschlagen','Mindestens 6 Ligaspiele in Folge ohne Niederlage.','us',6,1,1600000,6,4);
gAdd('su3',3,3,'9 Spiele ungeschlagen','Mindestens 9 Ligaspiele in Folge ohne Niederlage.','us',9,1,3000000,8,6);
gAdd('st1',3,1,'Torjäger · 11 Tore','Ein Spieler erzielt für deinen Verein mindestens 11 Ligatore.','lgTop',11,1,900000,4,3);
gAdd('st3',3,3,'Torjäger · 19 Tore','Ein Spieler erzielt für deinen Verein mindestens 19 Ligatore.','lgTop',19,1,3200000,8,6);
gAdd('sv2',3,2,'Vorlagengeber · 9','Ein Spieler erzielt mindestens 9 Liga-Assists für deinen Verein.','lgAst',9,1,1700000,6,4);
gAdd('sfp1',3,1,'Fairplay · 65 Gelbe / 5 Rote','Maximal 65 Gelbe und 5 Rote Karten in der Liga.','lgY',65,-1,700000,5,2,'',{redMax:5});
gAdd('sfp2',3,2, 'Fairplay · {n} Gelbe / 3 Rote','Maximal {n} Gelbe und 3 Rote Karten in der Liga.','lgY',[61,57,54],-1,1600000,8,3,'',{redMax:3});
gAdd('sfp3',3,3, 'Fairplay · {n} Gelbe / 2 Rote','Maximal {n} Gelbe und 2 Rote Karten in der Liga.','lgY',[55,53,51],-1,3000000,10,4,'',{redMax:2});
// Squad management and actual youth development.
gAdd('ka1',4,1,'Kader-Ø {n}','Die besten 16 Spieler haben am Saisonende im Schnitt mindestens Stärke {n}.', 'avg',[77,74,68],1,700000,4,1);
gAdd('ka2',4,2,'Kader-Ø {n}','Die besten 16 Spieler haben am Saisonende im Schnitt mindestens Stärke {n}.','avg',[79,75,69],1,1600000,6,2);
gAdd('ka3',4,3,'Kader-Ø {n}','Die besten 16 Spieler haben am Saisonende im Schnitt mindestens Stärke {n}.', 'avg',[80.5,76,70],1,3100000,9,3);
gAdd('kg2',4,2,'Kaderstärke +{n}','Verbessere den Ø der besten 16 Spieler gegenüber dem ersten Ligaspieltag um mindestens {n} Stärkepunkte.', 'avgDelta',0.5,1,1500000,6,2);
gAdd('kg3',4,3,'Kaderstärke +{n}','Verbessere den Ø der besten 16 Spieler gegenüber dem ersten Ligaspieltag um mindestens {n} Stärkepunkte.', 'avgDelta',1,1,3000000,9,3);
gAdd('kv2',4,2,'Kaderwert +{n}','Gesamtmarktwert des Kaders mindestens {n} höher als vor dem ersten Ligaspieltag.', 'valueDelta',6,1,1600000,6,2,'%');
gAdd('kv3',4,3,'Kaderwert +{n}','Gesamtmarktwert des Kaders mindestens {n} höher als vor dem ersten Ligaspieltag.', 'valueDelta',[12,14,16],1,3000000,9,3,'%');
gAdd('ky1',4,1,'{n} U23-Talente','Mindestens {n} Spieler unter 23 Jahren mit Stärke 60 oder höher am Saisonende.', 'u23',[3,3,2],1,700000,4,2);
gAdd('ky2',4,2,'{n} U23-Talente','Mindestens {n} Spieler unter 23 Jahren mit Stärke 60 oder höher am Saisonende.', 'u23',[4,5,4],1,1500000,6,3);
gAdd('ky3',4,3,'{n} U23-Talente','Mindestens {n} Spieler unter 23 Jahren mit Stärke 60 oder höher am Saisonende.', 'u23',[6,7,6],1,3000000,9,4);
gAdd('ku1',4,1,'Jugend fördern · {n} Spiele','In mindestens {n} Ligaspielen spielt ein U21-Spieler wenigstens 45 Minuten.', 'youthDays',[5,15,20],1,800000,4,2);
gAdd('ku2',4,2,'Jugend fördern · {n} Spiele','In mindestens {n} Ligaspielen spielt ein U21-Spieler wenigstens 45 Minuten.', 'youthDays',[8,25,25],1,1800000,6,3);
gAdd('ku3',4,3,'Jugend fördern · {n} Spiele','In mindestens {n} Ligaspielen spielt ein U21-Spieler wenigstens 45 Minuten.', 'youthDays',[28,30,30],1,3300000,9,5);
gAdd('kf2',4,2,'Fit durch die Saison','Ø Fitness der besten 16 Spieler am Ende mindestens {n}.', 'fitn',[88,85,85],1,1500000,5,2,'%');
gAdd('kb1',4,1,'Breiter Kader','Mindestens 18 Spieler, davon 2 Torhüter, am Saisonende unter Vertrag.','depth',1,1,600000,4,1);
// Cup: a free bye is never a victory; attainable alternatives for every league.
gAdd('pc1',5,1,'Pokal-Auftakt','Im ersten tatsächlich ausgetragenen Pokalspiel höchstens {n} Gegentore.', 'cupFirstGa',[1,2,4],-1,500000,3,2);
gAdd('pg1',5,1,'{n} Pokaltore','Mindestens {n} Tore im Pokal in regulärer Spielzeit erzielen; Elfmeterschießen zählt nicht.','cupGF',[2,1,1],1,500000,3,2);
gAdd('pg2',5,2,'{n} Pokaltore','Mindestens {n} Tore im Pokal in regulärer Spielzeit erzielen; Elfmeterschießen zählt nicht.','cupGF',[5,3,1],1,1100000,5,3);
gAdd('pc2',5,2,'Pokal: ordentlich auftreten','Im ersten tatsächlich ausgetragenen Pokalspiel höchstens mit {n} Toren Differenz verlieren.', 'cupFirstMargin',[-1,0,2],-1,1000000,5,3);
gAdd('pw2',5,2,'Pokal: {n} Siege','Mindestens {n} tatsächlich gewonnene Pokalpartien, inklusive Elfmeterschießen, ohne Freilose.','cupWins',[2,1,1],1,1500000,6,4);
gAdd('pw3',5,3,'Pokal: {n} Siege','Mindestens {n} tatsächlich gewonnene Pokalpartien, inklusive Elfmeterschießen, ohne Freilose.','cupWins',[3,2,1],1,2800000,9,7);
gAdd('ps3',5,3,'Supercup-Ticket','Qualifiziere dich für den nächsten Supercup: Meister der Liga 1, Pokalsieger oder Liga-1-Vizemeister beim Double.','scTicket',1,1,3500000,10,7,'',{special:true});
gAdd('pt3',5,3,'Pokalsieger','Gewinne den Pokal.','cupStage',7,1,5000000,12,10,'',{special:true});
function gDef(id,lg=2){
  const d=GDEF[id];if(!d)return null;const n=Array.isArray(d.n)?d.n[cl(+lg||2,1,3)-1]:d.n;
  const txt=d.mo==='€'?eur(n):d.mo==='%'?n.toLocaleString('de-DE',{maximumFractionDigits:1})+' %':n.toLocaleString('de-DE',{maximumFractionDigits:1});
  if(d.k==='cupFirstMargin'&&n<=0)return {...d,n,l:n===-1?'Pokalauftakt gewinnen':'Pokalauftakt nicht verlieren',d:n===-1?'Gewinne dein erstes tatsächlich ausgetragenes Pokalspiel in der regulären Spielzeit.':'Verliere dein erstes tatsächlich ausgetragenes Pokalspiel nicht in regulärer Spielzeit.'};
  return {...d,n,l:d.k==='cupWins'?'Pokal: '+n+' '+(n===1?'Sieg':'Siege'):d.l.replaceAll('{n}',txt),d:d.d.replaceAll('{n}',txt)};
}
const _h=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const _rg=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
/* Deterministic Fisher-Yates: the same options on Safari, Chrome and PC. */
function gLegacyOffer(c,sl,season){const ids=[...GLEGACY].filter(k=>GDEF[k].c===sl),r=_rg(_h(c.id+'|'+season+'|'+sl)),sh=ids.slice().sort(()=>r()-.5),n=sl===5?4:5,out=[];
  [1,2,3].forEach(df=>{const x=sh.find(k=>GDEF[k].df===df&&!out.includes(k));if(x)out.push(x)});sh.forEach(k=>{if(out.length<Math.min(n,ids.length)&&!out.includes(k))out.push(k)});return out.sort((a,b)=>GDEF[a].df-GDEF[b].df||GDEF[a].rw.m-GDEF[b].rw.m)}
function gOldSeason(m,season){return m?.gver!==2&&(m?.gls===season||(S?.season===season&&S.md>1&&(m?.goalRun?.season!==season||m?.goalRun?.first!==1)))}
function gOffer(c,sl,season,m=c.mg||{}){
  const stored=m?.['g'+sl],keep=GDEF[stored]?.c===sl?stored:null;
  if(gOldSeason(m,season)){const out=gLegacyOffer(c,sl,season);return keep&&!out.includes(keep)?[keep,...out]:out}
  const lg=lgOf(c.id),r=_rg(_h('v2|'+c.id+'|'+season+'|'+sl)),sh=GNEW.filter(k=>GDEF[k].c===sl),out=[],families=new Set();for(let i=sh.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[sh[i],sh[j]]=[sh[j],sh[i]]}
  const take=k=>{if(k&&!out.includes(k)){out.push(k);families.add(GDEF[k].k)}};
  // Always include a credible option in each difficulty. Liga 3 has fewer cup
  // wins, so a first-game target is the medium choice and a real win is hard.
  const allowed=k=>sl!==5||(lg!==3||!['pw2','pg1'].includes(k))&&(lg===1||k!=='pt3');
  for(const df of [1,2,3]){
    const pick=sl===5&&df===3?'pw3':sh.find(k=>allowed(k)&&GDEF[k].df===df&&!families.has(GDEF[k].k))||sh.find(k=>allowed(k)&&GDEF[k].df===df);take(pick);
  }
  if(sl===5)take('ps3');
  for(const k of sh)if(out.length<5&&allowed(k)&&!families.has(GDEF[k].k))take(k);
  for(const k of sh)if(out.length<5&&allowed(k))take(k);
  if(keep&&!out.includes(keep))take(keep);
  return out.sort((a,b)=>GDEF[a].df-GDEF[b].df||GDEF[a].rw.m-GDEF[b].rw.m||(a<b?-1:a>b?1:0));
}
const gSel=(c,m,sl,season)=>{const v=m['g'+sl];return GDEF[v]?.c===sl?v:gOffer(c,sl,season,m)[0]};
const gAvg=c=>{const ps=(c.players||[]).slice().sort((a,b)=>b.s-a.s).slice(0,16);return ps.length?Math.round(ps.reduce((n,p)=>n+p.s,0)/ps.length*10)/10:0};
function gRecordLeague(c,original,day,season,facts){
  if(!c.owner)return;const m=c.mg||MGD(c);let q=m.goalRun;
  if(!q||q.season!==season){q={season,first:day,last:0,games:0,youth:0,income:0,wages:0,baseAvg:gAvg(original||c),baseValue:(original||c).players.reduce((n,p)=>n+p.v,0)}}
  if(q.last>=day)return;q.last=day;q.games++;q.youth+=facts?.youth?1:0;q.income+=Math.max(0,c.fin?.[0]||0);q.wages+=Math.max(0,c.fx?.wage||0);
  m.goalRun=q;if(day===1&&m.gls!==season)m.gver=2;c.mg=m;
}
/* Statistik der laufenden Saison */
function gSt(id,season,extra,c,m,positions=null){
  const o={gf:0,ga:0,hw:0,aw:0,w:0,d:0,l:0,pts:0,cs:0,gd:0,ws:0,us:0,lg:lgOf(id),lgTop:0,lgAst:0,lgY:0,lgR:0},seq=[],scorers={},assists={};
  Object.values(md||{}).filter(x=>x.season===season&&(!x.ko||Date.now()>=x.ko+LIVE||extra)).sort((a,b)=>a.md-b.md).forEach(x=>x.r.forEach(r=>seq.push(r)));
  (extra||[]).forEach(r=>seq.push(r));
  let w=0,u=0;seq.forEach(r=>{let f,a,home;if(r[0]===id){f=r[2];a=r[3];home=1}else if(r[1]===id){f=r[3];a=r[2];home=0}else return;
    o.gf+=f;o.ga+=a;if(a===0)o.cs++;
    for(const e of r[4]||[]){if(+e[2]!==Number(!home))continue;if(e[1]==='g'){if(e[3])scorers[e[3]]=(scorers[e[3]]||0)+1;if(e[5])assists[e[5]]=(assists[e[5]]||0)+1}else if(e[1]==='y')o.lgY++;else if(e[1]==='r')o.lgR++}
    if(f>a){o.w++;o.pts+=3;if(home)o.hw++;else o.aw++;w++;u++}else if(f===a){o.d++;o.pts++;w=0;u++}else{o.l++;w=0;u=0}
    o.ws=Math.max(o.ws,w);o.us=Math.max(o.us,u)});
  o.gd=o.gf-o.ga;o.lgTop=Math.max(0,...Object.values(scorers));o.lgAst=Math.max(0,...Object.values(assists));
  o.top=Math.max(0,...c.players.map(p=>p.gl||0));o.ast=Math.max(0,...c.players.map(p=>p.as||0));
  o.ys=c.players.reduce((t,p)=>t+(p.ys||0),0);o.rs=c.players.reduce((t,p)=>t+(p.rs||0),0);
  o.op=m.op||0;o.bal=c.budget;o.loan=m.loan?1:0;o.wage=c.players.reduce((s,p)=>s+wage(p),0);
  const tv=c.players.reduce((s,p)=>s+p.v,0);o.svg=m.sv0?Math.round((tv/m.sv0-1)*100):0;
  const top16=c.players.slice().sort((a,b)=>b.s-a.s).slice(0,16);o.avg=top16.length?Math.round(top16.reduce((s,p)=>s+p.s,0)/top16.length*10)/10:0;
  o.y21=c.players.filter(p=>p.a<=21&&p.s>=58).length;o.top1=Math.max(0,...c.players.map(p=>p.s));
  o.fitn=top16.length?Math.round(top16.reduce((s,p)=>s+(p.ft??100),0)/top16.length):100;
  o.cup=0;try{const cu=CUPS['s'+season];if(cu){const rd=cu.rd||{};for(let k=1;k<=CUPK;k++){const q=rd[k];if(q&&((q.ms||[]).some(x=>x[0]===id||x[1]===id)||(q.bye||[]).includes(id)))o.cup=k}if(cu.win===id)o.cup=CUPK+1}}catch(e){}
  const q=m.goalRun?.season===season&&m.goalRun.first===1?m.goalRun:null;
  o.wratio=q&&q.income>0?Math.round(q.wages/q.income*1000)/10:null;
  o.avgDelta=q?Math.round((o.avg-q.baseAvg)*10)/10:null;
  o.valueDelta=q&&q.baseValue>0?Math.round((tv/q.baseValue-1)*1000)/10:null;
  o.youthDays=q?q.youth:null;o.u23=c.players.filter(p=>p.a<23&&p.s>=60).length;
  o.squadCount=c.players.length;o.gks=c.players.filter(p=>p.p==='GK').length;o.depth=Number(o.squadCount>=18&&o.gks>=2);
  const unpaid=(c.installments||[]).filter(r=>r.dir==='out'&&(r.paid||0)<2),next=unpaid.reduce((n,r)=>n+Math.max(0,r.next??(r.paid===0?r.r2||0:r.r3||0)),0);
  o.debt=(m.loan?Math.round(m.loan.amt*m.loan.left/NMD/1000)*1000:0)+unpaid.reduce((n,r)=>n+(r.paid===0?(r.r2||0)+(r.r3||0):(r.r3||0)),0);
  o.reserve=o.wage>0?Math.round((c.budget-next)/o.wage*10)/10:0;
  // Cup goals use actual games and the shootout winner; a bye is not a win.
  const cu=CUPS?.['s'+season],rd=cu?.rd||{};o.cupGF=0;o.cupWins=0;o.cupStage=0;o.cupFirstGa=null;o.cupFirstMargin=null;
  let completedWinner=null;
  for(let k=1;k<=CUPK;k++){const round=rd[k];if(!round||(!extra&&round.ko&&Date.now()<round.ko+LIVE))continue;
    if((round.bye||[]).includes(id))o.cupStage=Math.max(o.cupStage,k+1);
    for(const r of round.ms||[]){const win=r[2]===r[3]?(r[6]?(r[6][0]>r[6][1]?r[0]:r[1]):null):(r[2]>r[3]?r[0]:r[1]);if(k===CUPK)completedWinner=win;
      if(r[0]!==id&&r[1]!==id)continue;const home=r[0]===id,gf=r[home?2:3],ga=r[home?3:2];
      if(o.cupFirstGa===null){o.cupFirstGa=ga;o.cupFirstMargin=ga-gf}
      o.cupGF+=gf;o.cupStage=Math.max(o.cupStage,k+(win===id?1:0));if(win===id)o.cupWins++;
    }
  }
  if(completedWinner===null&&cu?.win&&(!rd[CUPK]?.ko||extra||Date.now()>=rd[CUPK].ko+LIVE))completedWinner=cu.win;
  const T=positions?null:table(1),leader=positions?IDS.find(k=>lgOf(k)===1&&positions[k]===1):T?.find((r,i)=>i===0&&r.sp)?.id,runner=positions?IDS.find(k=>lgOf(k)===1&&positions[k]===2):T?.[1]?.sp?T[1].id:null;
  o.scTicket=Number((!positions||completedWinner)&&(completedWinner===id||leader===id||(completedWinner&&completedWinner===leader&&runner===id)));
  return o}
function gRes(gid,st){const d=gDef(gid,st.lg),v=st[d.k],known=typeof v==='number'&&Number.isFinite(v),ok=known&&(d.dir>0?v>=d.n:v<=d.n)&&(gid!=='fp'||st.rs===0)&&(d.redMax==null||st.lgR<=d.redMax);return{d,v,ok,known}}
const gLock=m=>!S||S.md>6||m.gls===S.season;
function gTxt(r,st){const d=r.d,f=x=>d.mo==='€'?(x<0?'−':'')+eur(Math.abs(x)):d.mo==='%'?x.toLocaleString('de-DE',{maximumFractionDigits:1})+' %':x.toLocaleString('de-DE',{maximumFractionDigits:1});
  if(!r.known&&r.known!==undefined)return 'Noch keine Messdaten';
  if(d.k==='cup'||d.k==='cupStage')return ['nicht dabei','Runde 1','Runde 2','Achtelfinale','Viertelfinale','Halbfinale','Finale','Pokalsieger'][r.v||0];
  if(d.k==='loan')return r.v?'Kredit läuft':'schuldenfrei';
  if(d.k==='debt')return r.v?'Offene Schulden: '+f(r.v):'Schuldenfrei';
  if(d.k==='depth')return st.squadCount+' / 18 Spieler · '+st.gks+' / 2 TW';
  if(d.k==='scTicket')return r.ok?'Aktuell auf Qualifikationskurs':'Noch offen';
  if(d.k==='cupFirstMargin')return r.v<0?'Auftaktsieg mit '+(-r.v)+' Tor'+(r.v===-1?'':'en')+' Differenz':r.v===0?'Auftakt unentschieden':'Niederlage mit '+r.v+' Tor'+(r.v===1?'':'en')+' Differenz (max. '+d.n+')';
  if(d.k==='avgDelta'||d.k==='valueDelta'||d.k==='svg')return (r.v>=0?'+':'')+(d.k==='svg'?r.v+' %':f(r.v))+' von +'+(d.k==='svg'?d.n+' %':f(d.n));
  if(d.k==='fitn')return r.v+' % (Ziel '+d.n+' %)';
  if(d.k==='reserve')return f(r.v)+' Gehaltsspieltage (Ziel '+f(d.n)+')';
  return d.dir>0?f(r.v)+' von '+f(d.n):f(r.v)+' (Limit '+f(d.n)+')'+(d.redMax!=null?', Rote: '+st.lgR+' / '+d.redMax:d.l==='Fairplay'?', Rote: '+st.rs:'')}
const mgGoalsLock=()=>mgTx((c,m)=>{if(gLock(m))throw new Error('Die Ziele sind schon festgelegt');const legacy=gOldSeason(m,S.season);GSLOTS.forEach(sl=>m['g'+sl]=gSel(c,m,sl,S.season));m.gls=S.season;if(!legacy)m.gver=2;return'Die Saisonziele sind jetzt verbindlich'});
const mgGoalX=(slot,id)=>mgTx((c,m)=>{if(gLock(m))throw new Error('Die Saisonziele sind festgelegt und lassen sich nicht mehr ändern');if(!GDEF[id]||GDEF[id].c!==slot||!gOffer(c,slot,S.season,m).includes(id))return;const legacy=gOldSeason(m,S.season);m['g'+slot]=id;if(!legacy)m.gver=2;return'Ziel gesetzt: '+gDef(id,lgOf(c.id)).l});
function gProg(r){const d=r.d;if(r.known===false)return 0;if(d.k==='cup'||d.k==='cupStage')return Math.min(100,(r.v||0)/d.n*100);if(['loan','debt','depth','scTicket'].includes(d.k))return r.ok?100:0;if(d.dir>0){if(d.k==='op'&&d.n<=0){const lo=d.n-6e6;return cl((r.v-lo)/(d.n-lo)*100,0,100)}return cl(r.v/(d.n||1)*100,0,100)}return r.ok?100:cl(d.n/(r.v||1)*100,0,100)}
/* Saisonziele-Dashboard: Selection, lock, outcomes and prizes still use the original rules. */
const hcGoalRankOptions=[['1','Meister',10],['2','Aufstieg / Top 2',7],['3','Top 3',6],['6','Top 6',3],['9','Top 9',1.5],['12','Top 12',.6],['14','Klassenerhalt',.3]];
const hcGoalRankPrize=(rank,lg)=>Math.round(({1:10e6,2:7e6,3:6e6,6:3e6,8:1.5e6,9:1.5e6,10:.6e6,12:.6e6,14:.3e6}[rank]||0)*PZL[lg]);
const hcGoalIcon={2:'cash',3:'pitch',4:'people',5:'trophy'};
const hcGoalStatus=(ok,waiting=false)=>`<span class="hc-goal-status ${waiting?'waiting':ok?'good':'pending'}">${waiting?'Noch offen':ok?'Im Soll':'Offen'}</span>`;
const hcGoalReward=(reward,miss)=>`<div class="hc-goal-reward"><span>${hcI('cash')}<b>${eur(reward.m)}</b><small>Prämie</small></span><span><b>+${reward.t}</b><small>Vertrauen</small></span><span><b>+${reward.f}</b><small>Fans</small></span></div><p class="hc-goal-penalty">Bei Verfehlen: Vertrauen −${miss.t}${miss.f?', Fans −'+miss.f:''}</p>`;
function hcGoalChoices(items){return `<details class="hc-goal-choices"><summary>Ziel auswählen ${hcI('down')}</summary><div class="hc-goal-options">${items.join('')}</div></details>`}
function hcGoalOption(label,prize,selected,action,df=''){return `<button class="hc-goal-option ${selected?'on':''}" aria-pressed="${selected?'true':'false'}" onclick="${action}"><span><b>${esc(label)}</b>${df?'<small>'+esc(df)+'</small>':''}</span><strong>${eur(prize)}</strong></button>`}
const goalsHTML=(c,m,includeExtras=true)=>{
  const st=gSt(c.id,S.season,null,c,m),lk=gLock(m),lg=lgOf(c.id),tb=table(lg),place=tb.findIndex(x=>x.id===c.id)+1,played=tb.find(x=>x.id===c.id)?.sp||0,rank=+m.goal,rankOk=!!played&&place>0&&place<=rank,rankPrize=hcGoalRankPrize(rank,lg),rankText=(x,l)=>+x===2&&lg===1?'Top 2':+x===14&&lg===3?'Top 14':l,rankLabel=rankText(rank,hcGoalRankOptions.find(x=>+x[0]===rank)?.[1]||('Top '+rank));
  const items=GSLOTS.map(sl=>{const sel=gSel(c,m,sl,S.season);return{sl,sel,r:gRes(sel,st),ids:gOffer(c,sl,S.season,m)}});
  // Live results can already be in the database. Do not expose their derived values before full time.
  const now=Date.now(),own=r=>r[0]===c.id||r[1]===c.id,updating=Object.values(md||{}).some(x=>x.season===S.season&&x.ko&&now<x.ko+LIVE&&(x.r||[]).some(own))||Object.values(CUPS?.['s'+S.season]?.rd||{}).some(x=>x.ko&&now<x.ko+LIVE&&((x.ms||[]).some(own)||(x.bye||[]).includes(c.id)));
  const total=rankPrize+items.reduce((sum,x)=>sum+x.r.d.rw.m,0),inTarget=Number(rankOk)+items.filter(x=>x.r.ok).length;
  const header=hcPageSignal('star','SAISONZIELE · SAISON '+S.season,lk?'Verbindliche Saisonziele':'Dein Weg zum Saisonziel',[['Aktuell im Soll',updating?'–':inTarget+' / 5','positive'],['Mögliche Prämien',eur(total)],['Auswahl',lk?'Gesperrt':'Noch änderbar']],'img/club-overview/goals.webp','Spieltag '+S.md+' · Auswertung am Saisonende');
  const rankCard=`<article class="hc-goal-card"><div class="hc-goal-card-head"><span class="hc-goal-icon">${hcI('chart')}</span><div><small>Ziel 1: Tabellenplatz</small><h3>${esc(rankLabel)}</h3></div>${hcGoalStatus(rankOk,!played)}</div><p class="hc-goal-desc">Die Abschlusstabelle entscheidet über die Prämie.</p><div class="hc-goal-rank"><span><small>Aktuell</small><b>${played&&place?'Platz '+place:'–'}</b></span><span><small>Ziel</small><b>Top ${rank}</b></span></div>${hcGoalReward({m:rankPrize,t:10,f:4},{t:15,f:3})}${lk?'':hcGoalChoices(hcGoalRankOptions.map(([v,label])=>hcGoalOption(rankText(v,label),hcGoalRankPrize(+v,lg),rank===+v,"mgGoal('"+v+"')")))}</article>`;
  const legacySelected=items.some(x=>GLEGACY.has(x.sel))&&!gOldSeason(m,S.season);
  const cards=items.map(({sl,sel,r,ids})=>{const d=r.d,legacy=GLEGACY.has(sel)&&!gOldSeason(m,S.season),limit=d.dir<0&&d.n>0&&r.known,remain=limit?Math.max(0,Math.min(100,(d.n-r.v)/d.n*100)):gProg(r),pct=(sel==='fp'&&st.rs)||(d.redMax!=null&&st.lgR>d.redMax)?0:Math.round(remain);
    return `<article class="hc-goal-card"><div class="hc-goal-card-head"><span class="hc-goal-icon">${hcI(hcGoalIcon[sl])}</span><div><small>Ziel: ${GSN[sl]}</small><h3>${esc(d.l)}</h3></div>${hcGoalStatus(r.ok,updating||!r.known)}</div><p class="hc-goal-desc">${esc(d.d)}</p><div class="hc-goal-progress"><span><small>${limit?'Aktueller Stand · Limit':'Aktueller Stand'}</small><b>${updating?'Nach Abpfiff verfügbar':esc(gTxt(r,st))}</b></span><div class="hc-goal-bar" role="progressbar" aria-label="${limit?'Verbleibender Spielraum':'Aktueller Fortschritt'}" aria-valuenow="${updating?0:pct}" aria-valuemin="0" aria-valuemax="100"><i class="${!updating&&r.ok?'good':''}" style="width:${updating?0:pct}%"></i></div></div><div class="hc-goal-difficulty"><small>Schwierigkeit</small><b data-level="${d.df}">${legacy?'Bisherige Auswahl':d.special?'Prestige-Ziel':GDF[d.df]}</b></div>${hcGoalReward(d.rw,d.ms)}${lk?'':hcGoalChoices(ids.map(k=>{const d=gDef(k,lg);return hcGoalOption(d.l,d.rw.m,k===sel,"mgGoalX("+sl+",'"+k+"')",GLEGACY.has(k)&&!gOldSeason(m,S.season)?'Bisher gewählt':d.special?'Prestige-Ziel':GDF[d.df])}))}</article>`;
  }).join('');
  const lock=lk?`<section class="hc-goal-lock"><b>🔒 Saisonziele sind verbindlich</b><span>Die Auswahl ist bis zum Saisonende gesperrt.</span></section>`:`<section class="hc-goal-lock"><b>${gAsk?'Alle Ziele wirklich festlegen?':'Ziele verbindlich festlegen'}</b><span>${gAsk?'Danach sind auch Tabellenziele bis zum Saisonende gesperrt.':'Bis Spieltag 6 kannst du deine Ziele ändern. Ab Spieltag 7 wird die Auswahl automatisch gesperrt.'}</span><div>${gAsk?`<button class="pri" onclick="gAsk=0;mgGoalsLock()">Ja, festlegen</button><button onclick="gAsk=0;render()">Abbrechen</button>`:`<button class="pri" onclick="gAsk=1;render()">🔒 Ziele verbindlich festlegen</button>`}</div></section>`;
  return (includeExtras?boardCard(m)+atmoCard(c,m)+rivalCard(c):'')+`<section class="hc-goals-page">${header}<p class="hc-goal-intro">30 Ligaspiele · Sportziele zählen nur die Liga. Prämien werden am Saisonende anhand der tatsächlichen Ergebnisse abgerechnet.${legacySelected?' Bereits gewählte bisherige Ziele bleiben mit ihren Prämien erhalten.':''}</p><div class="hc-goal-grid">${rankCard}${cards}</div>${lock}</section>`;
};
let gAsk=0;
