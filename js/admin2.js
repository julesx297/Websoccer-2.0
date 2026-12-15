/* Admin-Erweiterungen: Spieler eintragen/bearbeiten, Ankündigung, Vereine, Sperren, Star-Auktion, Spieltag, Wiederherstellen */
let EXTRA=[],PQ={q:'',sel:null},PICS={},NOTICE=null,BANS={},AS={q:'',sel:null,msg:''};
const admOnly=()=>{if(!isAdm())throw new Error('Nur für den Admin')};
const xid=()=>'x'+Math.random().toString(36).slice(2,8);
/* ---- Ankündigung und Verwarnung ---- */
const noticeOk=()=>{if(NOTICE)lsS('ws_notice',String(NOTICE.ts));render()};
const warnOk=()=>{const b=BANS[me];if(b)lsS('ws_warn',String(b.ts));render()};
function noticeHTML(){let h='';const n=NOTICE;
  if(n&&n.t&&lsG('ws_notice','')!==String(n.ts))h+=`<div class="card" style="border-left:4px solid var(--acc)"><b>📢 Ankündigung</b><div style="margin:6px 0;white-space:pre-wrap">${esc(n.t)}</div><button onclick="noticeOk()">Gelesen</button></div>`;
  const b=BANS[me];if(b&&b.t==='warn'&&lsG('ws_warn','')!==String(b.ts))h+=`<div class="card warn"><b>⚠️ Verwarnung vom Admin</b><div style="margin:6px 0;white-space:pre-wrap">${esc(b.msg||'Bitte halte dich an die Regeln.')}</div><button onclick="warnOk()">Verstanden</button></div>`;
  return h}
function banGate(){const b=BANS[me];if(!b||b.t!=='ban')return false;const m=$('#main');if(m)m.innerHTML=`<div class="card warn"><b>🚫 Du bist gesperrt</b><div style="margin:8px 0;white-space:pre-wrap">${esc(b.msg||'Der Admin hat dich gesperrt.')}</div><div class="mut">Bei Fragen wende dich an den Admin.</div></div>`;setH('#nav','');setH('#sub','');return true}
const admNotice=()=>guard(async()=>{admOnly();const t=($('#admN').value||'').trim();if(!t)throw new Error('Bitte einen Text eingeben');const ts=Date.now();await db.doc('config/notice').set({t:t.slice(0,500),ts});feed('📢 '+t.slice(0,200),'x');$('#admN').value='';toast('Ankündigung gesendet')});
const admNoticeDel=()=>guard(async()=>{admOnly();await db.doc('config/notice').set({t:'',ts:Date.now()});toast('Ankündigung entfernt')});
/* ---- Sperren / Verwarnen ---- */
const bansSave=async(o)=>{await db.doc('config/bans').set(o)};
const bansGet=async()=>{try{return cp((await db.doc('config/bans').get()).data()||{})}catch(e){return{}}};
const admWarn=id=>guard(async()=>{admOnly();const c=clubs[id];if(!c||!c.owner)return;const m=prompt('Text der Verwarnung für '+(c.mgr||c.name)+':','Bitte halte dich an die Regeln.');if(m===null)return;const o=await bansGet();o[c.owner]={t:'warn',msg:m.slice(0,300),ts:Date.now(),name:c.mgr||c.name};await bansSave(o);toast('Verwarnung gesendet')});
const admBan=id=>guard(async()=>{admOnly();const c=clubs[id];if(!c||!c.owner)return;if(c.owner===me)throw new Error('Du kannst dich nicht selbst sperren');const m=prompt('Grund der Sperre für '+(c.mgr||c.name)+' (wird angezeigt):','Du wurdest vom Admin gesperrt.');if(m===null)return;if(!confirm((c.mgr||c.name)+' sperren? Der Verein geht an den Computer.'))return;const o=await bansGet();o[c.owner]={t:'ban',msg:m.slice(0,300),ts:Date.now(),name:c.mgr||c.name};await bansSave(o);await db.doc('clubs/'+id).update({owner:'',mgr:''});toast('Gesperrt, Verein freigegeben')});
const admUnban=uid=>guard(async()=>{admOnly();const o=await bansGet();delete o[uid];await bansSave(o);toast('Aufgehoben')});
/* ---- Verein umbenennen ---- */
const admRename=()=>guard(async()=>{admOnly();const id=$('#admRC').value,n=($('#admRN').value||'').trim();if(!id||n.length<3||n.length>28)throw new Error('Name mit 3 bis 28 Zeichen eingeben');if(Object.values(clubs).some(c=>c.id!==id&&c.name.toLowerCase()===n.toLowerCase()))throw new Error('Den Namen gibt es schon');await db.doc('clubs/'+id).update({name:n});$('#admRN').value='';toast('Umbenannt')});
/* ---- Star-Auktion sofort ---- */
const admStar=()=>guard(async()=>{admOnly();if(!confirm('Jetzt einen Star in die Auktion stellen?'))return;let sl=[];try{sl=cp(((await db.doc('game/stars').get()).data()||{}).list||[])}catch(e){}
  const keep=await(async()=>{try{return(await db.doc('game/stars').get()).data()||{}}catch(e){return{}}})();
  let p;if(sl.length){p=sl.splice(Math.floor(Math.random()*Math.min(sl.length,4)),1)[0];ensure(p);p.v=val(p.s,p.a)}else p=newStar();
  const aid='a_adm'+Date.now(),min=Math.max(1e6,Math.round(p.v*.8/1e5)*1e5),cpu=cpuSetup(p,min);
  await db.doc('auction/'+aid).set({season:S.season,md:S.md,p,end:Date.now()+86400000,min,st:'open',cpu});await cpuOpen(aid,cpu,min);
  await db.doc('game/stars').set(Object.assign({},keep,{list:sl}));toast('Auktion für '+p.n+' gestartet')});
