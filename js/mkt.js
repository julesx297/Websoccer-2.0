/* Transfermarkt: Computervereine setzen Spieler an, kaufen, verkaufen und machen Managern Angebote */
const MKT_TG={GK:2,DEF:5,MID:5,FWD:4},mkLvl=(c,pos)=>c.players.filter(x=>hasPositionGroup(x,pos)).map(x=>x.s).sort((a,b)=>b-a);
/* Native coverage uses distinct footballers, so a versatile player cannot fill two starting slots at once. */
function mkCover(c,players=c.players){
  const roles=slotsOf(c).map(x=>x.role),by=roles.map(r=>players.filter(p=>hasRole(p,r)).map(p=>p.id)),at={};
  function aug(i,seen){for(const id of by[i]){if(seen.has(id))continue;seen.add(id);if(at[id]===undefined||aug(at[id],seen)){at[id]=i;return true}}return false}
  return by.reduce((n,_,i)=>n+(aug(i,new Set())?1:0),0);
}
function mkPlan(c){
  const roles={},need={GK:2,DEF:2,MID:2,FWD:2};
  for(const x of slotsOf(c)){if(x.pos!=='GK')need[x.pos]++;roles[x.role]=(roles[x.role]||0)+1}
  const role=Object.fromEntries(Object.entries(roles).map(([r,n])=>[r,{n,L:c.players.filter(p=>hasRole(p,r)).map(p=>p.s).sort((a,b)=>b-a)}]));
  const group=Object.fromEntries(Object.keys(need).map(k=>[k,mkLvl(c,k)]));
  return{role,group,need,coverage:mkCover(c),n:c.players.length,avg:mkAvg(c)};
}
function mkNeed(plan,p,sl=1){
  let score=-Infinity;
  for(const [r,{n,L}]of Object.entries(plan.role)){
    if(!hasRole(p,r))continue;
    const min=L[n-1]??plan.avg-6,back=L[n]??plan.avg-6;
    if(L.length<n)score=Math.max(score,10+(p.s-plan.avg)*.35);
    else if(r==='GK'&&L.length<2)score=Math.max(score,7+(p.s-plan.avg)*.35);
    else if(p.s>min+Math.max(1,sl))score=Math.max(score,4+(p.s-min)*.9);
    else if(L.length<=n&&p.s>=plan.avg-6)score=Math.max(score,3+(p.s-plan.avg)*.4);
    else if(plan.n<20&&p.s>back+Math.max(1,sl))score=Math.max(score,2+(p.s-back)*.45);
  }
  for(const [k,L]of Object.entries(plan.group))if(hasPositionGroup(p,k)&&L.length<plan.need[k]&&p.s>=plan.avg-8)score=Math.max(score,3+(p.s-plan.avg)*.4);
  return score;
}
const mkFit=(c,p,sl)=>mkNeed(mkPlan(c),p,sl)>0;
function mkCandidate(plan,p,price,bud){
  const need=mkNeed(plan,p),talent=cl((p.pt||p.s)-p.s,0,20)*.12+(p.a<=23?1:p.a>=31?-1.5:0);
  return need+(p.s-plan.avg)*.22+talent-1.6*price/Math.max(1,bud);
}
function mkCanSell(c,p,min=16){
  if(c.players.length<=min||p.ln||lossErr(c.players,p))return false;
  const rest=c.players.filter(x=>x.id!==p.id);
  if(p.p==='GK'&&rest.filter(x=>x.p==='GK').length<Math.min(2,c.players.filter(x=>x.p==='GK').length))return false;
  if(mkCover(c,rest)<mkCover(c))return false;
  return true;
}
// When cash is genuinely negative, prefer a valuable but replaceable player over
// repeatedly listing cheap reserves that cannot reduce the wage bill.
const mkDebtSaleScore=(c,p)=>Math.max(0,p.v||0)+30*wage(p)-5e5*Math.max(0,p.s-mkAvg(c));
const mkAvg=c=>{const s=c.players.map(x=>x.s).sort((a,b)=>b-a).slice(0,14);return s.reduce((a,b)=>a+b,0)/(s.length||1)};
const mkR=a=>a[Math.floor(Math.random()*a.length)],mkK=x=>Math.ceil(x/1000)*1000;
const isTop=(c,p)=>c.players.filter(x=>x.s>p.s||(x.s===p.s&&x.id<p.id)).length<3;
async function cpuMarket(st){
  const nm=st.md>=NMD?1:st.md+1,ns=st.md>=NMD?st.season+1:st.season,posts=[];
  /* 1) Offene Computer-Angebote an Manager: Gegenangebote prüfen, alte verfallen lassen */
  const allO=(await db.collection('offers').get()).docs.map(d=>Object.assign({id:d.id},cp(d.data())));
  for(const o of allO.filter(o=>o.fc&&(o.st==='open'||o.st==='counter'))){
    const ref=db.doc('offers/'+o.id);
    if(o.st==='counter'){
      if(o.cdue)continue;
      const bd=(await db.doc('clubs/'+o.from).get()).data(),sd=(await db.doc('clubs/'+o.to).get()).data(),p=sd&&sd.players.find(x=>x.id===o.pid);
      if(!p||!bd){await ref.update({st:'failed',note:'Spieler nicht mehr da'});continue}
      p.v=p.v||vOf(p);
      bd.id=o.from;const decision=hcCpuBuyerCounter(o,p,bd,o.sw?bd.players.find(q=>q.id===o.sw):null);if(decision.ok){const o2=Object.assign({},o,{amt:o.cn}),e=await transfer(o2);if(e)await ref.update({st:'failed',note:e});else{await ref.update({st:'accepted',amt:o.cn});feed(tfTxt(o2),'t')}}
      else await ref.update({st:'rejected',note:decision.note});
      continue}
    if(st.season!==o.fs||st.md>=o.fm+1)await ref.update({st:'cancelled',note:'abgelaufen'})}
  const open=allO.filter(o=>o.st==='open'&&o.fc&&!(st.season!==o.fs||st.md>=o.fm+1));
  const cs={},ops={};
  for(const id of IDS){const d=(await db.doc('clubs/'+id).get()).data();if(d){cs[id]=cp(d);cs[id].id=id;ops[id]={rm:new Set(),add:[],bd:0,ls:{}}}}
  const ids=IDS.filter(id=>cs[id]),cpu=ids.filter(id=>!cs[id].owner),hum=ids.filter(id=>cs[id].owner);
  let pr=cp(((await db.doc('market/pool').get()).data()||{}).list||[]),poolCh=false;
  // Reserve places for outgoing loans and cash/slots for open offers; avoid overcommitting a club.
  const sent={};ids.forEach(id=>cs[id].players.forEach(p=>{if(p.ln?.from)sent[p.ln.from]=(sent[p.ln.from]||0)+1}));
  const held=id=>open.filter(o=>o.from===id),funds=c=>Math.max(0,cpuBud(c)-held(c.id).reduce((sum,o)=>sum+(o.amt||0),0)),space=c=>c.players.length+(sent[c.id]||0)+held(c.id).length;
  const used=new Set(),setLs=(id,p,ls)=>{if(ls)p.ls=ls;else delete p.ls;ops[id].ls[p.id]=ls||null};
  const move=(from,to,p,price,type='')=>{used.add(p.id);if(from){cs[from].players=cs[from].players.filter(x=>x.id!==p.id);ops[from].rm.add(p.id);cs[from].budget+=price;ops[from].bd+=price}
    const q=Object.assign({},p);delete q.ls;if(!q.ct||q.ct<1)q.ct=2;try{thAdd(q,from?cs[from].name:'Vereinslos',cs[to].name,price,type)}catch(e){}cs[to].players.push(q);ops[to].add.push(q);cs[to].budget-=price;ops[to].bd-=price};
  /* 2) Listen der Computervereine: abgelaufene entfernen */
  cpu.forEach(id=>cs[id].players.forEach(p=>{if(p.ls&&(p.ls.s!==st.season||st.md>=p.ls.md+3)){setLs(id,p,null)}}));
  /* 3) Computervereine kaufen (Angebote anderer Vereine, die schon vor diesem Spieltag standen, vereinslose Spieler, Spieler von Managern) */
  const listed=[];cpu.forEach(id=>cs[id].players.forEach(p=>{if(p.ls&&!p.ln&&p.ls.md<=st.md)listed.push([id,p])}));
  const mlisted=[];hum.forEach(id=>cs[id].players.forEach(p=>{if(p.ls&&!p.ln)mlisted.push([id,p])}));
  let nFeed=0;
  for(const id of cpu.slice().sort(()=>Math.random()-.5)){
    const c=cs[id],n=c.players.length;if(space(c)>=24)continue;const plan=mkPlan(c),must=n<18||plan.coverage<11;
    const bud=funds(c);if(bud<=0)continue;
    if(!must&&Math.random()>(n<21?.48:n<23?.23:.12))continue;
    const fits=p=>!used.has(p.id)&&!p.ln&&mkNeed(plan,p)>0;
    const cand=[],limit=must?bud*.92:bud*.78;
    function propose(from,p,price,m=0,penalty=0){
      if(!fits(p)||price>limit||price<0)return;
      if(n>=22&&!must&&mkNeed(plan,p)<7)return;
      cand.push({from,p,price,w:mkCandidate(plan,p,price,bud)-penalty,m});
    }
    const canSell=new Map(),sale=(from,p)=>{
      if(!canSell.has(p.id))canSell.set(p.id,mkCanSell(cs[from],p));
      return canSell.get(p.id);
    };
    listed.forEach(([from,p])=>{if(from!==id&&p.ls&&p.ls.ask<=limit&&fits(p)&&sale(from,p))propose(from,p,p.ls.ask)});
    if(Math.random()<.30)cpu.forEach(f=>{if(f===id)return;cs[f].players.forEach(p=>{if(p.ls||p.ln||used.has(p.id)||isTop(cs[f],p)||!fits(p))return;p.v=p.v||vOf(p);const pc=mkK(p.v*(1.12+Math.random()*.25));if(pc<=limit&&sale(f,p))propose(f,p,pc,0,1.5)})});
    pr.forEach(p=>{ensure(p);p.v=p.v||vOf(p);const pc=mkK(p.v*.9);propose(null,p,pc,0,.4)});
    mlisted.forEach(([from,p])=>{p.v=p.v||vOf(p);if(!open.some(o=>o.pid===p.id&&o.from===id))propose(from,p,mkK(p.ls.ask*(.94+Math.random()*.18)),1,.25)});
    if(!cand.length)continue;
    cand.sort((a,b)=>b.w-a.w||a.price-b.price);const shortlist=cand.filter(x=>x.w>=cand[0].w-1.2).slice(0,4),x=mkR(shortlist);
    if(x.m){const o={from:id,fn:c.name,to:x.from,pid:x.p.id,pn:x.p.n,amt:x.price,st:'open',ts:Date.now(),fc:1,fs:ns,fm:nm,ls:1};await db.collection('offers').add(o);open.push(o);continue}
    if(x.from===null){pr=pr.filter(q=>q.id!==x.p.id);poolCh=true}
    move(x.from,id,x.p,x.price);
    if(x.from&&nFeed<4&&x.price>=7e5){nFeed++;posts.push('🔁 '+x.p.n+' wechselt von '+cs[x.from].name+' zu '+c.name+' für '+eur(x.price)+'.')}}
  /* 3b) Leihgeschäfte unter Computervereinen (Rückkehr am Saisonende über loanReturn) */
  if(st.md<NMD-2){let nL=0;
    for(const id of cpu.slice().sort(()=>Math.random()-.5)){
      if(nL>=2)break;const c=cs[id];if(space(c)>=22||Math.random()>.04)continue;
      const lim=mkAvg(c),plan=mkPlan(c),cand=[];
      cpu.forEach(f=>{if(f===id)return;const fc=cs[f];if(fc.players.length<=18)return;fc.players.forEach(p=>{if(p.ls||p.ln||used.has(p.id)||isTop(fc,p)||(p.ct??3)<=1||p.a>29||p.s>lim+5||p.s<lim-6)return;p.v=p.v||vOf(p);const fee=mkK(p.v*.08);if(mkNeed(plan,p,-1)>0&&fee<=funds(c)*.5&&mkCanSell(fc,p,18))cand.push({f,p,fee})})});
      if(!cand.length)continue;const x=mkR(cand);move(x.f,id,x.p,x.fee,'L');
      const q=ops[id].add[ops[id].add.length-1];q.ln={from:x.f,until:st.season};sent[x.f]=(sent[x.f]||0)+1;
      nL++;if(posts.length<9)posts.push('🔁 '+x.p.n+' wird von '+cs[x.f].name+' an '+c.name+' verliehen ('+eur(x.fee)+').')}}
  /* 4) Computervereine setzen Spieler auf den Transfermarkt */
  for(const id of cpu){
    const c=cs[id],debt=c.budget<0,min=debt?16:17;
    if(c.players.length<=min||c.players.filter(p=>p.ls).length>=2||Math.random()>(debt?.90:c.players.length>=22?.70:.28))continue;
    const plan=mkPlan(c),rank=p=>mkLvl(c,p.p).filter(s=>s>p.s).length;
    let cand=c.players.filter(p=>!p.ls&&!p.ln&&!used.has(p.id)&&mkCanSell(c,p,min)&&(debt||(!isTop(c,p)&&(rank(p)>=plan.need[p.p]||c.players.length>=22||p.a>=32))));
    if(!cand.length)continue;
    cand=cand.sort(debt?(a,b)=>mkDebtSaleScore(c,b)-mkDebtSaleScore(c,a):(a,b)=>a.s-b.s).slice(0,debt?2:4);
    const p=debt?cand[0]:mkR(cand);ensure(p);p.v=p.v||vOf(p);
    const ask=mkK(p.v*(debt?.82+Math.random()*.08:c.players.length>=22?.88+Math.random()*.16:.95+Math.random()*.23));setLs(id,p,{ask,md:nm,s:ns,cp:1});
    if(p.s>=68&&posts.length<9)posts.push('📣 '+c.name+' bietet '+p.n+' (Stärke '+p.s+') ab '+eur(ask)+' an.')}
  /* 5) Unverlangte Angebote der Computervereine für Spieler der Manager */
  const NSM=nsOn(),bidded=new Set(),lastP={};allO.filter(o=>o.fc).sort((x,y)=>x.ts-y.ts).forEach(o=>lastP[o.from]=o.pid);
  for(const h of hum){
    const hc=cs[h];let cnt=open.filter(o=>o.to===h).length;if(cnt>=4)continue;
    const mine_=hc.players.filter(p=>!p.ln&&!used.has(p.id));
    for(const id of cpu.slice().sort(()=>Math.random()-.5)){
      if(cnt>=4)break;if(Math.random()>.2)continue;if(NSM&&bidded.has(id))continue;
      const c=cs[id];if(space(c)>=23||held(id).length>=1)continue;const lim=mkAvg(c),plan=mkPlan(c);
      const cand=mine_.filter(p=>{p.v=p.v||vOf(p);return mkNeed(plan,p,-2)>0&&p.s>=lim-6&&p.v*1.35<=funds(c)*.85&&(!NSM||lastP[id]!==p.id)&&!open.some(o=>o.pid===p.id&&(o.from===id||!o.ls))&&!used.has(p.id)});
      if(!cand.length)continue;const p=mkR(cand),amt=mkK(p.v*(.75+Math.random()*.6));
      const o={from:id,fn:c.name,to:h,pid:p.id,pn:p.n,amt,st:'open',ts:Date.now(),fc:1,fs:ns,fm:nm};await db.collection('offers').add(o);open.push(o);cnt++;bidded.add(id);lastP[id]=p.id}}
  /* 5b) Leihanfragen der Computervereine für Ersatzspieler der Manager */
  if(st.md<NMD-2)for(const h of hum){
    if(open.filter(o=>o.to===h).length>=4)continue;
    const reserve=cs[h].players.filter(p=>!p.ln&&!used.has(p.id)&&(p.ct??3)>1).sort((a,b)=>b.s-a.s).slice(14);
    for(const id of cpu.slice().sort(()=>Math.random()-.5)){
      if(Math.random()>.06)continue;const c=cs[id];if(space(c)>=22||held(id).length>=1)continue;const lim=mkAvg(c),plan=mkPlan(c);
      const cand=reserve.filter(p=>{p.v=p.v||vOf(p);return mkNeed(plan,p,-4)>0&&p.s>=lim-6&&p.s<=lim+4&&mkK(p.v*.07)<=funds(c)*.5&&!open.some(o=>o.pid===p.id)});
      if(!cand.length)continue;const p=mkR(cand);
      const o={from:id,fn:c.name,to:h,pid:p.id,pn:p.n,amt:mkK(p.v*.07),st:'open',ts:Date.now(),fc:1,fs:ns,fm:nm,ty:'loan'};await db.collection('offers').add(o);open.push(o);break}}
  /* 6) Speichern: nur die Änderungen einspielen, damit Manager-Aktionen dazwischen nicht verloren gehen */
  for(const id of ids){const o=ops[id];if(!o.rm.size&&!o.add.length&&!o.bd&&!Object.keys(o.ls).length)continue;
    const ref=db.doc('clubs/'+id),cur=cp((await ref.get()).data());
    let pl=cur.players.filter(p=>!o.rm.has(p.id));pl.forEach(p=>{if(p.id in o.ls){if(o.ls[p.id])p.ls=o.ls[p.id];else delete p.ls}});
    o.add.forEach(q=>{if(!pl.some(p=>p.id===q.id))pl.push(q)});
    await ref.update({players:pl,budget:cur.budget+o.bd})}
  if(poolCh)await db.doc('market/pool').set({list:pr});
  try{await cpuBuild(cpu,posts)}catch(e){console.error(e)}
  for(const t of posts)feed(t,'t')}

