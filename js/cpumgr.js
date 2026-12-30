/* Computer-Manager (nur mit Schalter "Stadion-System"): jeder Computerverein hat einen Typ und höchstens eine Aktion pro Spieltag */
const CPY={S:{n:'Sparsam',rs:12,am:60},N:{n:'Ausgewogen',rs:8,am:80},A:{n:'Ehrgeizig',rs:5,am:110}},CPCAP={1:105000,2:70000,3:50000};
const cpuType=(c,m)=>{if(!m.cpk){const r=rng('cpk'+c.id)();m.cpk=r<.34?'S':r<.67?'N':'A'}return m.cpk};
const cpuCost=(c,m)=>c.players.reduce((s,p)=>s+wage(p),0)+nsUp(m)+salOf(m)+COK[m.co]+DRK[m.dr]+ACK[m.ac]+SCK[m.sc||0]+exUpN(m,m.st.ex);
const cpuRsv=c=>{if(c.owner)return 0;const m=MGD(c);if(!ns(m))return 0;return CPY[cpuType(c,m)].rs*cpuCost(c,m)};
const cpuBud=c=>ns(MGD(c))&&!c.owner?Math.max(0,c.budget-cpuRsv(c)):c.budget;
const cpuInc=(c,m)=>{const q=nsAtt(c,m,66,false);return q.tix+q.tot*nsCat(m)};
function cpuPrices(c,m){let ch=0;NSK.forEach(k=>{let best=m.st2['p'+k],bv=-1;const keep=m.st2['p'+k];for(let p=NSPM[0];p<=nsPmax(m);p+=5){m.st2['p'+k]=p;const v=cpuInc(c,m);if(v>bv+1){bv=v;best=p}}m.st2['p'+k]=best;if(best!==keep)ch++});return ch}
function cpuStaff(c,m){const e=m.em=m.em||{};if(emN(m)>=emLim(m))return null;const order=['gf','pw','fd','wi','fl','ju','pt','tr','sc','va'];
  for(const k of order){if((e[k]||0)>=ROL[k].mx(m))continue;if(k!=='gf'&&!(e.gf>0))continue;if(c.budget-ROL[k].w*40<cpuRsv(c)*.5)continue;e[k]=(e[k]||0)+1;return ROL[k].n+' eingestellt'}return null}
function cpuSeats(c,m,lim){const z=m.st2,tot=capOf(m),cap=CPCAP[lgOf(c.id)]||50000;if(tot+1000>cap)return null;let best=null;const base=cpuInc(c,m);
  ['s','t','v'].forEach(k=>{if(k==='v'&&z.v+1000>Math.floor((tot+1000)*.1))return;const cost=nsCost(m,k);if(cpuBud(c)<cost)return;z[k]+=1000;const gain=(cpuInc(c,m)-base)/2*.7-NSU[k]*1000;z[k]-=1000;if(gain<=0)return;const pay=cost/gain;if(pay<=lim&&(!best||pay<best.pay))best={k,cost,pay}});
  if(!best)return null;c.budget-=best.cost;z[best.k]+=1000;return '+1.000 '+NSN[best.k]+' gebaut'}
function cpuBuilds(c,m,lim){const ex=m.st.ex,e=m.em||{},base=cpuInc(c,m);let best=null;
  [['pk','pw'],['bh','fd'],['bg','wi']].forEach(([k,r])=>{const lv=ex[k]||0;if(lv>=EXM[k]||m.bd[k]||!(e.gf>0))return;const cost=EXC[k][lv+1];if(cpuBud(c)<cost||emN(m)>=emLim(m)&&!(e[r]>0))return;
    const mm=cp(m);mm.st.ex[k]=lv+1;mm.em=Object.assign({},mm.em);if(k==='pk'){if((mm.em.pw||0)<lv+1)mm.em.pw=lv+1}else mm.em[r]=1;
    const gain=(cpuInc(c,mm)-base)/2*.7-((EXU[k][lv+1]||0)-(EXU[k][lv]||0))-(k==='pk'&&(e.pw||0)>=lv+1?0:ROL[r].w);if(gain<=0)return;const pay=cost/gain;if(pay<=lim&&(!best||pay<best.pay))best={k,cost,pay,lv}});
  if(!best)return null;c.budget-=best.cost;{const left=Math.max(2,Math.ceil((BDU[best.k][best.lv+1]||7)*3/7));m.bd[best.k]={lv:best.lv+1,left,len:left}}return EXN[best.k]+' wird gebaut'}
/* Täglicher Aufruf aus econDay: genau eine Aktion, in fester Reihenfolge der Dringlichkeit */
function cpuMgr(c,m,mdn,season){
  if(c.budget<-1e7){c.budget=-5e6;m.vn=(m.vn||0)+1}
  const t=CPY[cpuType(c,m)],cd=cpuCost(c,m),rs=t.rs*cd;let msg=null;
  if(c.budget<rs*.5)return;
  if(mdn%5===0&&cpuPrices(c,m))msg='Preise angepasst';
  if(!msg&&emN(m)<emLim(m))msg=cpuStaff(c,m);
  if(!msg&&mdn%2===0)msg=cpuSeats(c,m,t.am);
  if(!msg&&mdn%2===1)msg=cpuBuilds(c,m,t.am);
  if(msg&&c.id)m.cpa=(m.cpa||0)+1}
