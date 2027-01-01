/* Scouting: one live index of the actual club, market and auction players. */
const splDefault=()=>({q:'',pos:'ALL',dp:'',src:'all',club:'',league:'',smin:'',smax:'',amin:'',amax:'',vmin:'',vmax:'',pmin:'',sort:'best',n:30});
let PSF=splDefault();
const splNum=v=>{v=String(v??'').replace(',','.').trim();if(!v)return null;const x=Number(v);return Number.isFinite(x)?x:null};
const splNorm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss').replace(/ø/g,'o').replace(/ł/g,'l').replace(/đ|ð/g,'d').replace(/æ/g,'ae').replace(/œ/g,'oe').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function splAll(){
  const seen=new Set(),out=[],viewer=mine();
  const add=(p,src,club)=>{if(!p||!p.id||seen.has(p.id))return;seen.add(p.id);
    // Migrated players already carry their current potential; do not generate attributes
    // for the entire league every time someone types a letter.
    const q=p,pot=hcPotentialInfo(q,club,viewer);out.push({p:q,src,club,pt:pot.known?(pot.lo+pot.hi)/2:null,pot,name:splNorm(q.n)})};
  Object.values(clubs).forEach(c=>(c.players||[]).forEach(p=>add(p,'club',c)));
  Object.values(auctions).filter(a=>a&&a.st==='open'&&a.p).forEach(a=>add(a.p,'auc',null));
  (pool||[]).forEach(p=>add(p,'pool',null));
  (STARQ||[]).forEach(p=>add(p,'star',null));
  return out}
const SPD2={GK:['GK'],DEF:['IV','LV','RV'],MID:['DM','ZM','OM','LM','RM'],FWD:['LA','RA','MS','HS']};
const SPL_GROUPS=[['ALL','Alle Positionen'],['GK','Torwart'],['DEF','Abwehr'],['MID','Mittelfeld'],['FWD','Sturm']];
const SPL_SOURCES=[['all','Alle Spieler'],['available','Auf dem Markt verfügbar'],['pool','Vereinslos'],['mkt','Von Vereinen angeboten'],['auc','Auktionen'],['club','In Vereinen'],['free','Vereinslos / Auktion / Stars']];
const SPL_SORTS=[['best','Beste Treffer'],['s','Stärke ↓'],['pt','Bekanntes Potenzial ↓'],['gap','Bekannter Entwicklungsspielraum ↓'],['v','Marktwert ↓'],['cheap','Marktwert ↑'],['a','Alter ↑'],['n','Name A–Z']];
const splAvailable=x=>x.src==='pool'||x.src==='auc'||(x.src==='club'&&!!x.p.ls&&!x.p.ln);
function splNameScore(name,query){
  if(!query)return 0;
  if(name===query)return 4;
  if(name.startsWith(query)||name.split(' ').includes(query))return 3;
  const c=name.replace(/ /g,'');if(c.includes(query.replace(/ /g,'')))return 2;
  return query.split(' ').every(t=>name.includes(t)||c.includes(t))?1:-1}
