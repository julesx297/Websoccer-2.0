/* Tausch und Leihe zwischen Managern */
const offTxt=o=>{const sw=o.sw?`⇄ ${esc(o.swn||'Spieler')}`:'';return o.ty==='loan'?`Leihe bis Saisonende · ${eur(o.amt)}`:o.sw?`${sw}${o.amt>0?' + '+eur(o.amt):''}`:eur(o.amt)};
const tradeHTML=(p,club)=>{
  const c=mine();if(!c||!club||club.id===c.id||p.ln)return'';
  const own=c.players.filter(x=>!x.ln).sort((a,b)=>b.s-a.s).map(x=>`<option value="${x.id}">${esc(x.n)} · ${PX(x)} · ${x.s}</option>`).join('');
  return`<div class="mut" style="margin:14px 0 6px">Tausch</div><select id="tw" style="width:100%;margin-bottom:6px">${own}</select><div class="row"><input id="twa" type="number" inputmode="numeric" placeholder="Draufzahlung (optional)" style="flex:1;margin:0"><button onclick="sendTrade('${p.id}','${club.id}','swap')">Tausch anbieten</button></div>`
  +`<div class="mut" style="margin:14px 0 6px">Leihe bis Saisonende</div><div class="row"><input id="lna" type="number" inputmode="numeric" placeholder="Leihgebühr" value="${Math.round(p.v*.1/1000)*1000}" style="flex:1;margin:0"><button onclick="sendTrade('${p.id}','${club.id}','loan')">Leihe anfragen</button></div>`};
const sendTrade=(pid,to,ty)=>guard(async()=>{
  const c=mine(),f=findP(pid);if(!c||!f||!f.club||f.club.id===c.id)throw new Error('Spieler nicht verfügbar');
  if(offers.some(o=>o.from===c.id&&o.pid===pid&&o.st==='open'))throw new Error('Du hast schon ein offenes Angebot für diesen Spieler');
  const o={from:c.id,fn:c.name,to,pid,pn:f.p.n,st:'open',ts:Date.now(),ty};
  if(ty==='swap'){const sid=$('#tw').value,sp=c.players.find(x=>x.id===sid);if(!sp)throw new Error('Bitte einen Tauschspieler wählen');o.sw=sid;o.swn=sp.n;o.amt=Math.max(0,Math.round(Number($('#twa').value)||0))}
  else{o.amt=Math.max(0,Math.round(Number($('#lna').value)||0));if((f.p.ct??3)<=1)throw new Error('Der Vertrag läuft zum Saisonende aus, der Spieler kann nicht verliehen werden');if(c.players.length>=24)throw new Error('Dein Kader ist voll (max. 24)')}
  if(o.amt>c.budget)throw new Error('Nicht genug Budget');
  if(!f.club.owner){o.cp=1;o.due=cpDue()}await db.collection('offers').add(o);closeD();toast(f.club.owner?'Anfrage gesendet. Der Manager sieht sie im Tab Angebote.':'Anfrage gesendet. Der Verein antwortet in 1 bis 6 Stunden.')});
async function loanReturn(){
  if(!S||!clubs||!Object.values(clubs).some(c=>(c.players||[]).some(p=>p.ln&&p.ln.until<S.season)))return;
  const lk=await db.doc('game/lock').acquire({holder:me,ttlMs:60000});if(!lk.acquired)return;
  const cs={};for(const id of IDS)cs[id]=cp((await db.doc('clubs/'+id).get()).data());const ch=new Set();
  IDS.forEach(id=>{cs[id].players.filter(p=>p.ln&&p.ln.until<S.season).forEach(p=>{const to=cs[p.ln.from];if(!to)return;cs[id].players=cs[id].players.filter(x=>x.id!==p.id);const q=Object.assign({},p);delete q.ln;to.players.push(q);ch.add(id);ch.add(p.ln.from);[id,p.ln.from].forEach(k=>{if(cs[k].owner){const mm=MGD(cs[k]);mm.news.unshift(k===id?p.n+' ist von der Leihe zurückgekehrt zu '+cs[p.ln.from].name+'.':p.n+' ist von der Leihe zurück.');mm.news=mm.news.slice(0,8);cs[k].mg=mm}})})});
  for(const id of ch)await db.doc('clubs/'+id).update({players:cs[id].players,mg:cs[id].mg||null})}

