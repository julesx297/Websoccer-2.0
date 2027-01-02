/* Clean App: four permanent destinations, existing game routes unchanged. */
const GR=[
  ['home','Start',[['home','Start'],['inbox','Mitteilungen'],['homeinfo','Weitere Vereinsinfos']]],
  ['team','Team',[['teamhub','Team'],['squad','Aufstellung'],['kader','Kader'],['tak','Taktik'],['mgr:tr','Training'],['mgr:preseason','Saisonvorbereitung'],['mgr:devloan','Förderleihe'],['mgr:ct','Verträge'],['transferhub','Transfers'],['market','Transfermarkt'],['auction','Auktionen'],['offers','Angebote'],['search','Spielersuche'],['wl','Beobachtungsliste'],['tmore','Weitere Teamfunktionen']]],
  ['games','Wettbewerbe',[['gameshub','Wettbewerbe'],['matches','Spielplan'],['live','Live'],['table','Tabelle'],['cup','Pokal'],['supercup','Supercup'],['fr','Freundschaftsspiele'],['stats','Statistiken']]],
  ['club','Verein & Liga',[['clubhub','Verein & Liga'],['clubteam','Verein'],['mgr:ov','Vereinsübersicht'],['mgr:identity','Vereinsidentität'],['mgr:fin','Finanzen'],['mgr:goals','Ziele'],['mgr:board','Vorstand'],['mgr:fans','Fans'],['mgr:st','Stadion'],['mgr:stadium','Stadion'],['mgr:stadexp','Stadionausbau'],['mgr:stadrepair','Stadion reparieren'],['mgr:stadenv','Umfeld'],['mgr:stadstaff','Mitarbeiter'],['mgr:sp','Sponsoren'],['mgr:spdetail','Sponsor'],['mgr:ac','Jugend & Stab'],['mgr:observe','Spielerbeobachtung'],['cbuild','Ausbau'],['hist','Historie'],['rivalries','Rivalitäten'],['magazine','Spieltagszeitung'],['news','News'],['chat','Chat'],['cmore','Weitere Vereinsfunktionen']]],
  ['settings','Einstellungen',[['set','Einstellungen'],['admin','Admin']]]
];
const GIC={home:'claim',team:'squad',games:'matches',club:'mgr',settings:'set'};
const subKey0=()=>tab==='mgr'?'mgr:'+mgT:tab;
const subKey=()=>subKey0();
const cleanGroup=k=>GR.find(g=>g[2].some(s=>s[0]===k))||GR[0];
const hcManagerParent={rivalries:'hist','mgr:observe':'mgr:ac','mgr:identity':'mgr:ov','mgr:fin':'mgr:ov','mgr:goals':'mgr:ov','mgr:board':'mgr:ov','mgr:fans':'mgr:ov','mgr:stadium':'mgr:st','mgr:stadenv':'mgr:st','mgr:stadstaff':'mgr:st','mgr:stadexp':'mgr:stadium','mgr:stadrepair':'mgr:stadium','mgr:spdetail':'mgr:sp'};
const cleanParent=k=>['market','auction','offers','search','wl'].includes(k)?'transferhub':hcManagerParent[k]||cleanGroup(k)[2][0][0];
const goG=g=>{const G=GR.find(x=>x[0]===g);if(G)goRoot(G[2][0][0])};
const OSEEN=()=>{try{return JSON.parse(localStorage.getItem('ws_oseen')||'null')}catch(e){return null}};
const onew=()=>{const c=mine(),s=OSEEN();if(!c||!s)return 0;return offers.filter(o=>o.from===c.id&&['accepted','rejected','failed','counter'].includes(o.st)&&s[o.id]!==o.st).length};
const oMark=()=>{const s={};offers.forEach(o=>{s[o.id]=o.st});try{localStorage.setItem('ws_oseen',JSON.stringify(s))}catch(e){}};
// Navigation exactly follows the reference: five direct destinations, complete menu via hamburger.
const hcBrand=(solo=false)=>`<span class="hc-brand${solo?' hc-brand-solo':''}" aria-label="90:01"><img class="brand-9001" src="icons/wordmark-9001.svg" alt="90:01" width="420" height="116"></span>`;
const hcDesktopLinks=(sk)=>{const transfers=['transferhub','market','auction','offers','search','wl'];const active=transfers.includes(sk)?'transferhub':cleanGroup(sk)[0]==='team'?'teamhub':sk;return [['teamhub','Team','people'],['transferhub','Transfers','transfer'],['chat','Chat','chat']].map(([k,l,ic])=>`<button class="hc-desktop-link${active===k?' on':''}" onclick="goRoot('${k}')" aria-label="${l}">${hcI(ic)}<span>${l}</span></button>`).join('')};
function hcMeasureHeader(){const h=document.querySelector('header');if(h?.offsetHeight&&document.body?.style?.setProperty)document.body.style.setProperty('--hc-nav-top',h.offsetHeight+'px')}
if(typeof ResizeObserver==='function'){const h=document.querySelector('header');if(h)new ResizeObserver(hcMeasureHeader).observe(h)}
const hudNav=[['home','Start','home'],['teamhub','Team','people'],['gameshub','Wettbewerbe','trophy'],['clubhub','Verein & Liga','stadium'],['set','Einstellungen','settings']];
function hudMenu(){
  const c=mine();if(!c)return;
  const item=(k,t,icon)=>`<button class="hud-menu-row${subKey()===k?' on':''}" ${subKey()===k?'aria-current="page"':''} onclick="closeD();go('${k}')">${hcI(icon)}<span>${esc(t)}</span>${hcI('arrow')}</button>`;
  const groups=[
    ['Start',[['magazine','Spieltagszeitung','file'],['homeinfo','Weitere Vereinsinfos','file'],['inbox','Mitteilungen','bell']]],
    ['Team',[['teamhub','Teamübersicht','people'],['squad','Aufstellung','pitch'],['kader','Kader','people'],['tak','Taktik','pitch'],['mgr:tr','Training','training'],['mgr:preseason','Saisonvorbereitung','training'],['mgr:devloan','Förderleihe','training'],['mgr:ct','Verträge','file'],['transferhub','Transfers','transfer']]],
    ['Wettbewerbe',[['gameshub','Spielübersicht','calendar'],['matches','Spielplan','calendar'],['live','Live','live'],['table','Tabelle','chart'],['cup','Pokal','trophy'],['supercup','Supercup','trophy'],['fr','Freundschaftsspiele','people'],['stats','Statistiken','trend']]],
    ['Verein & Liga',[['clubhub','Verein','trophy'],['mgr:identity','Vereinsidentität','trophy'],['mgr:fin','Finanzen','cash'],['mgr:st','Stadion','stadium'],['cbuild','Ausbau','training'],['mgr:sp','Sponsoren','star'],['hist','Historie','trophy'],['rivalries','Rivalitäten','trend'],['news','News','file'],['chat','Chat','chat']]],
    ['Einstellungen',[['set','Einstellungen','settings']]]
  ];
  dlg('<div class="hud-menu-head"><b><span class="hc-menu-brand"><img class="brand-9001" src="icons/wordmark-9001.svg" alt="90:01" width="420" height="116"></span><span>Menü</span></b><button onclick="closeD()" aria-label="Menü schließen">✕</button></div>'+groups.map(([t,rows])=>'<section class="hud-menu-section"><h3>'+t+'</h3>'+rows.map(r=>item(...r)).join('')+'</section>').join(''));
}
function groupNav(c,inc){
  const on=onew(),sk=subKey(),ag=cleanGroup(sk),main=ag[2][0][0],label=sk==='mgr:spdetail'?spTierName(SPDETAIL):(ag[2].find(s=>s[0]===sk)||ag[2][0])[1];
  // The five persistent tiles mirror the hamburger menu's top-level groups.
  const active=main,teamBadge=on||offers.some(o=>(o.to===c.id&&o.st==='open')||(o.from===c.id&&o.st==='counter')),gamesBadge=FRS.some(f=>f.to===c.id&&f.st==='open'&&f.ko>Date.now());
  setH('#nav',hudNav.map(([id,l,icon])=>`<button class="hud-nav-item ${id===active?'on':''}" data-nav-page="${id}" aria-label="${esc(l)}" ${id===active?'aria-current="page"':''} onclick="goRoot('${id}')"><span class="ic">${hcI(icon)}</span><span class="hc-nav-label">${esc(l)}</span>${(id==='teamhub'&&teamBadge)||(id==='gameshub'&&gamesBadge)?'<i class="bdg"></i>':''}</button>`).join(''));
  setH('#ttl','<button class="hud-hamburger" onclick="hudMenu()" aria-label="Menü">'+hcI('menu')+'</button>'+hcBrand()+crest(c.id,44)+`<button class="tn hud-club-title" onclick="go('clubhub')" aria-label="Vereinsübersicht"><b>${esc(c.name)}</b><small><span class="hc-mobile-brand">90:01 · </span>Saison ${S.season} ${hcI('down')}</small></button>`);
  const clock=sk==='home'&&!S.paused&&S.nextSim<8e15?`<button class="hud-kickoff" onclick="go('matches')" aria-label="Nächster Spieltag">${hcI('calendar')}<span><small>${S.md}. Spieltag · </small><b class="hud-cd" data-e="${S.nextSim}">${cdsm(S.nextSim-Date.now())}</b></span></button>`:'';
  setH('#top',hcDesktopLinks(sk)+clock+`<button class="clean-bell" onclick="go('inbox')" aria-label="Mitteilungen${inc?' ('+inc+')':''}">${hcI('bell')}${inc||on||cleanTaskItems(c,Date.now()).length?'<i class="bdg"></i>':''}</button>`);
  const pageIcon=({teamhub:'people',squad:'pitch',kader:'people',tak:'pitch','mgr:tr':'training','mgr:preseason':'training','mgr:identity':'trophy','mgr:devloan':'training','mgr:ct':'file',transferhub:'transfer',market:'transfer',auction:'clock',offers:'transfer',search:'search',wl:'star',gameshub:'calendar',matches:'calendar',live:'live',table:'chart',cup:'trophy',supercup:'trophy',fr:'people',stats:'trend',clubhub:'trophy',clubteam:'people','mgr:ov':'chart','mgr:fin':'cash','mgr:goals':'trophy','mgr:board':'people','mgr:fans':'people','mgr:st':'stadium','mgr:stadium':'stadium','mgr:stadexp':'stadium','mgr:stadrepair':'settings','mgr:stadenv':'stadium','mgr:stadstaff':'people','mgr:sp':'star','mgr:spdetail':'star','mgr:ac':'people','mgr:observe':'search',cbuild:'stadium',hist:'clock',rivalries:'trend',magazine:'file',news:'file',chat:'chat',set:'settings',admin:'settings',inbox:'bell',homeinfo:'file'})[sk]||'file';
  setH('#pgt',`<div class="clean-title">${sk==='home'?'':hcI(pageIcon)}<h1>${sk==='home'?'Spieltag '+S.md:esc(label)}</h1></div>`);
  const prev=hcNavPrevious(sk),parent=prev?.k,parentGroup=cleanGroup(parent),parentLabel=prev?.label||parentGroup[2].find(x=>x[0]===parent)?.[1]||parentGroup[1];
  setH('#sub',prev?`<button class="clean-back" onclick="hcBack()">${hcI('back')} ${esc(parentLabel)}</button>`:'');
}
const cleanRow=(k,t,desc,icon='arrow',badge='')=>`<button class="clean-row" onclick="go('${k}')"><span class="clean-row-icon">${hcI(icon)}</span><span class="clean-row-copy"><b>${esc(t)}</b><small>${esc(desc)}</small></span>${badge?'<span class="clean-count">'+esc(String(badge))+'</span>':''}${hcI('arrow')}</button>`;
const cleanList=(title,rows,cls='')=>`<section class="clean-section${cls?' '+cls:''}"><h2>${title}</h2><div class="clean-list">${rows.join('')}</div></section>`;
function cleanHub(k,c,inc){
  const on=onew(),r=cleanRow,L=cleanList;
  if(k==='teamhub')return `<button class="hud-feature hud-team-feature" onclick="go('squad')"><span class="hud-feature-icon">${hcI('pitch')}</span><span class="hud-feature-copy"><small>Startelf</small><strong>${effLineup(c).filter(x=>x.p).length} / 11</strong><span>Aufstellung bearbeiten</span></span>${hcI('arrow')}</button>`+L('Mannschaft',[
    r('kader','Kader',c.players.length+' Spieler','people'),r('tak','Taktik','Spielstil, Wechsel und Standards','pitch'),
    r('mgr:tr','Training','Spieler entwickeln und Trainingsgruppen planen','training'),r('mgr:preseason','Saisonvorbereitung',hcCampDone(c.mg,S)?'Trainingslager absolviert':hcCampPlan(c.mg,S)?'Trainingslager geplant':hcPrepActive(S)?'Vorbereitungswoche':'Bericht und Saisonplanung','training'),r('mgr:devloan','Förderleihe',floanActive(c).length+' aktive Leihen · Entwicklungsberichte','training'),r('mgr:ct','Verträge','Gehälter und Laufzeiten','file')
  ])+L('Transfermanagement',[r('transferhub','Transfers','Markt, Auktionen und Angebote','transfer',inc||on),r('search','Spielersuche','Alle verfügbaren Spieler','search'),r('mgr:observe','Spielerbeobachtung','Scouting-Aufträge und Berichte','search'),r('wl','Beobachtungsliste','Vorgemerkte Spieler','star')]);
  if(k==='transferhub')return hcTransferHub(c);
  if(k==='gameshub'){
    const next=S.nextSim<8e15&&!S.paused?new Date(S.nextSim).toLocaleString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):S.paused?'Liga pausiert':'Noch kein Termin';
    return `<button class="hud-feature hud-games-feature" onclick="go('matches')"><span class="hud-feature-icon">${hcI('calendar')}</span><span class="hud-feature-copy"><small>Nächster Spieltag</small><strong>Spieltag ${S.md}</strong><span>${esc(next)}</span></span>${hcI('arrow')}</button>`+L('Spielbetrieb',[r('matches','Spielplan','Spieltage und Ergebnisse','calendar'),r('live','Live','Partien und Ticker','live'),r('table','Tabelle','Platzierungen in deiner Liga','chart'),r('cup','Pokal','Runden und Ergebnisse','trophy'),r('supercup','Supercup','Meister gegen Pokalsieger','trophy'),r('fr','Freundschaftsspiele','Termine und Einladungen','people'),r('stats','Statistiken','Tore, Noten und Bestleistungen','trend')]);
  }
  if(k==='clubteam')return L('Mannschaft',[r('squad','Aufstellung',effLineup(c).filter(x=>x.p).length+' / 11 Plätze belegt','pitch'),r('kader','Kader',c.players.length+' Spieler','people')],'hc-club-subpage');
  if(k==='clubhub')return L('Vereinsführung',[r('clubteam','Verein','Aufstellung und Kader','people'),r('mgr:ov','Vereinsübersicht','Kontostand, Ziele und Fans','chart'),r('mgr:st','Stadion','Kapazität, Preise und Ausbau','stadium'),r('mgr:sp','Sponsoren','Verträge und Einnahmen','star'),r('mgr:ac','Jugend/Stab','Nachwuchs, Scouting und Personal','people'),r('hist','Historie','Saisons und Rekorde','trophy')],'hc-club-management')+L('Liga',[r('table','Tabelle','Ligatabelle und Platzierungen','chart'),r('magazine','Spieltagszeitung','Highlights und Elf des Spieltags','file'),r('news','News','Meldungen der Liga','file'),r('chat','Chat','Mit deinen Mitspielern','chat')],'hc-club-league');
  if(k==='inbox')return noticeHTML()+cleanTasks(c,Date.now())+L('Weitere Mitteilungen',[r('offers','Transferangebote','Anfragen und Antworten','transfer',inc||on),r('fr','Freundschaftsspiele','Einladungen','calendar'),r('news','News','Aktuelle Ligameldungen','file'),r('set','Benachrichtigungen','Push-Einstellungen','bell'),r('homeinfo','Weitere Vereinsinfos','Letztes Spiel und Vereinsdaten','file')]);
  return '';
}
/* Querverweise: am Ende jeder Seite Links zu passenden anderen Bereichen */
const XL={squad:['mgr:tr','mgr:ct','stats','market'],'mgr:tr':['squad','stats','mgr:ac'],'mgr:ct':['squad','market','offers','mgr:fin'],'mgr:fin':['mgr:sp','mgr:st','mgr:ct','market'],'mgr:st':['mgr:fin','mgr:sp'],'mgr:sp':['mgr:fin','mgr:st'],'mgr:ac':['mgr:tr','squad'],'mgr:ov':['mgr:fin','squad','table','hist'],matches:['table','live','squad','cup','supercup'],live:['table','matches','cup','supercup'],table:['matches','cup','supercup','squad','stats'],cup:['table','matches','supercup'],supercup:['cup','matches','squad'],fr:['squad','matches'],market:['auction','offers','wl','mgr:ct','mgr:fin'],auction:['market','offers','mgr:fin'],offers:['market','squad','mgr:fin'],wl:['market','auction'],stats:['squad','table'],news:['magazine','matches','table','chat'],hist:['table','cup','supercup'],magazine:['news','matches','table'],rivalries:['hist','matches','table'],home:[]};
const lineWarn=c=>{try{return effLineup(c).some(x=>!x.p)}catch(e){return false}};
const XLN=k=>{if(typeof TN!=='undefined'&&TN[k])return TN[k];for(const g of GR){const s=g[2].find(x=>x[0]===k);if(s)return s[1]==='Übersicht'&&k.startsWith('mgr')?'Verein':s[1]}return k};
function xlinks(){const sk=subKey(),L=(XL[sk]||[]).filter(k=>k!==sk);const mn=document.getElementById('main');if(!mn)return;const old=document.getElementById('xl');if(old)old.remove();if(!L.length||tab==='home')return;
  const d=document.createElement('div');d.id='xl';d.className='card';d.innerHTML='<b>Weiter zu</b><div class="row" style="gap:6px;margin-top:8px">'+L.map(k=>"<button onclick=\"go('"+k+"')\">"+XLN(k)+' ›</button>').join('')+'</div>';mn.appendChild(d)}
