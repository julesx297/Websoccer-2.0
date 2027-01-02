/* Dynamic rivalries from completed competitive results and public player transfer
   histories. Never depend on manually selected legacy rivals or private offers.
   Pure snapshot calculation, shared by UI and the simulation; no extra writes. */
const HC_RIVAL_TRANSFER_MIN=30e6,HC_RIVAL_DEMAND_MAX=.05;
const hcRivalKey=(a,b)=>a<b?a+'|'+b:b+'|'+a;
const hcRivalLevel=n=>n>=70?'Hoch':n>=40?'Spürbar':'Im Entstehen';
function hcRivalDemand(n,meetings){
  return meetings>=2?Math.min(HC_RIVAL_DEMAND_MAX,Math.max(0,Math.round((n-30)/40*5)/100)):0
}
// Preserve baseline rounding; cap both the extra demand (relative, not percentage
// points) and the seats sold. Round only the extra to avoid giving +10 on a 1% uplift.
function hcRivalAttendance(base,capacity,bonus){
  base=Math.max(0,Math.min(+capacity||0,+base||0));
  return Math.min(+capacity||0,base+Math.floor(base*Math.max(0,Math.min(HC_RIVAL_DEMAND_MAX,+bonus||0))/10)*10)
}
function hcRivalLateWinner(r){
  if(Math.abs(r[2]-r[3])!==1)return 0;
  let h=0,a=0,last=0;
  const winner=r[2]>r[3]?0:1,events=(Array.isArray(r[4])?r[4]:[]).filter(e=>e[1]==='g').slice().sort((x,y)=>+x[0]-+y[0]);
  for(const e of events){
    const was=winner===0?h>a:a>h;
    if(+e[2]===0)h++;else if(+e[2]===1)a++;else return 0;
    if(!was&&(winner===0?h>a:a>h))last=+e[0];
    if(winner===0?h<=a:a<=h)last=0
  }
  return h===r[2]&&a===r[3]&&last>=85&&last<=120?last:0
}
function hcRivalriesData({state={},clubMap={},records={},cups={},archives=[],friendlies=[],players=[],now=Date.now(),before=Infinity}={}){
  const season=+state.season||1,active=Object.keys(clubMap).sort(),ids=new Set(active),pairs=new Map(),
    live=typeof LIVE!=='undefined'?LIVE:0,rounds=typeof NMD!=='undefined'?NMD:30,days=new Map();
  const valid=(h,a)=>h!==a&&ids.has(h)&&ids.has(a);
  const completed=(ko)=>!ko||Number.isFinite(+ko)&&now>=+ko+live;
  const allowed=(s,d)=>Number.isInteger(s)&&s>0&&(s<season||s===season&&d<before);
  const addPair=(h,a)=>{
    if(!valid(h,a))return null;
    const k=hcRivalKey(h,a);if(!pairs.has(k))pairs.set(k,{key:k,a:h<a?h:a,b:h<a?a:h,meetings:0,winsA:0,draws:0,winsB:0,events:[],score:0,bonus:0});
    return pairs.get(k)
  };
  const event=(p,s,d,ts,type,title,detail,points,h,a,link=null)=>{
    if(!p||!points)return;
    const age=season-s,weight=Math.max(0,1-age*.2),effective=Math.round(points*weight);
    p.events.push({s,d,ts:+ts||0,type,title,detail,points,effective,h,a,link})
  };
  const match=(r,s,d,ko,type,extra=0,detail='',link=null,titleRace=false)=>{
    if(!Array.isArray(r)||!valid(r[0],r[1])||!Number.isInteger(r[2])||!Number.isInteger(r[3])||r[2]<0||r[3]<0)return null;
    const [h,a,hg,ag]=r,p=addPair(h,a),signed=p.a===h?hg-ag:ag-hg,score=hg+':'+ag;
    p.meetings++;if(signed>0)p.winsA++;else if(signed<0)p.winsB++;else p.draws++;
    if(extra>0)event(p,s,d,ko,type,type==='supercup'?'Duell um den Supercup':'Pokalduell · '+detail,score+(r[6]&&Array.isArray(r[6])?' ('+r[6].join(':')+' i. E.)':''),extra,h,a,link);
    else if(Math.abs(hg-ag)<=1)event(p,s,d,ko,'close','Enges Ligaduell',score,3,h,a,link);
    const late=hcRivalLateWinner(r);if(late)event(p,s,d,ko,'late',`Spätes Siegtor in Minute ${late}`,score,12,h,a,link);
    if(titleRace)event(p,s,d,ko,'title','Direkte Konkurrenz um den Titel',score,10,h,a,link);
    return p
  };
  // Matchday documents are kept by season. Deduplicate by stable season/day.
  for(const x of Object.values(records||{})){
    const s=+x?.season,d=+x?.md;
    if(!allowed(s,d)||!Number.isInteger(d)||d<1||d>rounds||!completed(x.ko)||!Array.isArray(x.r))continue;
    const k=s+'_'+d,prev=days.get(k);if(!prev||x.r.length>prev.r.length)days.set(k,x)
  }
  const archiveMap=new Map((archives||[]).filter(a=>a&&Number.isInteger(+a.season)).map(a=>[+a.season,a]));
  const tableGroups=new Map(),stats=new Map();
  const tableGroup=s=>{
    if(tableGroups.has(s))return tableGroups.get(s);
    const group={};const ar=archiveMap.get(s);
    if(ar){for(const l of [1,2,3])for(const x of ar.tables?.[l]||(l===1?ar.tab:[])||[])if(ids.has(x.id))group[x.id]=l}
    else if(s===season){for(const id of active)group[id]=+clubMap[id].lg|| (typeof defLg==='function'?defLg(id):0)}
    tableGroups.set(s,group);return group
  };
  const st=s=>{
    if(!stats.has(s))stats.set(s,Object.fromEntries(active.map(id=>[id,{id,pts:0,gf:0,ga:0,played:0}])));
    return stats.get(s)
  };
  const ordered=[...days.values()].sort((x,y)=>+x.season-+y.season||+x.md-+y.md);
  for(const x of ordered){
    const s=+x.season,d=+x.md,T=st(s),group=tableGroup(s),rank={};
    for(const l of [1,2,3]){
      const teams=active.filter(id=>group[id]===l).map(id=>T[id]);
      // Do not infer a title race from sparse historical results or an empty table.
      if(teams.length<(typeof LSZ!=='undefined'?LSZ:16)||!teams.every(t=>t.played===d-1))continue;
      teams.sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.id.localeCompare(b.id));
      for(let i=0;i<teams.length;i++)rank[teams[i].id]={place:i+1,pts:teams[i].pts,leader:teams[0].pts,lg:l}
    }
    const seen=new Set(),played=[];
    for(const r of x.r){
      if(!Array.isArray(r)||!valid(r[0],r[1]))continue;const [h,a]=r,k=hcRivalKey(h,a);if(seen.has(k))continue;seen.add(k);
      const H=rank[h],A=rank[a],titleRace=d>=Math.ceil(rounds*.55)&&H&&A&&H.lg===A.lg&&H.place<=3&&A.place<=3&&Math.abs(H.pts-A.pts)<=3&&H.leader-Math.min(H.pts,A.pts)<=5;
      const p=match(r,s,d,x.ko,'league',0,'',{kind:'league',key:'s'+s+'_'+d,h,a},titleRace);if(p)played.push(r)
    }
    for(const [h,a,hg,ag] of played){
      T[h].played++;T[a].played++;T[h].gf+=hg;T[h].ga+=ag;T[a].gf+=ag;T[a].ga+=hg;
      if(hg>ag)T[h].pts+=3;else if(ag>hg)T[a].pts+=3;else{T[h].pts++;T[a].pts++}
    }
  }
  const cupDays=typeof CUPMD!=='undefined'?CUPMD:[4,9,14,19,24,27],cupNames=typeof CUPN!=='undefined'?CUPN:['Runde 1','Runde 2','Achtelfinale','Viertelfinale','Halbfinale','Finale'],cupSeen=new Set();
  for(const q of Object.values(cups||{}))for(const [k0,rd] of Object.entries(q?.rd||{})){
    const s=+q.season,k=+k0,d=cupDays[k-1]||0;
    if(!allowed(s,d)||k<1||k>cupNames.length||!completed(rd?.ko)||!Array.isArray(rd?.ms))continue;
    rd.ms.forEach((r,i)=>{
      if(!Array.isArray(r)||!valid(r[0],r[1]))return;
      const key=s+'_'+k+'_'+hcRivalKey(r[0],r[1]);if(cupSeen.has(key))return;cupSeen.add(key);
      const pts=k===cupNames.length?22:k===cupNames.length-1?18:k===cupNames.length-2?12:Math.abs(r[2]-r[3])<=1?8:6;
      match(r,s,d,rd.ko,'cup',pts,cupNames[k-1],{kind:'cup',season:s,round:k,index:i})
    })
  }
  // The Supercup has a permanent archive; deduplicate its live friendly-shaped
  // record against the archive. Ordinary friendlies never count.
  const sc=new Map();
  for(const q of state.schof||[])if(q?.id&&q.w&&Array.isArray(q.score)&&completed(q.ko))sc.set(q.id,q);
  for(const f of friendlies||[])if(f?.id&&f.sc&&f.w&&f.st==='played'&&f.r?.[0]&&completed(f.ko)&&!sc.has(f.id))sc.set(f.id,{...f,s:f.scs,score:f.r[0].slice(2,4)});
  for(const q of sc.values()){
    const s=+q.s;if(!allowed(s,rounds)||!valid(q.from,q.to))continue;
    match([q.from,q.to,...q.score,[],[],q.pen],s,rounds,q.ko,'supercup',14,'')
  }
  // The only transfer input is the player-profile history, which is already public.
  // Ignore loans, zero/low-value swaps, private bids and non-club signings; never
  // double count copied/loaned player records. Limit transfer contributions to 2
  // per pairing per season to prevent repeatedly trading one player for rivalry.
  const labels=new Map();
  for(const id of active){labels.set(id,id);const n=clubMap[id].name;if(n)labels.set(n,id);if(typeof RCL!=='undefined'&&RCL[id]?.[0])labels.set(RCL[id][0],id)}
  const tx=[],txSeen=new Set();
  for(const p of players||[])if(p?.id)for(const e of p.th||[]){
    const s=+e.s,d=+e.m,h=labels.get(e.f),a=labels.get(e.t);
    if(!Number.isInteger(d)||d<0||d>rounds||!(s>0&&Number.isInteger(s)&&(s<season||s===season&&d<=before))||!valid(h,a)||e.y==='L'||!Number.isFinite(+e.a)||+e.a<HC_RIVAL_TRANSFER_MIN)continue;
    const key=[p.id,s,d,h,a].join('|');if(txSeen.has(key))continue;txSeen.add(key);
    tx.push({p,e,s,d,h,a,key})
  }
  tx.sort((x,y)=>y.s-x.s||y.d-x.d||+y.e.a-+x.e.a||x.key.localeCompare(y.key));
  const counts=new Map();
  for(const x of tx){
    const k=x.s+'|'+hcRivalKey(x.h,x.a),n=counts.get(k)||0;if(n>=2)continue;counts.set(k,n+1);
    const p=addPair(x.h,x.a);event(p,x.s,x.d,0,'transfer','Großer Spielerwechsel: '+(x.p.n||'Spieler'),(+x.e.a/1e6).toLocaleString('de-DE',{maximumFractionDigits:2})+' Mio. €',8,x.h,x.a,null)
  }
  for(const p of pairs.values()){
    p.events.sort((a,b)=>b.s-a.s||b.d-a.d||b.ts-a.ts||b.points-a.points||a.title.localeCompare(b.title));
    p.score=Math.min(100,p.events.reduce((n,x)=>n+x.effective,0));p.bonus=hcRivalDemand(p.score,p.meetings);
    p.since=p.events.length?Math.min(...p.events.map(e=>e.s)):0;
    p.kind=p.events.some(e=>e.type==='title'&&e.effective>0)?'Titelrivalität':p.events.some(e=>['cup','supercup'].includes(e.type)&&e.effective>0)?'Pokalrivalität':p.events.some(e=>e.type==='transfer'&&e.effective>0)?'Transferrivalität':'Sportliche Rivalität'
  }
  return pairs
}
function hcRivalrySnapshot(state=S,clubMap=clubs,free=pool,now=Date.now(),before=Infinity){
  const all=Object.values(clubMap||{}).flatMap(c=>typeof floanAllPlayers==='function'?floanAllPlayers(c):c.players||[]).concat(free||[]);
  return hcRivalriesData({state,clubMap,records:md,cups:CUPS,archives:ARC,friendlies:FRS,players:all,now,before})
}
let HC_RIVAL_SELECTED='';
function hcRivalSelect(id){if(typeof id!=='string')return;HC_RIVAL_SELECTED=id;render()}
function hcRivalEventLink(e){
  const l=e.link;if(!l)return '';
  // IDs in links are restricted to known club IDs generated from game data.
  if(l.kind==='league'&&/^s\d+_\d+$/.test(l.key)&&IDS.includes(l.h)&&IDS.includes(l.a))return ` onclick="showM('${l.key}','${l.h}','${l.a}')" `;
  if(l.kind==='cup')return ` onclick="cupShow(${l.round},${l.index},${l.season})" `;
  return ''
}
function rivalriesHTML(c){
  if(!c||!c.id)return '';
  const entries=[...hcRivalrySnapshot().values()].filter(p=>(p.a===c.id||p.b===c.id)&&p.score>0).sort((a,b)=>b.score-a.score||b.meetings-a.meetings||a.key.localeCompare(b.key));
  const other=p=>p.a===c.id?p.b:p.a,selected=entries.find(p=>other(p)===HC_RIVAL_SELECTED)||entries[0],name=id=>clubs[id]?.name||id,
    club=id=>`<button class="hc-riv-club" onclick="showC('${esc(id)}')">${crest(id,60)}<b>${esc(name(id))}</b></button>`,
    heroHdr=`<div class="hc-riv-head"><span>VEREINSGESCHICHTE</span><h2>Rivalitäten</h2><p>Geschichten, die aus euren Duellen entstehen.</p></div>`;
  if(!selected)return `<section class="hc-riv-page">${heroHdr}<div class="hc-riv-empty"><img src="img/neon-stadium.webp" alt=""><div><h3>Noch keine Rivalität entstanden</h3><p>Spannende Pflichtspiele, Titelrennen, Pokalduelle und große bestätigte Transfers können mit der Zeit aus einem Gegner einen Rivalen machen.</p><p>Es werden keine Rivalen vorab festgelegt.</p></div></div></section>`;
  const r=selected,o=other(r),a=r.a===c.id?r.winsA:r.winsB,b=r.a===c.id?r.winsB:r.winsA,bonus=Math.round(r.bonus*100),
    selector=entries.length>1?`<label class="hc-riv-picker"><small>RIVALEN · ${entries.length}</small><select aria-label="Rivalität wählen" onchange="hcRivalSelect(this.value)">${entries.map(p=>`<option value="${esc(other(p))}" ${p===r?'selected':''}>${esc(name(other(p)))} · ${p.score}/100</option>`).join('')}</select></label>`:'',
    stat=(label,n)=>`<div><b>${n}</b><small>${esc(label)}</small></div>`;
  return `<section class="hc-riv-page">${heroHdr}${selector}<div class="hc-riv-hero"><img class="hc-riv-photo" src="${stadUrl(o)}" alt="" loading="eager"><div class="hc-riv-card-top"><b>⚡ ${esc(r.kind.toUpperCase())}</b><span>SEIT SAISON ${r.since}</span></div><div class="hc-riv-duel">${club(c.id)}<strong>VS</strong>${club(o)}</div><div class="hc-riv-meter"><span>INTENSITÄT</span><div role="meter" aria-label="Rivalitätsintensität" aria-valuenow="${r.score}" aria-valuemin="0" aria-valuemax="100"><i style="width:${r.score}%"></i></div><b>${r.score}/100</b></div><small>${hcRivalLevel(r.score)} · entwickelt sich automatisch</small></div>
  <h3>Bilanz · ${r.meetings} Begegnungen</h3><div class="hc-riv-stats">${stat('Deine Siege',a)}${stat('Remis',r.draws)}${stat('Gegnersiege',b)}</div>
  <h3>Wie alles begann</h3><div class="hc-riv-timeline">${r.events.map(e=>{
    const l=hcRivalEventLink(e),tag=e.type==='cup'?'Pokal':e.type==='supercup'?'Supercup':e.type==='transfer'?'Transfer':'Spieltag '+e.d;
    return `<div class="hc-riv-event"><i></i><${l?'button':'div'}${l}><b>${esc(e.title)}</b><small>Saison ${e.s} · ${esc(tag)} · ${esc(e.detail)}</small></${l?'button':'div'}><strong>${e.effective?'+'+e.effective:'0'}</strong></div>`
  }).join('')}</div>
  <h3>Auswirkung beim nächsten Ligaduell</h3><div class="hc-riv-impact"><b>${bonus?'+'+bonus+' % Zuschauer-Nachfrage':'Noch kein Zuschauerbonus'}</b><p>${bonus?'Mehr Nachfrage beim Heimspiel, maximal bis zur Stadionkapazität. Keine pauschalen Stärkeboni.':'Ab wachsender Intensität und mindestens zwei Pflichtspielen erhöht sich die Heimspiel-Nachfrage um bis zu 5 %.'}</p></div><p class="hc-riv-note">Grundlage: verfügbare abgeschlossene Pflichtspiele und öffentliche Transferhistorien. Remis bezieht sich auf den Spielstand vor einem Elfmeterschießen. Ereignisse verlieren über fünf Saisons an Gewicht.</p></section>`
}
