const nextBid=a=>a.min;
const myBid=(a,c)=>Object.values(abids).find(b=>b.a===a.id&&b.club===c.id);
function newStar(){const pos=pick(['GK','DEF','DEF','MID','MID','FWD','FWD']),s=cl(Math.round(80+Math.random()*Math.random()*11),80,92),a=rnd(20,31),p={id:Math.random().toString(36).slice(2,9),n:pick(FN)+' '+pick(LN),p:pos,a,s,v:val(s,a),dp:rdp(pos)};ensure(p);p.v=vOf(p);return p}
async function makeAuctions(){}
/* Nach jedem 2. Spieltag: 6 Spieler aus der Datenbank auf den Transfermarkt, genau einer davon mit Stärke über 84. Die bisherigen verschwinden vom Markt. */
async function marketDrop(){}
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
      for(const b of bs){const cd=cp((await db.doc('clubs/'+b.club).get()).data());if(cd.budget>=b.amt&&clubRosterCount(cd)< 24){top=b;break}}
      const win=top?{club:top.club,amt:top.amt}:null;
      if(win){const cd=cp((await db.doc('clubs/'+win.club).get()).data());ensure(a.p);thAdd(a.p,'Auktion',cd.name,win.amt);cd.players.push(Object.assign({},a.p,{ct:3}));cd.budget-=win.amt;lgAdd(cd,'Auktion: '+a.p.n,-win.amt);await W(()=>db.doc('clubs/'+win.club).update({budget:cd.budget,players:cd.players,led:cd.led||[]}));if(a.from&&clubs[a.from]&&a.from!==win.club){const sd=cp((await db.doc('clubs/'+a.from).get()).data());sd.budget+=win.amt;lgAdd(sd,'Auktion: '+a.p.n,win.amt);await W(()=>db.doc('clubs/'+a.from).update({budget:sd.budget,led:sd.led||[]}))}await W(()=>db.doc('auction/'+a.id).update({st:'sold',winner:win.club,price:win.amt}));feed(`🔨 ${a.p.n} (Stärke ${a.p.s}) geht für ${eur(win.amt)} an ${cd.name}.`,'a')}
      else if(a.from&&clubs[a.from]){const sd=cp((await db.doc('clubs/'+a.from).get()).data());sd.players.push(a.p);await W(()=>db.doc('clubs/'+a.from).update({players:sd.players}));await W(()=>db.doc('auction/'+a.id).update({st:'unsold'}))}
      else{const pr=cp(((await db.doc('market/pool').get()).data()||{}).list||[]);pr.push(a.p);await W(()=>db.doc('market/pool').set({list:pr}));await W(()=>db.doc('auction/'+a.id).update({st:'unsold'}))}
    }
  }catch(e){console.error(e)}finally{aucBusy=false}
}
const bid=aid=>guard(async()=>{const c=mine(),a=auctions[aid];if(!c||!a||a.st!=='open'||Date.now()>=a.end)throw new Error('Die Auktion ist beendet');const amt=Math.round(Number($('#ba_'+aid).value)),mn=a.min;if(!(amt>=mn))throw new Error('Mindestgebot: '+eur(mn));if(amt>c.budget)throw new Error('Nicht genug Budget');if(clubRosterCount(c)>= 24)throw new Error('Kader voll (max. 24)');await db.doc('abids/'+aid+'_'+c.id).set({a:aid,club:c.id,amt,ts:Date.now()});toast('Gebot abgegeben: '+eur(amt)+'. Es ist geheim, bis die Auktion endet.')});
const aucCard=(a,c,now)=>{const mb=myBid(a,c),left=a.end-now,u=left<36e5?'hot':left<108e5?'warm':'',amt=mb?mb.amt:a.min;
  return `<article class="card auc hc-tr-auction" data-transfer-auction="${esc(a.id)}"><div class="hc-tr-auction-top"><span class="hc-tr-offer-kind">GEHEIME AUKTION</span><span class="timer ${u}">⏱ <span class="acd" data-e="${a.end}">${cdh(left)}</span></span></div>${hcTrPlayer(a.p,a.from?clubs[a.from]:null,a.min,'MINDESTGEBOT','Auktion')}<div class="hc-tr-bid"><div class="hc-tr-bid-label"><small>DEIN GEBOT</small><b>${mb?eur(mb.amt):'Noch kein Gebot'}</b></div><div class="bidin"><input id="ba_${a.id}" aria-label="Gebot für ${esc(a.p.n)}" type="number" inputmode="numeric" min="${a.min}" value="${amt}" oninput="bidPv('${a.id}')"><span class="cur">€</span></div><div class="hc-tr-note" id="bp_${a.id}">= ${eur(amt)}</div><div class="hc-tr-bid-presets">${[['Min.',0],['+5 %',.05],['+10 %',.1],['+25 %',.25]].map(([l,f])=>`<button class="ghost" onclick="bidQ('${a.id}',${a.min},${f})">${l}</button>`).join('')}</div><button class="pri hc-tr-bid-button" onclick="bid('${a.id}')">${mb?'Gebot ändern':'Gebot abgeben'}</button><small class="hc-tr-note">Dein Gebot bleibt bis zum Ablauf geheim.</small></div></article>`};
