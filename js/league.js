/* Liga-Extras: Tabellen-Ansichten, Spieltagsvorschau */
let TBM='all';
const tbSet=v=>{TBM=v;render()};
function tblCalc(mode,lg){
  const t={};IDS.forEach(id=>{if(clubs[id]&&lgOf(id)===lg)t[id]={id,mgr:clubs[id].mgr,sp:0,s:0,u:0,n:0,tp:0,tg:0,pts:0,fm:[]}});
  Object.values(md).filter(x=>x.season===S.season&&(!x.ko||Date.now()>=x.ko+LIVE)).sort((a,b)=>a.md-b.md).forEach(x=>x.r.forEach(([h,a,hg,ag])=>{
    const H=t[h],A=t[a];if(!H||!A)return;
    const on=(T,f,g)=>{T.sp++;T.tp+=f;T.tg+=g;if(f>g){T.s++;T.pts+=3;T.fm.push('S')}else if(f===g){T.u++;T.pts++;T.fm.push('U')}else{T.n++;T.fm.push('N')}};
    if(mode!=='away')on(H,hg,ag);if(mode!=='home')on(A,ag,hg)}));
  let L=Object.values(t);
  if(mode==='form')L.forEach(T=>{const f=T.fm.slice(-5);T.s=f.filter(x=>x==='S').length;T.u=f.filter(x=>x==='U').length;T.n=f.filter(x=>x==='N').length;T.pts=T.s*3+T.u;T.sp=f.length;T.tp=T.tg=0});
  return L.sort((x,y)=>y.pts-x.pts||(y.tp-y.tg)-(x.tp-x.tg)||y.tp-x.tp)}
function scorersHTML(lg){
  const matches=Object.values(md).filter(x=>x.season===S.season&&(!x.ko||Date.now()>=x.ko+LIVE)).flatMap(x=>x.r||[]).filter(m=>lgOf(m[0])===lg&&lgOf(m[1])===lg);
  return hcCompetitionLeaders(matches,LGN[lg]);
}
let TFULL=(()=>{try{const saved=localStorage.getItem('ws_table_full');if(saved!==null)return saved==='1'}catch(_){}return typeof matchMedia==='function'&&matchMedia('(min-width: 960px)').matches})();function tfTog(b){TFULL=!TFULL;try{localStorage.setItem('ws_table_full',TFULL?'1':'0')}catch(_){}b.classList.toggle('on',TFULL);b.textContent=TFULL?'Kompakt':'Alle Spalten';document.querySelectorAll('table.lt').forEach(t=>t.classList.toggle('full',TFULL))}

