/* Shared competition presentation and historical data. Only completed results count. */
const hcCompetitionNav=active=>`<div class="hc-comp-nav" role="navigation" aria-label="Wettbewerbe">${[['table','Liga','chart'],['cup','Pokal','trophy'],['supercup','Supercup','trophy']].map(([key,l,icon])=>`<button class="${key===active?'on':''}" aria-pressed="${key===active}" onclick="go('${key}')">${hcI(icon)}<span>${l}</span></button>`).join('')}</div>`;
const hcCupComplete=r=>!!r&&(!r.ko||Date.now()>=r.ko+LIVE);
const hcCupWinner=C=>C?.win&&(!C.rd?.[CUPK]?.ko||hcCupComplete(C.rd[CUPK]))?C.win:null;
const hcKnockoutWinner=m=>m[2]>m[3]?m[0]:m[3]>m[2]?m[1]:Array.isArray(m[6])?m[6][0]>m[6][1]?m[0]:m[1]:null;
function hcCupProgress(C,c){
  const n=+C?.season||S?.season||1,done=[];for(let k=1;k<=CUPK;k++)if(hcCupComplete(C?.rd?.[k]))done.push(k);
  let eliminated=0,free=false;
  if(c)for(const k of done){const r=C.rd[k],m=(r.ms||[]).find(m=>m[0]===c.id||m[1]===c.id);if(k===1&&r.bye?.includes(c.id))free=true;if(m&&hcKnockoutWinner(m)&&hcKnockoutWinner(m)!==c.id){eliminated=k;break}}
  const winner=hcCupWinner(C),completed=winner?CUPK:done.length,next=completed<CUPK?completed+1:0,round=next?CUPN[next-1]:CUPN[CUPK-1],ko=next?(C?.kos?.[next]||C?.rd?.[next]?.ko):null;
  const status=winner?(c?.id===winner?'Pokalsieger':eliminated?'Ausgeschieden · '+CUPN[eliminated-1]:'Pokal beendet'):eliminated?'Ausgeschieden · '+CUPN[eliminated-1]:free&&completed===1?'Freilos · Runde 2':next?'Im Wettbewerb · '+round:'Pokal beendet';
  return{n,completed,next,round,ko,eliminated,free,winner,status};
}
function hcActiveSupercup(){return FRS.filter(f=>f.sc&&(f.st==='accepted'||f.r&&f.ko+LIVE>Date.now())).sort((a,b)=>a.ko-b.ko)[0]||null}
function hcCompetitionCalendar(c,compact=false){
  const C=cupCur(),cp=hcCupProgress(C,c),sc=hcActiveSupercup(),ownSC=sc&&c&&(sc.from===c.id||sc.to===c.id),cupRelevant=cp.next&&!cp.eliminated&&cp.ko;
  if(compact&&!cupRelevant&&!ownSC)return'';
  const date=(ko,fall)=>S?.paused?'Liga pausiert':ko?hcKickoff(ko)+' Uhr':fall;
  const row=(key,title,label,value)=>`<button class="hc-comp-calendar-row" onclick="go('${key}')"><span class="hc-comp-cal-icon">${hcI('trophy')}</span><span><b>${title}</b><small>${esc(label)}</small></span><span class="hc-comp-cal-date">${esc(value)}</span>${hcI('arrow')}</button>`;
  const cupRow=!compact||cupRelevant?row('cup','Pokal',cp.status,cp.next?date(cp.ko,'Nach Spieltag '+CUPMD[cp.next-1]):'Beendet'):'';
  const scText=sc?(clubs[sc.from]?.name||sc.fn||'–')+' – '+(clubs[sc.to]?.name||sc.tn||'–'):'Meister gegen Pokalsieger';
  const scRow=!compact||ownSC?row('supercup','Supercup',scText,sc?date(sc.ko,'Termin offen'):'Nach Saisonende'):'';
  return `<section class="hc-comp-calendar${compact?' compact':''}" aria-label="Weitere Wettbewerbe"><div class="hc-game-list-heading"><b>Weitere Wettbewerbe</b></div>${cupRow}${scRow}</section>`;
}
function hcCompetitionLeaders(matches, label){
  const players={};
  for(const m of matches)for(const e of (m[4]||[])){const kind=e[1];if(!['g','y','r'].includes(kind))continue;
    const add=(id,name,club,key)=>{if(!id)return;const x=players[id]||(players[id]={id,n:name||id,club,g:0,a:0,y:0,r:0});x.club=club;x[key]++};
    const club=e[2]?m[1]:m[0];add(e[3],e[4],club,kind);if(kind==='g')add(e[5],e[6],club,'a');
  }
  const row=(x,k,i)=>`<button class="hc-comp-leader" onclick="showP('${esc(x.id)}')"><span>${i+1}.</span>${crest(x.club,23)}<span><b>${esc(x.n)}</b><small>${esc(clubs[x.club]?.name||x.club)}</small></span><b>${x[k]}</b></button>`;
  const cards=[['g','Torjäger'],['a','Vorlagengeber'],['y','Gelbe Karten'],['r','Platzverweise']];
  return `<div class="hc-comp-leaders" aria-label="${esc(label)} Statistiken">${cards.map(([k,t])=>{const a=Object.values(players).filter(x=>x[k]>0).sort((a,b)=>b[k]-a[k]||a.n.localeCompare(b.n)).slice(0,10);return `<div class="card"><b>${t} · ${esc(label)}</b>${a.length?a.map((x,i)=>row(x,k,i)).join(''):'<p class="mut">Noch keine Einträge.</p>'}</div>`}).join('')}</div>`;
}
function hcLeagueArchiveTables(FP,cs,T){
  return Object.fromEntries([1,2,3].map(l=>[l,IDS.filter(id=>lgOf(id)===l).sort((a,b)=>(FP[a]||99)-(FP[b]||99)).map(id=>({id,n:cs[id].name,pos:FP[id],pts:T[id].pts,gf:T[id].gf,ga:T[id].ga}))]));
}
function hcLeagueChampions(lg){
  const map=new Map();for(const a of ARC){const rows=a.tables?.[lg]||(lg===1?a.tab:[]),w=(rows||[]).find(r=>+r.pos===1);if(w)map.set(+a.season,{season:+a.season,id:w.id,name:w.n})}
  if(lg===1)for(const w of S?.hof||[])if(!map.has(+w.season))map.set(+w.season,w);
  return [...map.values()].filter(x=>x.season>0&&x.id).sort((a,b)=>b.season-a.season);
}
