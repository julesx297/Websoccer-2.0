const go=t=>{if(String(t).includes(':')){const p=t.split(':');tab=p[0];mgT=p[1]}else tab=t;window.scrollTo(0,0);render()};
const mdGo=d=>{mdSel=cl((mdSel||Math.max(1,S.md-1))+d,1,NMD);render()};
async function guard(fn){try{await fn()}catch(e){toast(e.message||'Fehler')}}
let cf=null;
const cfPrev=()=>{const e=$('#cpv');if(e)e.innerHTML=crestSvg({a:cf.a,b:cf.b,c:cf.c,s:cf.s,p:cf.p,e:cf.e,m:cf.tm,t2:cf.t2,tx:cf.tx,ty:cf.ty,ts:cf.ts,ex:cf.ex,ey:cf.ey,es:cf.es,t:cf.t||(cf.n||'??').slice(0,2).toUpperCase()},96)};
const cfReset=()=>{Object.assign(cf,{tx:0,ty:0,ts:100,ex:0,ey:0,es:100});render()};
const cfSet=(k,v)=>{cf[k]=v;try{document.activeElement.blur()}catch(e){}render()};
const claimClub=()=>guard(async()=>{
  if(D&&D.status==='running')throw new Error('Der Draft läuft schon – alle Plätze sind vergeben');
  if(mine())throw new Error('Du hast schon einen Verein');
  const mgr=(cf.m||'').trim(),name=(cf.n||'').trim().replace(/\s+/g,' '),t=(cf.t||name.slice(0,2).toUpperCase()).trim().replace(/[^A-Za-zÄÖÜäöüß0-9. -]/g,'');
  if(mgr.length<2)throw new Error('Bitte einen Manager-Namen eingeben');
  if(name.length<3)throw new Error('Der Vereinsname braucht mindestens 3 Zeichen');
  if(t.length<2)throw new Error('Die Schrift im Wappen braucht 2–8 Zeichen');
  if(Object.values(clubs).some(c=>c.name.toLowerCase()===name.toLowerCase()))throw new Error('Diesen Vereinsnamen gibt es schon');
  const free=IDS.filter(id=>!clubs[id].owner).sort(()=>Math.random()-.5);if(!free.length)throw new Error('Kein Verein frei');
  for(const id of free){const ref=db.doc('clubs/'+id);if((await ref.get()).data().owner)continue;
    await ref.update({owner:me,mgr,name,cr:{a:cf.a,b:cf.b,c:cf.c,s:cf.s,p:cf.p,e:cf.e,m:cf.tm,t2:cf.t2,tx:cf.tx,ty:cf.ty,ts:cf.ts,ex:cf.ex,ey:cf.ey,es:cf.es,t:t.slice(0,8)}});cf=null;tab='squad';return}
  throw new Error('Kein Verein frei')});
