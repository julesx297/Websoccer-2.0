/* Computer-Manager (nur mit Schalter "Stadion-System"): jeder Computerverein hat einen Typ und höchstens eine Aktion pro Spieltag */
const CPY={S:{n:'Sparsam',rs:12,am:60},N:{n:'Ausgewogen',rs:8,am:80},A:{n:'Ehrgeizig',rs:5,am:110}},CPCAP={1:105000,2:70000,3:50000};
const cpuType=(c,m)=>{if(!m.cpk){const r=rng('cpk'+c.id)();m.cpk=r<.34?'S':r<.67?'N':'A'}return m.cpk};
const cpuOps=(c,m)=>{if(typeof finMatchOps!=='function')return 0;const q=nsAtt(c,m,66,false);return (finMatchOps(true,q.tix,q.tot*nsCat(m))+finMatchOps(false,0,0))/2};
const cpuCost=(c,m)=>c.players.reduce((s,p)=>s+wage(p),0)+nsUp(m)+salOf(m)+COK[m.co]+DRK[m.dr]+ACK[m.ac]+SCK[m.sc||0]+exUpN(m,m.st.ex)+cpuOps(c,m);
const cpuRenewFee=(p,y)=>typeof renewFee==='function'?renewFee(p,y):Math.round(p.v*.02*y/1000)*1000;
const cpuRsv=c=>{
  if(c.owner)return 0;const m=MGD(c);
  const base=ns(m)?CPY[cpuType(c,m)].rs*cpuCost(c,m):5*c.players.reduce((s,p)=>s+wage(p),0);
  // Build up reserves across the contract cohorts rather than waiting until every
  // initial three-year contract expires together. The distant cohort ties up little cash.
  const day=typeof S!=='undefined'&&S?S.md||1:1,t=cl((day-1)/NMD,0,1);
  const contracts=c.players.filter(p=>!p.ln).reduce((sum,p)=>{
    const y=p.ct??3,share=y<=1?.40+.60*t:y===2?.20+.20*t:y===3?.08+.12*t:.04+.04*t;
    return sum+cpuRenewFee(p,1)*share;
  },0);
  return base+contracts;
};
const cpuBud=c=>c.owner?Math.max(0,c.budget):Math.max(0,c.budget-cpuRsv(c));
/* Mandatory renewals follow the same fee as human clubs. Protect the starting formation,
   avoid releasing the final keeper or dropping below 16, and use short terms when cash is tight. */
function cpuRenewContracts(c,m){
  const released=[],avg=mkAvg(c);let retired=0,fees=0;
  c.players.forEach(p=>{if(!p.ln)p.ct=(p.ct??3)-1});
  const expires=c.players.filter(p=>!p.ln&&p.ct<=0),reserve=(ns(m)?cpuCost(c,m):c.players.reduce((s,p)=>s+wage(p),0))*3;
  let remaining=expires.reduce((sum,p)=>sum+cpuRenewFee(p,1),0);
  const median=c.players.map(wage).sort((a,b)=>a-b)[Math.floor(c.players.length/2)]||35000;
  const stress=c.budget<0||c.budget-remaining< -reserve;
  expires.sort(stress?(a,b)=>(cpuRenewFee(b,1)+30*wage(b))-(cpuRenewFee(a,1)+30*wage(a)):(a,b)=>a.s-b.s||b.a-a.a);
  for(const p of expires){
    const old=devRetired(p),weak=p.s<avg-8,age=p.a>=29,fee=cpuRenewFee(p,1);
    const surplus=c.players.length>=22&&(p.s<avg-3||age&&p.s<avg);
    remaining-=fee;
    const can=mkCanSell(c,p,16),tight=c.budget-fee<reserve;
    const financiallyRedundant=(c.budget-fee<0||c.budget-fee-remaining< -reserve*.5)&&(wage(p)>median*1.15||fee>1e6);
    if(can&&(old||surplus||age&&weak||tight&&(weak||c.players.length>18)||financiallyRedundant)){
      c.players=c.players.filter(q=>q.id!==p.id);
      if(old)retired++;else{const q=Object.assign({},p);delete q.ct;delete q.ls;released.push(q)}
      continue;
    }
    const y=!old&&p.a<=27&&p.s>=avg-2&&c.budget-reserve>=fee*2.5?2:1,paid=cpuRenewFee(p,y);
    p.ct=y;p.wg=Math.max(35000,Math.round(wageB(p)*advM(p,c)/1000)*1000);
    c.budget-=paid;fees+=paid;
  }
  // At rollover, extend a few strategically important contracts with one season
  // left only if even the following year's full expected fee reserve stays funded.
  // This spreads the initial mass expiry across years without giving free contracts.
  const priority=c.players.filter(p=>!p.ln&&p.ct===1&&!expires.includes(p)&&p.a<30&&(isTop(c,p)||!mkCanSell(c,p,16)||p.s>=avg+2)).sort((a,b)=>b.s-a.s||a.a-b.a);
  let early=0;
  for(const p of priority){
    if(early>=4)break;
    const paid=cpuRenewFee(p,1);
    if(c.budget-paid<Math.max(cpuRsv(c),reserve*2)+paid)continue;
    p.ct++;p.wg=Math.max(35000,Math.round(wageB(p)*advM(p,c)/1000)*1000);
    c.budget-=paid;fees+=paid;early++;
  }
  if(fees)lgAdd(c,'Vertragsverlängerungen (Handgeld)',-fees);
  return {released,retired,fees};
}
const cpuInc=(c,m)=>{const q=nsAtt(c,m,66,false),food=q.tot*nsCat(m);return q.tix+food-(typeof finMatchOps==='function'?finMatchOps(true,q.tix,food):0)};
function cpuPrices(c,m){let ch=0;NSK.forEach(k=>{let best=m.st2['p'+k],bv=-1;const keep=m.st2['p'+k];for(let p=NSPM[0];p<=nsPmax(m);p+=5){m.st2['p'+k]=p;const v=cpuInc(c,m);if(v>bv+1){bv=v;best=p}}m.st2['p'+k]=best;if(best!==keep)ch++});return ch}
function cpuStaff(c,m){const e=m.em=m.em||{};if(emN(m)>=emLim(m))return null;const order=['gf','tr','va','ju','pw','fd','wi','fl','sc','pt'];
  for(const k of order){if((e[k]||0)>=ROL[k].mx(m))continue;if(k!=='gf'&&!(e.gf>0))continue;if(cpuBud(c)<ROL[k].w*15)continue;e[k]=(e[k]||0)+1;return ROL[k].n+' eingestellt'}return null}
