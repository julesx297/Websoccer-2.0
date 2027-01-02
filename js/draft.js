function autoPick(club,cands){const cnt={GK:0,DEF:0,MID:0,FWD:0};club.players.forEach(p=>cnt[p.p]++);let best=null,bs=-1;for(const p of cands){if(!allowedPos(club.players,p.p))continue;const sc=p.s+(cnt[p.p]<MIND[p.p]?6:0)+Math.random()*3;if(sc>bs){bs=sc;best=p}}return best}
async function loadCtx(){
  const st=cp((await W(()=>db.doc('draft/state').get())).data());if(!st||st.status!=='running')return null;
  const cs={};(await W(()=>db.collection('clubs').get())).docs.forEach(d=>{cs[d.id]=cp(d.data());cs[d.id].id=d.id});rcApply(cs);
  const pool0=cp(((await W(()=>db.doc('dsets/all').get())).data()||{}).players||[]),taken=new Set(),picks=[];
  (await W(()=>db.collection('dpicks').get())).docs.forEach(d=>{const q=d.data();taken.add(q.pid);picks.push({n:q.n,pid:q.pid})});
  return{st,cs,all:pool0,picks,rem:pool0.filter(p=>!taken.has(p.id))}}
function stepPick(x,pid,auto){return(async()=>{
  const{st,cs}=x,n=st.pick,cid=curClub(st),club=cs[cid],r=Math.floor(n/LSZ);
  const set=roundSet(r,x.all,x.picks),remIds=new Set(x.rem.map(z=>z.id)),avail=set.filter(z=>remIds.has(z.id)&&canPick(club,z,x.rem,cs,st.ring));
  let p=pid?x.rem.find(z=>z.id===pid):null;
  if(pid&&!p)throw new Error('Der Spieler ist schon weg');
  if(p&&!avail.some(z=>z.id===p.id))throw new Error('Diesen Spieler kannst du in dieser Runde nicht wählen');
  if(!p)p=autoPickS(club,avail,cs,st.ring,true);
  if(!p)p=autoPickS(club,x.rem.filter(z=>canPick(club,z,x.rem,cs,st.ring)),cs,st.ring,true);
  if(!p)p=x.rem.slice().sort((a,b)=>b.s-a.s)[0];
  if(!p)throw new Error('Kein Spieler mehr im Pool');
  if(!club.players.some(z=>z.id===p.id))club.players.push(p);
  await W(()=>db.doc('clubs/'+cid).update({players:club.players}));
  await W(()=>db.doc('dpicks/k'+String(n).padStart(3,'0')).set({n,club:cid,pid:p.id,auto:!!auto,ts:Date.now()}));
  x.rem=x.rem.filter(z=>z.id!==p.id);x.picks.push({n,pid:p.id});st.pick=n+1;
  if(st.pick>=st.total){await finishDraft(x.rem);st.status='done';return false}
  st.deadline=Date.now()+st.pickMs;await W(()=>db.doc('draft/state').update({pick:st.pick,deadline:st.deadline}));return true})()}
const ringAt=(st,k)=>st.ord&&st.ord[Math.floor(k/LSZ)]?st.ord[Math.floor(k/LSZ)][k%LSZ]:st.ring[(k%LSZ+Math.floor(k/LSZ))%LSZ];
const curClub=st=>ringAt(st,st.pick);
const cntOf=pl=>{const c={GK:0,DEF:0,MID:0,FWD:0};pl.forEach(p=>c[p.p]++);return c};
function canPick(club,p,rem,cs,ring){
  if(!allowedPos(club.players,p.p))return false;
  const sup={GK:0,DEF:0,MID:0,FWD:0},need={GK:0,DEF:0,MID:0,FWD:0};rem.forEach(z=>{if(z.id!==p.id)sup[z.p]++});
  ring.forEach(id=>{const c=cntOf(cs[id].players);if(id===club.id)c[p.p]++;for(const k in MINF)need[k]+=Math.max(0,MINF[k]-c[k])});
  return Object.keys(MINF).every(k=>sup[k]>=need[k])}
const SETN=LSZ;
/* Auswahl einer Runde: für alle Manager gleich. Nur Spieler, die vor der Runde noch nicht gewählt waren. */
function roundSet(r,all,picks){
  const gone=new Set(picks.filter(q=>q.n<r*LSZ).map(q=>q.pid)),el=all.filter(p=>!gone.has(p.id)).sort((a,b)=>a.id<b.id?-1:1);if(el.length<=SETN)return el;
  const rg=rng('set'+r),sh=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rg()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a},out=[],left=[];
  for(const[k,n]of[['GK',2],['DEF',5],['MID',5],['FWD',4]]){const g=sh(el.filter(p=>p.p===k));out.push(...g.slice(0,n));left.push(...g.slice(n))}
  out.push(...sh(left).slice(0,SETN-out.length));return out.slice(0,SETN)}
/* Computer-Wahl: zuerst die Positionen, die im Kader noch fehlen, dann die Stärke. */
const TGT={GK:2,DEF:5,MID:5,FWD:4};
function autoPickS(club,offer){const c=cntOf(club.players),fc={};club.players.forEach(p=>{const f=dpOf(p);fc[f]=(fc[f]||0)+1});let best=null,bs=-1e9;
  for(const p of offer){const k=p.p,need=Math.max(0,TGT[k]-c[k]),over=Math.max(0,c[k]+1-TGT[k]),f=dpOf(p),dup=Math.max(0,(fc[f]||0)+1-(f==='GK'?2:3));
    const sc=p.s+(need>0?10+5*need:0)-over*12-dup*3+Math.random()*3;if(sc>bs){bs=sc;best=p}}return best}
