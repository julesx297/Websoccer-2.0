const nextBid=a=>a.min;
const myBid=(a,c)=>Object.values(abids).find(b=>b.a===a.id&&b.club===c.id);
function newStar(){const pos=pick(['GK','DEF','DEF','MID','MID','FWD','FWD']),s=cl(Math.round(80+Math.random()*Math.random()*11),80,92),a=rnd(20,31),p={id:Math.random().toString(36).slice(2,9),n:pick(FN)+' '+pick(LN),p:pos,a,s,v:val(s,a),dp:rdp(pos)};ensure(p);p.v=vOf(p);return p}
async function makeAuctions(){}
/* Nach jedem 2. Spieltag: 6 Spieler aus der Datenbank auf den Transfermarkt, genau einer davon mit Stärke über 84. Die bisherigen verschwinden vom Markt. */
async function marketDrop(st,force){
  if(!db)return;
  if(!force){if(!st||st.md%2)return;const key='s'+st.season+'_'+st.md;
    try{const d=await db.doc('game/drop').get();if(d.exists&&(d.data()||{}).k===key)return}catch(e){}
    var keyW=key}
  const taken=new Set();
  for(const id of IDS){try{const d=await db.doc('clubs/'+id).get();((d.data()||{}).players||[]).forEach(p=>taken.add(p.id))}catch(e){}}
  try{(await db.collection('auction').get()).docs.forEach(d=>{const x=d.data();if(x&&x.st==='open'&&x.p)taken.add(x.p.id)})}catch(e){}
  const old=cp(((await db.doc('market/pool').get()).data()||{}).list||[]),prev=new Set(old.map(p=>p.id));
  let ex=[];try{ex=cp(((await db.doc('config/extra').get()).data()||{}).list||[])}catch(e){}
  const base=mkReal().concat(ex).filter(p=>!taken.has(p.id));
  let cand=base.filter(p=>!prev.has(p.id));if(cand.length<6)cand=base;
  const rnd_=a=>a.splice(Math.floor(Math.random()*a.length),1)[0];
  const hi=cand.filter(p=>p.s>84),lo=cand.filter(p=>p.s<=84),L=[];
  if(hi.length)L.push(rnd_(hi));
  while(L.length<6&&lo.length)L.push(rnd_(lo));
  while(L.length<6&&hi.length)L.push(rnd_(hi));
  L.forEach(p=>{ensure(p);p.v=vOf(p)});L.sort(()=>Math.random()-.5);
  await db.doc('market/pool').set({list:L});
  try{const g=cp((await db.doc('game/stars').get()).data()||{}),ids=new Set(L.map(p=>p.id));if((g.list||[]).some(p=>ids.has(p.id))){g.list=g.list.filter(p=>!ids.has(p.id));await db.doc('game/stars').set(g)}}catch(e){}
  if(keyW)await db.doc('game/drop').set({k:keyW,ts:Date.now()});
  const star=L.find(p=>p.s>84);try{feed('Neu auf dem Transfermarkt: '+L.length+' Spieler'+(star?', darunter '+star.n+' (Stärke '+star.s+')':'')+'. Die bisherigen sind nicht mehr verfügbar.','t')}catch(e){}}
