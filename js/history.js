/* Vereinsgeschichte, Rückennummern, Trikots */
const NOP={GK:[1,12,13,22,23,24,25],DEF:[2,3,4,5,15,16,17,18,19,20,21,26],MID:[6,8,10,14,7,11,20,21,23,24,25,26],FWD:[9,11,7,17,18,19,27,28]};
function ensureNos(c){const L=c.players,used=new Set(L.filter(p=>p.no).map(p=>p.no)),O={GK:0,DEF:1,MID:2,FWD:3},need=L.filter(p=>!p.no);if(!need.length)return false;
  need.sort((a,b)=>O[a.p]-O[b.p]||b.s-a.s).forEach(p=>{let n=(NOP[p.p]||[]).find(x=>!used.has(x));if(!n){n=30;while(used.has(n))n++}p.no=n;used.add(n)});return true}
let _nob=0;
async function nosPersist(){const c=mine();if(!c||_nob||drafting||(D&&D.status==='running'))return;if(!c.players.some(p=>!p.no))return;_nob=1;try{const cur=cp((await db.doc('clubs/'+c.id).get()).data());if(ensureNos(cur))await db.doc('clubs/'+c.id).update({players:cur.players})}catch(e){}finally{setTimeout(()=>{_nob=0},4000)}}
const noOf=p=>p.no?'#'+p.no:'';
const noSet=(pid,v)=>guard(async()=>{const c=mine(),n=Math.round(Number(v));if(!(n>=1&&n<=99))throw new Error('Nummer von 1 bis 99');const cur=cp((await db.doc('clubs/'+c.id).get()).data()),p=cur.players.find(x=>x.id===pid);if(!p)return;const o=cur.players.find(x=>x.no===n&&x.id!==pid);if(o)o.no=p.no||0;p.no=n;if(o&&!o.no)delete o.no;await db.doc('clubs/'+c.id).update({players:cur.players});toast('Nummer '+n+' vergeben'+(o?' (getauscht mit '+o.n+')':''));showP(pid)});
/* Vereinsgeschichte: derive actual achievements from the existing archive,
   champion list and played cup finals. No awards or seasons are invented. */