/* ---- Spieltag ---- */
const admShift=()=>guard(async()=>{admOnly();if(!S||S.nextSim>8e15)throw new Error('Die Saison hat noch nicht begonnen');const t=nextKO(S.nextSim+60000);if(!confirm('Spieltag auf '+new Date(t).toLocaleString('de-DE')+' verschieben?'))return;await db.doc('game/state').update({nextSim:t});toast('Verschoben auf '+new Date(t).toLocaleString('de-DE'))});
const admNow=()=>guard(async()=>{admOnly();if(!S||S.nextSim>8e15)throw new Error('Die Saison hat noch nicht begonnen');if(!confirm('Nächsten Spieltag vorziehen? Anpfiff in 15 Minuten, die Aufstellungen werden sofort gesperrt.'))return;await db.doc('game/state').update({nextSim:Date.now()+PRE+1000});toast('Vorgezogen')});
/* ---- Wiederherstellen ---- */
const admRestore=()=>guard(async()=>{admOnly();const f=$('#admF').files[0];if(!f)throw new Error('Bitte erst eine Sicherungsdatei wählen');const o=JSON.parse(await f.text());if(!o||o.app!=='websoccer')throw new Error('Das ist keine Websoccer-Sicherung');
  if(!confirm('Spielstand vom '+new Date(o.ts).toLocaleString('de-DE')+' wiederherstellen? Der aktuelle Stand wird dafür überschrieben.'))return;let n=0;
  for(const k of Object.keys(o)){if(k==='ts'||k==='app'||typeof o[k]!=='object')continue;for(const id of Object.keys(o[k])){await db.doc(k+'/'+id).set(o[k][id]);n++}}
  toast(n+' Einträge wiederhergestellt, bitte die App neu laden')});
/* ---- Spieler eintragen ---- */
const PSYN={TW:'GK',GK:'GK',TORWART:'GK',ABW:'DEF',DEF:'DEF',IV:'DEF',LV:'DEF',RV:'DEF',ABWEHR:'DEF',MF:'MID',MID:'MID',ZM:'MID',DM:'MID',OM:'MID',LM:'MID',RM:'MID',MITTELFELD:'MID',ST:'FWD',FWD:'FWD',MS:'FWD',LA:'FWD',RA:'FWD',STURM:'FWD'};
function parsePl(line){const t=line.split(/[;\t]/).map(x=>x.trim());if(t.length<4)return{err:'Zu wenig Angaben'};const pos=PSYN[t[1].toUpperCase()];if(!pos)return{err:'Position unklar: '+t[1]};const a=parseInt(t[2]),mv=parseFloat(t[3].replace(/[^\d,.]/g,'').replace(',','.')),gr=t[5]?parseInt(t[5]):0;
  if(!t[0]||!(a>=15&&a<=45))return{err:'Alter unklar'};if(!(mv>0&&mv<=400))return{err:'Marktwert unklar (in Mio. €)'};if(gr&&!(gr>=155&&gr<=215))return{err:'Größe unklar (in cm)'};
  const s=rs(mv*1e6,a),p={id:xid(),n:t[0],p:pos,a,s,v:val(s,a),rc:t[4]||'',mv:mv*1e6,dp:DEFDP[pos]};if(gr){p.gr=gr;p.ga=1}return{p}}
