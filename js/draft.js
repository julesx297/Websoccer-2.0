function autoPick(club,cands){const cnt={GK:0,DEF:0,MID:0,FWD:0};club.players.forEach(p=>cnt[p.p]++);let best=null,bs=-1;for(const p of cands){if(!allowedPos(club.players,p.p))continue;const sc=p.s+(cnt[p.p]<MIND[p.p]?6:0)+Math.random()*3;if(sc>bs){bs=sc;best=p}}return best}
async function loadCtx(){
  const st=cp((await W(()=>db.doc('draft/state').get())).data());if(!st||st.status!=='running')return null;
  const cs={};(await W(()=>db.collection('clubs').get())).docs.forEach(d=>{cs[d.id]=cp(d.data());cs[d.id].id=d.id});
  const pool0=cp(((await W(()=>db.doc('dsets/all').get())).data()||{}).players||[]),taken=new Set();
  (await W(()=>db.collection('dpicks').get())).docs.forEach(d=>taken.add(d.data().pid));
  return{st,cs,rem:pool0.filter(p=>!taken.has(p.id))}}
function stepPick(x,pid,auto){return(async()=>{
  const{st,cs}=x,n=st.pick,cid=curClub(st),club=cs[cid];
  let p=pid?x.rem.find(z=>z.id===pid):null;
  if(pid&&!p)throw new Error('Der Spieler ist schon weg');
  const offer=offerFor(club,x.rem,cs,st.ring,n);
  if(p&&!offer.some(z=>z.id===p.id))throw new Error('Dieser Spieler steht in diesem Pick nicht zur Auswahl');
  if(!p)p=autoPickS(club,offer,cs,st.ring,true);
  if(!p)p=x.rem.slice().sort((a,b)=>b.s-a.s)[0];
  if(!p)throw new Error('Kein Spieler mehr im Pool');
  if(!club.players.some(z=>z.id===p.id))club.players.push(p);
  await W(()=>db.doc('clubs/'+cid).update({players:club.players}));
  await W(()=>db.doc('dpicks/k'+String(n).padStart(3,'0')).set({n,club:cid,pid:p.id,auto:!!auto,ts:Date.now()}));
  x.rem=x.rem.filter(z=>z.id!==p.id);st.pick=n+1;
  if(st.pick>=st.total){await finishDraft(x.rem);st.status='done';return false}
  st.deadline=Date.now()+st.pickMs;await W(()=>db.doc('draft/state').update({pick:st.pick,deadline:st.deadline}));return true})()}
const curClub=st=>{const r=Math.floor(st.pick/12),i=st.pick%12;return st.ring[r%2?11-i:i]};
const cntOf=pl=>{const c={GK:0,DEF:0,MID:0,FWD:0};pl.forEach(p=>c[p.p]++);return c};
function canPick(club,p,rem,cs,ring){
  if(!allowedPos(club.players,p.p))return false;
  const sup={GK:0,DEF:0,MID:0,FWD:0},need={GK:0,DEF:0,MID:0,FWD:0};rem.forEach(z=>{if(z.id!==p.id)sup[z.p]++});
  ring.forEach(id=>{const c=cntOf(cs[id].players);if(id===club.id)c[p.p]++;for(const k in MIND)need[k]+=Math.max(0,MIND[k]-c[k])});
  return Object.keys(MIND).every(k=>sup[k]>=need[k])}
const OFFER=15;
function offerFor(club,rem,cs,ring,n){
  const el=rem.filter(p=>canPick(club,p,rem,cs,ring)).sort((a,b)=>a.id<b.id?-1:1);if(el.length<=OFFER)return el;
  const r=rng('o'+n),sh=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a},out=[],left=[];
  for(const k of['GK','DEF','MID','FWD']){const g=sh(el.filter(p=>p.p===k));out.push(...g.slice(0,2));left.push(...g.slice(2))}
  out.push(...sh(left).slice(0,OFFER-out.length));return out.slice(0,OFFER)}
