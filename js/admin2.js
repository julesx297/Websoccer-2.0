/* Admin-Erweiterungen: Spieler eintragen/bearbeiten, Ankündigung, Vereine, Sperren, Star-Auktion, Spieltag, Wiederherstellen */
let AUCPCT=5,RAS=null,EXTRA=[],PQ={q:'',sel:null},PICS={},NOTICE=null,BANS={},AS={q:'',sel:null,msg:''};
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
const admManagerSelect=()=>{const id=$('#admMC').value,e=$('#admMN');if(e)e.value=clubs[id]?.mgr||''};
const admManagerRename=()=>guard(async()=>{
  admOnly();
  const select=$('#admMC'),id=select?.value,n=($('#admMN')?.value||'').trim().replace(/\s+/g,' ');
  if(!id||n.length<2||n.length>20)throw new Error('Managername mit 2 bis 20 Zeichen eingeben');
  const owner=select.selectedOptions?.[0]?.dataset?.owner||clubs[id]?.owner;
  const fresh=(await db.doc('clubs/'+id).get()).data();
  if(!owner||!fresh?.owner||fresh.owner!==owner)throw new Error('Der Manager hat gewechselt. Bitte neu auswählen.');
  await db.doc('clubs/'+id).update({mgr:n});
  toast('Managername gespeichert');
});
/* ---- Auktion sofort ---- */
const admStar=()=>guard(async()=>{admOnly();let sl=[];try{sl=cp(((await db.doc('game/stars').get()).data()||{}).list||[])}catch(e){}
  const tk=new Set();Object.values(clubs).forEach(c=>(c.players||[]).forEach(q=>tk.add(q.id)));Object.values(auctions).forEach(a=>{if(a&&a.st==='open'&&a.p)tk.add(a.p.id)});const sid=new Set(sl.map(q=>q.id)),pid=new Set(pool.map(q=>q.id));let exl=[];try{exl=cp(((await db.doc('config/extra').get()).data()||{}).list||[])}catch(e){}
  window._aucSrc=[...sl.map(p=>({p,src:'s'})),...pool.map(p=>({p,src:'p'})),...mkReal().concat(exl).filter(q=>!tk.has(q.id)&&!sid.has(q.id)&&!pid.has(q.id)).map(p=>({p,src:'d'}))];
  dlg(`<div class="row" style="justify-content:space-between"><b style="font-size:18px">Auktion starten</b><button onclick="backD()">✕</button></div><div class="mut" style="margin:8px 0">4 Stunden, geheime Gebote. Ohne Gebot geht der Spieler zurück.</div><button class="pri" style="width:100%" onclick="admAucGo('rnd')">🎲 Zufälliger Spieler</button><div class="mut" style="margin:12px 0 6px">Zufall nimmt gute oder junge Talente aus der Datenbank. Oder einen bestimmten Spieler suchen (Datenbank, Markt, Vereine):</div><input id="aucq" placeholder="Name suchen" oninput="admAucQ()" style="width:100%;margin:0 0 6px"><div id="aucl"></div>`);admAucQ()});
