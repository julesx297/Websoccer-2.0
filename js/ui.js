/* Navigation is local UI state, never part of a game save.
   Explicit primary navigation starts a new trail; drill-downs and cross-links
   remember the exact page and its UI context. Back consumes that trail. */
let hcNavTrail=[],hcNavRoute=null,hcNavMode=null;
const hcRoute=()=>tab==='mgr'?'mgr:'+mgT:tab;
function hcNavSync(mode){
  const k=hcRoute();
  if(hcNavMode!==mode||hcNavRoute!==k){hcNavTrail=[];hcNavRoute=k;hcNavMode=mode}
}
function hcNavSnapshot(){
  const k=hcRoute(),x={k,y:window.scrollY||0};
  if(k==='admin'){x.admin=[ADMV,ADMA]}
  if(k.startsWith('mgr:')){x.tile=TV['mg'+mgT]??null}
  if(k==='mgr:spdetail')x.sponsor=[SPDETAIL,SP_LIMIT,SP_SORT];
  if(k==='squad')x.lineup=[FM,sel,pkAll];
  if(k==='matches'||k==='table')x.league=[LV,mdSel,TBM];
  return x;
}
function hcNavApply(k,x,options={}){
  document.activeElement?.blur?.();
  const p=String(k).split(':');tab=p[0];if(p.length>1)mgT=p[1];
  if(tab==='mgr')TV['mg'+mgT]=x?x.tile:null;
  if(tab==='admin'){[ADMV,ADMA]=x?.admin||[null,null]}
  if(x?.sponsor)[SPDETAIL,SP_LIMIT,SP_SORT]=x.sponsor;
  if(tab==='squad'){[FM,sel,pkAll]=x?.lineup||[!!options.friendly,'',false]}
  if(x?.league)[LV,mdSel,TBM]=x.league;
  hcNavRoute=hcRoute();
  render();window.scrollTo(0,x?.y||0);
  if(x?.dialog){const d=x.dialog;DK=d.view.k;DKID=d.view.id;DKRESUME=d.view.resume;dlg(d.view.h);DSTK=d.stack;hcDialogRestore(document.querySelector('#dlg .sheet'),d.view)}
}
function go(t,options={}){
  const k=hcRoute(),next=String(t)==='mgr'?'mgr:'+mgT:String(t);
  if(options.root){hcNavTrail=[]}
  else if(next!==k){
    const x=hcNavSnapshot();
    if(options.dialog){const cur=document.getElementById('dlg'),sh=cur?.querySelector('.sheet');if(sh){x.dialog={view:hcDialogSnapshot(cur,sh),stack:DSTK.slice()};closeD()}}
    hcNavTrail.push(x);
    if(hcNavTrail.length>32)hcNavTrail.shift();
  }
  if(next===k&&!options.root){
    if(options.friendly&&tab==='squad'){FM=true;sel=''}
    render();return;
  }
  hcNavApply(next,null,options);
}
const goRoot=t=>{closeD();go(t,{root:true})};
function hcNavPrevious(k){
  if(k==='admin'&&ADMV!==null)return {k,label:ADMA?ADG.find(g=>g[0]===ADMV)?.[2]||'Admin':'Admin',inner:'admin'};
  if(k.startsWith('mgr:')&&TV['mg'+mgT]!=null)return {k,label:k==='mgr:fin'?'Finanzen':'Übersicht',inner:'tile'};
  const x=hcNavTrail.at(-1),parent=cleanParent(k);
  return x||((hcNavMode==='manager'&&parent!==k)?{k:parent}:null);
}
function hcBack(){
  if(document.getElementById('dlg')){backD();return true}
  const k=hcRoute(),x=hcNavPrevious(k);
  if(!x)return false;
  if(x.inner==='admin'){if(ADMA!==null)admOpen(ADMV);else admBack();return true}
  if(x.inner==='tile'){tvBack('mg'+mgT);return true}
  if(hcNavTrail.length)hcNavTrail.pop();
  hcNavApply(x.k,x);return true;
}
const mdGo=d=>{mdSel=cl((hcScheduleDay())+d,1,NMD);render()};
async function guard(fn){try{await fn()}catch(e){toast(e.message||'Fehler')}}
let cf=null;
const cfPrev=()=>{const e=$('#cpv');if(e)e.innerHTML=crest(cf.id,96)};
const cfReset=()=>{Object.assign(cf,{tx:0,ty:0,ts:100,ex:0,ey:0,es:100});render()};
const cfSet=(k,v)=>{cf[k]=v;try{document.activeElement.blur()}catch(e){}render()};
const claimClub=()=>guard(async()=>{
  if(mine())throw new Error('Du hast schon einen Verein');
  const enteredName=(cf?.m||'').trim(),id=cf?.id;
  if(!id)throw new Error('Bitte einen Verein auswählen');
  await withLobbyLock(async renew=>{
    const st=(await db.doc('draft/state').get()).data(),fresh=await freshLobbyClubs();
    if(st?.status==='resetting')throw new Error('Die neue Runde wird vorbereitet. Bitte kurz warten.');
    if(st&&st.status==='running')throw new Error('Der Draft läuft bereits. Die Vereinswahl ist geschlossen.');
    const mgr=draftLobbyName(st,me)||enteredName;if(mgr.length<2||mgr.length>20)throw new Error('Bitte einen Manager-Namen mit 2 bis 20 Zeichen eingeben');
    if(IDS.some(k=>fresh[k]&&fresh[k].owner===me))throw new Error('Du hast schon einen Verein');
    const free=freeClaimIds(fresh,st);
    if(!free.length)throw new Error('Alle 16 Managerplätze sind vergeben.');
    if(!free.includes(id))throw new Error('Dieser Verein ist inzwischen vergeben. Bitte wähle einen anderen.');
    await renew();
    await db.doc('clubs/'+id).update({owner:me,mgr,name:(RCL[id]||[fresh[id].name])[0]});
    cf=null;tab=st&&st.status==='lobby'?'draft':'squad';
  });
});
const toggleBench=pid=>guard(async()=>{const cur=await luBase();const sx=new Set(effLineup(cur).filter(x=>x.p).map(x=>x.p.id));let b=(cur.bench||[]).filter(id=>mine().players.some(p=>p.id===id)&&!sx.has(id));if(b.includes(pid))b=b.filter(x=>x!==pid);else{if(b.length>=5)throw new Error('Die Bank hat nur 5 Plätze');b=b.concat(pid)}await luUpd({bench:b})});
const setStyle=v=>guard(()=>luUpd({style:v}));
const benchCard=(c,ids)=>{const b=(c.bench||[]).filter(id=>c.players.some(p=>p.id===id&&!ids.has(p.id))),O={GK:0,DEF:1,MID:2,FWD:3},rest=c.players.filter(p=>!ids.has(p.id)).sort((x,y)=>O[x.p]-O[y.p]||y.s-x.s);
  const SS=`<div class="card"><div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:8px"><b>Spielstil</b><span class="row" style="gap:6px;flex-wrap:nowrap">${[['O','Offensiv'],['B','Ausgewogen'],['D','Defensiv']].map(([k,l])=>`<button class="${(c.style||'B')===k?'on':''}" onclick="setStyle('${k}')">${l}</button>`).join('')}</span></div></div>`;
  const rw=p=>{const on=b.includes(p.id);return`<div class="bq ${on?'on':''}" data-dp="${p.id}" onclick="showP('${p.id}')"><span class="bqp">${PB(p)}</span><span class="bqn">${esc(p.n)}${stIcon(p)}</span><span class="bqa mut">${p.a} J.</span>${sb(p.s)}<button class="${on?'on':''}" onclick="event.stopPropagation();toggleBench('${p.id}')">${on?'Bank ✓':'Bank'}</button></div>`};
  const bl=rest.filter(p=>b.includes(p.id)),ot=rest.filter(p=>!b.includes(p.id));
  const BB=`<div class="card bqc"><div class="row" style="justify-content:space-between;margin-bottom:2px"><b>Bank ${b.length}/5</b><span class="mut" style="font-size:12px">Halten und ziehen zum Einwechseln in die Elf</span></div>${bl.map(rw).join('')||'<div class="mut" style="padding:6px 0">Noch niemand auf der Bank. Tippe bei einem Spieler auf „Bank“.</div>'}<div class="bqh">Restlicher Kader (${ot.length})</div>${ot.map(rw).join('')}</div>`;
  return BB+SS};
