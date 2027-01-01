/* Real-time computer club offers and counteroffers. */
const cpReady=o=>(o.st==='open'||o.inst&&o.st==='inst_open')&&o.cp&&hcOfferDue(o)<=Date.now();
const cnReady=o=>o.st==='counter'&&o.fc&&o.cdue&&hcCounterDue(o)<=Date.now();
async function resolveCounters(){
  const L=(await db.collection('offers').get()).docs.map(d=>Object.assign({id:d.id},cp(d.data()))).filter(cnReady);
  for(const o of L){const ref=db.doc('offers/'+o.id),bd=(await db.doc('clubs/'+o.from).get()).data(),sd=(await db.doc('clubs/'+o.to).get()).data(),p=sd&&sd.players.find(x=>x.id===o.pid);
    if(!p||!bd||p.ln){await ref.update({st:'failed',note:'Spieler nicht mehr verfügbar.'});continue}
    const swap=o.sw?bd.players.find(q=>q.id===o.sw):null;if(o.sw&&!swap){await ref.update({st:'failed',note:'Tauschspieler nicht mehr verfügbar.'});continue}
    bd.id=o.from;const decision=hcCpuBuyerCounter(o,p,bd,swap);
    if(decision.ok){const o2=Object.assign({},o,{amt:o.cn}),e=await transfer(o2);if(e)await ref.update({st:'failed',note:e});else{await ref.update({st:'accepted',amt:o.cn,note:decision.note});feed(tfTxt(o2),'t')}}
    else await ref.update({st:'rejected',note:decision.note})}}
