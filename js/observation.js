/* Private-to-the-manager UI view of potential, plus targeted scouting.
   The current client-run simulation still needs the actual player data in
   its game documents. These views never use undisclosed potential for UI
   ordering or filtering; this is not database-level secrecy. */
const HC_OB_LIMIT=3,HC_OB_FEE=150000,HC_OB_DAYS=2;
const hcObOwn=(p,club,own=mine())=>!!own&&!!p&&(club?.id===own.id||p.ln?.from===own.id||(own.players||[]).some(q=>q.id===p.id)||floanActive(own).some(r=>r.p.id===p.id)||(own.mg?.scr||[]).some(q=>q.id===p.id)||(own.mg?.yt||[]).some(q=>q.id===p.id));
const hcObReport=(m,id,now=Date.now())=>(m?.obReports||[]).find(r=>r.pid===id&&(!r.visibleAt||r.visibleAt<=now))||null;
function hcPotentialInfo(p,club,own=mine()){
  if(hcObOwn(p,club,own)){const v=Math.max(p.s,Number.isFinite(p.pt)?p.pt:A(p).pt);return {known:true,exact:true,own:true,lo:v,hi:v,label:String(v)}}
  const r=hcObReport(own?.mg,p?.id);
  if(!r)return {known:false,exact:false,own:false,lo:null,hi:null,label:'?'};
  return {known:true,exact:r.level===3,own:false,lo:r.lo,hi:r.hi,label:r.lo===r.hi?String(r.lo):r.lo+'–'+r.hi,report:r}
}
const hcPotentialLabel=(p,club,own=mine())=>hcPotentialInfo(p,club,own).label;
const hcPotentialValue=(p,club,own=mine())=>{const x=hcPotentialInfo(p,club,own);return x.known?(x.lo+x.hi)/2:null};
function hcPotentialSort(a,b,gap=false){const value=t=>t.pot?(t.pot.known?(t.pot.lo+t.pot.hi)/2:null):hcPotentialValue(t.p,t.club),x=value(a),y=value(b);if(x===null&&y===null)return 0;if(x===null)return 1;if(y===null)return -1;return (y-(gap?b.p.s:0))-(x-(gap?a.p.s:0))}
function hcPotentialCompare(p,q,a,b){const x=hcPotentialInfo(p,a),y=hcPotentialInfo(q,b);return '<div class="cmpr"><b class="'+(x.known&&y.known&&x.lo>y.hi?'w':'')+'">'+esc(x.label)+'</b><span class="mut">Potenzial</span><b class="'+(x.known&&y.known&&y.lo>x.hi?'w':'')+'">'+esc(y.label)+'</b></div>'}
const hcObUsed=(m,season=S?.season)=>m?.obCount?.season===season?(m.obCount.n||0):0;
function hcObCan(c,m,st,p,club){
  if(!c?.owner||!st||!p)return 'Spieler nicht verfügbar';
  if(hcObOwn(p,club,c))return 'Bei eigenen Spielern ist das Potenzial bereits bekannt';
  const lv=eLv(m,'sc');if(lv<1)return 'Scoutingabteilung Stufe 1 und angestellter Scout erforderlich';
  if(m.scm||m.obOrder)return 'Ein Scout ist bereits unterwegs';
  if((m.obReports||[]).some(r=>r.pid===p.id&&r.visibleAt>Date.now()))return 'Bericht erscheint nach Abpfiff';
  const old=hcObReport(m,p.id);
  if(old&&old.level>=lv&&old.season===st.season)return 'Du hast diese Saison bereits einen Bericht dieser Genauigkeit';
  if(hcObUsed(m,st.season)>=HC_OB_LIMIT)return 'Alle drei Spielerbeobachtungen dieser Saison verbraucht';
  if(c.budget<HC_OB_FEE)return 'Nicht genug Budget';
  return ''
}
function hcObStart(c,m,st,p,club){
  const error=hcObCan(c,m,st,p,club);if(error)throw new Error(error);
  c.budget-=HC_OB_FEE;m.obCount={season:st.season,n:hcObUsed(m,st.season)+1};
  m.obOrder={pid:p.id,name:p.n,level:eLv(m,'sc'),left:HC_OB_DAYS,startS:st.season,startMD:st.md,fee:HC_OB_FEE};
  return 'Spielerbeobachtung: '+p.n;
}
function hcObBounds(value,level){const v=cl(Math.round(value),30,99);if(level>=3)return [v,v];const width=level===2?5:9,lo=30+Math.floor((v-30)/width)*width;return [lo,Math.min(99,lo+width-1)]}
function hcObTargetIndex(cs,pl,aucs=[],stars=[]){
  const index=new Map(),add=(p,club=null)=>{if(p?.id&&!index.has(p.id))index.set(p.id,{p,club})};
  Object.values(cs||{}).forEach(c=>(c.players||[]).forEach(p=>add(p,c)));(pl||[]).forEach(p=>add(p));
  (aucs||[]).filter(a=>a.st==='open').forEach(a=>add(a.p));(stars||[]).forEach(p=>add(p));return index
}
function hcObDay(c,st,index){
  const m=c.mg,o=m?.obOrder;if(!c.owner||!o)return false;
  if(st.season<o.startS||st.season===o.startS&&st.md<o.startMD)return false;
  if(o.lastS>st.season||o.lastS===st.season&&o.lastMD>=st.md)return false;
  o.lastS=st.season;o.lastMD=st.md;if(--o.left>0)return false;
  const target=index?.get(o.pid);m.obOrder=null;
  if(!target){c.budget+=o.fee||HC_OB_FEE;m.news=([o.name+': Spieler nicht mehr verfügbar. Beobachtungsgebühr erstattet.',...(m.news||[])]).slice(0,8);return true}
  const p=target.p;ensure(p);const [lo,hi]=hcObBounds(Math.max(p.s,p.pt??p.s),o.level);
  const a=anF(p),w=awOf(p),indices=p.at.map((v,i)=>({i,v,w:w[i]})).filter(x=>x.w>0).sort((a,b)=>b.v-a.v||b.w-a.w);
  const report={pid:p.id,name:p.n,level:o.level,lo,hi,season:st.season,md:st.md,visibleAt:Number(st.nextSim||0)+LIVE,age:p.a,s:p.s,role:dpOf(p),strong:indices.slice(0,2).map(x=>a[x.i]),weak:indices.slice(-1).map(x=>a[x.i])};
  m.obReports=[report,...(m.obReports||[])].slice(0,100);
  m.news=([p.n+': Beobachtungsbericht fertig (Jugend & Stab → Spielerbeobachtung).',...(m.news||[])]).slice(0,8);return true
}
async function hcObStartTx(id){
  return guard(async()=>{
    const own=mine();if(!own)return;const ref=db.doc('game/lock'),h=me+':observe:'+Date.now()+':'+Math.random().toString(36).slice(2,7);
    const lk=await ref.acquire({holder:h,ttlMs:30000});if(!lk.acquired)throw new Error('Ein Spieltag wird gerade verarbeitet. Bitte erneut versuchen.');
    try{
      const st=(await W(()=>db.doc('game/state').get())).data(),draft=(await W(()=>db.doc('draft/state').get())).data();
      if(!st||['lobby','running'].includes(draft?.status))throw new Error('Spielerbeobachtung erst nach dem Draft möglich');
      const cs=Object.fromEntries((await W(()=>db.collection('clubs').get())).docs.map(d=>[d.id,{...cp(d.data()),id:d.id}]));
      const c=cs[own.id];if(!c||c.owner!==me)throw new Error('Verein nicht verfügbar');
      const pl=((await W(()=>db.doc('market/pool').get())).data()||{}).list||[],a=(await W(()=>db.collection('auction').get())).docs.map(d=>d.data()),stars=((await W(()=>db.doc('game/stars').get())).data()||{}).list||[];
      const target=hcObTargetIndex(cs,pl,a,stars).get(id);if(!target)throw new Error('Spieler nicht mehr verfügbar');
      c.mg=MGD(c);const b=c.budget,msg=hcObStart(c,c.mg,st,target.p,target.club);lgAdd(c,msg,c.budget-b);
      await W(()=>db.doc('clubs/'+c.id).update({mg:c.mg,budget:c.budget,led:c.led||[]}));
      closeD();toast('Scout unterwegs · Bericht nach zwei Ligaspieltagen');
    }finally{try{await ref.acquire({holder:h,ttlMs:1})}catch(e){console.warn('Scouting-Sperre läuft automatisch ab.')}}
  })
}
function hcObDlg(id){
  const f=findP(id),c=mine();if(!f||!c)return;const m=MGD(c),e=hcObCan(c,m,S,f.p,f.club);
  if(e){toast(e);return}const level=eLv(m,'sc'),precision=level>=3?'Exaktes Potenzial':level===2?'Enger Potenzialbereich':'Grober Potenzialbereich';
  dlg('<div class="card"><b>'+esc(f.p.n)+' beobachten?</b><p>'+precision+' · Bericht nach 2 Ligaspieltagen · '+eur(HC_OB_FEE)+'</p><p class="mut">Der Scout beurteilt das Potenzial, die Stärken und Entwicklungsmöglichkeiten. Es gibt drei gezielte Aufträge je Saison.</p><div class="row"><button onclick="backD()">Abbrechen</button><button class="pri" onclick="hcObStartTx('+esc(JSON.stringify(id))+')">Scout losschicken</button></div></div>')
}
const hcObDraft=()=>D&&['lobby','running'].includes(D.status);
const hcObJump=()=>document.querySelector('#dlg .hc-ob-panel')?.scrollIntoView({block:'start',behavior:'smooth'});
function hcObProfileHTML(p,club,c){
  if(hcObOwn(p,club,c))return '';
  const info=hcPotentialInfo(p,club,c),r=info.report,m=c?.mg||{},order=m.obOrder?.pid===p.id?m.obOrder:null,waiting=(m.obReports||[]).find(x=>x.pid===p.id&&x.visibleAt>Date.now()),e=c?hcObCan(c,MGD(c),S,p,club):'Übernimm zuerst einen Verein';
  let h='<section class="hc-pp-panel hc-ob-panel"><div class="hc-detail-section-title">'+hcI('search')+'<b>Spielerbeobachtung</b><small>'+esc(info.known?'Bericht vorhanden':order||waiting?'In Bearbeitung':'Nicht gescoutet')+'</small></div>';
  if(r)h+='<div class="hc-ob-report"><div><small>Potenzial · Scout Stufe '+r.level+'</small><b>'+esc(info.label)+'</b></div><div><small>Beobachtet</small><b>S'+r.season+' · ST '+r.md+'</b></div></div><div class="hc-detail-note">Stärke bei Beobachtung: '+r.s+' · Stärken: '+esc((r.strong||[]).join(', ')||'–')+' · Entwicklungsbereich: '+esc((r.weak||[]).join(', ')||'–')+'. Momentaufnahme des damaligen Potenzials.</div>';
  else h+='<div class="hc-detail-note">Das Potenzial ist verborgen, bis dein Scout einen Bericht erstellt.</div>';
  if(order||waiting)h+='<div class="hc-detail-note">'+(waiting?'Bericht erscheint nach Abpfiff':'Noch '+order.left+' Ligaspieltag'+(order.left===1?'':'e'))+'</div>';
  else if(c&&!hcObDraft()&&!e)h+='<button class="pri hc-ob-action" onclick="hcObDlg('+esc(JSON.stringify(p.id))+')">Spieler scouten · '+eur(HC_OB_FEE)+'</button>';
  else if(!r&&c&&!hcObDraft())h+='<div class="hc-detail-note">'+esc(e)+'</div><button class="ghost hc-ob-action" onclick="closeD();go(\'mgr:observe\')">Zur Spielerbeobachtung</button>';
  return h+'</section>'
}
function hcObservationHTML(c,m){
  const lv=eLv(m,'sc'),reports=(m.obReports||[]).filter(r=>!r.visibleAt||r.visibleAt<=Date.now()),o=m.obOrder;
  let h=hcPageSignal('search','GEZIELTES SCOUTING','Spielerbeobachtung',[['Scout','Stufe '+lv],['Aufträge',hcObUsed(m)+' / '+HC_OB_LIMIT],['Berichte',reports.length]],'img/transfers/scouting.webp','Potenzial fremder Spieler aufdecken');
  h+='<section class="card"><b>So funktioniert die Beobachtung</b><p class="mut">150.000 € pro Auftrag · zwei Ligaspieltage · Stufe 1 grobe Einschätzung, Stufe 2 enger Bereich, Stufe 3 exakter Wert. Pro Saison sind drei Aufträge möglich. Ein Scout kann nur einen Auftrag gleichzeitig bearbeiten. Berichte sind Momentaufnahmen.</p><button class="pri" onclick="go(\'search\')">Spieler suchen</button>'+(lv<1?'<button onclick="go(\'mgr:ac\')">Scoutingabteilung</button>':'')+'</section>';
  if(o)h+='<section class="card hc-ob-panel"><b>Scout unterwegs: '+esc(o.name)+'</b><p>Noch '+o.left+' Ligaspieltag'+(o.left===1?'':'e')+'</p></section>';
  h+='<section class="clean-section"><h2>Deine Beobachtungsberichte</h2><div class="clean-list">'+(reports.length?reports.map(r=>'<button class="clean-row" onclick="showP('+esc(JSON.stringify(r.pid))+')"><span class="clean-row-copy"><b>'+esc(r.name)+'</b><small>Stufe '+r.level+' · S'+r.season+' / ST '+r.md+' · Potenzial '+(r.lo===r.hi?r.lo:r.lo+'–'+r.hi)+'</small></span>'+hcI('arrow')+'</button>').join(''):hcEmptyState('search','Noch keine Berichte','Öffne ein fremdes Spielerprofil, um einen Scout zu beauftragen.'))+'</div></section>';
  return h
}