function hcHistoryData(c){
  const A=ARC.slice().filter(a=>a&&Number.isInteger(+a.season)&&+a.season>0).sort((a,b)=>a.season-b.season),
    seasons=new Map(),cupWinners=new Map();
  A.forEach(a=>{const n=+a.season;let row=null,l=0;
    for(const k of [1,2,3]){const r=(a.tables?.[k]||(k===1?a.tab:[])||[]).find(x=>x.id===c.id);if(r){row=r;l=k;break}}
    const q=CUPS['s'+n];if(a.cup&&(!q?.rd?.[CUPK]?.ko||hcCupComplete(q.rd[CUPK])))cupWinners.set(n,a.cup);
    seasons.set(n,{s:n,lg:l,pos:row&&+row.pos||0,gl:a.clubRecords?.[c.id]?.gl||(a.gl||[]).filter(g=>g.club===c.id||(!g.club&&g.c===c.name))});
  });
  Object.values(CUPS||{}).forEach(q=>{const n=+q?.season,w=hcCupWinner(q);if(n>0&&Number.isInteger(n)&&w&&!cupWinners.has(n))cupWinners.set(n,w)});
  const wins=l=>hcLeagueChampions(l).filter(x=>x.id===c.id).map(x=>x.season),league=wins(1),league2=wins(2),league3=wins(3),
    cup=[...cupWinners.entries()].filter(([,id])=>id===c.id).map(([n])=>n).sort((a,b)=>b-a),sc=scRecords().filter(x=>x.w===c.id),supercup=sc.map(x=>x.s||'–'),
    mine_=[...seasons.values()],best=league.length?1:mine_.filter(x=>x.pos&&x.lg===1).reduce((b,x)=>Math.min(b,x.pos),99),
    rec=mine_.flatMap(x=>x.gl.map(g=>({...g,s:x.s}))).sort((a,b)=>b.v-a.v)[0];
  const titleGroups=[['Liga 1',league],['Liga 2',league2],['Liga 3',league3],['Pokal',cup],['Supercup',supercup]];
  const timeline=new Map(mine_.map(x=>[x.s,{...x,titles:[]}]));
  titleGroups.forEach(([label,years])=>years.forEach(n=>{if(typeof n!=='number')return;const x=timeline.get(n)||{s:n,lg:0,pos:0,titles:[]};if(!x.titles.includes(label))x.titles.push(label);timeline.set(n,x)}));
  return {archive:seasons.size,league,league2,league3,cup,supercup,best,rec,total:titleGroups.reduce((n,[,x])=>n+x.length,0),timeline:[...timeline.values()].sort((a,b)=>b.s-a.s)};
}
function hcClubHonors(c){
  const d=hcHistoryData(c);if(!d.total)return'';
  const tags=[['Meistertitel',d.league.length+d.league2.length+d.league3.length],['Pokal',d.cup.length],['Supercup',d.supercup.length]];
  return `<div class="hc-brief-honors">${hcI('trophy')}<b>${d.total} Titel</b>${tags.filter(x=>x[1]).map(([l,n])=>`<span>${n} × ${l}</span>`).join('')}</div>`;
}
function hcTrophyCard(key,label,seasons){
  const count=seasons.length;
  return `<article class="hc-trophy-card${count?' won':' locked'}" data-trophy="${key}"><div class="hc-trophy-image"><img src="img/history/${key}.webp" alt="${label}: Beispiel-Trophäe" width="520" height="390" decoding="async" loading="eager"><span class="hc-trophy-count" aria-label="${count} Titel">${count}</span></div><div class="hc-trophy-body"><strong>${label}</strong><small>${count?'Zuletzt Saison '+seasons[0]:'Noch nicht gewonnen'}</small>${count?`<div class="hc-trophy-seasons">${seasons.slice(0,6).map(n=>`<span>S${n}</span>`).join('')}${count>6?`<span title="${seasons.slice(6).map(n=>'Saison '+n).join(', ')}">+${count-6}</span>`:''}</div>`:''}</div></article>`
}
function hcHistoryRoom(c,d){
  const total=d.total,lower=[['Liga 2',d.league2],['Liga 3',d.league3]];
  return `<section class="hc-history-room" aria-label="Trophäenraum"><div class="hc-history-hero"><img class="hc-history-room-photo" src="img/history/room.webp" alt="Realistischer Trophäenraum mit Museumsvitrinen" width="640" height="480" loading="eager" decoding="async"><div class="hc-history-hero-copy"><span class="hc-history-kicker">${hcI('trophy')} VEREINSGESCHICHTE</span><h2>Trophäenraum</h2><strong>${total} Titel gewonnen</strong><small>${total?'Deine Erfolge in 90:01.':'Deine Geschichte beginnt hier.'}</small></div></div><div class="hc-trophy-grid">${hcTrophyCard('league','Liga-1-Meisterschaft',d.league)}${hcTrophyCard('cup','Pokalsieg',d.cup)}${hcTrophyCard('supercup','Supercup',d.supercup||[])}</div><div class="hc-history-lower">${lower.map(([l,years])=>`<div><small>${l} · Meistertitel</small><b>${years.length}</b>${years.length?`<span>${years.map(y=>'S'+y).join(' · ')}</span>`:''}</div>`).join('')}</div><div class="hc-history-record"><div><small>Saisons im Archiv</small><b>${d.archive}</b></div><div><small>Beste Liga-1-Platzierung</small><b>${d.best<99?d.best+'.':'–'}</b></div>${d.rec?`<div><small>Saison-Torrekord</small><b>${esc(d.rec.n)} · ${d.rec.v} Tore</b><small>Saison ${d.rec.s}</small></div>`:''}</div></section>`
}
function hcOriginalKits(c){
  if(!KITS.has(c.id))return '';
  return `<div class="hc-kit-grid" data-original-kits="${esc(c.id)}">${[['home','Heimtrikot'],['away','Auswärtstrikot']].map(([k,l])=>`<figure class="hc-kit-card"><div class="hc-kit-frame"><img class="hc-kit-photo" data-kit="${c.id}_${k}" src="img/trikots/${c.id}_${k}.webp" alt="${esc(c.name)} – ${l}" width="320" height="320" decoding="async" loading="eager"></div></figure>`).join('')}</div>`
}
function histHTML(c){nosPersist();const data=hcHistoryData(c);
  const lg=hcClubCareer(c).filter(p=>p.gp>=40||p.gl>=20||p.as>=20).slice(0,8);
  const timeline=data.timeline.length?acc('hc-history-seasons','Saisonchronik',data.timeline.map(x=>`<div class="hc-history-season-row"><b>Saison ${x.s}</b><span>${x.lg?esc(LGN[x.lg])+(x.pos?' · Platz '+x.pos:''):'Ligaplatzierung nicht archiviert'}</span><div>${x.titles.length?x.titles.map(t=>`<span class="hc-history-title-chip">🏆 ${t}</span>`).join(''):'<small class="mut">Kein Titel</small>'}</div></div>`).join('')):'';
  return hcHistoryRoom(c,data)+cleanList('Deine Geschichte',[cleanRow('rivalries','Rivalitäten','Eure Duelle und ihre Entwicklung','trend')])+(typeof recapArchiveHTML==='function'?recapArchiveHTML(c):'')+timeline+`
<div class="card hc-kit-history"><div class="hc-kit-head"><b>Trikots</b></div>${hcOriginalKits(c)}</div>
${lg.length?`<div class="card"><b>Vereinslegenden</b>${lg.map(p=>`<div class="match" style="cursor:pointer" onclick="showP('${p.id}')"><span>${esc(p.n)}</span><span class="mut">${p.gp} Sp · ${p.gl} T · ${p.as} V</span></div>`).join('')}</div>`:''}
${acc('nos','Rückennummern',c.players.slice().sort((a,b)=>(a.no||99)-(b.no||99)).map(p=>`<div class="match" style="cursor:pointer" onclick="showP('${p.id}')"><span><b>${p.no||'–'}</b> ${esc(p.n)}</span><span class="mut">${PX(p)}</span></div>`).join('')+'<div class="mut" style="font-size:12px;margin-top:6px">Antippen zum Ändern der Nummer.</div>')}`}