const admAucQ=()=>{const q=(($('#aucq')||{}).value||'').trim().toLowerCase(),L=(window._aucSrc||[]).filter(x=>!q||x.p.n.toLowerCase().includes(q)).sort((a,b)=>b.p.s-a.p.s).slice(0,12);$('#aucl').innerHTML=L.length?L.map(x=>`<div class="pr" style="padding:8px 0" onclick="admAucGo('${x.p.id}')"><div class="pm"><div class="pn">${esc(x.p.n)}</div><div class="ps">${PX(x.p)} · Stärke ${x.p.s} · ${x.p.a} J.${x.src==='c'?' · '+esc(x.cn):''}</div></div><div class="pv ps">${eur(vOf(x.p))}</div></div>`).join(''):'<div class="mut">Kein Spieler gefunden.</div>'};
const admAucGo=id=>guard(async()=>{admOnly();const src=window._aucSrc||[];let x;if(id==='rnd'){const hi=src.filter(y=>y.p.s>=65||(y.p.a<=21&&(y.p.pt||0)>=78));const L=hi.length?hi:src;if(!L.length)throw new Error('Keine vereinslosen Spieler vorhanden');x=L[Math.floor(Math.random()*L.length)]}else x=src.find(y=>y.p.id===id);if(!x)throw new Error('Spieler nicht gefunden');
  const p=cp(x.p);ensure(p);p.v=vOf(p);if(x.src==='c'&&clubs[x.cid]&&clubs[x.cid].owner&&!confirm(esc(x.p.n)+' gehört einem Manager. Trotzdem versteigern?'))return;
  if(x.src==='s'){const k=(await db.doc('game/stars').get()).data()||{};await db.doc('game/stars').set(Object.assign({},k,{list:(k.list||[]).filter(q=>q.id!==p.id)}))}
  else if(x.src==='c'){const cd=cp((await db.doc('clubs/'+x.cid).get()).data()),e=lossErr(cd.players,p);if(e)throw new Error(cd.name+': '+e);await db.doc('clubs/'+x.cid).update({players:cd.players.filter(q=>q.id!==p.id)})}
  else if(x.src==='p'){const pr=cp(((await db.doc('market/pool').get()).data()||{}).list||[]);await db.doc('market/pool').set({list:pr.filter(q=>q.id!==p.id)})}
  const aid='a_adm'+Date.now(),min=Math.max(3e5,Math.round(p.v*.7/1e5)*1e5);
  await db.doc('auction/'+aid).set({season:S.season,md:S.md,p,end:Date.now()+4*3600000,min,st:'open',from:x.src==='c'?x.cid:null});closeD();toast('Auktion für '+p.n+' gestartet')});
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
  if(!t[0]||!(a>=15&&a<=45))return{err:'Alter unklar'};if(!(mv>0&&mv<=400))return{err:'Marktwert unklar (in Mio. €)'};
  const s=rs(mv*1e6,a),p={id:xid(),n:t[0],p:pos,a,s,v:mv*1e6,vk:mv*1e6/val(s,a),rc:t[4]||'',mv:mv*1e6,dp:DEFDP[pos]};return{p}}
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
  <div class="row" style="gap:6px"><button class="pri" onclick="admSavePl('${p.id}')">Speichern</button><button class="bad" onclick="admDelPl('${p.id}')">Löschen</button></div>
  <div style="margin-top:12px;border-top:1px solid var(--line);padding-top:10px"><b>Porträt</b><div class="row" style="gap:10px;margin:8px 0;align-items:center">${face(p,56)}<input id="epF" type="file" accept="image/*" onchange="admPic('${p.id}')" style="flex:1;min-width:0"></div>${PICS[p.id]?`<div class="row" style="gap:8px"><button onclick="admPicZoom('${p.id}',0,.82)">Bild weiter weg</button><button onclick="admPicDel('${p.id}')">Porträt entfernen</button></div>`:''}<div class="mut" style="font-size:12px;margin-top:6px">Das ganze Bild wird übernommen, nichts wird abgeschnitten. Der Rand nimmt die Farbe der Bildecken an. Es bleibt auch nach einem Draft-Reset erhalten.</div></div></div>`}
const admPic=(id,pq)=>guard(async()=>{admOnly();const f=$(pq?'#pqF':'#epF').files[0];if(!f)return;const im=await new Promise((ok,no)=>{const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{URL.revokeObjectURL(u);ok(i)};i.onerror=()=>no(new Error('Das Bild konnte nicht gelesen werden'));i.src=u});
  const S2=160,cv=document.createElement('canvas');cv.width=cv.height=S2;const x=cv.getContext('2d'),sc=S2*.85/Math.max(im.width,im.height),w=Math.max(2,Math.round(im.width*sc)),h=Math.max(2,Math.round(im.height*sc));
  {const t=document.createElement('canvas');t.width=w;t.height=h;const tx=t.getContext('2d');tx.drawImage(im,0,0,w,h);
   const pts=[[1,1],[w-2,1],[1,h-2],[w-2,h-2]].map(([a,b])=>tx.getImageData(a,b,1,1).data),av=[0,1,2].map(k=>Math.round(pts.reduce((q,d)=>q+d[k],0)/pts.length));
   x.fillStyle='rgb('+av.join(',')+')';x.fillRect(0,0,S2,S2);x.drawImage(t,Math.round((S2-w)/2),Math.round((S2-h)/2))}
  const d=cv.toDataURL('image/jpeg',.82);if(d.length>60000)throw new Error('Das Bild ist zu groß');await db.doc('pics/'+id).set({d});toast('Porträt gespeichert');const e=$(pq?'#pqEd':'#admEd');if(e)e.innerHTML=pq?pqEdHTML():admEdHTML();const r=$('#pqRes');if(r)r.innerHTML=pqResHTML()});
/* Gespeichertes Porträt verkleinern: Das Bild wird kleiner in die Mitte gesetzt, der Rand nimmt die Farbe der Bildecken an */
const admPicZoom=(id,pq,z)=>guard(async()=>{admOnly();const src=PICS[id];if(!src)return;
  const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('Das Bild konnte nicht gelesen werden'));i.src=src});
  const S2=160,cv=document.createElement('canvas');cv.width=cv.height=S2;const x=cv.getContext('2d');x.drawImage(im,0,0,S2,S2);
  const pts=[[2,2],[S2-3,2],[2,S2-3],[S2-3,S2-3]].map(([a,b])=>x.getImageData(a,b,1,1).data),av=[0,1,2].map(k=>Math.round(pts.reduce((t,d)=>t+d[k],0)/pts.length));
  x.fillStyle='rgb('+av.join(',')+')';x.fillRect(0,0,S2,S2);const w=S2*z,o=(S2-w)/2;x.drawImage(im,o,o+S2*.03,w,w);
  await db.doc('pics/'+id).set({d:cv.toDataURL('image/jpeg',.82)});toast('Bild verkleinert');
  const e=$(pq?'#pqEd':'#admEd');if(e)e.innerHTML=pq?pqEdHTML():admEdHTML();const r=$('#pqRes');if(r)r.innerHTML=pqResHTML()});
const admPicDel=(id,pq)=>guard(async()=>{admOnly();await db.doc('pics/'+id).delete();toast('Porträt entfernt');const e=$(pq?'#pqEd':'#admEd');if(e)e.innerHTML=pq?pqEdHTML():admEdHTML();const r=$('#pqRes');if(r)r.innerHTML=pqResHTML()});
async function admMut(id,fn){const f=admFind(AS.q).find(x=>x.p.id===id);if(!f)throw new Error('Spieler nicht gefunden');
  if(f.where==='c'){const c=cp(clubs[f.cid]);delete c.id;const i=c.players.findIndex(p=>p.id===id);fn(c.players,i,c);await db.doc('clubs/'+f.cid).update({players:c.players,lineup:c.lineup||{},bench:c.bench||[],cap:c.cap||'',pk:c.pk||'',fk:c.fk||''})}
  else{const pl=cp(pool),i=pl.findIndex(p=>p.id===id);fn(pl,i,null);await db.doc('market/pool').set({list:pl})}}
const admSavePl=id=>guard(async()=>{admOnly();const n=($('#epN').value||'').trim(),pos=$('#epP').value,a=parseInt($('#epA').value),mv=parseFloat(($('#epV').value||'').replace(',','.'));
  if(n.length<3||!(a>=15&&a<=45)||!(mv>0&&mv<=400))throw new Error('Bitte Name, Alter und Marktwert (Mio.) prüfen');
  await admMut(id,(L,i)=>{const p=L[i],old=p.mv||p.v,op=p.p;p.n=n;p.p=pos;p.a=a;if(Math.abs(mv*1e6-old)>1){p.mv=mv*1e6;p.s=rs(mv*1e6,a);p.vk=mv*1e6/val(p.s,a)}p.v=vOf(p);if(pos!==op){p.dp=DEFDP[pos];delete p.dp2}});
  toast('Gespeichert');AS.sel=null;const e=$('#admEd');if(e)e.innerHTML=''});
const admDelPl=id=>guard(async()=>{admOnly();if(!confirm('Spieler wirklich löschen?'))return;
  await admMut(id,(L,i,c)=>{L.splice(i,1);if(c){Object.keys(c.lineup||{}).forEach(k=>{if(c.lineup[k]===id)delete c.lineup[k]});c.bench=(c.bench||[]).filter(x=>x!==id);['cap','pk','fk'].forEach(k=>{if(c[k]===id)c[k]=''})}});
  try{const ex=cp(((await db.doc('config/extra').get()).data()||{}).list||[]);if(ex.some(p=>p.id===id))await db.doc('config/extra').set({list:ex.filter(p=>p.id!==id)})}catch(e){}
  toast('Gelöscht');AS.sel=null;AS.q='';const e=$('#admEd');if(e)e.innerHTML='';const r=$('#admRes');if(r)r.innerHTML=admResHTML()});
/* ---- Transfermarkt sofort neu bestücken (6 Spieler aus der Datenbank) ---- */
/* ---- Oberfläche ---- */
/* ---- Porträts für alle bekannten Spieler (auch Draft-Pool, noch nicht im Spiel) ---- */
function pqFind(q){q=q.trim().toLowerCase();if(q.length<2)return[];const seen=new Set(),out=[],add=(p,lab)=>{if(!seen.has(p.id)&&p.n.toLowerCase().includes(q)){seen.add(p.id);out.push({p,lab})}};
  Object.values(clubs).forEach(c=>c.players.forEach(p=>add(p,c.name)));pool.forEach(p=>add(p,'Transfermarkt'));Object.values(dsets).forEach(L=>L.forEach(p=>add(p,'Draft-Pool')));EXTRA.forEach(p=>add(p,'Eigener Spieler'));mkReal().forEach(p=>add(p,p.rc||'Datenbank'));return out.slice(0,10)}
const pqSearch=v=>{PQ.q=v;PQ.sel=null;const e=$('#pqRes');if(e)e.innerHTML=pqResHTML();const d=$('#pqEd');if(d)d.innerHTML=''};
const pqSel=id=>{PQ.sel=id;const d=$('#pqEd');if(d)d.innerHTML=pqEdHTML()};
function pqResHTML(){if(PQ.q.trim().length<2)return'<div class="mut">Mindestens 2 Buchstaben eingeben.</div>';const L=pqFind(PQ.q);if(!L.length)return'<div class="mut">Nichts gefunden.</div>';return L.map(x=>`<div class="row" style="justify-content:space-between;padding:6px 0;cursor:pointer" onclick="pqSel('${x.p.id}')"><span class="row" style="gap:8px">${face(x.p,30)}<span>${esc(x.p.n)} <span class="mut">${PX(x.p)} · ${esc(x.lab)}</span></span></span><span class="mut">›</span></div>`).join('')}
function pqEdHTML(){const x=PQ.sel&&pqFind(PQ.q).find(z=>z.p.id===PQ.sel);if(!x)return'';const p=x.p;return`<div style="margin-top:10px;border-top:1px solid var(--line);padding-top:10px"><b>${esc(p.n)}</b><div class="row" style="gap:10px;margin:8px 0;align-items:center">${face(p,56)}<input id="pqF" type="file" accept="image/*" onchange="admPic('${p.id}',1)" style="flex:1;min-width:0"></div>${PICS[p.id]?`<div class="row" style="gap:8px"><button onclick="admPicZoom('${p.id}',1,.82)">Bild weiter weg</button><button onclick="admPicDel('${p.id}',1)">Porträt entfernen</button></div>`:''}</div>`}
const admAuc=v=>guard(async()=>{admOnly();v=Number(v);if(!(v>=1&&v<=50))throw new Error('Wert von 1 bis 50 Prozent');await db.doc('config/auc').set({pct:v});toast('Mindestgebot: '+v+' % über dem höchsten Gebot')});
const rasG=()=>{if(!RAS){try{RAS=JSON.parse(lsG('ws_ras','{}'))}catch(e){RAS={}}}return RAS};
const rasDone=k=>{rasG()[k]=1;lsS('ws_ras',JSON.stringify(RAS));render()},rasReset=()=>{RAS={};lsS('ws_ras','{}');render()};
const rasBackup=()=>{backupAll();rasDone(1)},rasDraft=()=>guard(async()=>{await admDraftReset();if(!(clubs&&IDS.every(id=>!clubs[id].players.length)))return;rasDone(2)}),rasNote=()=>guard(async()=>{admOnly();const t='🆕 Neue Runde: Der Draft startet bald. Schaut in der Lobby vorbei!',ts=Date.now();await db.doc('config/notice').set({t,ts});feed(t,'x');rasDone(3);toast('Ankündigung gesendet')});
function rasHTML(){rasG();const st=(k,t,btn)=>`<div class="row" style="justify-content:space-between;gap:8px;padding:8px 0;border-top:1px solid var(--line)"><span style="flex:1">${RAS[k]?'✅':'⬜'} ${t}</span>${btn}</div>`;return`<div class="card"><b>🧭 Neue Runde starten</b><div class="mut" style="margin:6px 0">Geführter Ablauf in vier Schritten. Die Haken merkt sich dieses Gerät.</div>`+st(1,'Sicherung herunterladen','<button onclick="rasBackup()">Sicherung</button>')+st(2,'Draft zurücksetzen (leert alle Kader)','<button class="bad" onclick="rasDraft()">Zurücksetzen</button>')+st(3,'Freunden Bescheid geben','<button onclick="rasNote()">Ankündigen</button>')+st(4,'Draft in der Lobby starten','<button class="pri" onclick="rasDone(4);go(\'draft\')">Zum Draft</button>')+(Object.keys(RAS).length?'<div style="margin-top:8px"><button onclick="rasReset()">Haken zurücksetzen</button></div>':'')+'</div>'}
const potUp=L=>{let n=0;L.filter(p=>p&&(p.at||/^r\d+$/.test(p.id))).forEach(p=>{const o=p.pt,v=p.pv,w=p.v,k=p.vk;ensure(p);if(p.pv!==v||p.pt!==o||p.v!==w||p.vk!==k)n++});return n};
const admPot=()=>guard(async()=>{admOnly();if(!confirm('Potenzial aller Spieler nach der neuen Rechnung setzen (auch senken, wo es zu hoch war) und echte Marktwerte setzen? Stärke, Form und Attribute bleiben unverändert.'))return;let n=0;
  for(const id of IDS){const d=await db.doc('clubs/'+id).get(),c=cp(d.data());const k=potUp(c.players||[]);if(k){await db.doc('clubs/'+id).update({players:c.players});n+=k}}
  for(const [path,key] of [['market/pool','list'],['game/stars','list'],['config/extra','list'],['dsets/all','players']]){const d=await db.doc(path).get();if(!d.exists)continue;const x=cp(d.data()),L=x[key]||[];const k=potUp(L);if(k){await db.doc(path).update({[key]:L});n+=k}}
  try{for(const d of (await db.collection('auction').get()).docs){const x=cp(d.data());if(x&&x.p){const k=potUp([x.p]);if(k){await db.doc('auction/'+d.id).update({p:x.p});n+=k}}}}catch(e){console.error(e)}
  toast(n+' Spieler aktualisiert')});
function adm2HTML(){const all=IDS.map(id=>`<option value="${id}">${esc(clubs[id].name)}</option>`).join(''),hum=IDS.filter(id=>clubs[id].owner),bl=Object.entries(BANS).filter(([u,b])=>b.t==='ban');
  const card=(t,body)=>`<div class="card"><b>${t}</b>${body}</div>`,m=(t)=>`<div class="mut" style="margin:6px 0">${t}</div>`;
  return rasHTML()+card('📢 Ankündigung an alle',m('Erscheint auf der Startseite und in den News, bis jeder sie gelesen hat.')+`<textarea id="admN" rows="3" maxlength="500" placeholder="Text der Ankündigung" style="width:100%;box-sizing:border-box;margin-bottom:8px"></textarea><div class="row" style="gap:6px"><button class="pri" onclick="admNotice()">Senden</button>${NOTICE&&NOTICE.t?'<button onclick="admNoticeDel()">Entfernen</button>':''}</div>`)
  +card('➕ Spieler eintragen',m('Eine Zeile pro Spieler: <b>Name; Position; Alter; Marktwert in Mio.; Verein</b>. Der Verein ist optional. Position: TW, ABW, MF oder ST. Beispiel:<br><i>Max Muster; MF; 24; 12,5; FC Beispiel</i>')+`<textarea id="admP" rows="5" placeholder="Name; MF; 24; 12,5; Verein" style="width:100%;box-sizing:border-box;margin-bottom:8px"></textarea><select id="admPD" style="width:100%;margin-bottom:8px"><option value="now">Sofort in den Transfermarkt (Stars in die Auktion)</option><option value="draft">Nur für den nächsten Draft</option></select><button class="pri" onclick="admAddPl()">Anlegen</button>`)
  +card('🛒 Transfermarkt',m('Der Markt wird nur noch von Vereinen gefüllt (Computer und Manager setzen Spieler an). Vereinslose Spieler findest du über die Suche.'))
  +card('✏️ Spieler bearbeiten oder löschen',m('Suche einen Spieler im Kader oder Transfermarkt.')+`<input type="search" placeholder="Name suchen" value="${esc(AS.q)}" oninput="admSearch(this.value)" style="width:100%;box-sizing:border-box;margin-bottom:6px"><div id="admRes">${admResHTML()}</div><div id="admEd">${admEdHTML()}</div>`)
  +card('📈 Potenziale und Marktwerte',m('Setzt das Potenzial aller vorhandenen Spieler (Vereine, Markt, Auktionen, Stars) nach der neuen Rechnung neu, auch nach unten, und setzt bei echten Spielern den Marktwert auf den Transfermarkt-Wert. Neue Spieler bekommen beides automatisch.')+`<button class="pri" onclick="admPot()">Potenziale aktualisieren</button>`)
  +card('🔨 Mindestgebot',m('Neue Gebote müssen so viel Prozent über dem höchsten Gebot liegen. Aktuell: <b>'+AUCPCT+' %</b>')+`<div class="row" style="gap:6px;flex-wrap:wrap">${[2,5,10,20].map(v=>`<button class="${v===AUCPCT?'pri':''}" onclick="admAuc(${v})">${v} %</button>`).join('')}</div>`)
  +card('🔨 Auktion starten',m('Startet eine Auktion für 4 Stunden mit geheimen Geboten. Du wählst den Spieler oder nimmst einen Zufallsspieler.')+`<button class="pri" onclick="admStar()">Auktion versteigern</button>`)
  +card('📅 Spieltag',m('Nächster Anpfiff: <b>'+(S&&S.nextSim<8e15?new Date(S.nextSim).toLocaleString('de-DE'):'noch nicht gestartet')+'</b>')+`<div class="row" style="gap:6px"><button onclick="admShift()">Verschieben</button><button onclick="admNow()">Vorziehen</button></div>`)
  +card('🏷 Vereine',m('Verein umbenennen.')+`<select id="admRC" style="width:100%;margin-bottom:6px">${all}</select><input id="admRN" placeholder="Neuer Name" maxlength="28" style="width:100%;box-sizing:border-box;margin-bottom:8px"><button class="pri" onclick="admRename()">Umbenennen</button>`)
  +card('👤 Managername ändern',m('Nur der Admin kann den Namen eines Managers ändern.')+(hum.length?`<select id="admMC" aria-label="Manager auswählen" onchange="admManagerSelect()" style="width:100%;margin-bottom:6px">${hum.map(id=>`<option value="${id}" data-owner="${esc(clubs[id].owner)}">${esc(clubs[id].mgr||'Manager')} · ${esc(clubs[id].name)}</option>`).join('')}</select><input id="admMN" aria-label="Neuer Managername" placeholder="Neuer Managername" value="${esc(clubs[hum[0]].mgr||'')}" maxlength="20" style="width:100%;box-sizing:border-box;margin-bottom:8px"><button class="pri" onclick="admManagerRename()">Speichern</button>`:'<div class="mut">Keine Manager.</div>'))
  +card('⚠️ Verwarnen und sperren',m('Eine Verwarnung erscheint dem Manager auf der Startseite. Eine Sperre sperrt ihn aus und gibt den Verein an den Computer.')+(hum.length?hum.map(id=>`<div class="row" style="justify-content:space-between;padding:6px 0;gap:6px"><span style="flex:1">${esc(clubs[id].mgr||'')} <span class="mut">${esc(clubs[id].name)}</span></span><button onclick="admWarn('${id}')">Verwarnen</button>${clubs[id].owner!==me?`<button class="bad" onclick="admBan('${id}')">Sperren</button>`:''}</div>`).join(''):'<div class="mut">Keine Manager.</div>')+(bl.length?'<div style="margin-top:8px"><b>Gesperrt</b></div>'+bl.map(([u,b])=>`<div class="row" style="justify-content:space-between;padding:6px 0"><span>${esc(b.name||u)}</span><button onclick="admUnban('${u}')">Aufheben</button></div>`).join(''):''))
  +card('♻️ Spielstand wiederherstellen',m('Wähle eine zuvor heruntergeladene Sicherung. Der aktuelle Stand wird überschrieben.')+`<input id="admF" type="file" accept=".json,application/json" style="margin-bottom:8px;width:100%"><button class="bad" onclick="admRestore()">Wiederherstellen</button>`)}