function maybeDraft(){
  if(dPickBusy||(drafting&&Date.now()-draftT<20000)||!D||D.status!=='running'||!ready.c||D.pick===undefined)return;
  const cid=curClub(D),c=clubs[cid];if(!c)return;
  if(!c.owner||Date.now()>=D.deadline)runDraft();
}
const cp=o=>o===undefined?o:JSON.parse(JSON.stringify(o));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function W(fn){for(let k=0;k<5;k++){try{return await fn()}catch(e){if(k===4||!/resource_exhausted|unavailable/.test((e&&e.code)||''))throw e;await sleep(600*(k+1))}}}
const retryDraft=()=>{draftErr='';render();runDraft()};
// An individual lease avoids same-account tabs taking over each other's picks.
const dHolder=()=>String(me)+':draft:'+Date.now()+':'+Math.random().toString(36).slice(2);
async function dRelease(holder){try{await db.doc('game/dlock').acquire({holder,ttlMs:1})}catch(_){/* lease expires normally if offline */}}
async function runDraft(){
  if(dPickBusy||(drafting&&Date.now()-draftT<20000))return;drafting=true;draftT=Date.now();const holder=dHolder();let locked=false;
  try{
    const lk=await W(()=>db.doc('game/dlock').acquire({holder,ttlMs:15000}));if(!lk.acquired)return;locked=true;
    const x=await loadCtx();if(!x)return;draftErr='';
    for(let g=0;g<60&&x.st.status==='running';g++){
      const c=x.cs[curClub(x.st)];if(c.owner&&Date.now()<x.st.deadline)break;
      if(!c.owner){await sleep(900);draftT=Date.now()}
      if(!(await W(()=>db.doc('game/dlock').acquire({holder,ttlMs:15000}))).acquired)break;
      if(!(await stepPick(x,null,true)))break;
      draftT=Date.now();
    }
  }catch(e){console.error(e);draftErr=((e&&e.code)||'Fehler')+': '+((e&&e.message)||e);try{await db.doc('draft/error').set({msg:draftErr,ts:Date.now()})}catch(_){}toast('Draft: '+draftErr);render()}finally{if(locked)await dRelease(holder);drafting=false}
}
async function finishDraft(rem){
  const rsv=cp(((await db.doc('market/reserve').get()).data()||{}).list||[]);
  await W(()=>db.doc('market/pool').set({list:(rem||[]).concat(rsv).map(p=>{const q=Object.assign({},p);delete q.ls;return q})}));try{await db.doc('market/reserve').set({list:[]})}catch(e){}
  await W(()=>db.doc('game/state').set({season:1,md:1,...hcPrepSchedule(1),interval:60,nst:!!(S&&S.nst),fan0:(S&&S.fan0)||80}));
  await W(()=>db.doc('draft/state').update({status:'done'}));
}
/* Spielerverteilung: Liga 1 bekommt je Position die stärksten, Liga 3 die schwächsten, der Draft (Liga 2) den Rest */
const LTG1={GK:2,DEF:5,MID:5,FWD:4},LTG3={GK:1,DEF:5,MID:5,FWD:4};
const LKEEP=.4,LGAPF=.6,L3GAP=0,DPOOLF=2;/* Liga 1: oberste 30 % je Position bleiben, die nächsten 35 % gehen in den Draft; Liga 3: das Band direkt unter dem Draft-Pool */
function splitLeagues(all,assignment=null){
  const by={GK:[],DEF:[],MID:[],FWD:[]};all.forEach(p=>by[p.p]&&by[p.p].push(p));
  Object.values(by).forEach(a=>a.sort((x,y)=>y.s-x.s||(x.id<y.id?-1:1)));
  const L1=assignment?IDS.filter(id=>assignment[id]===1):lgIds(1),L3=assignment?IDS.filter(id=>assignment[id]===3):lgIds(3),sq={},used=new Set();L1.concat(L3).forEach(id=>sq[id]=[]);
  /* Liga 1: ungleich verteilt (zufällige Stärkereihenfolge der Vereine), Liga 3: reihum */
  const rk=L1.slice().sort(()=>Math.random()-.5),w={};rk.forEach((id,i)=>w[id]=Math.pow((L1.length-i)/L1.length,1.5));
  Object.keys(by).forEach(pos=>{const a=by[pos],q1=LTG1[pos]*L1.length,q3=LTG3[pos]*L3.length,gk=pos==='GK',
      k=gk?q1:Math.round(q1*LKEEP),g=gk?0:Math.round(q1*LGAPF),
      top=a.slice(0,k).concat(a.slice(k+g,q1+g)),
      rest=a.slice(q1+g),dpn=TGT[pos]*LSZ*DPOOLF,bot=gk?rest.slice(Math.max(0,rest.length-q3)):rest.slice(dpn-g+L3GAP,dpn-g+L3GAP+q3),q={};
    L1.forEach(id=>q[id]=LTG1[pos]);
    top.forEach(p=>{const c=L1.filter(id=>q[id]>0),tot=c.reduce((s,id)=>s+w[id]*q[id],0);let x=Math.random()*tot,pk=c[c.length-1];for(const id of c){x-=w[id]*q[id];if(x<=0){pk=id;break}}q[pk]--;sq[pk].push(p);used.add(p.id)});
    bot.reverse().forEach((p,i)=>{const r=Math.floor(i/L3.length),kk=i%L3.length,id=L3[r%2?L3.length-1-kk:kk];sq[id].push(p);used.add(p.id)})});
  /* Draft-Pool: je Position die stärksten Übrigen (doppelt so viele wie gebraucht), der Rest bleibt vereinslos */
  const left=all.filter(p=>!used.has(p.id)),dp=[],ex=[];
  Object.keys(TGT).forEach(pos=>{const a=left.filter(p=>p.p===pos).sort((x,y)=>y.s-x.s||(x.id<y.id?-1:1)),n=TGT[pos]*LSZ*DPOOLF;dp.push(...a.slice(0,n));ex.push(...a.slice(n))});
  return{sq,dp:dp.sort((x,y)=>x.id<y.id?-1:1),ex}}
