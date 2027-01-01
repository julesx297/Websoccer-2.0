/* Transfer cockpit: presentation only; existing offer, purchase and bidding actions stay authoritative. */
const HC_TRANSFER_PICS={offers:'offers',market:'market',auction:'auction',search:'scouting',wl:'watchlist'};
const HC_TRANSFER_ROLES=['ALL','GK','IV','LV','RV','DM','ZM','OM','LM','RM','LA','RA','MS','HS'];
const hcTrPic=(key,cls='')=>'<img class="hc-transfer-photo '+cls+'" src="img/transfers/'+HC_TRANSFER_PICS[key]+'.webp" alt="" loading="lazy" decoding="async" width="420" height="280">';
const hcTrCount=n=>Number(n||0).toLocaleString('de-DE');
function hcMarketGroups(c){
  const g={cpu:[],manager:[],free:[],own:[]},seen=new Set();
  for(const k of Object.values(clubs))for(const p of k.players||[]){
    seen.add(p.id);if(!p.ls||p.ln)continue;const cat=k.id===c?.id?'own':k.owner?'manager':'cpu';g[cat].push({p,club:k,price:p.ls.ask??p.v,cat})}
  for(const p of pool||[])if(!seen.has(p.id)){seen.add(p.id);g.free.push({p,club:null,price:p.v,cat:'free'})}
  return g}
function hcTransferHub(c){
  const g=hcMarketGroups(c),pending=offers.filter(o=>(o.to===c.id&&o.st==='open')||(o.from===c.id&&o.st==='counter')).length,
    sent=offers.filter(o=>o.from===c.id&&['open','counter'].includes(o.st)).length,live=Object.values(auctions).filter(a=>a.st==='open').length;
  const rows=[
    ['offers','Angebote',pending?pending+' erfordern deine Antwort':sent?sent+' offene eigene Angebote':'Ein- und ausgehende Anfragen',pending,pending?'is-urgent':''],
    ['market','Transfermarkt',hcTrCount(g.cpu.length+g.manager.length)+' von Vereinen · '+hcTrCount(g.free.length)+' vereinslos',g.cpu.length+g.manager.length+g.free.length,''],
    ['auction','Auktionen',live?live+' laufende Auktionen':'Derzeit keine laufende Auktion',live,''],
    ['search','Spielersuche','Stärke, Marktwert und bekannte Potenziale vergleichen',splAll().length,''],
    ['wl','Beobachtungsliste',(c.wl||[]).length+' / 30 vorgemerkt',(c.wl||[]).length,'']
  ];
  return '<section class="hc-transfer-hub"><div class="card hc-transfer-overview"><div><small>TRANSFERBUDGET</small><strong class="'+(c.budget<0?'negative':'')+'">'+hcMoney(c.budget)+'</strong></div><div><small>KADERPLÄTZE</small><strong>'+c.players.length+' <em>/ 24</em></strong><span>'+Math.max(0,24-c.players.length)+' frei</span></div></div>'+
    '<div class="hc-transfer-menu">'+rows.map(([k,t,d,n,cls])=>'<button type="button" class="hc-transfer-tile clean-row '+cls+'" onclick="go(\''+k+'\')" data-transfer-to="'+k+'">'+hcTrPic(k)+'<span class="hc-transfer-tile-copy"><b>'+t+'</b><small>'+esc(d)+'</small></span><span class="hc-transfer-tile-count">'+hcTrCount(n)+'</span>'+hcI('arrow')+'</button>').join('')+'</div></section>'}
function hcTrHeader(key,title,sub,metric,label,c){
  return '<div class="card hc-transfer-banner">'+hcTrPic(key)+'<div class="hc-transfer-banner-copy"><small>'+esc(sub)+'</small><b>'+esc(title)+'</b><span>'+esc(metric)+' <em>'+esc(label)+'</em></span></div>'+(c?'<div class="hc-transfer-banner-budget"><small>Kontostand</small><b>'+hcMoney(c.budget)+'</b><small>'+Math.max(0,24-c.players.length)+' freie Plätze</small></div>':'')+'</div>'}