function splFilter(){
  const q=splNorm(PSF.q),smin=splNum(PSF.smin),smax=splNum(PSF.smax),amin=splNum(PSF.amin),amax=splNum(PSF.amax),vmin=splNum(PSF.vmin),vmax=splNum(PSF.vmax),pmin=splNum(PSF.pmin);
  let L=splAll().filter(x=>{const p=x.p;x.rank=splNameScore(x.name,q);
    if(x.rank<0)return false;
    if(PSF.pos!=='ALL'&&!hasPositionGroup(p,PSF.pos))return false;
    if(PSF.dp&&!hasRole(p,PSF.dp))return false;
    if(PSF.src==='free'&&x.src==='club')return false;
    if(['club','pool','auc'].includes(PSF.src)&&x.src!==PSF.src)return false;
    if(PSF.src==='mkt'&&!(x.src==='club'&&p.ls&&!p.ln))return false;
    if(PSF.src==='available'&&!splAvailable(x))return false;
    if(PSF.club&&x.club?.id!==PSF.club)return false;
    if(PSF.league&&String(x.club?.lg??'')!==PSF.league)return false;
    if(smin!==null&&p.s<smin)return false;if(smax!==null&&p.s>smax)return false;
    if(amin!==null&&p.a<amin)return false;if(amax!==null&&p.a>amax)return false;
    if(vmin!==null&&p.v<vmin*1e6)return false;if(vmax!==null&&p.v>vmax*1e6)return false;
    if(pmin!==null&&(!x.pot.known||x.pot.lo<pmin))return false;return true});
  const strength=(a,b)=>b.p.s-a.p.s;
  const S_={best:(a,b)=>b.rank-a.rank||strength(a,b),s:strength,v:(a,b)=>b.p.v-a.p.v,cheap:(a,b)=>a.p.v-b.p.v,a:(a,b)=>a.p.a-b.p.a,pt:(a,b)=>hcPotentialSort(a,b),gap:(a,b)=>hcPotentialSort(a,b,true),n:(a,b)=>a.p.n.localeCompare(b.p.n,'de')};
  const cmp=S_[PSF.sort]||S_.best;return L.sort((a,b)=>cmp(a,b)||strength(a,b)||a.p.n.localeCompare(b.p.n,'de')||String(a.p.id).localeCompare(String(b.p.id)))}
const splView=()=>lsG('ws_hud_spl','grid')==='list'?'list':'grid';
const splSetView=v=>{lsS('ws_hud_spl',v==='list'?'list':'grid');splDraw()};
const SPL_PRESETS=[['talent','Talente ≤ 23',{amax:'23'}],['free','Vereinslos',{src:'pool'}],['value','≤ 10 Mio. €',{vmax:'10'}],['strong','Stärke 80+',{smin:'80'}]];
const splPresetActive=filters=>Object.entries(filters).every(([k,v])=>PSF[k]===v);
function splPreset(key){const f=SPL_PRESETS.find(p=>p[0]===key)?.[2];if(!f)return;const active=splPresetActive(f);for(const [k,v] of Object.entries(f))PSF[k]=active?splDefault()[k]:v;
  if(f.src&&!active){PSF.club='';PSF.league=''}PSF.n=30;render()}
const splAdvancedCount=()=>['club','league','smin','smax','amin','amax','vmin','vmax','pmin'].filter(k=>PSF[k]).length;
const splLabel=(arr,k)=>arr.find(x=>x[0]===k)?.[1]||k;
function splTags(){
  const out=[],add=(k,t)=>out.push('<button type="button" class="hc-search-tag" onclick="splClear(\''+k+'\')" aria-label="Filter entfernen: '+esc(t)+'">'+esc(t)+' <span aria-hidden="true">×</span></button>');
  if(PSF.pos!=='ALL')add('pos',splLabel(SPL_GROUPS,PSF.pos));if(PSF.dp)add('dp',PD[PSF.dp]||PSF.dp);
  if(PSF.src!=='all')add('src',splLabel(SPL_SOURCES,PSF.src));
  if(PSF.club)add('club',clubs[PSF.club]?.name||'Verein');
  if(PSF.league)add('league','Liga '+PSF.league);
  for(const [k,label,unit] of [['smin','Stärke ≥',''],['smax','Stärke ≤',''],['amin','Alter ≥',''],['amax','Alter ≤',''],['vmin','Wert ≥',' Mio. €'],['vmax','Wert ≤',' Mio. €'],['pmin','Bekanntes Potenzial ≥','']])if(PSF[k])add(k,label+' '+PSF[k]+unit);
  return out.length?'<div class="hc-search-tags" aria-label="Aktive Filter">'+out.join('')+'</div>':''}
function splWhere(x){
  const c=x.club;
  if(c)return '<span class="hc-search-club">'+crest(c.id,15)+'<span>'+esc(c.name)+'</span>'+(x.p.ls?'<span class="hc-search-dot" title="Auf dem Transfermarkt"></span>':'')+'</span>';
  return '<span class="hc-search-status '+(x.src==='pool'?'is-free':'')+'">'+(x.src==='auc'?'In Auktion':x.src==='star'?'Wartet auf Auktion':'Vereinslos')+'</span>'}
