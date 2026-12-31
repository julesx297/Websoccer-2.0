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
  const rsv=cp(((await db.doc('market/reserve').get()).data()||{}).list||[]);
  await W(()=>db.doc('market/pool').set({list:(rem||[]).concat(rsv).map(p=>{const q=Object.assign({},p);delete q.ls;return q})}));try{await db.doc('market/reserve').set({list:[]})}catch(e){}
  await W(()=>db.doc('game/state').set({season:1,md:1,nextSim:nextKO(Date.now()+12*3600000),interval:60,nst:!!(S&&S.nst),fan0:(S&&S.fan0)||80}));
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
  let skipAcquired=false;
  try{
    await withLobbyLock(async renew=>{
      const cur=(await db.doc('draft/state').get()).data();if(!cur||cur.status!=='lobby')throw new Error('Der Draft ist nicht startbereit');
      const fresh=await freshLobbyClubs(),assignment=drawDraftLeagues(fresh);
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
      await db.doc('draft/state').set({status:'running',mode:'rounds',pick:0,total:LSZ*NR,rounds:NR,ring,ord,pickMs:ms,deadline:Date.now()+ms});
    },90000);
  }catch(e){if(skipAcquired)drafting=false;throw e}
  toast('Ligen ausgelost – der Draft läuft!');if(skip===true)await skipRun(true)});
const pickP=pid=>{if(dSel!==pid){dSel=pid;render();return}
  guard(async()=>{const c=mine();if(!c||!D||D.status!=='running'||curClub(D)!==c.id)throw new Error('Du bist gerade nicht dran');
    let ok=false;for(let k=0;k<8&&!ok;k++){const lk=await W(()=>db.doc('game/dlock').acquire({holder:me,ttlMs:15000}));if(lk.acquired)ok=true;else await sleep(1000)}
    if(!ok)throw new Error('Gerade läuft eine andere Auswertung, bitte gleich nochmal tippen');
    const x=await loadCtx();if(!x)return;if(curClub(x.st)!==c.id)throw new Error('Du bist gerade nicht dran');
    await stepPick(x,pid,false);dSel=null;toast('Gewählt!');setTimeout(maybeDraft,300)})};
let dView='tile',dSort='pos',dSq='my';
const pickAuto=()=>guard(async()=>{const c=mine();if(!c||!D||D.status!=='running'||curClub(D)!==c.id)throw new Error('Du bist gerade nicht dran');
  let ok=false;for(let k=0;k<8&&!ok;k++){const lk=await W(()=>db.doc('game/dlock').acquire({holder:me,ttlMs:15000}));if(lk.acquired)ok=true;else await sleep(1000)}
  if(!ok)throw new Error('Gerade läuft eine andere Auswertung, bitte gleich nochmal tippen');
  const x=await loadCtx();if(!x)return;if(curClub(x.st)!==c.id)throw new Error('Du bist gerade nicht dran');await stepPick(x,null,true);toast('Automatisch gewählt');setTimeout(maybeDraft,300)});
