/* Cup scheduling regression against the game's Berlin-time schedule and actual cupHook. */
const source=require('fs').readFileSync(require('path').join(__dirname,'stadium-smoke.cjs'),'utf8');
const header=source.slice(0,source.indexOf("run(`me='test_manager'"));
eval(header+`
(async()=>{
  run("globalThis.calendarDocs=new Map();db={doc:path=>({get:async()=>({data:()=>calendarDocs.get(path)}),set:async d=>calendarDocs.set(path,cp(d))})}");
  let num=0;
  // All three league start slots, including seasons crossing both DST transitions.
  for(const anchor of ['2027-01-01','2027-02-01','2027-09-01','2027-12-01']){
    let first=run('nextKO('+Date.parse(anchor+'T00:00:00Z')+')');
    for(let i=0;i<3;i++){
      const season=++num;let ko=first,league=[];
      for(let day=1;day<=30;day++){
        league.push(ko);
        await run('cupHook({season:'+season+',md:'+day+',nextSim:'+ko+'})');
        ko=run('nextKO('+ko+')');
      }
      const cup=run('calendarDocs.get("cup/s'+season+'")');
      const times=Object.values(cup.kos);
      assert.equal(times.length,6);
      for(let r=0;r<times.length;r++){
        const ts=times[r],day=run('CUPMD['+r+']');
        assert(ts>league[day-1], 'Round must follow its trigger');
        assert(ts+180000<league[29], 'Round must finish before the season ends');
        assert(!league.includes(ts), 'No league fixture collision');
        if(r)assert(ts>times[r-1], 'Rounds must be distinct and chronological');
        const b=run('berlinParts('+ts+')');
        assert.equal(b.hour,'18');assert.equal(b.minute,'00');
        assert.equal(new Date(Date.UTC(+b.year,+b.month-1,+b.day)).getUTCDay(),0);
      }
      first=run('nextKO('+first+')');
    }
  }
  console.log('Cup calendar: all six rounds before season end across '+num+' schedules (all league start slots and DST).');
})().catch(e=>{console.error(e);process.exitCode=1});
`);
