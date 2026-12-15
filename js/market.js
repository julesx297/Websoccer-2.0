const nextBid=a=>{const t=topBid(a);return t?Math.ceil(t.amt*(1+AUCPCT/100)/1000)*1000:a.min};
function newStar(){const pos=pick(['GK','DEF','DEF','MID','MID','FWD','FWD']),s=cl(Math.round(80+Math.random()*Math.random()*11),80,92),a=rnd(20,31),p={id:Math.random().toString(36).slice(2,9),n:pick(FN)+' '+pick(LN),p:pos,a,s,v:val(s,a),dp:rdp(pos)};ensure(p);p.v=val(p.s,p.a);return p}
async function makeAuctions(season,md){let sl=[],gap;try{const d=(await db.doc('game/stars').get()).data()||{};sl=cp(d.list||[]);gap=d.gap}catch(e){}
  if(gap===undefined||gap===null)gap=rnd(2,5);gap--;if(gap>0){try{await db.doc('game/stars').set({list:sl,gap})}catch(e){}return}
  gap=rnd(3,6);
  for(let k=0;k<1;k++){let p;if(sl.length){p=sl.splice(Math.floor(Math.random()*Math.min(sl.length,4)),1)[0];ensure(p);p.v=val(p.s,p.a)}else p=newStar();
    const aid='a'+season+'_'+md+'_'+k,min=Math.max(1e6,Math.round(p.v*.8/1e5)*1e5),cpu=cpuSetup(p,min);await db.doc('auction/'+aid).set({season,md,p,end:Date.now()+86400000,min,st:'open',cpu});await cpuOpen(aid,cpu,min)}
  try{await db.doc('game/stars').set({list:sl,gap})}catch(e){}}
function maybeAuction(){refillMarket();if(aucBusy||!db)return;if(Object.values(auctions).some(a=>a.st==='open'&&Date.now()>=a.end))resolveAuctions()}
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
      let win=top?{club:top.club,amt:top.amt}:null;const need=top?Math.ceil(top.amt*1.05/1000)*1000:a.min;
      const px=Object.entries(a.cpu||{}).filter(([id,mx])=>(!top||id!==top.club)&&mx>=need).sort((x,y)=>y[1]-x[1]);
      for(const[id]of px){const cd=cp((await db.doc('clubs/'+id).get()).data());if(cd.budget>=need&&cd.players.length<24){win={club:id,amt:need};break}}
      if(win){const cd=cp((await db.doc('clubs/'+win.club).get()).data());ensure(a.p);cd.players.push(Object.assign({},a.p,{ct:3}));cd.budget-=win.amt;lgAdd(cd,'Auktion: '+a.p.n,-win.amt);await W(()=>db.doc('clubs/'+win.club).update({budget:cd.budget,players:cd.players,led:cd.led||[]}));await W(()=>db.doc('auction/'+a.id).update({st:'sold',winner:win.club,price:win.amt}));if(!a.k)feed(`🔨 ${a.p.n} (Stärke ${a.p.s}) geht für ${eur(win.amt)} an ${cd.name}.`,'a')}
      else{const pr=cp(((await db.doc('market/pool').get()).data()||{}).list||[]);pr.push(a.p);await W(()=>db.doc('market/pool').set({list:pr}));await W(()=>db.doc('auction/'+a.id).update({st:'unsold'}))}
    }
  }catch(e){console.error(e)}finally{aucBusy=false}
}
const bid=aid=>guard(async()=>{const c=mine(),a=auctions[aid];if(!c||!a||a.st!=='open'||Date.now()>=a.end)throw new Error('Die Auktion ist beendet');const amt=Math.round(Number($('#ba_'+aid).value)),mn=nextBid(a);if(!(amt>=mn))throw new Error('Mindestgebot: '+eur(mn));if(amt>c.budget)throw new Error('Nicht genug Budget');if(c.players.length>=24)throw new Error('Kader voll (max. 24)');await db.doc('abids/'+aid+'_'+c.id).set({a:aid,club:c.id,amt,ts:Date.now()});toast('Gebot abgegeben: '+eur(amt))});
const aucCard=(a,c,now)=>{const t=topBid(a),mine_=t&&t.club===c.id;return`<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:4px"><span class="chip">⏱ <span class="acd" data-e="${a.end}">${cdh(a.end-now)}</span></span><span class="mut">Startgebot ${eur(a.min)}</span></div><div class="lst" style="padding:0">${prow(a.p)}</div><div class="row" style="justify-content:space-between;margin:6px 0"><span class="mut">Höchstgebot</span><b>${t?eur(t.amt)+' · '+esc(clubs[t.club].name)+(clubs[t.club].owner?'':' 🤖'):'noch keins'}</b></div>${mine_?'<div style="color:var(--acc);font-weight:600;margin-bottom:6px">✓ Du bietest am höchsten</div>':''}<div class="row"><input id="ba_${a.id}" type="number" inputmode="numeric" value="${nextBid(a)}" style="flex:1;margin:0"><button class="pri" onclick="bid('${a.id}')">Bieten</button></div></div>`};
function auctionHTML(c){
  const now=Date.now(),all=Object.values(auctions).filter(a=>!a.k),open=all.filter(a=>a.st==='open').sort((x,y)=>x.end-y.end),done=all.filter(a=>a.st!=='open').sort((x,y)=>y.end-x.end).slice(0,6);
  const card=a=>aucCard(a,c,now);
  return`<div class="card"><b>🔨 Stars der Saison</b><div class="mut" style="margin-top:4px">Ab und zu taucht ohne Vorwarnung ein Star in der Auktion auf. Sie läuft 24 Stunden, das Höchstgebot gewinnt und zahlt erst beim Zuschlag. Neue Gebote müssen mindestens ${AUCPCT} % höher sein.</div></div>`+(open.length?open.map(card).join(''):'<div class="card mut">Gerade läuft keine Auktion. Der nächste Star kommt unangekündigt.</div>')+(done.length?`<div class="card"><b>Zuletzt</b>${done.map(a=>`<div class="pr" onclick="showP('${a.p.id}')" style="padding:9px 0"><div class="pm"><div class="pn">${esc(a.p.n)}</div><div class="ps">${PX(a.p)} · Stärke ${a.p.s}</div></div><div class="pv ps">${a.st==='sold'?'🔨 '+esc(clubs[a.winner].name)+' · '+eur(a.price):'kein Gebot'}</div></div>`).join('')}</div>`:'');
}

