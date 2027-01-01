/* Offline valuation/youth regressions using production functions, no live data. */
const F=require('node:fs'),P=require('node:path');
const src=F.readFileSync(P.join(__dirname,'stadium-smoke.cjs'),'utf8');
const head=src.slice(0,src.indexOf("run(`me='test_manager'"));
eval(head+`
const t=Date.parse('2027-01-02T18:00:00+01:00');
context.Date=class SimDate extends Date{constructor(...a){super(...(a.length?a:[t]))}static now(){return t}};
run(\`
globalThis.players=mkReal();
players.forEach(ensure);
globalThis.p=players.find(p=>p.s===70&&p.a<24);
globalThis.p0=cp(p);
\`);
assert(run('players.length===1534 && players.every(p=>p.v===p.mv && vOf(p)===p.mv && p.pt>=p.s)'));
assert(run('players.every(p=>p.vbasis[2]===p.mv)'));
assert(run(\`(()=>{
 const q=cp(p);delete q.vbasis;let before=JSON.stringify(q);const old=q.v;
 devNormalize(q);let changed=JSON.stringify(q);devNormalize(q);
 return vOf(q)===old && changed===JSON.stringify(q) && before!==changed && q.s===p.s && q.pt===p.pt && q.xp===p.xp && q.vk===p.vk
})()\`));
assert(run(\`(()=>{
 const q=cp(p),old=q.v,s=q.s;
 q.s=s+10; const higher=vOf(q);q.s=s;return higher>old&&higher<old*Math.pow(1.14,10)&&vOf(q)===old
})()\`));
assert(run(\`(()=>{
 const q=cp(p),old=q.v;q.a+=3; return vOf(q)<old
})()\`));
assert(run(\`(()=>{
 const q=cp(p);q.s=90;q.a=25;q.vk=137e6/val(q.s,q.a);return vOf(q)===137e6
})()\`));
assert(run(\`(()=>{
 const q=cp(p);q.s=90;q.a=25;q.vk=137123456/val(q.s,q.a);devValueRebase(q,137123456);if(vOf(q)!==137123456)return false;q.s++;return vOf(q)>137123456&&vOf(q)<146e6
})()\`));
assert(run(\`(()=>{
 const q=cp(p);q.s=75;q.v=20e6;q.a=20;devValueRebase(q);
 const ratios=[];for(let i=0;i<20;i++){let x=vOf(q);q.s++;ratios.push(vOf(q)/x)}
 return ratios.slice(0,10).every(r=>r>1.075&&r<1.085)&&ratios.slice(10).every(r=>r>1.055&&r<1.065)
})()\`));
assert(run(\`(()=>{
 const L=Array.from({length:200},()=>genYouth(3)).flat().concat(Array.from({length:200},()=>genScout('ANY',20,3)).flat());
 return L.every(p=>p.pt===p.bp&&p.pt>=p.s&&p.pt<=96&&p.v===vOf(p)&&p.bd&&p.ct===3)&&L.some(p=>p.pt-p.s>=15)&&L.some(p=>p.pt-p.s<=10)
})()\`));
console.log('Market value: exact continuity for 1,534 players, tapered strength and age updates, admin rebase, youth/scout potential sync and rare talent upside passed.');
`.replace(/\\\x60/g,'\x60'))