/* Taktik: Kapitän und Elfmeterschütze */
const tacSet=(k,v)=>guard(async()=>{await db.doc('clubs/'+mine().id).update({[k]:v})});
const tacHTML=c=>{
  if(!c.owner)return'';
  const ps=c.players.slice().sort((a,b)=>b.s-a.s),opt=(id,none)=>`<option value="">${none}</option>`+ps.map(p=>`<option value="${p.id}" ${p.id===id?'selected':''}>${esc(p.n)} · ${PX(p)} · ${p.s}</option>`).join('');
  return acc('tac','Kapitän und Schützen',`<div class="mut" style="margin:0 0 8px">Der Kapitän gibt der Mannschaft je nach Mentalität einen kleinen Bonus (nur wenn er spielt). Ohne Auswahl schießt der beste Schütze bzw. der technisch stärkste Spieler auf dem Platz.</div><div class="mut">Kapitän</div><select style="width:100%;margin:4px 0 8px" onchange="tacSet('cap',this.value)">${opt(c.cap,'automatisch')}</select><div class="mut">Elfmeterschütze</div><select style="width:100%;margin:4px 0 8px" onchange="tacSet('pk',this.value)">${opt(c.pk,'automatisch')}</select><div class="mut">Freistoßschütze</div><select style="width:100%;margin:4px 0 8px" onchange="tacSet('fk',this.value)">${opt(c.fk,'automatisch')}</select><div class="mut">Eckenschütze (Pass und Technik zählen)</div><select style="width:100%;margin:4px 0 0" onchange="tacSet('ck',this.value)">${opt(c.ck,'automatisch')}</select>`)+spHTML(c)};

/* Newsfeed und Archiv */
let FEED=[],FEEDALL=[],ARC=[];
const feed=(t,ty,ts)=>{try{return db.collection('feed').add({ts:ts||Date.now(),t,ty:ty||'x'}).catch(()=>{})}catch(e){}};
function feedDay(st,res,cs){
  try{const FT=st.nextSim+LIVE;const cn_=id=>(cs[id]||clubs[id]||{}).name||id;
    try{const ln=res.map(r=>cn_(r[0])+' '+r[2]+':'+r[3]+' '+cn_(r[1])).join(' · ');db.collection('chat').add({name:'📰 Liga-Ticker',text:('Spieltag '+st.md+': '+ln).slice(0,300),ts:FT,uid:'sys'}).catch(()=>{})}catch(e){}
    res.forEach(r=>{const[h,a,hg,ag,ev]=r;if(((cs[h]||clubs[h]||{}).rv===a)||((cs[a]||clubs[a]||{}).rv===h))feed(`🔥 Derby ${cn_(h)} gegen ${cn_(a)}: ${hg}:${ag}.`,'m',FT);if(Math.abs(hg-ag)>=4)feed(`Spieltag ${st.md}: ${cn_(hg>ag?h:a)} schlägt ${cn_(hg>ag?a:h)} mit ${Math.max(hg,ag)}:${Math.min(hg,ag)}.`,'m',FT);
      const g={};(ev||[]).forEach(e=>{if(e[1]==='g'){const k=e[3]+'|'+e[2];g[k]=(g[k]||0)+1}});
      Object.entries(g).forEach(([k,n])=>{if(n>=3){const e=(ev||[]).find(x=>x[1]==='g'&&x[3]===k.split('|')[0]);feed(`⚽ ${n==3?'Hattrick':n+' Tore'} von ${e[4]} (${cn_(e[2]?a:h)}) am Spieltag ${st.md}.`,'h',FT)}});
      (ev||[]).filter(e=>e[1]==='r').forEach(e=>feed(`🟥 Platzverweis für ${e[4]} (${cn_(e[2]?a:h)}) am Spieltag ${st.md}.`,'r',FT))});
    try{const days=Object.values(md||{}).filter(x=>x.season===st.season&&x.md<st.md).sort((x,y)=>x.md-y.md).map(x=>x.r||[]);days.push(res);
      const run=(id,pr)=>{let n=0;for(let i=days.length-1;i>=0;i--){const r=days[i].find(q=>q[0]===id||q[1]===id);if(!r||!pr(r[0]===id?r[2]:r[3],r[0]===id?r[3]:r[2]))break;n++}return n};
      const ids=new Set(),out=[];res.forEach(r=>{ids.add(r[0]);ids.add(r[1])});
      ids.forEach(id=>{const w=run(id,(f,g)=>f>g),l=run(id,(f,g)=>f<=g);
        if(w===4||w===6||w===8)out.push(`🔥 ${cn_(id)} gewinnt zum ${w}. Mal in Folge.`);
        if(l===5||l===7)out.push(`⚠️ Krise bei ${cn_(id)}: ${l} Spiele ohne Sieg.`)});
      out.slice(0,4).forEach(t=>feed(t,'m',FT))}catch(e){}
    try{const g=hlData({r:res},res.map(r=>[r[0],r[1]])).G[0];if(g)feed(`Tor des Spieltags am Spieltag ${st.md}: ${g.n} (${cn_(g.c)}), ${g.min}', ${hlDesc(g)}, Stand ${g.sc}.`,'h',FT)}catch(e){}
  }catch(e){}}
