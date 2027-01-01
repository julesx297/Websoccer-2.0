const nextBid=a=>a.min;
const myBid=(a,c)=>Object.values(abids).find(b=>b.a===a.id&&b.club===c.id);
function newStar(){const pos=pick(['GK','DEF','DEF','MID','MID','FWD','FWD']),s=cl(Math.round(80+Math.random()*Math.random()*11),80,92),a=rnd(20,31),p={id:Math.random().toString(36).slice(2,9),n:pick(FN)+' '+pick(LN),p:pos,a,s,v:val(s,a),dp:rdp(pos)};ensure(p);p.v=vOf(p);return p}
async function makeAuctions(){}
/* Nach jedem 2. Spieltag: 6 Spieler aus der Datenbank auf den Transfermarkt, genau einer davon mit Stärke über 84. Die bisherigen verschwinden vom Markt. */
async function marketDrop(){}
const hcAuctionPending=a=>a&&(a.st==='settling'||a.st==='creating'&&Date.now()>=(a.created||a.end-4*3600000)+60000||a.st==='open'&&Date.now()>=a.end);
const hcAuctionValidBid=(a,b)=>b?.a===a.id&&typeof b.club==='string'&&b.club!==a.from&&Number.isSafeInteger(b.amt)&&b.amt>=a.min&&b.amt>0&&Number.isFinite(b.ts)&&b.ts<=a.end;
const hcAuctionReceipted=(c,id,kind)=>(c?.auctionReceipts||[]).some(x=>x.id===id&&x.kind===kind);
const hcAuctionReceipt=(c,id,kind,amount=0)=>{c.auctionReceipts=(c.auctionReceipts||[]).concat({id,kind,amount}).slice(-200)};
function maybeAuction(){if(aucBusy||!db)return;if(Object.values(auctions).some(hcAuctionPending))resolveAuctions()}
async function hcAuctionChoose(a,bids){
  const bs=bids.filter(b=>hcAuctionValidBid(a,b)).sort((x,y)=>y.amt-x.amt||x.ts-y.ts||x.club.localeCompare(y.club));
  for(const b of bs){const c=(await db.doc('clubs/'+b.club).get()).data();if(c&&c.budget>=b.amt&&clubRosterCount(c)<24&&!floanAllPlayers(c).some(p=>p.id===a.p.id))return {club:b.club,amt:b.amt}}
  return null
}
async function hcAuctionOpenFromSource(a){
  const ar=db.doc('auction/'+a.id),source=a.source||{kind:'d'},id=a.p.id;
  const clubsNow=(await db.collection('clubs').get()).docs,other=clubsNow.find(d=>floanAllPlayers(d.data()).some(p=>p.id===id)&&!(source.kind==='c'&&d.id===source.club&&d.data().players.some(p=>p.id===id)));
  const otherAuc=(await db.collection('auction').get()).docs.some(d=>d.id!==a.id&&['open','settling','creating'].includes(d.data().st)&&d.data().p?.id===id);
  if(other||otherAuc){await ar.update({st:'cancelled',note:'Spieler bereits vergeben'});return false}
  const poolRef=db.doc('market/pool'),starsRef=db.doc('game/stars'),pl=((await poolRef.get()).data()||{}).list||[],stars=(await starsRef.get()).data()||{};
  if(source.kind!=='p'&&pl.some(p=>p.id===id)||source.kind!=='s'&&(stars.list||[]).some(p=>p.id===id)){await ar.update({st:'cancelled',note:'Spieler inzwischen an anderer Stelle vorhanden'});return false}
  if(source.kind==='p'&&pl.some(p=>p.id===id))await poolRef.set({list:pl.filter(p=>p.id!==id)});
  if(source.kind==='s'&&(stars.list||[]).some(p=>p.id===id))await starsRef.set({...stars,list:stars.list.filter(p=>p.id!==id)});
  if(source.kind==='c'){
    const cr=db.doc('clubs/'+source.club),c=(await cr.get()).data(),p=c?.players?.find(q=>q.id===id);
    if(p){const err=lossErr(c.players,p);if(err){await ar.update({st:'cancelled',note:err});return false}await cr.update({players:c.players.filter(q=>q.id!==id)})}
  }
  await ar.update({st:'open',end:Date.now()+4*3600000});return true
}
async function resolveAuctions(){
  if(aucBusy)return;aucBusy=true;
  const ref=db.doc('game/alock'),holder=me+':auction:'+Date.now()+':'+Math.random().toString(36).slice(2,7);let acquired=false;
  try{
    const lk=await W(()=>ref.acquire({holder,ttlMs:60000}));if(!lk.acquired)return;acquired=true;
    const pending=(await db.collection('auction').get()).docs.map(d=>Object.assign({id:d.id},cp(d.data()))).filter(hcAuctionPending);
    if(!pending.length)return;
    const bids=(await db.collection('abids').get()).docs.map(d=>cp(d.data()));
    for(const a of pending){
      try{
        const ar=db.doc('auction/'+a.id);
        if(a.st==='creating'){await hcAuctionOpenFromSource(a);continue}
        // Persist the selected winner before any cash or player mutation.
        // Each subsequent write includes its own receipt, so an interrupted
        // worker can resume without awarding the player or charging twice.
        let win=a.settle?.win||null;
        if(a.st!=='settling'){win=await hcAuctionChoose(a,bids);await W(()=>ar.update({st:'settling',settle:{win}}))}
        if(win){
          let br=db.doc('clubs/'+win.club),c=cp((await br.get()).data());
          if(!hcAuctionReceipted(c,a.id,'buy')){
            if(!c||!hcAuctionValidBid(a,{a:a.id,club:win.club,amt:win.amt,ts:a.end})||c.budget<win.amt||clubRosterCount(c)>=24||floanAllPlayers(c).some(p=>p.id===a.p.id)){
              win=await hcAuctionChoose(a,bids);await W(()=>ar.update({settle:{win}}));
              if(win){br=db.doc('clubs/'+win.club);c=cp((await br.get()).data())}
            }
            if(win&&!hcAuctionReceipted(c,a.id,'buy')){
              if(!c||c.budget<win.amt||clubRosterCount(c)>=24||floanAllPlayers(c).some(p=>p.id===a.p.id))throw Error('Zuschlag wird erneut geprüft');
              const p=hcAuctionCurrentPlayer(a);ensure(p);thAdd(p,'Auktion',c.name,win.amt);c.players.push(Object.assign({},p,{ct:3}));c.budget-=win.amt;lgAdd(c,'Auktion: '+p.n,-win.amt);hcAuctionReceipt(c,a.id,'buy',win.amt);
              await W(()=>br.update({budget:c.budget,players:c.players,led:c.led||[],auctionReceipts:c.auctionReceipts}));
            }
          }
          if(win){
            if(a.from&&a.from!==win.club){const sr=db.doc('clubs/'+a.from),s=cp((await sr.get()).data());if(s&&!hcAuctionReceipted(s,a.id,'sell')){s.budget+=win.amt;lgAdd(s,'Auktion: '+a.p.n,win.amt);hcAuctionReceipt(s,a.id,'sell',win.amt);await W(()=>sr.update({budget:s.budget,led:s.led||[],auctionReceipts:s.auctionReceipts}))}}
            await W(()=>ar.update({st:'sold',winner:win.club,price:win.amt}));feed('🔨 '+a.p.n+' (Stärke '+a.p.s+') geht für '+eur(win.amt)+' an '+(c?.name||cn(win.club))+'.','a');continue
          }
        }
        const player=hcAuctionCurrentPlayer(a);let returned=false;
        if(a.from){const sr=db.doc('clubs/'+a.from),s=cp((await sr.get()).data());if(s){if(!hcAuctionReceipted(s,a.id,'return')){if(!floanAllPlayers(s).some(p=>p.id===player.id))s.players.push(player);hcAuctionReceipt(s,a.id,'return');await W(()=>sr.update({players:s.players,auctionReceipts:s.auctionReceipts}))}returned=true}}
        if(!returned){const pr=cp(((await db.doc('market/pool').get()).data()||{}).list||[]);if(!pr.some(p=>p.id===player.id)){pr.push(player);await W(()=>db.doc('market/pool').set({list:pr}))}}
        await W(()=>ar.update({st:'unsold'}));
      }catch(e){console.error('Auktion '+a.id,e)}
    }
  }catch(e){console.error(e)}finally{if(acquired)try{await W(()=>ref.acquire({holder,ttlMs:1}))}catch(e){}aucBusy=false}
}
const bid=aid=>guard(async()=>{const c=mine(),a=auctions[aid];if(!c||!a||a.st!=='open'||Date.now()>=a.end)throw new Error('Die Auktion ist beendet');const amt=Math.round(Number($('#ba_'+aid).value)),mn=a.min;if(!Number.isSafeInteger(amt)||!(amt>=mn))throw new Error('Mindestgebot: '+eur(mn));if(a.from===c.id)throw new Error('Du kannst nicht auf deinen eigenen Spieler bieten');if(amt>c.budget)throw new Error('Nicht genug Budget');if(clubRosterCount(c)>= 24)throw new Error('Kader voll (max. 24)');await db.doc('abids/'+aid+'_'+c.id).set({a:aid,club:c.id,amt,ts:Date.now()});toast('Gebot abgegeben: '+eur(amt)+'. Es ist geheim, bis die Auktion endet.')});
const aucCard=(a,c,now)=>{const mb=myBid(a,c),left=a.end-now,u=left<36e5?'hot':left<108e5?'warm':'',amt=mb?mb.amt:a.min;
  return `<article class="card auc hc-tr-auction" data-transfer-auction="${esc(a.id)}"><div class="hc-tr-auction-top"><span class="hc-tr-offer-kind">GEHEIME AUKTION</span><span class="timer ${u}">⏱ <span class="acd" data-e="${a.end}">${cdh(left)}</span></span></div>${hcTrPlayer(a.p,a.from?clubs[a.from]:null,a.min,'MINDESTGEBOT','Auktion')}<div class="hc-tr-bid"><div class="hc-tr-bid-label"><small>DEIN GEBOT</small><b>${mb?eur(mb.amt):'Noch kein Gebot'}</b></div><div class="bidin"><input id="ba_${a.id}" aria-label="Gebot für ${esc(a.p.n)}" type="number" inputmode="numeric" min="${a.min}" value="${amt}" oninput="bidPv('${a.id}')"><span class="cur">€</span></div><div class="hc-tr-note" id="bp_${a.id}">= ${eur(amt)}</div><div class="hc-tr-bid-presets">${[['Min.',0],['+5 %',.05],['+10 %',.1],['+25 %',.25]].map(([l,f])=>`<button class="ghost" onclick="bidQ('${a.id}',${a.min},${f})">${l}</button>`).join('')}</div><button class="pri hc-tr-bid-button" onclick="bid('${a.id}')">${mb?'Gebot ändern':'Gebot abgeben'}</button><small class="hc-tr-note">Dein Gebot bleibt bis zum Ablauf geheim.</small></div></article>`};