const VALIDTAB=['teamhub','gameshub','clubhub','clubteam','transferhub','inbox','homeinfo','home','squad','kader','tmore','tak','cbuild','cmore','mgr','stats','matches','live','table','cup','supercup','fr','market','auction','offers','news','chat','admin','wl','set','hist','search','magazine','rivalries'];
/* Match and dashboard data remain derived from the existing game state. */
const hcIcons={
  menu:'<path d="M3 5h18M3 12h18M3 19h18"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  home:'<path d="m2 11 10-9 10 9M5 10v11h5v-6h4v6h5V10"/>',
  handshake:'<path d="m3 7 4-4 5 3 3-2 6 5-4 8-2 1-3 3-6-5-3-3-2-2 2-4zM7 3l-2 8 7 6m5 0-5-5m3 6-5-4m2-8-4 4c1 2 3 2 5 0l4 4" />',
  sun:'<circle cx="12" cy="12" r="4" fill="currentColor"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>',

  bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  back:'<path d="m15 6-6 6 6 6"/>',
  people:'<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v3"/>',
  file:'<path d="M5 3h10l4 4v14H5zM14 3v5h5M8 12h8m-8 4h8"/>',
  search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
  live:'<circle cx="12" cy="12" r="2"/><path d="M7 7a7 7 0 0 0 0 10m10-10a7 7 0 0 1 0 10M4 4a11 11 0 0 0 0 16m16-16a11 11 0 0 1 0 16"/>',
  chat:'<path d="M3 4h18v13H9l-6 4z"/>',
  settings:'<path d="m9 2 6 0 .7 3.2 2 .9 2.8-1.6 3 5.2-2.5 2.3v2l2.5 2.3-3 5.2-2.8-1.6-2 .9L15 24H9l-.7-3.2-2-.9L3.5 21.5l-3-5.2L3 14v-2L.5 9.7l3-5.2 2.8 1.6 2-.9z" transform="translate(1 0) scale(.91)"/><circle cx="12" cy="12" r="3"/>',
  transfer:'<path d="M3 7h17l-4-4M21 17H4l4 4M20 7l-4 4M4 17l4-4"/>',
  training:'<path d="M2 9v6m4-8v10m12-10v10m4-8v6M6 12h12"/><rect x="3" y="6" width="3" height="12" rx="1"/><rect x="18" y="6" width="3" height="12" rx="1"/>',
  stadium:'<path d="M3 11v7c0 2 4 4 9 4s9-2 9-4v-7M3 11c0-2 4-4 9-4s9 2 9 4-4 4-9 4-9-2-9-4zM7 3v5m10-5v5M7 3h4m6 0h4M8 21v-6m8 6v-6"/>',
  star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',
  trophy:'<path d="M8 3h8v6a4 4 0 0 1-8 0zM8 5H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 2v5m-4 3h8m-6-3h4"/>',
  chart:'<path d="M4 20v-6m5 6V9m5 11V4m5 16V7"/>',
  trend:'<path d="m3 17 6-6 4 4 7-9m-6 0h6v6"/>',
  cash:'<ellipse cx="9" cy="5" rx="6" ry="3"/><path d="M3 5v5c0 1.7 2.7 3 6 3m-6-3v5c0 1.7 2.7 3 6 3m0-10c3.3 0 6-1.3 6-3"/><ellipse cx="17" cy="13" rx="4" ry="2.5"/><path d="M13 13v6c0 1.4 1.8 2.5 4 2.5s4-1.1 4-2.5v-6m-8 3c0 1.4 1.8 2.5 4 2.5s4-1.1 4-2.5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  pitch:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16M3 8h4v8H3m18-8h-4v8h4"/><circle cx="12" cy="12" r="3"/>',
  arrow:'<path d="m9 6 6 6-6 6"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-14 4h3m4 0h3m-10 4h3"/>'
};
const hcI=k=>'<svg class="hc-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+hcIcons[k]+'</svg>';
const hcHeading=(icon,title,extra='')=>'<div class="hc-heading"><span>'+hcI(icon)+title+'</span>'+extra+'</div>';
const hcLink=(tab,label)=>'<button class="hc-textlink" onclick="go(\''+tab+'\')">'+label+hcI('arrow')+'</button>';
const hcMoney=n=>(n<0?'−':'')+eur(Math.abs(n));
/* Compact design-system status strip for management and team subpages. */
function hcPageSignal(icon,kicker,title,metrics=[],image='',note=''){
  return `<section class="hc-page-signal" aria-label="${esc(title)}"><div class="hc-signal-head">${image?`<img class="hc-signal-photo" src="${esc(image)}" alt="" width="96" height="62">`:`<span class="hc-signal-icon">${hcI(icon)}</span>`}<div class="hc-signal-copy"><small>${esc(kicker)}</small><strong>${esc(title)}</strong>${note?`<span>${esc(note)}</span>`:''}</div></div>${metrics.length?`<div class="hc-signal-metrics">${metrics.map(([label,value,tone])=>`<div class="hc-signal-metric${tone?' '+tone:''}"><small>${esc(label)}</small><b>${esc(String(value))}</b></div>`).join('')}</div>`:''}</section>`;
}
const hcEmptyState=(icon,title,desc)=>`<div class="hc-empty-state">${hcI(icon)}<b>${esc(title)}</b><span>${esc(desc)}</span></div>`;
function hcWeek(c,now){
  // Best actual individual match rating in the last seven days, own club only.
  const list=[];
  Object.values(md).filter(x=>x.season===S.season&&x.ko&&x.ko+LIVE<=now&&x.ko>=now-7*864e5&&Array.isArray(x.r)).forEach(x=>{
    const pairs=x.r.filter(r=>(r[0]===c.id||r[1]===c.id)).map(r=>[r[0],r[1]]);
    list.push(...hlData(x,pairs).P.filter(p=>p.c===c.id&&Number.isFinite(p.nt)));
  });
  const w=list.sort(hlCmp)[0];
  const head=hcHeading('trophy','Spieler der Woche');
  if(!w)return '<section class="hc-panel hc-week">'+head+'<p class="hc-empty">Noch keine abgeschlossene Partie mit Spielernoten in den letzten 7 Tagen.</p></section>';
  const f=findP(w.id),club=clubs[w.c],person=f?f.p:{id:w.id,n:w.n,p:w.p};
  const pic=playerPhoto(person)?face(person,160):club&&typeof KITS!=='undefined'&&KITS.has(club.id)?'<img class="hc-kit" src="img/trikots/'+club.id+'_home.webp" alt="Vereinstrikot (kein Spielerfoto)">':face(person,84);
  return '<section class="hc-panel hc-week">'+head+'<div class="hc-week-body"><div class="hc-portrait">'+pic+'</div><div class="hc-week-info"><strong>'+esc(w.n)+'</strong><span>'+esc(PN[w.p]||w.p)+' &nbsp;|&nbsp; '+esc(club?club.name:'')+'</span><div class="hc-rating" title="Beste Einzelnote der letzten 7 Tage">'+hcI('star')+w.nt.toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1})+'</div></div>'+(f?'<button class="hc-profile" onclick="showP('+esc(JSON.stringify(w.id))+')">Zum Profil '+hcI('arrow')+'</button>':'')+'</div></section>';
}
function hcSpark(values){
  if(values.length<2)return '';
  const W=600,H=66,lo=Math.min(...values),hi=Math.max(...values),span=hi-lo||1;
  const pts=values.map((v,i)=>[8+i*(W-16)/(values.length-1),H-8-(v-lo)/span*(H-18)]);
  const d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="hc-cash-fill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#20e6cd" stop-opacity=".35"/><stop offset="1" stop-color="#20e6cd" stop-opacity="0"/></linearGradient></defs><path d="${d} L${W-8} ${H} L8 ${H}Z" fill="url(#hc-cash-fill)"/><path d="${d}" fill="none" stroke="#38edd4" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/>${pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#38edd4"/>`).join('')}</svg>`;
}
function hcFinance(c,m){
  const values=(m.hist||[]).filter(x=>Array.isArray(x)&&x[0]===S.season&&Number.isFinite(x[2])).map(x=>x[2]);
  const budget=Number(c.budget)||0,delta=values.length?budget-values[0]:null;
  const points=values.concat(budget).slice(-20),change=delta===null?'':(delta>=0?'+':'−')+eur(Math.abs(delta));
  const last=Array.isArray(c.fin)&&Number.isFinite(c.fin[0])&&Number.isFinite(c.fin[1])?c.fin[0]-c.fin[1]:null;
  const lastHTML=last===null?'':'<div class="hc-delta '+(last<0?'negative':'')+'">'+(last>=0?'▲ +':'▼ −')+eur(Math.abs(last))+' <small>(letzter Spieltag)</small></div>';
  const financeLink=delta===null?hcLink('mgr:fin','Finanzen'):'<button class="hc-textlink hc-season-change" onclick="go(\'mgr:fin\')" title="Änderung seit erster Saisonbuchung"><b class="'+(delta<0?'negative':'')+'">'+change+'</b><span>seit Saisonbuchung</span>'+hcI('arrow')+'</button>';
  return '<section class="hc-panel hc-finance">'+hcHeading('cash','Kasse',financeLink)+'<strong class="hc-balance">'+hcMoney(budget)+'</strong>'+lastHTML+(delta===null?'<p class="hc-empty">Noch kein Kontoverlauf für diese Saison.</p>':'<div class="hc-spark" role="img" aria-label="Kontoverlauf der letzten '+points.length+' Kontostände">'+hcSpark(points)+'</div>')+'</section>';
}
// Matchday cockpit. An actual stadium belongs to the home team, never the viewer by default.
const hcKickoff=t=>new Date(t).toLocaleString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'});

function hcClubBriefData(c){
  const ps=Array.isArray(c.players)?c.players:[],mean=k=>{const values=ps.map(p=>p[k]).filter(Number.isFinite);return values.length?values.reduce((a,b)=>a+b,0)/values.length:null};
  const lg=lgOf(c.id),list=table(lg),i=list.findIndex(r=>r.id===c.id),row=list[i];
  return {count:ps.length,strength:mean('s'),age:mean('a'),value:ps.reduce((a,p)=>a+(Number.isFinite(p.v)?p.v:0),0),lg,rank:row&&row.sp>0?i+1:null,points:row?.pts||0,played:row?.sp||0};
}
function hcClubBriefHTML(c,embedded=false){
  const d=hcClubBriefData(c),m=MGD(c),fmt=x=>x===null?'–':x.toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1}),pic=stadUrl(c.id);
  const metric=(icon,label,val,cls='')=>`<div class="hc-brief-metric ${cls}">${hcI(icon)}<div><small>${label}</small><b>${val}</b></div></div>`;
  return `<section class="hc-club-brief" data-club-brief="${esc(c.id)}" aria-label="Vereinsübersicht ${esc(c.name)}">
    ${embedded?'':`<div class="hc-brief-title"><span>${hcI('trophy')} VEREINSÜBERSICHT</span><button class="hc-brief-close" aria-label="Vereinsübersicht schließen" onclick="backD()">✕</button></div>`}
    <div class="hc-brief-hero">${pic?`<img class="hc-brief-stadium" src="${pic}" alt="${esc(stadOf(c)||'Stadion')}" decoding="async">`:''}<div class="hc-brief-identity">${crest(c.id,82)}<div><small>${esc(LGN[d.lg]||'Liga')}${mine()?.id===c.id?' · DEIN VEREIN':''}</small><h2>${esc(c.name)}</h2><span>${esc(c.mgr||'Computerverein')}${c.mg?.dna?.rows?.length?' · '+esc(hcIdentity(c.mg).n):''}</span></div></div><div class="hc-brief-location">${hcI('stadium')}<span>${stName(m,c)}</span><small>${capOf(m).toLocaleString('de-DE')} Plätze im Spiel</small></div></div>
    <div class="hc-brief-season"><div>${hcI('chart')} <b>${esc(LGN[d.lg]||'Liga')} · Saison ${S.season}</b></div>${d.played?`<span><b>${d.rank===null?'–':d.rank+'. Platz'}</b> · ${d.points} Pkt.</span>`:'<span>Noch keine Ligaspiele</span>'}</div>
    <div class="hc-brief-metrics" aria-label="Kader-Kennzahlen">${metric('trend','Ø Kaderstärke',fmt(d.strength),'strength')}${metric('cash','Kaderwert',eur(d.value),'value')}${metric('people','Spieler',d.count)}${metric('calendar','Ø Alter',d.age===null?'–':fmt(d.age)+' J.')}</div>
    ${hcClubHonors(c)}
    ${KITS.has(c.id)?`<div class="hc-brief-kits"><b>Trikots</b>${hcOriginalKits(c)}</div>`:''}
  </section>`;
}
function showClubBrief(id){const c=clubs[id];if(!c)return;DK='clubBrief';DKID=id;dlg(hcClubBriefHTML(c))}
function hcMatchHero(c,pair,day,now,cur=null){
  const home=pair[0],away=pair[1],ownHome=home===c.id,hc=clubs[home];
  const paused=!!S.paused,liveState=cur&&!paused?mstate(cur,pair):null,live=liveState?.st==='live',pre=!!liveState&&!live;
  const time=cur?cur.ko:S.nextSim,cutoff=time-PRE,closed=now>=cutoff;
  const stadium=hc?stName(MGD(hc),hc):'Stadion',url=stadUrl(home);
  const bg=url?' style="background-image:linear-gradient(180deg,#071421bb 0%,#07142173 32%,#0a1c2bb0 57%,#081724ed 80%,#081724 100%),url('+url+'),url(img/neon-stadium.webp)!important"':'';
  const wx=WXN[wxOf(cur?cur.season:S.season,day,home)];
  const team=(id,side)=>'<button class="hc-team hc-match-team-link" data-match-club="'+esc(id)+'" aria-label="Vereinsübersicht: '+esc(clubs[id]?.name||'Verein')+'" onclick="showClubBrief('+esc(JSON.stringify(id))+')"><small class="hc-match-side">'+side+(id===c.id?' · DEIN VEREIN':'')+'</small>'+crest(id,72)+'<span>'+esc(clubs[id]?.name||'–')+'</span></button>';
  const badge=paused?'Liga pausiert':live?'● LIVE':pre?'Anstoß in Kürze':'Nächstes Spiel';
  const center=live?'<strong>'+liveState.hg+' : '+liveState.ag+'</strong><small>'+liveState.min+'. Minute</small>':'<strong>VS</strong>'+(pre?'<small class="acd" data-e="'+time+'">'+cdh(time-now)+'</small>':'<small>'+(ownHome?'Heimspiel':'Auswärtsspiel')+'</small>');
  const status=paused?'Anstoß noch offen':'Anstoß '+hcKickoff(time)+' Uhr';
  const hint=paused?'Aufstellung kann vorbereitet werden.':live||pre?'Aufstellung gesperrt':closed?'Aufstellungsfrist erreicht':'Aufstellung bis '+hcKickoff(cutoff)+' Uhr';
  const action=live?'Zum Livespiel':pre?'Zum Spiel':paused?'Aufstellung vorbereiten':closed?'Aufstellung ansehen':'Aufstellung festlegen';
  return '<section class="hc-panel hc-match hc-match-cockpit'+(paused?' is-paused':live?' is-live':'')+'"'+(cur&&!paused?' id="hlv"':'')+bg+' data-hc-match-state="'+(paused?'paused':live?'live':pre?'pre':'upcoming')+'">'+
    '<div class="hc-match-top"><div class="hc-match-k">'+hcI('trophy')+' '+esc(LGN[lgOf(c.id)])+' <span>· Spieltag '+day+'</span></div><b class="hc-match-badge">'+badge+'</b></div>'+
    '<div class="hc-versus">'+team(home,'HEIM')+'<div class="hc-center">'+center+'</div>'+team(away,'GAST')+'</div>'+
    '<div class="hc-match-info"><div class="hc-match-venue">'+hcI('stadium')+'<span><small>STADION</small><b>'+stadium+'</b></span></div><div class="hc-match-metadata"><span>'+hcI('clock')+status+'</span>'+(paused||live?'':'<span title="'+esc(wx[2])+'">'+esc(wx[0])+' '+esc(wx[1])+'</span>')+'</div><div class="hc-match-hint">'+hint+'</div></div>'+
    '<div class="hc-match-actions"><button class="hc-primary" onclick="go(\''+(live||pre?'live':'squad')+'\')">'+hcI(live||pre?'live':'pitch')+'<span>'+action+'</span>'+hcI('arrow')+'</button></div>'+
    (cur&&!paused&&S.nextSim<8e15?'<div class="hc-deadline">Danach: Spieltag '+S.md+' · '+hcKickoff(S.nextSim)+' Uhr</div>':'')+'</section>';
}
function homeHTML(c,extra=false){
  const m=MGD(c),tb=table(lgOf(c.id)),pos=Math.max(1,tb.findIndex(x=>x.id===c.id)+1),row=tb[pos-1]||{pts:0,sp:0,tp:0,tg:0},now=Date.now();
  const started=S.nextSim<8e15,pair=started&&fixt(S.md).find(p=>p[0]===c.id||p[1]===c.id),opp=pair?(pair[0]===c.id?pair[1]:pair[0]):null;
  const banner=(title,body)=>'<div class="hc-status"><span>'+hcI('calendar')+title+'</span><strong>'+body+'</strong></div>';
  let hero,cur_,matchDetails='';
  if(S.paused&&!pair)hero='<section class="hc-panel hc-match">'+banner('Spielbetrieb','Liga pausiert')+'<p>Der Admin hat den Spielbetrieb angehalten. Noch keine nächste Partie.</p></section>';
  else if(!started)hero='<section class="hc-panel hc-match">'+banner('Saisonstart','Nach dem Draft')+'<p>Sobald alle Kader stehen, geht es los.</p></section>';
  else if(!S.paused&&(cur_=Object.values(md).filter(x=>x&&x.season===S.season&&x.ko&&now<x.ko+LIVE&&x.r&&x.r.some(q=>q[0]===c.id||q[1]===c.id)).sort((p,q)=>q.ko-p.ko)[0])){
    const r=cur_.r.find(q=>q[0]===c.id||q[1]===c.id);
    hero=hcMatchHero(c,r,cur_.md,now,cur_);
  }else if(pair){
    const wx=wxOf(S.season,S.md,pair[0]);
    hero=hcMatchHero(c,pair,S.md,now);
    matchDetails='<div class="card"><b>Spielinformationen</b><div class="mut">'+(pair[0]===c.id?'Heimspiel':'Auswärtsspiel')+' · Spieltag '+S.md+' · '+(S.paused?'Liga pausiert · Anstoß noch offen':'Aufstellung bis '+hcKickoff(S.nextSim-PRE)+' Uhr · '+esc(WXN[wx][2]))+'</div></div>';
  }else hero='<section class="hc-panel hc-match">'+banner('Spieltag '+S.md,'Spielfrei')+'<button class="hc-primary" onclick="go(\'matches\')"><span>Zum Spielplan</span>'+hcI('arrow')+'</button></section>';
  const taskItems=cleanTaskItems(c,now),hint=cleanTasks(c,now,taskItems);
  // Form
  const fm=[];Object.values(md).filter(x=>x.season===S.season).sort((a,b)=>b.md-a.md).forEach(x=>{if(fm.length>=5)return;const r=x.r.find(q=>q[0]===c.id||q[1]===c.id);if(!r||mstate(x,r).st!=='fin')return;const g=r[0]===c.id?r[2]-r[3]:r[3]-r[2];fm.push(g>0?'S':g<0?'N':'U')});
  const own=Math.round(effLineup(c).reduce((s_,x)=>s_+(x.p?x.p.s:30),0)/11),gd=row.tp-row.tg;
  const stat='<div class="hc-stats"><section class="hc-panel hc-table">'+hcHeading('chart','Tabelle',hcLink('table',esc(LGN[lgOf(c.id)])))+'<div class="hc-standing"><strong>'+pos+'.</strong><div><b>'+row.pts+' Punkte</b><span>'+ (gd>0?'+':'')+gd+' Tore</span></div></div></section><section class="hc-panel hc-form">'+hcHeading('trend','Form',hcLink('matches','Letzte '+(fm.length||5)+' Spiele'))+'<div class="form">'+(fm.length?fm.slice().reverse().map(x=>'<i class="'+x+'" title="'+({S:'Sieg',U:'Unentschieden',N:'Niederlage'}[x])+'">'+x+'</i>').join(''):'<span class="hc-empty">Noch keine Spiele</span>')+'</div></section></div>';
  // Tabellenausschnitt
  const lgn=lgOf(c.id),i0=Math.min(Math.max(0,pos-3),Math.max(0,tb.length-5)),tx=`<div class="card tw"><b>Tabelle ${LGN[lgn]}</b><table>${tb.slice(i0,i0+5).map((r,i)=>`<tr class="${r.id===c.id?'me':''}" onclick="go('table')"><td>${i0+i+1}</td><td>${cn(r.id)}</td><td>${r.sp}</td><td>${r.tp-r.tg>0?'+':''}${r.tp-r.tg}</td><td><b>${r.pts}</b></td></tr>`).join('')}</table></div>`;
  // letztes Spiel
  let last='';const lx=Object.entries(md).filter(([k,x])=>x.season===S.season).sort((a,b)=>b[1].md-a[1].md).find(([k,x])=>{const r=x.r.find(q=>q[0]===c.id||q[1]===c.id);return r&&mstate(x,r).st==='fin'});
  if(lx){const[k,x]=lx,r=x.r.find(q=>q[0]===c.id||q[1]===c.id);last=`<div class="card"><div class="row" style="justify-content:space-between"><b>Letztes Spiel</b><a class="mut" onclick="go('matches')" style="cursor:pointer">Alle Spiele ›</a></div><div class="match" style="cursor:pointer" onclick="showM('${k}','${r[0]}','${r[1]}')"><span>${cn(r[0])}</span><b>${r[2]}:${r[3]}</b><span>${cn(r[1])}</span></div></div>`}
  const oppV=cur_?(r_=>r_[0]===c.id?r_[1]:r_[0])(cur_.r.find(q=>q[0]===c.id||q[1]===c.id)):opp;
  const quick='<div class="hud-shortcuts">'+[['handshake','Transfers','transferhub'],['training','Training','mgr:tr'],['stadium','Stadion','mgr:st'],['star','Sponsoren','mgr:sp']].map(([ic,t,k])=>`<button onclick="go('${k}')">${hcI(ic)}<span>${t}</span></button>`).join('')+'</div>';
  if(extra)return (taskItems.length?acc('hud-home-tasks','Zu erledigen',hint,taskItems.length+' offen'):'')+last+
    acc('clean-home-more','Weitere Vereinsinfos',matchDetails+'<div class="mut">Ø Stärke '+own+'</div>'+(started?tx:'')+(started&&oppV?oppCard(c,oppV):'')+paperHTML(4,false));
  return '<div class="hc-hud">'+noticeHTML()+'<div class="hc-dashboard-grid">'+hero+(typeof magazineHomeTile==='function'?magazineHomeTile(c):'')+quick+(hcPrepActive(S)?cleanList('Saisonstart',[cleanRow('mgr:preseason','Saisonvorbereitung',hcCampPlan(m,S)?'Trainingslager gebucht':hcCampDone(m,S)?'Trainingslager absolviert':hcPrepOpen(S)?'Trainingslager buchen':'Vorbereitung läuft','training')]):'')+hcCompetitionCalendar(c,true)+stat+hcWeek(c,now)+hcFinance(c,m)+'</div></div>';
}
function cleanTaskItems(c,now){
  const m=MGD(c),started=S.nextSim<8e15;
  const nt=[];
  const e=effLineup(c).filter(x=>!x.p).length;
  if(e)nt.push(['⚠️',`${e} Platz${e>1?'e':''} in der Aufstellung leer`,'squad']);
  if(started&&!(c.bench||[]).length)nt.push(['🪑','Keine Bank gewählt','squad']);
  if(started&&m.tk!==trKey())nt.push(['🏋️','Training noch offen','mgr:tr']);
  const inc=offers.filter(o=>(o.to===c.id&&o.st==='open')||(o.from===c.id&&o.st==='counter')).length;
  if(inc)nt.push(['💶',`${inc} neue Transferanfrage${inc>1?'n':''}`,'offers']);
  const friendly=FRS.filter(f=>f.to===c.id&&f.st==='open'&&f.ko>now).length;
  if(friendly)nt.push(['📅',`${friendly} Einladung${friendly>1?'en':''} zum Freundschaftsspiel`,'fr']);
  const ex=c.players.filter(p=>ctOf(p)<=1).length;if(ex)nt.push(['📝',`${ex} Verträge laufen aus`,'mgr:ct']);
  if(m.yt&&m.yt.length)nt.push(['🌱','Jugendspieler zur Auswahl','mgr:ac']);
  if(m.scr&&m.scr.length&&!m.scm)nt.push(['🔭','Scouting-Bericht liegt vor','mgr:ac']);
  if(c.budget<0)nt.push(['🔴','Konto im Minus, Sponsorverhandlungen gesperrt','mgr:fin']);
  return nt;
}
function cleanTasks(c,now,nt=cleanTaskItems(c,now)){
  const icons={squad:'pitch','mgr:tr':'training',offers:'transfer',fr:'calendar','mgr:ct':'file','mgr:ac':'people','mgr:observe':'search','mgr:fin':'cash'};
  return cleanList('Zu erledigen',nt.length?nt.map(([,t,k])=>cleanRow(k,t,'',icons[k]||'arrow')):['<div class="clean-done">✓ Alles bereit.</div>']);
}