const toggleBench=pid=>guard(async()=>{const cur=await luBase();const sx=new Set(effLineup(cur).filter(x=>x.p).map(x=>x.p.id));let b=(cur.bench||[]).filter(id=>mine().players.some(p=>p.id===id)&&!sx.has(id));if(b.includes(pid))b=b.filter(x=>x!==pid);else{if(b.length>=5)throw new Error('Die Bank hat nur 5 Plätze');b=b.concat(pid)}await luUpd({bench:b})});
const setStyle=v=>guard(()=>luUpd({style:v}));
const benchCard=(c,ids)=>{const b=(c.bench||[]).filter(id=>c.players.some(p=>p.id===id&&!ids.has(p.id))),O={GK:0,DEF:1,MID:2,FWD:3},rest=c.players.filter(p=>!ids.has(p.id)).sort((x,y)=>O[x.p]-O[y.p]||y.s-x.s);return acc('stil','Spielstil',`<div class="row" style="justify-content:space-between"><span class="mut">Ausrichtung</span><span>${[['O','Offensiv'],['B','Ausgewogen'],['D','Defensiv']].map(([k,l])=>`<button class="${(c.style||'B')===k?'on':''}" onclick="setStyle('${k}')">${l}</button>`).join(' ')}</span></div><div class="mut" style="font-size:12px;margin-top:4px">Offensiv: mehr Angriff, aber schwächere Abwehr. Defensiv: umgekehrt.</div>`)+acc('bank','Bank ('+b.length+'/5)',`<div class="mut" style="font-size:12px;margin:0 0 6px">Bis zu 3 Wechsel pro Spiel: müde oder verletzte Spieler werden durch einen Bankspieler auf gleicher Position ersetzt. Ohne Bank gibt es keine Wechsel.</div>${rest.map(p=>prow(p,`<button class="${b.includes(p.id)?'on':''}" onclick="event.stopPropagation();toggleBench('${p.id}')">${b.includes(p.id)?'Auf der Bank':'Auf die Bank'}</button>`)).join('')}</div>`)};
const setForm=f=>guard(()=>luUpd({formation:f,rl:{}}));
const setRole=(k,r)=>guard(async()=>{const c=vc(mine()),rl=Object.assign({},c.rl||{});rl[k]=r;await luUpd({rl})});
const buy=id=>guard(async()=>{
  const c=mine(),ref=db.doc('clubs/'+c.id),cur=(await ref.get()).data(),pr=db.doc('market/pool'),list=(await pr.get()).data().list,p=list.find(x=>x.id===id);
  if(!p)throw new Error('Spieler nicht mehr verfügbar');if(cur.budget<p.v)throw new Error('Nicht genug Budget');if(cur.players.length>=24)throw new Error('Kader voll (max. 24)');
  await ref.update({budget:cur.budget-p.v,players:[...cur.players,{...p,ct:3}]});await pr.set({list:list.filter(x=>x.id!==id)})});
const sell=id=>guard(async()=>{
  const c=mine(),ref=db.doc('clubs/'+c.id),cur=(await ref.get()).data(),p=cur.players.find(x=>x.id===id);
  if(!p)throw new Error('Spieler nicht gefunden');if(p.ln)throw new Error('Ausgeliehene Spieler kannst du nicht verkaufen');{const e=lossErr(cur.players,p);if(e)throw new Error(e)}
  const pr=db.doc('market/pool'),list=(await pr.get()).data().list;
  lgAdd(cur,'Verkauf '+p.n+' an den Markt',Math.round(p.v*.7));await ref.update({budget:cur.budget+Math.round(p.v*.7),players:cur.players.filter(x=>x.id!==id),led:cur.led});await pr.set({list:[...list,p]})});
