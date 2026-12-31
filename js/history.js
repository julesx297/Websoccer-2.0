/* Vereinsgeschichte, Rückennummern, Trikots */
const NOP={GK:[1,12,13,22,23,24,25],DEF:[2,3,4,5,15,16,17,18,19,20,21,26],MID:[6,8,10,14,7,11,20,21,23,24,25,26],FWD:[9,11,7,17,18,19,27,28]};
function ensureNos(c){const L=c.players,used=new Set(L.filter(p=>p.no).map(p=>p.no)),O={GK:0,DEF:1,MID:2,FWD:3},need=L.filter(p=>!p.no);if(!need.length)return false;
  need.sort((a,b)=>O[a.p]-O[b.p]||b.s-a.s).forEach(p=>{let n=(NOP[p.p]||[]).find(x=>!used.has(x));if(!n){n=30;while(used.has(n))n++}p.no=n;used.add(n)});return true}
let _nob=0;
async function nosPersist(){const c=mine();if(!c||_nob||drafting||(D&&D.status==='running'))return;if(!c.players.some(p=>!p.no))return;_nob=1;try{const cur=cp((await db.doc('clubs/'+c.id).get()).data());if(ensureNos(cur))await db.doc('clubs/'+c.id).update({players:cur.players})}catch(e){}finally{setTimeout(()=>{_nob=0},4000)}}
const noOf=p=>p.no?'#'+p.no:'';
const noSet=(pid,v)=>guard(async()=>{const c=mine(),n=Math.round(Number(v));if(!(n>=1&&n<=99))throw new Error('Nummer von 1 bis 99');const cur=cp((await db.doc('clubs/'+c.id).get()).data()),p=cur.players.find(x=>x.id===pid);if(!p)return;const o=cur.players.find(x=>x.no===n&&x.id!==pid);if(o)o.no=p.no||0;p.no=n;if(o&&!o.no)delete o.no;await db.doc('clubs/'+c.id).update({players:cur.players});toast('Nummer '+n+' vergeben'+(o?' (getauscht mit '+o.n+')':''));showP(pid)});
/* Trikot */
function jersey(cr,variant,num,nm){const L=PAL.length;let c1=PAL[cr.a%L],c2=PAL[cr.b%L],c3=PAL[(cr.c===undefined?9:cr.c)%L],pi=(cr.p||0)%CPT.length;
  if(variant==='away'){[c1,c2]=[c2,c1];if(c1===c2)c1='#ffffff'}if(variant==='retro'){pi=8;c2=c3;c3=c1}
  const id='jc'+variant+(num||'x');
  return`<svg viewBox="0 0 100 112" style="width:100%;height:auto;display:block"><defs><clipPath id="${id}"><path d="M30 6 42 2c3 6 13 6 16 0l12 4 24 14-9 20-11-6v68H26V34l-11 6L6 20z"/></clipPath></defs><path d="M30 6 42 2c3 6 13 6 16 0l12 4 24 14-9 20-11-6v68H26V34l-11 6L6 20z" fill="${c1}"/><g clip-path="url(#${id})"><g fill="${c2}" transform="translate(5 2) scale(2.3 2.3)">${CPT[pi]}</g></g><path d="M42 2c3 6 13 6 16 0" fill="none" stroke="${c3}" stroke-width="3"/>${num?`<text x="50" y="62" text-anchor="middle" font-family="Barlow Condensed,Arial" font-weight="700" font-size="30" fill="${c3}" stroke="rgba(0,0,0,.35)" stroke-width=".8" paint-order="stroke">${num}</text>`:''}${nm?`<text x="50" y="40" text-anchor="middle" font-family="Barlow Condensed,Arial" font-weight="700" font-size="9" fill="${c3}" stroke="rgba(0,0,0,.35)" stroke-width=".5" paint-order="stroke">${esc(nm.toUpperCase().slice(0,10))}</text>`:''}<path d="M30 6 42 2c3 6 13 6 16 0l12 4 24 14-9 20-11-6v68H26V34l-11 6L6 20z" fill="none" stroke="rgba(0,0,0,.4)" stroke-width="1.2"/></svg>`}
/* Vereinsgeschichte: derive actual achievements from the existing archive,
   champion list and played cup finals. No awards or seasons are invented. */