const setForm=f=>guard(()=>luUpd({formation:f,rl:{}}));
const setRole=(k,r)=>guard(async()=>{const c=vc(mine()),sl=slotsOf(c).find(x=>x.key===k);if(!sl||!sl.opts.includes(r))throw new Error('Diese Position ist hier nicht verfügbar');const rl=Object.assign({},c.rl||{});rl[k]=r;await luUpd({rl})});
const buy=id=>guard(async()=>{
  const c=mine(),ref=db.doc('clubs/'+c.id),cur=(await ref.get()).data(),pr=db.doc('market/pool'),list=(await pr.get()).data().list,p=list.find(x=>x.id===id);
  if(!p)throw new Error('Spieler nicht mehr verfügbar');if(cur.budget<p.v)throw new Error('Nicht genug Budget');if(clubRosterCount(cur)>= 24)throw new Error('Kader voll (max. 24)');
  thAdd(p,'Vereinslos',cur.name||c.name,p.v);await ref.update({budget:cur.budget-p.v,players:[...cur.players,{...p,ct:3}]});await pr.set({list:list.filter(x=>x.id!==id)})});
const listP=id=>guard(async()=>{
  const c=mine(),ref=db.doc('clubs/'+c.id),cur=(await ref.get()).data(),p=cur.players.find(x=>x.id===id),ask=Math.round(Number(($('#la')||{}).value));
  if(!p)throw new Error('Spieler nicht gefunden');if(p.ln)throw new Error('Ausgeliehene Spieler kannst du nicht verkaufen');
  if(!(ask>=Math.round(p.v*.5)))throw new Error('Der Mindestpreis darf nicht unter 50 % des Marktwerts liegen');
  {const e=lossErr(cur.players,p);if(e)throw new Error(e)}
  p.ls={ask,md:S.md,s:S.season};await ref.update({players:cur.players});feed('📣 '+cur.name+' setzt '+p.n+' auf den Transfermarkt (ab '+eur(ask)+').','t');closeD();toast('Auf dem Transfermarkt. Gebote werden nach dem nächsten Spieltag entschieden.')});
const unlistP=id=>guard(async()=>{const c=mine(),ref=db.doc('clubs/'+c.id),cur=(await ref.get()).data(),p=cur.players.find(x=>x.id===id);if(!p)return;delete p.ls;await ref.update({players:cur.players});toast('Vom Markt genommen')});
const sell=id=>guard(async()=>{
  const c=mine(),ref=db.doc('clubs/'+c.id),cur=(await ref.get()).data(),p=cur.players.find(x=>x.id===id);
  if(!p)throw new Error('Spieler nicht gefunden');if(p.ln)throw new Error('Ausgeliehene Spieler kannst du nicht verkaufen');{const e=lossErr(cur.players,p);if(e)throw new Error(e)}
  const pr=db.doc('market/pool'),list=(await pr.get()).data().list;
  lgAdd(cur,'Verkauf '+p.n+' an den Markt',Math.round(p.v*.7));await ref.update({budget:cur.budget+Math.round(p.v*.7),players:cur.players.filter(x=>x.id!==id),led:cur.led});await pr.set({list:[...list,p]})});