const hcTrRating=(n,l,cls='')=>'<span class="hc-tr-metric '+cls+'"><b>'+esc(String(n))+'</b><small>'+l+'</small></span>';
function hcTrPlayer(p,club,price,label,sub='',cls=''){
  const roles=[dpOf(p),...secondaryOf(p)].map((r,i)=>'<span class="hc-role '+(i?'hc-role-secondary':p.p)+'">'+esc(PD[r]||r)+'</span>').join('');
  return '<button type="button" class="hc-tr-player '+cls+'" data-transfer-player="'+esc(p.id)+'" onclick="showP(\''+esc(p.id)+'\')"><span class="hc-tr-player-person"><span class="hc-tr-portrait">'+face(p,62)+'</span><span class="hc-tr-person-copy"><b>'+esc(p.n)+'</b><span class="hc-tr-roles">'+roles+'</span><small>'+p.a+' J. · '+(club?crest(club.id,14)+' '+esc(club.name):esc(sub||'Vereinslos'))+'</small></span></span><span class="hc-tr-metrics">'+hcTrRating(p.s,'STÄRKE')+hcTrRating(hcPotentialLabel(p,club),'POT.','potential')+hcTrRating(eur(price??p.v),label,'price')+'</span><span class="hc-tr-chevron" aria-hidden="true">›</span></button>'}
let HCMARK={cat:'all',name:'',sort:'s',lim:18};
const HC_MARK_CATS=[['all','Alle'],['cpu','Computer'],['manager','Manager'],['free','Vereinslos'],['own','Eigene']];
const HC_MARK_NAMES={cpu:'Von Computervereinen angeboten',manager:'Von Managern angeboten',free:'Vereinslos',own:'Meine Spieler auf dem Markt'};
const HC_MARK_HINT={cpu:'Gebote werden durch den Computerverein beantwortet.',manager:'Der jeweilige Manager entscheidet über dein Angebot.',free:'Marktwert als Richtwert. Angebot im Spielerprofil abgeben.',own:'Deine derzeit angebotenen Spieler.'};
const hcMarketCat=k=>{HCMARK.cat=k;HCMARK.lim=18;render()};
const hcMarketUpdate=(k,v)=>{if(k==='pos')mp=v;else HCMARK[k]=v;HCMARK.lim=18;hcMarketDraw()};
const hcMarketMore=()=>{HCMARK.lim+=18;hcMarketDraw()};
const hcMarketReset=()=>{HCMARK={cat:'all',name:'',sort:'s',lim:18};mp='ALL';render()};
function hcMarketFiltered(c){
  const g=hcMarketGroups(c),q=splNorm(HCMARK.name),cmp={s:(a,b)=>b.p.s-a.p.s,p:(a,b)=>a.price-b.price,pt:(a,b)=>hcPotentialSort(a,b),age:(a,b)=>a.p.a-b.p.a}[HCMARK.sort]||((a,b)=>b.p.s-a.p.s);
  for(const k in g){g[k]=g[k].filter(x=>(mp==='ALL'||hasRole(x.p,mp))&&splNameScore(splNorm(x.p.n),q)>=0).sort((a,b)=>cmp(a,b)||b.p.s-a.p.s||a.p.n.localeCompare(b.p.n,'de'))}
  return g}
function hcMarketSections(c){
  const g=hcMarketFiltered(c),cats=HCMARK.cat==='all'?['cpu','manager','free','own']:[HCMARK.cat],sections=cats.filter(k=>HCMARK.cat!=='all'||g[k].length).map(k=>{
    const a=g[k],lim=HCMARK.cat==='all'?6:HCMARK.lim,sh=a.slice(0,lim);
    return '<section class="card hc-tr-section"><div class="hc-tr-section-head"><div><b>'+HC_MARK_NAMES[k]+'</b><small>'+HC_MARK_HINT[k]+'</small></div><span class="hc-tr-badge">'+hcTrCount(a.length)+'</span></div>'+
      (sh.length?'<div class="hc-tr-player-list">'+sh.map(x=>hcTrPlayer(x.p,x.club,x.price,k==='free'?'MARKTWERT':'WUNSCHPREIS')).join('')+'</div>':'<div class="hc-tr-empty">Keine passenden Spieler.</div>')+
      (a.length>sh.length?'<button type="button" class="hc-tr-more" onclick="'+(HCMARK.cat==='all'?"hcMarketCat('"+k+"')":"hcMarketMore()")+'">'+(HCMARK.cat==='all'?'Alle '+hcTrCount(a.length)+' anzeigen':'Weitere '+Math.min(18,a.length-sh.length)+' anzeigen')+'</button>':'')+'</section>'});
  const total=cats.reduce((n,k)=>n+g[k].length,0);
  return '<div class="hc-tr-results-info" aria-live="polite">'+hcTrCount(total)+' Spieler gefunden</div><div class="hc-tr-sections">'+(sections.length?sections.join(''):'<div class="card hc-tr-empty"><b>Keine passenden Spieler</b><span>Ändere deine Filter oder öffne die Spielersuche.</span></div>')+'</div>'}