function autoPickS(club,offer,cs,ring){const c=cntOf(club.players);let best=null,bs=-1;for(const p of offer){const sc=p.s+(c[p.p]<MIND[p.p]?6:0)+Math.random()*3;if(sc>bs){bs=sc;best=p}}return best}
function maybeDraft(){
  if((drafting&&Date.now()-draftT<20000)||!D||D.status!=='running'||!ready.c||D.pick===undefined)return;
  const cid=curClub(D),c=clubs[cid];if(!c)return;
  if(!c.owner||Date.now()>=D.deadline)runDraft();
}
const cp=o=>o===undefined?o:JSON.parse(JSON.stringify(o));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function W(fn){for(let k=0;k<5;k++){try{return await fn()}catch(e){if(k===4||!/resource_exhausted|unavailable/.test((e&&e.code)||''))throw e;await sleep(600*(k+1))}}}
const retryDraft=()=>{draftErr='';render();runDraft()};
async function runDraft(){
  if(drafting&&Date.now()-draftT<20000)return;drafting=true;draftT=Date.now();
  try{
    const lk=await W(()=>db.doc('game/dlock').acquire({holder:me,ttlMs:15000}));if(!lk.acquired)return;
    const x=await loadCtx();if(!x)return;draftErr='';
    for(let g=0;g<60&&x.st.status==='running';g++){
      const c=x.cs[curClub(x.st)];if(c.owner&&Date.now()<x.st.deadline)break;
      if(!c.owner){await sleep(2600);draftT=Date.now()}
      await W(()=>db.doc('game/dlock').acquire({holder:me,ttlMs:15000}));
      if(!(await stepPick(x,null,true)))break;
      draftT=Date.now();
    }
  }catch(e){console.error(e);draftErr=((e&&e.code)||'Fehler')+': '+((e&&e.message)||e);try{await db.doc('draft/error').set({msg:draftErr,ts:Date.now()})}catch(_){}toast('Draft: '+draftErr);render()}finally{drafting=false}
}
async function finishDraft(rem){
  const list=rem.slice();
  try{cp(((await db.doc('market/reserve').get()).data()||{}).list||[]).forEach(p=>list.push(p))}catch(e){}
  await W(()=>db.doc('market/pool').set({list}));
  await W(()=>db.doc('game/state').set({season:1,md:1,nextSim:nextKO(Date.now()+12*3600000),interval:60}));
  await W(()=>db.doc('draft/state').update({status:'done'}));
}
let dMin=2,dSel=null,dpf='ALL',dLim=30;
const startDraft=()=>guard(async()=>{
  dConfirm=false;
  const cur=(await db.doc('draft/state').get()).data();if(!cur||cur.status!=='lobby')throw new Error('Der Draft ist nicht startbereit');
  const ring=IDS.slice().sort(()=>Math.random()-.5);
  const all=mkReal(),stars=all.filter(p=>p.s>80).sort((x,y)=>y.s-x.s),bord=all.filter(p=>p.s>75&&p.s<=80).sort(()=>Math.random()-.5),exc=bord.slice(0,5),reserve=bord.slice(5),dp=[];
  for(const[pos,n]of[['GK',30],['DEF',62],['MID',62],['FWD',46]]){
    const c=all.filter(p=>p.p===pos&&(p.s<=75)).concat(exc.filter(p=>p.p===pos)).sort((x,y)=>y.s-x.s);
    while(c.length<n)c.push(newP(pos,52,18,34));
    dp.push(...c.slice(0,n));reserve.push(...c.slice(n).filter(p=>p.mv))}
  await db.doc('dsets/all').set({players:dp});
  await db.doc('game/stars').set({list:stars});await db.doc('market/reserve').set({list:reserve});
  const ms=dMin*60000;
  await db.doc('draft/state').set({status:'running',mode:'snake',pick:0,total:12*NR,rounds:NR,ring,pickMs:ms,deadline:Date.now()+ms});
  toast('Der Snake-Draft läuft!')});
const pickP=pid=>{if(dSel!==pid){dSel=pid;render();return}
  guard(async()=>{const c=mine();if(!c||!D||D.status!=='running'||curClub(D)!==c.id)throw new Error('Du bist gerade nicht dran');
    let ok=false;for(let k=0;k<8&&!ok;k++){const lk=await W(()=>db.doc('game/dlock').acquire({holder:me,ttlMs:15000}));if(lk.acquired)ok=true;else await sleep(1000)}
    if(!ok)throw new Error('Gerade läuft eine andere Auswertung, bitte gleich nochmal tippen');
    const x=await loadCtx();if(!x)return;if(curClub(x.st)!==c.id)throw new Error('Du bist gerade nicht dran');
    await stepPick(x,pid,false);dSel=null;toast('Gewählt!');setTimeout(maybeDraft,300)})};