let dMin=2,dSel=null,dpf='ALL',dLim=30;
async function skipLock(){let ok=false;for(let k=0;k<20&&!ok;k++){const lk=await W(()=>db.doc('game/dlock').acquire({holder:me,ttlMs:60000}));if(lk.acquired)ok=true;else await sleep(1000)}
  if(!ok)throw new Error('Gerade läuft eine andere Auswertung, bitte gleich nochmal tippen');drafting=true;draftT=Date.now()}
async function skipRun(pre){
  if(!(isAdm()||!ADM))throw new Error('Nur der Admin kann den Draft überspringen');
  toast('Draft wird übersprungen, das dauert etwa eine Minute …');
  if(pre!==true)await skipLock();
  try{const x=await loadCtx();if(!x)throw new Error('Es läuft kein Draft');
    for(let g=0;g<400&&x.st.status==='running';g++){if(g%15===0)await W(()=>db.doc('game/dlock').acquire({holder:me,ttlMs:60000}));draftT=Date.now();if(!(await stepPick(x,null,true)))break}
  }finally{drafting=false}
  toast('Draft fertig: alle Teams sind voll')}
const skipDraft=()=>guard(()=>skipRun());
const startDraft=skip=>guard(async()=>{
  dConfirm=false;if(!(isAdm()||!ADM))throw new Error('Nur der Admin kann den Draft starten');
  let skipAcquired=false,started=false;
  try{
    await withLobbyLock(async renew=>{
      const cur=(await db.doc('draft/state').get()).data();if(!cur||cur.status!=='lobby')throw new Error('Der Draft ist nicht startbereit');
      const fresh=await freshLobbyClubs();
      const joined=new Set(Object.values(fresh).map(c=>c.owner).filter(Boolean)),missing=(Array.isArray(cur.managerNames)?cur.managerNames:[]).filter(x=>x?.owner&&!joined.has(x.owner));
      if(missing.length&&!confirm(missing.length+' bisherige Manager haben noch keinen Verein ausgewählt. Draft trotzdem starten?'))return;
      const assignment=drawDraftLeagues(fresh);
      const ring=draftShuffle(IDS.filter(id=>assignment[id]===2)),first=draftShuffle(ring),ord=first.map(f=>[f].concat(draftShuffle(ring.filter(x=>x!==f))));
      if(skip===true){await skipLock();skipAcquired=true}
      let ex=[];try{ex=cp(((await db.doc('config/extra').get()).data()||{}).list||[])}catch(e){}
      const all=mkReal().concat(ex),sp=splitLeagues(all,assignment),dp=sp.dp;
      for(let i=0;i<IDS.length;i++){
        if(i%8===0)await renew();
        const id=IDS[i],lg=assignment[id];
        await db.doc('clubs/'+id).update({players:sp.sq[id]||[],lineup:{},bench:[],sp:[],lg,budget:lg===1?80000000:lg===3?30000000:50000000});
      }
      await db.doc('dsets/all').set({players:dp});
      await db.doc('game/stars').set({list:[]});await db.doc('market/reserve').set({list:sp.ex});
      const ms=dMin*60000;await renew();
      await db.doc('draft/state').set({status:'running',mode:'rounds',startedAt:Date.now(),pick:0,total:LSZ*NR,rounds:NR,ring,ord,pickMs:ms,deadline:Date.now()+ms});started=true;
    },90000);
  }catch(e){if(skipAcquired)drafting=false;throw e}
  if(!started)return;toast('Ligen ausgelost – der Draft läuft!');if(skip===true)await skipRun(true)});
