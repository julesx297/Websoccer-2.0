/* Spielersuche: alle Spieler (Vereine, Transfermarkt, Auktionen) nach Name und Werten filtern */
let PSF={q:'',pos:'ALL',dp:'',src:'all',smin:'',smax:'',amin:'',amax:'',vmin:'',vmax:'',pmin:'',sort:'s',n:30};
const splNum=v=>{v=String(v==null?'':v).replace(',','.').trim();if(v==='')return null;const x=parseFloat(v);return isNaN(x)?null:x};
const splNorm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/ß/g,'ss');
function splAll(){
  const seen=new Set(),out=[];
  const add=(p,src,club)=>{if(!p||!p.id||seen.has(p.id))return;seen.add(p.id);const q=Object.assign({},p);try{ensure(q)}catch(e){}out.push({p:q,src,club,pt:Math.max(q.pt??q.s,q.s)})};
  Object.values(clubs).forEach(c=>(c.players||[]).forEach(p=>add(p,'club',c)));
  Object.values(auctions).filter(a=>a&&a.st==='open'&&a.p).forEach(a=>add(a.p,'auc',null));
  (pool||[]).forEach(p=>add(p,'pool',null));
  (STARQ||[]).forEach(p=>add(p,'star',null));
  return out}
const SPD2={DEF:['IV','LV','RV'],MID:['DM','ZM','OM','LM','RM'],FWD:['LA','RA','MS','HS']};
function splFilter(){
  const q=splNorm(PSF.q),smin=splNum(PSF.smin),smax=splNum(PSF.smax),amin=splNum(PSF.amin),amax=splNum(PSF.amax),vmin=splNum(PSF.vmin),vmax=splNum(PSF.vmax),pmin=splNum(PSF.pmin);
  let L=splAll().filter(x=>{const p=x.p;
    if(q&&!splNorm(p.n).includes(q))return false;
    if(PSF.pos!=='ALL'&&!hasPositionGroup(p,PSF.pos))return false;
    if(PSF.dp&&!hasRole(p,PSF.dp))return false;
    if(PSF.src==='free'&&x.src==='club')return false;
    if(PSF.src==='club'&&x.src!=='club')return false;if(PSF.src==='mkt'&&!x.p.ls)return false;
    if(smin!==null&&p.s<smin)return false;if(smax!==null&&p.s>smax)return false;
    if(amin!==null&&p.a<amin)return false;if(amax!==null&&p.a>amax)return false;
    if(vmin!==null&&p.v<vmin*1e6)return false;if(vmax!==null&&p.v>vmax*1e6)return false;
    if(pmin!==null&&x.pt<pmin)return false;return true});
  const S_={s:(a,b)=>b.p.s-a.p.s,v:(a,b)=>b.p.v-a.p.v,a:(a,b)=>a.p.a-b.p.a||b.p.s-a.p.s,pt:(a,b)=>b.pt-a.pt||b.p.s-a.p.s,n:(a,b)=>a.p.n.localeCompare(b.p.n)};
  return L.sort(S_[PSF.sort]||S_.s)}
const splView=()=>lsG('ws_hud_spl','grid')==='list'?'list':'grid';
const splSetView=v=>{lsS('ws_hud_spl',v==='list'?'list':'grid');render()};
function splRes(){
  const L=splFilter(),sh=L.slice(0,PSF.n);
  const where=x=>x.src==='club'?esc(x.club.name)+(x.p.ls?' · 📣 auf dem Markt':''):x.src==='auc'?'In Auktion':x.src==='star'?'Star, wartet auf Auktion':'Vereinslos';
  const grid=splView()==='grid',rows=sh.map(x=>grid?hcPlayerTile(x.p,where(x)+' · Pot. '+x.pt):prow(x.p,'',where(x)+' · Pot. '+x.pt)).join('');
  return`<div class="mut" style="margin:6px 0">${L.length} Treffer${L.length>sh.length?', die ersten '+sh.length:''}</div><div class="${grid?'hc-player-grid':'card lst'}">${rows||'<div class="mut" style="padding:14px 0">Kein Spieler passt zu diesen Filtern.</div>'}</div>${L.length>sh.length?'<button style="width:100%;margin-top:8px" onclick="splMore()">Mehr anzeigen</button>':''}`}
