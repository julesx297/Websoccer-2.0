/* Admin-Bereich: Liga pausieren, Verein freigeben, Geld korrigieren */
let ADM=null;
const isAdm=()=>!!ADM&&ADM===me;
const admClaim=()=>guard(async()=>{const r=await db.doc('config/admin').get();if(r.exists&&r.data().uid)throw new Error('Es gibt schon einen Admin');await db.doc('config/admin').set({uid:me,ts:Date.now()});toast('Du bist jetzt Admin')});
const admPause=v=>guard(async()=>{if(!isAdm())return;if(v)await db.doc('game/state').update({paused:true});else await db.doc('game/state').update({paused:false,nextSim:nextKO(Date.now()+PRE)});toast(v?'Liga pausiert':'Liga läuft weiter, nächster Spieltag: '+new Date(nextKO(Date.now()+PRE)).toLocaleString('de-DE'))});
const admFree=id=>guard(async()=>{if(!isAdm())return;const c=clubs[id];if(!c||!c.owner)return;if(!confirm('Verein '+c.name+' vom Manager lösen und dem Computer geben?'))return;await db.doc('clubs/'+id).update({owner:'',mgr:''});toast('Verein freigegeben')});
const admMoney=()=>guard(async()=>{if(!isAdm())return;const id=$('#admC').value,v=Math.round(parseFloat(($('#admM').value||'').replace(',','.'))*1e6);if(!id||!v)throw new Error('Verein und Betrag in Mio. wählen');const cur=(await db.doc('clubs/'+id).get()).data();await db.doc('clubs/'+id).update({budget:(cur.budget||0)+v});toast((v>0?'+':'')+mio(v)+' für '+cur.name)});
const admDraftReset=()=>guard(async()=>{if(!isAdm())return;if(!confirm('Draft komplett zurücksetzen? Alle Kader werden geleert, der Draft beginnt wieder in der Lobby.'))return;
  await db.doc('draft/state').set({status:'lobby'});
  for(const d of (await db.collection('dpicks').get()).docs)await db.doc('dpicks/'+d.id).delete();
  try{await db.doc('dsets/all').delete()}catch(e){}
  const LG={},own=IDS.filter(id=>clubs[id]&&clubs[id].owner),rest=IDS.filter(id=>!own.includes(id)),want=l=>rest.filter(id=>defLg(id)===l&&!LG[id]);
  own.forEach(id=>LG[id]=2);let n2=own.length;want(2).forEach(id=>{if(n2<LSZ){LG[id]=2;n2++}});rest.filter(id=>!LG[id]&&n2<LSZ).forEach(id=>{LG[id]=2;n2++});
  let n1=0;rest.filter(id=>!LG[id]).forEach(id=>{if(n1<LSZ&&defLg(id)!==3){LG[id]=1;n1++}});rest.filter(id=>!LG[id]).forEach(id=>{if(n1<LSZ){LG[id]=1;n1++}else LG[id]=3});
  for(const id of IDS){await db.doc('clubs/'+id).update({players:[],lineup:{},bench:[],sp:[],cap:'',pk:'',fk:'',fr:null,lg:LG[id]})}
  await db.doc('market/pool').set({list:[]});await db.doc('game/state').set({season:1,md:1,nextSim:9e15,interval:60});
  dSel=null;toast('Draft zurückgesetzt, du kannst ihn in der Lobby neu starten')});
const admHTML=()=>{
  if(!ADM)return`<div class="card"><b>🛠 Admin</b><div class="mut" style="margin:6px 0">Es ist noch kein Admin festgelegt. Der Gründer der Liga sollte sich hier eintragen, bevor es jemand anderes tut.</div><button class="pri" onclick="admClaim()">Mich als Admin eintragen</button></div>`;
  if(!isAdm())return`<div class="card"><b>🛠 Admin</b><div class="mut">Nur der Admin kann hier etwas ändern.</div></div>`;
  const hum=IDS.filter(id=>clubs[id].owner),all=IDS.map(id=>`<option value="${id}">${esc(clubs[id].name)}${clubs[id].owner?' · '+esc(clubs[id].mgr||''):''}</option>`).join('');
  return`<div class="card"><b>💾 Datensicherung</b><div class="mut" style="margin:6px 0">Lädt alle Liga-Daten (Vereine, Spielstand, Spiele, Archiv, Pokal) als Datei herunter.</div><button class="pri" onclick="backupAll()">Sicherung herunterladen</button></div><div class="card"><b>🛠 Admin</b><div class="mut" style="margin:6px 0">Liga: <b>${S.paused?'pausiert':'läuft'}</b>. Beim Fortsetzen springt der Spielplan zum nächsten freien Termin, es werden keine Spieltage nachgeholt.</div>${S.paused?`<button class="pri" onclick="admPause(0)">▶ Liga fortsetzen</button>`:`<button onclick="admPause(1)">⏸ Liga pausieren</button>`}</div>`
  +`<div class="card"><b>Draft zurücksetzen</b><div class="mut" style="margin:6px 0">Leert alle Kader und setzt den Draft zurück in die Lobby. Die Vereine und Manager bleiben.</div><button class="bad" onclick="admDraftReset()">Draft zurücksetzen</button></div>`
  +`<div class="card"><b>Verein freigeben</b><div class="mut" style="margin:6px 0">Löst einen Manager (z. B. wegen Inaktivität) vom Verein. Der Computer übernimmt.</div>`+(hum.length?hum.map(id=>`<div class="row" style="justify-content:space-between;padding:6px 0"><span>${cn(id)} <span class="mut">(${esc(clubs[id].mgr||'')})</span></span><button onclick="admFree('${id}')">Freigeben</button></div>`).join(''):'<div class="mut">Keine Manager-Vereine.</div>')+`</div>`
  +adm2HTML()+`<div class="card"><b>Geld korrigieren</b><div class="mut" style="margin:6px 0">Betrag in Mio. €, negativ zum Abziehen.</div><select id="admC" style="width:100%;margin-bottom:8px">${all}</select><input id="admM" inputmode="decimal" placeholder="z. B. 2 oder -1,5" style="width:100%;box-sizing:border-box;margin-bottom:8px"><button class="pri" onclick="admMoney()">Buchen</button></div>`};
