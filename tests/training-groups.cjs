/* Test actual training engine against isolated fixtures. No production writes. */
const src=require('fs').readFileSync(require('path').join(__dirname,'stadium-smoke.cjs'),'utf8');
eval(src.slice(0,src.indexOf('const baseline=run'))+String.raw`
const result=JSON.parse(run(\`(()=>{
const c=cp(clubs.c06);c.mg={tf:'K',ti:'N',tgPlan:{GK:{f:'T',i:'L'},DEF:{f:'V',i:'I'},FWD:{f:'A',i:'N'}},tgAssign:{},tp:[{pid:c.players.find(p=>p.p==='DEF').id,f:'p:MS',i:'I'}]};const moved=c.players.find(p=>p.p==='DEF'),inj=c.players.find(p=>p.p==='MID'),gk=c.players.find(p=>p.p==='GK');
moved.dp2='DM';moved.pl={r:'MS',v:99};c.mg.tgAssign[moved.id]='FWD';c.mg.tgAssign[gk.id]='FWD';
c.players.forEach(p=>{p.inj=0;p.ft=90;delete p.dt;p.xp=0;p.pt=Math.max(p.pt,p.s+5);p.bp=p.pt;ensure(p)});inj.inj=2;
const before=cp(c);runTrain(c,2,'1:6');const after=JSON.stringify(c);runTrain(c,2,'1:6');
const checks=c.players.map(p=>{const prev=before.players.find(q=>q.id===p.id);const g=trGroupOf(p,c.mg),plan=trGroupPlan(c.mg,g);return p.id===inj.id?p.dt!== '1:6'&&p.xp===0&&p.ft===90:p.dt==='1:6'&&p.ft===90-TFTT[plan.it]&&p.xp>0&&p.dy.t===(prev.dy?.t||0)+1});
const legacy=cp(before);legacy.mg={tf:'D',ti:'L'};runTrain(legacy,2,'1:6');
const legacyOK=legacy.players.every(p=>p.inj>0||p.dt==='1:6'&&p.ft===90)&&legacy.players.every(p=>p.p==='GK'?trPlayerFocus(p,legacy.mg)==='GS'&&JSON.stringify(devFocus(p,'GS'))===JSON.stringify(TF.D[2]):trPlayerFocus(p,legacy.mg)==='D');
const cpu=cp(before);cpu.owner='';cpu.mg={tf:'V',ti:'I',tgPlan:{DEF:{i:'I'}},tgAssign:{}};runTrain(cpu,2,'1:6');
return JSON.stringify({checks,locked:after===JSON.stringify(c),moved:trGroupOf(moved,c.mg)==='FWD',keeper:trGroupOf(gk,c.mg)==='GK',roles:moved.dp2==='DM'&&moved.pl.v===99,legacyOK,cpuOK:cpu.players.every(p=>p.inj>0||p.ft===89),emptyPlan:c.mg.tp.length===0,summary:c.mg.trr.length>3});
})()\`));assert(result.checks.every(Boolean));for(const [k,v] of Object.entries(result))if(k!=='checks')assert(v,k);console.log('Group-specific focus, intensity, automatic assignments, injury skip, legacy defaults, CPU parity, no new positions and duplicate protection: OK');
`.replace(/\\x60/g,'`').replace(/\\`/g,'`'));