const admAddPl=()=>guard(async()=>{admOnly();const L=($('#admP').value||'').split('\n').map(x=>x.trim()).filter(Boolean);if(!L.length)throw new Error('Bitte mindestens eine Zeile eingeben');
  const ok=[],bad=[];L.forEach((l,i)=>{const r=parsePl(l);if(r.p)ok.push(r.p);else bad.push('Zeile '+(i+1)+': '+r.err)});if(bad.length)throw new Error(bad.slice(0,3).join(' | '));
  const names=new Set(Object.values(clubs).flatMap(c=>c.players.map(p=>p.n.toLowerCase())).concat(pool.map(p=>p.n.toLowerCase())));const dup=ok.filter(p=>names.has(p.n.toLowerCase()));
  if(dup.length&&!confirm('Schon vorhanden: '+dup.slice(0,3).map(p=>p.n).join(', ')+'. Trotzdem anlegen?'))return;
  let ex=[];try{ex=cp(((await db.doc('config/extra').get()).data()||{}).list||[])}catch(e){}
  await db.doc('config/extra').set({list:ex.concat(ok)});
  const now=ok.filter(p=>p.s<=80),stars=ok.filter(p=>p.s>80);
  if($('#admPD').value==='now'){if(now.length){const pl=pool.slice().concat(now);await db.doc('market/pool').set({list:pl})}
    if(stars.length){let d={};try{d=cp((await db.doc('game/stars').get()).data()||{})}catch(e){}d.list=(d.list||[]).concat(stars);await db.doc('game/stars').set(d)}}
  $('#admP').value='';toast(ok.length+' Spieler angelegt'+($('#admPD').value==='now'?(stars.length?' ('+stars.length+' Star'+(stars.length>1?'s':'')+' kommen in die Auktion)':''):' (kommen beim nächsten Draft)'))});
/* ---- Spieler suchen / bearbeiten / löschen ---- */
function admFind(q){q=q.trim().toLowerCase();if(q.length<2)return[];const out=[];Object.values(clubs).forEach(c=>c.players.forEach(p=>{if(p.n.toLowerCase().includes(q))out.push({p,where:'c',cid:c.id,lab:c.name})}));pool.forEach(p=>{if(p.n.toLowerCase().includes(q))out.push({p,where:'m',lab:'Transfermarkt'})});return out.slice(0,10)}
const admSearch=v=>{AS.q=v;AS.sel=null;const e=$('#admRes');if(e)e.innerHTML=admResHTML()};
function admResHTML(){const L=admFind(AS.q);if(AS.q.trim().length<2)return'<div class="mut">Mindestens 2 Buchstaben eingeben.</div>';if(!L.length)return'<div class="mut">Nichts gefunden (nur Spieler in Kadern und im Transfermarkt).</div>';
  return L.map(x=>`<div class="row" style="justify-content:space-between;padding:6px 0;cursor:pointer" onclick="admSel('${x.p.id}')"><span>${esc(x.p.n)} <span class="mut">${PX(x.p)} · ${x.p.a} J. · ${esc(x.lab)}</span></span><span class="mut">›</span></div>`).join('')}