function maybeAuction(){if(aucBusy||!db)return;if(Object.values(auctions).some(a=>a.st==='open'&&Date.now()>=a.end))resolveAuctions()}
async function resolveAuctions(){
  if(aucBusy)return;aucBusy=true;
  try{
    const lk=await W(()=>db.doc('game/alock').acquire({holder:me,ttlMs:60000}));if(!lk.acquired)return;
    const open=(await db.collection('auction').get()).docs.map(d=>Object.assign({id:d.id},cp(d.data()))).filter(a=>a.st==='open'&&Date.now()>=a.end);
    if(!open.length)return;
    const bids=(await db.collection('abids').get()).docs.map(d=>cp(d.data()));
    for(const a of open){
      const bs=bids.filter(b=>b.a===a.id).sort((x,y)=>y.amt-x.amt||x.ts-y.ts);let top=null;
      for(const b of bs){const cd=cp((await db.doc('clubs/'+b.club).get()).data());if(cd.budget>=b.amt&&cd.players.length<24){top=b;break}}
      const win=top?{club:top.club,amt:top.amt}:null;
      if(win){const cd=cp((await db.doc('clubs/'+win.club).get()).data());ensure(a.p);cd.players.push(Object.assign({},a.p,{ct:3}));cd.budget-=win.amt;lgAdd(cd,'Auktion: '+a.p.n,-win.amt);await W(()=>db.doc('clubs/'+win.club).update({budget:cd.budget,players:cd.players,led:cd.led||[]}));if(a.from&&clubs[a.from]&&a.from!==win.club){const sd=cp((await db.doc('clubs/'+a.from).get()).data());sd.budget+=win.amt;lgAdd(sd,'Auktion: '+a.p.n,win.amt);await W(()=>db.doc('clubs/'+a.from).update({budget:sd.budget,led:sd.led||[]}))}await W(()=>db.doc('auction/'+a.id).update({st:'sold',winner:win.club,price:win.amt}));feed(`🔨 ${a.p.n} (Stärke ${a.p.s}) geht für ${eur(win.amt)} an ${cd.name}.`,'a')}
      else if(a.from&&clubs[a.from]){const sd=cp((await db.doc('clubs/'+a.from).get()).data());sd.players.push(a.p);await W(()=>db.doc('clubs/'+a.from).update({players:sd.players}));await W(()=>db.doc('auction/'+a.id).update({st:'unsold'}))}
      else{const pr=cp(((await db.doc('market/pool').get()).data()||{}).list||[]);pr.push(a.p);await W(()=>db.doc('market/pool').set({list:pr}));await W(()=>db.doc('auction/'+a.id).update({st:'unsold'}))}
    }
  }catch(e){console.error(e)}finally{aucBusy=false}
}
const bid=aid=>guard(async()=>{const c=mine(),a=auctions[aid];if(!c||!a||a.st!=='open'||Date.now()>=a.end)throw new Error('Die Auktion ist beendet');const amt=Math.round(Number($('#ba_'+aid).value)),mn=a.min;if(!(amt>=mn))throw new Error('Mindestgebot: '+eur(mn));if(amt>c.budget)throw new Error('Nicht genug Budget');if(c.players.length>=24)throw new Error('Kader voll (max. 24)');await db.doc('abids/'+aid+'_'+c.id).set({a:aid,club:c.id,amt,ts:Date.now()});toast('Gebot abgegeben: '+eur(amt)+'. Es ist geheim, bis die Auktion endet.')});
const aucCard=(a,c,now)=>{const mb=myBid(a,c),left=a.end-now,u=left<36e5?'hot':left<108e5?'warm':'';return`<div class="card auc"><div class="row" style="justify-content:space-between"><span class="timer ${u}">⏱ <span class="acd" data-e="${a.end}">${cdh(left)}</span></span><span class="cp">Mindestgebot ${eur(a.min)}</span></div><div class="tl" style="margin:10px 0">${prow(a.p)}</div><div class="bidbox"><div class="row" style="justify-content:space-between"><span class="mut" style="margin:0">Dein Gebot</span><b>${mb?eur(mb.amt):'noch keins'}</b></div><div class="bidin"><input id="ba_${a.id}" type="number" inputmode="numeric" value="${mb?mb.amt:a.min}" oninput="bidPv('${a.id}')"><span class="cur">€</span></div><div class="mut" id="bp_${a.id}" style="font-size:12px;margin:2px 0 8px">= ${eur(mb?mb.amt:a.min)}</div><div class="row" style="gap:6px;margin-bottom:10px">${[['Min.',0],['+5 %',.05],['+10 %',.1],['+25 %',.25]].map(([l,f])=>`<button class="ghost" onclick="bidQ('${a.id}',${a.min},${f})">${l}</button>`).join('')}</div><button class="pri big" onclick="bid('${a.id}')">${mb?'Gebot ändern':'Bieten'}</button></div></div>`};
const bidPv=id=>{const v=Number(($('#ba_'+id)||{}).value),e=$('#bp_'+id);if(e)e.textContent='= '+(v>0?eur(v):'–')},bidQ=(id,mn,f)=>{const i=$('#ba_'+id);if(!i)return;i.value=Math.round(mn*(1+f)/1e4)*1e4||mn;if(f===0)i.value=mn;bidPv(id)};
function auctionHTML(c){
  const now=Date.now(),all=Object.values(auctions),open=all.filter(a=>a.st==='open').sort((x,y)=>x.end-y.end),done=all.filter(a=>a.st!=='open').sort((x,y)=>y.end-x.end).slice(0,6);
  const card=a=>aucCard(a,c,now);
  return``+(open.length?open.map(card).join(''):'<div class="card mut">Gerade läuft keine Auktion.</div>')+(done.length?`<div class="card"><b>Zuletzt</b>${done.map(a=>`<div class="pr" onclick="showP('${a.p.id}')" style="padding:9px 0"><div class="pm"><div class="pn">${esc(a.p.n)}</div><div class="ps">${PX(a.p)} · Stärke ${a.p.s}</div></div><div class="pv ps">${a.st==='sold'?'🔨 '+esc(clubs[a.winner].name)+' · '+eur(a.price):'kein Gebot'}</div></div>`).join('')}</div>`:'');
}

const MKN=8;
function cpuSetup(p,min){const cpu={};Object.values(clubs).forEach(c=>{if(c.owner||!c.players||c.players.length>=23)return;const ss=c.players.map(q=>q.s).sort((a,b)=>b-a),t=ss[10]??50;if(p.s<t-2||c.budget<min*1.5||Math.random()>.55)return;const mx=Math.round(Math.min(p.v*(.9+Math.random()*.35),c.budget*.4)/1e4)*1e4;if(mx>=min)cpu[c.id]=mx});return cpu}
async function cpuOpen(aid,cpu,min){const e=Object.entries(cpu).sort((x,y)=>y[1]-x[1])[0];if(e)await db.doc('abids/'+aid+'_'+e[0]).set({a:aid,club:e[0],amt:min,ts:Date.now()})}
let mkBusy=false;
async function refillMarket(){}
let sCat='gl',sScope='s';