const bidPv=id=>{const v=Number(($('#ba_'+id)||{}).value),e=$('#bp_'+id);if(e)e.textContent='= '+(v>0?eur(v):'–')},bidQ=(id,mn,f)=>{const i=$('#ba_'+id);if(!i)return;i.value=Math.round(mn*(1+f)/1e4)*1e4||mn;if(f===0)i.value=mn;bidPv(id)};
function auctionHTML(c){
  const now=Date.now(),all=Object.values(auctions),open=all.filter(a=>a.st==='open').sort((x,y)=>x.end-y.end),settling=all.filter(a=>a.st==='settling'),done=all.filter(a=>a.st==='sold'||a.st==='unsold').sort((x,y)=>y.end-x.end).slice(0,6);
  return '<section class="hc-transfer-page">'+hcTrHeader('auction','Auktionen','SPIELERBIETEN',String(open.length),'laufende Auktionen',c)+
      (open.length?'<div class="hc-tr-auction-grid">'+open.map(a=>aucCard(a,c,now)).join('')+'</div>':'<div class="card hc-tr-empty"><b>Aktuell keine laufende Auktion</b><span>Neue Auktionen erscheinen hier, sobald sie gestartet werden.</span><button onclick="go(\'market\')">Zum Transfermarkt</button></div>')+
      (settling.length?'<section class="card hc-tr-section"><b>Auktionen werden ausgewertet</b><div class="hc-tr-player-list">'+settling.map(a=>hcTrPlayer(a.p,a.from?clubs[a.from]:null,a.min,'WIRD AUSGEWERTET','Auktion')).join('')+'</div></section>':'')+
      (done.length?'<section class="card hc-tr-section"><div class="hc-tr-section-head"><b>Zuletzt beendet</b><span class="hc-tr-badge">'+done.length+'</span></div><div class="hc-tr-player-list">'+done.map(a=>hcTrPlayer(a.p,a.st==='sold'?clubs[a.winner]:null,a.st==='sold'?a.price:a.min,a.st==='sold'?'ZUSCHLAG':'MINDESTGEBOT',a.st==='sold'?'Verkauft':'Kein Gebot')).join('')+'</div></section>':'')+'</section>';
}

const MKN=8;
function cpuSetup(p,min){const cpu={};Object.values(clubs).forEach(c=>{if(c.owner||!c.players||c.players.length>=23)return;const ss=c.players.map(q=>q.s).sort((a,b)=>b-a),t=ss[10]??50;if(p.s<t-2||c.budget<min*1.5||Math.random()>.55)return;const mx=Math.round(Math.min(p.v*(.9+Math.random()*.35),c.budget*.4)/1e4)*1e4;if(mx>=min)cpu[c.id]=mx});return cpu}
async function cpuOpen(aid,cpu,min){const e=Object.entries(cpu).sort((x,y)=>y[1]-x[1])[0];if(e)await db.doc('abids/'+aid+'_'+e[0]).set({a:aid,club:e[0],amt:min,ts:Date.now()})}
let mkBusy=false;
async function refillMarket(){}
let sCat='gl',sScope='s';