const MKN=8;
function cpuSetup(p,min){const cpu={};Object.values(clubs).forEach(c=>{if(c.owner||!c.players||c.players.length>=23)return;const ss=c.players.map(q=>q.s).sort((a,b)=>b-a),t=ss[10]??50;if(p.s<t-2||c.budget<min*1.5||Math.random()>.55)return;const mx=Math.round(Math.min(p.v*(.9+Math.random()*.35),c.budget*.4)/1e4)*1e4;if(mx>=min)cpu[c.id]=mx});return cpu}
async function cpuOpen(aid,cpu,min){const e=Object.entries(cpu).sort((x,y)=>y[1]-x[1])[0];if(e)await db.doc('abids/'+aid+'_'+e[0]).set({a:aid,club:e[0],amt:min,ts:Date.now()})}
let mkBusy=false;
async function refillMarket(){
  if(mkBusy||!db||!S||(D&&(D.status==='lobby'||D.status==='running')))return;
  if(Object.values(auctions).filter(a=>a.k==='m'&&a.st==='open').length>=MKN)return;
  mkBusy=true;
  try{
    const lk=await W(()=>db.doc('game/mlock').acquire({holder:me,ttlMs:30000}));if(!lk.acquired)return;
    const open=(await db.collection('auction').get()).docs.filter(d=>{const a=d.data();return a.k==='m'&&a.st==='open'}).length;
    let pr=cp(((await db.doc('market/pool').get()).data()||{}).list||[]);const n=Math.min(MKN-open,pr.length);if(n<=0)return;
    for(let k=0;k<n;k++){const p=pr.splice(Math.floor(Math.random()*pr.length),1)[0];ensure(p);p.v=val(p.s,p.a);const aid='m'+Date.now().toString(36)+k,min=Math.max(3e5,Math.round(p.v/1e5)*1e5),cpu=cpuSetup(p,min);
      await db.doc('auction/'+aid).set({k:'m',p,end:Date.now()+rnd(6,30)*3600000,min,st:'open',cpu});await cpuOpen(aid,cpu,min)}
    if(pr.length>25)pr=pr.sort((x,y)=>y.v-x.v).slice(0,25);
    await W(()=>db.doc('market/pool').set({list:pr}));
  }catch(e){console.error(e)}finally{mkBusy=false}
}
let sCat='gl',sScope='s';
