function berlinParts(ts){const p={};new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(ts)).forEach(x=>{p[x.type]=x.value});return p}
function berlinTs(y,mo,d,h,mi){const t=Date.UTC(y,mo-1,d,h,mi);let g=t;for(let k=0;k<2;k++){const p=berlinParts(g);g+=t-Date.UTC(+p.year,p.month-1,+p.day,+p.hour,+p.minute)}return g}
function nextKO(after){const b=berlinParts(after);let best=Infinity;for(let i=0;i<9;i++){const dt=new Date(Date.UTC(+b.year,b.month-1,+b.day+i)),dow=dt.getUTCDay();for(const[sd,h,mi]of SLOTS){if(sd!==dow)continue;const ts=berlinTs(dt.getUTCFullYear(),dt.getUTCMonth()+1,dt.getUTCDate(),h,mi);if(ts>after&&ts<best)best=ts}}return best}
const LIVE=180000,PRE=900000;let tickT=0;
const tm=t=>new Date(t).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}),cd=ms=>{const s=Math.max(0,Math.ceil(ms/1000));if(s>=3600)return cdh(ms);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function mstate(x,r){const now=Date.now(),ko=x.ko;if(!ko||now>=ko+LIVE)return{st:'fin',min:90,hg:r[2],ag:r[3]};if(now<ko)return{st:'pre',min:0,hg:0,ag:0};const min=Math.min(90,Math.max(1,Math.ceil((now-ko)/LIVE*90)));let hg=0,ag=0;(r[4]||[]).forEach(e=>{if(e[1]==='g'&&e[0]<=min){e[2]?ag++:hg++}});return{st:'live',min,hg,ag}}
const scoreTxt=(x,s)=>!s?'– : –':s.st==='pre'?tm(x.ko):s.st==='live'?`<span style="color:var(--bad)">●</span> ${s.hg} : ${s.ag} <span class="mut" style="font-weight:400">${s.min}'</span>`:`${s.hg} : ${s.ag}`;
function evLine(e,hn,an){const cl_=esc(e[2]?an:hn),p=nmId(e[3],e[4]);if(e[1]==='s')return`<b>🔄 Wechsel (${cl_}):</b> ${nmId(e[5],e[6])} kommt für ${p}`;if(e[1]==='g')return`<b>⚽ Tor für ${cl_}!</b> ${p}${e[7]?' <span class="mut">('+(e[7]==='f'?'Freistoß':e[7]==='c'?'Kopfball nach Ecke':'Elfmeter')+')</span>':''}${e[5]?` <span class="mut">Vorlage: ${nmId(e[5],e[6])}</span>`:''}`;if(e[1]==='y')return`🟨 Gelbe Karte für ${p} <span class="mut">(${cl_})</span>`;if(e[1]==='r')return`🟥 <b>Rote Karte</b> für ${p} <span class="mut">(${cl_})</span>`;if(e[1]==='i')return`🤕 Verletzung: ${p} <span class="mut">(${cl_})</span> muss raus`;return`🎯 Große Chance für ${p} <span class="mut">(${cl_})</span> – vergeben`}
function showM(key,h,a){
  const x=md[key]||FX[key];if(!x)return;const r=x.r.find(q=>q[0]===h&&q[1]===a);if(!r)return;
  const body=()=>{
    const s=mstate(x,r),hn=clubs[h].name,an=clubs[a].name,ev=r[4]||[],items=[];let hg=0,ag=0;
    ev.forEach(e=>{if(e[1]==='g'){e[2]?ag++:hg++}if(s.st==='fin'||(s.st==='live'&&e[0]<=s.min))items.push({m:e[0]+(e[1]==='g'?.1:0),h:`<span class="mut">${e[0]}'</span> ${evLine(e,hn,an)}${e[1]==='g'?` <b>${hg}:${ag}</b>`:''}`})});
    if(s.st!=='pre')items.push({m:0,h:`<span class="mut">0'</span> Anpfiff`});
    if(s.st==='fin'||s.min>=45)items.push({m:45.5,h:`<span class="mut">45'</span> Halbzeit`});
    if(s.st==='fin')items.push({m:91,h:`<span class="mut">90'</span> <b>Abpfiff</b>`});
    items.sort((p,q)=>q.m-p.m);
    const status=s.st==='pre'?`Anpfiff um ${tm(x.ko)} · in ${cd(x.ko-Date.now())}`:s.st==='live'?`<span style="color:var(--bad)">●</span> <b>LIVE ${s.min}'</b>`:'Beendet';
    return`<div class="row" style="justify-content:space-between"><span class="mut">${typeof x.md==='number'?'Spieltag '+x.md:esc(x.md)}${typeof r[6]==='string'&&WXN[r[6]]?' · '+wxTxt(r[6]):''}</span><button onclick="closeD()">✕</button></div><div style="display:grid;grid-template-columns:1fr auto 1fr;align-items:center;text-align:center;gap:8px;margin:10px 0 4px"><div style="font-weight:600">${cn(h)}</div><div style="font-size:30px;font-weight:800">${s.st==='pre'?'– : –':s.hg+' : '+s.ag}</div><div style="font-weight:600">${cn(a)}</div></div><div style="text-align:center;margin-bottom:8px">${status}</div>${items.map(i=>`<div style="padding:6px 0;border-top:1px solid var(--line)">${i.h}</div>`).join('')}${s.st==='fin'?notesHTML(r,h,a):''}${!r[4]?'<div class="mut" style="margin-top:8px">Für dieses Spiel gibt es keinen detaillierten Bericht.</div>':''}`};
  dlg(`<div id="mb">${body()}</div>`);
  if(mstate(x,r).st!=='fin')tickT=setInterval(()=>{const e=document.getElementById('mb');if(!e){clearInterval(tickT);return}e.innerHTML=body();if(mstate(x,r).st==='fin')clearInterval(tickT)},1000);
}
const NR=16,DRAFT_H=6,DRAFT_MS=DRAFT_H*3600000,MIND={GK:2,DEF:4,MID:4,FWD:2},MAXD={GK:3,DEF:7,MID:7,FWD:5},POSO={GK:0,DEF:1,MID:2,FWD:3};
const cdh=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/3600)+':'+String(Math.floor(s%3600/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const setH=(s,x)=>{const e=$(s);if(e&&e.innerHTML!==x)e.innerHTML=x};
function toast(t){let e=document.getElementById('toast');if(!e){e=document.createElement('div');e.id='toast';e.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(86px + env(safe-area-inset-bottom,0px));background:var(--txt);color:var(--bg);padding:12px 14px;border-radius:10px;z-index:100;text-align:center;font-weight:600';document.body.appendChild(e)}e.textContent=t;e.style.display='block';clearTimeout(e._t);e._t=setTimeout(()=>{e.style.display='none'},4500)}
const MINF={GK:1,DEF:0,MID:0,FWD:0};
function allowedPos(pl,pos){const cnt={GK:0,DEF:0,MID:0,FWD:0};pl.forEach(p=>cnt[p.p]++);if(pl.length>=NR)return false;cnt[pos]++;let need=0;for(const k in MINF)need+=Math.max(0,MINF[k]-cnt[k]);return need<=NR-pl.length-1}
