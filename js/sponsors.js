/* Sponsoren-Pyramide (nur mit Schalter "Stadion-System"): 28 Plätze auf 7 Stufen, Angebote, Gegenangebot, Hauptsponsor mit Pokal und Saisonziel */
const SYT=[['h','Hauptsponsor',1,180000],['t','Top-Sponsor',2,65000],['e','Exklusiv-Sponsor',3,36000],['p','Premium-Sponsor',4,25000],['a','Ausrüstersponsor',5,17000],['v','TV-Sponsor',6,14000],['b','Bandensponsor',7,11000]];
const SYK=SYT.map(x=>x[0]),SYB={},SYN={},SYP={};SYT.forEach(([k,n,p,b])=>{SYB[k]=b;SYN[k]=n;SYP[k]=p});
const SYCAT={h:[],t:[],e:[],p:[],a:[],v:[],b:[]};
/* Firmen: bisherige 26 (mit Profil) plus neue, frei erfunden. Format Name|Branche|Stadt */
const SYNEW=`e|Elbtal Brauhaus|Getränke|Dresden
e|Hanse Logistik|Logistik|Bremen
e|Mosel Weine|Getränke|Trier
e|Solaris Haustechnik|Handwerk|Ulm
e|Brenner Autoteile|Automobil|Kassel
e|Nordsee Fisch|Lebensmittel|Cuxhaven
p|Kiefer Möbel|Möbel|Rosenheim
p|Alpenmilch|Lebensmittel|Kempten
p|Rotor Windkraft|Energie|Husum
p|Lindner Reisen|Reisen|Münster
p|Hellmann Pharma|Pharma|Darmstadt
p|Stahlbau Krause|Industrie|Salzgitter
p|Vorwerk Bäcker|Lebensmittel|Paderborn
p|Feuerstein Grill|Gastronomie|Würzburg
p|Quellfrisch|Getränke|Fulda
p|Optik Weitblick|Optik|Jena
p|Delta Versand|Logistik|Erfurt
p|Kupferhof Bau|Bau|Magdeburg
p|Sonnenhof Bio|Lebensmittel|Freiburg
p|Rheinfähre Touristik|Reisen|Koblenz
a|Falke Sportswear|Sportartikel|Herzogenaurach
a|Nordwind Outdoor|Outdoor|Flensburg
a|Pitchline|Sportartikel|Hamburg
a|Sprint Labs|Sportartikel|Karlsruhe
a|Dribble Wear|Sportmode|Köln
a|Kickoff Gear|Sportartikel|Bielefeld
a|Gamma Athletics|Sportartikel|Stuttgart
a|Tackle Pro|Sportartikel|Bochum
a|Volt Sport|Sportartikel|Leipzig
a|Libero Textil|Sportmode|Augsburg
v|Kanal Eins Media|Medien|Köln
v|Sportwelle Radio|Medien|Hamburg
v|Regio TV|Medien|Hannover
v|Streamfeld|Streaming|Berlin
v|Anpfiff Plus|Streaming|München
v|Pixelwerk Medien|Medien|Leipzig
v|Funkhaus Nord|Medien|Rostock
v|Livebild|Medien|Frankfurt
v|Studio Südwest|Medien|Saarbrücken
v|Fanzone TV|Medien|Dortmund
v|Wellenreiter Radio|Medien|Kiel
v|Tribüne Online|Medien|Stuttgart
v|Clip Express|Streaming|Düsseldorf
v|Highlight Box|Streaming|Nürnberg
v|Sendeturm|Medien|Mainz
v|Echtzeit News|Medien|Bonn
v|Nachspielzeit|Medien|Essen
v|Bildgewalt|Medien|Chemnitz
b|Bäckerei Hoffmann|Lebensmittel|Gießen
b|Autohaus Lenz|Automobil|Kassel
b|Volksbank Mittelland|Bank|Gera
b|Klempner Brandt|Handwerk|Oldenburg
b|Pizzeria Napoli|Gastronomie|Essen
b|Taxi Zentrale|Dienstleistung|Wuppertal
b|Apotheke am Markt|Gesundheit|Halle
b|Reisebüro Sonnenschein|Reisen|Kiel
b|Metzgerei Kramer|Lebensmittel|Ulm
b|Gärtnerei Grünweg|Gartenbedarf|Bamberg
b|Fahrschule Tempo|Dienstleistung|Siegen
b|Tischlerei Eiche|Handwerk|Gießen
b|Elektro Funk|Handwerk|Plauen
b|Getränkehandel Durst|Getränke|Hagen
b|Immobilien Eck|Immobilien|Lübeck
b|Druckerei Schwarz|Dienstleistung|Zwickau
b|Schlüsseldienst Fix|Dienstleistung|Kaiserslautern
b|Eiscafé Venezia|Gastronomie|Passau
b|Fit am Ring|Fitness|Hockenheim
b|Blumen Rosenthal|Handel|Weimar`;
(function(){
  const old={h:['Rheinstahl AG','Kraftwerk Bank','Blauwerk Telekom','Hansa Versicherung','Nordlicht Energie','Drive Autohaus'],t:['Sonnental Brauerei','Maxx Getränke','Fortuna Mobile','Pro Immobilien','Nova Bank','Technoflex','Bauhaus Süd','Vita Fit Group'],e:['Pixel Games','Gartenfreund','Aqua Pura','Bergquell','Kaiser Tee','Lumo Energy'],a:['Vektor Sports','Aeroflex','Kicker Gear','Lionline','Stride Athletics','Torwerk']};
  Object.keys(old).forEach(k=>old[k].forEach(n=>{SYCAT[k].push(n);const s=SPC[n];if(s&&s.fl==null)s.fl=Math.round(cl(5+((+s.wf||1)-.7)*20,5,20))}));
  const PAL=[['#1fb6a6','#0b5d66'],['#2f5fb3','#12295c'],['#c7372f','#6e1411'],['#e0a526','#8a5a06'],['#8a3ffc','#3a1580'],['#2a8bf2','#0c3d80'],['#6b7785','#2b323b'],['#3ddc84','#0f7a45'],['#f2562b','#7d1f0a'],['#f08a1c','#7a3d04'],['#5a6cff','#1a1f6b'],['#4caf50','#1b5e20'],['#37474f','#0f1b20'],['#18a0fb','#073a66'],['#ef476f','#6b0f2b'],['#b0803d','#4a3010']],SH=['circle','square','hex','shield','diamond','ring'];
  SYNEW.split('\n').forEach(l=>{const [k,n,br,st]=l.split('|'),r=rng('firma'+n),p=PAL[Math.floor(r()*PAL.length)];SYCAT[k].push(n);SPC[n]={i:br,d:'Unternehmen aus '+st+' ('+br+'). Zahlt zuverlässig und wirbt gern bei Fußballspielen.',o:st,y:String(1900+Math.floor(r()*115)),c1:p[0],c2:p[1],sh:SH[Math.floor(r()*SH.length)],pf:Math.round((.9+r()*.22)*100)/100,wf:Math.round((.8+r()*.5)*100)/100,fl:5+Math.floor(r()*16)}});
})();
/* Original companies remain available for saved contracts. New, entirely
   fictional companies have their own generated brand marks and distinct bonuses. */
