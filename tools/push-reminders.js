/* Pure, deadline-aware Web Push planning. The worker persists successful sends. */
const PRE_MINUTES = 10, NMD = 30, HOUR = 3600e3;
const berlin = t => new Date(t).toLocaleString('de-DE', {timeZone:'Europe/Berlin',weekday:'short',hour:'2-digit',minute:'2-digit'});
const hm = t => new Date(t).toLocaleTimeString('de-DE', {timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'});
const has = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
function reminderBucket(st,kind,event) {
  st.reminderMarks = st.reminderMarks || {};
  let b=st.reminderMarks[kind];
  if (!b || b.event!==event || !b.sent || typeof b.sent!=='object') b=st.reminderMarks[kind]={event,sent:{}};
  return b;
}
function planReminders({S,D,clubs,subs,st,now=Date.now()}) {
  const out=[];
  if (!S || !Number.isInteger(S.season) || S.season<1 || !Number.isInteger(S.md) || S.md<1 || S.md>NMD ||
      (D && ['lobby','running'].includes(D.status))) return out;
  const generation=String(D?.startedAt ?? 'legacy');
  const validKO=Number.isFinite(S.nextSim)&&S.nextSim>0&&S.nextSim<8e15;
  const cutoff=validKO?S.nextSim-PRE_MINUTES*60000:null;
  // Pausing the league does not stop the real preparation booking clock.
  const prep=S.md===1&&S.prep?.season===S.season&&Number.isFinite(S.prep.start)&&
    Number.isFinite(S.prep.bookUntil)&&Number.isFinite(S.prep.end)&&
    S.prep.start<S.prep.bookUntil&&S.prep.bookUntil<S.prep.end?S.prep:null;
  const managers=Object.entries(clubs).filter(([,c])=>c?.owner&&subs[c.owner]?.sub);
  const marker=(id,c)=>id+':'+c.owner;
  const plan=(kind,event,b,cid,c,title,body,expiresAt)=>{
    const k=marker(cid,c);
    if (has(b.sent,k) || subs[c.owner]?.pf?.[kind]===false) return;
    out.push({uid:c.owner,title,body,tag:kind,kind,expiresAt,reminder:{kind,event,key:k}});
  };
  if (!S.paused && validKO && (!prep || cutoff>=prep.end)) {
    const event=generation+':'+S.season+':'+S.md+':'+S.nextSim;
    const migrated=!st.reminderMarks?.md;
    const b=reminderBucket(st,'md',event);
    // Previous releases persisted one global marker. Respect it only when
    // upgrading inside the old 45-minute kickoff window.
    if (migrated && st.rem===S.season+'_'+S.md && S.nextSim-now<=45*60000 && cutoff>now) {
      for (const [cid,c] of managers) b.sent[marker(cid,c)]=1;
    }
    if (cutoff>now&&cutoff-now<=45*60000) for (const [cid,c] of managers)
      plan('md',event,b,cid,c,'⚽ Spieltag '+S.md,
        'Aufstellung bis '+hm(cutoff)+' Uhr · Anpfiff '+hm(S.nextSim)+' Uhr. Bank und Training prüfen!',cutoff);
  }
  if (prep) {
    const event=generation+':'+S.season+':'+prep.bookUntil,b=reminderBucket(st,'camp',event);
    if (now>=prep.start&&now<prep.bookUntil&&prep.bookUntil-now<=6*HOUR) {
      for (const [cid,c] of managers) {
        if (c.mg?.campPlan?.season===S.season||c.mg?.campReport?.season===S.season) continue;
        plan('camp',event,b,cid,c,'⏳ Trainingslager buchen',
          'Buchung bis '+berlin(prep.bookUntil)+' Uhr. Team → Saisonvorbereitung. Das Heimatcamp ist kostenlos.',prep.bookUntil);
      }
    }
  }
  // With five matchdays remaining, alert each manager once per season.
  // Borrowed players are not the manager's own expiring contracts.
  if (!S.paused&&validKO&&cutoff>now&&S.md>=26) {
    const event=generation+':'+S.season,b=reminderBucket(st,'ct',event);
    for (const [cid,c] of managers) {
      const ending=(c.players||[]).filter(p=>!p.ln&&(p.ct??3)<=1);
      if (!ending.length) continue;
      const names=ending.slice(0,3).map(p=>p.n).filter(Boolean).join(', ');
      plan('ct',event,b,cid,c,ending.length===1?'📄 Vertrag läuft aus':'📄 '+ending.length+' Verträge laufen aus',
        (names?names+(ending.length>3?' u. a.':'')+': ':'')+'Vertrag endet mit Saison '+S.season+'. Unter Team → Verträge prüfen und verlängern.',
        S.md===NMD?cutoff:now+HOUR);
    }
  }
  return out;
}
function markReminder(st,m,now=Date.now()) {
  const r=m?.reminder,b=r&&st.reminderMarks?.[r.kind];
  if (r&&b&&b.event===r.event) b.sent[r.key]=now;
}
module.exports={planReminders,markReminder};