const splAdvancedCount=()=>['smin','smax','amin','amax','vmin','vmax','pmin'].filter(k=>PSF[k]!=='').length;
const splDraw=()=>{const e=document.getElementById('splRes');if(e)e.innerHTML=splRes();const label=document.querySelector('details[ontoggle*="hud-player-filters"] summary .mut');if(label)label.textContent=splAdvancedCount()+' aktiv'};
const splSet=(k,v)=>{PSF[k]=v;PSF.n=30;splDraw()},splMore=()=>{PSF.n+=30;splDraw()};
const splPos=v=>{PSF.pos=v;PSF.dp='';PSF.n=30;render()},splDp=v=>{PSF.dp=PSF.dp===v?'':v;PSF.n=30;render()},splSrc=v=>{PSF.src=v;PSF.n=30;render()},splSort=v=>{PSF.sort=v;PSF.n=30;render()};
const splReset=()=>{PSF={q:'',pos:'ALL',dp:'',src:'all',smin:'',smax:'',amin:'',amax:'',vmin:'',vmax:'',pmin:'',sort:'s',n:30};render()};
function searchHTML(){
  const inp=(k,ph)=>`<input inputmode="decimal" placeholder="${ph}" value="${esc(PSF[k])}" oninput="splSet('${k}',this.value)" style="width:100%;box-sizing:border-box;min-width:0">`;
  const rng=(t,a,b,pa,pb)=>`<div class="rngr"><span class="mut">${t}</span>${inp(a,pa)}${inp(b,pb)}</div>`;
  const chips=(arr,cur,fn)=>`<div class="cats" style="margin-top:8px">${arr.map(([k,t])=>`<button class="${k===cur?'on':''}" onclick="${fn}('${k}')">${t}</button>`).join('')}</div>`;
  return`<aside class="hc-search-sidebar"><div class="card"><b>🔎 Spielersuche</b><input type="search" placeholder="Name suchen" value="${esc(PSF.q)}" oninput="splSet('q',this.value)" style="width:100%;box-sizing:border-box;margin-top:8px">`
   +chips([['ALL','Alle'],['GK','TW'],['DEF','ABW'],['MID','MF'],['FWD','ST']],PSF.pos,'splPos')
   +(SPD2[PSF.pos]?chips([['','Alle']].concat(SPD2[PSF.pos].map(k=>[k,PD[k]])),PSF.dp,'splDp')+'<div class="mut" style="font-size:11px;margin-top:3px">Nebenpositionen werden bei der Suche berücksichtigt.</div>':'')
   +chips([['all','Überall'],['free','Vereinslos, Auktion'],['mkt','Auf dem Markt'],['club','In Vereinen']],PSF.src,'splSrc')
   +`<div class="hud-search-sort"><div class="hud-view-toggle"><button class="${splView()==='list'?'on':''}" onclick="splSetView('list')">Liste</button><button class="${splView()==='grid'?'on':''}" onclick="splSetView('grid')">Karten</button></div><label>Sortieren nach <select aria-label="Sortieren nach" onchange="splSort(this.value)">${[['s','Stärke'],['v','Marktwert'],['a','Alter'],['pt','Potenzial'],['n','Name']].map(([k,t])=>`<option value="${k}" ${PSF.sort===k?'selected':''}>${t}</option>`).join('')}</select></label><button onclick="splReset()">Zurücksetzen</button></div></div>`
   +acc('hud-player-filters','Weitere Filter',rng('Stärke','smin','smax','von','bis')+rng('Alter','amin','amax','von','bis')+rng('Wert (Mio. €)','vmin','vmax','von','bis')
      +`<div style="margin-top:8px"><div class="mut" style="font-size:12px;margin-bottom:3px">Potenzial mindestens</div>${inp('pmin','z. B. 85')}</div>`,splAdvancedCount()+' aktiv')
   +`</aside><div id="splRes">${splRes()}</div>`}
