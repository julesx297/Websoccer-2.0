/* Own/full knowledge vs scouting ranges. Verify all UI surfaces and actual
   observation progression (no database writes or network). */
const src=require('fs').readFileSync(require('path').join(__dirname,'stadium-smoke.cjs'),'utf8');
eval(src.slice(0,src.indexOf('const baseline=run'))+`
const r=JSON.parse(run(\`(()=>{
const c=mine(),foreign=clubs.c05.players[0],free=pool[0],own=c.players[0];foreign.pt=88;foreign.bp=88;own.pt=91;own.bp=91;free.pt=94;free.bp=94;c.mg=MGD(c);c.mg.sc=3;c.mg.em={...c.mg.em,sc:3};c.budget=10e6;
const m=c.mg,start=Date.now()-HC_SCOUT_DURATION-1000,st={season:1,md:6,nextSim:Date.now()-LIVE-1000},reject=f=>{try{f();return false}catch(e){return true}};
const ownExact=hcPotentialLabel(own,c)==='91'&&hcPotentialInfo(own,c).own;
const noLeak=hcPotentialLabel(foreign,clubs.c05)==='?'&&hcPotentialLabel(free,null)==='?'&&hcPotentialValue(free,null)===null&&!hcTrPlayer(free,null,free.v,'WERT').includes('>94<')&&!hcPotentialCompare(own,foreign,c,clubs.c05).includes('>88<');
PSF=splDefault();PSF.pmin='80';const filter=splFilter().every(x=>x.pot.known&&x.pot.lo>=80)&&!splFilter().some(x=>x.p.id===foreign.id||x.p.id===free.id);PSF=splDefault();PSF.sort='pt';const first=splFilter()[0],sort=first.pot.known&&splFilter().slice(-1)[0].pot.known===false;
showP(foreign.id);const prof=document.querySelector('#dlg')?.innerHTML||'';closeD();const market=hcTrPlayer(foreign,clubs.c05,foreign.v,'WERT');const profile=prof.includes('Spielerbeobachtung')&&prof.includes('Spieler scouten')&&!prof.includes('Potenzial 88')&&!prof.includes('Aktuelles Potenzial erreicht')&&market.includes('>?<');
const b=c.budget;hcObStart(c,m,st,foreign,clubs.c05,start);const due=m.obOrder.dueAt,paid=c.budget===b-HC_OB_FEE&&due-start===HC_SCOUT_DURATION&&hcObUsed(m,1)===1;const dupe=reject(()=>hcObStart(c,m,st,free,null));
const index=hcObTargetIndex(clubs,pool);
const one=!hcObFinish(c,st,null,due-1)&&m.obOrder.dueAt===due;const once=!hcObFinish(c,{...st,md:30},null,due-1)&&m.obOrder.dueAt===due;
hcObFinish(c,{...st,md:7},index,due);const report=hcObReport(m,foreign.id),exact=report?.lo===88&&report?.hi===88&&report.level===3&&m.obOrder===null&&hcPotentialLabel(foreign,clubs.c05)==='88';
const other=cp(clubs.c05);other.owner='other';other.players=[];other.mg={};const privateReport=hcPotentialLabel(foreign,null,other)==='?';
const ranges=[1,2,3].every(l=>Array.from({length:70},(_,i)=>i+30).every(v=>{const [a,b]=hcObBounds(v,l);return a<=v&&b>=v&&(l===3?a===b:a<b)}));
const reportHtml=hcObProfileHTML(foreign,clubs.c05,c),reported=reportHtml.includes('>88<')&&reportHtml.includes('Stärken:')&&reportHtml.includes('Entwicklungsbereich');
PSF=splDefault();PSF.pmin='88';const knownFilter=splFilter().some(x=>x.p.id===foreign.id)&&!splFilter().some(x=>x.p.id===free.id);
const ownLoan={...foreign,ln:{from:c.id}},loanKnow=hcObOwn(ownLoan,clubs.c05,c);
const youth={...free,id:'ownYouth'};m.yt=[youth];const youthKnown=hcPotentialLabel(youth,null,c)==='94';
const pending={...free,id:'gone'};hcObStart(c,m,{...st,md:8},pending,null,start);const afterFee=c.budget;hcObFinish(c,{...st,md:8},null,due-1);hcObFinish(c,{...st,md:9},new Map(),due);const refund=c.budget===afterFee+HC_OB_FEE&&!m.obOrder;
const sc=cp(c);sc.mg.obOrder=null;sc.mg.scm={left:2};const busy=reject(()=>hcObStart(sc,sc.mg,st,free,null));
const cap=cp(c);cap.mg.obCount={season:1,n:3};const capped=reject(()=>hcObStart(cap,cap.mg,st,free,null));
const view=hcObservationHTML(c,m).includes('Deine Beobachtungsberichte')&&hcObservationHTML(c,m).includes('Potenzial 88');
return JSON.stringify({ownExact,noLeak,filter,sort,profile,paid,dupe,one,once,exact,privateReport,ranges,reported,knownFilter,loanKnow,youthKnown,refund,busy,capped,view});
})()\`));for(const [k,v] of Object.entries(r))assert(v,k);console.log('Observation: knowledge boundaries, no hidden sorting/filtering, player profile, paid order, 48 real hours, distinct report accuracy, viewer isolation, loans/youth, refund, quota and archive passed.');
`);
