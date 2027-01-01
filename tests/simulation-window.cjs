/* Isolated boundary regression: actual simulation entry points, no production database. */
const source=require('fs').readFileSync(require('path').join(__dirname,'stadium-smoke.cjs'),'utf8');
const header=source.slice(0,source.indexOf("run(`me='test_manager'"));
eval(header+`
(async()=>{
  const ko=Date.parse('2027-01-04T19:00:00Z'); // 20:00 Berlin
  let fakeNow=ko-15*60000;
  context.Date=class extends Date {static now(){return fakeNow}};
  run("me='fixture';S={season:1,md:1,nextSim:"+ko+",paused:false};CUPS={s1:{cur:0,kos:{1:"+ko+"},win:''}};FRS=[{id:'fr',st:'accepted',ko:"+ko+"}];globalThis.lockCalls=[];db={doc:path=>({acquire:async()=>{lockCalls.push(path);return{acquired:false}}})}");
  const check=async(delta,expected)=>{
    fakeNow=ko-delta;
    run('lockCalls.length=0');
    await run('maybeSim()');await run('maybeCup()');await run('maybeFriendly()');
    assert.deepEqual(JSON.parse(run('JSON.stringify(lockCalls)')),expected);
  };
  assert.equal(run('PRE'),600000);
  assert(run('hcKickoff(S.nextSim-PRE)').endsWith('19:50'));
  assert(run('hcScheduleNote()').includes('10 Minuten vor Anpfiff'));
  await check(15*60000,[]);
  await check(10*60000+1,[]);
  await check(10*60000,['game/lock','game/lock','game/flock']);
  await check(9*60000,['game/lock','game/lock','game/flock']);
  run('S.paused=true');await check(10*60000,['game/flock']);
  console.log('20:00 kickoff: league, cup and friendly gates open exactly at 19:50; no earlier locks, paused league and cup remain paused.');
})().catch(e=>{console.error(e);process.exitCode=1});
`);
