/* Position-sensitive rating regression against actual game functions and simulated events. */
const source=require('fs').readFileSync(require('path').join(__dirname,'stadium-smoke.cjs'),'utf8');
const header=source.slice(0,source.indexOf("run(`me='test_manager'"));
eval(header+`
run("globalThis.keepers=newP('GK',75,22,28);globalThis.defender=newP('DEF',75,22,28);globalThis.midfielder=newP('MID',75,22,28);globalThis.forward=newP('FWD',75,22,28);[keepers,defender,midfielder,forward].forEach(ensure)");
context.Math=Object.create(Math);Object.defineProperty(context.Math,'random',{value:()=>.5});
const n=(player,perf,minutes=90,diff=1,red=0,yellow=0)=>run('matchNote('+player+',{mins:{['+player+'.id]:'+minutes+'},performance:{['+player+'.id]:'+JSON.stringify(perf)+'}},'+diff+','+perf.gc+','+perf.stats[4]+','+perf.stats[5]+','+red+','+yellow+')');
const perf=(pos,stats,gc=0,xs=0,cx=0)=>({pos,stats,gc,xs,cx});
const gkGreat=perf('GK',[20,18,0,0,0,0,0,0,0,0,0,10,0,0],0,4.2);
const gkBad=perf('GK',[20,12,0,0,0,0,0,0,0,0,0,1,0,0],4,1.8);
const defGreat=perf('DEF',[30,29,0,0,0,0,8,7,12,3,3,0,0,0]);
const defBad=perf('DEF',[30,18,0,0,0,0,4,0,1,3,0,0,4,0],4);
const midGreat=perf('MID',[70,67,0,0,0,0,8,6,12,10,8,0,0,0],0,0,1.5);
const fwdGreat=perf('FWD',[60,56,6,4,3,1,1,1,2,12,8,0,0,95],0,0,.7);
assert.equal(n('keepers',gkGreat),10);
assert(n('keepers',gkBad,90,-3)<6);
assert(n('defender',defGreat)>=9);
assert(n('defender',defBad,90,-3)<6);
assert(n('midfielder',midGreat)>=9);
assert(n('forward',fwdGreat)>=9);
assert.equal(n('midfielder',defGreat),n('defender',defGreat),'Grade uses actual match position, not primary position');
assert(n('defender',defGreat,90,1,1)<n('defender',defGreat));
assert(n('defender',defGreat,90,1,0,1)<=n('defender',defGreat));
const idle=perf('GK',new Array(14).fill(0));
assert(n('keepers',idle,5)<n('keepers',idle,90),'No full clean-sheet or team credit for short cameo');
assert.equal(run('devMatch(keepers,90,8,"league")'),run('devMatch(forward,90,8,"league")'));
assert.equal(run('devMatch(keepers,45,8,"league")'),run('devMatch(forward,45,8,"league")'));
assert.equal(run('devMatch(keepers,90,8,"friendly")'),0);
// Both historical event arrays and new event arrays produce a finite grade.
assert(Number.isFinite(run('matchNote(keepers,[],0,0,0,0,0,0)')));
console.log('Player grades: 10.0 goalkeeper, outstanding defenders/midfielders/forwards, red cards, actual positions, minutes and equal match EXP.');
`);
