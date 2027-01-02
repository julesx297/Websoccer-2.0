/* 90:01, Saisonrückblick. Read only completed archives; no DB writes and no
   use of new-season player stats as past-season facts. */
let _recapTimer=0,_recapSeen=new Set();
const REC_CH=['Deine Saison','Spieler der Saison','Bestwerte','Dein Moment','Entwicklung','Deine Erfolge'];
const recapNumber=v=>v==null?'–':Number(v).toLocaleString('de-DE',{maximumFractionDigits:2});
const recapStat=(v,l)=>`<div class="hc-recap-stat"><strong>${recapNumber(v)}</strong><small>${esc(l)}</small></div>`;
const recapNote=(title,body)=>`<div class="hc-recap-note"><b>${esc(title)}</b><small>${esc(body)}</small></div>`;
function recapArchiveEnd(a){
  const days=hcSeasonMatches(+a.season),last=Math.max(0,...days.map(x=>Number(x.ko)||0)),prep=S?.prep?.season===+a.season+1?Number(S.prep.start)||0:0;
  return Math.max(Number(a.endAt)||0,last?last+LIVE:0,prep)
}
function recapArchiveRows(c){
  if(!c||!S)return [];
  const seen=new Set(),out=[];
  for(const a of [...(ARC||[])].sort((x,y)=>+y.season-+x.season)){
    const season=+a?.season;if(!Number.isInteger(season)||season<1||season>=S.season||seen.has(season))continue;
    seen.add(season);
    let lg=0,row=null;
    for(const i of [1,2,3]){row=(a.tables?.[i]||(i===1?a.tab:[])||[]).find(x=>x.id===c.id);if(row){lg=i;break}}
    if(!row&&!a.recap?.[c.id]&&!a.clubRecords?.[c.id])continue;
    out.push({a,season,lg,row,endAt:recapArchiveEnd(a)});
  }
  return out
}
function recapData(c,season,now=Date.now()){
  const x=recapArchiveRows(c).find(x=>x.season===+season);if(!x||now<x.endAt)return null;
  const {a,lg,row}=x,days=hcSeasonMatches(x.season).filter(day=>!day.ko||now>=day.ko+LIVE),
    r=a.recap?.[c.id]||hcRecapLeagueStats(c.id,days),complete=r.games===NMD,
    cr=a.clubRecords?.[c.id],fallback=(k)=>(a[k]||[]).filter(p=>p.club===c.id||(!p.club&&p.c===c.name)),
    gl=cr?.gl||fallback('gl'),as=cr?.as||fallback('as'),
    prev=ARC.find(i=>+i.season===x.season-1),before=prev?.recap?.[c.id]?.strengths,after=r.strengths,
    names=new Map((cr?.players||[]).map(p=>[p.id,p.n])),changes=before&&after?Object.entries(after).filter(([id,s])=>Number.isFinite(s)&&Number.isFinite(before[id])).map(([id,s])=>({id,n:names.get(id)||c.players.find(p=>p.id===id)?.n||'',old:before[id],new:s,d:s-before[id]})).filter(p=>p.n).sort((a,b)=>b.d-a.d||a.n.localeCompare(b.n,'de')):null;
  const cups=CUPS['s'+x.season],cup=!!(a.cup===c.id&&(!cups?.rd?.[CUPK]?.ko||hcCupComplete(cups.rd[CUPK]))||hcCupWinner(cups)===c.id),
    supercup=scRecords().some(y=>+y.s===x.season&&y.w===c.id),titles=[];
  if(+row?.pos===1&&lg)titles.push({n:LGN[lg]+'-Meister',img:'league'});
  if(cup)titles.push({n:'Pokalsieger',img:'cup'});if(supercup)titles.push({n:'Supercup-Sieger',img:'supercup'});
  const next=lg>1&&+row?.pos>0&&+row.pos<=2?'Aufstieg in '+LGN[lg-1]:lg>0&&lg<3&&+row?.pos>=LSZ-1?'Abstieg in '+LGN[lg+1]:'';
  const development=r.development?.compared>0?{...r.development,from:'first'}:changes?.length?{compared:changes.length,gains:changes.filter(p=>p.d>0).length,best:changes.find(p=>p.d>0)||null,from:'prior'}:null;
  return {...x,r,complete,gl,as,development,titles,next}
}
function recapArchiveHTML(c){
  const rows=recapArchiveRows(c).filter(x=>Date.now()>=x.endAt);
  return `<section class="hc-recap-archive" aria-label="Saisonrückblick"><div class="hc-recap-archive-heading"><span>${hcI('trophy')}</span><div><b>Saisonrückblick</b><small>Deine Highlights in sechs Kapiteln</small></div></div>${rows.length?rows.map(x=>`<button class="hc-recap-archive-row" type="button" onclick="recapShow(${x.season},0)"><span><b>Saison ${x.season}</b><small>${x.lg?esc(LGN[x.lg])+(x.row?.pos?' · Platz '+x.row.pos:''):'Archiviert'}</small></span><i>Rückblick ansehen</i>${hcI('arrow')}</button>`).join(''):'<p class="mut">Nach dem ersten vollständig abgeschlossenen Ligajahr wartet hier dein persönlicher Rückblick.</p>'}</section>`
}
const recapKey=(c,s)=>'ws_recap_9001:'+encodeURIComponent(me)+':'+encodeURIComponent(c.id)+':'+s;
function recapMark(c,s){const key=recapKey(c,s);_recapSeen.add(key);lsS(key,'1')}
function recapHero(c,d,chapter,title,lead,value,photo,extra=''){
  return `<div class="hc-recap-hero hc-recap-art-${chapter}"><img class="hc-recap-photo" src="${photo}" alt="" loading="eager"><div class="hc-recap-hero-content"><small>SAISON ${d.season} · DEIN VEREIN</small><h2 id="hc-recap-heading">${title}</h2>${value}<b class="hc-recap-lead">${esc(lead)}</b>${extra}</div></div>`
}
const recapName=v=>esc(v?.n||'Nicht archiviert');
function recapPlayerPortrait(id){try{const p=findP(id)?.p;return p?faceLive(p,110):''}catch(e){return ''}}
function recapChapter(c,d,i){
  const r=d.r,club=crest(c.id,50),name=esc(d.row?.n||c.name);
  const mark=x=>`<span class="hc-recap-big">${x}</span>`,stats=(...rows)=>`<div class="hc-recap-stats">${rows.map(([v,l])=>recapStat(v,l)).join('')}</div>`;
  const league=d.lg?LGN[d.lg]:'Liga',full=r.games===NMD;
  if(i===0){
    const val=d.row?.pos?mark(d.row.pos+'.'):mark('–'),label=d.row?.pos===1?'MEISTER · '+league.toUpperCase():d.row?.pos?'ABSCHLUSS · '+league.toUpperCase():'LIGAPLATZ NICHT ARCHIVIERT',
      lead=d.row?.pos===1?'Was für eine Saison.':'Deine Saison im Rückblick.';
    return recapHero(c,d,i,lead,label,val,d.row?.pos===1?'img/history/league.webp':'img/neon-stadium.webp',`<div class="hc-recap-club">${club}<b>${name}</b></div>`)+
      '<div class="hc-recap-sub">DEINE SAISON IN ZAHLEN · LIGA</div>'+stats([d.row?.pts??(full?r.w*3+r.d:null),'Punkte'],[full?r.w:null,'Siege'],[d.row?.gf??(full?r.gf:null),'Tore'])+
      recapNote(d.next||'30 Spieltage pro Saison',r.best?'Höchster archivierter Ligasieg: '+r.best.gf+':'+r.best.ga+' am '+r.best.md+'. Spieltag.':'Deine Leistungen bleiben in der Saisonchronik erhalten.');
  }
  if(i===1){
    const p=r.potY,has=!!p,photo=has?recapPlayerPortrait(p.id):'';
    const label=has?'Beste archivierte Ø-Note · Liga':'Keine ausreichenden archivierten Noten';
    return recapHero(c,d,i,'Spieler der Saison',label,has?mark(recapNumber(p.avg)):mark('–'),'img/stadien/'+c.id+'.jpg',has?`<div class="hc-recap-player">${photo}<b>${recapName(p)}</b></div>`:'')+
      '<div class="hc-recap-sub">LEISTUNG UND KONSTANZ</div>'+stats([p?.games??null,'Bewertete Spiele'],[p?.avg??null,'Ø-Note'],[r.noted??null,'Spiele mit Noten'])+
      recapNote('So wird gewählt','Höchste durchschnittliche Spielnote bei mindestens '+Math.ceil(NMD/2)+' bewerteten Ligaspielen.'+(r.noted<NMD?' Nicht vollständig archivierte Spielnoten können die Auswahl einschränken.':''));
  }
  if(i===2){
    const top=d.gl[0],assist=d.as[0];
    return recapHero(c,d,i,'Deine Bestwerte','Tore in Liga & Pokal',top?mark(recapNumber(top.v)):mark('–'),'img/club-overview/fans.webp',top?`<div class="hc-recap-player">${recapPlayerPortrait(top.id)}<b>${recapName(top)}</b></div>`:'')+
      '<div class="hc-recap-sub">SAISONSTATISTIK</div>'+stats([assist?.v??null,'Beste Vorlagenzahl'],[full?r.clean:null,'Ohne Gegentor'],[full?r.unbeaten:null,'Serie ohne Niederlage'])+
      recapNote(assist?'Vorlagenkönig: '+assist.n:'Vorlagenkönig nicht archiviert',full?'Ligaserien werden nur aus abgeschlossenen Spielen berechnet.':'Die Ligaserien sind nicht vollständig archiviert.');
  }
  if(i===3){
    const b=r.best,opp=b?.opp,o=clubs[opp],home=b?.home,
      title=b?'Dein Moment der Saison':'Kein Ligasieg archiviert';
    return recapHero(c,d,i,title,b?(full?'Höchster Ligasieg':'Höchster archivierter Ligasieg')+' · Spieltag '+b.md:'Ein Rückblick auf deine vollständigen Ergebnisse','<div class="hc-recap-duel">'+(b?club+mark(b.gf+':'+b.ga)+crest(opp,50):mark('–'))+'</div>',b&&opp?'img/stadien/'+(home?c.id:opp)+'.jpg':'img/neon-stadium.webp',b?`<div class="hc-recap-duel-label">${name} <span>vs.</span> ${esc(o?.name||opp)}</div>`:'')+
      '<div class="hc-recap-sub">DEINE BILANZ · LIGA</div>'+stats([full?r.w:null,'Siege'],[full?r.d:null,'Remis'],[full?r.l:null,'Niederlagen'])+
      recapNote(b?(home?'Heimerfolg':'Auswärtserfolg'):'Auswertung nicht verfügbar',b?'Ein Vorsprung von '+(b.gf-b.ga)+' Tor'+(b.gf-b.ga===1?'':'en')+'.':'Es werden nur tatsächlich gespielte Ergebnisse ausgewertet.');
  }
  if(i===4){
    const dev=d.development,best=dev?.best,gains=dev?.gains;
    return recapHero(c,d,i,'Dein Kader entwickelt sich',best?'Größter dokumentierter Stärkezuwachs':'Durchschnittsstärke am Saisonende',best?mark('+'+best.d):mark(recapNumber(r.avgStrength)),'img/facilities/campus.webp',best?`<div class="hc-recap-player">${recapPlayerPortrait(best.id)}<b>${recapName(best)}</b></div>`:'')+
      '<div class="hc-recap-sub">STÄRKE AM SAISONENDE</div>'+stats([r.kader??null,'Spieler'],[r.avgStrength??null,'Ø-Stärke'],[gains??null,'Spieler verbessert'])+
      recapNote(best?best.n+' · '+best.old+' → '+best.new:'Entwicklungsarchiv',dev?dev.from==='first'?'Vergleich vom ersten Ligaspiel bis Saisonende · '+dev.compared+' Spieler im Kader zu beiden Zeitpunkten.':'Vergleich seit Ende der Vorsaison · '+dev.compared+' Spieler in beiden Saisonabschlüssen.':'Keine vergleichbaren Startwerte archiviert. Es werden keine Fortschritte geschätzt.');
  }
  const n=d.titles.length;
  return recapHero(c,d,i,n?'Das bleibt für immer.':'Weiter geht’s.',n?'Gewonnene Titel · Saison '+d.season:'Vereinsgeschichte · Saison '+d.season,mark(n),n?'img/history/'+d.titles[0].img+'.webp':'img/history/room.webp',`<div class="hc-recap-club">${club}<b>${name}</b></div>`)+
    '<div class="hc-recap-sub">DEINE TITEL</div>'+(n?`<div class="hc-recap-titles">${d.titles.map(t=>`<div><img src="img/history/${t.img}.webp" alt=""><b>${esc(t.n)}</b></div>`).join('')}</div>`:recapNote('Noch kein Titel aus dieser Saison','Die nächste Saison bringt neue Chancen.'))+
    recapNote('Deine Geschichte geht weiter.','Diesen Rückblick kannst du jederzeit in deiner Vereinsgeschichte erneut ansehen.');
}
function recapShow(season,i=0){
  const c=mine(),d=recapData(c,season);if(!d)return;
  i=Math.max(0,Math.min(REC_CH.length-1,Number(i)||0));const last=i===REC_CH.length-1;
  clearTimeout(_recapTimer);_recapTimer=0;recapMark(c,d.season);
  DK='seasonrecap';DKID=String(d.season);DKRESUME=null;
  dlg(`<article class="hc-recap" data-recap-page="${i+1}" data-recap-season="${d.season}">
    <div class="hc-recap-top"><img src="icons/wordmark-9001.svg" alt="90:01"><span>Saison ${d.season} · ${REC_CH[i]}</span><button type="button" onclick="recapFinish()" aria-label="Rückblick schließen">×</button></div>
    <div class="hc-recap-progress" role="progressbar" aria-label="Saisonrückblick" aria-valuenow="${i+1}" aria-valuemin="1" aria-valuemax="6">${REC_CH.map((_,j)=>`<i class="${j<=i?'active':''}"></i>`).join('')}</div>
    <div class="hc-recap-caption"><b>DEIN SAISONRÜCKBLICK</b><span>${String(i+1).padStart(2,'0')} / 06</span></div>
    <div class="hc-recap-body">${recapChapter(c,d,i)}</div>
    <div class="hc-recap-footer">${i?`<button class="hc-recap-back" type="button" onclick="recapShow(${d.season},${i-1})">${hcI('back')} Zurück</button>`:'<button type="button" class="hc-recap-back" onclick="recapFinish()">Später ansehen</button>'}<button type="button" class="hc-recap-next" onclick="${last?'recapFinish()':`recapShow(${d.season},${i+1})`}">${last?'Fertig':'Weiter · '+REC_CH[i+1]} ${hcI('arrow')}</button></div>
  </article>`);
  const el=document.getElementById('dlg');if(el?.setAttribute){el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','hc-recap-heading')}refreshDialogPlayerPhotos()
}
function recapFinish(){clearTimeout(_recapTimer);_recapTimer=0;closeD()}
const recapEligible=()=>!!me&&me!=='u_serverbot'&&tab==='home'&&!!mine()&&D?.status!=='running'&&D?.status!=='lobby'&&!!lsG(HC_INTRO_KEY,'');
function recapMaybe(){
  if(_recapTimer||!recapEligible()||document.getElementById('dlg')||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;
  const c=mine(),x=recapArchiveRows(c).find(x=>x.season===S.season-1);if(!x)return;
  const k=recapKey(c,x.season);if(_recapSeen.has(k)||lsG(k,''))return;
  const delay=Math.max(700,x.endAt-Date.now()+100);
  if(delay>24*3600000)return;
  _recapTimer=setTimeout(()=>{_recapTimer=0;if(!recapEligible()||document.getElementById('dlg')||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;const own=mine();if(own?.id!==c.id||S.season!==x.season+1||_recapSeen.has(k)||lsG(k,''))return;if(recapData(own,x.season))recapShow(x.season);else recapMaybe()},delay)
}