const admSel=id=>{AS.sel=id;const e=$('#admEd');if(e)e.innerHTML=admEdHTML()};
function admEdHTML(){const f=AS.sel&&admFind(AS.q).find(x=>x.p.id===AS.sel);if(!f)return'';const p=f.p;
  return`<div style="margin-top:10px;border-top:1px solid var(--line);padding-top:10px"><b>${esc(p.n)}</b><div class="mut" style="margin:4px 0 8px">${esc(f.lab)} · Stärke ${p.s}</div>
  <input id="epN" value="${esc(p.n)}" placeholder="Name" style="width:100%;box-sizing:border-box;margin-bottom:6px">
  <div class="row" style="gap:6px;margin-bottom:6px"><select id="epP">${['GK','DEF','MID','FWD'].map(k=>`<option value="${k}" ${p.p===k?'selected':''}>${PN[k]}</option>`).join('')}</select><input id="epA" inputmode="numeric" value="${p.a}" placeholder="Alter" style="width:70px"><input id="epV" inputmode="decimal" value="${((p.mv||p.v)/1e6).toString().replace('.',',')}" placeholder="Marktwert Mio." style="flex:1;min-width:0"></div>
  <input id="epG" inputmode="numeric" value="${grOf(p)}" placeholder="Größe in cm" style="width:100%;box-sizing:border-box;margin-bottom:8px">
  <div class="row" style="gap:6px"><button class="pri" onclick="admSavePl('${p.id}')">Speichern</button><button class="bad" onclick="admDelPl('${p.id}')">Löschen</button></div>
  <div style="margin-top:12px;border-top:1px solid var(--line);padding-top:10px"><b>Porträt</b><div class="row" style="gap:10px;margin:8px 0;align-items:center">${face(p,56)}<input id="epF" type="file" accept="image/*" onchange="admPic('${p.id}')" style="flex:1;min-width:0"></div>${PICS[p.id]?`<button onclick="admPicDel('${p.id}')">Porträt entfernen</button>`:''}<div class="mut" style="font-size:12px;margin-top:6px">Das Bild wird quadratisch zugeschnitten und verkleinert. Es bleibt auch nach einem Draft-Reset erhalten.</div></div></div>`}
const admPic=(id,pq)=>guard(async()=>{admOnly();const f=$(pq?'#pqF':'#epF').files[0];if(!f)return;const im=await new Promise((ok,no)=>{const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{URL.revokeObjectURL(u);ok(i)};i.onerror=()=>no(new Error('Das Bild konnte nicht gelesen werden'));i.src=u});
  const S2=160,cv=document.createElement('canvas');cv.width=cv.height=S2;const x=cv.getContext('2d'),m=Math.min(im.width,im.height),sx=(im.width-m)/2,sy=Math.max(0,(im.height-m)*.2);x.drawImage(im,sx,sy,m,m,0,0,S2,S2);
  const d=cv.toDataURL('image/jpeg',.82);if(d.length>60000)throw new Error('Das Bild ist zu groß');await db.doc('pics/'+id).set({d});toast('Porträt gespeichert');const e=$(pq?'#pqEd':'#admEd');if(e)e.innerHTML=pq?pqEdHTML():admEdHTML();const r=$('#pqRes');if(r)r.innerHTML=pqResHTML()});
const admPicDel=(id,pq)=>guard(async()=>{admOnly();await db.doc('pics/'+id).delete();toast('Porträt entfernt');const e=$(pq?'#pqEd':'#admEd');if(e)e.innerHTML=pq?pqEdHTML():admEdHTML();const r=$('#pqRes');if(r)r.innerHTML=pqResHTML()});
async function admMut(id,fn){const f=admFind(AS.q).find(x=>x.p.id===id);if(!f)throw new Error('Spieler nicht gefunden');
  if(f.where==='c'){const c=cp(clubs[f.cid]);delete c.id;const i=c.players.findIndex(p=>p.id===id);fn(c.players,i,c);await db.doc('clubs/'+f.cid).update({players:c.players,lineup:c.lineup||{},bench:c.bench||[],cap:c.cap||'',pk:c.pk||'',fk:c.fk||''})}
  else{const pl=cp(pool),i=pl.findIndex(p=>p.id===id);fn(pl,i,null);await db.doc('market/pool').set({list:pl})}}
const admSavePl=id=>guard(async()=>{admOnly();const n=($('#epN').value||'').trim(),pos=$('#epP').value,a=parseInt($('#epA').value),mv=parseFloat(($('#epV').value||'').replace(',','.')),gr=parseInt($('#epG').value);
  if(n.length<3||!(a>=15&&a<=45)||!(mv>0&&mv<=400)||!(gr>=155&&gr<=215))throw new Error('Bitte Name, Alter, Marktwert (Mio.) und Größe (155–215 cm) prüfen');
  await admMut(id,(L,i)=>{const p=L[i],old=p.mv||p.v,op=p.p;p.n=n;p.p=pos;p.a=a;p.gr=gr;p.ga=1;if(Math.abs(mv*1e6-old)>1){p.mv=mv*1e6;p.s=rs(mv*1e6,a)}p.v=val(p.s,a);if(pos!==op){p.dp=DEFDP[pos];delete p.dp2}});
  toast('Gespeichert');AS.sel=null;const e=$('#admEd');if(e)e.innerHTML=''});
