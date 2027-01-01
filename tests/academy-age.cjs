/* Generate actual academy and scouting records in the isolated app VM. */
const source=require('fs').readFileSync(require('path').join(__dirname,'stadium-smoke.cjs'),'utf8');
eval(source.slice(0,source.indexOf('const baseline=run'))+`
const result=JSON.parse(run("(()=>{const youth=[];for(let lv=0;lv<=3;lv++)for(let n=0;n<100;n++){const q=genYouth(lv);if(q.length!==3)throw Error('wrong offer count');for(const p of q)youth.push({a:p.a,real:devAge(p.bd),s:p.s,pt:p.pt,ct:p.ct,lv})}const scout=genScout('FWD',20,2);return JSON.stringify({youth,scout:scout.map(p=>({name:p.n,role:PX(p),pos:p.p,age:p.a,strength:p.s,potential:p.pt,value:p.v,fee:Math.max(300000,Math.round(p.v*1.2/1e4)*1e4)}))})})()"));
assert.equal(result.youth.length,1200);assert(result.youth.every(p=>p.a===16&&p.real===16&&p.ct===3&&p.s>=51+4*p.lv&&p.s<=61+4*p.lv&&p.pt>=p.s));
assert.equal(result.scout.length,4);assert(result.scout.every(p=>p.pos==='FWD'&&p.age>=16&&p.age<=20&&p.potential>=p.strength));
console.log('1,200 academy prospects: all exactly 16 at generation, correct synthetic birthdays and level ranges. Scouting age filters unaffected.');
console.log(JSON.stringify(result.scout,null,2));
`);
