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
const syInfoFl=n=>{const s=spInfo(n);return s.fl==null?10:s.fl};
const syNew=s=>({s,sl:{h:[null],t:[null,null],e:[null,null,null],p:[null,null,null,null],a:[null,null,null,null,null],v:[null,null,null,null,null,null],b:[null,null,null,null,null,null,null]},dead:[],neg:{}});
const syF=(c,m)=>{const kv=c.players.reduce((s,p)=>s+p.v,0),mf=cl(Math.sqrt(kv/4e8),.6,1.6),ff=.6+.005*m.fans,ls=m.ls||{},ef=(ls.p===1?1.25:ls.p>1&&ls.p<=3?1.1:ls.d?.9:1)+(ls.w?.05:0);return(typeof S!=='undefined'&&S&&S.spm?S.spm:1)*mf*ff*ef};
const sySlots=m=>m.sy?Object.values(m.sy.sl).reduce((a,b)=>a.concat(b),[]):[];
const syInc=(m,home)=>{let s=0;sySlots(m).forEach(x=>{if(x){s+=x.pm;if(home)s+=x.hz}});return s};
const syAvg=m=>{let s=0;sySlots(m).forEach(x=>{if(x)s+=x.pm+x.hz/2});return s};
const syR=(v,u)=>Math.round(v/u)*u;
function syOffers(c,m,t){const sy=m.sy,sl=sy.sl[t],free=sl.filter(x=>!x).length;if(!free)return[];
  const used=new Set(sySlots(m).filter(Boolean).map(x=>x.n)),recent=(sy.dead||[]).filter(d=>d.t===t&&S.md-d.md<3&&d.s===sy.s).length,r=rng(c.id+'sy'+sy.s+t),F=syF(c,m),
    cand=CAT_SH(SYCAT[t],r).filter(n=>!used.has(n)&&!(sy.dead||[]).some(d=>d.n===n)),cnt=Math.max(0,Math.min(cand.length,3*free-recent));
  return cand.slice(0,cnt).map(n=>{const si=spInfo(n),key=c.id+'_'+sy.s+'_'+n,pm=syR(SYB[t]*F*si.pf,500),o={key,n,t,pm,hz:syR(pm*.3,100),gf:pm*3,fl:syInfoFl(n),nr:0},g=sy.neg[key];return g?Object.assign(o,g):o})}