function hcMarketDraw(){const e=document.getElementById('hcMarketResults');if(e)e.innerHTML=hcMarketSections(mine())}
function hcMarketHTML(c){
  const g=hcMarketGroups(c),all=Object.values(g).reduce((s,a)=>s+a.length,0),live=Object.values(auctions).filter(a=>a.st==='open').length;
  const tabs=HC_MARK_CATS.map(([k,t])=>'<button type="button" class="'+(HCMARK.cat===k?'on':'')+'" aria-pressed="'+(HCMARK.cat===k)+'" onclick="hcMarketCat(\''+k+'\')">'+t+' <small>'+hcTrCount(k==='all'?all:g[k].length)+'</small></button>').join('');
  return '<section class="hc-transfer-page">'+hcTrHeader('market','Transfermarkt','KADERPLANUNG',hcTrCount(all-g.own.length),'verfügbare Spieler',c)+
    '<div class="card hc-tr-filters"><div class="cats hc-tr-tabs">'+tabs+'</div><div class="hc-tr-filter-fields"><label>Spielername<input type="search" aria-label="Spielername am Markt" placeholder="Name suchen…" value="'+esc(HCMARK.name)+'" oninput="hcMarketUpdate(\'name\',this.value)"></label><label>Position'+splSelect(HC_TRANSFER_ROLES.map(k=>[k,k==='ALL'?'Alle Positionen':DPN[k]||PD[k]||k]),mp,"hcMarketUpdate('pos',this.value)",'Marktposition')+'</label><label>Sortierung'+splSelect([['s','Stärke ↓'],['p','Preis ↑'],['pt','Bekanntes Potenzial ↓'],['age','Alter ↑']],HCMARK.sort,"hcMarketUpdate('sort',this.value)",'Markt sortieren')+'</label><button type="button" onclick="hcMarketReset()">Filter leeren</button></div><small class="hc-tr-note">Haupt- und Nebenpositionen werden berücksichtigt.</small></div>'+
    '<div id="hcMarketResults">'+hcMarketSections(c)+'</div><div class="hc-tr-shortcuts"><button type="button" onclick="go(\'search\')">Alle Spieler suchen ›</button><button type="button" onclick="go(\'auction\')">Auktionen'+(live?' ('+live+')':'')+' ›</button></div></section>'}