const bidPv=id=>{const v=Number(($('#ba_'+id)||{}).value),e=$('#bp_'+id);if(e)e.textContent='= '+(v>0?eur(v):'–')},bidQ=(id,mn,f)=>{const i=$('#ba_'+id);if(!i)return;i.value=Math.round(mn*(1+f)/1e4)*1e4||mn;if(f===0)i.value=mn;bidPv(id)};
function auctionHTML(c){
  const now=Date.now(),all=Object.values(auctions),open=all.filter(a=>a.st==='open').sort((x,y)=>x.end-y.end),done=all.filter(a=>a.st!=='open').sort((x,y)=>y.end-x.end).slice(0,6);
  return '<section class="hc-transfer-page">'+hcTrHeader('auction','Auktionen','SPIELERBIETEN',String(open.length),'laufende Auktionen',c)+
      (open.length?'<div class="hc-tr-auction-grid">'+open.map(a=>aucCard(a,c,now)).join('')+'</div>':'<div class="card hc-tr-empty"><b>Aktuell keine laufende Auktion</b><span>Neue Auktionen erscheinen hier, sobald sie gestartet werden.</span><button onclick="go(\'market\')">Zum Transfermarkt</button></div>')+
      (done.length?'<section class="card hc-tr-section"><div class="hc-tr-section-head"><b>Zuletzt beendet</b><span class="hc-tr-badge">'+done.length+'</span></div><div class="hc-tr-player-list">'+done.map(a=>hcTrPlayer(a.p,a.st==='sold'?clubs[a.winner]:null,a.st==='sold'?a.price:a.min,a.st==='sold'?'ZUSCHLAG':'MINDESTGEBOT',a.st==='sold'?'Verkauft':'Kein Gebot')).join('')+'</div></section>':'')+'</section>';
}

const MKN=8;
function cpuSetup(p,min){const cpu={};Object.values(clubs).forEach(c=>{if(c.owner||!c.players||c.players.length>=23)return;const ss=c.players.map(q=>q.s).sort((a,b)=>b-a),t=ss[10]??50;if(p.s<t-2||c.budget<min*1.5||Math.random()>.55)return;const mx=Math.round(Math.min(p.v*(.9+Math.random()*.35),c.budget*.4)/1e4)*1e4;if(mx>=min)cpu[c.id]=mx});return cpu}
async function cpuOpen(aid,cpu,min){const e=Object.entries(cpu).sort((x,y)=>y[1]-x[1])[0];if(e)await db.doc('abids/'+aid+'_'+e[0]).set({a:aid,club:e[0],amt:min,ts:Date.now()})}
let mkBusy=false;
async function refillMarket(){}
let sCat='gl',sScope='s';