/* Einklappbare Bereiche, Zustand wird gemerkt */
const ACCS=(()=>{try{return JSON.parse(localStorage.getItem('ws_acc')||'{}')}catch(e){return{}}})();
const accT=(k,el)=>{ACCS[k]=el.open;try{localStorage.setItem('ws_acc',JSON.stringify(ACCS))}catch(e){}};
const acc=(k,t,h,sub)=>`<details class="card" ${ACCS[k]?'open':''} ontoggle="accT('${k}',this)"><summary>${t}${sub?`<span class="mut">${sub}</span>`:''}</summary><div class="accb">${h}</div></details>`;

/* Akzentfarbe nach Wappen */
function clubTheme(c){try{const R=document.documentElement.style,cr=crOf(c);let hs=null;
  for(const k of [cr.a,cr.b]){const col=PAL[(k||0)%PAL.length],n=parseInt(col.slice(1),16),r=(n>>16)/255,g=(n>>8&255)/255,b=(n&255)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn,l=(mx+mn)/2;
    if(d<.12||l>.9||l<.1)continue;const s=d/(1-Math.abs(2*l-1));let h=mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;hs=[h*60,s];break}
  if(!hs){R.removeProperty('--y');R.removeProperty('--ony');return}
  const S=Math.max(hs[1],.62),L=.56,A=S*Math.min(L,1-L),f=n=>{const k=(n+hs[0]/30)%12,v=L-A*Math.max(-1,Math.min(k-3,9-k,1));return Math.round(v*255)},rr=f(0),gg=f(8),bb=f(4),lum=(.2126*rr+.7152*gg+.0722*bb)/255;
  R.setProperty('--y','#'+[rr,gg,bb].map(x=>x.toString(16).padStart(2,'0')).join(''));R.setProperty('--ony',lum>.5?'#0a0f0c':'#fff')}catch(e){}}