const CAT_SH=(a,r)=>a.map(n=>[r(),n]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
const syHaupt=(c,m,o,pk)=>{const f={S:.8,N:1,A:1.5}[pk||'N'],F=syF(c,m),si=spInfo(o.n),pm=syR(o.pm*f,500);return{n:o.n,pm,hz:syR(pm*.3,100),gf:syR(o.gf*f,500),pk:pk||'N',cr:syR(7e4*F*si.pf,1000),cw:syR(14e4*F*si.pf,1000),ct:syR(1e6*F*si.pf,10000),pd:0}};
function sySign(c,m,t,key,pk){if(c.budget<0)throw new Error('Mit negativem Kontostand unterschreibt kein Sponsor');const o=syOffers(c,m,t).find(x=>x.key===key);if(!o)throw new Error('Das Angebot gibt es nicht mehr');const i=m.sy.sl[t].findIndex(x=>!x);if(i<0)throw new Error('Diese Stufe ist voll');
  const s=t==='h'?syHaupt(c,m,o,pk):{n:o.n,pm:o.pm,hz:o.hz,gf:o.gf};m.sy.sl[t][i]=s;c.budget+=s.gf;lgAdd(c,SYN[t]+' '+s.n+': Grundgebühr',s.gf);return s}
const mgSySign=(t,key,pk)=>mgTx((c,m)=>{if(!ns(m))return;const s=sySign(c,m,t,key,pk);return s.n+' ist jetzt dein '+SYN[t]+' (Grundgebühr '+eur(s.gf)+')'});
const mgSyNo=(t,key)=>mgTx((c,m)=>{const o=syOffers(c,m,t).find(x=>x.key===key);if(!o)return;m.sy.dead.push({n:o.n,t,md:S.md,s:m.sy.s});return'Angebot abgelehnt. Neue Angebote kommen nach 3 Spieltagen.'});
const mgSyNeg=(t,key,dp,dh,dg)=>mgTx((c,m)=>{if(c.budget<0)throw new Error('Mit negativem Kontostand verhandelt kein Sponsor');const o=syOffers(c,m,t).find(x=>x.key===key);if(!o||o.fin||o.nr>=3)throw new Error('Hier ist nicht mehr zu verhandeln');const nr=o.nr+1,ask=(dp*.5+dh*.25+dg*.25);
  if(Math.random()<[.1,.2,.3][nr-1]||ask>o.fl+10){m.sy.dead.push({n:o.n,t,md:S.md,s:m.sy.s});return o.n+' hat die Lust verloren und ist ausgestiegen.'}
  const k=ask<=o.fl?1:.5;m.sy.neg[key]={pm:syR(o.pm*(1+dp/100*k),500),hz:syR(o.hz*(1+dh/100*k),100),gf:syR(o.gf*(1+dg/100*k),500),nr,fin:ask<=o.fl?1:0};
  return ask<=o.fl?o.n+' sagt zu. Das neue Angebot steht.':o.n+' trifft sich in der Mitte. Du kannst noch einmal verhandeln.'});
/* Computer-Vereine: Pyramide füllen, bestes Angebot je Platz */
function syAuto(c,m){if(!m.sy)return;for(const t of SYK){let g=0;while(m.sy.sl[t].some(x=>!x)&&g++<9){const o=syOffers(c,m,t).sort((a,b)=>b.pm-a.pm)[0];if(!o)break;try{sySign(c,m,t,o.key,t==='h'?(m.cpk||'N'):0)}catch(e){break}}}}
/* Tageseinnahmen */
function syDay(c,m,fx,home){const inc=syInc(m,home);fx.sp=inc;const h=m.sy&&m.sy.sl.h[0];if(h)h.pd=(h.pd||0)+h.pm;return inc}
/* Pokal: Prämie je Spiel, Heimzuschlag, beim Hauptsponsor Pokalprämien */
function syCup(c,k,won,home){const m=MGD(c);if(!ns(m)||!m.sy)return 0;let a=syInc(m,home);const h=m.sy.sl.h[0];if(h){a+=h.cr||0;if(won)a+=(k===CUPK?h.ct:h.cw)||0;h.pd=(h.pd||0)+h.pm}if(a){c.budget+=a;lgAdd(c,'Pokal '+CUPN[k-1]+': Sponsoren',a);c.mg=Object.assign({},c.mg||{},{sy:m.sy})}return a}
const cupReach=(id,season)=>{const cu=(typeof CUPS!=='undefined'&&CUPS['s'+season])||null;if(!cu)return 0;let o=0;for(let k=1;k<=CUPK;k++){const q=(cu.rd||{})[k];if(q&&((q.ms||[]).some(x=>x[0]===id||x[1]===id)||(q.bye||[]).includes(id)))o=k}if(cu.win===id)o=7;return o};
/* Saisonende: Saisonziel abrechnen, Vorsaison merken */
function syEnd(c,pos,cup,rank,down){const m=MGD(c);if(!ns(m)||!m.sy)return;const h=m.sy.sl.h[0];
  if(h&&h.pk&&h.pk!=='S'||(h&&h.pk==='S')){const ok=h.pk==='S'?pos<=LSZ-3:h.pk==='N'?pos<=rank:(pos===1&&cup>=5),back=h.pk==='N'?.25:h.pk==='A'?.5:0;
    if(!ok&&back){const r=syR((h.pd||0)*back,1000);c.budget-=r;lgAdd(c,'Hauptsponsor: Rückzahlung (Saisonziel verfehlt)',-r);if(c.owner)m.news.unshift('Saisonziel des Hauptsponsors verfehlt: '+eur(r)+' zurückgezahlt.')}
    else if(c.owner)m.news.unshift('Saisonziel des Hauptsponsors '+h.n+(ok?' erreicht.':' verfehlt, aber ohne Rückzahlung.'))}
  m.ls={p:pos,w:cup===7,d:!!down};m.news=m.news.slice(0,8);c.mg=m}
/* Ansicht */
let SYC=null;
function syCtr(t,key){const o=syOffers(mine(),MGD(mine()),t).find(x=>x.key===key);if(!o)return;SYC={t,key,pm:0,hz:0,gf:0};syCtrD()}
function syCtrD(){const c=mine(),m=MGD(c),o=syOffers(c,m,SYC.t).find(x=>x.key===SYC.key);if(!o){closeD();return}const row=(f,l,v)=>`<div class="row" style="justify-content:space-between;align-items:center;padding:6px 0"><div><b>${l}</b><div class="mut" style="font-size:12.5px">Angebot ${eur(v)}, Forderung ${eur(syR(v*(1+SYC[f]/100),f==='hz'?100:500))}</div></div><div class="row" style="gap:6px"><button onclick="syStep('${f}',-5)">−5 %</button><b style="min-width:46px;text-align:center">+${SYC[f]} %</b><button onclick="syStep('${f}',5)">+5 %</button></div></div>`;
  dlg(`<div class="row" style="justify-content:space-between"><b style="font-size:19px">Gegenangebot an ${esc(o.n)}</b><button onclick="closeD()">✕</button></div><div class="mut" style="margin:6px 0">Runde ${o.nr+1} von 3. Je höher die Forderung, desto eher steigt die Firma aus. Ihre Flexibilität liegt bei etwa ${o.fl} %.</div>${row('pm','Prämie je Spiel',o.pm)}${row('hz','Heimspielzuschlag',o.hz)}${row('gf','Grundgebühr',o.gf)}<button class="pri" style="margin-top:10px;width:100%" onclick="sySend()">Gegenangebot senden</button>`)}
const syStep=(f,d)=>{SYC[f]=cl(SYC[f]+d,0,40);syCtrD()};
const sySend=async()=>{const s=SYC;closeD();await mgSyNeg(s.t,s.key,s.pm,s.hz,s.gf)};
function nsSponsors(c,m,rowKV){const sy=m.sy,F=syF(c,m),sl=sySlots(m),n=sl.filter(Boolean).length,gf=sl.reduce((s,x)=>s+(x?x.gf:0),0),pm=sl.reduce((s,x)=>s+(x?x.pm:0),0),hz=sl.reduce((s,x)=>s+(x?x.hz:0),0);
  const intro=`<div class="mut" style="margin-bottom:8px">Pyramide mit 28 Plätzen. Alle Verträge enden zum Saisonwechsel. Angebote hängen von Kaderwert, Fanbeliebtheit und letzter Saison ab (Sponsorenfaktor ${Math.round(F*100)} %). Pro Platz kommen 3 Angebote, du kannst annehmen, ablehnen oder höchstens 3 Runden verhandeln.</div>`;
  const tot=`<div class="card"><b>Alle Sponsoren zusammen</b><span class="mut"> ${n} von 28 belegt</span>${rowKV('Belegte Plätze',n+' von 28')}${rowKV('Grundgebühren (bereits gebucht)',eur(gf))}${rowKV('Prämie je Pflichtspiel',eur(pm))}${rowKV('Heimspielzuschläge',eur(hz))}${rowKV('Ein Heimspiel bringt',eur(pm+hz))}</div>`;
  const tier=SYK.map(t=>{const S2=sy.sl[t],ofs=syOffers(c,m,t),free=S2.filter(x=>!x).length;
    const rows=S2.map(x=>x?`<div class="spo">${spHead(x.n,'',false)}<div class="spm">${eur(x.pm)} je Spiel · Heim +${eur(x.hz)} · Grundgebühr ${eur(x.gf)}</div>${t==='h'?`<div class="mut" style="font-size:12.5px;margin-top:4px">Pokal: ${eur(x.cr)} je Runde, ${eur(x.cw)} fürs Weiterkommen, ${eur(x.ct)} für den Titel. Saisonziel: ${x.pk==='S'?'Sicher (kein Abstiegsplatz), keine Rückzahlung':x.pk==='A'?'Ambitioniert (Meister und Pokal-Halbfinale), 50 % Rückzahlung':'Normal (mindestens so gut wie der Kaderwert-Rang), 25 % Rückzahlung'}</div>`:''}</div>`:`<div class="match"><span class="mut">Frei</span></div>`).join('');
    const ob=ofs.map(o=>{const btn=t==='h'?['S','N','A'].map(p=>{const h=syHaupt(c,m,o,p);return`<button class="${p==='N'?'pri':'ghost'} sm" onclick="mgSySign('h','${o.key}','${p}')">${{S:'Sicher',N:'Normal',A:'Ambitioniert'}[p]} · ${eur(h.pm)}</button>`}).join(''):`<button class="pri sm" onclick="mgSySign('${t}','${o.key}')">Annehmen</button>`;
      return`<div class="spo">${spHead(o.n,`<span class="chip">${o.fin?'verhandelt ✓':o.nr?'Runde '+o.nr:'Angebot'}</span>`,false)}<div class="spm">${eur(o.pm)} je Spiel · Heim +${eur(o.hz)} · Grundgebühr ${eur(o.gf)}</div><div class="row" style="margin-top:6px;gap:6px;flex-wrap:wrap">${btn}${o.fin||o.nr>=3?'':`<button class="ghost sm" onclick="syCtr('${t}','${o.key}')">Gegenangebot</button>`}<button class="ghost sm" onclick="mgSyNo('${t}','${o.key}')">Ablehnen</button></div></div>`}).join('');
    const wait=free&&!ofs.length?`<div class="mut" style="margin-top:6px">Gerade kein Angebot, neue Angebote kommen nach einigen Spieltagen.</div>`:'';
    return`<div class="card"><b>${SYN[t]}</b><span class="mut"> ${S2.length-free} von ${S2.length} belegt</span>${rows}${ob?`<div class="mut" style="margin:10px 0 4px">Angebote</div>${ob}`:''}${wait}</div>`}).join('');
  return intro+tot+tier}
