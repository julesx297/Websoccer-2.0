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
      const n1=upd(cs[h],e1,hg-ag,'cup'),n2=upd(cs[a],e2,ag-hg,'cup');[cs[h],cs[a]].forEach(c=>c.players.forEach(p=>train(p,null,eLv(c.mg,'co'),devFocus(p,c.mg?.tf))));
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
const cupShow=(k,i)=>{const C=cupCur(),r=C&&C.rd&&C.rd[k];if(!r)return;const key='C'+C.season+'_'+k;FX[key]={md:'Pokal · '+CUPN[k-1],ko:r.ko,r:r.ms};const m=r.ms[i];showM(key,m[0],m[1])};
const cupHTML=c=>{
  const C=cupCur();
  let h=`<div class="card"><b>🏆 Pokal Saison ${S.season}</b><div class="mut" style="margin-top:4px">K.-o.-System mit Elfmeterschießen, gespielt sonntags um 18:00 Uhr. Runde 1 nach Spieltag ${CUPMD[0]} (32 Vereine spielen, 16 haben ein Freilos), dann Runde 2 nach Spieltag ${CUPMD[1]}, Achtelfinale nach ${CUPMD[2]}, Viertelfinale nach ${CUPMD[3]}, Halbfinale nach ${CUPMD[4]}, Finale nach ${CUPMD[5]}. Alle drei Ligen spielen im selben Pokal. Gespielt wird mit voller Wirkung: Fitness, Verletzungen und Sperren zählen. Siegprämien je gewonnener Runde (zusätzlich zu Sponsoren; keine Prämie für ein Freilos): ${CUPPZ.map((p,i)=>CUPN[i]+' '+eur(p)).join(', ')}.</div></div>`;
  if(C&&C.win)h+=`<div class="card"><b>Pokalsieger: ${cn(C.win)} 🏆</b></div>`;
  for(let k=1;k<=CUPK;k++){
    const r=C&&C.rd&&C.rd[k],ko=C&&C.kos&&C.kos[k];
    h+=`<div class="card"><div class="row" style="justify-content:space-between"><b>${CUPN[k-1]}</b><span class="mut">${ko?new Date(ko).toLocaleString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+' Uhr':'Termin offen'}</span></div>`;
    if(r){h+=(r.bye&&r.bye.length?`<div class="mut" style="margin:4px 0">Freilos: ${r.bye.map(cn).join(', ')}</div>`:'')+r.ms.map((m,i)=>{const s=mstate({ko:r.ko},m),t=s.st==='pre'?'– : –':s.hg+' : '+s.ag+(s.st==='fin'&&m[6]?' ('+m[6][0]+':'+m[6][1]+')':'');return`<div class="match" style="cursor:pointer" onclick="cupShow(${k},${i})"><span>${cn(m[0])}</span><b>${t}</b><span>${cn(m[1])}</span></div>`}).join('')}
    else h+=`<div class="mut" style="margin-top:4px">${k===1?'Auslosung zum Termin.':'Die Paarungen stehen nach der vorigen Runde fest.'}</div>`;
    h+='</div>'}
  return h};