function hcLeagueTabs(lg){return `<div class="hc-lg-tabs" role="group" aria-label="Liga">${[1,2,3].map(n=>`<button class="${lg===n?'on':''}" aria-pressed="${lg===n}" onclick="LV=${n};render()">${esc(LGN[n])}</button>`).join('')}</div>`}
function hcTableHTML(c){
  const lg=mdLg(),mode=TBM,L=mode==='all'?table(lg):mode==='sc'?[]:tblCalc(mode,lg),base=mode==='all'?L:table(lg),i=c?base.findIndex(x=>x.id===c.id):-1,own=base[i],played=Math.max(0,...base.map(x=>x.sp)),total=base.length;
  const header=`<section class="hc-lg-head"><div class="hc-lg-head-top"><div>${hcI('trophy')}<span><small>SAISON ${S.season}</small><b>${esc(LGN[lg])}</b></span></div><b class="hc-lg-tag">${S.paused?'Liga pausiert':played>=NMD?'Saison beendet':played+' / '+NMD+' Spieltage'}</b></div><div class="hc-lg-track"><i style="width:${cl(played/NMD*100,0,100)}%"></i></div><div class="hc-lg-head-bottom"><span>${played} / ${NMD} Spieltage abgeschlossen · ${total} Vereine</span>${own&&own.sp?`<b>Dein Verein: ${i+1}. · ${own.pts} Pkt.</b>`:own?'<b>Dein Verein ist dabei</b>':''}</div></section>`;
  const bar=`<div class="hc-lg-filter"><div class="hc-lg-modes" role="group" aria-label="Tabellenansicht">${[['all','Gesamt'],['home','Heim'],['away','Auswärts'],['form','Form'],['sc','Torjäger']].map(([k,l])=>`<button class="${mode===k?'on':''}" aria-pressed="${mode===k}" onclick="tbSet('${k}')">${l}</button>`).join('')}</div>${mode!=='sc'?`<button class="hc-lg-full ${TFULL?'on':''}" onclick="tfTog(this)">${TFULL?'Kompakt':'Alle Spalten'}</button>`:''}</div>`;
  const legend=mode==='all'?`<div class="hc-lg-legend">${lg===1?'<span class="hc-lg-legend-champ">Meister · Supercup</span>':''}${lg>1?'<span class="hc-lg-legend-up">Aufstieg</span>':''}${lg<3?'<span class="hc-lg-legend-down">Abstieg</span>':''}<span class="hc-lg-legend-own">Dein Verein</span></div>`:'';
  const fm=r=>r.fm.slice(-5).map(x=>`<i class="hc-lg-form ${x}" title="${({S:'Sieg',U:'Unentschieden',N:'Niederlage'})[x]}">${x}</i>`).join('');
  const rankClass=(r,j)=>[c&&r.id===c.id?'me':'',mode==='all'&&lg===1&&j===0?'champ':'',mode==='all'&&lg>1&&j<2?'top':'',mode==='all'&&lg<3&&j>=LSZ-2?'bot':''].filter(Boolean).join(' ');
  const name=r=>`<button class="hc-lg-club" onclick="showC('${r.id}')">${crest(r.id,25)}<span><b>${esc(clubs[r.id].name)}</b>${r.mgr?`<small>${esc(r.mgr)}</small>`:''}</span></button>`;
  const tableHTML=`<div class="card tw hc-lg-table-wrap"><table class="lt hc-lg-table${TFULL?' full':''}${mode==='form'?' hud-form-table':''}"><thead><tr><th>#</th><th>Verein</th><th>Sp</th><th>S</th><th>U</th><th>N</th><th>${mode==='form'?'Serie':'Tore'}</th><th class="df">Diff</th><th>Pkt</th></tr></thead><tbody>${L.map((r,j)=>`<tr class="${rankClass(r,j)}"><td><span class="hc-lg-rank">${j+1}</span></td><td>${name(r)}${mode==='form'?`<div class="hc-lg-form-mobile">${fm(r)}</div>`:''}</td><td>${r.sp}</td><td>${r.s}</td><td>${r.u}</td><td>${r.n}</td><td>${mode==='form'?`<div class="hc-lg-forms">${fm(r)}</div>`:r.tp+':'+r.tg}</td><td class="df">${mode==='form'?'–':(r.tp-r.tg>0?'+':'')+(r.tp-r.tg)}</td><td><b class="hc-lg-points">${r.pts}</b></td></tr>`).join('')}</tbody></table></div>`;
  const note=mode==='all'?`${lg>1?'Die ersten 2 steigen auf. ':''}${lg<3?'Die letzten 2 steigen ab. ':''}${lg===1?'Der Meister qualifiziert sich für den Supercup; beim Double tritt der Vizemeister an.':'Der Erste gewinnt den Titel dieser Liga.'}`:mode==='home'?'Nur Heimspiele.':mode==='away'?'Nur Auswärtsspiele.':'Die letzten 5 Spiele jedes Vereins.';
  const prizes=mode==='all'?acc('hc-lg-prizes','Preisgeld am Saisonende',`<div class="mut" style="margin:5px 0 8px">Auszahlung nach Tabellenplatz in der abgeschlossenen Liga, vor Auf- und Abstieg. Vereinsziele und Sponsorenprämien zählen zusätzlich.</div>${Array.from({length:LSZ},(_,i)=>`<div class="match"><span>Platz ${i+1}${lg>1&&i<2?' · Aufstieg':lg===1&&i===0?' · Meister':lg<3&&i>=LSZ-2?' · Abstieg':''}</span><b>${eur(leaguePrize(lg,i+1))}</b></div>`).join('')}`):'';
  const champs=hcLeagueChampions(lg);const history=mode==='all'&&champs.length?acc('hc-lg-hof','Meister früherer Saisons · '+LGN[lg],champs.map(h=>`<div class="match"><span>Saison ${h.season}</span><b>${clubs[h.id]?cn(h.id):esc(h.name)}</b></div>`).join('')):'';
  return `<div class="hc-competition-page">${hcCompetitionNav('table')}${header}${hcLeagueTabs(lg)}${bar}${mode==='sc'?scorersHTML(lg):tableHTML+'<small class="hc-table-scroll-note">← Weitere Spalten horizontal wischen →</small>'+legend+`<small class="hc-game-note">${note}</small>`}${prizes}${history}${mode==='all'?'<div class="card hc-comp-rule"><b>Pokale & Qualifikation</b><div class="mut">Alle 48 Vereine nehmen am Pokal teil. Der Pokalsieger qualifiziert sich unabhängig von seiner Liga für den Supercup.</div></div>'+hcCompetitionCalendar(c)+hcScheduleNote():''}</div>`;
}
function hcScheduleNote(){return '<small class="hc-game-note">Spieltage: Montag und Mittwoch 20:00 Uhr, Samstag 18:00 Uhr (deutsche Zeit). Aufstellung und Transfers müssen vor der Simulationsfrist ('+PRE_MINUTES+' Minuten vor Anpfiff) abgeschlossen sein. Ist niemand online, wird die Simulation beim nächsten Öffnen nachgeholt.</small>'}
function hcScheduleAutoDay(){const now=Date.now(),active=Object.values(md).filter(x=>x.season===S.season&&x.ko&&now<x.ko+LIVE&&x.md>=1&&x.md<=NMD).sort((a,b)=>b.md-a.md)[0];return cl(!S.paused&&active?active.md:S.md||1,1,NMD)}
function hcScheduleDay(){return cl(mdSel||hcScheduleAutoDay(),1,NMD)}
function hcScheduleSet(d){mdSel=d==='auto'?null:cl(+d||1,1,NMD);render()}
function hcGameRow(h,a,x,r,key,c,featured=false){
  const s=r?mstate(x,r):null,own=!!(c&&(h===c.id||a===c.id)),status=s?s.st==='fin'?'Beendet':s.st==='live'?`LIVE ${s.min}'`:'Anstoß '+hcKickoff(x.ko).split(', ').pop():'Ausstehend';
  const score=s&&s.st!=='pre'?`${s.hg} : ${s.ag}`:'– : –';
  const team=(id,side)=>`<button class="hc-game-team ${side}" onclick="event.stopPropagation();showC('${id}')" aria-label="${esc(clubs[id]?.name||'Verein')}: Verein ansehen">${crest(id,32)}<b>${esc(clubs[id]?.name||'–')}</b></button>`;
  const photo=featured&&stadUrl(h)?`<img class="hc-game-photo" src="${stadUrl(h)}" alt="" loading="lazy">`:'';
  const venue=featured&&clubs[h]?`<span class="hc-game-venue">${hcI('stadium')}${stName(MGD(clubs[h]),clubs[h])}</span>`:'';
  const attendance=s&&s.st!=='pre'&&x.at?.[h]?`<span>${x.at[h].toLocaleString('de-DE')} Zuschauer</span>`:'';
  const scoreMarkup=`<b>${score}</b><small>${status}</small>`;
  const scoreBox=r?`<button class="hc-game-score ${s.st}" onclick="event.stopPropagation();showM('${key}','${h}','${a}')" aria-label="Spielbericht: ${esc(clubs[h].name)} gegen ${esc(clubs[a].name)}">${scoreMarkup}</button>`:`<span class="hc-game-score pending">${scoreMarkup}</span>`;
  const inner=`${featured?`<div class="hc-game-feature-head">${photo}<span><small>${own?'DEIN SPIEL':'BEGEGNUNG'}</small><b>${own?(h===c.id?'Heimspiel':'Auswärtsspiel'):'Spieltag '+(x?.md||hcScheduleDay())}</b>${venue}</span>${r?hcI('arrow'):''}</div>`:''}<div class="hc-game-duel">${team(h,'home')}${scoreBox}${team(a,'away')}</div>${attendance?`<div class="hc-game-attendance">${attendance}${r?'<span>Spielbericht ›</span>':''}</div>`:r?'<div class="hc-game-attendance"><span>Spielbericht / Ticker ›</span></div>':''}`;
  const attrs=`class="hc-game-row${own?' is-own':''}${featured?' featured':''}" data-fixture="${h}-${a}"`;
  return `<article ${attrs}${r?` onclick="showM('${key}','${h}','${a}')" style="cursor:pointer"`:''}>${inner}</article>`;
}
function hcScheduleHTML(c){
  const lg=mdLg(),d=hcScheduleDay(),key='s'+S.season+'_'+d,x=md[key],pairs=fixt(d,lg),own=c&&pairs.find(p=>p.includes(c.id)),rest=pairs.filter(p=>p!==own);
  const state=x?.r?.length?mstate(x,x.r[0]):null,confirmed=!S.paused&&d===S.md&&S.nextSim<8e15;
  const status=state?.st==='fin'?'Beendet':state?.st==='live'?`LIVE ${state.min}'`:state?.st==='pre'?'Anstoß '+hcKickoff(x.ko)+' Uhr':S.paused?'Liga pausiert · Anstoß offen':confirmed?'Anstoß '+hcKickoff(S.nextSim)+' Uhr':'Anstoß noch offen';
  const row=p=>hcGameRow(p[0],p[1],x,x?.r?.find(q=>q[0]===p[0]&&q[1]===p[1]),key,c,p===own);
  const selector=`<div class="hc-game-nav"><button onclick="mdGo(-1)" aria-label="Vorheriger Spieltag" ${d===1?'disabled':''}>‹</button><label><small>SPIELTAG</small><select aria-label="Spieltag wählen" onchange="hcScheduleSet(this.value)">${Array.from({length:NMD},(_,i)=>`<option value="${i+1}" ${i+1===d?'selected':''}>${i+1} / ${NMD}</option>`).join('')}</select></label><button onclick="mdGo(1)" aria-label="Nächster Spieltag" ${d===NMD?'disabled':''}>›</button><button class="hc-game-current" onclick="hcScheduleSet('auto')">Aktuell</button></div>`;
  return `<div class="hc-competition-page">${hcLeagueTabs(lg)}<section class="hc-lg-head hc-game-head"><div class="hc-lg-head-top"><div>${hcI('calendar')}<span><small>SAISON ${S.season} · ${esc(LGN[lg])}</small><b>Spieltag ${d}</b></span></div><b class="hc-lg-tag ${state?.st==='live'?'live':''}">${status}</b></div>${selector}</section>${own?row(own):''}<div class="hc-game-list-heading"><b>${own?'Weitere Begegnungen':'Begegnungen'}</b><span>${rest.length} Spiele</span></div><div class="hc-game-grid">${rest.map(row).join('')||(!own?'<div class="card">Keine Begegnungen geplant.</div>':'')}</div>${x?hlHTML(key,x,pairs):''}${hcCompetitionCalendar(c)}${hcScheduleNote()}</div>`;
}
function hcLiveHeader(cur,s){
  const state=s.st==='pre'?'Anstoß '+hcKickoff(cur.ko)+' Uhr':s.st==='live'?`LIVE ${s.min}'`:'Beendet',goals=cur.r.reduce((n,r)=>{const a=mstate(cur,r);return n+a.hg+a.ag},0);
  return `<div class="hc-lg-head-top"><div>${hcI('live')}<span><small>SAISON ${cur.season} · LIVE-CENTER</small><b>Spieltag ${cur.md}</b></span></div><b class="hc-lg-tag ${s.st==='live'?'live':''}">${s.st==='live'?'<i class="hc-tick-live-dot"></i> ':''}${state}</b></div>${hcTickerProgress(s)}<div class="hc-tick-overview"><div><strong>${cur.r.length}</strong><small>Partien</small></div><div><strong>${goals}</strong><small>${s.st==='live'?'Tore bisher':'Tore'}</small></div><div><strong>${s.st==='pre'?'–':s.min+"'"}</strong><small>Spielminute</small></div></div><small class="hc-game-note">${s.st==='live'?'Der Ticker aktualisiert sich automatisch.':s.st==='fin'?'Alle Ergebnisse sind verfügbar.':'Die Partien beginnen in Kürze.'}</small>`;
}
function hcLiveMatches(c,cur,key){
  const own=c&&cur.r.find(r=>r[0]===c.id||r[1]===c.id),lg=mdLg();
  const rows=cur.r.filter(r=>lgOf(r[0])===lg&&r!==own),head=`<div class="hc-game-list-heading"><b>Ergebnisse</b><span>${esc(LGN[lg])} · ${rows.length+(own&&lgOf(own[0])===lg?1:0)} Spiele</span></div>`;
  return hcLeagueTabs(lg)+(own?hcGameRow(own[0],own[1],cur,own,key,c,true):'')+head+`<div class="hc-game-grid">${rows.map(r=>hcGameRow(r[0],r[1],cur,r,key,c)).join('')}</div>`;
}
/* Filters are only UI state; they never change what is published. */
let HC_TICK_FILTER='all',HC_TICK_DAY='';
function hcTickerSetFilter(filter){if(['all','goals','own'].includes(filter)){HC_TICK_FILTER=filter;render()}}
function hcLiveEvents(cur){
  return cur.r.flatMap(r=>hcTickerVisibleEvents(r,mstate(cur,r)).map(f=>({...f,r}))).sort((a,b)=>+b.e[0]-+a.e[0]||b.i-a.i);
}
function hcLiveFeed(feed,c,key,s){
  if(HC_TICK_DAY!==key){HC_TICK_DAY=key;HC_TICK_FILTER='all'}
  if(!c&&HC_TICK_FILTER==='own')HC_TICK_FILTER='all';
  const own=f=>c&&(f.r[0]===c.id||f.r[1]===c.id);
  const all=feed.filter(f=>HC_TICK_FILTER==='goals'?f.e[1]==='g':HC_TICK_FILTER==='own'?own(f):true);
  const filters=[['all','Alle'],['goals','Tore'],...(c?[['own','Mein Spiel']]:[])];
  return `<div class="hc-game-list-heading hc-tick-list-head"><b>${hcI('live')} Liveticker</b><span>Alle Ligen</span></div><div class="hc-tick-filters" role="group" aria-label="Liveticker filtern">${filters.map(([k,t])=>`<button type="button" class="${HC_TICK_FILTER===k?'on':''}" aria-pressed="${HC_TICK_FILTER===k}" onclick="hcTickerSetFilter('${k}')">${t}</button>`).join('')}</div><div class="hc-tick-feed" aria-label="Spielereignisse">${all.length?all.slice(0,50).map((f,i)=>hcTickerEventRow(f,f.r,{listing:true,key,latest:i===0&&s.st==='live'})).join(''):`<div class="hc-tick-feed-empty">${hcI('clock')} <span>${s.st==='pre'?'Anpfiff steht bevor.':HC_TICK_FILTER==='all'?'Noch keine Ereignisse.':'Noch keine passenden Ereignisse.'}</span></div>`}</div><small class="hc-tick-feed-foot">${Math.min(all.length,50)} von ${all.length} Ereignissen · Neueste zuerst</small>`;
}
