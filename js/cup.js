/* Pokal: 6 K.-o.-Runden, Sonntag 18:00; Finale vor dem letzten Ligaspieltag. */
let CUPS={};
const CUPMD=[4,9,14,19,24,27],CUPN=['Runde 1','Runde 2','Achtelfinale','Viertelfinale','Halbfinale','Finale'],CUPPZ=[4e5,8e5,13e5,2e6,33e5,65e5],CUPK=CUPN.length;
function sunKO(after){const b=berlinParts(after);let best=Infinity;for(let i=0;i<9;i++){const dt=new Date(Date.UTC(+b.year,b.month-1,+b.day+i));if(dt.getUTCDay()!==0)continue;const ts=berlinTs(dt.getUTCFullYear(),dt.getUTCMonth()+1,dt.getUTCDate(),18,0);if(ts>after&&ts<best)best=ts}return best}
const cupCur=()=>S?CUPS['s'+S.season]:null;
async function cupHook(st){
  const k=CUPMD.indexOf(st.md)+1;if(!k)return;
  const ref=db.doc('cup/s'+st.season),cur=(await ref.get()).data()||{season:st.season,kos:{},rd:{},cur:0,alive:[],win:''};
  cur.kos=cur.kos||{};cur.kos[k]=sunKO(st.nextSim);await ref.set(cur)}