const feedHTML=()=>{
  const fmt=t=>new Date(t).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  let h=paperHTML(12,true)+(FEED.length>12?`<div class="card"><b>Ältere Meldungen</b>`+FEED.slice(12,50).map(f=>`<div style="padding:7px 0;border-top:1px solid var(--line)"><div class="mut" style="font-size:11px">${fmt(f.ts)}</div>${esc(f.t)}</div>`).join('')+`</div>`:'');
  if(ARC.length)h+=`<div class="card"><b>🏛 Saisonarchiv</b>`+ARC.slice().sort((a,b)=>b.season-a.season).map(a=>`<div style="padding:10px 0;border-top:1px solid var(--line)"><b>Saison ${a.season}</b><div class="mut" style="margin-top:4px">Meister: <b style="color:var(--txt)">${esc((a.tab.find(x=>x.pos===1)||{}).n||'–')}</b>${a.cup?` · Pokalsieger: <b style="color:var(--txt)">${esc((clubs[a.cup]||{}).name||a.cup)}</b>`:''}</div><div class="mut" style="margin-top:4px">Endstand: ${a.tab.slice().sort((x,y)=>x.pos-y.pos).slice(0,5).map(x=>x.pos+'. '+esc(x.n)).join(' · ')}</div>${a.gl&&a.gl.length?`<div class="mut" style="margin-top:4px">Torjäger: ${a.gl.slice(0,3).map(x=>esc(x.n)+' ('+esc(x.c)+', '+x.v+')').join(' · ')}</div>`:''}${a.as&&a.as.length?`<div class="mut" style="margin-top:4px">Vorlagen: ${a.as.slice(0,3).map(x=>esc(x.n)+' ('+x.v+')').join(' · ')}</div>`:''}${recapHTML(a)}</div>`).join('')+`</div>`;
  return h+hofHTML()};
const tfTxt=o=>o.ty==='loan'?`🔁 ${o.pn} wird von ${(clubs[o.to]||{}).name} an ${o.fn} verliehen (${eur(o.amt)}).`:o.sw?`🔁 Tausch: ${o.pn} zu ${o.fn}, ${o.swn} zu ${(clubs[o.to]||{}).name}${o.amt>0?' (+'+eur(o.amt)+')':''}.`:`💸 ${o.pn} wechselt von ${o.to==='pool'?'vereinslos':(clubs[o.to]||{}).name} zu ${o.fn} für ${eur(o.amt)}.`;

