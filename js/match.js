function berlinParts(ts){const p={};new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ts)).forEach(x=>{p[x.type]=x.value});return p}
function berlinTs(y,mo,d,h,mi){const t=Date.UTC(y,mo-1,d,h,mi);let g=t;for(let k=0;k<2;k++){const p=berlinParts(g);g+=t-Date.UTC(+p.year,p.month-1,+p.day,+p.hour,+p.minute)}return g}
function nextKO(after){const b=berlinParts(after);let best=Infinity;for(let i=0;i<9;i++){const dt=new Date(Date.UTC(+b.year,b.month-1,+b.day+i)),dow=dt.getUTCDay();for(const[sd,h,mi]of SLOTS){if(sd!==dow)continue;const ts=berlinTs(dt.getUTCFullYear(),dt.getUTCMonth()+1,dt.getUTCDate(),h,mi);if(ts>after&&ts<best)best=ts}}return best}
const LIVE=180000,PRE_MINUTES=10,PRE=PRE_MINUTES*60000;let tickT=0;
const tm=t=>new Date(t).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}),cd=ms=>{const s=Math.max(0,Math.ceil(ms/1000));if(s>=3600)return cdh(ms);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function mstate(x,r){const now=Date.now(),ko=x.ko;if(!ko||now>=ko+LIVE)return{st:'fin',min:90,hg:r[2],ag:r[3]};if(now<ko)return{st:'pre',min:0,hg:0,ag:0};const min=Math.min(90,Math.max(1,Math.ceil((now-ko)/LIVE*90)));let hg=0,ag=0;(r[4]||[]).forEach(e=>{if(e[1]==='g'&&e[0]<=min){e[2]?ag++:hg++}});return{st:'live',min,hg,ag}}
const scoreTxt=(x,s)=>!s?'– : –':s.st==='pre'?tm(x.ko):s.st==='live'?`<span style="color:var(--bad)">●</span> ${s.hg} : ${s.ag} <span class="mut" style="font-weight:400">${s.min}'</span>`:`${s.hg} : ${s.ag}`;
function evLine0(e,hn,an){const cl_=esc(e[2]?an:hn),p=nmId(e[3],e[4]);if(e[1]==='s')return`<b>🔄 Wechsel (${cl_}):</b> ${nmId(e[5],e[6])} kommt für ${p}`;if(e[1]==='g')return`<b>⚽ Tor für ${cl_}!</b> ${p}${e[7]?' <span class="mut">('+(e[7]==='f'?'Freistoß':e[7]==='c'?'Kopfball nach Ecke':'Elfmeter')+')</span>':''}${e[5]?` <span class="mut">Vorlage: ${nmId(e[5],e[6])}</span>`:''}`;if(e[1]==='y')return`🟨 Gelbe Karte für ${p} <span class="mut">(${cl_})</span>`;if(e[1]==='r')return`🟥 <b>${e[7]==='GR'?'Gelb-Rote Karte (zweite Gelbe)':'Rote Karte'}</b> für ${p} <span class="mut">(${cl_})</span>`;if(e[1]==='i')return`🤕 Verletzung: ${p} <span class="mut">(${cl_})</span> muss raus`;return`🎯 Große Chance für ${p} <span class="mut">(${cl_})</span> – vergeben`}
function evLine(e,hn,an){return`<span class="${e[2]?'ea':'eh'}">${evLine0(e,hn,an)}</span>`}
const rpBar=(l,x,y,f)=>{f=f||(v=>v);return`<div style="margin:9px 0"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="width:56px">${f(x)}</b><span class="mut" style="font-size:13px">${l}</span><b style="width:56px;text-align:right">${f(y)}</b></div><div style="display:flex;gap:4px;margin-top:3px"><div style="flex:${Math.max(x,.01)};height:6px;border-radius:3px;background:var(--hc)"></div><div style="flex:${Math.max(y,.01)};height:6px;border-radius:3px;background:var(--ac)"></div></div></div>`};

function reportHTML(r,h,a){const m=r[7];if(!m)return'';const H=m.h,A=m.a,pct=(c,n)=>n?Math.round(c/n*100):0;
  const rows=[['Ballbesitz',H.po,A.po,v=>v+' %'],['Torschüsse',H.sh,A.sh],['aufs Tor',H.so,A.so],['Torchancen (xG)',H.xg,A.xg,v=>v.toFixed(2)],['Pässe',H.pa,A.pa],['Passquote',pct(H.pc,H.pa),pct(A.pc,A.pa),v=>v+' %'],['Zweikämpfe',H.tk,A.tk],['Dribblings gewonnen',H.dw,A.dw],['Flanken',H.cr,A.cr],['Ecken',H.co,A.co],['Fouls',H.fo,A.fo],['Abseits',H.off,A.off],['Gelbe Karten',H.y,A.y],['Rote Karten',H.r,A.r]];
  const side=(id,k)=>{const c=clubs[id],L=Object.entries(m.p||{}).map(([pid,v])=>{const q=c&&c.players.find(z=>z.id===pid);return q?{q,v}:null}).filter(x=>x).sort((x,y)=>y.v[0]-x.v[0]).slice(0,6);
    return`<div style="margin-top:8px"><b>${cn(id)}</b>${L.map(({q,v})=>`<div class="rpl"><div class="n">${nmId(q.id,q.n)}</div><div class="s">${v[0]} Pässe (${pct(v[1],v[0])} %)${v[2]?' · '+v[2]+' Schüsse':''}${v[6]?' · Zweikämpfe '+v[7]+'/'+v[6]:''}${v[11]?' · '+v[11]+' Paraden':''}</div></div>`).join('')}</div>`};
  return`<div style="margin-top:14px;padding-top:6px;border-top:1px solid var(--line)"><b>Spielbericht</b>${rows.map(x=>rpBar(x[0],x[1],x[2],x[3])).join('')}<div style="margin-top:10px"><b>Passstärkste Spieler</b>${side(h)}${side(a)}</div></div>`}
/* Broadcast presentation derives solely from the already published minutes.
   Stable chronology also handles old logs whose events were not pre-sorted. */
function hcTickerVisibleEvents(r,s){
  if(s.st==='pre')return [];
  let hg=0,ag=0;
  return (Array.isArray(r[4])?r[4]:[]).map((e,i)=>({e,i})).filter(x=>Array.isArray(x.e)&&Number.isFinite(+x.e[0])&&(s.st==='fin'||+x.e[0]<=s.min)).sort((x,y)=>+x.e[0]-+y.e[0]||x.i-y.i).map(({e,i})=>{
    if(e[1]==='g'){e[2]?ag++:hg++}
    return {e,i,sc:hg+':'+ag};
  });
}
const hcTickerSetHTML=(selector,html)=>{const e=$(selector);if(e&&e._hcTickerHTML!==html){e.innerHTML=html;e._hcTickerHTML=html}};
const hcTickerPlayer=(id,name)=>id&&name?`<button class="hc-tick-player" type="button" onclick="showP(${esc(JSON.stringify(id))})">${esc(name)}</button>`:esc(name||'Unbekannter Spieler');
const hcTickerIcons={
  g:'<circle cx="12" cy="12" r="9"/><path d="m9 8 6 0 2 5-5 4-5-4zM9 8l-3-3m9 3 3-3m-1 8 4 2m-14-2-4 2m9 2v4"/>',
  y:'<rect x="7" y="3" width="10" height="18" rx="1" fill="currentColor" stroke="none"/>',
  r:'<rect x="7" y="3" width="10" height="18" rx="1" fill="currentColor" stroke="none"/>',
  s:'<path d="M3 7h17l-4-4M21 17H4l4 4"/>',
  i:'<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  m:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3"/>',
  note:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
};
const hcTickerIcon=type=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${hcTickerIcons[type]||hcTickerIcons.note}</svg>`;
function hcTickerEventRow(f,r,{listing=false,key='',latest=false}={}){
  const e=f.e,type=Object.hasOwn(hcTickerIcons,e[1])?e[1]:'note',id=r[e[2]?1:0],name=clubs[id]?.name||id,
    player=hcTickerPlayer(e[3],e[4]),side=e[2]?'Gast':'Heim',
    goalType=e[7]==='f'?'Freistoß':e[7]==='c'?'Kopfball nach Ecke':e[7]==='p'?'Elfmeter':'';
  const title=type==='g'?'Tor für '+name:type==='y'?'Gelbe Karte':type==='r'?(e[7]==='GR'?'Gelb-Rote Karte':'Rote Karte'):type==='s'?'Wechsel':type==='i'?'Verletzung':type==='m'?'Große Chance':'Spielereignis';
  const desc=type==='s'?`${hcTickerPlayer(e[5],e[6])} kommt für ${player}`:type==='g'?`${player}${goalType?' · '+goalType:''}${e[5]&&e[6]?`<small>Vorlage: ${hcTickerPlayer(e[5],e[6])}</small>`:''}`:type==='m'?`${player} – vergeben`:type==='i'?`${player} muss raus`:player;
  const pair=listing?`<button class="hc-tick-open" type="button" onclick="showM(${esc(JSON.stringify(key))},${esc(JSON.stringify(r[0]))},${esc(JSON.stringify(r[1]))})" aria-label="Spielbericht: ${esc(clubs[r[0]]?.name||r[0])} gegen ${esc(clubs[r[1]]?.name||r[1])}"><span>${esc(clubs[r[0]]?.name||r[0])} – ${esc(clubs[r[1]]?.name||r[1])}</span>${hcI('arrow')}</button>`:'';
  return `<article class="hc-tick-event hc-tick-type-${type}${latest?' hc-tick-new':''}" data-tick-minute="${+e[0]}" data-tick-type="${type}" data-tick-side="${e[2]?'away':'home'}">
    <div class="hc-tick-rail"><b class="hc-tick-minute">${+e[0]}'</b><span class="hc-tick-mark">${hcTickerIcon(type)}</span></div>
    <div class="hc-tick-event-copy"><div class="hc-tick-club">${crest(id,17)}<span>${esc(name)}</span>${listing?'':`<span class="hc-tick-side">${side}</span>`}</div><div class="hc-tick-event-title"><strong>${esc(title)}</strong>${type==='g'?`<b class="hc-tick-goal-score" aria-label="Spielstand nach Tor">${esc(f.sc)}</b>`:''}</div><div class="hc-tick-description">${desc}</div>${pair}</div></article>`;
}
const hcTickerMilestone=(minute,title,subtitle='')=>`<div class="hc-tick-milestone"><b>${minute}'</b><span>${hcTickerIcon('note')}</span><div><strong>${title}</strong>${subtitle?`<small>${subtitle}</small>`:''}</div></div>`;
function hcTickerProgress(s){
  const progress=s.st==='fin'?100:s.st==='pre'?0:cl(+s.min/90*100,0,100);
  return `<div class="hc-tick-progress" aria-label="Spielzeit" role="progressbar" aria-valuemin="0" aria-valuemax="90" aria-valuenow="${s.min}"><div class="hc-tick-track"><i style="width:${progress}%"></i><span class="hc-tick-half"></span></div><div class="hc-tick-scale"><span>0'</span><span>45'</span><span>90'</span></div></div>`;
}
function showM(key,h,a){
  const x=md[key]||FX[key];if(!x)return;const r=x.r.find(q=>q[0]===h&&q[1]===a);if(!r)return;
  const content=()=>{
    const s=mstate(x,r),visible=hcTickerVisibleEvents(r,s),items=visible.map((f,i)=>({m:+f.e[0],i,h:hcTickerEventRow(f,r,{latest:s.st==='live'&&i===visible.length-1})}));
    if(s.st!=='pre')items.unshift({m:0,h:hcTickerMilestone(0,'Anpfiff','Das Spiel hat begonnen.')});
    if(s.st==='fin'||s.min>=45){const half=visible.filter(f=>+f.e[0]<=45).at(-1)?.sc||'0:0',complete=s.st==='live'||visible.filter(f=>f.e[1]==='g'&&!f.e[2]).length===s.hg&&visible.filter(f=>f.e[1]==='g'&&f.e[2]).length===s.ag;items.push({m:45.5,h:hcTickerMilestone(45,'Halbzeit',complete?'Spielstand: '+half:'')})}
    if(s.st==='fin')items.push({m:Infinity,h:hcTickerMilestone(90,'Abpfiff','Endstand: '+s.hg+':'+s.ag)});
    items.sort((p,q)=>q.m-p.m||(q.i??0)-(p.i??0));
    const gs=side=>{const scorers=new Map();visible.filter(f=>f.e[1]==='g'&&!!f.e[2]===side).forEach(({e})=>{const g=scorers.get(e[3])||{n:e[4],id:e[3],t:[]};g.t.push(e[0]+"'"+(e[7]==='p'?' (E)':''));scorers.set(e[3],g)});return [...scorers.values()].map(g=>`<div>${hcTickerPlayer(g.id,g.n)} <span>${g.t.join(', ')}</span></div>`).join('')};
    const status=s.st==='pre'?`Anpfiff ${tm(x.ko)} · in ${cd(x.ko-Date.now())}`:s.st==='live'?`<i class="hc-tick-live-dot"></i> LIVE ${s.min}'`:'Beendet';
    const team=(id,side)=>`<div class="hc-report-team"><span class="hc-tick-team-side">${side?'GAST':'HEIM'}</span><button onclick="showC('${id}')" aria-label="Vereinsdetails: ${esc(clubs[id].name)}">${crest(id,48)}<b>${esc(clubs[id].name)}</b></button></div>`;
    const home=gs(false),away=gs(true),attendance=s.st!=='pre'&&x.at?.[h]?`<div class="hc-tick-attendance">${hcI('people')} ${x.at[h].toLocaleString('de-DE')} Zuschauer</div>`:'';
    const pen=s.st==='fin'&&(x.pen||(Array.isArray(r[6])&&r[6].length===2?r[6]:null)),winner=s.st==='fin'&&(x.w||(pen&&pen[0]!==pen[1]?(pen[0]>pen[1]?h:a):null));
    const score=`<section class="hc-report-score hc-tick-scoreboard" data-tick-state="${s.st}"><span class="hc-report-status ${s.st}">${status}</span><div class="hc-report-sides">${team(h,false)}<div class="hc-report-result"><strong data-tick-score>${s.st==='pre'?'– : –':s.hg+' : '+s.ag}</strong></div>${team(a,true)}</div>${home||away?`<div class="hc-tick-scorers"><div>${home}</div><div>${away}</div></div>`:''}${hcTickerProgress(s)}${attendance}${winner?`<div class="hc-report-winner">${hcI('trophy')} Sieger: ${cn(winner)}${pen?' · '+pen.join(':')+' i. E.':''}</div>`:''}${(()=>{const t=h2hTxt(h,a,key);return t?`<div class="hc-report-h2h">Bisher ${t} (aus Sicht von ${esc(clubs[h].name)})</div>`:''})()}</section>`;
    const timeline=`<section class="hc-report-events hc-tick-timeline"><div class="hc-report-event-head"><b>${hcI('live')} Spielverlauf</b><span>${visible.length} Ereignis${visible.length===1?'':'se'} · Neueste zuerst</span></div>${items.length?items.map(i=>i.h).join(''):hcEmptyState('clock','Anpfiff steht bevor','Hier erscheint der Spielverlauf.')}</section>`;
    const report=(s.st==='fin'?reportHTML(r,h,a)+notesHTML(r,h,a):'')+(!r[4]&&s.st==='fin'?'<div class="mut" style="margin-top:8px">Für dieses Spiel gibt es keinen detaillierten Bericht.</div>':'');
    return {s,score,timeline,report};
  };
  const venue=stadPic(h,160).replace('loading="lazy"','loading="eager"'),body=content();
  const resume=()=>{clearInterval(tickT);const update=()=>{const e=document.getElementById('mb');if(!e){clearInterval(tickT);return}const v=content();hcTickerSetHTML('#mb-score',v.score);hcTickerSetHTML('#mb-events',v.timeline);hcTickerSetHTML('#mb-report',v.report);if(v.s.st==='fin')clearInterval(tickT)};update();if(mstate(x,r).st!=='fin')tickT=setInterval(update,1000)};
  DK='matchReport';DKID=key+':'+h+':'+a;DKRESUME=resume;dlg(`<div class="hc-detail-title"><span class="hc-report-title-icon">${hcI('live')}</span><div><small>SPIELBERICHT & TICKER</small><b>${typeof x.md==='number'?'Spieltag '+x.md:esc(x.md)}${typeof r[6]==='string'&&WXN[r[6]]?' · '+wxTxt(r[6]):''}</b></div><button class="hc-brief-close" aria-label="Spielbericht schließen" onclick="backD()">✕</button></div>${venue?`<div class="hc-report-venue hc-tick-venue">${venue}<span>${hcI('stadium')} ${esc(stName(MGD(clubs[h]),clubs[h]))}</span></div>`:''}<div id="mb"><div id="mb-score">${body.score}</div><div id="mb-events">${body.timeline}</div><div id="mb-report">${body.report}</div></div>`);
  resume();
}
const NR=16,DRAFT_H=6,DRAFT_MS=DRAFT_H*3600000,MIND={GK:2,DEF:4,MID:4,FWD:2},MAXD={GK:3,DEF:7,MID:7,FWD:5},POSO={GK:0,DEF:1,MID:2,FWD:3};
const cds=ms=>{const s=Math.max(0,Math.ceil(ms/1000)),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),mi=Math.floor(s%3600/60);return d>0?'in '+d+(d===1?' Tag, ':' Tagen, ')+h+' Std.':h>0?'in '+h+' Std., '+mi+' Min.':'in '+mi+' Min.'};
const cdsm=ms=>{const s=Math.max(0,Math.ceil(ms/1000)),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),mi=Math.floor(s%3600/60);return d>0?d+(d===1?' Tag':' Tage'):h>0?h+' Std.':mi+' Min.'};
const cdh=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/3600)+':'+String(Math.floor(s%3600/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const setH=(s,x)=>{const e=$(s);if(e&&e.innerHTML!==x)e.innerHTML=x};
function toast(t){let e=document.getElementById('toast');if(!e){e=document.createElement('div');e.id='toast';e.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(86px + env(safe-area-inset-bottom,0px));background:var(--txt);color:var(--bg);padding:12px 14px;border-radius:10px;z-index:100;text-align:center;font-weight:600';document.body.appendChild(e)}e.textContent=t;e.style.display='block';clearTimeout(e._t);e._t=setTimeout(()=>{e.style.display='none'},4500)}
const MINF={GK:1,DEF:0,MID:0,FWD:0};
function allowedPos(pl,pos){const cnt={GK:0,DEF:0,MID:0,FWD:0};pl.forEach(p=>cnt[p.p]++);if(pl.length>=NR)return false;cnt[pos]++;let need=0;for(const k in MINF)need+=Math.max(0,MINF[k]-cnt[k]);return need<=NR-pl.length-1}
