/* Own-player progress is the pooled XP and actual gains; never infer per-stat XP. */
const src=require('fs').readFileSync(require('path').join(__dirname,'stadium-smoke.cjs'),'utf8');
eval(src.slice(0,src.indexOf('const baseline=run'))+
"run("+JSON.stringify("const meClub=mine(),p=meClub.players.find(p=>p.p==='GK');p.xp=52.9;p.lv=4;p.lu=[1,5,[0,0,3],70,71];p.pt=Math.min(99,p.s+7);meClub.mg.tgPlan={GK:{f:'GR'}};showP(p.id);")+
");const h=els.get('#dlg').innerHTML;assert(h.includes('52 / 100 EXP'));assert(h.includes('Level 4'));assert(h.includes('Zuwachs beim letzten Level-Up'));assert(h.includes('>+2</small>'));assert(h.includes('Reflexe &amp; Eins-gegen-Eins'));assert(h.includes('Trainingsfokus'));assert.equal((h.match(/data-training-progress/g)||[]).length,1);assert(!h.includes('Gespeicherter Trainingsfortschritt'));"+
"run("+JSON.stringify("closeD();const q=mine().players.find(p=>p.p==='GK');q.pt=q.s;showP(q.id)")+
");assert(els.get('#dlg').innerHTML.includes('Aktuelles Potenzial erreicht'));"+
"run("+JSON.stringify("closeD();const other=clubs.c05.players[0];other.xp=53;other.lu=[1,5,[3],69,70];showP(other.id)")+
");assert(!els.get('#dlg').innerHTML.includes('data-training-progress'));assert(!els.get('#dlg').innerHTML.includes('hc-pp-attr-gain'));console.log('Own attribute progress: XP, actual +2 gains, role-specific training focus, cap, hidden foreign progress passed.');");