function splCard(x,grid){
  const p=x.p,roles=[dpOf(p),...secondaryOf(p)],roleHTML=roles.map((r,i)=>'<span class="hc-role '+(i?'hc-role-secondary':p.p)+'">'+esc(PD[r]||r)+'</span>').join('');
  const pic='<span class="hc-search-portrait">'+face(p,grid?72:52)+'</span>';
  const id=esc(p.id),name=esc(p.n);
  const rating='<span class="hc-search-rating"><strong>'+p.s+'</strong><small>STÄRKE</small></span><span class="hc-search-rating hc-search-potential"><strong>'+esc(x.pot.label)+'</strong><small>POTENZIAL</small></span>';
  return '<button type="button" class="'+(grid?'hc-player-tile hc-search-tile':'pr hc-search-row')+'" data-dp="'+id+'" onclick="showP(\''+id+'\')" aria-label="Spielerprofil: '+name+'">'+
    '<span class="hc-search-person">'+pic+'<span class="hc-search-person-copy"><b>'+name+'</b><span class="hc-search-roles">'+roleHTML+'</span><small>'+p.a+' Jahre</small></span></span>'+
    '<span class="hc-search-metrics">'+rating+'<span class="hc-search-value"><strong>'+eur(p.v)+'</strong><small>MARKTWERT</small></span></span>'+
    '<span class="hc-search-team">'+splWhere(x)+'<span class="hc-search-chevron" aria-hidden="true">›</span></span></button>'}
function splRes(){
  const L=splFilter(),sh=L.slice(0,PSF.n),grid=splView()==='grid',rows=sh.map(x=>splCard(x,grid)).join('');
  const view=(v,t)=>'<button type="button" aria-pressed="'+(splView()===v)+'" class="'+(splView()===v?'on':'')+'" onclick="splSetView(\''+v+'\')">'+t+'</button>';
  return '<div class="hc-search-result-head card"><div class="hc-search-result-top"><span><small>SCOUTING · SPIELERSUCHE</small><b aria-live="polite">' +L.length.toLocaleString('de-DE')+' Spieler'+'</b></span><div class="hud-view-toggle">'+view('list','Liste')+view('grid','Karten')+'</div></div>'+
    '<div class="hc-search-result-controls"><label>Sortieren nach '+splSelect(SPL_SORTS,PSF.sort,'splSort(this.value)','Sortieren nach')+'</label><span>'+sh.length+' von '+L.length+' angezeigt</span></div>'+splTags()+'</div>'+
    (rows?'<div class="'+(grid?'hc-player-grid hc-search-grid':'hc-search-list card lst')+'">'+rows+'</div>':'<div class="card hc-search-empty"><b>Keine passenden Spieler</b><span>Ändere deine Suchbegriffe oder Filter.</span><button type="button" onclick="splReset()">Suche zurücksetzen</button></div>')+
    (L.length>sh.length?'<button type="button" class="hc-search-more" onclick="splMore()">Weitere '+Math.min(30,L.length-sh.length)+' Spieler anzeigen</button>':'')}
