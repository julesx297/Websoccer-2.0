/* Identity modifiers and one optional real progression camp per season. */
const src=require('fs').readFileSync(require('path').join(__dirname,'stadium-smoke.cjs'),'utf8');
eval(src.slice(0,src.indexOf('const baseline=run'))+`
const r=JSON.parse(run(\`(()=>{
 const c=cp(clubs.c06),m=c.mg=MGD(c),st={season:1,md:1,paused:true},reject=f=>{try{f();return false}catch(e){return true}};
 c.budget=10e6;c.players.forEach(p=>{ensure(p);p.inj=0;p.xp=0;p.fm=70;p.pt=Math.min(99,p.s+10);p.bp=p.pt;delete p.dt});
 const p=c.players[0];p.a=19;p.bd=devSyntheticBirth(p);const other=c.players[1];other.a=25;other.bd=devSyntheticBirth(other);const injured=c.players[2];injured.inj=2;const max=c.players[3];max.pt=max.s;
 const base=cp(c);hcChooseIdentity(c,m,st,'youth');const initially=hcIdentityTraining(m,p)===1.2&&hcIdentityTraining(m,other)===.95;
 const duplicate=reject(()=>hcChooseIdentity(c,m,st,'performance'));const season2=hcIdentityOpen(m,{...st,season:2});const late=reject(()=>hcChooseIdentity(c,m,{...st,season:2,md:2},'economy'));
 const budget=c.budget,oldInj=JSON.stringify(injured),oldStats=JSON.stringify(c.players.map(p=>[p.gp,p.gl,p.as,p.Gp,p.Gl,p.As,p.ct,p.dy?.t]));
 const reportResult=hcBookCamp(c,m,st,'coast','A');const report=m.campReport;
 const correct=c.budget===budget-750000&&report.rows.length===c.players.length-1&&report.skipped===1&&report.rows.some(p=>p.xp>0)&&report.rows.reduce((s,p)=>s+p.attrs,0)>0;
 const unchanged=JSON.stringify(injured)===oldInj&&oldStats===JSON.stringify(c.players.map(p=>[p.gp,p.gl,p.as,p.Gp,p.Gl,p.As,p.ct,p.dy?.t]))&&max.pt===max.s&&c.players.every(p=>p.s<=p.pt);
 const before=JSON.stringify(c),rep=reject(()=>hcBookCamp(c,m,st,'local','K'))&&before===JSON.stringify(c);
 const afterWindow=reject(()=>hcBookCamp(c,m,{...st,season:2,md:2},'local','K'));
 const noMoney=cp(base);noMoney.budget=0;const unaffordable=reject(()=>hcBookCamp(noMoney,noMoney.mg,st,'coast','K'));hcBookCamp(noMoney,noMoney.mg,st,'local','K');
 const econ={identity:{key:'economy'}},perf={identity:{key:'performance'}};
 const mod=hcIdentityMatch(perf)===1.12&&hcIdentityTraining(perf,p)===.9&&hcIdentityTraining(econ,p)===.92&&hcIdentityMerch(econ)===1.1&&hcIdentityMatch({})===1&&hcIdentityTraining({},p)===1&&hcIdentityMerch({})===1;
 const norm=cp(base),y=cp(base);y.mg.identity={key:'youth'};[norm,y].forEach(q=>q.players.forEach(p=>{p.inj=0;p.pt=Math.min(99,p.s+10);p.xp=0;delete p.dt}));runTrain(norm,0,'1:1');runTrain(y,0,'1:1');
 const training=y.players[0].xp>norm.players[0].xp&&y.players[1].xp<norm.players[1].xp&&y.players[0].dy.t===norm.players[0].dy.t;
 const mer1=merchOf(base,base.mg,5),mer2=merchOf(base,{...base.mg,identity:{key:'economy'}},5),merch=mer2>mer1&&Math.abs(mer2-mer1*1.1)<=1000;
 const html=hcPrepHTML(c,m),identity=hcIdentityHTML(c,m);return JSON.stringify({initially,duplicate,season2,late,correct,unchanged,rep,afterWindow,unaffordable,mod,training,merch,html:html.includes('Entwicklung je Spieler')&&identity.includes('Talentschmiede'),attrs:report.rows.reduce((s,p)=>s+p.attrs,0),strength:report.rows.reduce((s,p)=>s+p.after-p.before,0),xp:report.rows.reduce((s,p)=>s+p.xp,0),n:report.rows.length});
})()\`));for(const [k,v] of Object.entries(r))if(typeof v==='boolean')assert(v,k);console.log(JSON.stringify(r,null,2));
`);
