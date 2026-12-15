/* Tausch und Leihe zwischen Managern */
const offTxt=o=>{const sw=o.sw?`⇄ ${esc(o.swn||'Spieler')}`:'';return o.ty==='loan'?`Leihe bis Saisonende · ${eur(o.amt)}`:o.sw?`${sw}${o.amt>0?' + '+eur(o.amt):''}`:eur(o.amt)};
const tradeHTML=(p,club)=>{
  const c=mine();if(!c||!club||!club.owner||club.id===c.id||p.ln)return'';
  const own=c.players.filter(x=>!x.ln).sort((a,b)=>b.s-a.s).map(x=>`<option value="${x.id}">${esc(x.n)} · ${PX(x)} · ${x.s}</option>`).join('');
  return`<div class="mut" style="margin:14px 0 6px">Tausch</div><select id="tw" style="width:100%;margin-bottom:6px">${own}</select><div class="row"><input id="twa" type="number" inputmode="numeric" placeholder="Draufzahlung (optional)" style="flex:1;margin:0"><button onclick="sendTrade('${p.id}','${club.id}','swap')">Tausch anbieten</button></div>`
  +`<div class="mut" style="margin:14px 0 6px">Leihe bis Saisonende</div><div class="row"><input id="lna" type="number" inputmode="numeric" placeholder="Leihgebühr" value="${Math.round(p.v*.1/1000)*1000}" style="flex:1;margin:0"><button onclick="sendTrade('${p.id}','${club.id}','loan')">Leihe anfragen</button></div>`};
const sendTrade=(pid,to,ty)=>guard(async()=>{
  const c=mine(),f=findP(pid);if(!c||!f||!f.club||f.club.id===c.id||!f.club.owner)throw new Error('Spieler nicht verfügbar');
  if(offers.some(o=>o.from===c.id&&o.pid===pid&&o.st==='open'))throw new Error('Du hast schon ein offenes Angebot für diesen Spieler');
  const o={from:c.id,fn:c.name,to,pid,pn:f.p.n,st:'open',ts:Date.now(),ty};
  if(ty==='swap'){const sid=$('#tw').value,sp=c.players.find(x=>x.id===sid);if(!sp)throw new Error('Bitte einen Tauschspieler wählen');o.sw=sid;o.swn=sp.n;o.amt=Math.max(0,Math.round(Number($('#twa').value)||0))}
  else{o.amt=Math.max(0,Math.round(Number($('#lna').value)||0));if((f.p.ct??3)<=1)throw new Error('Der Vertrag läuft zum Saisonende aus, der Spieler kann nicht verliehen werden');if(c.players.length>=24)throw new Error('Dein Kader ist voll (max. 24)')}
  if(o.amt>c.budget)throw new Error('Nicht genug Budget');
  await db.collection('offers').add(o);closeD();toast('Anfrage gesendet. Der Manager sieht sie im Tab Angebote.')});
async function loanReturn(){
  if(!S||!clubs||!Object.values(clubs).some(c=>(c.players||[]).some(p=>p.ln&&p.ln.until<S.season)))return;
  const lk=await db.doc('game/lock').acquire({holder:me,ttlMs:60000});if(!lk.acquired)return;
  const cs={};for(const id of IDS)cs[id]=cp((await db.doc('clubs/'+id).get()).data());const ch=new Set();
  IDS.forEach(id=>{cs[id].players.filter(p=>p.ln&&p.ln.until<S.season).forEach(p=>{const to=cs[p.ln.from];if(!to)return;cs[id].players=cs[id].players.filter(x=>x.id!==p.id);const q=Object.assign({},p);delete q.ln;to.players.push(q);ch.add(id);ch.add(p.ln.from);[id,p.ln.from].forEach(k=>{if(cs[k].owner){const mm=MGD(cs[k]);mm.news.unshift(k===id?p.n+' ist von der Leihe zurückgekehrt zu '+cs[p.ln.from].name+'.':p.n+' ist von der Leihe zurück.');mm.news=mm.news.slice(0,8);cs[k].mg=mm}})})});
  for(const id of ch)await db.doc('clubs/'+id).update({players:cs[id].players,mg:cs[id].mg||null})}

/* Taktik: Kapitän und Elfmeterschütze */
const tacSet=(k,v)=>guard(async()=>{await db.doc('clubs/'+mine().id).update({[k]:v})});
const tacHTML=c=>{
  if(!c.owner)return'';
  const ps=c.players.slice().sort((a,b)=>b.s-a.s),opt=(id,none)=>`<option value="">${none}</option>`+ps.map(p=>`<option value="${p.id}" ${p.id===id?'selected':''}>${esc(p.n)} · ${PX(p)} · ${p.s}</option>`).join('');
  return`<div class="card"><b>🎖 Kapitän und Elfmeter</b><div class="mut" style="margin:4px 0 8px">Der Kapitän gibt der Mannschaft je nach Mentalität einen kleinen Bonus (nur wenn er spielt). Etwa jedes zehnte Tor fällt per Elfmeter, geschossen vom Elfmeterschützen (sonst vom besten Schützen auf dem Platz).</div><div class="mut">Kapitän</div><select style="width:100%;margin:4px 0 8px" onchange="tacSet('cap',this.value)">${opt(c.cap,'automatisch')}</select><div class="mut">Elfmeterschütze</div><select style="width:100%;margin:4px 0 0" onchange="tacSet('pk',this.value)">${opt(c.pk,'automatisch')}</select></div>`};
