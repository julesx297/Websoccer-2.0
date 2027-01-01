/* Concrete audit regressions: club records are event-sourced, even for
   transferred/released players; season reset retains career totals;
   clean sheets, exact ledger, sponsor refund and history contract goals. */
const src=require('fs').readFileSync(require('path').join(__dirname,'stadium-smoke.cjs'),'utf8');
eval(src.slice(0,src.indexOf('const baseline=run'))+`
const r=JSON.parse(run(\`(()=>{
const r1=['c06','c05',2,1,[[1,'g',0,'departed','Departed Player','a1','Assistant'],[2,'g',1,'x','Opponent'],[3,'g',0,'departed','Departed Player']]],r2=['c05','c06',1,0,[[9,'g',0,'departed','Departed Player']]],r3=['c06','c03',1,0,[[9,'g',0,'a1','Assistant']]];
r1[5]=[[['departed','Departed Player','FWD',8]],[['x','Opponent','MID',7]]];r2[5]=[[['departed','Departed Player','FWD',8]],[]];const records=hcSeasonScorers([r1,r2,r3],clubs);const history=records.clubRecords.c06.gl[0].id==='departed'&&records.clubRecords.c06.gl[0].v===2&&records.clubRecords.c05.gl.find(x=>x.id==='departed').v===1&&records.gl[0].id==='departed'&&records.gl[0].v===3&&records.clubRecords.c03.gl.length===0&&records.clubRecords.c06.as[0].v===1;
const career=hcClubCareer(clubs.c06,[{season:1,clubRecords:records.clubRecords}],{},{}),clubCareer=career.find(p=>p.id==='departed').gl===2&&career.find(p=>p.id==='departed').gp===1;const p={id:'reset',gp:6,gl:5,as:3,mn:90,ys:2,rs:1,ij:1,yc:3,zn:2,nt:30,nn:5,ft:80,fm:90,Gp:88,Gl:28,As:9,Mn:7000,Zn:15,xp:25,s:75,pt:87,inj:4,ct:3};
hcResetSeasonStats(p,2);const reset=p.gp===0&&p.gl===0&&p.as===0&&p.ys===0&&p.zn===0&&p.nt===0&&p.ft===100&&p.fm===70&&p.Gp===88&&p.Gl===28&&p.Mn===7000&&p.xp===25&&p.pt===87&&p.inj===4&&p.ct===3;p.gl=1;hcResetSeasonStats(p,2);const once=p.gl===1;
const a={id:'ga',p:'GK'},b={id:'gb',p:'GK'},c={id:'other',p:'DEF'};hcRecordCleanSheet({played:[a,b,c],mins:{ga:80,gb:10,other:90}},0);hcRecordCleanSheet({played:[a],mins:{ga:90}},1);const sheets=a.zn===1&&a.Zn===1&&!b.zn&&!c.zn;
const ledger=ledDay({led:[]},{budget:1000400,fin:[200,100]},{budget:1000000},{md:1});const exactLedger=ledger.reduce((s,x)=>s+x[2],0)===400;
const rows=hcLedgerRows([[100,'Sponsor ACME: Grundgebühr',1000],[101,'ACME ist jetzt dein Sponsor (Grundgebühr)',1000],[101,'Sponsor Other: Grundgebühr',1000],[102,'Other ist jetzt dein Sponsor (Grundgebühr)',1000],[103,'Handgeld',-500]]);const dedupe=rows.length===3&&rows.reduce((s,x)=>s+x[2],0)===1500;
const table=hcSeasonTableRows([r1,r2]);const points=table.c06.pts===3&&table.c05.pts===3&&table.c06.gf===2&&table.c06.ga===2;
return JSON.stringify({history,clubCareer,reset,once,sheets,exactLedger,dedupe,points})
})()\`));for(const [k,v] of Object.entries(r))assert(v,k);console.log('Accounting audit: complete club event records, season reset, career records, keeper minutes, exact ledger reconciliation and table totals passed.');
`);