/* Live draft: local UI state is separated from the authoritative draft transaction. */
let dView='tile',dSort='str',dSq='my',dPanel='players',dFormation='442',dPickBusy=false,dUiRound='',dUiPick=-1;
const dSession=st=>String(st?.startedAt||JSON.stringify(st?.ord||st?.ring||[]));
const dRoundKey=st=>dSession(st)+':'+Math.floor(st.pick/LSZ);
const dWishKey=c=>'ws_draft_wish_'+me+'_'+c.id;
let dWishMemory={};
function dWishGet(c){if(!c||!D||D.status!=='running')return [];const k=dWishKey(c);let o=dWishMemory[k];try{const raw=localStorage.getItem(k);if(raw)o=JSON.parse(raw)}catch(_){}return o&&o.round===dRoundKey(D)&&Array.isArray(o.ids)?o.ids:[]}
function dWishSet(c,ids){const k=dWishKey(c),o={round:dRoundKey(D),ids};dWishMemory[k]=o;try{localStorage.setItem(k,JSON.stringify(o))}catch(_){}}
function dCurrent(){if(!D||D.status!=='running'||D.pick===undefined)return null;const pks=Object.values(dpicks),taken=new Set(pks.map(x=>x.pid)),all=dsets.all||[],rem=all.filter(p=>!taken.has(p.id)),set=roundSet(Math.floor(D.pick/LSZ),all,pks);return {pks,taken,rem,set}}
function dWishToggle(pid){const c=mine(),x=dCurrent();if(!c||!x)return;const ids=dWishGet(c);if(ids.includes(pid))dWishSet(c,ids.filter(id=>id!==pid));else if(!x.taken.has(pid)&&x.set.some(p=>p.id===pid))dWishSet(c,ids.concat(pid));render()}
function dSetPanel(p){if(!['players','roster','wish'].includes(p))return;dPanel=p;render();window.scrollTo(0,0)}
function dSetFilter(p){if(!['ALL','GK','DEF','MID','FWD'].includes(p))return;dpf=p;render()}
function dSetFormation(f){if(!FORM[f])return;dFormation=f;render()}
function dCanSelect(c,p,x){return !!c&&!!p&&!!x&&curClub(D)===c.id&&Date.now()<D.deadline&&!x.taken.has(p.id)&&x.set.some(q=>q.id===p.id)&&canPick(c,p,x.rem,clubs,D.ring)}
function dSelect(pid){if(dPickBusy)return;const c=mine(),x=dCurrent(),p=x?.set.find(p=>p.id===pid);if(dCanSelect(c,p,x)){dSel=pid;render()}}
async function dCommit(pid,auto=false){if(dPickBusy)return;const c=mine(),st=D,expected=st?.pick,session=dSession(st);if(!c||!st||st.status!=='running'||curClub(st)!==c.id||Date.now()>=st.deadline){toast('Du bist gerade nicht dran.');return}const current=dCurrent();if(!auto&&(!pid||dSel!==pid||!dCanSelect(c,current?.set.find(p=>p.id===pid),current)))return;
  dPickBusy=true;render();const holder=dHolder();let locked=false;try{for(let k=0;k<17&&!locked;k++){const lk=await W(()=>db.doc('game/dlock').acquire({holder,ttlMs:15000}));if(lk.acquired)locked=true;else await sleep(1000)}if(!locked)throw new Error('Gerade läuft eine andere Auswertung, bitte gleich nochmal tippen');
    const x=await loadCtx();if(!x||x.st.pick!==expected||dSession(x.st)!==session||curClub(x.st)!==c.id||Date.now()>=x.st.deadline)throw new Error('Dein Pick ist nicht mehr aktuell');
    await stepPick(x,auto?null:pid,auto);dSel=null;toast(auto?'Automatisch gewählt':'Pick bestätigt!');setTimeout(maybeDraft,300)
  }catch(e){toast(e.message||'Pick fehlgeschlagen')}finally{if(locked)await dRelease(holder);dPickBusy=false;render()}}
const pickP=pid=>dSelect(pid),pickAuto=()=>dCommit(null,true);
/* Match available players to distinct native roles; no player is shown in two slots.
   Augmenting paths maximize the number of filled slots, including secondary positions. */
function dPreview(c,formation=dFormation){const slots=slotsOf({formation}),players=(c?.players||[]).slice().sort((a,b)=>b.s-a.s||a.id.localeCompare(b.id)),assigned=Array(slots.length).fill(null);function place(p,seen){const order=slots.map((s,i)=>i).filter(i=>hasRole(p,slots[i].role)).sort((a,b)=>Number(dpOf(p)!==slots[a].role)-Number(dpOf(p)!==slots[b].role));for(const i of order){if(seen.has(i))continue;seen.add(i);if(!assigned[i]||place(assigned[i],seen)){assigned[i]=p;return true}}return false}players.forEach(p=>place(p,new Set()));return slots.map((s,i)=>({...s,p:assigned[i]}))}
function dRecommend(c,offer,preview){if(!c||!offer.length)return null;const cnt=cntOf(c.players),open=preview.filter(s=>!s.p).map(s=>s.role),rank=p=>p.s+Math.max(0,TGT[p.p]-cnt[p.p])*6+(open.some(r=>hasRole(p,r))?12:0)-(Math.max(0,cnt[p.p]+1-TGT[p.p])*6);return offer.slice().sort((a,b)=>rank(b)-rank(a)||a.id.localeCompare(b.id))[0]}
function dClock(ms){const s=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s/60)%60;return (h?h+':':'')+String(m).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
const dWrap=h=>'<section class="draft-hud">'+h+'</section>';
const dTitle=(icon,title,sub='')=>`<div class="dh-heading"><h2>${hcI(icon)}<span>${title}</span></h2>${sub?'<span class="dh-caption">'+sub+'</span>':''}</div>`;
const dRoles=p=>`<span class="dl-roles"><b class="dl-role ${p.p}">${PD[dpOf(p)]||p.p}</b>${secondaryOf(p).map(r=>`<span class="dl-role dl-secondary" title="Nebenposition ${DPN[r]}">${PD[r]}</span>`).join('')}</span>`;
const dPrice=p=>eur(p.mv??p.v??0);
const dWButton=(p,wish,club,disabled=false)=>club?`<button class="dl-star${wish.includes(p.id)?' on':''}" aria-pressed="${wish.includes(p.id)}" aria-label="${wish.includes(p.id)?'Von Wunschliste entfernen':'Auf Wunschliste setzen'}: ${esc(p.n)}" ${disabled&&!wish.includes(p.id)?'disabled':''} onclick="dWishToggle('${p.id}')">${wish.includes(p.id)?'★':'☆'}</button>`:'';
function dTile(p,taker,canP,mineNow,rec,wish,club){const selected=dSel===p.id&&canP,btn=taker?`<span class="dh-taken">✓ ${esc(clubs[taker]?.name||'Gewählt')}</span>`:canP?`<button class="${selected?'pri':'dl-pick'}" aria-label="Spieler auswählen: ${esc(p.n)}" ${dPickBusy?'disabled':''} onclick="dSelect('${p.id}')">${selected?'✓ Ausgewählt':'Auswählen'}</button>`:mineNow?'<span class="dh-caption" title="Kadergrenze oder Torwartpflicht">Nicht wählbar</span>':'<span class="dh-caption">Verfügbar</span>';
  return `<article data-draft-player="${p.id}" class="dl-player${selected?' dl-selected':''}${rec?' dl-recommended':''}${taker?' dl-taken':''}">${rec?'<span class="dl-rec">★ Empfohlen</span>':''}<button class="dl-profile" onclick="showP('${p.id}')" aria-label="Profil: ${esc(p.n)}"><div class="dl-photo">${face(p,112)}</div><div class="dl-player-copy"><span class="dl-name">${esc(p.n)}</span>${dRoles(p)}<small>${p.a} J. · ${dPrice(p)}</small></div><div class="dl-strength"><strong>${p.s}</strong><small>STÄRKE</small></div></button><div class="dl-actions">${dWButton(p,wish,club,!!taker)}${btn}</div></article>`}