/* Computervereine bauen aus (Stadion, Trainerstab, Medizin, Akademie); Kosten wie bei Managern, Bauzeit in Spieltagen */
async function cpuBuild(cpu,posts){
  let n=0;
  for(const id of cpu.slice().sort(()=>Math.random()-.5)){
    if(n>=2)break;if(Math.random()>.06)continue;
    const ref=db.doc('clubs/'+id),cur=(await ref.get()).data();if(!cur||cur.owner)continue;
    const m=MGD(cur),lv=m.st.lv,opts=[];
    if(!ns(m)&&!m.st.up&&lv<5&&cur.budget>=UPC[lv+1]*2.5)opts.push(['st',UPC[lv+1],lv+1]);
    [['co',COU],['ac',ACU],['dr',COU]].filter(([k])=>!ns(m)).forEach(([k,A])=>{const l=m[k]||0;if(l<3&&!m.bd[k]&&cur.budget>=A[l+1]*2.5)opts.push([k,A[l+1],l+1])});
    if(!opts.length)continue;
    const [k,cost,to]=mkR(opts),left=Math.max(2,Math.ceil((BDU[k][to]||7)*3/7));
    if(k==='st')m.st.up={lv:to,left,len:left};else m.bd[k]={lv:to,left,len:left};
    await ref.update({budget:cur.budget-cost,mg:m});n++;
    posts.push('🏗 '+cur.name+' baut '+(k==='st'?'das Stadion aus (Stufe '+(to-2)+', '+CAP[to].toLocaleString('de-DE')+' Plätze)':bdN(k)+' aus (Stufe '+to+')')+'.')}}