function draftHTML(c){
  const st=D?D.status:'off',pm=D&&D.pickMs?Math.round(D.pickMs/60000):dMin;
  const rules=`<div class="mut" style="font-size:13px">Snake-Draft: ${NR} Runden, die Reihenfolge dreht sich jede Runde um (1→12, dann 12→1). Wer am Ende einer Runde dran ist, wählt auch als Erster der nächsten. Alle Spieler liegen in einem gemeinsamen Pool (200 Spieler). Bei jedem Pick bekommt der Manager aber nur eine zufällige Auswahl von 15 Spielern daraus zur Wahl.</div>`;
  if(st==='lobby'){
    const humans=IDS.filter(id=>clubs[id].owner).length;
    return`<div class="card"><h3 style="margin-top:0">Draft-Lobby</h3>${rules}<p>Alle Kader sind leer. ${humans} Manager sind dabei, die übrigen Vereine draften automatisch.</p><div class="row" style="margin-bottom:8px"><span class="mut">Zeit pro Pick</span><select id="dm" onchange="dMin=+this.value">${[[1,'1 Minute'],[2,'2 Minuten'],[5,'5 Minuten'],[30,'30 Minuten'],[120,'2 Stunden']].map(([v,l])=>`<option value="${v}" ${v===dMin?'selected':''}>${l}</option>`).join('')}</select></div>${c?(dConfirm?`<div class="row"><button class="pri" onclick="startDraft()">Ja, jetzt für alle starten</button><button onclick="dConfirm=false;render()">Abbrechen</button></div>`:`<button class="pri" onclick="dConfirm=true;render()">Draft starten</button>`):'<div class="mut">Übernimm zuerst einen Verein im Tab „Verein wählen“.</div>'}</div><div class="card">${IDS.map(id=>`<div class="match"><span>${esc(clubs[id].name)}</span><span class="mut">${clubs[id].owner?esc(clubs[id].mgr||'Manager'):'Computer'}</span></div>`).join('')}</div>`}
  if(st!=='running'||D.pick===undefined)return'<div class="card">Kein Draft aktiv.</div>';
  const n=D.pick,rd=Math.floor(n/12)+1,cur=curClub(D),cc=clubs[cur],taken={};Object.values(dpicks).forEach(x=>{taken[x.n]=x});
  const tk=new Set(Object.values(dpicks).map(x=>x.pid)),rem=(dsets.all||[]).filter(p=>!tk.has(p.id)),byId={};(dsets.all||[]).forEach(p=>{byId[p.id]=p});
  const lastQ=Object.values(dpicks).sort((a,b)=>b.n-a.n)[0],lp=lastQ&&byId[lastQ.pid],el=lastQ?Date.now()-lastQ.ts:1e9,anim=lastQ&&el>-2500&&el<2200?`animation:pkIn 1.1s ease-out both;animation-delay:-${Math.max(0,el)}ms`:'';
  const banner=lp?`<div class="card" style="${anim};border-color:var(--acc);display:flex;gap:12px;align-items:center"><div style="font-size:28px">${lastQ.auto?'🤖':'✅'}</div><div style="flex:1;min-width:0"><div class="mut" style="font-size:12px">Pick ${lastQ.n+1} · ${cn(lastQ.club)} wählt</div><div style="font-size:19px;font-weight:800;line-height:1.2" onclick="showP('${lp.id}')">${esc(lp.n)}</div><div class="mut">${PX(lp)} · ${lp.a} J. · ${esc(lp.rc||'')}</div></div><div style="font-size:26px;font-weight:800">${sb(lp.s)}</div></div>`:'';
  const mineNow=c&&cur===c.id;let nxt=-1;if(c)for(let k=n+1;k<D.total;k++){const r=Math.floor(k/12),i=k%12;if(D.ring[r%2?11-i:i]===c.id){nxt=k-n;break}}
  const head=`<div class="card" style="${mineNow?'border-color:var(--acc);box-shadow:0 0 0 2px var(--acc) inset':''}"><div class="row" style="justify-content:space-between"><b>Pick ${n+1} von ${D.total} · Runde ${rd}/${NR}</b><span class="chip">⏱ <span id="dcd">${cdh(D.deadline-Date.now())}</span></span></div><div style="margin-top:8px;font-size:18px;font-weight:800">${mineNow?'🎯 Du bist dran!':(cc.owner?cn(cur)+' <span class="mut" style="font-weight:500">('+esc(cc.mgr||'Manager')+') ist dran</span>':esc(cc.name)+' <span class="mut" style="font-weight:500">(Computer)</span>')}</div>${c&&!mineNow?`<div class="mut" style="margin-top:4px">${nxt>0?'Du bist in '+nxt+' Pick'+(nxt>1?'s':'')+' dran':'Du hast keinen Pick mehr'}</div>`:''}${draftErr?`<div style="color:var(--bad);margin-top:6px">${esc(draftErr)} <button onclick="draftErr='';maybeDraft();render()">Erneut</button></div>`:''}</div>`;
  const rows=[];for(let k=(rd-1)*12;k<rd*12;k++){const r=rd-1,i=k%12,id=D.ring[r%2?11-i:i],q=taken[k],p=q&&byId[q.pid],isC=k===n;
    rows.push(`<div class="match" style="${isC?'background:var(--chip);border-radius:8px;animation:pkPulse 1.2s infinite':''}"><span><span class="mut">${k+1}.</span> ${cn(id)}${clubs[id].owner?` <span class="mut">(${esc(clubs[id].mgr||'')})</span>`:''}</span><span>${p?`<span onclick="showP('${p.id}')" style="cursor:pointer">${esc(p.n)} <span class="mut">${PX(p)}</span> ${sb(p.s)}</span>`:isC?'<b>am Zug …</b>':'<span class="mut">wartet</span>'}</span></div>`)}
  const last=Object.values(dpicks).sort((a,b)=>b.n-a.n).slice(0,5).map(q=>{const p=byId[q.pid];return p?`<div class="match"><span><span class="mut">${q.n+1}.</span> ${cn(q.club)}</span><span onclick="showP('${p.id}')" style="cursor:pointer">${esc(p.n)} <span class="mut">${PX(p)}</span> ${sb(p.s)}</span></div>`:''}).join('');
  let own='';
  if(c){const cnt=cntOf(c.players),cs=clubs,rc={GK:0,DEF:0,MID:0,FWD:0};rem.forEach(p=>rc[p.p]++);
    const offer=mineNow?offerFor(c,rem,cs,D.ring,n).sort((a,b)=>POSO[a.p]-POSO[b.p]||b.s-a.s):[];
    const row=p=>prow(p,`<button class="${dSel===p.id?'on':'pri'}" onclick="event.stopPropagation();pickP('${p.id}')">${dSel===p.id?'Sicher?':'Wählen'}</button>`,'');
    own=`<div class="card"><b>Dein Kader</b> <span class="mut">${c.players.length}/${NR} · TW ${cnt.GK} · ABW ${cnt.DEF} · MF ${cnt.MID} · ST ${cnt.FWD}</span><div class="mut" style="font-size:13px;margin-top:4px">Noch im Pool: ${rem.length} Spieler (TW ${rc.GK} · ABW ${rc.DEF} · MF ${rc.MID} · ST ${rc.FWD})</div></div>`+(mineNow?`<div class="card"><b>Deine Auswahl für diesen Pick</b><div class="mut" style="font-size:13px;margin:4px 0 8px">${offer.length} Spieler stehen zur Wahl. Bei jedem Pick ist die Auswahl eine andere. Tippe auf „Wählen“ und bestätige mit „Sicher?“.</div><div class="lst">${offer.map(row).join('')}</div></div>`:`<div class="card mut">Bei jedem Pick bekommt der Manager eine andere Auswahl von ${OFFER} Spielern aus dem Pool. Deine Auswahl siehst du, sobald du dran bist.</div>`)}
  return`${head}${banner}${own}<div class="card"><b>Runde ${rd}</b>${rows.join('')}</div>${last?`<div class="card"><b>Letzte Picks</b>${last}</div>`:''}${rules}`}
