/* Team in drei Reitern: Aufstellung, Kader, Mehr (Training, Verträge, Taktik, Statistik) */
const TN={'mgr:tr':'Training','mgr:ct':'Verträge',stats:'Statistik',tak:'Taktik'};
const TSUB=k=>!!TN[k];
function kaderHTML(c,ids){
  const need={GK:2,DEF:4,MID:4,FWD:2},cnt={GK:0,DEF:0,MID:0,FWD:0};c.players.forEach(p=>cnt[p.p]++);
  const chips=[['ALL','Alle'],['GK','TW'],['DEF','ABW'],['MID','MF'],['FWD','ST']].map(([k,l])=>{const low=k!=='ALL'&&cnt[k]<need[k];return`<button class="${SQF.pos===k?'on':''}" onclick="sqSet('pos','${k}')">${l}${k!=='ALL'?' '+cnt[k]:''}${low?' <b style="color:var(--bad)">!</b>':''}</button>`}).join(' ');
  const low=Object.keys(need).filter(k=>cnt[k]<need[k]);
  return`${typeof levelCard==='function'?levelCard(c):''}<div class="card lst"><div class="row" style="gap:6px;margin-bottom:8px">${chips}</div>${low.length?`<div class="mut" style="font-size:12px;margin:-2px 0 8px;color:var(--bad)">Zu wenig: ${low.map(k=>PN[k]).join(', ')} (empfohlen 2 TW, 4 ABW, 4 MF, 2 ST)</div>`:''}<div class="row" style="gap:8px;flex-wrap:nowrap;margin-bottom:6px"><input type="search" placeholder="Name suchen" value="${esc(SQF.q)}" oninput="sqSet('q',this.value)" style="flex:1;min-width:0;margin:0"><select onchange="sqSet('sort',this.value)">${Object.entries(SQS).map(([k,v])=>`<option value="${k}" ${SQF.sort===k?'selected':''}>${v[0]}</option>`).join('')}</select></div><div id="sqrows">${sqRows(c,ids)}</div></div>`}
function tmoreHTML(c){
  const ex=c.players.filter(p=>(p.ct??3)<=1).length;
  const it=(k,t,s)=>`<button class="go" onclick="go('${k}')"><span><b>${t}</b><span class="mut" style="display:block;font-size:12px;margin-top:2px">${s}</span></span><span class="mut">›</span></button>`;
  return`<div class="card">${it('mgr:tr','Training','Teamtraining und Positionen lernen')}${it('mgr:ct','Verträge',ex?ex+' laufen zum Saisonende aus':'Laufzeiten, Gehälter, Verlängerung')}${it('tak','Taktik','Spielstil, Halbzeit, Schützen, Vorlagen')}${it('stats','Statistik','Tore, Noten, Tabellen der Liga')}</div>`}
const takHTML=c=>{const h=(typeof taktikHTML==='function'?taktikHTML(c):'')+(typeof hsHTML==='function'?hsHTML(c):'')+(typeof presetsHTML==='function'?presetsHTML(c):'')+(typeof tacHTML==='function'?tacHTML(c):'');return h||'<div class="card mut">Hier gibt es gerade nichts einzustellen.</div>'};
