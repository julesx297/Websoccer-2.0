/* Genuine seven-day preparation, paid bookings and timed completion. */
const src=require('fs').readFileSync(require('path').join(__dirname,'stadium-smoke.cjs'),'utf8');
eval(src.slice(0,src.indexOf('const baseline=run'))+`
const r=JSON.parse(run(\`(()=>{
 const c=cp(clubs.c06),m=c.mg=MGD(c),start=Date.now()-1000,st={season:1,md:1,paused:false,...hcPrepSchedule(1,start)},reject=f=>{try{f();return false}catch(e){return true}};
 c.budget=10e6;c.players.forEach(p=>{ensure(p);p.inj=0;p.xp=0;p.fm=70;p.pt=Math.min(99,p.s+10);p.bp=p.pt;delete p.dt});
 const p=c.players[0];p.a=19;p.bd=devSyntheticBirth(p);const other=c.players[1];other.a=28;other.bd=devSyntheticBirth(other);const injured=c.players[2];injured.inj=2;const max=c.players[3];max.pt=max.s;
 const base=cp(c);const identity=(key,played=[])=>({key,rows:[{key,visibleAt:0,played}]});m.dna=identity('youth');const initially=hcIdentityTraining(m,p)===1.2&&hcIdentityTraining(m,other)===.92&&hcIdentityTraining(m,{a:25})===1;
 const exactWeek=st.prep.end-start===7*864e5&&st.prep.bookUntil-start===864e5&&st.nextSim-PRE>=st.prep.end&&st.nextSim===nextKO(st.prep.end+PRE-1);
 const firstDay=hcPrepOpen(st,start)&&!hcPrepOpen(st,start-1)&&!hcPrepOpen(st,st.prep.bookUntil);
 const budget=c.budget,oldInj=JSON.stringify(injured),oldStats=JSON.stringify(c.players.map(p=>[p.gp,p.gl,p.as,p.Gp,p.Gl,p.As,p.ct,p.dy?.t]));
 const beforePlayers=JSON.stringify(c.players);hcBookCamp(c,m,st,'coast','A',start+1000);const plan=m.campPlan;
 const booked=c.budget===budget-750000&&plan.start===st.prep.bookUntil&&plan.end===st.prep.end&&JSON.stringify(c.players)===beforePlayers;
 const noEarly=!hcCompleteCamp(c,m,st,plan.end-1)&&JSON.stringify(c.players)===beforePlayers;
 const duplicate=reject(()=>hcBookCamp(c,m,st,'local','K',start+2000));
 const complete=hcCompleteCamp(c,m,st,plan.end),report=m.campReport;
 const correct=complete&&c.budget===budget-750000&&report.rows.length===c.players.length-1&&report.skipped===1&&report.rows.some(p=>p.xp>0)&&report.rows.reduce((s,p)=>s+p.attrs,0)>0;
 const unchanged=JSON.stringify(injured)===oldInj&&oldStats===JSON.stringify(c.players.map(p=>[p.gp,p.gl,p.as,p.Gp,p.Gl,p.As,p.ct,p.dy?.t]))&&max.pt===max.s&&c.players.every(p=>p.s<=p.pt);
 const before=JSON.stringify(c),rep=!hcCompleteCamp(c,m,st,plan.end+1)&&before===JSON.stringify(c);
 const afterWindow=reject(()=>hcBookCamp(cp(base),base.mg,st,'local','K',st.prep.bookUntil));
 const noMoney=cp(base);noMoney.budget=0;const unaffordable=reject(()=>hcBookCamp(noMoney,noMoney.mg,st,'coast','K',start+1000));hcBookCamp(noMoney,noMoney.mg,st,'local','K',start+1000);const free=noMoney.budget===0&&noMoney.mg.campPlan.end===st.prep.bookUntil+2*864e5;
 const econ={dna:identity('economy')},perf={dna:identity('performance',[p.id])};
 const mod=hcIdentityMatch(perf,p,'cup')===1.12&&hcIdentityMatch(perf,p,'friendly')===1&&hcIdentityMatch(m,p,'league')===1.1&&hcIdentityMatch(m,other,'cup')===1&&hcIdentityTraining(perf,p)===1&&hcIdentityTraining(perf,other)===.9&&hcIdentityTraining(econ,p)===.92&&hcIdentityMerch(econ)===1.1&&hcIdentityUpkeep(econ)===.95&&hcIdentityMatch({})===1&&hcIdentityTraining({},p)===1&&hcIdentityMerch({})===1;
 const norm=cp(base),y=cp(base);y.mg.dna=identity('youth');[norm,y].forEach(q=>q.players.forEach(p=>{p.inj=0;p.pt=Math.min(99,p.s+10);p.xp=0;delete p.dt}));runTrain(norm,0,'1:1');runTrain(y,0,'1:1');
 const training=y.players[0].xp>norm.players[0].xp&&y.players[1].xp<norm.players[1].xp&&y.players[0].dy.t===norm.players[0].dy.t;
 const mer1=merchOf(base,base.mg,5),mer2=merchOf(base,{...base.mg,dna:identity('economy')},5),merch=mer2>mer1&&Math.abs(mer2-mer1*1.1)<=1000;
 const fit=cp(base);fit.mg.dna=identity('performance');fit.mg.campReport={key:'alps',season:1,recovery:2,rows:[{id:p.id}]};CURS=1;CURMD=1;const recovery=hcIdentityRecovery(fit,p,'league')===3&&hcIdentityRecovery(fit,other,'league')===1&&hcIdentityRecovery(fit,p,'cup')===1&&hcIdentityRecovery(fit,p,'friendly')===0;CURMD=4;const expired=hcIdentityRecovery(fit,p,'league')===1;
 const tests=[{id:'a',from:c.id,to:'c01',ko:start+3e6,st:'played'},{id:'b',from:'c02',to:c.id,ko:start+4e6,st:'accepted'},{id:'c',from:'c03',to:c.id,ko:start+5e6,st:'open'},{id:'d',from:c.id,to:'c01',ko:st.prep.end+1,st:'accepted'}];const quota=hcPrepFriendlyCount(tests,st,c.id)===2&&hcPrepFriendlyCount(tests,st,c.id,'a')===1;
 S=st;const html=hcPrepHTML(c,m),identityHTML=hcIdentityHTML(c,m);return JSON.stringify({initially,exactWeek,firstDay,booked,noEarly,duplicate,correct,unchanged,rep,afterWindow,unaffordable,free,mod,training,merch,recovery,expired,quota,html:html.includes('Entwicklung je Spieler')&&identityHTML.includes('Talentschmiede'),attrs:report.rows.reduce((s,p)=>s+p.attrs,0),strength:report.rows.reduce((s,p)=>s+p.after-p.before,0),xp:report.rows.reduce((s,p)=>s+p.xp,0),n:report.rows.length});
})()\`));for(const [k,v] of Object.entries(r))if(typeof v==='boolean')assert(v,k);console.log(JSON.stringify(r,null,2));
`);