const SYLEGACY=Object.fromEntries(SYK.map(t=>[t,SYCAT[t].slice()]));
const SYBRANDS=`VELTRIX Energy|Energie|win
ARCFLUX Power|Energie|goal
VOLTARA Grid|Energie|clean
SUNVORA Solar|Solarenergie|crowd
THERMEXA|Energie|cup
NEONFORGE Energy|Energie|youth
AEROVOLT|Energie|target
EMBERION|Energie|fair
STRYDE Sports|Sportartikel|goal
KYNEX Athletics|Sportartikel|win
PACEON Gear|Sportartikel|youth
AEROSTRIKE|Sportartikel|clean
FLEXORA Sport|Sportmode|crowd
TORVEX Gear|Sportartikel|cup
RAPIDLINE|Sportartikel|fair
VERTIK Athletics|Sportartikel|target
NORDVAULT Bank|Bank|clean
FALKEN Finanz|Finanzdienstleistung|target
AURAVEST Capital|Finanzdienstleistung|win
CREDIVEX|Bank|fair
SAVORA Finance|Bank|crowd
FORTIVIA|Versicherung|youth
MONTEVIX|Versicherung|cup
VANTARA Capital|Finanzdienstleistung|goal
AURION Motors|Automobil|crowd
ROVEX Mobility|Mobilität|win
VELOGRID|Logistik|goal
MOTIVARA|Automobil|clean
AXENTRA Transport|Logistik|fair
TURBION Automotive|Automobil|cup
ROADVEX|Mobilität|target
LUMIRO Logistics|Logistik|youth
PULSE Media|Medien|cup
FRAMEVIA|Streaming|crowd
ECHOFLARE|Medien|goal
VISTAFLUX TV|Fernsehen|win
SIGNALORA|Medien|fair
PLAYCAST|Streaming|youth
ORBITVIEW|Medien|clean
SPECTRION TV|Fernsehen|target
NOVACORE Tech|Technologie|youth
AXIONOVA|Technologie|goal
BITVORA|Software|win
NEXALUME|Technologie|clean
QUANTERA Digital|Software|target
CYBERCREST|Technologie|fair
PIXELION|Software|cup
DYNACODE|Technologie|crowd
FRESHVORA|Lebensmittel|fair
MALT & MEADOW|Getränke|crowd
BLOOMFIELD|Handel|youth
CRISPORA|Lebensmittel|goal
VIAFRESCA|Gastronomie|win
LUNARO Coffee|Gastronomie|clean
VIVARO Market|Handel|cup
BERRYVAULT|Getränke|target
IRONCREST|Industrie|fair
STRATAVEX Bau|Bau|clean
FORGELINE|Industrie|win
URBAVIA|Immobilien|crowd
GRANIVEX|Bau|target
VITALORA Fit|Fitness|youth
STEELORA|Industrie|cup
KINETIQ Fitness|Fitness|goal`.split('\n').map(l=>l.split('|'));
const SYBON={
 win:{l:'Sieg',desc:'Je Pflichtspielsieg (auch im Elfmeterschießen)',rate:.4},
 goal:{l:'Tor',desc:'Je erzieltem Tor, maximal 3 pro Pflichtspiel (kein Elfmeterschießen)',rate:1.35},
 clean:{l:'Zu null',desc:'Je Pflichtspiel ohne Gegentor (reguläre Spielzeit)',rate:.28},
 crowd:{l:'Stadion ≥ 75 %',desc:'Je Liga-Heimspiel ab 75 % Stadionauslastung',rate:.25},
 cup:{l:'Pokalsieg',desc:'Je gewonnenem Pokalspiel, auch im Elfmeterschießen',rate:1.25/NMD},
 youth:{l:'U21-Einsatz',desc:'Je Pflichtspiel mit mindestens einem U21-Spieler und mindestens 45 Einsatzminuten',rate:.65},
 target:{l:'Saisonziel',desc:'Einmalig bei Erreichen des vereinbarten Tabellenplatzes',rate:.5/NMD},
 fair:{l:'Fair Play',desc:'Je Pflichtspiel ohne Gelbe oder Rote Karte',rate:.30}
};
const SYPROFILES=['Sicher','Leistung','Risiko'],SYSHARES=[.12,.25,.38];
SYBRANDS.forEach(([n,industry,bt],i)=>{
  const mode=i%3, r=rng('brand'+n);
  SPC[n]={i:industry,d:'Fiktive Marke mit eigenem Sponsoring-Schwerpunkt: '+SYBON[bt].desc+'.',o:'',y:'',c1:'#eef2f6',c2:'#b9c9d5',sh:'square',pf:.95+Math.round(r()*.1*100)/100,wf:1,fl:7+Math.floor(r()*12),logo:i,bt,mode};
  // Every company can book the general levels; only relevant, broad industries
  // are eligible for specialist slots. 32 names each, enough even after other slots.
  for(const t of ['h','t','e','p','b'])SYCAT[t].push(n);
  if(i<16||i>=40&&i<48||i>=56)SYCAT.a.push(n);
  if(i>=24&&i<56)SYCAT.v.push(n);
});
for(const t of SYK)SYCAT[t]=SYCAT[t].filter(n=>SPC[n]&&SPC[n].bt);
const syInfoFl=n=>{const s=spInfo(n);return s.fl==null?10:s.fl};
const syNew=s=>({s,sl:{h:[null],t:[null,null],e:[null,null,null],p:[null,null,null,null],a:[null,null,null,null,null],v:[null,null,null,null,null,null],b:[null,null,null,null,null,null,null]},dead:[],neg:{}});
const syF=(c,m)=>{const kv=c.players.reduce((s,p)=>s+p.v,0),mf=cl(Math.sqrt(kv/4e8),.6,1.6),ff=.6+.005*m.fans,ls=m.ls||{},ef=(ls.p===1?1.25:ls.p>1&&ls.p<=3?1.1:ls.d?.9:1)+(ls.w?.05:0);return(typeof S!=='undefined'&&S&&S.spm?S.spm:1)*mf*ff*ef};
const sySlots=m=>m.sy?Object.values(m.sy.sl).reduce((a,b)=>a.concat(b),[]):[];
const syInc=(m,home)=>{let s=0;sySlots(m).forEach(x=>{if(x){s+=x.pm;if(home)s+=x.hz}});return s};
const syAvg=m=>syInc(m,false)+sySlots(m).filter(Boolean).reduce((a,x)=>a+(x.hz||0)/2,0);
const syR=(v,u)=>Math.round(v/u)*u;
const syRemaining=()=>Math.max(1,NMD-(S.md||1)+1);
function syTerms(base,si,m){
  const bt=si.bt,mode=si.mode,share=SYSHARES[mode],average=base*1.15,expected=average*share,remaining=syRemaining();
  const bonus=syR(expected/SYBON[bt].rate*(bt==='target'?remaining/NMD:1),100);
  const max=bt==='target'?bonus:syR(expected*remaining*1.8,100);
  return{pm:syR(average*(1-share),500),hz:0,gf:base*3,bt,mode,bonus,max,earned:0,expected:syR(expected,100),...(bt==='target'?{target:cl(+m.goal||6,1,LSZ)}:{})};
}
const syExpected=x=>(x.pm||0)+(x.hz||0)/2+(x.expected||0);
function syOffers(c,m,t){const sy=m.sy,sl=sy.sl[t],free=sl.filter(x=>!x).length;if(!free)return[];
  const used=new Set(sySlots(m).filter(Boolean).map(x=>x.n)),recent=(sy.dead||[]).filter(d=>d.t===t&&S.md-d.md<3&&d.s===sy.s).length,r=rng(c.id+'sy'+sy.s+t),F=syF(c,m),
    keyOf=n=>c.id+'_'+sy.s+'_'+(SPC[n]?.bt?t+'_':'')+n,
    // Preserve already negotiated old-company offers without reintroducing old names.
    pool=[...SYLEGACY[t].filter(n=>sy.neg[keyOf(n)]),...SYCAT[t]],
    cand=CAT_SH(pool,r).filter(n=>!used.has(n)&&!(sy.dead||[]).some(d=>d.n===n)),cnt=Math.max(0,Math.min(cand.length,3*free-recent));
  return cand.sort((a,b)=>Number(!!sy.neg[keyOf(b)])-Number(!!sy.neg[keyOf(a)])).slice(0,cnt).map(n=>{const si=spInfo(n),key=keyOf(n),base=syR(SYB[t]*F*si.pf,500),terms=si.bt?syTerms(base,si,m):{pm:base,hz:syR(base*.3,100),gf:base*3},o={key,n,t,...terms,fl:syInfoFl(n),nr:0},g=sy.neg[key];
    if(g){Object.assign(o,g);if(o.bt){const limit=syTerms(base,si,m);if(o.bt==='target'){const f=limit.bonus?Math.max(1,(g.expected||limit.expected)/Math.max(1,limit.expected)):1;o.bonus=Math.min(o.bonus,syR(limit.bonus*f,100));o.max=o.bonus}else{o.max=Math.min(o.max,syR((o.expected||0)*syRemaining()*1.8,100))}}}return o})}