const admDelPl=id=>guard(async()=>{admOnly();if(!confirm('Spieler wirklich löschen?'))return;
  await admMut(id,(L,i,c)=>{L.splice(i,1);if(c){Object.keys(c.lineup||{}).forEach(k=>{if(c.lineup[k]===id)delete c.lineup[k]});c.bench=(c.bench||[]).filter(x=>x!==id);['cap','pk','fk'].forEach(k=>{if(c[k]===id)c[k]=''})}});
  try{const ex=cp(((await db.doc('config/extra').get()).data()||{}).list||[]);if(ex.some(p=>p.id===id))await db.doc('config/extra').set({list:ex.filter(p=>p.id!==id)})}catch(e){}
  toast('Gelöscht');AS.sel=null;AS.q='';const e=$('#admEd');if(e)e.innerHTML='';const r=$('#admRes');if(r)r.innerHTML=admResHTML()});
/* ---- Oberfläche ---- */
/* ---- Porträts für alle bekannten Spieler (auch Draft-Pool, noch nicht im Spiel) ---- */
function pqFind(q){q=q.trim().toLowerCase();if(q.length<2)return[];const seen=new Set(),out=[],add=(p,lab)=>{if(!seen.has(p.id)&&p.n.toLowerCase().includes(q)){seen.add(p.id);out.push({p,lab})}};
  Object.values(clubs).forEach(c=>c.players.forEach(p=>add(p,c.name)));pool.forEach(p=>add(p,'Transfermarkt'));Object.values(dsets).forEach(L=>L.forEach(p=>add(p,'Draft-Pool')));EXTRA.forEach(p=>add(p,'Eigener Spieler'));mkReal().forEach(p=>add(p,p.rc||'Datenbank'));return out.slice(0,10)}