function splDraw(){
  const e=document.getElementById('splRes');if(e)e.innerHTML=splRes();
  const label=document.querySelector('details[ontoggle*="hud-player-filters"] summary .mut');if(label)label.textContent=splAdvancedCount()+' aktiv';
  // Keep the text cursor intact while updating the live count and shortcut states.
  for(const [k,,f] of SPL_PRESETS){const b=document.querySelector('[data-spl-preset="'+k+'"]');if(b){const on=splPresetActive(f);b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))}}
}
const splSet=(k,v)=>{PSF[k]=v;PSF.n=30;splDraw()},splMore=()=>{PSF.n+=30;splDraw()};
const splPos=v=>{PSF.pos=v;PSF.dp='';PSF.n=30;render()},splDp=v=>{PSF.dp=PSF.dp===v?'':v;PSF.n=30;render()};
const splSrc=v=>{PSF.src=v;if(['pool','free','auc'].includes(v)){PSF.club='';PSF.league=''}PSF.n=30;render()};
const splSort=v=>{PSF.sort=v;splDraw()};
const splClub=v=>{PSF.club=v;if(v){if(['pool','free','auc'].includes(PSF.src))PSF.src='club';PSF.league=''}PSF.n=30;render()};
const splLeague=v=>{PSF.league=v;if(v){if(['pool','free','auc'].includes(PSF.src))PSF.src='club';PSF.club=''}PSF.n=30;render()};
const splClear=k=>{if(k==='pos')return splPos('ALL');PSF[k]=splDefault()[k];PSF.n=30;render();if(k==='q')document.getElementById('splQuery')?.focus()};
const splReset=()=>{PSF=splDefault();render()};
function splSelect(arr,cur,action,label){return '<select aria-label="'+esc(label)+'" onchange="'+action+'">'+arr.map(([k,t])=>'<option value="'+esc(k)+'" '+(k===cur?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select>'}
function searchHTML(){
  const inp=(k,ph,label)=>'<input inputmode="decimal" aria-label="'+esc(label)+'" placeholder="'+esc(ph)+'" value="'+esc(PSF[k]||'')+'" oninput="splSet(\''+k+'\',this.value)">';
  const rng=(t,a,b,pa,pb)=>'<div class="hc-search-range"><span>'+t+'</span>'+inp(a,pa,t+' von')+inp(b,pb,t+' bis')+'</div>';
  const clubOptions=[['','Alle Vereine'],...Object.values(clubs).slice().sort((a,b)=>a.name.localeCompare(b.name,'de')).map(c=>[c.id,c.name])];
  const quick=SPL_PRESETS.map(([k,t,f])=>'<button type="button" data-spl-preset="'+k+'" aria-pressed="'+splPresetActive(f)+'" class="'+(splPresetActive(f)?'on':'')+'" onclick="splPreset(\''+k+'\')">'+t+'</button>').join('');
  return '<aside class="hc-search-sidebar hc-scout-sidebar"><div class="card hc-scout-controls"><div class="hc-scout-heading"><span><small>SCOUTING CENTER</small><b>Spielersuche</b></span><button type="button" onclick="splReset()">Filter leeren</button></div>'+
    '<div class="hc-search-field"><span aria-hidden="true">⌕</span><input id="splQuery" type="search" aria-label="Spielername suchen" autocomplete="off" placeholder="Spielername suchen…" value="'+esc(PSF.q)+'" oninput="splSet(\'q\',this.value)"><button type="button" aria-label="Suchtext löschen" onclick="splClear(\'q\')">×</button></div>'+
    '<div class="hc-search-quick cats" aria-label="Schnellfilter">'+quick+'</div>'+
    '<div class="hc-search-selects"><label>Position'+splSelect(SPL_GROUPS,PSF.pos,'splPos(this.value)','Position')+'</label><label>Verfügbarkeit'+splSelect(SPL_SOURCES,PSF.src,'splSrc(this.value)','Verfügbarkeit')+'</label>'+
    (SPD2[PSF.pos]&&PSF.pos!=='GK'?'<label class="hc-search-wide">Genaue Position'+splSelect([['','Alle']].concat(SPD2[PSF.pos].map(k=>[k,DPN[k]||PD[k]||k])),PSF.dp,'splDp(this.value)','Genaue Position')+'</label>':'')+'</div>'+
    '<small class="hc-search-note">Haupt- und Nebenpositionen werden berücksichtigt.</small></div>'+
    acc('hud-player-filters','Weitere Filter','<div class="hc-search-advanced">'+rng('Stärke','smin','smax','Min.','Max.')+rng('Alter','amin','amax','Min.','Max.')+rng('Wert (Mio. €)','vmin','vmax','Min.','Max.')+
    '<div class="hc-search-range hc-search-wide"><span>Bekanntes Potenzial ≥</span>'+inp('pmin','Min.','Potenzial mindestens')+'</div><label>Verein'+splSelect(clubOptions,PSF.club||'','splClub(this.value)','Verein')+'</label><label>Liga'+splSelect([['','Alle Ligen'],['1','Liga 1'],['2','Liga 2'],['3','Liga 3']],PSF.league||'','splLeague(this.value)','Liga')+'</label></div>',splAdvancedCount()+' aktiv')+
    '</aside><div id="splRes">'+splRes()+'</div>'}