// A CPU rejection can be recorded in the public offer before the signed
// installment reservation is closed. Only the authenticated buyer may
// close that reservation. Do it before the next request, without any fee.
let hcInstallmentCloseBusy=null;const hcInstallmentClosed=new Set();
async function hcClearFailedInstallments(fresh=false){
  const c=mine();if(!c||!db?.installmentClose)return;
  if(hcInstallmentCloseBusy)return hcInstallmentCloseBusy;
  hcInstallmentCloseBusy=(async()=>{
    const list=fresh?(await db.collection('offers').get()).docs.map(d=>({...d.data(),id:d.id})):(offers||[]);
    for(const o of list.filter(o=>o.inst&&o.cp&&o.from===c.id&&['failed','rejected'].includes(o.st)&&!hcInstallmentClosed.has(o.id))){
      try{await db.installmentClose(o.id,false);hcInstallmentClosed.add(o.id)}
      catch(e){if(/Angebot ist nicht offen/.test(String(e?.message||e)))hcInstallmentClosed.add(o.id);else console.warn('Ratenreserve-Freigabe',e)}
    }
  })();try{await hcInstallmentCloseBusy}finally{hcInstallmentCloseBusy=null}
}
const installmentTerms=o=>{const a=Number(o.amt)||0,u=Math.ceil(a/2),r=Math.floor(a/4);return eur(u)+' sofort · '+eur(r)+' Saison +1 · '+eur(a-u-r)+' Saison +2'};
const installmentMinCash=(c,a)=>Math.ceil(a/2)+Math.max(5000000,Math.floor((Math.floor(a/4)+(c.installments||[]).filter(r=>r.dir==='out').reduce((n,r)=>n+(Number(r.next)||0),0)+1)/2));
const installmentPreviewText=(c,a)=>!(a>=60000000)?'Ab 60 Mio. € verfügbar.':installmentTerms({amt:a})+' · Mindestbudget inkl. Reserve: '+eur(installmentMinCash(c,a));
function installmentPreview(){const e=$('#oaInstPreview'),c=mine();if(e&&c)e.textContent=installmentPreviewText(c,Math.round(Number($('#oa')?.value)||0))}
function installmentChoice(club,amt){return '<label class="card" style="display:block;margin-top:8px"><input id="oaInst" type="checkbox" onchange="installmentPreview()"> Ratenzahlung ab 60 Mio. €<small class="mut" style="display:block">50 % sofort, 25 % nach Saisonende, 25 % nach der folgenden Saison. Der Verkäufer muss zustimmen. Maximal ein Ratenkauf je Saison, zwei laufende Ratenkäufe und ein offenes Ratenangebot pro Verein.'+(club.owner?'':' Computervereine: gelistet ab 110 % Wunschpreis, andernfalls ab 130 % Marktwert (Top 3: 160 %); Kaderreserve erforderlich.')+'</small><small id="oaInstPreview" style="display:block;margin-top:5px">'+esc(installmentPreviewText(mine()||{},amt))+'</small></label>'}
function installmentFinance(c){const rows=c.installments||[];if(!rows.length)return'';const sum=dir=>rows.filter(r=>r.dir===dir).reduce((a,r)=>a+(r.paid===0?r.r2+r.r3:r.r3),0);
return '<div class="card"><b>Offene Transferraten</b><div class="mut">Ausgaben: '+eur(sum('out'))+' · Einnahmen: '+eur(sum('in'))+'</div>'+rows.map(r=>'<div style="margin-top:8px"><b>'+esc(r.pn)+' · '+esc(clubs[r.other]?.name||r.other)+'</b><div class="mut">'+(r.dir==='out'?'Zahlung':'Einnahme')+': '+eur(r.next)+' zu Saison '+(r.season+r.paid+1)+(r.paid===0?' · danach '+eur(r.r3)+' zu Saison '+(r.season+2):'')+'</div></div>').join('')+'<p class="mut">Raten werden zum Saisonwechsel automatisch gebucht, auch bei negativem Kontostand.</p></div>'}
const HC_OFFER_STATUS={open:'Offen',accepted:'Angenommen',rejected:'Abgelehnt',cancelled:'Zurückgezogen / abgelaufen',failed:'Gescheitert',counter:'Gegenangebot'};
const hcOffStatus=o=>o.inst&&o.cp&&o.st==='cancelled'&&o.note?'Abgelehnt · Reserve freigegeben':HC_OFFER_STATUS[o.st]||o.st||'–';
const hcOffKind=o=>o.inst?'Ratenzahlung':o.ty==='loan'?'Leihe':o.sw?'Tausch':'Transfer';
function hcOffCard(o,c,dir){
  const f=findP(o.pid),p=f?.p,k=dir==='in'?clubs[o.from]:clubs[o.to],counterpart=k?.name||(dir==='in'?o.fn:o.to==='pool'?'Vereinslos':o.tn)||'Verein unbekannt',actions=[];
  if(dir==='in'&&o.st==='open'){actions.push('<button class="pri" onclick="ans(\''+o.id+'\',1)">Annehmen</button>','<button onclick="ans(\''+o.id+'\',0)">Ablehnen</button>');if(o.ty!=='loan'&&!o.inst)actions.push('<button onclick="counterDlg(\''+o.id+'\')">Gegenangebot</button>')}
  if(dir==='out'&&o.st==='open')actions.push('<button onclick="cancelOffer(\''+o.id+'\')">Zurückziehen</button>');
  if(dir==='out'&&o.st==='counter')actions.push('<button class="pri" onclick="ansCounter(\''+o.id+'\',1)">Annehmen</button>','<button onclick="ansCounter(\''+o.id+'\',0)">Ablehnen</button>');
  if(o.sw)actions.unshift('<button onclick="offCmp(\''+o.id+'\')">Tausch vergleichen</button>');
  const dueTime=t=>new Date(t).toLocaleString('de-DE',{weekday:'short',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Berlin'}),due=dir==='out'&&o.st==='open'&&o.cp?(o.due?'Antwort ca. '+dueTime(hcOfferDue(o))+' Uhr':'Antwort steht aus'):dir==='in'&&o.st==='counter'&&o.fc&&o.cdue?'Antwort ca. '+dueTime(hcCounterDue(o))+' Uhr':'',
  history=o.ts?new Date(o.ts).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
  return '<article class="hc-tr-offer" data-transfer-offer="'+esc(o.id)+'"><div class="hc-tr-offer-top"><span class="hc-tr-offer-kind">'+hcOffKind(o)+'</span><span class="hc-tr-offer-status status-'+esc(o.st)+'">'+esc(hcOffStatus(o))+'</span></div>'+
    '<div class="hc-tr-offer-person">'+(p?'<span class="hc-tr-portrait">'+face(p,54)+'</span>':'')+'<div><b>'+nmId(o.pid,o.pn)+'</b><small>'+(k?crest(k.id,16)+' ':'')+esc(counterpart)+(p?' · Stärke '+p.s:'')+'</small></div></div>'+
    '<div class="hc-tr-offer-amount"><strong>'+offTxt(o)+'</strong>'+(o.inst?'<span>'+installmentTerms(o)+'</span>':'')+(o.st==='counter'&&o.cn?'<span>Gegenangebot: '+eur(o.cn)+'</span>':'')+'</div>'+
    (due||o.note||history?'<div class="hc-tr-offer-note">'+[due,o.note,history].filter(Boolean).map(esc).join(' · ')+'</div>':'')+
    (actions.length?'<div class="hc-tr-offer-actions">'+actions.join('')+'</div>':'')+'</article>'}
function hcOffersHTML(c){
  const inn=offers.filter(o=>o.to===c.id&&o.st==='open').sort((a,b)=>(b.ts||0)-(a.ts||0)),out=offers.filter(o=>o.from===c.id).sort((a,b)=>(b.ts||0)-(a.ts||0)),act=out.filter(o=>['open','counter'].includes(o.st)),old=out.filter(o=>!['open','counter'].includes(o.st)).slice(0,30),done=offers.filter(o=>o.to===c.id&&o.st!=='open').sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,30);
  const stack=(l,dir)=>'<div class="hc-tr-offer-list">'+l.map(o=>hcOffCard(o,c,dir)).join('')+'</div>';
  setTimeout(oMark,1200);
  return '<section class="hc-transfer-page">'+hcTrHeader('offers','Transferangebote','VERHANDLUNGEN',String(inn.length+act.filter(o=>o.st==='counter').length),'Antworten erforderlich',c)+
    '<div class="hc-tr-offers-grid"><section class="card hc-tr-section"><div class="hc-tr-section-head"><div><b>Eingehende Angebote</b><small>Entscheide über Angebote anderer Vereine.</small></div><span class="hc-tr-badge">'+inn.length+'</span></div>'+
    (inn.length?stack(inn,'in'):'<div class="hc-tr-empty">Keine offenen Angebote.</div>')+(done.length?acc('inDone','Frühere Angebote an dich ('+done.length+')',stack(done,'in'),''):'')+'</section>'+
    '<section class="card hc-tr-section"><div class="hc-tr-section-head"><div><b>Meine Angebote</b><small>Deine laufenden Verhandlungen.</small></div><span class="hc-tr-badge">'+act.length+'</span></div>'+cpHint()+
    (act.length?stack(act,'out'):'<div class="hc-tr-empty">Keine offenen eigenen Angebote.<br><button onclick="go(\'search\')">Spieler finden</button></div>')+(old.length?acc('offDone','Abgeschlossene Angebote ('+old.length+')',stack(old,'out'),''):'')+'</section></div></section>'}
let HC_WL_SORT='s';
function hcWatchlistHTML(c){
  const all=c.wl||[],L=all.map(id=>findP(id)).filter(Boolean);
  const cmp={s:(a,b)=>b.p.s-a.p.s,pt:(a,b)=>hcPotentialSort(a,b),v:(a,b)=>a.p.v-b.p.v,n:(a,b)=>a.p.n.localeCompare(b.p.n,'de')}[HC_WL_SORT];L.sort(cmp||((a,b)=>b.p.s-a.p.s));
  return '<section class="hc-transfer-page">'+hcTrHeader('wl','Beobachtungsliste','SCOUTING',String(all.length)+' / 30','vorgemerkt',null)+
    '<div class="card hc-tr-section"><div class="hc-tr-section-head"><div><b>Deine Wunschspieler</b><small>Tippe auf den Stern im Spielerprofil, um Spieler zu merken oder zu entfernen.</small></div>'+splSelect([['s','Stärke ↓'],['pt','Bekanntes Potenzial ↓'],['v','Marktwert ↑'],['n','Name A–Z']],HC_WL_SORT,'HC_WL_SORT=this.value;render()','Beobachtungsliste sortieren')+'</div>'+
    (L.length?'<div class="hc-tr-player-list hc-tr-watchlist">'+L.map(f=>hcTrPlayer(f.p,f.club,f.p.v,'MARKTWERT',f.draft?'Auktion / Draft':'Vereinslos')).join('')+'</div>':'<div class="hc-tr-empty">Noch niemand vorgemerkt.<br><button onclick="go(\'search\')">Zur Spielersuche</button></div>')+
    (all.length>L.length?'<div class="hc-tr-note">'+(all.length-L.length)+' vorgemerkte Spieler derzeit nicht verfügbar.</div>':'')+'</div></section>'}
