/* Computer club negotiation uses its own real roster, position cover,
   contracts, development, finances and player usage. The target price is
   deterministic under identical conditions, not rerolled by repeated offers. */
const HC_OFFER_HOUR=3600000;
const cpDue=(now=Date.now(),random=Math.random)=>now+Math.round((1+2*random())*HC_OFFER_HOUR);
function hcOfferDue(o){
  const due=Number(o?.due)||0,created=Number(o?.ts)||0;
  if(o?.inst||o?.cpV===2||!created||due<=created+HC_OFFER_HOUR)return due;
  // Old offers were scheduled in 1–6h. Compress their original delay
  // proportionally; never lengthen an existing appointment.
  return Math.min(due,created+Math.round(HC_OFFER_HOUR+cl((due-created-HC_OFFER_HOUR)/(5*HC_OFFER_HOUR),0,1)*2*HC_OFFER_HOUR));
}
const hcCounterDue=o=>Number(o?.cdue)||0;
const hcRoundOffer=n=>Math.max(0,Math.ceil(n/1000)*1000);
function hcSaleBlock(c,p,swap=null){
  if(!c||!p||p.ln)return 'Spieler nicht verfügbar oder bereits verliehen.';
  const after=(c.players||[]).filter(x=>x.id!==p.id).concat(swap?[swap]:[]);
  if(after.length<14)return 'Der Verein braucht mindestens 14 aktive Spieler.';
  if(after.filter(q=>q.p==='GK').length<Math.min(2,c.players.filter(q=>q.p==='GK').length))return 'Der Verein würde ohne ausreichenden Torwart-Ersatz bleiben.';
  if(mkCover(c,after)<mkCover(c,c.players))return 'Der Verein hat auf seiner Position keinen ausreichenden Ersatz.';
  return ''
}
function hcSalePolicy(p,c,season=S?.season||1){
  const value=Math.max(1000,Number(p.v)||vOf(p)),players=c.players||[],ordered=players.slice().sort((a,b)=>b.s-a.s||String(a.id).localeCompare(String(b.id))),rank=ordered.findIndex(x=>x.id===p.id);
  const primary=dpOf(p),same=players.filter(x=>hasRole(x,primary)),needed=slotsOf(c).filter(x=>x.role===primary).length,depth=same.length-Math.max(1,needed),games=Math.max(0,(S?.season===season?S?.md||1:1)-1),usage=games>=4?cl((p.mn||0)/(90*games),0,1):null;
  const top=rank>=0&&rank<3,starter=top||rank>=0&&rank<11||usage!=null&&usage>=.65,young=p.a<=21,old=p.a>=31,short=(p.ct??3)<=1,long=(p.ct??3)>=4;
  const reserve=Math.max(5e6,clubWages(c)*6),cash=Number(c.budget)||0,debt=cash<0,pressure=cash<reserve,wealth=cash>=Math.max(25e6,reserve*3);
  const scarce=depth<=0||!(p.inj>0)&&same.filter(q=>!(q.inj>0)).length<=Math.max(1,needed),surplus=depth>=2||players.length>=22&&!starter,listed=!!p.ls?.ask;
  let ratio=1.10+(_h('sale-v2|'+c.id+'|'+p.id+'|'+season)%7)/100,reason=[];
  const bump=(v,n)=>{ratio+=v;reason.push({v,n})};
  if(starter)bump(.12,'Wichtiger Stammspieler');
  else bump(-.06,'Nicht fest eingeplant');
  if(top)bump(.18,'Leistungsträger des Vereins');
  if(scarce)bump(.11,'Wenig Ersatz auf seiner Position');
  else if(surplus)bump(-.09,'Mehrere Alternativen auf seiner Position');
  if(young)bump(.065+cl(((p.pt??p.s)-p.s)/20,0,1)*.12,'Langfristige Kaderplanung für einen jungen Spieler');
  else if(p.a<=24)bump(.035,'Spieler im Aufbau');
  if(old)bump(p.a>=34?-.11:-.065,'Erfahrener Spieler mit kürzerer Perspektive');
  if(short)bump(-.14,'Vertrag endet zum Saisonende');
  else if((p.ct??3)===2)bump(-.025,'Kürzere Vertragslaufzeit');
  else if(long)bump(.055,'Langfristiger Vertrag');
  if(debt)bump(-.17,'Verein muss seine Finanzen entlasten');
  else if(pressure)bump(-.09,'Verein benötigt finanziellen Spielraum');
  else if(wealth)bump(.045,'Verein steht finanziell gut da');
  if((p.nn||0)>=5){const note=p.nt/p.nn;if(note>=7.4)bump(.035,'Überzeugende Saisonleistungen');else if(note<=6.3&&!starter)bump(-.025,'Zuletzt schwächere Leistungen')}
  // A published asking price is a commitment: depth and safety may block a
  // deal, but the asking price itself is never raised by hidden modifiers.
  const discount=cl((debt?.08:pressure?.04:0)+(surplus?.025:0)+(short?.035:0),0,.12);
  const target=hcRoundOffer(listed?Math.max(1000,p.ls.ask*(1-discount)):value*cl(ratio,debt||short?.82:.90,1.95));
  const flexible=debt||short||surplus&&!starter,band=cl(.87+(top?.045:0)+(scarce?.035:0)-(flexible?.07:0)-(listed?.02:0),.75,.95);
  if(listed)reason.unshift({v:1,n:'Spieler auf dem Transfermarkt'});
  const why=reason.sort((a,b)=>Math.abs(b.v)-Math.abs(a.v)).slice(0,2).map(x=>x.n).join(' · ');
  return {value,target,band,why,top,starter,surplus,scarce,young,old,short,debt,pressure,wealth,flexible,listed,depth}
}
const cpuT=(p,c)=>hcSalePolicy(p,c).target;
const poolT=(p,buyer=null)=>{
  const base=(p.v||vOf(p))*(1+(_h('pool|'+p.id)%11)/100);
  if(!buyer)return hcRoundOffer(base);
  const need=mkNeed(mkPlan(buyer),p,-1),wish=wishOf(p)[0],shift=wish==='spiel'?(need>4?-.025:need<=0?.045:0):wish==='titel'&&lgOf(buyer.id)===1?-.02:0;
  return hcRoundOffer(cl(base*(1+shift),(p.v||vOf(p))*.99,(p.v||vOf(p))*1.16))
};
function hcCounterPrice(price,offer,policy){
  const concession=policy.flexible?.05:policy.top?.01:.025;
  return Math.min(price,Math.max(hcRoundOffer(offer+1),hcRoundOffer(price*(1-concession))));
}
function hcCashDecision(p,seller,buyer,offer){
  if(!seller){const t=poolT(p,buyer);if(offer>=t)return {st:'accepted',note:'Der Spieler akzeptiert das Vertragsangebot.'};if(offer>=t*.85)return {st:'counter',cn:hcCounterPrice(t,offer,{flexible:false}),note:'Der Spielerberater ist zu Verhandlungen bereit.'};return{st:'rejected',note:'Das Angebot liegt unter der Preisvorstellung des Spielerberaters.'}}
  const safety=hcSaleBlock(seller,p);if(safety)return{st:'rejected',note:safety};
  const policy=hcSalePolicy(p,seller),n=policy.why;
  if(offer>=policy.target)return{st:'accepted',note:'Der Verein stimmt zu: '+n+'.'};
  if(offer>=policy.target*policy.band)return{st:'counter',cn:hcCounterPrice(policy.target,offer,policy),note:'Der Verein ist verhandlungsbereit: '+n+'.'};
  return{st:'rejected',note:'Das Gebot ist zu niedrig: '+n+'.'}
}
function hcLoanDecision(p,seller,buyer,offer){
  const safety=hcSaleBlock(seller,p);if(safety)return{st:'rejected',note:safety};
  const policy=hcSalePolicy(p,seller);if(policy.short)return{st:'rejected',note:'Sein Vertrag läuft aus; der Verein möchte ihn nicht verleihen.'};
  if(policy.top)return{st:'rejected',note:'Der Verein benötigt seinen Leistungsträger selbst.'};
  const need=mkNeed(mkPlan(buyer),p,-1),practice=policy.young&&!policy.starter&&need>3,days=cl((NMD-(S?.md||1)+1)/NMD,.25,1);
  const fee=hcRoundOffer(policy.value*cl((policy.starter?.20:.09)+(policy.scarce?.035:0)-(practice?.025:0)-(policy.debt?.02:0),.05,.26)*days);
  const note=practice?'Spielpraxis bei deinem Verein ist attraktiv':policy.starter?'Der Spieler gehört zur Stammelf':'Der Spieler kann vorübergehend abgegeben werden';
  if(offer>=fee)return{st:'accepted',note:note+'.'};
  if(offer>=fee*(policy.starter?.85:.65))return{st:'counter',cn:hcCounterPrice(fee,offer,policy),note:note+'; höhere Leihgebühr erforderlich.'};
  return{st:'rejected',note:'Zu niedrige Leihgebühr. '+note+'.'}
}
function hcSwapDecision(p,seller,buyer,sw,offer){
  if(!sw||sw.ln)return{st:'rejected',note:'Tauschspieler nicht verfügbar.'};
  const safety=hcSaleBlock(seller,p,sw);if(safety)return{st:'rejected',note:safety};
  const policy=hcSalePolicy(p,seller),rest={...seller,players:seller.players.filter(q=>q.id!==p.id)},need=mkNeed(mkPlan(rest),sw,-1),like=need>=3,
    credit=(sw.v||vOf(sw))*cl(1+(like?.08:-.06)+(sw.a<=23?.035:0)-(sw.a>=31?.06:0),.82,1.13),want=hcRoundOffer(policy.target-credit);
  if(policy.starter&&!like&&sw.s<p.s-6&&offer<want)return{st:'rejected',note:'Der angebotene Tauschspieler passt nicht ausreichend in die Kaderplanung.'};
  const note=like?'Der Tauschspieler passt zum Positionsbedarf':'Der Tauschspieler ist kein idealer Ersatz';
  if(offer>=want)return{st:'accepted',note:note+'. Gesamtwert akzeptiert.'};
  if(credit+offer>=policy.target*policy.band)return{st:'counter',cn:hcCounterPrice(want,offer,policy),note:note+'; der Verein verlangt mehr Zuzahlung.'};
  return{st:'rejected',note:'Gesamtwert zu niedrig. '+note+'.'}
}
function hcCpuBuyerCounter(o,p,buyer,swap=null){
  if(!buyer||buyer.owner)return {ok:false,note:'Der Manager des Vereins entscheidet jetzt selbst.'};
  if(o.cn<=0||cpuBud(buyer)<o.cn||!swap&&clubRosterCount(buyer)>=24)return{ok:false,note:'Budgetreserve oder Kaderplatz reicht nicht mehr aus.'};
  const plan=mkPlan(buyer),need=mkNeed(plan,p,-2);if(!(need>0))return{ok:false,note:'Der Verein hat auf der Position inzwischen keinen Bedarf mehr.'};
  const ratio=cl(1.05+cl(need,0,12)*.028+(p.a<=23?.035:0)-(p.a>=31?.045:0),1.02,1.45),limit=hcRoundOffer((p.v||vOf(p))*ratio-(swap?swap.v||vOf(swap):0));
  return o.cn<=limit?{ok:true,note:'Der Spieler deckt einen Kaderbedarf und passt ins Budget.'}:{ok:false,note:'Die geforderte Ablöse ist gemessen am Kaderbedarf zu hoch.'}
}