const nm=p=>nmId(p.id,p.n);
const nmId=(id,n)=>`<span class="lk" onclick="showP('${id}')">${esc(n)}</span>`;
const cn=id=>`<span class="lk" onclick="event.stopPropagation();showC('${id}')">${crest(id,18)}${esc(clubs[id].name)}</span>`;
function findP(id){for(const c of Object.values(clubs)){const p=c.players.find(x=>x.id===id);if(p)return{p,club:c}}const p=pool.find(x=>x.id===id);if(p)return{p,club:null};for(const k in auctions){if(['open','settling'].includes(auctions[k].st)&&auctions[k].p&&auctions[k].p.id===id)return{p:hcAuctionCurrentPlayer(auctions[k]),club:null,draft:'In der Auktion'}}const sq=(STARQ||[]).find(x=>x.id===id);if(sq)return{p:sq,club:null,draft:'Star, wartet auf Auktion'};for(const k in dsets){const q=dsets[k].find(x=>x.id===id);if(q)return{p:q,club:null,draft:true}}const c=mine(),fl=floanActive(c).find(x=>x.p.id===id);if(fl)return{p:fl.p,club:null,draft:'Förderleihe · '+floanClub(fl).n,prospect:'devloan'};const sp=c?.mg?.scr?.find(x=>x.id===id);if(sp)return{p:sp,club:null,draft:'Scouting-Kandidat',prospect:'scout'};const yp=c?.mg?.yt?.find(x=>x.id===id);if(yp)return{p:yp,club:null,draft:'Jugendakademie',prospect:'youth'};return null}
function closeD(keep){clearInterval(tickT);if(!keep)DSTK=[];const o=document.getElementById('dlg');if(o)o.remove()}
let DSTK=[],DK='',DKID='',DKRESUME=null;
function hcDialogSnapshot(cur,sh){
  return {h:sh.innerHTML,k:cur.dataset.k||'',id:cur.dataset.viewId||'',y:sh.scrollTop,resume:cur._resume||null,
    inputs:[...(sh.querySelectorAll?.('input,textarea,select')||[])].map(e=>[e.value,e.checked])};
}
function hcDialogRestore(sh,pv){
  sh.innerHTML=pv.h;sh.parentNode.dataset.k=pv.k;sh.parentNode.dataset.viewId=pv.id;sh.parentNode._resume=pv.resume;
  (sh.querySelectorAll?.('input,textarea,select')||[]).forEach((e,i)=>{if(pv.inputs?.[i]){if(e.type!=='file')e.value=pv.inputs[i][0];if(e.type==='checkbox'||e.type==='radio')e.checked=pv.inputs[i][1]}});
  hcBindPlayerSwipe(sh);refreshDialogPlayerPhotos();if(pv.resume)pv.resume();sh.scrollTop=pv.y;
}
function backD(){const sh=document.querySelector('#dlg .sheet'),pv=DSTK.pop();if(!pv){closeD();return}clearInterval(tickT);if(!sh){closeD();return}hcDialogRestore(sh,pv)}
function dlg(html){
  const cur=document.getElementById('dlg'),csh=cur&&cur.querySelector('.sheet'),kk=DK,id=DKID,resume=DKRESUME;
  DK='';DKID='';DKRESUME=null;
  const same=kk&&cur?.dataset.k===kk&&cur.dataset.viewId===id;
  if(cur&&csh&&!same&&(kk||cur.dataset.k||csh.innerHTML!==html)){DSTK.push(hcDialogSnapshot(cur,csh));if(DSTK.length>16)DSTK.shift()}
  if(!cur)DSTK=[];
  closeD(1);const d=document.createElement('div');d.id='dlg';d.dataset.k=kk;d.dataset.viewId=id;d._resume=resume;d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;padding:calc(24px + env(safe-area-inset-top,0px)) 0 0;z-index:50';d.onclick=e=>{if(e.target===d)backD()};d.innerHTML=`<div class="card sheet" style="width:100%;max-width:520px;margin:0;max-height:100%;overflow-y:auto;border-radius:22px 22px 0 0;padding-bottom:calc(18px + env(safe-area-inset-bottom,0px))">${html}</div>`;document.body.appendChild(d)
}
const tileS='background:var(--bg);border-radius:8px;padding:8px 4px;text-align:center';
const spark=(a,col)=>{if(a.length<2)return'';const W=300,H=84,lo=Math.min(...a),hi=Math.max(...a),r=(hi-lo)||1,pt=a.map((v,i)=>[4+i/(a.length-1)*(W-8),H-8-(v-lo)/r*(H-16)]),d=pt.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(''),l=pt[pt.length-1];return`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block"><path d="${d}L${l[0].toFixed(1)} ${H}L4 ${H}Z" style="fill:${col};opacity:.15"/><path d="${d}" style="fill:none;stroke:${col};stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round"/><circle cx="${l[0].toFixed(1)}" cy="${l[1].toFixed(1)}" r="4" style="fill:${col}"/></svg>`};
const curve=(a,col,fm)=>{if(!a||a.length<2)return'';const W=320,H=110,L=4,R=4,T=10,B=18,lo=Math.min(...a),hi=Math.max(...a),r=(hi-lo)||1,x=i=>L+i/(a.length-1)*(W-L-R),y=v=>T+(1-(v-lo)/r)*(H-T-B-16),pt=a.map((v,i)=>[x(i),y(v)]),d=pt.map((q,k)=>(k?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1)).join(''),l=pt[pt.length-1],ih=a.indexOf(hi),il=a.indexOf(lo);
  return`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;overflow:visible"><line x1="${L}" x2="${W-R}" y1="${H-B}" y2="${H-B}" style="stroke:var(--line,#444);stroke-width:1"/><path d="${d}L${l[0].toFixed(1)} ${H-B}L${L} ${H-B}Z" style="fill:${col};opacity:.14"/><path d="${d}" style="fill:none;stroke:${col};stroke-width:2.4;stroke-linejoin:round"/><circle cx="${l[0].toFixed(1)}" cy="${l[1].toFixed(1)}" r="3.5" style="fill:${col}"/><text x="${Math.min(W-30,Math.max(30,x(ih)))}" y="${(y(hi)-4).toFixed(1)}" text-anchor="middle" style="font-size:10px;fill:var(--mut)">${fm(hi)}</text>${il!==ih?`<text x="${Math.min(W-30,Math.max(30,x(il)))}" y="${(y(lo)+12).toFixed(1)}" text-anchor="middle" style="font-size:10px;fill:var(--mut)">${fm(lo)}</text>`:''}<text x="${L}" y="${H-3}" style="font-size:10px;fill:var(--mut)">vor ${a.length-1} Spieltagen</text><text x="${W-R}" y="${H-3}" text-anchor="end" style="font-size:10px;fill:var(--mut)">jetzt</text></svg>`};