/* Wechselplan (bis zu 3 geplante Wechsel mit Minute) */
const spSet=(i,k,v)=>guard(async()=>{const c=mine(),sp=(c.sp||[]).map(x=>Object.assign({},x));while(sp.length<=i)sp.push({o:'',i:'',m:60});sp[i][k]=k==='m'?+v:v;await db.doc('clubs/'+c.id).update({sp:sp.filter(x=>x.o||x.i||x.m).slice(0,3).length?sp.slice(0,3):[]})});
const spHTML=c=>{
  if(!c.owner)return'';
  const L=effLineup(c).filter(x=>x.p).map(x=>x.p),B=(c.bench||[]).map(id=>c.players.find(p=>p.id===id)).filter(Boolean),sp=c.sp||[];
  const so=(arr,cur)=>`<option value="">–</option>`+arr.map(p=>`<option value="${p.id}" ${p.id===cur?'selected':''}>${esc(p.n)} · ${PX(p)}</option>`).join(''),MIN_=[46,55,60,65,70,75,80,85];
  return acc('wp','Wechselplan',`<div class="mut" style="margin:0 0 8px">Bis zu 3 Wechsel, die zur gewählten Minute passieren (sofern der Spieler fit und die Bank besetzt ist). Das Spiel wird vor dem Anpfiff berechnet, ändern kannst du den Plan also bis 15 Minuten davor. Verletzungen lösen weiterhin automatisch Wechsel aus.</div>`+[0,1,2].map(i=>{const s=sp[i]||{};return`<div style="padding:6px 0;border-top:1px solid var(--line)"><div class="row" style="gap:6px;flex-wrap:nowrap"><select style="flex:1;min-width:0" onchange="spSet(${i},'o',this.value)">${so(L,s.o)}</select><span>→</span><select style="flex:1;min-width:0" onchange="spSet(${i},'i',this.value)">${so(B,s.i)}</select></div><div class="row" style="margin-top:6px;align-items:center"><span class="mut">Minute</span><select onchange="spSet(${i},'m',this.value)">${MIN_.map(m=>`<option ${m===(s.m||60)?'selected':''}>${m}</option>`).join('')}</select></div></div>`}).join(''))};

/* Saisonrückblick: Zusammenfassung pro archivierter Saison, zum Teilen als Text */
function recapLines(a){const T=(a.tab||[]).slice().sort((x,y)=>x.pos-y.pos),L=[],ch=T[0],has=T.some(x=>x.gf!==undefined),me_=mine();
  if(ch)L.push(['🏆 Meister',ch.n+(has?' ('+ch.pts+' Punkte)':'')]);
  if(a.cup)L.push(['🏅 Pokalsieger',(clubs[a.cup]||{}).name||a.cup]);
  if(a.gl&&a.gl[0])L.push(['⚽ Torschützenkönig',a.gl[0].n+' ('+a.gl[0].c+', '+a.gl[0].v+' Tore)']);
  if(a.as&&a.as[0])L.push(['🎯 Vorlagenkönig',a.as[0].n+' ('+a.as[0].c+', '+a.as[0].v+')']);
  if(has){const at=T.slice().sort((x,y)=>y.gf-x.gf)[0],de=T.slice().sort((x,y)=>x.ga-y.ga)[0],lt=T[T.length-1];L.push(['🔥 Bester Angriff',at.n+' ('+at.gf+' Tore)']);L.push(['🧱 Beste Abwehr',de.n+' ('+de.ga+' Gegentore)']);if(lt&&lt!==ch)L.push(['📉 Schlusslicht',lt.n+' ('+lt.pts+' Punkte)'])}
  if(a.mv)L.push(['💎 Wertvollster Spieler',a.mv.n+' ('+a.mv.c+', '+eur(a.mv.v)+')']);
  const my=me_&&T.find(x=>x.id===me_.id);if(my)L.push(['👤 Dein Verein','Platz '+my.pos+(has?' mit '+my.pts+' Punkten, '+my.gf+':'+my.ga+' Tore':'')]);
  return L}
const recapHTML=a=>{const L=recapLines(a);return L.length?`<details style="margin-top:6px"><summary style="cursor:pointer;color:var(--acc)">Saisonrückblick</summary><div style="margin-top:6px">${L.map(([k,v])=>`<div class="match" style="display:flex;justify-content:space-between;gap:8px"><span>${k}</span><span style="text-align:right">${esc(v)}</span></div>`).join('')}<div style="margin-top:8px"><button onclick="recapShare(${a.season})">Teilen</button></div></div></details>`:''};
const recapShare=s=>{const a=ARC.find(x=>x.season===s);if(!a)return;const txt='Head Coach – Rückblick Saison '+s+'\n'+recapLines(a).map(([k,v])=>k+': '+v).join('\n');try{if(navigator.share){navigator.share({text:txt}).catch(()=>{});return}}catch(e){}try{navigator.clipboard.writeText(txt);toast('Rückblick kopiert')}catch(e){toast('Teilen geht auf diesem Gerät nicht')}};