let cpSt={t:0,e:''};
async function resolveCpuOffers(force){
  try{await resolveCpu0(force);cpSt={t:Date.now(),e:''}}catch(e){cpSt={t:Date.now(),e:String((e&&e.message)||e).slice(0,120)};console.error(e);if(force)throw e}
}
const cpHint=()=>{const od=(typeof offers!=='undefined'?offers:[]).filter(o=>cpReady(o)&&mine()&&o.from===mine().id);if(!od.length)return'';return`<div class="mut" style="margin:8px 0">${od.length} Antwort${od.length>1?'en sind':' ist'} fällig${cpSt.e?' (Fehler: '+esc(cpSt.e)+')':''}. <button onclick="guard(()=>resolveCpuOffers(true))">Jetzt abholen</button></div>`};
let cpScan=0,cpBusy=false;
async function resolveCpu0(force){
  if(cpBusy)return;
  // The UI subscribes to only the newest offers. Periodically check the full
  // list so an older due offer cannot get stuck outside those 160 rows.
  if(!force&&!offers.some(o=>cpReady(o)||cnReady(o))&&Date.now()-cpScan<5*60000)return;
  cpBusy=true;const ref=db.doc('game/olock'),holder=me+':offer:'+Date.now()+':'+Math.random().toString(36).slice(2,7);let acquired=false;
  try{
  const lk=await ref.acquire({holder,ttlMs:60000});if(!lk.acquired){if(force)throw new Error('Gerade prüft ein anderer Spieler, versuch es gleich noch mal');return}acquired=true;cpScan=Date.now();
  try{await resolveCounters()}catch(e){console.error(e)}
  const all=(await db.collection('offers').get()).docs.map(d=>Object.assign({id:d.id},cp(d.data()))).filter(cpReady);if(!all.length)return;
  const by={};all.forEach(o=>(by[o.pid]=by[o.pid]||[]).push(o));
  const fin=(o,st,note,x)=>db.doc('offers/'+o.id).update(Object.assign({st,note:note||''},x||{}));
  for(const pid of Object.keys(by)){
    const worth=o=>Number(o.amt||0)+(o.sw?Number(clubs[o.from]?.players?.find(q=>q.id===o.sw)?.v||0):0);
    const L=by[pid].sort((a,b)=>(a.ty==='loan'?1:0)-(b.ty==='loan'?1:0)||worth(b)-worth(a)||a.ts-b.ts);let done=false;const counters=[];
    for(const o of L){
      if(done){await fin(o,'rejected','Ein anderes Angebot wurde angenommen.');continue}
      let p=null,seller=null,buyer=null;
      if(o.to==='pool'){p=cp(((await db.doc('market/pool').get()).data()||{}).list||[]).find(x=>x.id===pid);if(p){ensure(p);p.v=vOf(p)}}
      else{seller=(await db.doc('clubs/'+o.to).get()).data();if(seller){seller.id=o.to;p=seller.players.find(x=>x.id===pid);if(p&&p.ln)p=null;if(p&&o.ls&&!p.ls)p=null}}
      if(!p){await fin(o,'rejected','Der Spieler ist nicht mehr verfügbar.');continue}
      if(seller?.owner){if(!o.inst)await db.doc('offers/'+o.id).update({cp:0,note:'Der Verein hat jetzt einen menschlichen Manager; er entscheidet selbst.'});continue}
      buyer=(await db.doc('clubs/'+o.from).get()).data();if(!buyer){await fin(o,'rejected','Käuferverein nicht mehr verfügbar.');continue}buyer.id=o.from;
      // The transactional installment rules retain their already agreed
      // eligibility, price floors and outstanding-payment limits.
      if(o.inst){const e=await transfer(o);if(e==='BUSY')continue;if(e)await fin(o,'failed',e);else{feed(tfTxt(o),'t');done=true}continue}
      if(!Number.isFinite(o.amt)||o.amt<0||buyer.budget<o.amt){await fin(o,'rejected','Nicht genügend Budget.');continue}
      if(!o.sw&&clubRosterCount(buyer)>=24){await fin(o,'rejected','Dein Kader war voll.');continue}
      if(!seller&&(o.ty==='loan'||o.sw)){await fin(o,'rejected','Nur ein Kauf ist möglich.');continue}
      const sw=o.sw?buyer.players.find(x=>x.id===o.sw):null;
      if(o.sw&&!sw){await fin(o,'rejected','Tauschspieler nicht mehr verfügbar.');continue}
      let decision=o.ty==='loan'?hcLoanDecision(p,seller,buyer,o.amt):o.sw?hcSwapDecision(p,seller,buyer,sw,o.amt):hcCashDecision(p,seller,buyer,o.amt);
      if(decision.st==='counter'){counters.push({o,decision});continue}
      if(decision.st==='rejected'){await fin(o,'rejected',decision.note);continue}
      const e=await transfer(o);if(e){await fin(o,'failed',e);continue}
      await fin(o,'accepted',decision.note);feed(tfTxt(o),'t');done=true
    }
    for(let i=0;i<counters.length;i++){const {o,decision}=counters[i];if(done)await fin(o,'rejected','Ein anderes Angebot wurde angenommen.');else if(i===0)await fin(o,'counter',decision.note,{cn:decision.cn});else await fin(o,'rejected','Der Verein verhandelt bereits mit einem anderen Interessenten.')}
  }
  }finally{if(acquired)try{await ref.acquire({holder,ttlMs:1})}catch(e){}cpBusy=false}
}
/* Angebote auf dem Transfermarkt laufen nach 2 Spieltagen ab */
async function expireListings(st){
  for(const id of IDS){const c=clubs[id];if(!c||!c.owner||!(c.players||[]).some(p=>p.ls&&(p.ls.s<st.season||st.md>=p.ls.md+1)))continue;
    const ref=db.doc('clubs/'+id),cur=(await ref.get()).data();if(!cur)continue;let ch=false;cur.players.forEach(p=>{if(p.ls&&(p.ls.s<st.season||st.md>=p.ls.md+1)){delete p.ls;ch=true}});if(ch)await ref.update({players:cur.players})}
}
/* Manager gegen Manager: Gegenangebot auf ein eingehendes Angebot */
const counterDlg=id=>{const o=offers.find(x=>x.id===id);if(!o||o.st!=='open'||o.ty==='loan')return;dlg(`<div class="row" style="justify-content:space-between"><b style="font-size:18px">Gegenangebot</b><button onclick="backD()">✕</button></div><div style="margin:10px 0">${o.sw?`${esc(o.fn)} tauscht ${esc(o.swn||'einen Spieler')} gegen ${esc(o.pn)}${o.amt>0?' und zahlt <b>'+eur(o.amt)+'</b> dazu':' ohne Zuzahlung'}. Wie viel Zuzahlung verlangst du?`:`${esc(o.fn)} bietet <b>${eur(o.amt)}</b> für ${esc(o.pn)}. Nenne deinen Preis:`}</div><div class="mut" style="font-size:12.5px;margin-bottom:8px">Der Verein antwortet in 1 bis 3 Stunden. Stimmt er zu, ist der Spieler sofort verkauft. Du musst nichts mehr bestätigen.</div><div class="row"><input id="cnv" type="number" inputmode="numeric" value="${o.sw?Math.max(500000,Math.round(o.amt*1.3/100000)*100000):Math.round(o.amt*1.15/1000)*1000}" style="flex:1;margin:0"><button class="pri" onclick="sendCounter('${id}')">Senden</button></div>`)};
const sendCounter=id=>guard(async()=>{const o=offers.find(x=>x.id===id),v=Math.round(Number($('#cnv').value));if(!o||o.st!=='open')return;if(!(v>o.amt))throw new Error(o.sw?'Die Zuzahlung muss höher als im Angebot sein':'Das Gegenangebot muss höher als das Angebot sein');await db.doc('offers/'+id).update({st:'counter',cn:v,cdue:cpDue(),cts:Date.now()});closeD();toast('Gegenangebot gesendet. Antwort in 1 bis 3 Stunden.')});
const ansCounter=(id,yes)=>guard(async()=>{const o=offers.find(x=>x.id===id);if(!o||o.st!=='counter')return;const ref=db.doc('offers/'+id);if(!yes){await ref.update({st:'rejected'});return}
  const o2=Object.assign({},o,{amt:o.cn});if(o.cp&&o.to!=='pool'&&!o.inst){const seller=(await db.doc('clubs/'+o.to).get()).data(),buyer=(await db.doc('clubs/'+o.from).get()).data(),p=seller?.players?.find(x=>x.id===o.pid),swap=o.sw?buyer?.players?.find(x=>x.id===o.sw):null;const why=seller?.owner?'Der Verein hat jetzt einen Manager. Bitte sende ein neues Angebot.':hcSaleBlock({...seller,id:o.to},p,swap);if(why){await ref.update({st:'failed',note:why});throw new Error(why)}}if(mine().budget<o2.amt)throw new Error('Nicht genug Budget');const e=await transfer(o2);if(e){await ref.update({st:'failed',note:e});throw new Error(e)}await ref.update({st:'accepted',amt:o2.amt});feed(tfTxt(o2),'t')});