/* Draft HUD — Darstellung. Die Wahl-, Auto-Pick- und Datenbanklogik oben bleibt unverändert. */
const dWrap=h=>'<section class="draft-hud">'+h+'</section>';
const dTitle=(icon,title,sub='')=>`<div class="dh-heading"><h2>${hcI(icon)}<span>${title}</span></h2>${sub?'<span class="dh-caption">'+sub+'</span>':''}</div>`;
const dPickBtn=(p,on)=>`<button class="${on?'on':'pri'} dh-pick" aria-label="${on?'Wählen bestätigen':'Spieler auswählen'}: ${esc(p.n)}" onclick="event.stopPropagation();pickP('${p.id}')">${on?'✓ Wählen':'Auswählen'}</button>`;
const dTile=(p,taker,canP,act)=>{
  const on=dSel===p.id&&canP,btn=taker?`<span class="dh-taken">✓ ${esc(clubs[taker].name)}</span>`:canP?dPickBtn(p,on):act?'<span class="dh-caption">Nicht wählbar</span>':'<span class="dh-caption">Verfügbar</span>';
  return `<article class="dh-player${on?' dh-selected':''}${taker?' dh-picked':''}">
    <button class="dh-player-profile" onclick="showP('${p.id}')" aria-label="Profil: ${esc(p.n)}">
      <div class="dh-player-top"><div class="av ${p.p} dh-portrait">${face(p,66)}</div><div class="dh-rating">${sb(p.s)}<small>Stärke</small></div></div>
      <span class="dh-player-name">${esc(p.n)}</span><span class="dh-player-meta">${PB(p)} <span>${p.a} J.</span></span>
    </button><div class="dh-player-action">${btn}</div></article>`
};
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
  const n=D.pick,r=Math.floor(n/LSZ),rd=r+1,cur=curClub(D),cc=clubs[cur],pks=Object.values(dpicks),byId={};(dsets.all||[]).forEach(p=>{byId[p.id]=p});
  const tkAll=new Set(pks.map(x=>x.pid)),rem=(dsets.all||[]).filter(p=>!tkAll.has(p.id)),roundTaken={};pks.filter(x=>x.n>=r*LSZ&&x.n<(r+1)*LSZ).forEach(x=>{roundTaken[x.pid]=x.club});
  const lastQ=pks.sort((a,b)=>b.n-a.n)[0],lp=lastQ&&byId[lastQ.pid],el=lastQ?Date.now()-lastQ.ts:1e9,anim=lastQ&&el>-2500&&el<2200?`animation:pkIn 1.1s ease-out both;animation-delay:-${Math.max(0,el)}ms`:'';
  const mineNow=!!c&&cur===c.id;let nxt=-1;if(c)for(let k=n+1;k<D.total;k++){if(ringAt(D,k)===c.id){nxt=k-n;break}}
  const lastL=lp?`<div class="dh-last" style="${anim}"><div class="dh-last-player"><span class="dh-caption">${lastQ.auto?'Letzter Auto-Pick':'Letzter Pick'}</span><button onclick="showP('${lp.id}')">${esc(lp.n)} <small>${PX(lp)} · ${lp.s}</small></button></div><span class="dh-last-club">${cn(lastQ.club)}</span></div>`:'';
  const head=`<section class="card dh-hero${mineNow?' dh-my-turn':''}"><div class="dh-hero-top"><div><span class="dh-kicker">${hcI('live')} Draft läuft</span><h2>Runde ${rd}<small> / ${NR}</small></h2></div><div class="dh-clock">${hcI('clock')}<span><small>Zeit verbleibend</small><strong id="dcd">${cdh(D.deadline-Date.now())}</strong></span></div></div>
      <div class="dh-progress-label"><span>Pick ${n+1}/${D.total}</span><span>${Math.round(n/D.total*100)} % abgeschlossen</span></div><div class="dh-progress" role="progressbar" aria-label="Draft-Fortschritt" aria-valuenow="${n}" aria-valuemax="${D.total}"><i style="width:${n/D.total*100}%"></i></div>
      <button class="dh-current" aria-label="Vereinsprofil: ${esc(cc.name)}" onclick="showC('${cur}')">${crest(cur,46)}<span class="dh-current-copy"><span class="dh-caption">${mineNow?'Dein Pick':'Am Zug'}</span><strong>${mineNow?'Du bist dran!':esc(cc.name)}</strong><small>${mineNow?esc(cc.name):cc.owner?esc(cc.mgr||'Manager'):'Computer'}</small></span></button>
      ${c?`<div class="dh-next"><span>${mineNow?'Wähle jetzt deinen Spieler':nxt>0?'Du bist in '+nxt+' Pick'+(nxt>1?'s':'')+' dran':'Du hast keinen Pick mehr'}</span><span>Mein Kader <b>${c.players.length}/${NR}</b></span></div>`:''}</section>${lastL}
      ${draftErr?`<div class="card dh-error"><span>${esc(draftErr)}</span><button onclick="draftErr='';maybeDraft();render()">Erneut</button></div>`:''}`;
  // Auswahl der Runde
  const set=roundSet(r,dsets.all||[],pks.map(x=>({n:x.n,pid:x.pid}))),srt={pos:(a,b)=>POSO[a.p]-POSO[b.p]||b.s-a.s,str:(a,b)=>b.s-a.s,age:(a,b)=>a.a-b.a||b.s-a.s}[dSort],list=set.slice().sort(srt),cs=clubs;
  const ok=p=>mineNow&&!roundTaken[p.id]&&canPick(c,p,rem,cs,D.ring),nOk=mineNow?list.filter(ok).length:0;
  const left=list.filter(p=>!roundTaken[p.id]).length;
  const body=dView==='tile'?`<div class="dh-grid">${list.map(p=>dTile(p,roundTaken[p.id],ok(p),mineNow)).join('')}</div>`:`<div class="dh-list lst">${list.map(p=>roundTaken[p.id]?prow(p,'<span class="dh-taken">✓ '+esc(clubs[roundTaken[p.id]].name)+'</span>','','dim'):prow(p,ok(p)?dPickBtn(p,dSel===p.id):mineNow?'<span class="dh-caption">Nicht wählbar</span>':'','','')).join('')}</div>`;
  const setCard=`<section class="card dh-panel dh-selection">${dTitle('people','Spielerauswahl',left+' von '+list.length+' frei')}<div class="dh-toolbar"><div class="dh-segment" aria-label="Ansicht"><button aria-pressed="${dView==='tile'}" class="${dView==='tile'?'on':''}" onclick="dView='tile';render()">Kacheln</button><button aria-pressed="${dView==='list'}" class="${dView==='list'?'on':''}" onclick="dView='list';render()">Liste</button></div><select aria-label="Sortierung" onchange="dSort=this.value;render()">${[['pos','Position'],['str','Stärke'],['age','Alter']].map(([k,l])=>`<option value="${k}" ${dSort===k?'selected':''}>${l}</option>`).join('')}</select></div>
    ${mineNow?`<div class="dh-hint">${nOk?'Tippe auf „Auswählen“ und bestätige mit „✓ Wählen“.':'Aus dieser Auswahl kannst du niemanden mehr nehmen.'}</div>${nOk?'':`<button class="pri dh-wide" onclick="pickAuto()">Automatisch wählen</button>`}`:''}${body}</section>`;
  // Kader
  const sq=dSq==='my'?c:clubs[dSq],cnt=sq?cntOf(sq.players):null,grp=k=>sq?sq.players.filter(p=>p.p===k).sort((a,b)=>b.s-a.s).map(p=>`<button class="dh-roster-player" onclick="showP('${p.id}')"><span>${esc(p.n)} <small>${PX(p)}</small></span>${sb(p.s)}</button>`).join(''):'';
  const sqCard=`<div class="dh-roster"><div class="dh-toolbar"><button class="${dSq==='my'?'on':''}" onclick="dSq='my';render()">Mein Kader</button><select aria-label="Anderen Kader ansehen" onchange="dSq=this.value;render()"><option value="my">Andere Kader …</option>${IDS.filter(id=>!c||id!==c.id).map(id=>`<option value="${id}" ${dSq===id?'selected':''}>${esc(clubs[id].name)}</option>`).join('')}</select></div>`+(sq?`<div class="dh-roster-heading"><b>${esc(sq.name)}</b><span>${sq.players.length}/${NR} gewählt</span></div><div class="dh-counts">${[['GK','TW'],['DEF','ABW'],['MID','MF'],['FWD','ST']].map(([k,l])=>`<div><span>${l}</span><b>${cnt[k]}<small>/${MIND[k]}</small></b></div>`).join('')}</div>`+[['GK','Torhüter'],['DEF','Abwehr'],['MID','Mittelfeld'],['FWD','Angriff']].map(([k,l])=>`<div class="dh-position-heading">${l} <span>${cnt[k]}, empfohlen ${MIND[k]}${k==='GK'?', Pflicht 1':''}</span></div>${grp(k)||'<div class="dh-caption">Noch niemand gewählt</div>'}`).join(''):'<div class="dh-caption">Du hast noch keinen Verein.</div>')+`</div>`;
  const rows=[];for(let k=r*LSZ;k<(r+1)*LSZ;k++){const id=ringAt(D,k),q=pks.find(x=>x.n===k),p=q&&byId[q.pid],isC=k===n;
    rows.push(`<div class="dh-order-row${isC?' dh-order-active':''}"><span class="dh-order-num">${k-r*LSZ+1}</span><div class="dh-order-club">${cn(id)}${clubs[id].owner?`<small>${esc(clubs[id].mgr||'')}</small>`:''}</div><div class="dh-order-status">${p?`<button onclick="showP('${p.id}')">${esc(p.n)} <small>${PX(p)} · ${p.s}</small></button>`:isC?'<b>Am Zug</b>':'<span class="dh-caption">Wartet</span>'}</div></div>`)}
  return dWrap(`${head}${setCard}${acc('dro','Reihenfolge Runde '+rd,rows.join(''),'')}${acc('dsq','Kader ansehen',sqCard,'')}${acc('drl','So funktioniert der Draft',rules,'')}${isAdm()?acc('dad','Admin',`<p class="dh-caption">Bricht den Draft ab und setzt alles zurück. Danach startest du ihn in der Lobby neu.</p><div class="dh-actions"><button class="pri" onclick="skipDraft()">Draft überspringen (alle Picks automatisch)</button><button class="bad" onclick="admDraftReset()">Draft abbrechen und neu starten</button></div>`,''):''}`)
}