/* Tausch-Vergleich: kompakte Vergleichsansicht beim Antippen eines Tauschangebots */
function offCmp(oid){
  const o=offers.find(x=>x.id===oid);if(!o||!o.sw)return;
  const mc=mine(),inc=o.to===(mc&&mc.id),gid=inc?o.pid:o.sw,tid=inc?o.sw:o.pid,a=findP(gid),b=findP(tid);if(!a||!b)return;
  const P=a.p,Q=b.p;
  const win=(x,y,inv)=>x==null||y==null||x===y?'':(inv?x<y:x>y)?'w':'';
  const row=(l,x,y,fx,inv)=>{const X=fx?fx(x):x,Y=fx?fx(y):y;return`<div class="cmpr"><b class="${win(x,y,inv)}">${X??'–'}</b><span class="mut">${l}</span><b class="${win(y,x,inv)}">${Y??'–'}</b></div>`};
  const hd=(p,t)=>`<div onclick="showP('${p.id}')" style="text-align:center;flex:1;min-width:0;cursor:pointer"><div class="mut" style="font-size:12px">${t}</div><div style="width:48px;height:48px;margin:4px auto 0;border-radius:50%;box-shadow:0 0 0 3px ${PCOL[p.p]}">${face(p,48)}</div><div style="font-weight:700;margin-top:6px;line-height:1.15">${esc(p.n)}</div><div class="mut" style="font-size:12px">${PX(p)} · ${p.a} J.</div><div style="font-size:12px;color:var(--acc);margin-top:2px">Profil ›</div></div>`;
  const note=p=>p.nn?+(p.nt/p.nn).toFixed(1):null;
  let h=`<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b>Tauschangebot</b><button onclick="backD()">✕</button></div><div class="row" style="flex-wrap:nowrap;gap:10px;margin:10px 0">${hd(P,'Du gibst')}${hd(Q,'Du bekommst')}</div>`;
  h+=row('Stärke',P.s,Q.s)+row('Aktuell',+ef(P).toFixed(1),+ef(Q).toFixed(1))+row('Potenzial',A(P).pt,A(Q).pt)+row('Marktwert',P.v,Q.v,eur)+row('Gehalt',wage(P),wage(Q),x=>x.toLocaleString('de-DE')+' €',true)+row('Alter',P.a,Q.a,null,true)+row('Form',fmOf(P),fmOf(Q))+row('Fitness',P.ft??100,Q.ft??100,x=>x+' %')+row('Vertrag',P.ct??3,Q.ct??3,x=>x+' J.')+row('Tore',P.gl||0,Q.gl||0)+row('Vorlagen',P.as||0,Q.as||0)+row('Note',note(P),note(Q),x=>x==null?null:x.toFixed(1),true);
  if(o.amt>0)h+=`<div style="margin-top:10px">${inc?'Dazu bekommst du':'Dazu zahlst du'} <b>${eur(o.amt)}</b>.</div>`;
  h+=`<div class="mut" style="font-size:12px;margin-top:8px">Grün = besserer Wert. Bei Alter, Gehalt und Note ist weniger besser.</div>`;
  if(inc&&o.st==='open')h+=`<div class="row" style="gap:8px;margin-top:12px"><button class="pri" onclick="closeD();ans('${o.id}',1)">Annehmen</button><button onclick="closeD();ans('${o.id}',0)">Ablehnen</button><button onclick="counterDlg('${o.id}')">Gegenangebot</button></div>`;
  else if(o.st==='open')h+=`<div class="row" style="margin-top:12px"><button onclick="closeD();cancelOffer('${o.id}')">Zurückziehen</button></div>`;
  dlg(h)}