/* Zeitung: News als Artikel */
const NPOOL={
 m:[['Schützenfest','Die Abwehr der Gäste hatte an diesem Tag wenig zu melden. '],['Klare Angelegenheit','Von Beginn an dominierte die Heimseite das Geschehen. '],['Kantersieg','Am Ende blieb den Verlierern nur der Gang in die Kabine. ']],
 h:[['Hattrick-Held','Der Stürmer ließ sich nicht aufhalten und traf immer wieder. '],['Torjäger in Topform','Die gegnerische Abwehr fand bis zum Schlusspfiff kein Mittel. ']],
 r:[['Rote Karte','Die Schiedsrichter griffen hart durch, der Spieler muss früh duschen. '],['Platzverweis','Für das Team wurde es danach eng, der Spieler fehlt zudem im nächsten Spiel. ']],
 t:[['Transfer perfekt','Die Verträge sind unterschrieben, der Spieler steht ab sofort bereit. '],['Wechsel fix','Nach kurzen Verhandlungen wurden sich beide Vereine einig. ']],
 c:[['Pokalfieber','Im K.o.-Wettbewerb zählt nur das Weiterkommen. '],['Pokalnacht','Wer verliert, ist raus, die Spannung war greifbar. ']],
 x:[['Kurz gemeldet','']]
};
const cidOf=n=>IDS.find(id=>clubs[id]&&clubs[id].name===n),
 nClub=n=>{const id=cidOf(n);return id?`<span class="nlk" onclick="showC('${id}')">${esc(n)}</span>`:esc(n)},
 nPl=(n,cn)=>{let q=null;const c=cidOf(cn);if(c)q=clubs[c].players.find(p=>p.n===n);if(!q)for(const id of IDS){q=(clubs[id].players||[]).find(p=>p.n===n);if(q)break}return q?`<span class="nlk" onclick="showP('${q.id}')">${esc(n)}</span>`:`<b>${esc(n)}</b>`},
 nMgr=cn=>{const c=clubs[cidOf(cn)];return c&&c.mgr?` Manager: <b>${esc(c.mgr)}</b>.`:''},
 linkAll=t=>{let h=esc(t);const L=IDS.filter(id=>clubs[id]&&clubs[id].name).sort((a,b)=>clubs[b].name.length-clubs[a].name.length);L.forEach(id=>{h=h.split(esc(clubs[id].name)).join('\u0001'+id+'\u0002')});L.forEach(id=>{h=h.split('\u0001'+id+'\u0002').join(`<span class="nlk" onclick="showC('${id}')">${esc(clubs[id].name)}</span>`)});return h};
