/* 90:01 Spieltagszeitung: a read-only editorial view derived from completed
   league matches and already-public transfer feed entries. No private offers,
   fictional rumours, live-simulation spoilers or mutations of season data. */
let MAG_EDITION='',MAG_VIEW='highlights',MAG_LEAGUE=0,MAG_LAST_HOME='',MAG_LAST_RENDERED='';
const magName=id=>clubs[id]?.name||id;
const magArg=x=>esc(JSON.stringify(x));
const magSort=(a,b)=>b.x.season-a.x.season||b.x.md-a.x.md||a.key.localeCompare(b.key);
function magEditions(now=Date.now(),records=md){
  const valid=new Map();
  for(const [key,x] of Object.entries(records||{})){
    if(!x||!Number.isInteger(x.season)||x.season<1||!Number.isInteger(x.md)||x.md<1||x.md>NMD||!Array.isArray(x.r)||(x.ko&&(!Number.isFinite(x.ko)||x.ko+LIVE>now)))continue;
    const matches=x.r.filter(r=>Array.isArray(r)&&r[0]!==r[1]&&clubs[r[0]]&&clubs[r[1]]&&Number.isInteger(r[2])&&Number.isInteger(r[3])&&r[2]>=0&&r[3]>=0);
    if(!matches.length)continue;
    const seen=new Set(),rows=matches.filter(r=>{const k=[r[0],r[1]].sort().join('|');if(seen.has(k))return false;seen.add(k);return true});
    const id=x.season+':'+x.md,item={key,x,rows};
    if(!valid.has(id)||key==='s'+x.season+'_'+x.md)valid.set(id,item);
  }
  return [...valid.values()].sort(magSort);
}
function magLeagueMap(season){
  if(season===S?.season)return Object.fromEntries(Object.keys(clubs).map(id=>[id,lgOf(id)]));
  const archive=(ARC||[]).find(a=>a.season===season);
  if(!archive?.tables||![1,2,3].every(l=>Array.isArray(archive.tables[l])))return null;
  const out={};for(const l of [1,2,3])for(const x of archive.tables[l])out[x.id]=l;
  return out;
}
function magScope(edition,l){
  if(!l)return edition.rows;
  const leagues=magLeagueMap(edition.x.season);
  return leagues?edition.rows.filter(r=>leagues[r[0]]===l&&leagues[r[1]]===l):edition.rows;
}
/* Interpret the detailed timeline only if it reconciles with the published
   final score. The result remains usable even with legacy/missing events. */