function dScrollOrder(dir){const e=document.getElementById('dl-order-strip');if(e)e.scrollBy({left:dir*Math.max(160,e.clientWidth*.75),behavior:'smooth'})}
function dOrderCard(n,r,byId,pks){let rows='';for(let k=r*LSZ;k<(r+1)*LSZ;k++){const id=ringAt(D,k),q=pks.find(x=>x.n===k),p=q&&byId[q.pid],isC=k===n,club=clubs[id];rows+=`<button class="dl-order-tile${q?' dl-order-done':''}${isC?' dl-order-active':''}" ${isC?'aria-current="step"':''} data-pick="${k}" title="${esc(club?.name||id)}${p?' · '+esc(p.n):''}" onclick="showC('${id}')"><span>${k-r*LSZ+1}</span>${crest(id,32)}<i>${q?'✓':isC?'●':''}</i></button>`}return `<div class="dl-order" aria-label="Pick-Reihenfolge Runde ${r+1}"><button onclick="dScrollOrder(-1)" aria-label="Vorherige Picks">‹</button><div id="dl-order-strip" class="dl-order-strip">${rows}</div><button onclick="dScrollOrder(1)" aria-label="Weitere Picks">›</button></div>`}
function dRoster(c){const sq=dSq==='my'?c:clubs[dSq];if(!sq)return '<p class="dh-caption">Du hast noch keinen Verein.</p>';const cnt=cntOf(sq.players),slots=dPreview(sq),field=['FWD','MID','DEF','GK'].map(g=>`<div class="dl-pitch-row">${slots.filter(s=>s.pos===g).map(s=>`<div class="dl-slot${s.p?' filled':''}">${s.p?`<button onclick="showP('${s.p.id}')" title="${esc(s.p.n)}"><span>${face(s.p,36)}</span><b>${s.p.s}</b></button>`:'<span class="dl-empty-slot">+</span>'}<small>${PD[s.role]}</small></div>`).join('')}</div>`).join('');const groups=[['GK','Torhüter'],['DEF','Abwehr'],['MID','Mittelfeld'],['FWD','Angriff']];return `<div class="dl-roster-head"><h2>${sq===c?'Mein Kader':esc(sq.name)} <small>· ${sq.players.length}/${NR}</small></h2><select aria-label="Aufstellungsvorschau" onchange="dSetFormation(this.value)">${Object.keys(FORM).map(f=>`<option value="${f}" ${dFormation===f?'selected':''}>${f.split('').join('-')}</option>`).join('')}</select></div><div class="dl-pitch" aria-label="Positionsvorschau, offene Positionen markiert">${field}</div><div class="dl-quotas">${[['GK','TW'],['DEF','ABW'],['MID','MF'],['FWD','ST']].map(([g,l])=>`<span>${l} <b class="${cnt[g]>=TGT[g]?'dl-complete':''}">${cnt[g]}/${TGT[g]}</b></span>`).join('')}</div><small class="dh-caption">Kaderziele · Aufstellung ist nur eine Vorschau</small><div class="dl-roster-select"><select aria-label="Anderen Kader ansehen" onchange="dSq=this.value;render()"><option value="my" ${dSq==='my'?'selected':''}>Mein Kader</option>${(D.ring||[]).filter(id=>id!==c?.id&&clubs[id]).map(id=>`<option value="${id}" ${dSq===id?'selected':''}>${esc(clubs[id].name)}</option>`).join('')}</select></div><div class="dl-roster-list">${groups.map(([k,l])=>{const ps=sq.players.filter(p=>p.p===k).sort((a,b)=>b.s-a.s);return ps.length?`<div class="dl-list-label">${l} · ${ps.length}</div>${ps.map(p=>`<button class="dl-roster-player" onclick="showP('${p.id}')"><span class="dl-mini-photo">${face(p,38)}</span><span>${esc(p.n)}<small>${PX(p)}</small></span><b>${p.s}</b></button>`).join('')}`:''}).join('')||'<p class="dh-caption">Noch niemand gewählt.</p>'}</div>`}
function dWishHTML(c,wish,x,roundTaken,mineNow){const byId=Object.fromEntries(x.set.map(p=>[p.id,p]));const ps=wish.map(id=>byId[id]).filter(Boolean);return `<h2>Wunschliste <small>· ${ps.length}</small></h2><p class="dh-caption">Markiere Spieler dieser Runde mit ☆. Nur auf diesem Gerät gespeichert.</p>${ps.map(p=>`<div class="dl-wish-row${roundTaken[p.id]?' dl-wish-taken':''}"><button class="dl-wish-name" onclick="showP('${p.id}')"><span class="dl-mini-photo">${face(p,32)}</span><span>${esc(p.n)}<small>${PX(p)} · ${p.s} · ${dPrice(p)}</small></span></button>${dCanSelect(c,p,x)?`<button class="dl-wish-select" onclick="dSelect('${p.id}')">Wählen</button>`:roundTaken[p.id]?'<small>Vergeben</small>':''}<button class="dl-wish-remove" aria-label="Entfernen: ${esc(p.n)}" onclick="dWishToggle('${p.id}')">×</button></div>`).join('')||'<p class="dh-caption">Noch keine Wunschspieler.</p>'}`}
function dFinishHTML(c){if(!c||!c.players.length)return '';const pl=c.players,best=pl.slice().sort((a,b)=>(b.mv??b.v)-(a.mv??a.v))[0],avg=(pl.reduce((s,p)=>s+p.s,0)/pl.length).toFixed(1).replace('.',','),value=pl.reduce((s,p)=>s+(p.mv??p.v??0),0);return `<div class="dl-finish"><div class="dh-kicker">✓ DRAFT ABGESCHLOSSEN</div><h2>Dein Team steht!</h2><div class="row">${crest(c.id,44)}<b>${esc(c.name)}</b></div><div class="dl-finish-stats"><div><b>${pl.length}</b><small>Spieler</small></div><div><b>${avg}</b><small>Ø Stärke</small></div><div><b>${eur(value)}</b><small>Kaderwert</small></div></div><p class="dh-caption">Wertvollster Spieler</p><div class="dl-finish-best">${face(best,64)}<div><b>${esc(best.n)}</b><small>${dPrice(best)} · ${PX(best)}</small></div></div><button class="pri" onclick="closeD();go('mgr:preseason')">Zur Saisonvorbereitung</button><button onclick="closeD();go('kader')">Zum Kader</button><button onclick="closeD();go('home')">Zur Startseite</button></div>`}
let dNotified='',dSeenRunning='',dDoneShown='';
function dLiveNotice(c){if(!c||!D)return;if(D.status==='running'){dSeenRunning=dSession(D);if(curClub(D)===c.id&&Date.now()<D.deadline){const k=dSession(D)+':'+D.pick+':'+c.id;if(dNotified!==k){dNotified=k;if(pfGet().dr!==false)toast('🎯 Du bist im Draft am Zug!')}}}else if(D.status==='done'&&D.ring?.includes(c.id)&&c.players.length>=NR&&dDoneShown!==dSession(D)){const key='ws_draft_summary_'+me+'_'+c.id,session=dSession(D);let seen='';try{seen=localStorage.getItem(key)||''}catch(_){}if(seen!==session&&(dSeenRunning===session||(D.startedAt&&S?.md===1))){dDoneShown=session;try{localStorage.setItem(key,session)}catch(_){}DK='draft-finished';dlg(dFinishHTML(c))}}else if(D.status==='lobby'){dSeenRunning='';dNotified='';dDoneShown=''}}
function dHeader(c){setH('#ttl',`<button class="hb" onclick="moreSheet()" aria-label="Menü">☰</button><b class="dl-brand"><img class="brand-9001" src="icons/wordmark-9001.svg" alt="90:01" width="420" height="116"></b>${c?crest(c.id,29):''}<b class="dl-header-label">DRAFT</b>`);setH('#top',`<button class="dl-head-link" onclick="go('chat')" aria-label="Chat">${hcI('chat')}<span>Chat</span></button>${c?`<button class="dl-head-link" onclick="go('set')" aria-label="Einstellungen">${hcI('settings')}<span>Einstellungen</span></button>`:''}${c&&(isAdm()||!ADM)?'<button class="dl-head-link" onclick="go(\'admin\')">Admin</button>':''}`)}
function dRestoreOrder(previous,oldPick){const e=document.getElementById('dl-order-strip');if(!e)return;const active=e.querySelector?.('.dl-order-active');if(oldPick!==D.pick&&active){e.scrollLeft=Math.max(0,active.offsetLeft-e.clientWidth/2+active.clientWidth/2)}else if(previous!==null)e.scrollLeft=previous}