function artOf(f){const t=f.ty in NPOOL?f.ty:'x',pl=NPOOL[t],q=pl[(f.ts/6e4|0)%pl.length],tx=String(f.t).replace(/^[^\p{L}\d]+/u,'');let m;
  if(m=tx.match(/^(?:Hattrick|\d+ Tore) von (.+?) \((.+?)\) am Spieltag (\d+)/))return{h:'Hattrick für '+m[1]+' ('+m[2]+')',b:`${nPl(m[1],m[2])} (${nClub(m[2])}) trifft am Spieltag ${m[3]} gleich dreimal und ist nicht zu stoppen.${nMgr(m[2])}`,ts:f.ts,t};
  if(m=tx.match(/^Tor des Spieltags am Spieltag (\d+): (.+?) \((.+?)\), (\d+)', (.+?), Stand (\d+:\d+)\./))return{h:'Tor des Spieltags: '+m[2],b:`${nPl(m[2],m[3])} (${nClub(m[3])}) trifft am Spieltag ${m[1]} in der ${m[4]}. Minute ${esc(m[5])}. Der Treffer bringt den Stand auf ${m[6]}. Die Redaktion kürt ihn zum Tor des Spieltags.${nMgr(m[3])}`,ts:f.ts,t};
  if(m=tx.match(/^Platzverweis für (.+?) \((.+?)\) am Spieltag (\d+)/))return{h:'Rot für '+m[1]+' ('+m[2]+')',b:`${nPl(m[1],m[2])} (${nClub(m[2])}) sieht am Spieltag ${m[3]} die Rote Karte und fehlt im nächsten Spiel.${nMgr(m[2])}`,ts:f.ts,t};
  if(m=tx.match(/^Spieltag (\d+): (.+?) schlägt (.+?) mit (\d+:\d+)/))return{h:m[2]+' schlägt '+m[3]+' mit '+m[4],b:`${nClub(m[2])} gewinnt am Spieltag ${m[1]} gegen ${nClub(m[3])} mit ${m[4]}.${nMgr(m[2])}`,ts:f.ts,t};
  if(m=tx.match(/^Derby (.+?) gegen (.+?): (\d+:\d+)/))return{h:'Derby: '+m[1]+' gegen '+m[2],b:`Im Derby zwischen ${nClub(m[1])} und ${nClub(m[2])} endet es ${m[3]}.`,ts:f.ts,t};
  if(m=tx.match(/^(.+?) wechselt von (.+?) zu (.+?) für (.+)\.$/))return{h:m[1]+' wechselt zu '+m[3],b:`${nPl(m[1],m[3])} verlässt ${m[2]==='vereinslos'?'den Status vereinslos':nClub(m[2])} und schließt sich ${nClub(m[3])} an. Ablöse: ${esc(m[4])}.${nMgr(m[3])}`,ts:f.ts,t};
  if(m=tx.match(/^(.+?) \(Stärke (\d+)\) geht für (.+?) an (.+)\.$/))return{h:m[1]+' geht an '+m[4],b:`${nPl(m[1],m[4])} (Stärke ${m[2]}) wechselt per Auktion für ${esc(m[3])} zu ${nClub(m[4])}.${nMgr(m[4])}`,ts:f.ts,t};
  if(m=tx.match(/^Pokal (.+?): (.+?) schlägt (.+?) (\d+:\d+)(.*)$/))return{h:'Pokal: '+m[2]+' kommt weiter',b:`${nClub(m[2])} schlägt ${nClub(m[3])} in der Runde „${esc(m[1])}“ mit ${m[4]}${esc(m[5]||'')}.${nMgr(m[2])}`,ts:f.ts,t};
  if(m=tx.match(/^(.+?) ist Pokalsieger/))return{h:m[1]+' gewinnt den Pokal',b:`${nClub(m[1])} ist Pokalsieger.${nMgr(m[1])}`,ts:f.ts,t};
  return{h:q[0],b:q[1]+linkAll(tx),ts:f.ts,t}}
function paperHTML(n,full){
  const A=FEED.slice(0,n).map(artOf);if(!A.length)return `<div class="paper"><div class="mast hc-news-mast"><span><img class="brand-9001" src="icons/wordmark-9001.svg" alt="90:01" width="420" height="116"></span><small>Das Tagesblatt der Liga</small></div>${hcEmptyState('file','Noch keine Meldungen','Sobald Transfers, Hattricks, Pokalspiele oder andere Ligaereignisse stattfinden, erscheinen sie hier.')}</div>`;
  const d=x=>new Date(x).toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'});
  const lead=A[0],rest=A.slice(1);
  return `<div class="paper"><div class="mast hc-news-mast"><span><img class="brand-9001" src="icons/wordmark-9001.svg" alt="90:01" width="420" height="116"></span><small>Das Tagesblatt der Liga · ${d(lead.ts)}</small></div>
<article class="lead"><div class="hc-news-meta">AKTUELL · ${d(lead.ts)}</div><h2>${esc(lead.h)}</h2><p class="pb">${lead.b}</p></article>
${rest.length?`<div class="cols">${rest.map(a=>`<article><div class="hc-news-meta">${d(a.ts)}</div><h3>${esc(a.h)}</h3><p class="pb">${a.b}</p></article>`).join('')}</div>`:''}
${full?'':`<button class="go" onclick="go('news')"><span>Ältere Meldungen und Archiv</span><span class="mut">›</span></button>`}</div>`}

/* Spieler-Detail: Wischen zum nächsten Spieler, Vergleich */
const PO_={GK:0,DEF:1,MID:2,FWD:3};
const sqOf=club=>club.players.slice().sort((x,y)=>PO_[x.p]-PO_[y.p]||y.s-x.s);
function showP(id){
  const f=findP(id);if(!f)return;
  const {p,club}=f;let nav='',navIds=null;
  if(club){const L=sqOf(club),i=L.findIndex(x=>x.id===id),pv=L[(i-1+L.length)%L.length],nx=L[(i+1)%L.length];
    navIds=[pv.id,nx.id];
    nav=`<div class="pnav" data-prev-player="${pv.id}" data-next-player="${nx.id}"><button onclick="showP('${pv.id}')">‹ ${esc(pv.n.split(' ').pop())}</button><span class="mut">${i+1} / ${L.length} · wischen</span><button onclick="showP('${nx.id}')">${esc(nx.n.split(' ').pop())} ›</button></div>`}
  const mc=mine();let ctl='';
  if(club&&mc&&club.id===mc.id)ctl+=`<label class="nrs"><span>Nr.</span><select onchange="noSet('${id}',this.value)">${[...Array(99)].map((_,i)=>i+1).map(n=>`<option value="${n}" ${n===p.no?'selected':''}>${n}</option>`).join('')}${p.no?'':'<option selected>–</option>'}</select></label>`;
  if(club&&mc&&club.id===mc.id&&p.a<=FLOAN_MAX_AGE&&!p.ln)ctl+=`<button onclick="floanDlg('${id}')">Förderleihe</button>`;
  if(mc&&!f.prospect&&!(club&&club.id===mc.id))ctl+=`<button onclick="wlTog('${id}')">${wlHas(id)?'★ Vorgemerkt':'☆ Vormerken'}</button>`;
  if(mc&&!f.prospect)ctl+=`<button onclick="cmpPick('${id}')">⚖ Vergleichen</button>`;
  if(ctl)nav+=`<div class="pctl">${ctl}</div>`;
  if(mc&&!f.prospect){nav+=`<details class="hc-pp-note" ${(mc.nt||{})[id]?'open':''}><summary>Eigene Notiz</summary><textarea placeholder="Eigene Notiz zu diesem Spieler" maxlength="120" rows="1" class="pnote" onchange="ntSave('${id}',this.value)">${esc((mc.nt||{})[id]||'')}</textarea></details>`}
  showP0(id,nav?'<div class="hc-pp-actions">'+nav+'</div>':'');
  const sh=document.querySelector('#dlg .sheet');if(sh)hcBindPlayerSwipe(sh,navIds);
}
function hcBindPlayerSwipe(sh,ids){
  const n=sh.querySelector?.('.pnav');sh._nav=ids||(n?[n.dataset.prevPlayer,n.dataset.nextPlayer]:null);
  sh.ontouchstart=null;sh.ontouchend=null;
  if(!sh._nav)return;
  let x0=0,y0=0;
  sh.ontouchstart=e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY};
  sh.ontouchend=e=>{if(!sh._nav)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;if(Math.abs(dx)>70&&Math.abs(dy)<45)showP(sh._nav[dx<0?1:0])};
}
let cmpM='t',cmpQ='';
function cmpPick(id,m){
  const f=findP(id);if(!f)return;if(m){cmpM=m;cmpQ=''}const p=f.p,mc=mine();
  const L=[...(mc?mc.players:[])].filter(x=>x.id!==id).sort((x,y)=>(y.p===p.p)-(x.p===p.p)||PO_[x.p]-PO_[y.p]||y.s-x.s);
  const tb=`<div class="row" style="gap:6px;margin:8px 0"><button class="${cmpM==='t'?'on':''}" onclick="cmpPick('${id}','t')">Mein Team</button><button class="${cmpM==='s'?'on':''}" onclick="cmpPick('${id}','s')">Beliebiger Spieler</button></div>`;
  const body=cmpM==='t'?`<div class="mut" style="margin:0 0 8px">Spieler deiner Position stehen oben.</div><div class="lst">${L.map(q=>cmpRow(id,q,'')).join('')}</div>`:`<input id="cmq" type="search" placeholder="Spielername suchen" value="${esc(cmpQ)}" oninput="cmpSrch('${id}',this.value)" style="width:100%;margin-bottom:8px"><div class="lst" id="cmr">${cmpRes(id,cmpQ)}</div>`;
  DK='comparePick';DKID=id;dlg(`<div class="row" style="justify-content:space-between"><b style="font-size:20px">${esc(p.n)} vergleichen mit</b><button onclick="backD()">✕</button></div>${tb}${body}`);
  if(cmpM==='s'){const e=document.getElementById('cmq');if(e&&!cmpQ)e.focus()}}
const cmpRow=(id,q,club)=>`<div class="match" style="cursor:pointer" onclick="cmpShow('${id}','${q.id}')"><span>${esc(q.n)} <span class="mut">${PL[q.p]}${club?' · '+esc(club):''}</span></span><b>${q.s}</b></div>`;
function cmpRes(id,t){
  t=(t||'').trim().toLowerCase();if(t.length<2)return'<div class="mut" style="padding:8px 0">Mindestens 2 Buchstaben eingeben.</div>';
  const out=[];
  for(const c of Object.values(clubs))for(const q of c.players)if(q.id!==id&&q.n.toLowerCase().includes(t))out.push([q,c.name]);
  for(const q of pool)if(q.id!==id&&q.n.toLowerCase().includes(t))out.push([q,'vereinslos']);
  out.sort((x,y)=>y[0].s-x[0].s);
  return out.length?out.slice(0,40).map(([q,cn])=>cmpRow(id,q,cn)).join('')+(out.length>40?'<div class="mut" style="padding:6px 0">Weitere Treffer: Suche eingrenzen.</div>':''):'<div class="mut" style="padding:8px 0">Kein Spieler gefunden.</div>'}
const cmpSrch=(id,v)=>{cmpQ=v;const e=document.getElementById('cmr');if(e)e.innerHTML=cmpRes(id,v)};
function cmpShow(ia,ib){
  const a=findP(ia),b=findP(ib);if(!a||!b)return;const P=pvw(a.p),Q=pvw(b.p);
  const la=anF(P),lb=anF(Q),aa=A(P).at,ab=A(Q).at,labels=[...new Set([...la,...lb])];
  const win=(x,y,inv)=>x==null||y==null?'':(inv?x<y:x>y)?'w':'';
  const row=(l,x,y,fx,inv)=>{const X=fx?fx(x):x,Y=fx?fx(y):y;return`<div class="cmpr"><b class="${win(x,y,inv)}">${X??'–'}</b><span class="mut">${l}</span><b class="${win(y,x,inv)}">${Y??'–'}</b></div>`};
  const dp=x=>{const g=Math.max(0,x.gp||0);return g};
  const note=p=>p.nn?+(p.nt/p.nn).toFixed(1):null;
  const hd=(p,c)=>`<div onclick="showP('${p.id}')" style="text-align:center;flex:1;min-width:0;cursor:pointer"><div style="width:56px;height:56px;margin:auto;border-radius:50%;box-shadow:0 0 0 3px ${PCOL[p.p]}">${face(p,56)}</div><div style="font-weight:700;margin-top6px;line-height:1.15;margin-top:6px">${esc(p.n)}</div><div class="mut" style="font-size:12px">${PN[p.p]} · ${p.a} J.</div></div>`;
  let h=`<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><button onclick="backD()">‹ Zurück</button><b>Vergleich</b><button onclick="backD()">✕</button></div><div class="row" style="flex-wrap:nowrap;gap:10px;margin:12px 0">${hd(P)}${hd(Q)}</div>`;
  h+=row('Stärke',P.s,Q.s)+row('Aktuell',+ef(P).toFixed(1),+ef(Q).toFixed(1))+hcPotentialCompare(P,Q,a.club,b.club)+row('Marktwert',P.v,Q.v,eur)+row('Gehalt',wage(P),wage(Q),x=>x.toLocaleString('de-DE')+' €',true);
  h+=`<div class="sec" style="margin:14px 0 4px"><b>Attribute</b></div>`+labels.map(l=>{const i=la.indexOf(l),j=lb.indexOf(l);return row(l,i<0?null:aa[i],j<0?null:ab[j])}).join('');
  h+=`<div class="sec" style="margin:14px 0 4px"><b>Saison</b></div>`+row('Spiele',P.gp||0,Q.gp||0)+row('Tore',P.gl||0,Q.gl||0)+row('Vorlagen',P.as||0,Q.as||0)+row('Note',note(P),note(Q),x=>x==null?null:x.toFixed(1))+`<div class="mut" style="font-size:12px;margin-top:8px">Grün = besserer Wert. Bei Gehalt ist weniger besser.</div>`;
  DK='compareResult';DKID=ia+':'+ib;dlg(h)}