const thHTML=p=>{const t=(p.th||[]).slice().reverse();if(!t.length)return'';return`<details style="margin-top:12px"><summary style="cursor:pointer;color:var(--mut);font-weight:600">Transferhistorie (${t.length})</summary><div style="margin-top:6px">${t.map(e=>`<div class="match" style="display:block;padding:7px 0"><div class="mut" style="font-size:12px">Saison ${e.s} · Spieltag ${e.m}${e.y==='L'?' · Leihe':e.y==='T'?' · Tausch':''}</div><div>${esc(e.f||'?')} → <b>${esc(e.t||'?')}</b>${e.a?' · '+eur(e.a):''}</div></div>`).join('')}</div></details>`};

const PL={GK:'TW',DEF:'ABW',MID:'MF',FWD:'ST'},PN={GK:'Torwart',DEF:'Abwehr',MID:'Mittelfeld',FWD:'Sturm'},PCOL={GK:'#d9a300',DEF:'#2f7fd1',MID:'#1fa65a',FWD:'#d64545'};
/* XP is pooled at player level since development v2. Never display a made-up
   per-attribute percentage: show real progress to the next upgrade, actual
   increases from the last level-up, and the planned focus for own squad players. */
function hcAttributeProgress(p,pt,isOwn,club,own,prospect=false){
  if(!isOwn)return null;
  const full=p.s>=pt,raw=Number(p.xp),xp=Math.floor(cl(Number.isFinite(raw)?raw:0,0,LVX)),counts={};
  if(Array.isArray(p.lu?.[2]))for(const i of p.lu[2])if(Number.isInteger(i)&&i>=0&&i<anF(p).length)counts[i]=(counts[i]||0)+1;
  let focus=[],name='';
  if(!prospect&&own&&club?.id===own.id){
    const g=trGroupOf(p,club.mg),key=trPlayerFocus(p,club.mg),def=trGroupFocusDef(g,key);
    focus=devFocus(p,key);name=def?.[0]||'';
    // Equal emphasis across all attributes is not a special focus.
    if(focus.length===anF(p).length)focus=[];
  }
  return {full,xp,width:full?100:xp/LVX*100,level:p.lv||1,counts,focus,name};
}
function hcAttributeProgressHTML(d,p){
  if(!d)return '';
  const gains=Object.values(d.counts).reduce((n,v)=>n+v,0);
  return `<div class="hc-pp-training-progress" data-training-progress><div class="hc-pp-training-head"><span>${hcI('trend')} <b>Trainingsfortschritt</b></span><small>Level ${d.level}</small></div><div class="hc-pp-progress"><span>${d.full?'Aktuelles Potenzial erreicht':d.xp+' / '+LVX+' EXP bis zum nächsten Level-Up'}</span><div role="progressbar" aria-label="Gemeinsame Erfahrung" aria-valuemin="0" aria-valuemax="${LVX}" aria-valuenow="${d.full?LVX:d.xp}"><i style="width:${d.width}%"></i></div></div><div class="hc-pp-training-meta"><span>${d.name?'Schwerpunkt: '+esc(d.name):'Gemeinsame EXP für alle Attribute'}</span>${gains?'<span class="hc-pp-training-gain">+'+gains+' Attributpunkte beim letzten Level-Up</span>':''}</div></div>`;
}
function showP0(id,nav=''){
  const f=findP(id);if(!f)return;const{club,draft}=f,p=pvw(f.p),mc=mine(),hv=p.h||[p.v],sv=p.q||[p.s],ch=hv.length>1?(hv[hv.length-1]-hv[0])/hv[0]*100:0,col=PCOL[p.p],show=p.fm!==undefined||p.ft!==undefined,{at,pt}=A(p),fm=fmOf(p),ft=p.ft??100,sg=x=>(x>=0?'+':'−')+Math.abs(x).toFixed(1);
  const big=(v,l)=>`<div class="hc-pp-stat"><b>${v}</b><small>${l}</small></div>`;
  const tile=(l,a,b)=>`<div class="hud-profile-tile" style="${tileS}"><div class="mut" style="font-size:11px">${l}</div><div style="font-size:20px;font-weight:700">${a}</div><div class="mut" style="font-size:11px">Gesamt ${b}</div></div>`;
  const gp=p.gp||0,gl=p.gl||0,as=p.as||0,Gp=p.Gp||0,Gl=p.Gl||0,As=p.As||0;

  const potInfo=hcPotentialInfo(p,club,mc),progress=hcAttributeProgress(p,pt,potInfo.own,club,mc,!!f.prospect||!!draft);
  const attrs=at.map((v,i)=>{const important=awOf(p)[i]>=STAR(p),gain=progress?.counts[i]||0,focus=!!progress?.focus.includes(i);return `<div class="hc-pp-attr${important?' important':''}${focus?' focused':''}${gain?' gained':''}" data-attribute-index="${i}"><div><span>${esc(anF(p)[i])}${important?' ★':''}</span><b>${v}${gain?`<small class="hc-pp-attr-gain" title="Zuwachs beim letzten Level-Up">+${gain}</small>`:''}</b></div><div class="hc-pp-attr-track"><i style="width:${cl(Math.round(v),0,100)}%;background:${important?'#29efd1':tcol(v)}"></i></div>${focus?'<small class="hc-pp-attr-focus" title="Dieses Attribut wird mit dem gewählten Schwerpunkt bevorzugt entwickelt">Trainingsfokus</small>':''}</div>`}).join('');
  const ownSell=!f.prospect&&mc&&club&&club.id===mc.id&&!(D&&D.status==='running');
  let below='',sellB='';
  if(f.prospect==='scout')below=`<div class="mut">${p.tmid?'Echtes Talent · Referenzwert aus Juli 2026.':''} Vertragsangebot für drei Saisons.</div><button class="pri" onclick="mgScoutDlg('${p.id}')">Vertrag anbieten · ${eur(scoutFee(p))}</button>`;
  else if(mc&&!club&&!draft)below=`<div class="mut" style="margin:12px 0 6px">Vereinslos · Angebot an den Spieler (Antwort in 1 bis 3 Stunden, bei mehreren Angeboten gewinnt das höchste)</div><div class="row"><input id="oa" type="number" inputmode="numeric" value="${Math.round(p.v*1.05/1000)*1000}" style="flex:1;margin:0"><button class="pri" onclick="sendOffer('${p.id}','pool')">Angebot senden</button></div>`;
  else if(ownSell){const ask=Math.round(p.v*1.15/1000)*1000,now70=Math.round(p.v*.7);
    sellB=p.ls?`<div style="font-weight:600;margin-top:6px;color:var(--acc)">📣 Auf dem Transfermarkt · Wunschpreis ${eur(p.ls.ask)}</div><div class="mut" style="font-size:11px">Gilt noch bis nach Spieltag ${p.ls.md+1}. Gebote kommen im Tab Angebote bei dir an, du nimmst sie an oder lehnst sie ab.</div><button class="bad" style="margin-top:6px" onclick="unlistP('${p.id}');closeD()">Vom Markt nehmen</button>`
    :`<div class="mut" style="font-size:11px;margin-top:8px">Wunschpreis in €</div><input id="la" type="number" inputmode="numeric" value="${ask}" style="width:100%;box-sizing:border-box;margin:2px 0 6px"><button class="pri" style="width:100%" onclick="listP('${p.id}')">Auf den Transfermarkt setzen</button><div class="mut" style="font-size:11px;margin-top:3px">Computer- und Manager-Vereine können bieten (mehr oder weniger). Du entscheidest selbst über jedes Gebot. Gilt 2 Spieltage.</div><button class="bad" style="margin-top:8px;padding:5px 10px;font-size:12px" onclick="if(confirm('Spieler sofort für ${eur(now70)} verkaufen?')){sell('${p.id}');closeD()}">Sofort verkaufen · ${eur(now70)} (70 %)</button>`}
  else if(mc&&club&&club.id!==mc.id)below=`<div class="mut" style="margin:12px 0 6px">${p.ls?'📣 Auf dem Transfermarkt · Wunschpreis '+eur(p.ls.ask)+(club.owner?' · Der Manager entscheidet über dein Gebot':' · Antwort in 1 bis 3 Stunden')+'<br>':''}Angebot an ${esc(club.name)}${club.owner?'':' (Computerverein: Antwort in 1 bis 3 Stunden)'}</div><div class="row"><input id="oa" type="number" inputmode="numeric" value="${Math.round((p.ls?p.ls.ask:p.v*1.2)/1000)*1000}" oninput="installmentPreview()" style="flex:1;margin:0"><button class="pri" onclick="sendOffer('${p.id}','${club.id}')">Angebot senden</button></div>`+installmentChoice(club,Math.round((p.ls?p.ls.ask:p.v*1.2)/1000)*1000)+tradeHTML(p,club);
  const stl=!avail(p)?`<div style="font-weight:600;margin-top:4px">${p.inj>0?`🤕 ${esc(injTxt(p))} – noch ${p.inj} Spieltag${p.inj>1?'e':''}`:`🟥 Gesperrt – noch ${p.sus} Spieltag${p.sus>1?'e':''}`}</div>`:'';

  const info=(icon,label,value,cls='')=>`<div class="hc-pp-metric ${cls}">${hcI(icon)}<div><small>${label}</small><b>${value}</b></div></div>`;
  const clubHTML=club?`<button class="hc-pp-club" onclick="showC('${club.id}')">${crest(club.id,22)}<span>${esc(club.name)}</span>${hcI('arrow')}</button>`:`<span class="hc-pp-source">${draft?(draft===true?'Im Draft':esc(draft)):'Vereinslos · Transfermarkt'}</span>`;
  const roles=secondaryOf(p),positionText=esc(DPN[dpOf(p)]||PN[p.p]),pts=potInfo.own&&Number.isFinite(p.bp)&&pt>p.bp?`<small class="hc-pp-breakthrough">+${pt-p.bp} Durchbruch</small>`:'';
  const strong=(v,l,cls='')=>cls==='potential'&&!potInfo.own&&!hcObDraft()?`<button class="hc-pp-rating potential hc-ob-quick" onclick="hcObJump()" aria-label="Spielerbeobachtung öffnen"><small>${l}</small><b>${v}</b><small>${potInfo.known?'Bericht':'Scouten'}</small></button>`:`<div class="hc-pp-rating ${cls}"><small>${l}</small><b>${v}</b>${cls==='potential'?pts:''}</div>`;
  const transferActions=sellB||below?`<section class="hc-pp-panel hc-pp-transfer"><div class="hc-detail-section-title">${hcI('transfer')}<b>${ownSell?'Spieler verkaufen':'Transfer'}</b></div>${sellB||below}</section>`:'';
  DK='p';dlg(`<section class="hc-player-profile" data-player-profile="${esc(p.id)}">
    <div class="hc-detail-title"><div><small>SPIELERPROFIL</small></div><button class="hc-brief-close" aria-label="Spielerprofil schließen" onclick="backD()">✕</button></div>
    <div class="hc-pp-hero">
      <div class="hc-pp-person"><div class="hc-pp-portrait">${faceLive(p,142)}<b class="hc-role ${p.p}">${PD[dpOf(p)]||p.p}</b></div><div class="hc-pp-identity"><small>${positionText.toUpperCase()} · ${p.a} JAHRE</small><h2>${esc(p.n)}</h2>${clubHTML}${roles.length?`<div class="hc-pp-other-roles"><small>Nebenpositionen:</small><span>${roles.map(r=>esc(DPN[r])).join(', ')}</span></div>`:''}${stl}</div></div>
      <div class="hc-pp-ratings">${strong(p.s,'Stärke','strength')}${strong(potInfo.label,'Potenzial','potential')}${strong(show?fm:'–','Form')}${strong(show?ft+'%':'–','Fitness')}</div>
    </div>
    ${nav||''}
    <div class="hc-pp-summary">${info('cash','Marktwert im Spiel',eur(p.v),'value')}${info('clock','Gehalt pro Spieltag',wage(p).toLocaleString('de-DE')+' €')}${p.mv?info('chart','Referenzmarktwert',eur(p.mv),'reference'):''}</div>
    ${show?`<div class="hc-pp-effective"><span>Aktuelle Spielstärke</span><b>${ef(p).toFixed(1)}</b><small>Form ${sg((fm-70)*.08)} · Fitness ${sg((ft-80)*.1)}</small></div>`:''}
    <section class="hc-pp-panel hc-pp-attribute-panel"><div class="hc-detail-section-title">${hcI('pitch')}<b>Attribute</b><small>Potenzial ${esc(potInfo.label)}${potInfo.own?ptx(p):''}</small></div>${hcAttributeProgressHTML(progress,p)}<div class="hc-pp-attrs">${attrs}</div><div class="hc-detail-note">★ = wichtig für diese Position${progress?' · + = Zuwachs beim letzten Level-Up. EXP werden gemeinsam gesammelt, nicht je Attribut.':''}</div></section>
    ${hcObProfileHTML(p,club,mc)}
    <section class="hc-pp-panel"><div class="hc-detail-section-title">${hcI('chart')}<b>Saisonstatistik</b><small>Saison ${S.season}</small></div><div class="hc-pp-season-stats">${big(gp,'Spiele')}${big(gl,'Tore')}${big(as,'Vorlagen')}${big(p.nn?(p.nt/p.nn).toFixed(1):'–','Note')}</div><details class="hc-pp-details"><summary>Weitere Statistiken</summary><div class="hc-pp-more-stats">${tile('Minuten',p.mn||0,p.Mn||0)}${tile('Scorer',gl+as,Gl+As)}${tile('Tore/Spiel',gp?(gl/gp).toFixed(2):'–',Gp?(Gl/Gp).toFixed(2):'–')}${tile('Gelb',p.ys||0,p.Ys||0)}${tile('Rot',p.rs||0,p.Rs||0)}${tile('Verletzt',p.ij||0,p.Ij||0)}</div>${(p.nh&&p.nh.length>1)?`<div class="hc-detail-note">Notenverlauf (letzte ${p.nh.length} Einsätze, Ø ${(p.nh.reduce((a,b)=>a+b,0)/p.nh.length).toFixed(1)})</div>${spark(p.nh,'#e09a1a')}`:''}<div class="hc-detail-note">Aktuelle Saison und Gesamtstatistik. Gelbe Karten bis zur nächsten Sperre: ${5-(p.yc||0)}.</div></details></section>
    ${transferActions}

    ${hv.length>1||sv.length>1?`<details class="hc-pp-panel hc-pp-details" open><summary>Entwicklung</summary>${sv.length>1?`<div class="hc-pp-curve-head"><span>Stärke</span><b>${sv[0]} → ${sv[sv.length-1]}${sv[sv.length-1]!==sv[0]?` <span style="color:${sv[sv.length-1]>sv[0]?'var(--acc)':'var(--bad)'}">(${sv[sv.length-1]>sv[0]?'+':''}${sv[sv.length-1]-sv[0]})</span>`:''}</b></div>${curve(sv,'#29efd1',v=>v)}`:''}${hv.length>1?`<div class="hc-pp-curve-head"><span>Marktwert</span><b style="color:${ch>=0?'var(--acc)':'var(--bad)'}">${eur(hv[hv.length-1])} ${ch>=0?'▲':'▼'} ${Math.abs(ch).toFixed(1)} %</b></div>${curve(hv,'#29efd1',eur)}`:''}</details>`:''}
    ${thHTML(p)}
  </section>`);

}
function hcClubDetailTab(key){
  const root=document.querySelector('#dlg .hc-club-detail');if(!root)return;
  for(const panel of root.querySelectorAll('[data-club-panel]'))panel.hidden=panel.dataset.clubPanel!==key;
  for(const b of root.querySelectorAll('[data-club-tab]')){const active=b.dataset.clubTab===key;b.classList.toggle('on',active);b.setAttribute('aria-selected',String(active))}
  refreshDialogPlayerPhotos();
}
function showC(id){
  const c=clubs[id];if(!c)return;
  const L=effLineup(c),T=table(lgOf(id)),t=T.find(x=>x.id===id),avg=Math.round(L.reduce((s,x)=>s+(x.p?pvw(x.p).s:30),0)/11),O={GK:0,DEF:1,MID:2,FWD:3},ids=new Set(L.filter(x=>x.p).map(x=>x.p.id)),sq=c.players.slice().sort((x,y)=>O[x.p]-O[y.p]||y.s-x.s);
  const dot=x=>{
    const p=x.p?pvw(x.p):null,body=`<span class="hc-cd-face">${p?faceLive(p,56):'<span class="hc-cd-empty">–</span>'}${p?`<b>${p.s}</b>`:''}</span><span class="hc-cd-position">${esc(PD[x.role]||PL[x.pos]||'')}</span><span class="hc-cd-player-name">${p?esc(p.n.split(' ').pop()):'Leer'}</span>`;
    return p?`<button class="hc-cd-dot" data-cd-player="${esc(p.id)}" onclick="showP(${esc(JSON.stringify(p.id))})" aria-label="Spielerprofil: ${esc(p.n)}">${body}</button>`:`<div class="hc-cd-dot empty">${body}</div>`;
  };
  const pitch=`<div class="hc-cd-pitch">${['FWD','MID','DEF','GK'].map(ps=>`<div class="hc-cd-line">${L.filter(x=>x.pos===ps).map(dot).join('')}</div>`).join('')}</div>`;
  const roster=sq.map(raw=>{const p=pvw(raw);return `<button class="hc-cd-roster-row" data-cd-player="${esc(p.id)}" onclick="showP(${esc(JSON.stringify(p.id))})" aria-label="Spielerprofil: ${esc(p.n)}"><span class="hc-cd-roster-face">${faceLive(p,54)}</span><span class="hc-cd-roster-person"><b>${esc(p.n)} ${stIcon(p)}</b><span class="hc-cd-roles"><b class="hc-role ${p.p}">${PD[dpOf(p)]||p.p}</b>${secondaryOf(p).map(r=>`<span class="hc-role hc-role-secondary">${PD[r]}</span>`).join('')}<small>${p.a} J.${ids.has(p.id)?' · Startelf':''}</small></span><small>${fmi(p)}</small></span><span class="hc-cd-roster-strength"><b>${p.s}</b><small>STÄRKE</small></span><span class="hc-cd-roster-value"><b>${eur(p.v)}</b><small>WERT</small></span></button>`}).join('');
  const mc=mine(),duel=mc&&mc.id!==id?h2hTxt(mc.id,id):'',form=(c.formation||'442').split('').join('-');
  const metrics=`<div class="hc-cd-season"><div><small>Ø Startelf</small><b>${ids.size?avg:'–'}</b></div><div><small>Bilanz (S/U/N)</small><b>${t?t.s+' / '+t.u+' / '+t.n:'–'}</b></div><div><small>Tore</small><b>${t?t.tp+':'+t.tg:'–'}</b></div></div>${duel?`<div class="hc-cd-duel"><small>Duelle mit dir</small><b>${esc(duel)}</b></div>`:''}`;
  const tabs=[['overview','Übersicht'],['lineup','Aufstellung'],['roster','Kader ('+sq.length+')']].map(([k,l],i)=>`<button role="tab" data-club-tab="${k}" aria-selected="${i===0}" class="${i===0?'on':''}" onclick="hcClubDetailTab('${k}')">${l}</button>`).join('');
  DK='clubDetail';DKID=id;dlg(`<section class="hc-club-detail" data-club-detail="${esc(id)}"><div class="hc-detail-title">${crest(id,34)}<div><small>VEREINSDETAILS</small><b>${esc(c.name)}</b></div><button class="hc-brief-close" aria-label="Vereinsdetails schließen" onclick="backD()">✕</button></div><div class="hc-detail-tabs" role="tablist">${tabs}</div><div data-club-panel="overview">${hcClubBriefHTML(c,true)}${metrics}</div><div data-club-panel="lineup" hidden><div class="hc-cd-lineup-heading"><div><small>FORMATION</small><b>${esc(form)}</b></div><div><small>Ø STARTELF</small><b>${ids.size?avg:'–'}</b></div><div><small>SPIELER</small><b>${ids.size} / 11</b></div></div>${pitch}<p class="hc-detail-note">Tippe einen Spieler an, um sein Profil zu öffnen.</p></div><div data-club-panel="roster" hidden><div class="hc-detail-section-title">${hcI('people')} <b>Kader</b><small>${sq.length} Spieler</small></div><div class="hc-cd-roster">${roster||'<p class="hc-detail-note">Noch keine Spieler im Kader.</p>'}</div></div></section>`);
}
async function poolTransfer(o){const pr=db.doc('market/pool'),list=cp(((await pr.get()).data()||{}).list||[]),i=list.findIndex(x=>x.id===o.pid);if(i<0)return'Der Spieler ist nicht mehr vereinslos';const br=db.doc('clubs/'+o.from),b=(await br.get()).data();if(b.budget<o.amt)return'Käufer hat nicht genug Budget';if(clubRosterCount(b)>= 24)return'Kader des Käufers ist voll';const p=list.splice(i,1)[0];ensure(p);thAdd(p,'Vereinslos',b.name||(clubs[o.from]||{}).name,o.amt);lgAdd(b,'Kauf '+p.n,-o.amt);await br.update({budget:b.budget-o.amt,players:[...b.players,Object.assign({},p,{ct:3})],led:b.led||[]});await pr.set({list});return''}
const thAdd=(p,f,t,a,y)=>{if(!p)return;p.th=(p.th||[]).concat([{s:(typeof S!=='undefined'&&S?S.season:1),m:(typeof S!=='undefined'&&S?S.md:0),f:f||'',t:t||'',a:Math.round(a||0),y:y||''}]).slice(-12)};
async function transfer(o){
  if(o.inst){if(!o.id||o.ty||o.sw||o.to==='pool')return'Ungültiges Ratenangebot';try{return await db.installmentAccept(o.id)}catch(e){return String(e.message||e)}}
  if(o.to==='pool')return poolTransfer(o);
  const sr=db.doc('clubs/'+o.to),br=db.doc('clubs/'+o.from),s=(await sr.get()).data(),b=(await br.get()).data(),p=s.players.find(x=>x.id===o.pid);
  if(!p)return'Der Spieler gehört dem Verein nicht mehr';if(p.ln)return'Ausgeliehene Spieler können nicht verkauft werden';if(b.budget<o.amt)return'Käufer hat nicht genug Budget';
  let sw=null;if(o.sw){sw=b.players.find(x=>x.id===o.sw);if(!sw)return'Der Tauschspieler gehört dem Käufer nicht mehr';if(sw.ln)return'Ein ausgeliehener Spieler kann nicht getauscht werden'}
  if(!sw&&clubRosterCount(b)>= 24)return'Kader des Käufers ist voll';
  {const e=lossErr(s.players,p,sw);if(e)return'Verkäufer: '+e}
  if(sw){const e=lossErr(b.players,sw,p);if(e)return'Käufer: '+e}
  delete p.ls;
  thAdd(p,s.name||(clubs[o.to]||{}).name,b.name||(clubs[o.from]||{}).name,o.amt,o.ty==='loan'?'L':sw?'T':'');if(sw)thAdd(sw,b.name||(clubs[o.from]||{}).name,s.name||(clubs[o.to]||{}).name,0,'T');
  if(o.ty==='loan'){if((p.ct??3)<=1)return'Der Vertrag läuft zum Saisonende aus';const q=Object.assign({},p,{ln:{from:o.to,until:S.season}});
    lgAdd(s,'Leihgebühr '+p.n,o.amt);lgAdd(b,'Leihgebühr '+p.n,-o.amt);await sr.update({budget:s.budget+o.amt,players:s.players.filter(x=>x.id!==o.pid),led:s.led});await br.update({budget:b.budget-o.amt,players:[...b.players,q],led:b.led});return''}
  if(o.amt){lgAdd(s,(sw?'Tausch ':'Verkauf ')+p.n,o.amt);lgAdd(b,(sw?'Tausch ':'Kauf ')+p.n,-o.amt)}
  await sr.update({budget:s.budget+o.amt,players:[...s.players.filter(x=>x.id!==o.pid),...(sw?[sw]:[])],led:s.led||[]});await br.update({budget:b.budget-o.amt,players:[...b.players.filter(x=>!sw||x.id!==sw.id),p],led:b.led||[]});return'';
}
const sendOffer=(pid,to)=>guard(async()=>{
  const c=mine(),amt=Math.round(Number($('#oa').value)),f=findP(pid),pl=to==='pool';
  if(!f||(f.club&&f.club.id===c.id)||(!f.club&&(!pl||f.draft)))throw new Error('Spieler nicht verfügbar');if(!(amt>0))throw new Error('Bitte einen Betrag eingeben');if(clubRosterCount(c)>=24)throw new Error('Kader voll (inklusive Förderleihen)');if(!pl&&$('#oaInst')?.checked){if(amt<60000000)throw new Error('Ratenzahlung ist ab 60 Mio. € möglich');await hcClearFailedInstallments(true);await db.installmentOffer(c.id,to,pid,amt);closeD();toast('Ratenangebot gesendet');return}if(amt>c.budget)throw new Error('Nicht genug Budget');if(clubRosterCount(c)>= 24)throw new Error('Dein Kader ist voll (max. 24)');
  if(offers.some(o=>o.from===c.id&&o.pid===pid&&(o.st==='open'||o.st==='counter')))throw new Error('Du hast schon ein offenes Angebot für diesen Spieler');
  const o={from:c.id,fn:c.name,to,pid,pn:f.p.n,amt,st:'open',ts:Date.now()};
  if(!f.club||!f.club.owner){o.cp=1;o.cpV=2;o.due=cpDue();if(f.p.ls)o.ls=1;await db.collection('offers').add(o);closeD();toast('Angebot gesendet. Antwort in 1 bis 3 Stunden.');return}
  await db.collection('offers').add(o);closeD();toast('Angebot gesendet. Der Manager sieht es im Tab Angebote.')});
const ans=(id,yes)=>guard(async()=>{
  const o=offers.find(x=>x.id===id);if(!o||o.st!=='open')return;const ref=db.doc('offers/'+id);
  if(!yes){if(o.inst)await db.installmentClose(id,true);else await ref.update({st:'rejected'});return}
  const e=await transfer(o);if(e==='BUSY')throw new Error('Spieltag wird gerade simuliert. Bitte erneut versuchen.');if(e){await ref.update({st:'failed',note:e});throw new Error(e)}
  await ref.update({st:'accepted'});feed(tfTxt(o),'t');for(const x of offers.filter(x=>x.pid===o.pid&&x.id!==id&&x.st==='open'))await db.doc('offers/'+x.id).update({st:'rejected'})});
const cancelOffer=id=>guard(()=>offers.some(o=>o.id===id&&o.inst)?db.installmentClose(id,false):db.doc('offers/'+id).update({st:'cancelled'}));
const SLOTS=[[1,20,0],[3,20,0],[6,18,0]];/* Montag 20:00, Mittwoch 20:00, Samstag 18:00, deutsche Zeit */