const cupShoot=()=>{let a=0,b=0;for(let i=0;i<5;i++){if(Math.random()<.76)a++;if(Math.random()<.76)b++}while(a===b){if(Math.random()<.76)a++;if(Math.random()<.76)b++}return[a,b]};
let cupBusy=false;
async function maybeCup(){
  if(cupBusy||!db||!S||S.paused||!S.season)return;
  const C=cupCur();if(!C||C.win)return;
  const k=(C.cur||0)+1;if(k>CUPK||!C.kos||!C.kos[k]||Date.now()<C.kos[k]-PRE)return;
  cupBusy=true;
  try{
    const lk=await db.doc('game/lock').acquire({holder:me,ttlMs:120000});if(!lk.acquired)return;
    const ref=db.doc('cup/s'+S.season),C0=cp((await ref.get()).data()),kk=(C0.cur||0)+1;
    if(kk!==k||C0.win)return;
    let pairs,bye=[],alive;
    if(k===1){const a=IDS.slice().sort(()=>Math.random()-.5);const g1=NC-Math.pow(2,Math.floor(Math.log2(NC)));bye=a.slice(0,NC-2*g1);const p=a.slice(NC-2*g1);pairs=[];for(let i=0;i<p.length;i+=2)pairs.push([p[i],p[i+1]]);alive=bye.slice()}
    else{const a=C0.alive.slice().sort(()=>Math.random()-.5);pairs=[];for(let i=0;i<a.length;i+=2)pairs.push([a[i],a[i+1]]);alive=[]}
    const ids=[...new Set(pairs.flat())],cs={};
    for(const id of ids){cs[id]=cp((await db.doc('clubs/'+id).get()).data());cs[id].id=id;devNormalizeClub(cs[id],C0.kos[k]);cs[id].players.forEach(p=>{ensure(p);devBirthday(p,C0.kos[k])})}
    const oldSy=Object.fromEntries(ids.map(id=>[id,cp(cs[id].mg?.sy||null)])),spfacts={};PEND=[];AUTOF=true;const ms=[];
    try{for(const[h,a]of pairs){
      const H=rate(cs[h]),A=rate(cs[a]),sm=simMatch(cs[h],cs[a],[H,A],null);let hg,ag,e1,e2,cms=null;
      if(sm){hg=sm.hg;ag=sm.ag;e1=sm.eh;e2=sm.ea;cms=sm.ms}else{hg=pois(cl(1.54*Math.pow(H.att/A.def,3)*A.gx,.2,4.5));ag=pois(cl(1.4*Math.pow(A.att/H.def,3)*H.gx,.2,4.5));e1=stat(cs[h],hg,0);e2=stat(cs[a],ag,1)}
      const n1=upd(cs[h],e1,hg-ag,'cup'),n2=upd(cs[a],e2,ag-hg,'cup');hcRecordCleanSheet(e1,ag);hcRecordCleanSheet(e2,hg);[cs[h],cs[a]].forEach(c=>c.players.forEach(p=>train(p,null,eLv(c.mg,'co'),devFocus(p,c.mg?.tf))));
      let pen=null,w=hg>ag?h:a;if(hg===ag){pen=cupShoot();w=pen[0]>pen[1]?h:a}
      spfacts[h]=syFacts(hg,ag,e1,w===h,true,true);spfacts[a]=syFacts(ag,hg,e2,w===a,true,false);ms.push([h,a,hg,ag,[...e1,...e2].sort((x,y)=>x[0]-y[0]),[n1,n2],pen,cms]);alive.push(w)}
    }finally{AUTOF=false}
    PEND.forEach(x=>{if(x.i)x.p.inj=Math.max(x.p.inj||0,x.i);if(x.s)x.p.sus=Math.max(x.p.sus||0,x.s)});PEND=[];
    for(const m of ms){const w=m[6]?(m[6][0]>m[6][1]?m[0]:m[1]):(m[2]>m[3]?m[0]:m[1]);cs[w].budget+=CUPPZ[k-1];lgAdd(cs[w],'Pokal '+CUPN[k-1]+': Prämie',CUPPZ[k-1]);
      [m[0],m[1]].forEach(id=>syCup(cs[id],k,id===w,id===m[0],spfacts[id]));
      [m[0],m[1]].forEach(id=>{const c=cs[id];if(c.owner){const mm=MGD(c),o=id===m[0]?m[1]:m[0];mm.news.unshift('Pokal '+CUPN[k-1]+': '+(w===id?'Weiter! ':'Ausgeschieden. ')+m[2]+':'+m[3]+(m[6]?' ('+m[6][0]+':'+m[6][1]+' i. E.)':'')+' gegen/vs '+cs[o].name+(w===id?'. Prämie '+eur(CUPPZ[k-1])+'.':'.'));mm.news=mm.news.slice(0,8);c.mg=mm}}) }
    for(const id of ids){const c=cs[id];const f=cp((await db.doc('clubs/'+id).get()).data());const upd_={players:c.players,budget:c.budget,led:c.led||f.led||[]};if(c.mg){upd_.mg=Object.assign(cp(f.mg||{}),c.mg.news?{news:c.mg.news}:{});if(f.mg?.sy&&c.mg.sy)upd_.mg.sy=syMergeProgress(f.mg.sy,c.mg.sy,oldSy[id])}await db.doc('clubs/'+id).update(upd_)}
    C0.rd=C0.rd||{};C0.rd[k]={ko:C0.kos[k],ms,bye};C0.cur=k;C0.alive=alive;if(k===CUPK)C0.win=alive[0];
    await ref.set(C0);ms.forEach(m=>{const w=m[6]?(m[6][0]>m[6][1]?m[0]:m[1]):(m[2]>m[3]?m[0]:m[1]),l=w===m[0]?m[1]:m[0];feed(`🏆 Pokal ${CUPN[k-1]}: ${cs[w].name} schlägt ${cs[l].name} ${m[2]}:${m[3]}${m[6]?' ('+m[6][0]+':'+m[6][1]+' i. E.)':''}.`,'c',(C0.kos[k]||Date.now())+LIVE)});if(k===CUPK&&cs[alive[0]])feed(`🏆 ${cs[alive[0]].name} ist Pokalsieger der Saison ${S.season}!`,'c',(C0.kos[k]||Date.now())+LIVE);
  }catch(e){console.error('Pokal',e)}finally{cupBusy=false;AUTOF=false}
}
let HCCUP_SEASON=0,HCCUP_ROUND=0,HCCUP_VIEW='matches';
const cupShow=(k,i,season=S.season)=>{const C=CUPS['s'+season],r=C?.rd?.[k];if(!r?.ms?.[i])return;const key='C'+C.season+'_'+k;FX[key]={md:'Pokal · '+CUPN[k-1],ko:r.ko,r:r.ms};const m=r.ms[i];showM(key,m[0],m[1])};
const hcCupSeasonSet=v=>{HCCUP_SEASON=+v||0;HCCUP_ROUND=0;render()};
const hcCupRoundSet=k=>{HCCUP_ROUND=k;HCCUP_VIEW='matches';render()};
const hcCupViewSet=v=>{HCCUP_VIEW=v;render()};
function hcCupMatchRow(m,i,r,k,n,c){
  const s=mstate({ko:r.ko},m),winner=s.st==='fin'?hcKnockoutWinner(m):null,
    score=s.st==='pre'?'– : –':s.hg+' : '+s.ag,pen=s.st==='fin'&&m[6]?m[6].join(':')+' i. E.':'',
    team=id=>`<button class="hc-comp-team${winner===id?' winner':''}" onclick="showC('${id}')">${crest(id,30)}<b>${esc(clubs[id]?.name||id)}</b></button>`;
  return `<article class="hc-knockout-row${c&&[m[0],m[1]].includes(c.id)?' own':''}">${team(m[0])}<button class="hc-knockout-score" onclick="cupShow(${k},${i},${n})"><b>${score}</b><small>${s.st==='pre'?'Anstoß':s.st==='live'?'LIVE '+s.min+"′":pen||'Beendet'}</small></button>${team(m[1])}</article>`;
}
function cupHTML(c){
  const season=HCCUP_SEASON||S.season,C=CUPS['s'+season],pr=hcCupProgress(C,c),rr=HCCUP_ROUND||pr.next||CUPK,
    k=cl(rr,1,CUPK),r=C?.rd?.[k],complete=hcCupComplete(r),ko=C?.kos?.[k]||r?.ko,
    seasons=[...new Set([+S.season,...Object.values(CUPS).map(x=>+x.season).filter(n=>n>0)])].sort((a,b)=>b-a),
    matches=Object.values(C?.rd||{}).filter(hcCupComplete).flatMap(x=>x.ms||[]);
  const seasonSelect=`<label class="hc-comp-season"><small>SAISON</small><select aria-label="Pokalsaison wählen" onchange="hcCupSeasonSet(this.value)">${seasons.map(n=>`<option value="${n===S.season?0:n}" ${n===season?'selected':''}>Saison ${n}${n===S.season?' · aktuell':''}</option>`).join('')}</select></label>`;
  const header=`<div class="hc-comp-hero cup"><img src="img/history/cup.webp" alt="" loading="eager"><div><small>48 VEREINE · K.-O.-SYSTEM</small><h2>Pokal</h2><b>${esc(pr.status)}</b><span>${pr.completed} / 6 Runden abgeschlossen</span></div></div>`;
  const winner=pr.winner?`<div class="card hc-comp-winner" onclick="showC('${pr.winner}')">${hcI('trophy')}${crest(pr.winner,40)}<span><small>POKALSIEGER · SAISON ${season}</small><b>${esc(clubs[pr.winner]?.name||pr.winner)}</b></span></div>`:'';
  const tabs=`<div class="hc-comp-rounds" role="group" aria-label="Pokalrunde">${CUPN.map((n,i)=>`<button class="${k===i+1?'on':''}" aria-pressed="${k===i+1}" onclick="hcCupRoundSet(${i+1})"><small>${hcCupComplete(C?.rd?.[i+1])?'✓':i+1}</small>${esc(n)}</button>`).join('')}</div>`;
  const modes=`<div class="hc-comp-view"><button class="${HCCUP_VIEW==='matches'?'on':''}" onclick="hcCupViewSet('matches')">Rundenergebnisse</button><button class="${HCCUP_VIEW==='stats'?'on':''}" onclick="hcCupViewSet('stats')">Pokalstatistiken</button></div>`;
  const state=ko?S.paused&&season===S.season&&!complete?'Liga pausiert':hcKickoff(ko)+' Uhr':'Termin nach Ligaspieltag '+CUPMD[k-1];
  const body=HCCUP_VIEW==='stats'?hcCompetitionLeaders(matches,'Pokal'):`<section class="card hc-comp-round-card"><div class="hc-game-list-heading"><b>${CUPN[k-1]}</b><span>${esc(state)}</span></div><div class="hc-comp-round-meta"><b>Siegprämie ${eur(CUPPZ[k-1])}</b><small>${r?.ms?.length? r.ms.length+' Begegnungen':k===1?'32 Vereine · 16 Freilose':'Auslosung am Spieltermin'}</small></div>${r?.bye?.length?`<div class="hc-comp-byes"><b>Freilose</b>${r.bye.map(id=>`<button onclick="showC('${id}')">${crest(id,20)}${esc(clubs[id]?.name||id)}</button>`).join('')}</div>`:''}${r?.ms?.length?r.ms.map((m,i)=>hcCupMatchRow(m,i,r,k,season,c)).join(''):'<p class="mut">Die Paarungen werden erst zum Termin ausgelost. Es stehen noch keine Ergebnisse fest.</p>'}</section>`;
  const rules=acc('hc-cup-rules','Modus und Preisgelder',`<div class="mut">Alle drei Ligen spielen im selben Pokal. Bei Gleichstand entscheidet das Elfmeterschießen. Fitness, Verletzungen und Sperren zählen. Der Pokalsieger qualifiziert sich für den Supercup.</div>${CUPN.map((n,i)=>`<div class="match"><span>${n} · nach Spieltag ${CUPMD[i]}</span><b>${eur(CUPPZ[i])}</b></div>`).join('')}<small class="mut">Siegprämien je gewonnener Runde; keine Prämie für ein Freilos. Aufstellungsfrist ${PRE_MINUTES} Minuten vor Anpfiff.</small>`);
  return `<div class="hc-competition-page">${hcCompetitionNav('cup')}${header}${seasonSelect}${winner}${modes}${tabs}${body}${rules}</div>`;
}
function hcCupLiveHTML(c){
  const C=cupCur(),n=C?.season;if(!C||S.paused)return'';
  const rows=[];for(let k=1;k<=CUPK;k++){const r=C.rd?.[k];if(r?.ko&&Date.now()>=r.ko-PRE&&Date.now()<r.ko+LIVE+60000&&r.ms?.length)rows.push(`<div class="card hc-comp-round-card"><div class="hc-game-list-heading"><b>🏆 Pokal · ${CUPN[k-1]}</b><button onclick="go('cup')">Pokal ›</button></div>${r.ms.map((m,i)=>hcCupMatchRow(m,i,r,k,n,c)).join('')}</div>`)}
  return rows.join('');
}