const CAT_SH=(a,r)=>a.map(n=>[r(),n]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
const syCopyBonus=(o,f=1)=>o.bt?{bt:o.bt,mode:o.mode,bonus:syR(o.bonus*f,100),max:syR(o.max*f,100),earned:0,expected:syR(o.expected*f,100),...(o.bt==='target'?{target:o.target}:{})}:{};
const syHaupt=(c,m,o,pk)=>{const f={S:.8,N:1,A:1.5}[pk||'N'],F=syF(c,m),si=spInfo(o.n),pm=syR(o.pm*f,500);return{n:o.n,pm,hz:o.bt?0:syR(pm*.3,100),gf:syR(o.gf*f,500),...syCopyBonus(o,f),pk:pk||'N',cr:syR(7e4*F*si.pf,1000),cw:syR(14e4*F*si.pf,1000),ct:syR(1e6*F*si.pf,10000),pd:0}};
function sySign(c,m,t,key,pk){if(c.budget<0)throw new Error('Mit negativem Kontostand unterschreibt kein Sponsor');const o=syOffers(c,m,t).find(x=>x.key===key);if(!o)throw new Error('Das Angebot gibt es nicht mehr');const i=m.sy.sl[t].findIndex(x=>!x);if(i<0)throw new Error('Diese Stufe ist voll');
  const s=t==='h'?syHaupt(c,m,o,pk):{n:o.n,pm:o.pm,hz:o.hz,gf:o.gf,...syCopyBonus(o)};m.sy.sl[t][i]=s;c.budget+=s.gf;lgAdd(c,SYN[t]+' '+s.n+': Grundgebühr',s.gf);return s}
const mgSySign=(t,key,pk)=>mgTx((c,m)=>{if(!ns(m))return;const s=sySign(c,m,t,key,pk);return s.n+' ist jetzt dein '+SYN[t]+' (Grundgebühr '+eur(s.gf)+')'});
const mgSyNo=(t,key)=>mgTx((c,m)=>{const o=syOffers(c,m,t).find(x=>x.key===key);if(!o)return;m.sy.dead.push({n:o.n,t,md:S.md,s:m.sy.s});return'Angebot abgelehnt. Neue Angebote kommen nach 3 Spieltagen.'});
const mgSyNeg=(t,key,dp,dh,dg)=>mgTx((c,m)=>{if(c.budget<0)throw new Error('Mit negativem Kontostand verhandelt kein Sponsor');const o=syOffers(c,m,t).find(x=>x.key===key);if(!o||o.fin||o.nr>=3)throw new Error('Hier ist nicht mehr zu verhandeln');const nr=o.nr+1,ask=(dp*.5+dh*.25+dg*.25);
  if(Math.random()<[.1,.2,.3][nr-1]||ask>o.fl+10){m.sy.dead.push({n:o.n,t,md:S.md,s:m.sy.s});return o.n+' hat die Lust verloren und ist ausgestiegen.'}
  const k=ask<=o.fl?1:.5,f=1+dh/100*k;m.sy.neg[key]={pm:syR(o.pm*(1+dp/100*k),500),hz:syR(o.hz*f,100),gf:syR(o.gf*(1+dg/100*k),500),...(o.bt?{bonus:syR(o.bonus*f,100),max:syR(o.max*f,100),expected:syR(o.expected*f,100)}:{}),nr,fin:ask<=o.fl?1:0};
  return ask<=o.fl?o.n+' sagt zu. Das neue Angebot steht.':o.n+' trifft sich in der Mitte. Du kannst noch einmal verhandeln.'});
/* Computer-Vereine: Pyramide füllen, bestes Angebot je Platz */
function syAuto(c,m){if(!m.sy)return;for(const t of SYK){let g=0;while(m.sy.sl[t].some(x=>!x)&&g++<9){const o=syOffers(c,m,t).sort((a,b)=>syExpected(b)-syExpected(a))[0];if(!o)break;try{sySign(c,m,t,o.key,t==='h'?cpuType(c,m):0)}catch(e){break}}}}
/* Match context only: never pay based on cumulative player statistics.
   All variable bonuses are capped per contract and goals are capped per match. */
function syFacts(gf,ga,ev,won,cup=false,home=false){
  return{gf,ga,won,cup,home,known:Array.isArray(ev),fair:Array.isArray(ev)&&!ev.some(e=>e[1]==='y'||e[1]==='r'),youth:(ev?.played||[]).some(p=>p.a<21&&(ev.mins?.[p.id]??90)>=45)};
}
function syUnits(x,f){
  if(!f)return 0;
  switch(x.bt){
    case 'win':return f.won?1:0;
    case 'goal':return Math.max(0,Math.min(3,f.gf||0));
    case 'clean':return f.ga===0?1:0;
    case 'crowd':return !f.cup&&f.home&&f.cap>0&&f.att/f.cap>=.75?1:0;
    case 'cup':return f.cup&&f.won?1:0;
    case 'youth':return f.youth?1:0;
    case 'fair':return f.known&&f.fair?1:0;
    case 'target':return f.pos!=null&&f.pos<=x.target?1:0;
    default:return 0;
  }
}
function syPayBonus(m,f){
  let total=0;for(const x of sySlots(m)){if(!x||!x.bt)continue;const n=syUnits(x,f),amt=Math.min(Math.max(0,x.max-(x.earned||0)),Math.max(0,n*x.bonus));
    if(amt>0){x.earned=(x.earned||0)+amt;total+=amt}}
  return total;
}
// Only merge progress on contracts that were already signed at simulation start.
// New signatures made during simulation retain their exact terms.
function syMergeProgress(now,sim,old){
  if(!now||!sim||!old||now.s!==sim.s||old.s!==sim.s)return now;
  const out=cp(now);for(const t of SYK){for(const x of out.sl[t]||[]){if(!x)continue;const a=(old.sl[t]||[]).find(y=>y&&y.n===x.n),b=(sim.sl[t]||[]).find(y=>y&&y.n===x.n);if(!a||!b)continue;
    if(x.bt)x.earned=Math.min(x.max,(x.earned||0)+Math.max(0,(b.earned||0)-(a.earned||0)));
    if(t==='h')x.pd=(x.pd||0)+Math.max(0,(b.pd||0)-(a.pd||0));}}
  return out;
}
function syDay(c,m,fx,home,f){const inc=syInc(m,home);fx.sp=inc;fx.bn=syPayBonus(m,f?{...f,home,att:fx.att,cap:capOf(m)}:null);const h=m.sy&&m.sy.sl.h[0];if(h)h.pd=(h.pd||0)+h.pm;return inc+fx.bn}
function syCup(c,k,won,home,f){const m=MGD(c);if(!ns(m)||!m.sy)return 0;let a=syInc(m,home),bn=syPayBonus(m,f?{...f,cup:true,won,home}:null);const h=m.sy.sl.h[0];if(h){a+=h.cr||0;if(won)a+=(k===CUPK?h.ct:h.cw)||0;h.pd=(h.pd||0)+h.pm}if(a||bn){c.budget+=a+bn;if(a)lgAdd(c,'Pokal '+CUPN[k-1]+': Sponsoren',a);if(bn)lgAdd(c,'Pokal '+CUPN[k-1]+': Leistungsboni',bn);c.mg=Object.assign({},c.mg||{},{sy:m.sy})}return a+bn}
const cupReach=(id,season)=>{const cu=(typeof CUPS!=='undefined'&&CUPS['s'+season])||null;if(!cu)return 0;let o=0;for(let k=1;k<=CUPK;k++){const q=(cu.rd||{})[k];if(q&&((q.ms||[]).some(x=>x[0]===id||x[1]===id)||(q.bye||[]).includes(id)))o=k}if(cu.win===id)o=7;return o};
/* Saisonende: Saisonziel abrechnen, Vorsaison merken */
function syEnd(c,pos,cup,rank,down){const m=MGD(c);if(!ns(m)||!m.sy)return;const h=m.sy.sl.h[0],bonus=syPayBonus(m,{pos});if(bonus){c.budget+=bonus;lgAdd(c,'Sponsoren: Saisonziel-Boni',bonus);if(c.owner)m.news.unshift('Sponsorenziele erreicht: '+eur(bonus)+' Bonus.')}
  if(h&&h.pk&&h.pk!=='S'||(h&&h.pk==='S')){const ok=h.pk==='S'?pos<=LSZ-3:h.pk==='N'?pos<=rank:(pos===1&&cup>=5),back=h.pk==='N'?.25:h.pk==='A'?.5:0;
    if(!ok&&back){const r=syR((h.pd||0)*back,1000);c.budget-=r;lgAdd(c,'Hauptsponsor: Rückzahlung (Saisonziel verfehlt)',-r);if(c.owner)m.news.unshift('Saisonziel des Hauptsponsors verfehlt: '+eur(r)+' zurückgezahlt.')}
    else if(c.owner)m.news.unshift('Saisonziel des Hauptsponsors '+h.n+(ok?' erreicht.':' verfehlt, aber ohne Rückzahlung.'))}
  m.ls={p:pos,w:cup===7,d:!!down};m.news=m.news.slice(0,8);c.mg=m}
/* Ansicht */
let SYC=null;
function syCtr(t,key){const o=syOffers(mine(),MGD(mine()),t).find(x=>x.key===key);if(!o)return;SYC={t,key,pm:0,hz:0,gf:0};syCtrD()}
function syCtrD(){const c=mine(),m=MGD(c),o=syOffers(c,m,SYC.t).find(x=>x.key===SYC.key);if(!o){closeD();return}const row=(f,l,v)=>`<div class="row" style="justify-content:space-between;align-items:center;padding:6px 0"><div><b>${l}</b><div class="mut" style="font-size:12.5px">Angebot ${eur(v)}, Forderung ${eur(syR(v*(1+SYC[f]/100),f==='hz'?100:500))}</div></div><div class="row" style="gap:6px"><button onclick="syStep('${f}',-5)">−5 %</button><b style="min-width:46px;text-align:center">+${SYC[f]} %</b><button onclick="syStep('${f}',5)">+5 %</button></div></div>`;
  DK='sp-counter';dlg(`<div class="hc-sp-neg"><div class="row" style="justify-content:space-between"><b style="font-size:19px">Gegenangebot an ${esc(o.n)}</b><button onclick="closeD()">✕</button></div><div class="mut" style="margin:6px 0">Runde ${o.nr+1} von 3. Je höher die Forderung, desto eher steigt die Firma aus. Ihre Flexibilität liegt bei etwa ${o.fl} %.</div>${row('pm','Prämie je Spiel',o.pm)}${row('hz',o.bt?SYBON[o.bt].l+'-Bonus':'Heimspielzuschlag',o.bt?o.bonus:o.hz)}${row('gf','Grundgebühr',o.gf)}<button class="pri" style="margin-top:10px;width:100%" onclick="sySend()">Gegenangebot senden</button></div>`)}
const syStep=(f,d)=>{SYC[f]=cl(SYC[f]+d,0,40);syCtrD()};
const sySend=async()=>{const s=SYC;closeD();await mgSyNeg(s.t,s.key,s.pm,s.hz,s.gf)};
/* Compact sponsorship dashboard and category views. Display only: all offers,
   contracts and transactions still come from the existing game functions. */
let SPDETAIL=null,SP_LIMIT=6,SP_SORT='pay';
const spTierName=t=>SYN[t]||SPL[t]||'Sponsoren';
const spArg=v=>esc(JSON.stringify(String(v)));
const spTierIcon=t=>({h:'trophy',t:'star',e:'handshake',p:'cash',a:'people',v:'live',b:'file',shirt:'star',sleeve:'star',board:'file',kit:'people',name:'stadium'})[t]||'star';
function spData(c,m){const modern=ns(m)&&!!m.sy,keys=modern?SYK:SPS;return{modern,tiers:keys.map(t=>{const slots=modern?m.sy.sl[t]:[m.sp[t]&&m.sp[t].left>0?m.sp[t]:null],active=slots.filter(Boolean),free=slots.length-active.length,offers=free?(modern?syOffers(c,m,t):offersFor(c,m,t,S)):[];return{t,slots,active,free,offers:offers.filter(o=>!o.out),declined:offers.filter(o=>o.out),pm:active.reduce((a,x)=>a+(x.pm||0),0),bonus:active.reduce((a,x)=>a+(modern?x.hz||0:x.win||0),0),gf:active.reduce((a,x)=>a+(x.gf||0),0)}})}}
function spOpen(t){const c=mine();if(!c||!spData(c,MGD(c)).tiers.some(x=>x.t===t))return;SPDETAIL=t;SP_LIMIT=6;SP_SORT='pay';go('mgr:spdetail')}
const spMore=()=>{SP_LIMIT+=6;render()};const spSort=v=>{if(!['pay','bonus','fee','name'].includes(v))return;SP_SORT=v;SP_LIMIT=6;render()};
const spNum=(label,value)=>`<span class="hc-sp-metric"><small>${label}</small><strong>${value}</strong></span>`;
const spProgress=(used,total)=>`<span class="hc-sp-progress" role="img" aria-label="${used} von ${total} Sponsorplätzen belegt">${Array.from({length:total},(_,i)=>`<i class="${i<used?'filled':''}"></i>`).join('')}</span>`;
function spDashboard(c,m){const {modern,tiers}=spData(c,m),n=tiers.reduce((a,x)=>a+x.active.length,0),total=tiers.reduce((a,x)=>a+x.slots.length,0),pm=tiers.reduce((a,x)=>a+x.pm,0),bonus=tiers.reduce((a,x)=>a+x.bonus,0),gf=tiers.reduce((a,x)=>a+x.gf,0);
  const head=`<section class="hc-sp-summary"><div class="hc-sp-kicker">${hcI('star')} SPONSORENÜBERSICHT</div><div class="hc-sp-summary-grid">${spNum('Vertragsplätze',n+' / '+total)}${spNum(modern?'Je Pflichtspiel':'Je Spieltag',eur(pm))}${spNum(modern?'Heimspiel fix':'Siegprämien',eur(modern?pm+bonus:bonus))}</div><div class="hc-sp-total-progress"><span>${total-n} Plätze frei</span><div class="hc-sp-line"><i style="width:${total?100*n/total:0}%"></i></div></div>${modern?`<div class="hc-sp-booked">Grundgebühren bereits gebucht: <b>${eur(gf)}</b> · Leistungsboni verdient: <b>${eur(tiers.flatMap(x=>x.active).reduce((a,x)=>a+(x.earned||0),0))}</b> · Saison ${S.season}</div>`:''}</section>`;
  const tiles=tiers.map(x=>{const filled=x.active.length;return `<button class="hc-sp-tier${x.free?'':' hc-sp-tier-full'}" data-sp-tier="${x.t}" onclick="spOpen(${spArg(x.t)})" aria-label="${spTierName(x.t)}, ${filled} von ${x.slots.length} belegt"><span class="hc-sp-tier-icon">${hcI(spTierIcon(x.t))}</span><span class="hc-sp-tier-copy"><strong>${spTierName(x.t)}</strong><small>${x.active.length===1?esc(x.active[0].n)+' · ':''}${filled}/${x.slots.length} belegt</small>${spProgress(filled,x.slots.length)}</span><span class="hc-sp-tier-right"><b>${filled?eur(x.pm):'Frei'}</b><small>${filled?'je Spiel · ':''}${x.free?x.offers.length+' Angebote':'Verträge ansehen'}</small></span>${hcI('arrow')}</button>`}).join('');
  const help=modern?'Jede neue Marke hat ihren eigenen Leistungsbonus und eine saisonale Obergrenze. Sicher = mehr Fixgeld; Leistung und Risiko = höhere variable Boni. Bestehende Verträge behalten ihre Bedingungen. Alle Verträge enden zum Saisonwechsel. Angebote richten sich nach Kaderwert, Fanbeliebtheit und letzter Saison. Pro freiem Platz sind bis zu drei Angebote möglich; je Angebot höchstens drei Verhandlungsrunden. Sponsorenfaktor: '+Math.round(syF(c,m)*100)+' %.':'Angebote richten sich nach Fans und Teamstärke. Vertragslaufzeit, Siegprämien und mögliche Vertragsstrafe stehen in der jeweiligen Kategorie.';
  return `<section class="hc-sp-page">${head}<div class="hc-sp-section-head"><h2>Sponsorenplätze</h2><small>${tiers.length} Kategorien</small></div><div class="hc-sp-tiers">${tiles}</div>${acc('hc-sp-rules','So funktionieren Sponsoren',`<p class="mut">${help}</p>`,'')}</section>`;
}
function spProfileBtn(n,status=''){const si=spInfo(n);return `<button class="hc-sp-profile" onclick="spDlg(${spArg(n)})" aria-label="Profil: ${esc(n)}"><span class="hc-sp-logo">${spLogo(n,42)}</span><span class="hc-sp-name"><strong>${esc(n)}</strong><small>${esc(si.i)}${si.o?' · '+esc(si.o):''}</small></span>${status?`<span class="hc-sp-status">${esc(status)}</span>`:''}${hcI('arrow')}</button>`}
const spGoalTerms=pk=>pk==='S'?'Sicher: kein Abstiegsplatz, keine Rückzahlung.':pk==='A'?'Ambitioniert: Meister und Pokal-Halbfinale; bei Nichterreichen 50 % Rückzahlung der Spielprämien.':'Normal: mindestens Platz des Kaderwert-Rangs; bei Nichterreichen 25 % Rückzahlung der Spielprämien.';
const spCupTerms=x=>`Pokal: ${eur(x.cr||0)} je Runde · ${eur(x.cw||0)} Weiterkommen · ${eur(x.ct||0)} Titel.`;
function spValues(x,modern){
  const v=modern&&x.bt?spNum(SYBON[x.bt].l+' +',eur(x.bonus)):spNum(modern?'Heim +':'Sieg +',eur(modern?x.hz||0:x.win||0));
  return `<div class="hc-sp-values">${spNum(modern?'Je Spiel':'Je Spieltag',eur(x.pm||0))}${v}${spNum(modern?'Grundgebühr':'Laufzeit',modern?eur(x.gf||0):(x.left??x.len??0)+' Sp.')}</div>${modern&&x.bt?`<div class="hc-sp-bonus"><span class="hc-sp-bonus-tag">${SYPROFILES[x.mode]||'Leistung'}</span><span>${SYBON[x.bt].desc}${x.bt==='target'?' · Top '+x.target:''}<small>Bonuslimit: ${eur(x.max)} pro Vertrag${x.earned?' · bisher '+eur(x.earned):''}</small></span></div>`:''}`
}
function spContract(t,x,modern){return `<article class="hc-sp-contract">${spProfileBtn(x.n,modern?'Aktiv':'Aktiv · '+x.left+' Sp.')}${spValues(x,modern)}${modern?`<small class="hc-sp-footnote">Läuft bis Saisonende · Grundgebühr bereits gebucht</small>${t==='h'?`<div class="hc-sp-terms"><b>Saisonziel</b><span>${spGoalTerms(x.pk)}</span><small>${spCupTerms(x)}</small></div>`:''}`:`<div class="hc-sp-actions"><button class="bad" onclick="mgCancel(${spArg(t)})">Kündigen · ${eur(Math.round(x.pm*x.left*.5/1000)*1000)}</button></div>`}</article>`}
function spOffer(t,o,modern){const status=modern?(o.fin?'Verhandelt ✓':o.nr?'Runde '+o.nr+'/3':'Angebot'):(o.ok?'Verhandelt ✓':o.t||'Angebot');const arg=spArg(o.key),tt=spArg(t);
  const actions=modern?(t==='h'?`<button class="pri" onclick="spHauptDlg(${arg})">Vertrag wählen</button>`:`<button class="pri" onclick="mgSySign(${tt},${arg})">Annehmen</button>`)+(!o.fin&&o.nr<3?`<button onclick="syCtr(${tt},${arg})">Gegenangebot</button>`:'')+`<button class="hc-sp-decline" onclick="mgSyNo(${tt},${arg})">Ablehnen</button>`:`<button class="pri" onclick="mgSign(${tt},${arg})">Annehmen</button>${!o.ok?`<button onclick="mgNeg(${tt},${arg})">Verhandeln</button>`:''}`;
  return `<article class="hc-sp-offer" data-sp-offer="${esc(o.key)}">${spProfileBtn(o.n,status)}${spValues(o,modern)}${t==='h'&&modern?'<small class="hc-sp-footnote">Vertragsziel und Pokalprämien im nächsten Schritt wählen.</small>':''}<div class="hc-sp-actions">${actions}</div></article>`}
function spDetailHTML(c,m){const{modern,tiers}=spData(c,m),x=tiers.find(t=>t.t===SPDETAIL);if(!x)return spDashboard(c,m);
  const offers=x.offers.slice().sort((a,b)=>{if(SP_SORT==='name')return a.n.localeCompare(b.n,'de');if(SP_SORT==='fee')return (b.gf||0)-(a.gf||0);if(SP_SORT==='bonus')return (modern?(b.expected||b.hz/2||0)-(a.expected||a.hz/2||0):(b.win||0)-(a.win||0));return (modern?syExpected(b)-syExpected(a):b.pm-a.pm)||a.n.localeCompare(b.n,'de')});
  const head=`<section class="hc-sp-category"><div class="hc-sp-category-head"><span class="hc-sp-tier-icon">${hcI(spTierIcon(x.t))}</span><div><h2>${spTierName(x.t)}</h2><small>${x.active.length} von ${x.slots.length} belegt · ${x.free} frei</small></div><strong>${eur(x.pm)}<small> je Spiel</small></strong></div>${spProgress(x.active.length,x.slots.length)}</section>`;
  const contracted=x.active.map(y=>spContract(x.t,y,modern)).join('');const contracts=x.active.length?(x.active.length>2&&x.free?acc('hc-sp-contracts-'+x.t,'Laufende Verträge',`<div class="hc-sp-list">${contracted}</div>`,String(x.active.length)):`<div class="hc-sp-section-head"><h2>Laufende Verträge</h2><small>${x.active.length}</small></div><div class="hc-sp-list">${contracted}</div>`):'';
  const options=[['pay',modern?'Ø Einnahmen':'Zahlung'],['bonus',modern?'Ø Bonus':'Siegprämie'],...(modern?[['fee','Grundgebühr']]:[]),['name','Name']];
  const sort=offers.length>1?`<select aria-label="Angebote sortieren" onchange="spSort(this.value)">${options.map(([k,l])=>`<option value="${k}" ${SP_SORT===k?'selected':''}>${l}</option>`).join('')}</select>`:'';
  const offerList=x.free?`<div class="hc-sp-section-head hc-sp-offer-head"><h2>Angebote <small>(${offers.length})</small></h2>${sort}</div>${c.budget<0?'<p class="hc-sp-alert">Mit negativem Kontostand kannst du keine Sponsoren verpflichten oder verhandeln.</p>':''}<div class="hc-sp-list">${offers.slice(0,SP_LIMIT).map(o=>spOffer(x.t,o,modern)).join('')||'<div class="hc-sp-empty">Gerade keine Angebote. Neue Angebote können nach einigen Spieltagen verfügbar sein.</div>'}</div>${offers.length>SP_LIMIT?`<button class="hc-sp-more" onclick="spMore()">Weitere Angebote anzeigen (${Math.min(SP_LIMIT,offers.length)} von ${offers.length})</button>`:''}${x.declined.length?`<p class="mut hc-sp-footnote">${x.declined.length} Firmen haben abgesagt.</p>`:''}`:'<p class="hc-sp-empty">Alle Plätze dieser Kategorie sind belegt.</p>';
  return `<section class="hc-sp-page">${head}${contracts}${offerList}</section>`;
}
function spHauptDlg(key){const c=mine();if(!c)return;const m=MGD(c),o=ns(m)&&syOffers(c,m,'h').find(x=>x.key===key);if(!o){toast('Das Angebot gibt es nicht mehr');return}const labels={S:'Sicher',N:'Normal',A:'Ambitioniert'};DK='sp-haupt';dlg(`<div class="hc-sp-choice"><div class="row" style="justify-content:space-between"><b>Hauptsponsor: Vertragsziel wählen</b><button onclick="closeD()" aria-label="Schließen">✕</button></div>${spProfileBtn(o.n,'Angebot')}<p class="mut">Wähle die Konditionen und das Saisonziel. Erst mit Annehmen unterschreibst du den Vertrag.</p>${['S','N','A'].map(pk=>{const x=syHaupt(c,m,o,pk);return`<article class="hc-sp-choice-card"><strong>${labels[pk]}</strong>${spValues(x,true)}<div class="hc-sp-terms"><b>Saisonziel</b><span>${spGoalTerms(pk)}</span><small>${spCupTerms(x)}</small></div><button class="${pk==='N'?'pri':''}" onclick="spHauptChoose(${spArg(key)},${spArg(pk)})">${labels[pk]} annehmen</button></article>`}).join('')}</div>`)}
const spHauptChoose=(key,pk)=>{if(!['S','N','A'].includes(pk))return;closeD();return mgSySign('h',key,pk)};