const nm=p=>nmId(p.id,p.n);
const nmId=(id,n)=>`<span class="lk" onclick="showP('${id}')">${esc(n)}</span>`;
const cn=id=>`<span class="lk" onclick="event.stopPropagation();showC('${id}')">${crest(id,18)}${esc(clubs[id].name)}</span>`;
function findP(id){for(const c of Object.values(clubs)){const p=c.players.find(x=>x.id===id);if(p)return{p,club:c}}const p=pool.find(x=>x.id===id);if(p)return{p,club:null};for(const k in auctions){if(auctions[k].p&&auctions[k].p.id===id)return{p:auctions[k].p,club:null,draft:'In der Auktion'}}const sq=(STARQ||[]).find(x=>x.id===id);if(sq)return{p:sq,club:null,draft:'Star, wartet auf Auktion'};for(const k in dsets){const q=dsets[k].find(x=>x.id===id);if(q)return{p:q,club:null,draft:true}}return null}
function closeD(keep){clearInterval(tickT);if(!keep)DSTK=[];const o=document.getElementById('dlg');if(o)o.remove()}
let DSTK=[],DK='';
function backD(){const sh=document.querySelector('#dlg .sheet'),pv=DSTK.pop();if(!pv){closeD();return}clearInterval(tickT);if(!sh){closeD();return}sh.innerHTML=pv.h;sh.parentNode.dataset.k=pv.k;sh.scrollTop=pv.y}
function dlg(html){const cur=document.getElementById('dlg'),csh=cur&&cur.querySelector('.sheet');if(cur&&csh&&!(DK&&cur.dataset.k===DK)&&csh.innerHTML.slice(0,90)!==html.slice(0,90)){DSTK.push({h:csh.innerHTML,k:cur.dataset.k||'',y:csh.scrollTop});if(DSTK.length>8)DSTK.shift()}if(!cur)DSTK=[];const kk=DK;DK='';closeD(1);const d=document.createElement('div');d.id='dlg';d.dataset.k=kk;d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;padding:calc(24px + env(safe-area-inset-top,0px)) 0 0;z-index:50';d.onclick=e=>{if(e.target===d)backD()};d.innerHTML=`<div class="card sheet" style="width:100%;max-width:520px;margin:0;max-height:100%;overflow-y:auto;border-radius:22px 22px 0 0;padding-bottom:calc(18px + env(safe-area-inset-bottom,0px))">${html}</div>`;document.body.appendChild(d)}
const tileS='background:var(--bg);border-radius:8px;padding:8px 4px;text-align:center';
const spark=(a,col)=>{if(a.length<2)return'';const W=300,H=84,lo=Math.min(...a),hi=Math.max(...a),r=(hi-lo)||1,pt=a.map((v,i)=>[4+i/(a.length-1)*(W-8),H-8-(v-lo)/r*(H-16)]),d=pt.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(''),l=pt[pt.length-1];return`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block"><path d="${d}L${l[0].toFixed(1)} ${H}L4 ${H}Z" style="fill:${col};opacity:.15"/><path d="${d}" style="fill:none;stroke:${col};stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round"/><circle cx="${l[0].toFixed(1)}" cy="${l[1].toFixed(1)}" r="4" style="fill:${col}"/></svg>`};
const PL={GK:'TW',DEF:'ABW',MID:'MF',FWD:'ST'},PN={GK:'Torwart',DEF:'Abwehr',MID:'Mittelfeld',FWD:'Sturm'},PCOL={GK:'#d9a300',DEF:'#2f7fd1',MID:'#1fa65a',FWD:'#d64545'};
function showP0(id){
  const f=findP(id);if(!f)return;const{p,club,draft}=f,mc=mine(),hv=p.h||[p.v],sv=p.q||[p.s],ch=hv.length>1?(hv[hv.length-1]-hv[0])/hv[0]*100:0,col=PCOL[p.p],show=p.fm!==undefined||p.ft!==undefined,{at,pt}=A(p),fm=fmOf(p),ft=p.ft??100,sg=x=>(x>=0?'+':'−')+Math.abs(x).toFixed(1);
  const box=(v,l,c)=>`<div style="border:1px solid var(--line);border-radius:16px;padding:14px 4px;text-align:center"><div style="font-size:26px;font-weight:800;color:${c||'var(--txt)'}">${v}</div><div class="mut" style="font-size:11px;letter-spacing:.8px;text-transform:uppercase">${l}</div></div>`;
  const big=(v,l)=>`<div style="text-align:center"><div style="font-size:22px;font-weight:800">${v}</div><div class="mut" style="font-size:11px;letter-spacing:.8px;text-transform:uppercase">${l}</div></div>`;
  const tile=(l,a,b)=>`<div style="${tileS}"><div class="mut" style="font-size:11px">${l}</div><div style="font-size:20px;font-weight:700">${a}</div><div class="mut" style="font-size:11px">Gesamt ${b}</div></div>`;
  const tier=p.s>=75?'#d4a017':p.s>=65?'var(--acc)':p.s>=55?'#2f7fd1':'var(--txt)';
  const gp=p.gp||0,gl=p.gl||0,as=p.as||0,Gp=p.Gp||0,Gl=p.Gl||0,As=p.As||0;
  const attrs=at.map((v,i)=>`<div><div class="row" style="flex-wrap:nowrap;justify-content:space-between"><span class="mut">${anF(p)[i]}${awOf(p)[i]>=STAR(p)?' ★':''}</span><b>${v}${(p.ax&&p.ax[i]>=1)?`<small style="color:#f5b941;font-weight:600;font-size:10px"> +${Math.round(p.ax[i])}</small>`:''}</b></div><div style="height:5px;border-radius:4px;background:var(--chip);margin-top:5px;overflow:hidden"><div style="height:100%;width:${Math.round((v-25)/74*100)}%;background:var(--acc)"></div></div><div title="Trainings-Fortschritt" style="height:4px;border-radius:3px;background:var(--chip);margin-top:3px;overflow:hidden"><div style="height:100%;width:${(p.ax&&p.ax[i]>0)?Math.max(4,Math.min(100,Math.round(p.ax[i]))):0}%;background:#f5b941"></div></div></div>`).join('');
  const ownSell=mc&&club&&club.id===mc.id&&!(D&&D.status==='running');
  let btn='',below='';
  if(mc&&!club&&!draft)below=`<div class="mut" style="margin:12px 0 6px">Vereinslos · Angebot an den Spieler (Antwort beim nächsten Spieltag, bei mehreren Angeboten gewinnt das höchste)</div><div class="row"><input id="oa" type="number" inputmode="numeric" value="${Math.round(p.v*1.05/1000)*1000}" style="flex:1;margin:0"><button class="pri" onclick="sendOffer('${p.id}','pool')">Angebot senden</button></div>`;
  else if(ownSell)btn=`<button class="bad" onclick="sell('${p.id}');closeD()">Verkaufen</button>`;
  else if(mc&&club&&club.id!==mc.id)below=`<div class="mut" style="margin:12px 0 6px">Angebot an ${esc(club.name)}${club.owner?'':' (Computerverein: Antwort beim nächsten Spieltag)'}</div><div class="row"><input id="oa" type="number" inputmode="numeric" value="${Math.round(p.v*1.2/1000)*1000}" style="flex:1;margin:0"><button class="pri" onclick="sendOffer('${p.id}','${club.id}')">Angebot senden</button></div>`+tradeHTML(p,club);
  const stl=!avail(p)?`<div style="font-weight:600;margin-top:4px">${p.inj>0?`🤕 ${esc(injTxt(p))} – noch ${p.inj} Spieltag${p.inj>1?'e':''}`:`🟥 Gesperrt – noch ${p.sus} Spieltag${p.sus>1?'e':''}`}</div>`:'';
  DK='p';dlg(`<div class="row" style="flex-wrap:nowrap;align-items:flex-start;gap:14px"><div style="width:62px;height:62px;flex:0 0 auto;position:relative;border-radius:50%;box-shadow:0 0 0 3px ${col}">${face(p,62)}<span style="position:absolute;right:-6px;bottom:-4px;background:${col};color:#fff;border-radius:8px;padding:1px 6px;font-size:11px;font-weight:800">${PX(p)}</span></div><div style="flex:1;min-width:0"><div style="font-size:24px;font-weight:800;letter-spacing:-.4px;line-height:1.15">${esc(p.n)}</div><div class="mut">${PN[p.p]} · ${p.a} Jahre</div>${p.mv?`<div class="mut" style="font-size:12px">Marktwert: ${eur(p.mv)}</div>`:''}<div class="mut">${club?`<span class="lk" onclick="showC('${club.id}')">${esc(club.name)}</span>`:(draft?(draft===true?'Im Draft':draft):'Ohne Verein (Transfermarkt)')}</div>${stl}</div><button onclick="backD()" style="padding:2px 10px;background:none;border:0;font-size:22px;color:var(--mut)">✕</button></div>
  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:16px 0 6px">${box(p.s,'Stärke',tier)}${box(show?fm:'–','Form')}${box(show?ft+'%':'–','Fitness')}</div>
  ${show?`<div class="mut" style="font-size:12px;text-align:center;margin-bottom:6px">Aktuelle Spielstärke <b>${ef(p).toFixed(1)}</b> · Form ${sg((fm-70)*.08)} · Fitness ${sg((ft-80)*.1)}</div>`:''}
  ${xpHTML(p)}
  <div class="row" style="justify-content:space-between;margin-top:8px"><b>Attribute</b><span class="mut">Potenzial <b>${pt}</b></span></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px 22px;margin:10px 0 4px">${attrs}</div><div class="mut" style="font-size:12px">★ = wichtig für diese Position · Gelbe Leiste = Trainings-Fortschritt bis zum nächsten Punkt (100 XP)</div>
  <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:14px 0;margin:14px 0">${big(gp,'Spiele')}${big(gl,'Tore')}${big(as,'Vorlagen')}${big(p.nn?(p.nt/p.nn).toFixed(1):'–','Note')}</div>
  <div class="row" style="justify-content:space-between;flex-wrap:nowrap"><div><div style="font-size:24px;font-weight:800;color:#d4a017">${eur(p.v)}</div><div class="mut">${wage(p).toLocaleString('de-DE')} € / Spieltag</div></div>${btn}</div>${below}
  <details style="margin-top:16px"><summary style="cursor:pointer;color:var(--mut);font-weight:600">Mehr Statistiken und Wertverlauf</summary><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0">${tile('Minuten',p.mn||0,p.Mn||0)}${tile('Scorer',gl+as,Gl+As)}${tile('Tore/Spiel',gp?(gl/gp).toFixed(2):'–',Gp?(Gl/Gp).toFixed(2):'–')}${tile('Gelb',p.ys||0,p.Ys||0)}${tile('Rot',p.rs||0,p.Rs||0)}${tile('Verletzt',p.ij||0,p.Ij||0)}</div>${hv.length>1?`<div class="row" style="justify-content:space-between;margin-top:8px"><span class="mut">Marktwert</span><b style="color:${ch>=0?'var(--acc)':'var(--bad)'}">${ch>=0?'▲':'▼'} ${Math.abs(ch).toFixed(1)} %</b></div>${spark(hv,'var(--acc)')}<div class="mut" style="font-size:12px">Höchstwert ${eur(Math.max(...hv))} · Tiefstwert ${eur(Math.min(...hv))}</div>`:'<div class="mut" style="margin:8px 0">Der Verlauf erscheint nach dem ersten Spieltag.</div>'}${sv.length>1?`<div class="mut" style="font-size:12px;margin-top:8px">Stärke-Entwicklung</div>${spark(sv,'#2f7fd1')}`:''}${(p.nh&&p.nh.length>1)?`<div class="mut" style="font-size:12px;margin-top:8px">Notenverlauf (letzte ${p.nh.length} Einsätze, Ø ${(p.nh.reduce((a,b)=>a+b,0)/p.nh.length).toFixed(1)})</div>${spark(p.nh,'#e09a1a')}`:''}<div class="mut" style="font-size:12px;margin-top:8px">Kacheln zeigen die aktuelle Saison. Gelbe Karten bis zur nächsten Sperre: ${5-(p.yc||0)}.</div></details>`);
}
function showC(id){
  const c=clubs[id];if(!c)return;const L=effLineup(c),tb=table(),pos=tb.findIndex(x=>x.id===id)+1,t=tb[pos-1],avg=Math.round(L.reduce((s,x)=>s+(x.p?x.p.s:30),0)/11),tot=c.players.reduce((s,p)=>s+p.v,0),O={GK:0,DEF:1,MID:2,FWD:3};
  const dot=x=>`<div style="text-align:center;width:64px;color:#fff;cursor:pointer" onclick="${x.p?`showP('${x.p.id}')`:''}"><div style="position:relative;width:38px;height:38px;margin:auto;border-radius:50%;background:#555;box-shadow:0 0 0 2px #fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px">${x.p?face(x.p,38)+`<span style="position:absolute;right:-8px;bottom:-4px;background:${tcol(x.p.s)};border:2px solid #fff;border-radius:9px;padding:0 4px;font-size:10px">${x.p.s}</span>`:'?'}</div><div style="font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${x.p?esc(x.p.n.split(' ').pop()):'leer'}</div></div>`;
  const pitch=['FWD','MID','DEF','GK'].map(ps=>`<div style="display:flex;justify-content:space-around;align-items:center;flex:1">${L.filter(x=>x.pos===ps).map(dot).join('')}</div>`).join('');
  const ids=new Set(L.filter(x=>x.p).map(x=>x.p.id)),sq=c.players.slice().sort((x,y)=>O[x.p]-O[y.p]||y.s-x.s);
  dlg(`<div class="row" style="justify-content:space-between;align-items:flex-start"><div><div style="font-size:19px;font-weight:700">${esc(c.name)}</div><div class="mut">Manager: ${c.mgr?esc(c.mgr):'Computer'} · Formation ${c.formation.split('').join('-')}</div></div><button onclick="backD()">✕</button></div>
  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0"><div style="${tileS}"><div class="mut" style="font-size:11px">Platz</div><div style="font-size:20px;font-weight:700">${pos}.</div></div><div style="${tileS}"><div class="mut" style="font-size:11px">Punkte</div><div style="font-size:20px;font-weight:700">${t?t.pts:0}</div></div><div style="${tileS}"><div class="mut" style="font-size:11px">Ø Startelf</div><div style="font-size:20px;font-weight:700">${avg}</div></div><div style="${tileS}"><div class="mut" style="font-size:11px">Bilanz</div><div style="font-size:16px;font-weight:700;padding:2px 0">${t?t.s+'-'+t.u+'-'+t.n:'–'}</div></div><div style="${tileS}"><div class="mut" style="font-size:11px">Tore</div><div style="font-size:16px;font-weight:700;padding:2px 0">${t?t.tp+':'+t.tg:'–'}</div></div><div style="${tileS}"><div class="mut" style="font-size:11px">Kaderwert</div><div style="font-size:14px;font-weight:700;padding:4px 0">${eur(tot)}</div></div></div>
  <div style="background:repeating-linear-gradient(0deg,#1f8a4f 0 40px,#1b7f48 40px 80px);border:1px solid rgba(255,255,255,.22);border-radius:22px;box-shadow:inset 0 0 0 7px rgba(255,255,255,.05);height:320px;display:flex;flex-direction:column;padding:6px 0;margin-bottom:10px">${pitch}</div>
  <div class="lst">${sq.map(p=>prow(p,'',ids.has(p.id)?'Start':'')).join('')}</div><div class="mut" style="font-size:12px;margin-top:6px">Tippe auf einen Spieler für Details oder ein Angebot.</div>`);
}
async function poolTransfer(o){const pr=db.doc('market/pool'),list=cp(((await pr.get()).data()||{}).list||[]),i=list.findIndex(x=>x.id===o.pid);if(i<0)return'Der Spieler ist nicht mehr vereinslos';const br=db.doc('clubs/'+o.from),b=(await br.get()).data();if(b.budget<o.amt)return'Käufer hat nicht genug Budget';if(b.players.length>=24)return'Kader des Käufers ist voll';const p=list.splice(i,1)[0];ensure(p);lgAdd(b,'Kauf '+p.n,-o.amt);await br.update({budget:b.budget-o.amt,players:[...b.players,Object.assign({},p,{ct:3})],led:b.led||[]});await pr.set({list});return''}
async function transfer(o){
  if(o.to==='pool')return poolTransfer(o);
  const sr=db.doc('clubs/'+o.to),br=db.doc('clubs/'+o.from),s=(await sr.get()).data(),b=(await br.get()).data(),p=s.players.find(x=>x.id===o.pid);
  if(!p)return'Der Spieler gehört dem Verein nicht mehr';if(p.ln)return'Ausgeliehene Spieler können nicht verkauft werden';if(b.budget<o.amt)return'Käufer hat nicht genug Budget';
  let sw=null;if(o.sw){sw=b.players.find(x=>x.id===o.sw);if(!sw)return'Der Tauschspieler gehört dem Käufer nicht mehr';if(sw.ln)return'Ein ausgeliehener Spieler kann nicht getauscht werden'}
  if(!sw&&b.players.length>=24)return'Kader des Käufers ist voll';
  {const e=lossErr(s.players,p,sw);if(e)return'Verkäufer: '+e}
  if(sw){const e=lossErr(b.players,sw,p);if(e)return'Käufer: '+e}
  if(o.ty==='loan'){if((p.ct??3)<=1)return'Der Vertrag läuft zum Saisonende aus';const q=Object.assign({},p,{ln:{from:o.to,until:S.season}});
    lgAdd(s,'Leihgebühr '+p.n,o.amt);lgAdd(b,'Leihgebühr '+p.n,-o.amt);await sr.update({budget:s.budget+o.amt,players:s.players.filter(x=>x.id!==o.pid),led:s.led});await br.update({budget:b.budget-o.amt,players:[...b.players,q],led:b.led});return''}
  if(o.amt){lgAdd(s,(sw?'Tausch ':'Verkauf ')+p.n,o.amt);lgAdd(b,(sw?'Tausch ':'Kauf ')+p.n,-o.amt)}
  await sr.update({budget:s.budget+o.amt,players:[...s.players.filter(x=>x.id!==o.pid),...(sw?[sw]:[])],led:s.led||[]});await br.update({budget:b.budget-o.amt,players:[...b.players.filter(x=>!sw||x.id!==sw.id),p],led:b.led||[]});return'';
}
const sendOffer=(pid,to)=>guard(async()=>{
  const c=mine(),amt=Math.round(Number($('#oa').value)),f=findP(pid),pl=to==='pool';
  if(!f||(f.club&&f.club.id===c.id)||(!f.club&&(!pl||f.draft)))throw new Error('Spieler nicht verfügbar');if(!(amt>0))throw new Error('Bitte einen Betrag eingeben');if(amt>c.budget)throw new Error('Nicht genug Budget');if(c.players.length>=24)throw new Error('Dein Kader ist voll (max. 24)');
  if(offers.some(o=>o.from===c.id&&o.pid===pid&&(o.st==='open'||o.st==='counter')))throw new Error('Du hast schon ein offenes Angebot für diesen Spieler');
  const o={from:c.id,fn:c.name,to,pid,pn:f.p.n,amt,st:'open',ts:Date.now()};
  if(!f.club||!f.club.owner){o.cp=1;await db.collection('offers').add(o);closeD();toast('Angebot gesendet. Die Antwort kommt beim nächsten Spieltag.');return}
  await db.collection('offers').add(o);closeD();toast('Angebot gesendet. Der Manager sieht es im Tab Angebote.')});
const ans=(id,yes)=>guard(async()=>{
  const o=offers.find(x=>x.id===id);if(!o||o.st!=='open')return;const ref=db.doc('offers/'+id);
  if(!yes){await ref.update({st:'rejected'});return}
  const e=await transfer(o);if(e){await ref.update({st:'failed',note:e});throw new Error(e)}
  await ref.update({st:'accepted'});feed(tfTxt(o),'t');for(const x of offers.filter(x=>x.pid===o.pid&&x.id!==id&&x.st==='open'))await db.doc('offers/'+x.id).update({st:'rejected'})});
const cancelOffer=id=>guard(()=>db.doc('offers/'+id).update({st:'cancelled'}));
const SLOTS=[[1,20,0],[3,20,0],[6,18,0]];/* Montag 20:00, Mittwoch 20:00, Samstag 18:00, deutsche Zeit */
