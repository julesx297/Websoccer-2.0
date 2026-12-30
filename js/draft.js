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
function autoPickS(club,offer){const c=cntOf(club.players),fc={};club.players.forEach(p=>{const f=PX(p);fc[f]=(fc[f]||0)+1});let best=null,bs=-1e9;
  for(const p of offer){const k=p.p,need=Math.max(0,TGT[k]-c[k]),over=Math.max(0,c[k]+1-TGT[k]),f=PX(p),dup=Math.max(0,(fc[f]||0)+1-(f==='GK'?2:3));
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
function splitLeagues(all){
  const by={GK:[],DEF:[],MID:[],FWD:[]};all.forEach(p=>by[p.p]&&by[p.p].push(p));
  Object.values(by).forEach(a=>a.sort((x,y)=>y.s-x.s||(x.id<y.id?-1:1)));
  const L1=lgIds(1),L3=lgIds(3),sq={},used=new Set();L1.concat(L3).forEach(id=>sq[id]=[]);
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
  dConfirm=false;if(!(isAdm()||!ADM))throw new Error('Nur der Admin kann den Draft starten');if(skip===true){if(!(isAdm()||!ADM))throw new Error('Nur der Admin kann den Draft überspringen');await skipLock()}
  const cur=(await db.doc('draft/state').get()).data();if(!cur||cur.status!=='lobby')throw new Error('Der Draft ist nicht startbereit');
  const ring=lgIds(2).slice().sort(()=>Math.random()-.5),sh=a=>a.slice().sort(()=>Math.random()-.5),first=sh(ring),ord=first.map(f=>[f].concat(sh(ring.filter(x=>x!==f))));
  let ex=[];try{ex=cp(((await db.doc('config/extra').get()).data()||{}).list||[])}catch(e){}
  const all=mkReal().concat(ex),sp=splitLeagues(all),dp=sp.dp;
  for(const id of Object.keys(sp.sq))await db.doc('clubs/'+id).update({players:sp.sq[id],lineup:{},bench:[],sp:[],lg:0});
  await db.doc('dsets/all').set({players:dp});
  await db.doc('game/stars').set({list:[]});await db.doc('market/reserve').set({list:sp.ex});
  const ms=dMin*60000;
  await db.doc('draft/state').set({status:'running',mode:'rounds',pick:0,total:LSZ*NR,rounds:NR,ring,ord,pickMs:ms,deadline:Date.now()+ms});
  toast('Der Draft läuft!');if(skip===true)await skipRun(true)});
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
const dTile=(p,taker,canP,act)=>{
  const on=dSel===p.id,btn=taker?`<span style="font-size:11px;font-weight:600;line-height:1.1">✓ ${esc(clubs[taker].name)}</span>`:canP?`<button class="${on?'on':'pri'}" style="min-height:0;width:100%;padding:5px 0;font-size:${on?13:16}px;line-height:1" onclick="event.stopPropagation();pickP('${p.id}')">${on?'✓ Wählen':'＋'}</button>`:act?'<span class="mut" style="font-size:10.5px">nicht wählbar</span>':'';
  return`<div onclick="showP('${p.id}')" style="min-width:0;position:relative;border:1px solid ${on?'var(--acc)':'var(--line)'};${on?'box-shadow:0 0 0 2px var(--acc) inset;':''}border-radius:12px;padding:6px 4px;text-align:center;background:var(--card,transparent);${taker?'opacity:.45;':''}"><div style="position:absolute;top:4px;right:4px;transform:scale(.85);transform-origin:top right">${sb(p.s)}</div><div class="av ${p.p}" style="margin:0 auto 2px;width:34px;height:34px">${face(p,34)}</div><div style="font-weight:700;font-size:12px;line-height:1.15;min-height:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(p.n)}</div><div class="mut" style="font-size:10.5px">${PX(p)} · ${p.a} J.</div><div style="margin-top:3px;min-height:26px;display:flex;align-items:center;justify-content:center">${btn}</div></div>`};
function draftHTML(c){
  const st=D?D.status:'off';
  const rules=`<div class="mut" style="font-size:13px">Im Draft stellt ihr eure Kader zusammen. Es gibt ${NR} Runden. In jeder Runde liegen ${SETN} Spieler zur Auswahl und jeder Verein wählt einen davon. Die Reihenfolge wird in jeder Runde neu ausgelost, und jeder Verein darf genau einmal als Erster wählen. Achte auf die Positionen: Du brauchst Torhüter, Abwehr, Mittelfeld und Angriff.</div>`;
  if(st==='lobby'){
    const humans=lgIds(2).filter(id=>clubs[id].owner).length;
    return`<div class="card"><h3 style="margin-top:0">Draft-Lobby</h3>${rules}<p>Alle Kader sind leer. ${humans} Manager sind dabei, die übrigen Vereine draften automatisch.</p><div class="row" style="margin-bottom:8px"><span class="mut">Zeit pro Pick</span><select id="dm" ${isAdm()||!ADM?"":"disabled"} onchange="dMin=+this.value">${[[1,'1 Minute'],[2,'2 Minuten'],[5,'5 Minuten'],[30,'30 Minuten'],[120,'2 Stunden']].map(([v,l])=>`<option value="${v}" ${v===dMin?'selected':''}>${l}</option>`).join('')}</select></div>${c?(!(isAdm()||!ADM)?'<div class="mut">Nur der Admin kann den Draft starten. Sobald er startet, geht es hier automatisch los.</div>':dConfirm?`<div class="row"><button class="pri" onclick="startDraft()">Ja, jetzt für alle starten</button>${isAdm()||!ADM?'<button onclick="startDraft(true)">Starten und sofort überspringen</button>':''}<button onclick="dConfirm=false;render()">Abbrechen</button></div>`:`<button class="pri" onclick="dConfirm=true;render()">Draft starten</button>`):'<div class="mut">Übernimm zuerst einen Verein im Tab „Verein wählen“.</div>'}</div><div class="card">${IDS.map(id=>`<div class="match"><span>${esc(clubs[id].name)}</span><span class="mut">${clubs[id].owner?esc(clubs[id].mgr||'Manager'):'Computer'}</span></div>`).join('')}</div>`}
  if(st!=='running'||D.pick===undefined)return'<div class="card">Kein Draft aktiv.</div>';
  const n=D.pick,r=Math.floor(n/LSZ),rd=r+1,cur=curClub(D),cc=clubs[cur],pks=Object.values(dpicks),byId={};(dsets.all||[]).forEach(p=>{byId[p.id]=p});
  const tkAll=new Set(pks.map(x=>x.pid)),rem=(dsets.all||[]).filter(p=>!tkAll.has(p.id)),roundTaken={};pks.filter(x=>x.n>=r*LSZ&&x.n<(r+1)*LSZ).forEach(x=>{roundTaken[x.pid]=x.club});
  const lastQ=pks.sort((a,b)=>b.n-a.n)[0],lp=lastQ&&byId[lastQ.pid],el=lastQ?Date.now()-lastQ.ts:1e9,anim=lastQ&&el>-2500&&el<2200?`animation:pkIn 1.1s ease-out both;animation-delay:-${Math.max(0,el)}ms`:'';
  const mineNow=!!c&&cur===c.id;let nxt=-1;if(c)for(let k=n+1;k<D.total;k++){if(ringAt(D,k)===c.id){nxt=k-n;break}}
  const lastL=lp?`<div class="mut" style="font-size:12.5px;margin-top:6px;${anim}">${lastQ.auto?'🤖':'✅'} ${cn(lastQ.club)} wählt <b style="color:var(--txt)" onclick="showP('${lp.id}')">${esc(lp.n)}</b> (${PX(lp)} · ${lp.s})</div>`:'';
  const head=`<div class="card" style="${mineNow?'border-color:var(--acc);box-shadow:0 0 0 2px var(--acc) inset':''}"><div class="row" style="justify-content:space-between"><span class="mut">Pick ${n+1}/${D.total} · Runde ${rd}/${NR}</span><span class="chip">⏱ <span id="dcd">${cdh(D.deadline-Date.now())}</span></span></div><div style="margin-top:4px;font-size:18px;font-weight:800">${mineNow?'🎯 Du bist dran!':(cc.owner?cn(cur)+' <span class="mut" style="font-weight:500">('+esc(cc.mgr||'Manager')+')</span>':esc(cc.name)+' <span class="mut" style="font-weight:500">(Computer)</span>')}</div>${c&&!mineNow?`<div class="mut" style="font-size:12.5px;margin-top:2px">${nxt>0?'Du bist in '+nxt+' Pick'+(nxt>1?'s':'')+' dran':'Du hast keinen Pick mehr'}</div>`:''}${lastL}${draftErr?`<div style="color:var(--bad);margin-top:6px">${esc(draftErr)} <button onclick="draftErr='';maybeDraft();render()">Erneut</button></div>`:''}</div>`;
  // Auswahl der Runde
  const set=roundSet(r,dsets.all||[],pks.map(x=>({n:x.n,pid:x.pid}))),srt={pos:(a,b)=>POSO[a.p]-POSO[b.p]||b.s-a.s,str:(a,b)=>b.s-a.s,age:(a,b)=>a.a-b.a||b.s-a.s}[dSort],list=set.slice().sort(srt),cs=clubs;
  const ok=p=>mineNow&&!roundTaken[p.id]&&canPick(c,p,rem,cs,D.ring),nOk=mineNow?list.filter(ok).length:0;
  const left=list.filter(p=>!roundTaken[p.id]).length;
  const body=dView==='tile'?`<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">${list.map(p=>dTile(p,roundTaken[p.id],ok(p),mineNow)).join('')}</div>`:`<div class="lst">${list.map(p=>roundTaken[p.id]?prow(p,'<span class="mut" style="font-size:12px">✓ '+esc(clubs[roundTaken[p.id]].name)+'</span>','','dim'):prow(p,ok(p)?`<button class="${dSel===p.id?'on':'pri'}" onclick="event.stopPropagation();pickP('${p.id}')">${dSel===p.id?'✓ Wählen':'＋'}</button>`:'','')).join('')}</div>`;
  const setCard=`<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><b>Auswahl Runde ${rd}</b><span class="mut">${left} von ${list.length} noch frei</span></div><div class="row" style="gap:6px;margin-bottom:8px"><button class="${dView==='tile'?'on':''}" onclick="dView='tile';render()">Kacheln</button><button class="${dView==='list'?'on':''}" onclick="dView='list';render()">Liste</button><select style="margin-left:auto" onchange="dSort=this.value;render()">${[['pos','Position'],['str','Stärke'],['age','Alter']].map(([k,l])=>`<option value="${k}" ${dSort===k?'selected':''}>Sortiert nach ${l}</option>`).join('')}</select></div>${mineNow?`<div class="mut" style="font-size:12.5px;margin-bottom:6px">${nOk?'Tippe ＋ und dann „✓ Wählen“.':'Aus dieser Auswahl kannst du niemanden mehr nehmen.'}</div>${nOk?'':`<button class="pri" style="margin-bottom:8px" onclick="pickAuto()">Automatisch wählen</button>`}`:''}${body}</div>`;
  // Kader
  const sq=dSq==='my'?c:clubs[dSq],cnt=sq?cntOf(sq.players):null,grp=k=>sq?sq.players.filter(p=>p.p===k).sort((a,b)=>b.s-a.s).map(p=>`<div class="match" onclick="showP('${p.id}')" style="cursor:pointer"><span>${esc(p.n)} <span class="mut">${PX(p)}</span></span>${sb(p.s)}</div>`).join(''):'';
  const sqCard=`<div class="card"><div class="row" style="gap:6px;margin-bottom:8px"><button class="${dSq==='my'?'on':''}" onclick="dSq='my';render()">Mein Kader</button><select style="flex:1" onchange="dSq=this.value;render()"><option value="my">Andere Kader …</option>${IDS.filter(id=>!c||id!==c.id).map(id=>`<option value="${id}" ${dSq===id?'selected':''}>${esc(clubs[id].name)}</option>`).join('')}</select></div>`+(sq?`<div class="mut" style="margin-bottom:6px"><b>${esc(sq.name)}</b> · ${sq.players.length}/${NR} gewählt</div>`+[['GK','Torhüter'],['DEF','Abwehr'],['MID','Mittelfeld'],['FWD','Angriff']].map(([k,l])=>`<div class="mut" style="font-size:12px;margin-top:8px">${l} (${cnt[k]}, empfohlen ${MIND[k]}${k==='GK'?', Pflicht 1':''})</div>${grp(k)||'<div class="mut" style="font-size:12px">–</div>'}`).join(''):'<div class="mut">Du hast noch keinen Verein.</div>')+`</div>`;
  const rows=[];for(let k=r*LSZ;k<(r+1)*LSZ;k++){const id=ringAt(D,k),q=pks.find(x=>x.n===k),p=q&&byId[q.pid],isC=k===n;
    rows.push(`<div class="match" style="${isC?'background:var(--chip);border-radius:8px;animation:pkPulse 1.2s infinite':''}"><span><span class="mut">${k-r*LSZ+1}.</span> ${cn(id)}${clubs[id].owner?` <span class="mut">(${esc(clubs[id].mgr||'')})</span>`:''}</span><span>${p?`<span onclick="showP('${p.id}')" style="cursor:pointer">${esc(p.n)} <span class="mut">${PX(p)}</span> ${sb(p.s)}</span>`:isC?'<b>am Zug …</b>':'<span class="mut">wartet</span>'}</span></div>`)}
  return`${head}${setCard}${acc('dro','Reihenfolge Runde '+rd,rows.join(''),'')}${acc('dsq','Kader ansehen',sqCard.replace(/^<div class="card">/,'<div>'),'')}${acc('drl','So funktioniert der Draft',rules,'')}${isAdm()?acc('dad','Admin',`<div class="mut" style="font-size:12px;margin:4px 0 8px">Bricht den Draft ab und setzt alles zurück. Danach startest du ihn in der Lobby neu.</div><button class="pri" onclick="skipDraft()">Draft überspringen (alle Picks automatisch)</button> <button class="bad" onclick="admDraftReset()">Draft abbrechen und neu starten</button>`,''):''}`}