function draftHTML(c){
  const st=D?D.status:'off';
  const rules=`<div class="dh-rules">Im Draft stellt ihr eure Kader zusammen. Es gibt ${NR} Runden. In jeder Runde liegen ${SETN} Spieler zur Auswahl und jeder Verein wählt einen davon. Die Reihenfolge wird in jeder Runde neu ausgelost, und jeder Verein darf genau einmal als Erster wählen. Achte auf die Positionen: Du brauchst Torhüter, Abwehr, Mittelfeld und Angriff.</div>`;
  if(st==='lobby'){
    const humans=IDS.filter(id=>clubs[id].owner).length;
    return dWrap(`<section class="card dh-hero"><div class="dh-kicker">${hcI('live')} Draft-Lobby</div><h2>Dein Team entsteht</h2><p>Wähle vor dem Start einen freien Verein. Alle Manager starten in Liga 2; die übrigen Vereine werden zufällig auf die freien Ligaplätze verteilt.</p><div class="dh-lobby-stats"><div><strong>${humans}/${LSZ}</strong><span>Managerplätze</span></div><div><strong>${NR}</strong><span>Runden</span></div><div><strong>${SETN}</strong><span>Spieler je Runde</span></div></div></section>
      <section class="card dh-panel">${dTitle('clock','Draft starten')}<label class="dh-time-label" for="dm">Zeit pro Pick<select id="dm" ${isAdm()||!ADM?"":"disabled"} onchange="dMin=+this.value">${[[1,'1 Minute'],[2,'2 Minuten'],[5,'5 Minuten'],[30,'30 Minuten'],[120,'2 Stunden']].map(([v,l])=>`<option value="${v}" ${v===dMin?'selected':''}>${l}</option>`).join('')}</select></label>
      ${c?(!(isAdm()||!ADM)?'<p class="dh-caption">Nur der Admin kann den Draft starten. Sobald er startet, geht es hier automatisch los.</p>':dConfirm?`<div class="dh-actions"><button class="pri" onclick="startDraft()">Ja, jetzt für alle starten</button>${isAdm()||!ADM?'<button onclick="startDraft(true)">Starten und sofort überspringen</button>':''}<button onclick="dConfirm=false;render()">Abbrechen</button></div>`:`<button class="pri dh-wide" onclick="dConfirm=true;render()">Draft starten</button>`):'<p class="dh-caption">Übernimm zuerst einen Verein im Tab „Verein wählen“.</p>'}</section>
      ${acc('drl','So funktioniert der Draft',rules,'')}
      <section class="card dh-panel">${dTitle('people','Vereine')}<div class="dh-lobby-clubs">${IDS.map(id=>`<div class="dh-club-row">${crest(id,30)}<span>${esc(clubs[id].name)}</span><small class="${clubs[id].owner?'dh-human':''}">${clubs[id].owner?esc(clubs[id].mgr||'Manager'):'Computer'}</small></div>`).join('')}</div></section>`)
  }
  if(st!=='running'||D.pick===undefined)return dWrap('<div class="card dh-panel">Kein Draft aktiv.</div>');
  const n=D.pick,r=Math.floor(n/LSZ),rd=r+1,cur=curClub(D),cc=clubs[cur],x=dCurrent();if(!cc||!x)return dWrap('<div class="card dh-panel">Draft wird geladen …</div>');
  const roundKey=dRoundKey(D);if(dUiRound!==roundKey){dUiRound=roundKey;dSel=null;dpf='ALL';dPanel='players';dSq='my'}if(dUiPick!==n){dUiPick=n;dSel=null; if(c&&cur===c.id)dPanel='players'}
  const {pks,rem,set}=x,byId=Object.fromEntries((dsets.all||[]).map(p=>[p.id,p])),roundTaken={};pks.filter(q=>q.n>=r*LSZ&&q.n<(r+1)*LSZ).forEach(q=>roundTaken[q.pid]=q.club);
  const mineNow=!!c&&cur===c.id,can=mineNow&&Date.now()<D.deadline,allowed=p=>dCanSelect(c,p,x),offer=c?set.filter(p=>!x.taken.has(p.id)&&canPick(c,p,rem,clubs,D.ring)):[],recommend=dRecommend(c,offer,dPreview(c)),wish=dWishGet(c),selected=can?set.find(p=>p.id===dSel&&allowed(p)):null;if(!selected)dSel=null;
  const lastQ=pks.slice().sort((a,b)=>b.n-a.n)[0],lp=lastQ&&byId[lastQ.pid],el=lastQ?Date.now()-lastQ.ts:1e9,anim=lastQ&&el>-2500&&el<2200?`animation:pkIn 1.1s ease-out both;animation-delay:-${Math.max(0,el)}ms`:'';
  let nxt=-1;if(c)for(let k=n+1;k<D.total;k++){if(ringAt(D,k)===c.id){nxt=k-n;break}}
  const lastL=lp?`<div class="dl-last" style="${anim}"><span class="dl-last-tag">${lastQ.auto?'AUTO-PICK':'LETZTER PICK'}</span><button onclick="showP('${lp.id}')"><span class="dl-mini-photo">${face(lp,32)}</span><b>${esc(lp.n)}</b><small>${PX(lp)} · ${lp.s}</small></button><span class="dl-last-club">${crest(lastQ.club,22)} ${esc(clubs[lastQ.club]?.name||'')}</span></div>`:'';
  const head=`<div class="dl-live-top"><section class="dl-hero${mineNow?' dl-my-turn':''}"><div class="dl-hero-title"><i></i><b>LIVE DRAFT</b><strong>RUNDE ${rd} / ${NR}</strong></div><div class="dl-status"><span class="dl-turn${mineNow?' on':''}">${mineNow?'DU BIST DRAN!':'AM ZUG'}</span><button class="dl-active-club" onclick="showC('${cur}')">${crest(cur,31)}<span>${esc(cc.name)}</span></button></div><div class="dl-timer"><strong id="dcd">${dClock(D.deadline-Date.now())}</strong><div><small>Pick ${n+1} / ${D.total}</small><div class="dh-progress" role="progressbar" aria-label="Draft-Fortschritt" aria-valuenow="${n}" aria-valuemax="${D.total}"><i style="width:${100*n/D.total}%"></i></div></div></div>${!mineNow&&c?`<div class="dl-next">${nxt>0?'Du bist in '+nxt+' Pick'+(nxt>1?'s':'')+' dran':'Du hast keinen Pick mehr'}</div>`:''}</section>${dOrderCard(n,r,byId,pks)}</div>`;
  const availableCount=set.filter(p=>!roundTaken[p.id]).length,filtered=set.filter(p=>dpf==='ALL'||hasPositionGroup(p,dpf)),sort={pos:(a,b)=>POSO[a.p]-POSO[b.p]||b.s-a.s,str:(a,b)=>b.s-a.s,age:(a,b)=>a.a-b.a||b.s-a.s,value:(a,b)=>(b.mv??b.v)-(a.mv??a.v)}[dSort]||((a,b)=>b.s-a.s);const list=filtered.slice().sort((a,b)=>Number(!!roundTaken[a.id])-Number(!!roundTaken[b.id])||sort(a,b));
  const body=`<div class="${dView==='tile'?'dl-grid':'dl-grid dl-list-view'}">${list.map(p=>dTile(p,roundTaken[p.id],allowed(p),mineNow,recommend?.id===p.id,wish,c)).join('')||'<p class="dh-caption">Keine Spieler für diesen Filter.</p>'}</div>`;
  const filter=`<div class="dl-filters" aria-label="Positionsfilter">${[['ALL','Alle'],['GK','TW'],['DEF','ABW'],['MID','MF'],['FWD','ST']].map(([k,l])=>`<button class="${dpf===k?'on':''}" aria-pressed="${dpf===k}" onclick="dSetFilter('${k}')">${l}</button>`).join('')}</div>`;
  const setCard=`<section class="dl-panel dl-selection" data-panel="players"><div class="dl-selection-head"><h2>Spielerauswahl <small>${availableCount}/${set.length} frei</small></h2>${filter}<div class="dl-view-controls"><select aria-label="Sortierung" onchange="dSort=this.value;render()">${[['str','Stärke ↓'],['pos','Position'],['age','Alter ↑'],['value','Marktwert ↓']].map(([k,l])=>`<option value="${k}" ${dSort===k?'selected':''}>${l}</option>`).join('')}</select><div class="dl-view-toggle"><button class="${dView==='list'?'on':''}" onclick="dView='list';render()" aria-label="Listenansicht">☰ Liste</button><button class="${dView==='tile'?'on':''}" onclick="dView='tile';render()" aria-label="Kachelansicht">▦ Kacheln</button></div></div></div>${mineNow&&!offer.length&&set.length?'<p class="dh-hint">Aus dieser Runde ist kein regulärer Pick möglich. Nutze Auto-Pick.</p>':''}${body}</section>`;
  const roster=`<section class="dl-panel dl-roster-panel" data-panel="roster">${dRoster(c)}</section>`,wishlist=`<section class="dl-panel dl-wish-panel" data-panel="wish">${dWishHTML(c,wish,x,roundTaken,mineNow)}</section>`;
  const tabs=`<div class="dl-tabs" role="navigation" aria-label="Draft-Bereiche">${[['players','Spieler'],['roster','Kader '+(c?.players.length||0)+'/'+NR],['wish','Wunschliste '+wish.length]].map(([k,l])=>`<button class="${dPanel===k?'on':''}" aria-pressed="${dPanel===k}" onclick="dSetPanel('${k}')">${l}</button>`).join('')}</div>`;
  const confirm=can?`<div class="dl-confirm"><div class="dl-selected-summary">${selected?`<span class="dl-mini-photo">${face(selected,44)}</span><div><b>${esc(selected.n)} · ${selected.s}</b><small>${PX(selected)} · ${dPrice(selected)}</small></div>`:'<div><b>Wähle deinen nächsten Spieler</b><small>Erst auswählen, dann bestätigen</small></div>'}</div><button class="pri dl-confirm-btn" ${!selected||dPickBusy?'disabled':''} onclick="dCommit(dSel)">${dPickBusy?'Wird gewählt …':'PICK BESTÄTIGEN'}</button><button class="dl-auto" ${dPickBusy?'disabled':''} onclick="if(confirm('Jetzt automatisch einen Spieler wählen?'))pickAuto()">⚡ Auto-Pick</button></div>`:'';
  const rows=[];for(let k=r*LSZ;k<(r+1)*LSZ;k++){const id=ringAt(D,k),q=pks.find(q=>q.n===k),p=q&&byId[q.pid];rows.push(`<div class="dh-order-row${k===n?' dh-order-active':''}"><span>${k-r*LSZ+1}</span><div>${cn(id)}<small>${esc(clubs[id]?.mgr||'Computer')}</small></div><div>${p?esc(p.n)+' · '+PX(p):k===n?'Am Zug':'Wartet'}</div></div>`)}
  return `<section class="draft-hud draft-live${can?' dl-can-pick':''}" data-live-panel="${dPanel}">${head}${lastL}${draftErr?`<div class="card dh-error"><span>${esc(draftErr)}</span><button onclick="retryDraft()">Erneut</button></div>`:''}${tabs}<div class="dl-layout">${setCard}<aside class="dl-sidebar">${roster}${wishlist}</aside></div>${acc('dro','Reihenfolge Runde '+rd,rows.join(''),'')}${acc('drl','So funktioniert der Draft',rules,'')}${isAdm()?acc('dad','Admin',`<div class="dh-actions"><button onclick="if(confirm('Alle verbleibenden Picks automatisch wählen?'))skipDraft()">Draft überspringen</button><button class="bad" onclick="admDraftReset()">Draft abbrechen und neu starten</button></div>`,''):''}${confirm}</section>`
}
