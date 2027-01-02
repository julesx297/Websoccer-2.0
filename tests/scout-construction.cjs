/* Three real days for first-level scouting, including already-paid construction. */
const src=require('fs').readFileSync(require('path').join(__dirname,'stadium-smoke.cjs'),'utf8');
eval(src.slice(0,src.indexOf('const baseline=run'))+`
const sample=JSON.parse(run(\`(()=>{
 const c=clubs.c06,now=Date.now(),day=864e5;
 c.mg=MGD(c);c.mg.sc=0;c.mg.bd={};
 const start=bdNew(1,BDU.sc[1]);
 const before={lv:1,s:now-day,end:now+4*day,len:5};
 c.mg.bd.sc=before;c.mg.bd.co={...before};
 const migrated=MGD(c),again=MGD({...c,mg:migrated});
 c.mg.bd.sc={lv:2,s:now-day,end:now+6*day,len:7};
 const second=MGD(c);
 c.mg.bd.sc={lv:1,s:now-4*day,end:now+day,len:5};
 const completed=MGD(c),after=MGD({...c,mg:completed});
 return JSON.stringify({durations:BDU.sc,start,now,migrated:migrated.bd.sc,again:again.bd.sc,other:migrated.bd.co,second:second.bd.sc,complete:completed.sc,removed:!completed.bd.sc,news:completed.news.filter(x=>x.includes('Scouting fertig')),after:after.news.filter(x=>x.includes('Scouting fertig')),source:before,day})
})()\`));
assert.deepEqual(sample.durations,[0,3,7,9]);
assert(Math.abs(sample.start.end-sample.start.s-3*sample.day)<10);
assert.equal(sample.migrated.end,sample.now+2*sample.day);
assert.equal(sample.migrated.len,3);
assert.deepEqual(sample.migrated,sample.again);
assert.equal(sample.other.len,5);
assert.equal(sample.other.end,sample.now+4*sample.day);
assert.equal(sample.second.len,7);
assert.equal(sample.second.end,sample.now+6*sample.day);
assert.equal(sample.complete,1);assert(sample.removed);
assert.equal(sample.news.length,1);assert.deepEqual(sample.news,sample.after);
assert.equal(sample.source.len,5);
run("clubs.c06.mg.sc=0;clubs.c06.mg.bd={};stDlg('sc')");
assert(els.get('#dlg').innerHTML.includes('3 Tage'));
console.log('Scouting level 1: three days, existing timer shortened from original start, completion idempotent, other builds unaffected, dialog correct.');
`);
