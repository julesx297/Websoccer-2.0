/* Season accounting is based on the match records, not on who still happens
   to be in the squad after contract releases and transfers. */
function hcSeasonMatches(season,before=Infinity,records=md){
  const days=new Map();
  for(const x of Object.values(records||{})){
    if(x?.season!==season||!Number.isInteger(+x.md)||x.md<1||x.md>NMD||x.md>=before||!Array.isArray(x.r))continue;
    days.set(+x.md,x);
  }
  return [...days.values()].sort((a,b)=>a.md-b.md);
}
async function hcRefreshSeasonResults(st){
  if(st.md>1&&(st.md===NMD||hcSeasonMatches(st.season,st.md).length<st.md-1)){
    const q=await db.collection('matches').get();for(const d of q.docs){const x=d.data();if(x?.season===st.season&&x.md<st.md)md[d.id]=x}
  }
  if(st.md===NMD){const cup=(await db.doc('cup/s'+st.season).get()).data();if(cup)CUPS['s'+st.season]=cup}
}
function hcSeasonTableRows(matches){
  const t=Object.fromEntries(IDS.map(id=>[id,{pts:0,gf:0,ga:0}]));
  for(const [h,a,hg,ag] of matches){if(!t[h]||!t[a])continue;t[h].gf+=hg;t[h].ga+=ag;t[a].gf+=ag;t[a].ga+=hg;if(hg>ag)t[h].pts+=3;else if(ag>hg)t[a].pts+=3;else{t[h].pts++;t[a].pts++}}
  return t
}
function hcClubMatchPlayers(matches){
  const byClub=new Map();
  function add(id,name,club,key){if(!id||!club)return;if(!byClub.has(club))byClub.set(club,new Map());const group=byClub.get(club),q=group.get(id)||{id,n:name||id,club,gp:0,gl:0,as:0};q[key]++;group.set(id,q)}
  for(const m of matches){
    for(let side=0;side<2;side++){const seen=new Set();for(const n of m[5]?.[side]||[]){if(n[0]&&!seen.has(n[0])){seen.add(n[0]);add(n[0],n[1],m[side],'gp')}}}
    for(const e of m[4]||[]){if(e[1]!=='g')continue;const club=+e[2]===1?m[1]:m[0];add(e[3],e[4],club,'gl');add(e[5],e[6],club,'as')}
  }
  return byClub
}
function hcSeasonScorers(matches,cs){
  const all=new Map(),byClub=hcClubMatchPlayers(matches);
  for(const [club,group] of byClub)for(const p of group.values()){
    const q=all.get(p.id)||{id:p.id,n:p.n,gl:0,as:0,clubs:{}};q.gl+=p.gl;q.as+=p.as;q.clubs[club]={gl:p.gl,as:p.as};all.set(p.id,q)
  }
  const best=(L,key)=>[...L].filter(p=>p[key]>0).sort((a,b)=>b[key]-a[key]||a.n.localeCompare(b.n,'de')||String(a.id).localeCompare(String(b.id))).slice(0,5).map(p=>{const club=p.club||Object.keys(p.clubs).sort((a,b)=>p.clubs[b][key]-p.clubs[a][key]||a.localeCompare(b))[0];return{id:p.id,n:p.n,club,c:cs[club]?.name||club,v:p[key]}});
  const clubRecords=Object.fromEntries(IDS.map(id=>{const a=[...(byClub.get(id)?.values()||[])];return[id,{gl:best(a,'gl'),as:best(a,'as'),players:a.map(({id,n,gp,gl,as})=>({id,n,gp,gl,as}))}]}));
  return {gl:best(all.values(),'gl'),as:best(all.values(),'as'),clubRecords}
}
function hcClubCareer(c,archives=ARC,league=md,cups=CUPS,now=Date.now()){
  const out=new Map(),recorded=new Set();
  function merge(p){if(!p.id)return;const q=out.get(p.id)||{id:p.id,n:p.n||p.id,gp:0,gl:0,as:0};q.gp+=p.gp||0;q.gl+=p.gl||0;q.as+=p.as||0;out.set(p.id,q)}
  for(const a of archives||[]){const rows=a.clubRecords?.[c.id]?.players;if(!Array.isArray(rows)||recorded.has(+a.season))continue;recorded.add(+a.season);rows.forEach(merge)}
  const m=[];for(const x of Object.values(league||{}))if(!recorded.has(+x.season)&&(!x.ko||now>=x.ko+LIVE))m.push(...(x.r||[]));
  for(const cup of Object.values(cups||{}))if(!recorded.has(+cup.season))for(const rd of Object.values(cup.rd||{}))if(!rd.ko||now>=rd.ko+LIVE)m.push(...(rd.ms||[]));
  for(const p of hcClubMatchPlayers(m).get(c.id)?.values()||[])merge(p);
  return [...out.values()].sort((a,b)=>(b.gl+b.as)-(a.gl+a.as)||b.gp-a.gp||a.n.localeCompare(b.n,'de'))
}
/* A compact, immutable end-of-season overview for the season recap. Rating
   averages and match records are derived from actual league matches while they
   are still available, rather than from the next season's current squad. */
