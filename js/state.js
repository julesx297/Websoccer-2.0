let STARQ=[],db,me,S=null,clubs={},pool=[],md={},tab='table',mdSel=null,mp='ALL',simming=false,ready={s:0,c:0,p:0,m:0},chat=[],offers=[],D=null,dsets={},dpicks={},dConfirm=false,drafting=false,draftT=0,draftErr='',auctions={},abids={},aucBusy=false,FRS=[],FX={};
const mine=()=>Object.values(clubs).find(c=>c.owner===me);

async function init(){
  let user;
  try{user=await claude.use('user');db=await claude.use('db')}catch(e){}
  if(!db||!user){$('#main').innerHTML='<div class="card">Verbindung zur Datenbank fehlgeschlagen. Bitte lade die Seite neu.</div>';$('#top').textContent='';return}
  me=await user.id();
  startPlayerPhotos();
  const err=e=>{$('#main').innerHTML='<div class="card">Fehler beim Laden: '+esc(e.message||e.code)+'</div>'};
  db.doc('game/state').onSnapshot(s=>{S=s.exists?s.data():{season:1,md:1,nextSim:9e15,interval:60,tmp:1};ready.s=1;render();maybeSim()},err);
  db.doc('config/extra').onSnapshot(s=>{EXTRA=devNormalizeList(s.exists?(s.data().list||[]):[])},()=>{});
  db.collection('pics').onSnapshot(q=>{PICS={};q.docs.forEach(d=>{PICS[d.id]=d.data().d});render();refreshDialogPlayerPhotos()},()=>{});
  db.doc('config/auc').onSnapshot(s=>{const v=s.exists?Number(s.data().pct):5;AUCPCT=v>=1&&v<=50?v:5;render()},()=>{});
  db.doc('config/notice').onSnapshot(s=>{const o=NOTICE;NOTICE=s.exists?s.data():null;if(NOTICE&&NOTICE.t&&(!o||o.ts!==NOTICE.ts)&&NOTICE.ts>Date.now()-3e5&&!isAdm())toast('📢 '+NOTICE.t.slice(0,80));render()},()=>{});
  db.doc('config/bans').onSnapshot(s=>{const o=BANS;BANS=s.exists?s.data():{};const b=BANS[me];if(b&&b.t==='warn'&&(!o[me]||o[me].ts!==b.ts))toast('⚠️ Verwarnung vom Admin');render()},()=>{});
  db.doc('config/admin').onSnapshot(s=>{ADM=s.exists?s.data().uid:'';try{isAdm()?xlogStart():xlogStop()}catch(e){}render()},()=>{});
  db.collection('feed').orderBy('ts','desc').limit(40).onSnapshot(q=>{FEEDALL=q.docs.map(d=>d.data());FEED=FEEDALL.filter(x=>x.ts<=Date.now());render()},()=>{});
  db.collection('archive').onSnapshot(q=>{ARC=q.docs.map(d=>d.data());render()},()=>{});
  db.collection('cup').onSnapshot(q=>{CUPS={};q.docs.forEach(d=>CUPS[d.id]=d.data());render();maybeCup()},()=>{});
  db.collection('clubs').onSnapshot(q=>{const old=ready.c?clubs:null;clubs={};q.docs.forEach(d=>clubs[d.id]=Object.assign({id:d.id},d.data()));rcApply(clubs);Object.values(clubs).forEach(c=>devNormalizeClub(c));try{xwatch(old)}catch(e){}ready.c=1;render();ensureClubs()},err);
  db.doc('market/pool').onSnapshot(s=>{pool=devNormalizeList(s.exists?(s.data().list||[]):[]);ready.p=1;render()},err);
  try{db.doc('game/stars').onSnapshot(s=>{STARQ=devNormalizeList(s.exists?(s.data().list||[]):[]);if(typeof tab!=='undefined'&&tab==='search')render()},()=>{})}catch(e){}
  db.collection('matches').onSnapshot(q=>{md={};q.docs.forEach(d=>{md[d.id]=d.data()});ready.m=1;render()},err);
  db.collection('chat').orderBy('ts','desc').limit(50).onSnapshot(q=>{chat=q.docs.map(d=>Object.assign({},d.data(),{id:d.id})).reverse();drawChat()},()=>{});
  db.collection('friendlies').orderBy('ts','desc').limit(60).onSnapshot(q=>{FRS=q.docs.map(d=>Object.assign({id:d.id},d.data()));render()},()=>{});
  db.collection('offers').orderBy('ts','desc').limit(160).onSnapshot(q=>{const old=offers;offers=q.docs.map(d=>{const o=Object.assign({id:d.id},d.data());if(o.inst&&o.st==='inst_open')o.st='open';return o});if(!OSEEN())oMark();hcClearFailedInstallments().catch(console.error);{const c=mine();if(c&&old.length)offers.forEach(o=>{const w=old.find(x=>x.id===o.id);if(w&&w.st!==o.st&&o.from===c.id){if(o.st==='accepted')toast('✅ Angebot angenommen: '+o.pn);else if(o.st==='rejected')toast('❌ Angebot abgelehnt: '+o.pn);else if(o.st==='counter')toast('💬 Gegenangebot für '+o.pn)}})}render()},()=>{});
  db.doc('draft/state').onSnapshot(s=>{D=s.exists?s.data():null;render();maybeDraft()},()=>{});
  db.collection('dsets').onSnapshot(q=>{dsets={};q.docs.forEach(d=>{dsets[d.id]=devNormalizeList(d.data().players||[])});render()},()=>{});
  db.collection('dpicks').onSnapshot(q=>{dpicks={};q.docs.forEach(d=>{dpicks[d.id]=d.data()});render();maybeDraft()},()=>{});
  db.collection('auction').onSnapshot(q=>{const old=auctions;auctions={};q.docs.forEach(d=>{const a=Object.assign({id:d.id},d.data());if(a.p)devNormalize(a.p);auctions[d.id]=a;const o=old[d.id],c=mine();if(o&&o.st==='open'&&a.st==='sold'&&c&&a.winner===c.id)toast('🔨 Zuschlag! '+a.p.n+' wechselt für '+eur(a.price)+' zu dir')});render();maybeAuction()},()=>{});
  db.collection('abids').onSnapshot(q=>{abids={};q.docs.forEach(d=>{abids[d.id]=d.data()});render()},()=>{});
  let ageDay=devDate();setInterval(()=>{const t=devDate();if(t!==ageDay){ageDay=t;Object.values(clubs).forEach(c=>devNormalizeClub(c));[pool,STARQ,EXTRA,...Object.values(dsets)].forEach(L=>devNormalizeList(L));Object.values(auctions).forEach(a=>a.p&&devNormalize(a.p));render()}},60000);setInterval(maybeSim,30000);setInterval(()=>{if(tab==='mgr'&&(mgT==='preseason'||['observe','ac'].includes(mgT)&&(mine()?.mg?.scm||mine()?.mg?.obOrder))||tab==='home'&&hcPrepPeriod(S))render()},30000);setInterval(maybeFriendly,20000);setInterval(maybeCup,25000);setInterval(()=>loanReturn().catch(()=>{}),60000);setInterval(()=>resolveCpuOffers().catch(()=>{}),45000);setTimeout(()=>resolveCpuOffers().catch(()=>{}),4000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)resolveCpuOffers().catch(()=>{})});
  setInterval(()=>{if(tab==='live')render()},1000);setInterval(()=>{const e=$('#dcd');if(e&&D&&D.deadline)e.textContent=dClock(D.deadline-Date.now());document.querySelectorAll('.acd').forEach(x=>{x.textContent=cdh(x.dataset.e-Date.now())});document.querySelectorAll('.hud-cd').forEach(x=>{x.textContent=cdsm(x.dataset.e-Date.now())});document.querySelectorAll('.acs').forEach(x=>{x.textContent=cds(x.dataset.e-Date.now())})},1000);setInterval(maybeDraft,5000);setInterval(()=>{if(tab==='home'&&(document.getElementById('hlv')||typeof magazineNeedsRefresh==='function'&&magazineNeedsRefresh()))render()},5000);setInterval(maybeAuction,20000);setInterval(()=>{if(tab==='table'||tab==='matches'||tab==='magazine'&&typeof magazineNeedsRefresh==='function'&&magazineNeedsRefresh())render()},5000);
}