/* Spielerberater: jeder Spieler hat einen Wunsch (fest aus der Spieler-ID) */
const WISH=[['geld','Geld','will mehr verdienen (Gehalt +8 %)'],['spiel','Spielzeit','will Stammspieler sein (als Reservist fordert er mehr Gehalt und sagt seltener zu)'],['titel','Titel','will um Titel mitspielen (in den Top 4 Gehalt −5 %, sonst +10 %)'],['treue','Vereinstreue','bleibt gern (Gehalt −5 %)']];
const wishOf=p=>WISH[_h('w'+p.id)%4];
function advM(p,c){const w=wishOf(p)[0];if(w==='geld')return 1.08;if(w==='treue')return .95;
  if(w==='spiel'){const st=effLineup(c).some(x=>x.p&&x.p.id===p.id);return st?1:1.1}
  if(w==='titel'){const i=table(lgOf(c.id)).findIndex(x=>x.id===c.id);return i>=0&&i<4?.95:1.1}return 1}
const advNote=(p,c)=>{const w=wishOf(p),m=advM(p,c);return`<div class="card" style="margin:0 0 10px"><b>Berater</b><div class="mut" style="margin-top:4px">${esc(p.n)}: ${w[1]}. Er ${w[2]}.<br>Gehaltsforderung aktuell: <b style="color:${m>1?'var(--bad)':m<1?'var(--acc)':'var(--txt)'}">${m>1?'+':m<1?'−':'±'}${Math.round(Math.abs(m-1)*100)} %</b></div></div>`};