function hcRecapLeagueStats(id,days){
  let games=0,w=0,d=0,l=0,gf=0,ga=0,clean=0,streak=0,unbeaten=0,best=null,noted=0;
  const ratings=new Map(),seen=new Set();
  for(const day of [...(days||[])].sort((a,b)=>a.md-b.md)){
    if(seen.has(+day.md))continue;seen.add(+day.md);
    const m=(day.r||[]).find(x=>x[0]===id||x[1]===id);if(!m||!Number.isFinite(m[2])||!Number.isFinite(m[3]))continue;
    const home=m[0]===id,for_=m[home?2:3],against=m[home?3:2],diff=for_-against;
    games++;gf+=for_;ga+=against;if(against===0)clean++;
    if(diff>0)w++;else if(diff===0)d++;else l++;
    if(diff>=0){streak++;unbeaten=Math.max(unbeaten,streak)}else streak=0;
    if(diff>0&&(!best||diff>best.gf-best.ga||(diff===best.gf-best.ga&&for_>best.gf)))best={opp:m[home?1:0],home,gf:for_,ga:against,md:+day.md};
    let hasNote=false;const playerSeen=new Set();
    for(const n of m[5]?.[home?0:1]||[]){
      if(!n?.[0]||playerSeen.has(n[0])||!Number.isFinite(+n[3])||+n[3]<1||+n[3]>10)continue;playerSeen.add(n[0]);hasNote=true;
      const r=ratings.get(n[0])||{id:n[0],n:n[1]||n[0],p:n[2]||'',sum:0,games:0};r.games++;r.sum+=+n[3];ratings.set(r.id,r)
    }
    if(hasNote)noted++;
  }
  const eligible=[...ratings.values()].filter(r=>r.games>=Math.ceil(NMD/2)).sort((a,b)=>b.sum/b.games-a.sum/a.games||b.games-a.games||a.n.localeCompare(b.n,'de')||String(a.id).localeCompare(String(b.id)));
  const p=eligible[0],potY=p?{id:p.id,n:p.n,p:p.p,avg:+(p.sum/p.games).toFixed(2),games:p.games}:null;
  return {games,w,d,l,gf,ga,clean,unbeaten,best,noted,potY}
}
function hcRecapStart(cs,st){
  if(st.md!==1)return;
  for(const id of IDS){
    const c=cs[id];if(!c||+c.mg?.recapBase?.season===st.season)continue;
    c.mg=c.mg||{};
    c.mg.recapBase={season:st.season,strengths:Object.fromEntries((c.players||[]).filter(p=>p?.id&&Number.isFinite(p.s)).map(p=>[p.id,p.s]))}
  }
}
function hcRecapSnapshot(st,days,cs){
  const result={};
  for(const id of IDS){
    if(!cs[id])continue;
    const players=(cs[id].players||[]).filter(p=>p?.id&&Number.isFinite(p.s)),strengths=Object.fromEntries(players.map(p=>[p.id,p.s]));
    const baseline=cs[id].mg?.recapBase,base=+baseline?.season===st.season?baseline.strengths:null;
    const deltas=base?players.filter(p=>Number.isFinite(base[p.id])).map(p=>({id:p.id,n:p.n,old:base[p.id],new:p.s,d:p.s-base[p.id]})).sort((a,b)=>b.d-a.d||a.n.localeCompare(b.n,'de')):null;
    const development=deltas?{compared:deltas.length,gains:deltas.filter(p=>p.d>0).length,best:deltas.find(p=>p.d>0)||null}:null;
    result[id]={...hcRecapLeagueStats(id,days),strengths,kader:players.length,avgStrength:players.length?+(players.reduce((t,p)=>t+p.s,0)/players.length).toFixed(1):null,development};
  }
  return result
}
function hcSeasonArchive(st,res,cs,positions){
  const days=hcSeasonMatches(st.season,st.md).concat({md:st.md,r:res}),league=days.flatMap(x=>x.r),cup=CUPS['s'+st.season],cupMatches=Object.values(cup?.rd||{}).flatMap(x=>x.ms||[]),T=hcSeasonTableRows(league),tables=hcLeagueArchiveTables(positions,cs,T);
  const all=[];for(const id of IDS)for(const p of floanAllPlayers(cs[id]))all.push({p,id});
  const mv=all.sort((a,b)=>(b.p.v||0)-(a.p.v||0))[0];
  return {season:st.season,endAt:st.nextSim+LIVE,recap:hcRecapSnapshot(st,days,cs),mv:mv?{id:mv.p.id,n:mv.p.n,c:cs[mv.id].name,club:mv.id,v:mv.p.v}:null,tab:tables[1],tables,...hcSeasonScorers(league.concat(cupMatches),cs),cup:cup?.win||'',matchCount:league.length,cupMatchCount:cupMatches.length};
}
function hcResetSeasonStats(p,season){
  if(!p||p.statSeason===season)return p;
  for(const k of ['gp','gl','as','mn','ys','rs','ij','yc','zn','nt','nn'])p[k]=0;
  p.ft=100;p.fm=70;p.statSeason=season;return p
}
function hcRecordCleanSheet(ev,goalsAgainst){
  if(goalsAgainst!==0)return;
  // A goalkeeper must have completed meaningful playing time, so a last-
  // minute substitution is not credited with a complete clean sheet.
  for(const p of ev?.played||[])if((ev.performance?.[p.id]?.pos||p?.p)==='GK'&&(ev.mins?.[p.id]??90)>=60){p.zn=(p.zn||0)+1;p.Zn=(p.Zn||0)+1}
}
const hcAuctionCurrentPlayer=(a,season=S?.season)=>{const p=cp(a.p);if(Number.isInteger(season)&&Number.isInteger(a.season)&&a.season<season)hcResetSeasonStats(p,season);return p};
