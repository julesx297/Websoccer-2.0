/* Offline tests and migration dry-run, using actual app functions. No production connection. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const ts=Date.parse('2026-12-31T12:00:00Z');
// Pin the default date as well as explicit timestamps; otherwise real birthdays change the fixture.
class FixtureDate extends Date{constructor(...a){super(...(a.length?a:[ts]))}static now(){return ts}}
function context(){const ctx=vm.createContext({console,Intl,Date:FixtureDate,Math,JSON,window:{},document:{querySelector(){}}});
 const core=read('js/core.js'),visual=read('js/visual.js'),goals=read('js/goals.js');
 vm.runInContext(core,ctx);vm.runInContext(read('js/development.js'),ctx);
 const start=visual.indexOf('const WREL='),end=visual.indexOf('\nconst A=p=>',start);
 vm.runInContext(visual.slice(start,end),ctx);vm.runInContext(visual.split('\n').filter(l=>l.startsWith('function genGr(')||l.startsWith('function ensure(')).join('\n'),ctx);
 vm.runInContext(goals.split('\n').find(l=>l.startsWith('const _h=')),ctx);return ctx}
const ctx=context(),run=s=>vm.runInContext(s,ctx),j=s=>JSON.parse(run('JSON.stringify('+s+')'));
ctx.T=ts;
assert.equal(run('Object.keys(REAL_BIRTH).length'),1534);assert(run('REAL.every((r,i)=>!(r[4]>0)||!!REAL_BIRTH["r"+i])'));
assert.equal(run('devAge("2007-07-13",Date.parse("2026-07-12T21:59:59Z"))'),18);assert.equal(run('devAge("2007-07-13",Date.parse("2026-07-12T22:00:00Z"))'),19);
assert.equal(run('devAge("2000-02-29",Date.parse("2027-02-28T12:00:00Z"))'),26);assert.equal(run('devAge("2000-02-29",Date.parse("2027-03-01T12:00:00Z"))'),27);
assert.deepEqual(j('[devScale(23),devScale(24),devScale(26),devScale(27),devGap(11),devGap(8),devGap(4),devGap(1),devGap(0)]'),[.4,.3,.3,.2,1,.8,.55,.25,0]);
run(`globalThis.all=REAL.map((r,i)=>r[4]>0?devMakeReal(r,i,T):null).filter(Boolean);all.forEach(ensure)`);
assert(run('all.every(p=>p.s===ovr(p)&&p.pt>=p.s&&p.pt<=96&&p.v===REAL[+p.id.slice(1)][4]*1e6&&p.dv===2)'));
assert(run('all.every(p=>p.a===devAge(p.bd,T)&&p.bp===p.pt)'));
assert.equal(run("all.find(p=>p.n==='Harry Kane').a"),33);
run(`globalThis.old={id:'r0',n:REAL[0][0],p:REAL[0][1],dp:DPX[REAL[0][0]],a:REAL[0][2],s:devOldRS(REAL[0][4]*1e6,REAL[0][2]),v:REAL[0][4]*1e6,pt:91,xp:73,lv:4,gp:9,gl:6,ft:88,ax:[0,12]};old.at=genAt(old).at;old.at[3]+=2;old.s=ovr(old);globalThis.before=JSON.parse(JSON.stringify(old));devMigrate(old,T);globalThis.once=JSON.stringify(old);devMigrate(old,T)`);
assert(run('JSON.stringify(old)===once&&old.gp===before.gp&&old.gl===before.gl&&old.ft===88&&old.lv===4&&old.v===before.v&&old.xp===77&&old.at[3]===genAt({...old,s:rs(REAL[0][4]*1e6,old.a)}).at[3]+2'));
run(`globalThis.p=all.find(p=>p.a<=23&&p.pt-p.s>=10);p=JSON.parse(JSON.stringify(p));p.xp=0;globalThis.xp0=p.xp;devGrant(p,10,2,[],()=>.3)`);
assert(run('Math.abs(p.xp-10*devLearnAge(p.a)*1.12*.4)<1e-8'));
const mins=j(`(()=>{const q={a:19};return [devMatch(q,90,7,'league'),devMatch(q,45,7,'league'),devMatch(q,90,7,'cup'),devMatch(q,90,7,'friendly'),q.dy.d,q.dy.m]})()`);assert.equal(mins[0]/2,mins[1]);assert.equal(mins[1],mins[2]);assert.equal(mins[3],0);assert.equal(mins[4],2);assert.equal(mins[5],225);
run(`globalThis.tr=JSON.parse(JSON.stringify(p));tr.inj=0;tr.xp=0;devTrainOnce(tr,'1:1','N',2,[]);globalThis.tr1=tr.xp;devTrainOnce(tr,'1:1','I',2,[])`);assert(run('tr.xp===tr1&&tr.dy.t===1'));
run(`globalThis.cap=JSON.parse(JSON.stringify(p));cap.pt=cap.s+2;cap.bp=cap.pt;for(let i=0;i<1000;i++)devGrant(cap,30,3,[],rng('test'+i))`);assert(run('cap.s<=cap.pt&&cap.s===ovr(cap)&&cap.at.every(x=>x>=25&&x<=99)'));
run(`globalThis.b=JSON.parse(JSON.stringify(p));b.id=Array.from({length:400},(_,i)=>'break'+i).find(id=>rng('birth-break-'+id+'-20')()<.15);b.bd='2006-12-31';b.a=19;b.pt=b.s;b.bp=b.pt;b.dy={a:19,d:150,m:10500,n:1050,g:150,t:145};b.da=devDay(T);globalThis.yes=devBirthday(b,T);globalThis.bp=b.pt;globalThis.no=devBirthday(b,T)`);assert(run('yes&&b.pt===b.bp+1&&!no&&b.pt===bp&&b.a===20'));
assert(run('!devRetired({p:"FWD",a:35})&&devRetired({p:"FWD",a:36})&&!devRetired({p:"GK",a:38})&&devRetired({p:"GK",a:39})'));
console.log('Development v2: 1,534 verified birthdays, Berlin date boundaries, exact market values, migration idempotence, XP/playing time, duplicate training, potential cap, annual breakthroughs & retirement passed.');
if(process.argv[2]){const rows=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));ctx.rows=rows;ctx.migTS=ts;const patches=j(`rows.map(x=>{const p=JSON.parse(JSON.stringify(x.p)),orig=JSON.parse(JSON.stringify(x.p));devMigrate(p,migTS);const patch={};for(const k of ['a','bd','s','pt','bp','v','vk','dv','av','pv','at','da','dy','xg','xp','ax'])if(JSON.stringify(orig[k])!==JSON.stringify(p[k])&&p[k]!==undefined)patch[k]=p[k];return {path:x.path,key:x.key,ord:x.ord,orig,patch,after:p}})`);
 assert.equal(new Set(patches.map(p=>p.orig.id)).size,1534);assert(patches.every(x=>x.after.dv===2&&x.after.bd&&x.orig.id===x.after.id&&x.orig.v===x.after.v&&x.after.pt>=x.after.s));
 let uniq=new Map();for(const x of patches)if(!uniq.has(x.orig.id))uniq.set(x.orig.id,x);const vals=[...uniq.values()];console.log('Migration dry-run',patches.length,'stored entries,',vals.length,'unique; changes:',{strength:vals.filter(x=>x.orig.s!==x.after.s).length,potential:vals.filter(x=>x.orig.pt!==x.after.pt).length,age:vals.filter(x=>x.orig.a!==x.after.a).length,allValuesPreserved:vals.every(x=>x.orig.v===x.after.v),strengthExamples:vals.filter(x=>['Lamine Yamal','Michael Olise','Harry Kane','Aleksandar Pavlović'].includes(x.orig.n)).map(x=>[x.orig.n,x.orig.s,x.after.s,x.after.pt])});
 fs.writeFileSync('/tmp/hc-dev-patches.json',JSON.stringify(patches.map(({after,...x})=>x)));}