function hcHistoryData(c){
  const A=ARC.slice().filter(a=>a&&Number.isInteger(+a.season)&&+a.season>0).sort((a,b)=>a.season-b.season),
    seasons=new Map(),champions=new Map(),cupWinners=new Map();
  A.forEach(a=>{const n=+a.season,row=(a.tab||[]).find(x=>x.id===c.id),champ=(a.tab||[]).find(x=>+x.pos===1);
    if(champ)champions.set(n,champ.id);
    if(a.cup)cupWinners.set(n,a.cup);
    seasons.set(n,{s:n,pos:row&&+row.pos||0,gl:(a.gl||[]).filter(g=>g.c===c.name)});
  });
  (S?.hof||[]).forEach(h=>{const n=+h.season;if(n>0&&Number.isInteger(n)&&h.id&&!champions.has(n))champions.set(n,h.id)});
  Object.values(CUPS||{}).forEach(q=>{const n=+q?.season,ko=q?.rd?.[CUPK]?.ko;
    // Cup finals are simulated shortly before the live game; never reveal a
    // newly earned trophy while the final is still being shown.
    if(n>0&&Number.isInteger(n)&&q.win&&!cupWinners.has(n)&&(!ko||Date.now()>=ko+LIVE))cupWinners.set(n,q.win);
  });
  const won=(map)=>[...map.entries()].filter(([,id])=>id===c.id).map(([n])=>n).sort((a,b)=>b-a),
    league=won(champions),cup=won(cupWinners),mine_=[...seasons.values()],
    best=league.length?1:mine_.filter(x=>x.pos).reduce((b,x)=>Math.min(b,x.pos),99),
    rec=mine_.flatMap(x=>x.gl.map(g=>({...g,s:x.s}))).sort((a,b)=>b.v-a.v)[0];
  return {archive:seasons.size,league,cup,best,rec};
}
function hcTrophyCard(key,label,seasons){
  const count=seasons.length;
  return `<article class="hc-trophy-card${count?' won':' locked'}" data-trophy="${key}"><div class="hc-trophy-image"><img src="img/history/${key}.webp" alt="${label}: Beispiel-Trophäe" width="520" height="390" decoding="async" loading="eager"><span class="hc-trophy-count" aria-label="${count} Titel">${count}</span></div><div class="hc-trophy-body"><strong>${label}</strong><small>${count?'Zuletzt Saison '+seasons[0]:'Noch nicht gewonnen'}</small>${count?`<div class="hc-trophy-seasons">${seasons.slice(0,6).map(n=>`<span>S${n}</span>`).join('')}${count>6?`<span title="${seasons.slice(6).map(n=>'Saison '+n).join(', ')}">+${count-6}</span>`:''}</div>`:''}</div></article>`
}
function hcHistoryRoom(c,d){
  const total=d.league.length+d.cup.length;
  return `<section class="hc-history-room" aria-label="Trophäenraum"><div class="hc-history-hero"><img class="hc-history-room-photo" src="img/history/room.webp" alt="Realistischer Trophäenraum mit Museumsvitrinen" width="640" height="480" loading="eager" decoding="async"><div class="hc-history-hero-copy"><span class="hc-history-kicker">${hcI('trophy')} VEREINSGESCHICHTE</span><h2>Trophäenraum</h2><strong>${total} Titel gewonnen</strong><small>${total?'Deine Erfolge in Head Coach.':'Deine Geschichte beginnt hier.'}</small></div></div><div class="hc-trophy-grid">${hcTrophyCard('league','Liga-1-Meisterschaft',d.league)}${hcTrophyCard('cup','Pokalsieg',d.cup)}</div><div class="hc-history-record"><div><small>Saisons im Archiv</small><b>${d.archive}</b></div><div><small>Beste Liga-1-Platzierung</small><b>${d.best<99?d.best+'.':'–'}</b></div>${d.rec?`<div><small>Rekord-Torjäger</small><b>${esc(d.rec.n)} · ${d.rec.v} Tore</b><small>Saison ${d.rec.s}</small></div>`:''}</div></section>`
}
function hcOriginalKits(c){
  if(!KITS.has(c.id))return `<p class="mut">Originaltrikots für diesen Verein sind noch nicht verfügbar.</p>`;
  return `<div class="hc-kit-grid" data-original-kits="${esc(c.id)}">${[['home','Heimtrikot'],['away','Auswärtstrikot']].map(([k,l])=>`<figure class="hc-kit-card"><div class="hc-kit-frame"><img src="img/trikots/${c.id}_${k}.webp" alt="${esc(c.name)} – ${l}" width="320" height="320" decoding="async" loading="eager"></div><figcaption>${l}</figcaption></figure>`).join('')}</div><p class="hc-kit-caption">Originale Vereinsdesigns${KIT_2526.has(c.id)?' · Saison 2025/26':''}.</p>`
}
function histHTML(c){nosPersist();const data=hcHistoryData(c);
  const lg=c.players.filter(p=>(p.Gp||0)>=40||(p.Gl||0)>=20||(p.As||0)>=20).sort((a,b)=>((b.Gl||0)+(b.As||0))-((a.Gl||0)+(a.As||0))).slice(0,8);
  const cr=crOf(c),cap=c.players.slice().sort((a,b)=>b.s-a.s)[0];
  const jr=(v,l)=>`<div style="text-align:center;flex:1;min-width:0">${jersey(cr,v,cap&&cap.no,cap&&cap.n.split(' ').pop())}<div class="mut" style="font-size:12px">${l}</div></div>`;
  return hcHistoryRoom(c,data)+`
<div class="card hc-kit-history"><div class="hc-kit-head"><b>Trikots</b><small>Originale Vereinsausstattung</small></div>${hcOriginalKits(c)}<details class="hc-kit-own" ${ACCS['history-own-kits']?'open':''} ontoggle="accT('history-own-kits',this)"><summary>Eigene Spieltrikots ${hcI('arrow')}</summary><div class="row" style="flex-wrap:nowrap;gap:10px;margin-top:8px">${jr('home','Heim')}${jr('away','Auswärts')}${jr('retro','Retro')}</div><div class="mut" style="font-size:12px;margin-top:6px">Die Farben und das Muster kommen von deinem Wappen. Du kannst sie im Wappen-Editor ändern.</div></details></div>
${lg.length?`<div class="card"><b>Vereinslegenden</b>${lg.map(p=>`<div class="match" style="cursor:pointer" onclick="showP('${p.id}')"><span>${noOf(p)} ${esc(p.n)}</span><span class="mut">${p.Gp||0} Sp · ${p.Gl||0} T · ${p.As||0} V</span></div>`).join('')}</div>`:''}
${acc('nos','Rückennummern',c.players.slice().sort((a,b)=>(a.no||99)-(b.no||99)).map(p=>`<div class="match" style="cursor:pointer" onclick="showP('${p.id}')"><span><b>${p.no||'–'}</b> ${esc(p.n)}</span><span class="mut">${PX(p)}</span></div>`).join('')+'<div class="mut" style="font-size:12px;margin-top:6px">Antippen zum Ändern der Nummer.</div>')}`}
