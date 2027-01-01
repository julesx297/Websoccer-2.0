/* Scouting is a wall-clock job, not a matchday task. The normal server
   tick services these jobs even while the actual league is paused. */
const HC_SCOUT_HOUR=3600000,HC_SCOUT_DURATION=48*HC_SCOUT_HOUR;
const hcScoutNewClock=(now=Date.now())=>({startedAt:now,dueAt:now+HC_SCOUT_DURATION});
const hcScoutDate=t=>new Date(t).toLocaleString('de-DE',{timeZone:'Europe/Berlin',weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const hcScoutClockLabel=(o,now=Date.now())=>!Number.isFinite(o?.dueAt)?'Auftragszeit wird umgestellt':o.dueAt<=now?'Bericht wird erstellt':'Fertig am '+hcScoutDate(o.dueAt)+' · '+cds(o.dueAt-now);
function hcScoutMigrateClock(c,o,kind,now=Date.now()){
  if(!o||Number.isFinite(o.dueAt))return false;
  const left=cl(Number.isFinite(o.left)?o.left:2,0,2),prefix=kind==='observe'?'Spielerbeobachtung:':'Scout losgeschickt';
  const last=(c.led||[]).slice().reverse().find(x=>String(x?.[1]||'').startsWith(prefix)&&Number.isFinite(Number(x[0]))&&Number(x[0])<=now);
  const started=last?Number(last[0]):now-(2-left)*24*HC_SCOUT_HOUR;
  o.startedAt=started;o.dueAt=Math.min(started+HC_SCOUT_DURATION,now+left*24*HC_SCOUT_HOUR);delete o.left;return true;
}
const hcScoutNeedsTick=(o,now)=>!!o&&(!Number.isFinite(o.dueAt)||o.dueAt<=now);
function hcScoutDiscoveryFinish(c,now,blocked){
  const m=c.mg,o=m?.scm;if(!c.owner||!o||!Number.isFinite(o.dueAt)||now<o.dueAt)return false;
  m.scr=o.real?genRealScout(o.pos,o.age,o.lv||eLv(m,'sc')||1,blocked,now):genScout(o.pos,o.age,eLv(m,'sc')||1);
  m.news=(['Scouting-Bericht: '+m.scr.length+' Talente gefunden (Jugend & Stab).',...(m.news||[])]).slice(0,8);m.scm=null;return true
}
let hcScoutBusy=false;
async function maybeScoutClock(now=Date.now()){
  if(hcScoutBusy||!db||!S||D&&['lobby','running'].includes(D.status)||!Object.values(clubs).some(c=>c.owner&&(hcScoutNeedsTick(c.mg?.scm,now)||hcScoutNeedsTick(c.mg?.obOrder,now))))return;
  hcScoutBusy=true;const ref=db.doc('game/lock'),h=me+':scout-clock:'+Date.now()+':'+Math.random().toString(36).slice(2,7);let acquired=false;
  try{
    const lk=await ref.acquire({holder:h,ttlMs:60000});if(!lk.acquired)return;acquired=true;
    const st=(await db.doc('game/state').get()).data(),draft=(await db.doc('draft/state').get()).data();
    if(!st||['lobby','running'].includes(draft?.status))return;
    const cs=Object.fromEntries((await db.collection('clubs').get()).docs.map(d=>[d.id,{...cp(d.data()),id:d.id}]));
    const work=[];for(const c of Object.values(cs))if(c.owner&&c.mg){let migrated=false;for(const [kind,k] of [['discovery','scm'],['observe','obOrder']]){const o=c.mg[k];if(o&&hcScoutMigrateClock(c,o,kind,now))migrated=true}
      if(migrated||hcScoutNeedsTick(c.mg.scm,now)||hcScoutNeedsTick(c.mg.obOrder,now))work.push({c,migrated})}
    if(!work.length)return;
    const due=work.filter(({c})=>c.mg.scm?.dueAt<=now||c.mg.obOrder?.dueAt<=now);
    let blocked=new Set(),index=null;
    if(due.length){
      const pl=((await db.doc('market/pool').get()).data()||{}).list||[],aucs=(await db.collection('auction').get()).docs.map(d=>d.data()),stars=((await db.doc('game/stars').get()).data()||{}).list||[];
      const taken=due.some(({c})=>c.mg.scm?.real&&c.mg.scm.dueAt<=now)&&db.scoutTaken?await db.scoutTaken():[];
      blocked=scoutReserved(cs,pl,taken);for(const q of [...aucs.filter(a=>a.st==='open').map(a=>a.p),...stars])if(q)blocked.add(scoutRealId(q));
      index=hcObTargetIndex(cs,pl,aucs,stars);
    }
    work.sort((a,b)=>Math.min(a.c.mg.scm?.dueAt??Infinity,a.c.mg.obOrder?.dueAt??Infinity)-Math.min(b.c.mg.scm?.dueAt??Infinity,b.c.mg.obOrder?.dueAt??Infinity)||a.c.id.localeCompare(b.c.id));
    for(const {c,migrated} of work){const balance=c.budget,discovery=hcScoutDiscoveryFinish(c,now,blocked),observation=hcObFinish(c,st,index,now);
      if(!migrated&&!discovery&&!observation)continue;
      if(c.budget!==balance)lgAdd(c,'Scouting-Erstattung',c.budget-balance);
      const patch={mg:c.mg};if(c.budget!==balance){patch.budget=c.budget;patch.led=c.led||[]}
      await db.doc('clubs/'+c.id).update(patch);
    }
  }catch(e){console.error('Scouting-Zeitgeber',e)}
  finally{if(acquired)try{await ref.acquire({holder:h,ttlMs:1})}catch(e){}hcScoutBusy=false}
}
// Targeted and discovery orders share the same staff capacity and simulation
// lease; the starting fee and the deadline are persisted atomically.
async function hcScoutDiscoveryTx(pos,age){
  return guard(async()=>{const own=mine();if(!own)return;const ref=db.doc('game/lock'),h=me+':scout-start:'+Date.now()+':'+Math.random().toString(36).slice(2,7),lk=await ref.acquire({holder:h,ttlMs:15000});
    if(!lk.acquired)throw new Error('Ein Spieltag wird gerade verarbeitet. Bitte erneut versuchen.');
    try{const st=(await W(()=>db.doc('game/state').get())).data(),draft=(await W(()=>db.doc('draft/state').get())).data(),cr=db.doc('clubs/'+own.id),c=cp((await W(()=>cr.get())).data());
      if(!st||!c||c.owner!==me||['lobby','running'].includes(draft?.status))throw new Error('Scouting erst nach dem Draft möglich');
      c.id=own.id;c.mg=MGD(c);const before=c.budget,msg=scoutStart(c,c.mg,pos,age,st.season);lgAdd(c,msg,c.budget-before);
      await W(()=>cr.update({mg:c.mg,budget:c.budget,led:c.led||[]}));toast(msg);
    }finally{try{await ref.acquire({holder:h,ttlMs:1})}catch(e){}}
  })
}