function cpuSeats(c,m,lim){const z=m.st2,tot=capOf(m),cap=CPCAP[lgOf(c.id)]||50000;if(tot+1000>cap)return null;let best=null;const base=cpuInc(c,m);
  ['s','t','v'].forEach(k=>{if(k==='v'&&z.v+1000>Math.floor((tot+1000)*.1))return;const cost=nsCost(m,k);if(cpuBud(c)<cost)return;z[k]+=1000;const gain=(cpuInc(c,m)-base)/2-NSU[k]*1000;z[k]-=1000;if(gain<=0)return;const pay=cost/gain;if(pay<=lim&&(!best||pay<best.pay))best={k,cost,pay}});
  if(!best)return null;c.budget-=best.cost;z[best.k]+=1000;return '+1.000 '+NSN[best.k]+' gebaut'}
function cpuBuilds(c,m,lim){const ex=m.st.ex,e=m.em||{},base=cpuInc(c,m);let best=null;
  [['pk','pw'],['bh','fd'],['bg','wi']].forEach(([k,r])=>{const lv=ex[k]||0;if(lv>=EXM[k]||m.bd[k]||!(e.gf>0))return;const cost=EXC[k][lv+1];if(cpuBud(c)<cost||emN(m)>=emLim(m)&&!(e[r]>0))return;
    const mm=cp(m);mm.st.ex[k]=lv+1;mm.em=Object.assign({},mm.em);if(k==='pk'){if((mm.em.pw||0)<lv+1)mm.em.pw=lv+1}else mm.em[r]=1;
    const gain=(cpuInc(c,mm)-base)/2-((EXU[k][lv+1]||0)-(EXU[k][lv]||0))-(k==='pk'&&(e.pw||0)>=lv+1?0:ROL[r].w);if(gain<=0)return;const pay=cost/gain;if(pay<=lim&&(!best||pay<best.pay))best={k,cost,pay,lv}});
  if(!best)return null;c.budget-=best.cost;{const left=Math.max(2,Math.ceil((BDU[best.k][best.lv+1]||7)*3/7));m.bd[best.k]={lv:best.lv+1,left,len:left}}return EXN[best.k]+' wird gebaut'}
/* Täglicher Aufruf aus econDay: genau eine Aktion, in fester Reihenfolge der Dringlichkeit */
function cpuFacilities(c,m){
  const ex=m.st.ex,free=cpuBud(c),opts=[];
  // Build administrative capacity when it limits staffing, and invest in player development/health.
  if((ex.gs||0)<3&&!m.bd.gs&&emN(m)>=emLim(m)-1){const l=(ex.gs||0)+1,cost=EXC.gs[l];if(free>=cost*1.5)opts.push({k:'gs',l,cost,priority:5})}
  for(const [k,A,rank] of [['co',COU,4],['dr',COU,3],['ac',ACU,2],['sc',SCU,1]]){
    const l=(m[k]||0)+1;if(l>3||m.bd[k]||free<A[l]*2.2)continue;
    if(k==='co'&&eLv(m,'co')<(m.co||0)||k==='dr'&&(m.dr||0)>0&&!eLv(m,'dr'))continue;
    opts.push({k,l,cost:A[l],priority:rank-(l-1)*1.1});
  }
  opts.sort((a,b)=>b.priority-a.priority||a.cost-b.cost);
  if(!opts.length)return null;
  const {k,l,cost}=opts[0],left=Math.max(2,Math.ceil((BDU[k][l]||7)*3/7));
  c.budget-=cost;m.bd[k]={lv:l,left,len:left};return bdN(k)+' wird verbessert';
}
function cpuMgr(c,m,mdn,season){
  // No artificial rescue money: a loss-making club pauses discretionary spending.
  const t=CPY[cpuType(c,m)],cd=cpuCost(c,m),rs=t.rs*cd;let msg=null;
  if(c.budget<rs*.5)return;
  if(mdn%5===0&&cpuPrices(c,m))msg='Preise angepasst';
  if(!msg&&emN(m)<emLim(m))msg=cpuStaff(c,m);
  if(!msg&&mdn%5===1)msg=cpuFacilities(c,m);
  if(!msg&&mdn%2===0)msg=cpuSeats(c,m,t.am);
  if(!msg&&mdn%2===1)msg=cpuBuilds(c,m,t.am);
  if(msg&&c.id)m.cpa=(m.cpa||0)+1}