function magMatchFacts(r){
  const [h,a,hg,ag]=r,total=hg+ag,diff=hg-ag,winner=diff>0?0:diff<0?1:null,win=winner===null?null:r[winner],lose=winner===null?null:r[1-winner],score=[0,0];
  const goals=(Array.isArray(r[4])?r[4]:[]).filter(e=>e[1]==='g').slice().sort((x,y)=>x[0]-y[0]);
  let complete=Array.isArray(r[4])&&goals.length===total&&goals.every(e=>(e[2]===0||e[2]===1)&&Number.isFinite(e[0])&&e[0]>=0&&e[0]<=120),trailed=false,lastLead=null,scorers=new Map();
  if(complete){
    for(const g of goals){const before=winner!==null?score[winner]-score[1-winner]:0;score[g[2]]++;if(winner!==null){const after=score[winner]-score[1-winner];if(after<0)trailed=true;if(before<=0&&after>0)lastLead=g}
      if(g[3]&&g[4]){const k=g[2]+'|'+g[3],v=scorers.get(k)||{id:g[3],n:g[4],club:r[g[2]],goals:0};v.goals++;scorers.set(k,v)}}
    complete=score[0]===hg&&score[1]===ag;
  }
  const comeback=complete&&winner!==null&&trailed,late=complete&&winner!==null&&lastLead&&lastLead[0]>=85&&Math.abs(diff)===1;
  const hero=complete?[...scorers.values()].sort((x,y)=>y.goals-x.goals||String(x.id).localeCompare(String(y.id)))[0]:null;
  const priority=(comeback?28:0)+(late?18:0)+(hero?.goals>=3?14:0)+Math.min(total,12)*3+Math.min(Math.abs(diff),6)*2;
  const match=magName(h)+' – '+magName(a)+': '+hg+':'+ag+'.';
  let title=winner===null?(total>=4?'Torfestival endet unentschieden.':'Kein Sieger beim Duell.'):magName(win)+' setzt sich durch.';
  let detail=match;
  if(comeback)title=magName(win)+' dreht die Partie.';
  else if(late)title=magName(win)+' jubelt spät.';
  else if(Math.abs(diff)>=4)title=magName(win)+' feiert einen Kantersieg.';
  else if(total>=5)title='Torfestival bei '+magName(h)+'.';
  if(late)detail+=' Der entscheidende Führungstreffer fällt in Minute '+lastLead[0]+'.';
  else if(comeback)detail+=' Nach einem Rückstand gewinnt '+magName(win)+' noch die Begegnung.';
  else if(hero?.goals>=3)detail+=' '+hero.n+' erzielt '+hero.goals+' Tore.';
  return {r,total,diff,win,lose,priority,title,detail,comeback,late,complete,hero};
}
function magRatings(rows){
  const {P}=hlData({r:rows},rows.map(r=>[r[0],r[1]]));
  const seen=new Set(),valid=P.filter(p=>p.id&&p.n&&['GK','DEF','MID','FWD'].includes(p.p)&&Number.isFinite(p.nt)&&p.nt>=0&&p.nt<=10).sort(hlCmp).filter(p=>{if(seen.has(p.id))return false;seen.add(p.id);return true});
  return {top:valid[0],xi:[['GK',1,'Tor'],['DEF',4,'Abwehr'],['MID',4,'Mittelfeld'],['FWD',2,'Angriff']].map(([pos,n,label])=>({pos,n,label,list:valid.filter(p=>p.p===pos).slice(0,n)}))};
}
function magTransfers(edition,editions,now=Date.now()){
  // FEEDALL holds only the app's already-public messages (most recent 40).
  // No claims about completeness of older editions or about private offers.
  if(!Number.isFinite(edition?.x.ko)||edition.x.ko<=0)return [];
  const end=edition.x.ko+LIVE;if(end>now)return[];
  const previous=editions.find(e=>e.x.season===edition.x.season&&e.x.md<edition.x.md&&Number.isFinite(e.x.ko)&&e.x.ko<edition.x.ko);
  const start=previous?previous.x.ko+LIVE:edition.x.ko-7*864e5;
  const seen=new Set();
  return (FEEDALL||[]).filter(f=>f&&['t','a'].includes(f.ty)&&typeof f.t==='string'&&f.t.trim()&&Number.isFinite(f.ts)&&f.ts>start&&f.ts<=end&&f.ts<=now)
    .sort((a,b)=>b.ts-a.ts||a.t.localeCompare(b.t)).filter(f=>{let k=f.ts+'|'+f.t;if(seen.has(k))return false;seen.add(k);return true});
}
function magazineOpen(){MAG_EDITION='';MAG_VIEW='highlights';MAG_LEAGUE=0;go('magazine')}
function magEditionSet(key){MAG_EDITION=key;MAG_VIEW='highlights';render()}
function magViewSet(view){if(['highlights','matches','transfers'].includes(view)){MAG_VIEW=view;render()}}
function magLeagueSet(value){MAG_LEAGUE=[1,2,3].includes(+value)?+value:0;render()}
function magHeader(e,editions){
  const meta=e?'Saison '+e.x.season+' · Spieltag '+e.x.md:'Neue Ausgabe nach Abpfiff';
  return '<section class="mag-head"><div class="mag-kicker">Die Liga · Spieltagsausgabe</div><h2>90:01 MAGAZIN</h2><p>'+esc(meta)+'</p>'+(editions.length?'<div class="mag-editions"><label>Ausgabe<select aria-label="Zeitungsausgabe" onchange="magEditionSet(this.value)">'+editions.map(d=>'<option value="'+esc(d.key)+'"'+(d.key===e.key?' selected':'')+'>Saison '+d.x.season+' · Spieltag '+d.x.md+'</option>').join('')+'</select></label>'+(magLeagueMap(e.x.season)?'<label>Liga<select aria-label="Liga auswählen" onchange="magLeagueSet(this.value)">'+[[0,'Alle Ligen'],[1,'Liga 1'],[2,'Liga 2'],[3,'Liga 3']].map(([v,n])=>'<option value="'+v+'"'+(MAG_LEAGUE===v?' selected':'')+'>'+n+'</option>').join('')+'</select></label>':'')+'</div>':'')+'</section>';
}
const magTitle=(t,extra='')=>'<div class="mag-section-title"><h3>'+esc(t)+'</h3>'+extra+'</div>';
const magTabButton=(view,label)=>'<button type="button" class="'+(MAG_VIEW===view?'on':'')+'"'+(MAG_VIEW===view?' aria-current="page"':'')+' onclick="magViewSet(\''+view+'\')">'+esc(label)+'</button>';
const magShow=(key,r)=>'showM('+magArg(key)+','+magArg(r[0])+','+magArg(r[1])+')';
const magResultIcons=r=>'<span class="mag-score">'+crest(r[0],28)+'<strong>'+r[2]+' : '+r[3]+'</strong>'+crest(r[1],28)+'</span>';
function magLeadHTML(e,f){
  const r=f.r,src=stadUrl(r[0])||'img/neon-stadium.webp';
  return '<button class="mag-lead" type="button" onclick="'+magShow(e.key,r)+'" aria-label="Top-Story und Spielbericht: '+esc(f.title)+'"><img class="mag-lead-img" src="'+esc(src)+'" alt=""><div class="mag-lead-inner"><div class="mag-lead-top"><span class="mag-badge">TOP-STORY</span>'+magResultIcons(r)+'</div><h3>'+esc(f.title)+'</h3><div class="mag-lead-desc">'+esc(f.detail)+'</div><span class="mag-read">Spielbericht ansehen '+hcI('arrow')+'</span></div></button>';
}
const magTeaser=(src,tag,title,detail,action)=>'<button class="mag-teaser" type="button" onclick="'+action+'"><img src="'+src+'" alt=""><div><small>'+esc(tag)+'</small><b>'+esc(title)+'</b><span>'+esc(detail)+'</span></div>'+hcI('arrow')+'</button>';
function magStatsHTML(facts){
  const goals=facts.reduce((sum,f)=>sum+f.total,0),avg=facts.length?goals/facts.length:0,clean=facts.filter(f=>f.r[2]===0||f.r[3]===0).length;
  return magTitle('Der Spieltag in Zahlen')+'<div class="mag-stats">'+[[goals,'Tore'],[avg.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2}),'Ø pro Partie'],[clean,'Spiele zu null']].map(([n,label])=>'<div><strong>'+n+'</strong><span>'+label+'</span></div>').join('')+'</div>';
}
function magPlayerRow(p){
  const f=findP(p.id),photo=f?face(f.p,38):crest(p.c,28),tag=f?'button':'div';
  return '<'+tag+' class="mag-player"'+(f?' type="button" onclick="showP('+magArg(p.id)+')"':'')+'><span class="mag-player-photo">'+photo+'</span><span class="mag-player-copy"><b>'+esc(p.n)+'</b><small>'+esc(magName(p.c))+(p.g?' · '+p.g+' Tor'+(p.g===1?'':'e'):'')+(p.as?' · '+p.as+' Assist'+(p.as===1?'':'s'):'')+'</small></span><strong>'+p.nt.toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1})+'</strong></'+tag+'>';
}
function magXIHTML(ratings){
  const full=ratings.xi.every(x=>x.list.length===x.n);
  if(!ratings.top)return magTitle('Elf des Spieltags')+'<div class="mag-empty">Für diesen Spieltag liegen keine Spielernoten vor.</div>';
  return magTitle('Elf des Spieltags','<span class="mag-quiet">4-4-2</span>')+'<div class="mag-xi">'+(!full?'<p class="mag-quiet">Für eine vollständige Elf fehlen historische Spielernoten. Verfügbar sind:</p>':'')+ratings.xi.filter(x=>x.list.length).map(x=>'<div class="mag-pos"><h4>'+x.label+'</h4>'+x.list.map(magPlayerRow).join('')+'</div>').join('')+'</div>';
}
function magMatchList(e,facts){
  return magTitle('Alle Ergebnisse','<span class="mag-quiet">'+facts.length+' Partien</span>')+'<div class="mag-results">'+facts.map(f=>{const r=f.r;return '<button class="mag-result" type="button" onclick="'+magShow(e.key,r)+'"><span>'+crest(r[0],25)+'<b>'+esc(magName(r[0]))+'</b></span><strong>'+r[2]+' : '+r[3]+'</strong><span><b>'+esc(magName(r[1]))+'</b>'+crest(r[1],25)+'</span>'+hcI('arrow')+'</button>'}).join('')+'</div>';
}
function magTransferHTML(feed){
  return magTitle('Transfer-Ticker')+(feed.length?'<div class="mag-transfers">'+feed.map(f=>'<div class="mag-transfer"><span>'+hcI(f.ty==='a'?'clock':'transfer')+'</span><div><small>'+esc(new Date(f.ts).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'}))+'</small><b>'+esc(f.t)+'</b></div></div>').join('')+'</div>':'<div class="mag-empty">Für diese Ausgabe liegen keine öffentlichen Transfermeldungen vor.</div>')+'<p class="mag-foot">Nur veröffentlichte Liga-Meldungen. Ältere Meldungen sind möglicherweise nicht mehr im Newsfeed verfügbar.</p><button class="mag-market-btn" onclick="go(\'market\')">Aktueller Transfermarkt '+hcI('arrow')+'</button>';
}
function magazineHTML(c){
  const ed=magEditions(),e=ed.find(d=>d.key===MAG_EDITION)||ed[0];MAG_LAST_RENDERED=ed[0]?.key||'';
  if(!e)return '<div class="mag-page">'+magHeader(null,[])+'<div class="mag-empty mag-welcome"><img src="img/neon-stadium.webp" alt=""><b>Die erste Ausgabe ist in Arbeit.</b><p>Sobald der erste Ligaspieltag vollständig beendet ist, erscheint hier deine Spieltagszeitung – mit Ergebnissen, Schlagzeilen und der Elf des Spieltags.</p><button onclick="go(\'matches\')">Zum Spielplan '+hcI('arrow')+'</button></div></div>';
  if(MAG_EDITION&&!ed.some(d=>d.key===MAG_EDITION))MAG_EDITION='';
  if(!magLeagueMap(e.x.season))MAG_LEAGUE=0;
  const facts=magScope(e,MAG_LEAGUE).map(magMatchFacts).sort((a,b)=>b.priority-a.priority||String(a.r[0]).localeCompare(String(b.r[0])));
  const feed=magTransfers(e,ed),head=magHeader(e,ed)+'<div class="mag-tabs">'+magTabButton('highlights','Highlights')+magTabButton('matches','Spieltag')+magTabButton('transfers','Transfermarkt')+'</div>';
  if(MAG_VIEW==='transfers')return '<div class="mag-page">'+head+magTransferHTML(feed)+'</div>';
  if(!facts.length)return '<div class="mag-page">'+head+'<div class="mag-empty">Keine abgeschlossenen Ergebnisse für diese Liga in der gewählten Ausgabe.</div></div>';
  const ratings=magRatings(facts.map(f=>f.r));
  if(MAG_VIEW==='matches')return '<div class="mag-page">'+head+magStatsHTML(facts)+magXIHTML(ratings)+magMatchList(e,facts)+'</div>';
  const lead=facts[0],others=facts.slice(1,3),more='<button class="mag-more" onclick="magViewSet(\'matches\')">Alle Ergebnisse '+hcI('arrow')+'</button>';
  return '<div class="mag-page">'+head+'<div class="mag-editorial"><div>'+magLeadHTML(e,lead)+magTitle('Aus dem Spieltag',more)+'<div class="mag-teasers">'+
    magTeaser('img/transfers/market.webp','TRANSFER-TICKER',feed.length?'Neues vom Transfermarkt':'Transfermarkt im Blick',feed.length?feed.length+' öffentliche Meldung'+(feed.length===1?'':'en')+' in dieser Ausgabe':'Keine Meldungen für diese Ausgabe','magViewSet(\'transfers\')')+
    magTeaser('img/transfers/scouting.webp','FORMCHECK','Elf des Spieltags',ratings.top?'Beste Noten nach Position aus den Partien':'Noch keine Noten verfügbar','magViewSet(\'matches\')')+
    others.map(f=>magTeaser(stadUrl(f.r[0])||'img/neon-stadium.webp','SPIELBERICHT',f.title,magName(f.r[0])+' '+f.r[2]+':'+f.r[3]+' '+magName(f.r[1]),magShow(e.key,f.r))).join('')+
    '</div></div><aside>'+magStatsHTML(facts)+(ratings.top?magTitle('Spieler des Spieltags')+'<div class="mag-feature-player">'+magPlayerRow(ratings.top)+'</div>':'')+'</aside></div><p class="mag-foot">Redaktion aus abgeschlossenen Ligapartien · Keine Ergebnisse vor Abpfiff.</p></div>';
}
function magazineHomeTile(c){
  const e=magEditions()[0],f=e&&e.rows.map(magMatchFacts).sort((a,b)=>b.priority-a.priority||String(a.r[0]).localeCompare(String(b.r[0])))[0],image=f?stadUrl(f.r[0])||'img/neon-stadium.webp':'img/neon-stadium.webp',line=e?'Saison '+e.x.season+' · Spieltag '+e.x.md:'Nach dem ersten Spieltag';
  MAG_LAST_HOME=e?.key||'';
  return '<button class="mag-home-tile" type="button" onclick="magazineOpen()" aria-label="Spieltagszeitung öffnen"><img src="'+esc(image)+'" alt=""><span class="mag-home-info"><small>'+esc(line)+'</small><b>Spieltagszeitung</b><span>'+esc(f?f.title:'Hier erscheint deine erste Ausgabe.')+'</span></span>'+hcI('arrow')+'</button>';
}

// Clock-only rerender: publish the new edition only once when it completes.
function magazineNeedsRefresh(){const latest=magEditions()[0]?.key||'';return tab==='magazine'?latest!==MAG_LAST_RENDERED:tab==='home'?latest!==MAG_LAST_HOME:false}