const NEWCL=['SV Eichwald','Fortuna Nordstern','SG Ostermoor','VfL Hohenfeld','Blau-Weiß Marienthal','TuS Felsenau','FC Königsforst','Borussia Hellmark','SV Goldbach','VfL Adlerstein','1. FC Silberquell','Eintracht Rotenfels','TSG Weißenhorn','SC Falkenau','Fortuna Steinhafen','Hansa Nordwerk','SpVgg Löwenthal','FSV Marmorbach','TuS Eisenwald','SG Sonnenhang','Dynamo Kristallsee','SV Moorwiese','FC Kiesgrube','TSV Wiesengrund','SC Erlenbruch','VfB Hopfenau','FSV Sandkrug','SV Birkenfeld','FC Tannenlicht','TuS Heideblick','SV Nebelwald','FC Buchenhain','1. FC Salzwerk','VfR Kornfeld','SpVgg Bergfried','Union Fährhaus'];
let clBusy=false;
async function ensureClubs(){
  if(clBusy||!db||!ready.c)return;const miss=IDS.filter(id=>!clubs[id]);if(!miss.length||Object.keys(clubs).length<1)return;
  clBusy=true;
  try{
    const lk=await db.doc('game/ilock').acquire({holder:me,ttlMs:30000});if(!lk.acquired)return;
    for(const id of miss){
      const d=await db.doc('clubs/'+id).get();if(d.exists)continue;
      const i=+id.slice(1)-13;
      await db.doc('clubs/'+id).set({budget:defLg(id)===1?80000000:defLg(id)===3?30000000:50000000,formation:'442',lineup:{},mgr:'',name:NEWCL[i]||('FC Neu '+id.slice(1)),owner:'',players:[]});
    }
  }catch(e){console.error('ensureClubs',e)}finally{clBusy=false}
}
async function maybeSim(){
  if(simming||!S)return;await maybeCamp();await maybeScoutClock();if(S.paused||Date.now()<S.nextSim-PRE||Date.now()<hcPrepEarliest(S)-PRE)return;
  simming=true;
  try{
    const r=await db.doc('game/lock').acquire({holder:me,ttlMs:120000});
    if(!r.acquired)return;
    for(let n=0;n<30;n++){
      const st=(await db.doc('game/state').get()).data();
      if(st.paused||Date.now()<st.nextSim-PRE||Date.now()<hcPrepEarliest(st)-PRE)break;
      if(hcPrepEarliest(st)&&st.nextSim<hcPrepEarliest(st)){await db.doc('game/state').update({nextSim:nextKO(Math.max(Date.now()+PRE,hcPrepEarliest(st))-1)});break;}
      await playDay(st);
    }
  }catch(e){console.error(e)}finally{simming=false;AUTOF=false}
}