const pqSearch=v=>{PQ.q=v;PQ.sel=null;const e=$('#pqRes');if(e)e.innerHTML=pqResHTML();const d=$('#pqEd');if(d)d.innerHTML=''};
const pqSel=id=>{PQ.sel=id;const d=$('#pqEd');if(d)d.innerHTML=pqEdHTML()};
function pqResHTML(){if(PQ.q.trim().length<2)return'<div class="mut">Mindestens 2 Buchstaben eingeben.</div>';const L=pqFind(PQ.q);if(!L.length)return'<div class="mut">Nichts gefunden.</div>';return L.map(x=>`<div class="row" style="justify-content:space-between;padding:6px 0;cursor:pointer" onclick="pqSel('${x.p.id}')"><span class="row" style="gap:8px">${face(x.p,30)}<span>${esc(x.p.n)} <span class="mut">${PX(x.p)} · ${esc(x.lab)}</span></span></span><span class="mut">›</span></div>`).join('')}
function pqEdHTML(){const x=PQ.sel&&pqFind(PQ.q).find(z=>z.p.id===PQ.sel);if(!x)return'';const p=x.p;return`<div style="margin-top:10px;border-top:1px solid var(--line);padding-top:10px"><b>${esc(p.n)}</b><div class="row" style="gap:10px;margin:8px 0;align-items:center">${face(p,56)}<input id="pqF" type="file" accept="image/*" onchange="admPic('${p.id}',1)" style="flex:1;min-width:0"></div>${PICS[p.id]?`<button onclick="admPicDel('${p.id}',1)">Porträt entfernen</button>`:''}</div>`}
function adm2HTML(){const all=IDS.map(id=>`<option value="${id}">${esc(clubs[id].name)}</option>`).join(''),hum=IDS.filter(id=>clubs[id].owner),bl=Object.entries(BANS).filter(([u,b])=>b.t==='ban');
  const card=(t,body)=>`<div class="card"><b>${t}</b>${body}</div>`,m=(t)=>`<div class="mut" style="margin:6px 0">${t}</div>`;
  return card('📢 Ankündigung an alle',m('Erscheint auf der Startseite und in den News, bis jeder sie gelesen hat.')+`<textarea id="admN" rows="3" maxlength="500" placeholder="Text der Ankündigung" style="width:100%;box-sizing:border-box;margin-bottom:8px"></textarea><div class="row" style="gap:6px"><button class="pri" onclick="admNotice()">Senden</button>${NOTICE&&NOTICE.t?'<button onclick="admNoticeDel()">Entfernen</button>':''}</div>`)
  +card('➕ Spieler eintragen',m('Eine Zeile pro Spieler: <b>Name; Position; Alter; Marktwert in Mio.; Verein; Größe in cm</b>. Verein und Größe sind optional. Position: TW, ABW, MF oder ST. Beispiel:<br><i>Max Muster; MF; 24; 12,5; FC Beispiel; 183</i>')+`<textarea id="admP" rows="5" placeholder="Name; MF; 24; 12,5; Verein; 183" style="width:100%;box-sizing:border-box;margin-bottom:8px"></textarea><select id="admPD" style="width:100%;margin-bottom:8px"><option value="now">Sofort in den Transfermarkt (Stars in die Auktion)</option><option value="draft">Nur für den nächsten Draft</option></select><button class="pri" onclick="admAddPl()">Anlegen</button>`)
  +card('✏️ Spieler bearbeiten oder löschen',m('Suche einen Spieler im Kader oder Transfermarkt.')+`<input type="search" placeholder="Name suchen" value="${esc(AS.q)}" oninput="admSearch(this.value)" style="width:100%;box-sizing:border-box;margin-bottom:6px"><div id="admRes">${admResHTML()}</div><div id="admEd">${admEdHTML()}</div>`)
  +card('🖼 Porträts',m('Suche einen beliebigen Spieler der Datenbank (auch wenn er noch nicht im Spiel ist) und lade ein Bild hoch.')+`<input type="search" placeholder="Name suchen" value="${esc(PQ.q)}" oninput="pqSearch(this.value)" style="width:100%;box-sizing:border-box;margin-bottom:6px"><div id="pqRes">${pqResHTML()}</div><div id="pqEd">${pqEdHTML()}</div>`)
  +card('🔨 Star-Auktion',m('Stellt sofort einen Star für 24 Stunden in die Auktion.')+`<button class="pri" onclick="admStar()">Star jetzt versteigern</button>`)
  +card('📅 Spieltag',m('Nächster Anpfiff: <b>'+(S&&S.nextSim<8e15?new Date(S.nextSim).toLocaleString('de-DE'):'noch nicht gestartet')+'</b>')+`<div class="row" style="gap:6px"><button onclick="admShift()">Verschieben</button><button onclick="admNow()">Vorziehen</button></div>`)
  +card('🏷 Vereine',m('Verein umbenennen.')+`<select id="admRC" style="width:100%;margin-bottom:6px">${all}</select><input id="admRN" placeholder="Neuer Name" maxlength="28" style="width:100%;box-sizing:border-box;margin-bottom:8px"><button class="pri" onclick="admRename()">Umbenennen</button>`)
  +card('⚠️ Verwarnen und sperren',m('Eine Verwarnung erscheint dem Manager auf der Startseite. Eine Sperre sperrt ihn aus und gibt den Verein an den Computer.')+(hum.length?hum.map(id=>`<div class="row" style="justify-content:space-between;padding:6px 0;gap:6px"><span style="flex:1">${esc(clubs[id].mgr||'')} <span class="mut">${esc(clubs[id].name)}</span></span><button onclick="admWarn('${id}')">Verwarnen</button>${clubs[id].owner!==me?`<button class="bad" onclick="admBan('${id}')">Sperren</button>`:''}</div>`).join(''):'<div class="mut">Keine Manager.</div>')+(bl.length?'<div style="margin-top:8px"><b>Gesperrt</b></div>'+bl.map(([u,b])=>`<div class="row" style="justify-content:space-between;padding:6px 0"><span>${esc(b.name||u)}</span><button onclick="admUnban('${u}')">Aufheben</button></div>`).join(''):''))
  +card('♻️ Spielstand wiederherstellen',m('Wähle eine zuvor heruntergeladene Sicherung. Der aktuelle Stand wird überschrieben.')+`<input id="admF" type="file" accept=".json,application/json" style="margin-bottom:8px;width:100%"><button class="bad" onclick="admRestore()">Wiederherstellen</button>`)}
