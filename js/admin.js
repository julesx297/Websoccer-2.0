/* Admin-Bereich: Liga pausieren, Verein freigeben, Geld korrigieren */
let ADM=null;
const isAdm=()=>!!ADM&&ADM===me;
const admClaim=()=>guard(async()=>{const r=await db.doc('config/admin').get();if(r.exists&&r.data().uid)throw new Error('Es gibt schon einen Admin');await db.doc('config/admin').set({uid:me,ts:Date.now()});toast('Du bist jetzt Admin')});
const admPause=v=>guard(async()=>{if(!isAdm())return;if(v)await db.doc('game/state').update({paused:true});else await db.doc('game/state').update({paused:false,nextSim:nextKO(Date.now()+PRE)});toast(v?'Liga pausiert':'Liga läuft weiter, nächster Spieltag: '+new Date(nextKO(Date.now()+PRE)).toLocaleString('de-DE'))});
const admFree=id=>guard(async()=>{if(!isAdm())return;const c=clubs[id];if(!c||!c.owner)return;if(!confirm('Verein '+c.name+' vom Manager lösen und dem Computer geben?'))return;await db.doc('clubs/'+id).update({owner:'',mgr:''});toast('Verein freigegeben')});
const admMoney=()=>guard(async()=>{if(!isAdm())return;const id=$('#admC').value,v=Math.round(parseFloat(($('#admM').value||'').replace(',','.'))*1e6);if(!id||!v)throw new Error('Verein und Betrag in Mio. wählen');const cur=(await db.doc('clubs/'+id).get()).data();await db.doc('clubs/'+id).update({budget:(cur.budget||0)+v});toast((v>0?'+':'')+mio(v)+' für '+cur.name)});
const admDraftReset=()=>guard(async()=>{if(!isAdm())return;if(!confirm('Alles zurücksetzen? Der Draft wird abgebrochen und beginnt wieder in der Lobby. Alle Kader, Spielergebnisse, Tabellen, Pokal, Angebote, Archiv und Vereinsfinanzen werden gelöscht. Deine Vereine bleiben bestehen.'))return;
  await db.doc('draft/state').set({status:'lobby'});
  for(const d of (await db.collection('dpicks').get()).docs)await db.doc('dpicks/'+d.id).delete();
  try{await db.doc('dsets/all').delete()}catch(e){}
  for(const col of ['matches','cup','offers','friendlies','feed','archive','auction','abids']){try{for(const d of (await db.collection(col).get()).docs)await db.doc(col+'/'+d.id).delete()}catch(e){console.error(col,e)}}
  const LG={},own=IDS.filter(id=>clubs[id]&&clubs[id].owner),rest=IDS.filter(id=>!own.includes(id)),want=l=>rest.filter(id=>defLg(id)===l&&!LG[id]);
  own.forEach(id=>LG[id]=2);let n2=own.length;want(2).forEach(id=>{if(n2<LSZ){LG[id]=2;n2++}});rest.filter(id=>!LG[id]&&n2<LSZ).forEach(id=>{LG[id]=2;n2++});
  let n1=0;rest.filter(id=>!LG[id]).forEach(id=>{if(n1<LSZ&&defLg(id)!==3){LG[id]=1;n1++}});rest.filter(id=>!LG[id]).forEach(id=>{if(n1<LSZ){LG[id]=1;n1++}else LG[id]=3});
  for(const id of IDS){await db.doc('clubs/'+id).update({players:[],lineup:{},bench:[],sp:[],cap:'',pk:'',fk:'',fr:null,lg:LG[id],mg:null,fx:null,fin:null,led:[],budget:LG[id]===1?80000000:LG[id]===3?30000000:50000000})}
  await db.doc('market/pool').set({list:[]});await db.doc('game/state').set({season:1,md:1,nextSim:9e15,interval:60,nst:!!(S&&S.nst),fan0:(S&&S.fan0)||80});
  dSel=null;toast('Draft zurückgesetzt, du kannst ihn in der Lobby neu starten')});
const admNs=()=>guard(async()=>{if(!isAdm())return;const v=!(S&&S.nst);if(!confirm(v?'Neues Stadion-System einschalten? Alle Vereine bekommen 30.000 Plätze (Steh/Sitz/VIP). Empfohlen nur direkt nach einem Reset.':'Neues Stadion-System ausschalten? Es gilt dann wieder das alte Stadion.'))return;await db.doc('game/state').update({nst:v});toast(v?'Neues Stadion-System ist an':'Altes Stadion-System ist wieder an')});
const admFan=()=>guard(async()=>{if(!isAdm())return;const v=Math.round(+($('#admF').value||'').replace(',','.'));if(!(v>=0&&v<=100))throw new Error('Wert zwischen 0 und 100 eingeben');await db.doc('game/state').update({fan0:v});toast('Start-Fanbeliebtheit: '+v+' %')});
const admHTML=()=>{
  if(!ADM)return`<div class="card"><b>🛠 Admin</b><div class="mut" style="margin:6px 0">Es ist noch kein Admin festgelegt. Der Gründer der Liga sollte sich hier eintragen, bevor es jemand anderes tut.</div><button class="pri" onclick="admClaim()">Mich als Admin eintragen</button></div>`;
  if(!isAdm())return`<div class="card"><b>🛠 Admin</b><div class="mut">Nur der Admin kann hier etwas ändern.</div></div>`;
  const hum=IDS.filter(id=>clubs[id].owner),all=IDS.map(id=>`<option value="${id}">${esc(clubs[id].name)}${clubs[id].owner?' · '+esc(clubs[id].mgr||''):''}</option>`).join('');
  return`<div class="card"><b>💾 Datensicherung</b><div class="mut" style="margin:6px 0">Lädt alle Liga-Daten (Vereine, Spielstand, Spiele, Archiv, Pokal) als Datei herunter.</div><button class="pri" onclick="backupAll()">Sicherung herunterladen</button></div><div class="card"><b>🛠 Admin</b><div class="mut" style="margin:6px 0">Liga: <b>${S.paused?'pausiert':'läuft'}</b>. Beim Fortsetzen springt der Spielplan zum nächsten freien Termin, es werden keine Spieltage nachgeholt.</div>${S.paused?`<button class="pri" onclick="admPause(0)">▶ Liga fortsetzen</button>`:`<button onclick="admPause(1)">⏸ Liga pausieren</button>`}</div>`
  +`<div class="card"><b>Draft zurücksetzen</b><div class="mut" style="margin:6px 0">Leert alle Kader und setzt den Draft zurück in die Lobby. Die Vereine und Manager bleiben.</div><button class="bad" onclick="admDraftReset()">Draft zurücksetzen</button></div>`
  +`<div class="card"><b>Verein freigeben</b><div class="mut" style="margin:6px 0">Löst einen Manager (z. B. wegen Inaktivität) vom Verein. Der Computer übernimmt.</div>`+(hum.length?hum.map(id=>`<div class="row" style="justify-content:space-between;padding:6px 0"><span>${cn(id)} <span class="mut">(${esc(clubs[id].mgr||'')})</span></span><button onclick="admFree('${id}')">Freigeben</button></div>`).join(''):'<div class="mut">Keine Manager-Vereine.</div>')+`</div>`
  +`<div class="card"><b>Stadion-System</b><div class="mut" style="margin:6px 0">Neues Stadion mit Steh-, Sitz- und VIP-Plätzen, Preisen je Kategorie und Zustand. Status: <b>${S&&S.nst?'an':'aus'}</b>. Gilt für alle Vereine, Start 30.000 Plätze. Nur direkt nach einem Reset einschalten.</div>${S&&S.nst?(()=>{const cc=Object.values(clubs).filter(c=>!c.owner&&c.mg);const n=t=>cc.filter(c=>c.mg.cpk===t).length;return`<div class="mut" style="margin-bottom:8px">Computer-Manager: ${n('S')} sparsam, ${n('N')} ausgewogen, ${n('A')} ehrgeizig. Vorstands-Notnetz (Konto unter −10 Mio, dann −5 Mio) bisher ${cc.reduce((a,c)=>a+(c.mg.vn||0),0)}-mal, Aktionen insgesamt ${cc.reduce((a,c)=>a+(c.mg.cpa||0),0)}.</div>`})():''}<button class="${S&&S.nst?'bad':'pri'}" onclick="admNs()">${S&&S.nst?'Ausschalten':'Einschalten'}</button><div class="mut" style="margin:10px 0 6px">Start-Fanbeliebtheit für Manager-Vereine (gilt bei Neustart, Standard 80 %):</div><div class="row" style="gap:8px"><input id="admF" inputmode="numeric" value="${(S&&S.fan0)||80}" style="width:80px"><button onclick="admFan()">Speichern</button></div></div>`
  +(typeof admRq==='function'?admRq():'')
  +adm2HTML()+`<div class="card"><b>Geld korrigieren</b><div class="mut" style="margin:6px 0">Betrag in Mio. €, negativ zum Abziehen.</div><select id="admC" style="width:100%;margin-bottom:8px">${all}</select><input id="admM" inputmode="decimal" placeholder="z. B. 2 oder -1,5" style="width:100%;box-sizing:border-box;margin-bottom:8px"><button class="pri" onclick="admMoney()">Buchen</button></div>`};

/* Admin als Kacheln: Karten in 5 Gruppen zusammengefasst, Antippen öffnet die Gruppe */
let ADMV=null;
const admBack=()=>{ADMV=null;render()},admOpen=k=>{ADMV=k;render();window.scrollTo(0,0)};
const ADG=[['liga','🏆','Liga',['Admin','Spieltag','Neue Runde starten','Ankündigung an alle','Stadion-System']],['vereine','🏟️','Vereine',['Vereine','Managername ändern','Rückbau-Anträge','Verein freigeben','Verwarnen und sperren','Geld korrigieren']],['spieler','⚽','Spieler',['Spieler eintragen','Spieler bearbeiten oder löschen','Porträts','Potenziale und Marktwerte']],['markt','🛒','Markt',['Transfermarkt','Mindestgebot','Auktion starten']],['daten','💾','Daten',['Datensicherung','Spielstand wiederherstellen','Draft zurücksetzen']]];
function admTiles(){
  const h=admHTML();if(!ADM||!isAdm())return h;
  const d=document.createElement('div');d.innerHTML=h;
  const cs=[...d.children],EM=/^(\p{Extended_Pictographic}\uFE0F?|\p{Emoji_Presentation})\s*/u,tt=c=>{const b=c.querySelector('b');return(b?b.textContent.trim():'Weiteres').replace(EM,'')};
  const gr=ADG.map(([k,ic,nm,ts])=>({k,ic,nm,cs:ts.flatMap(t=>cs.filter(c=>tt(c)===t))}));
  const used=new Set(gr.flatMap(g=>g.cs)),rest=cs.filter(c=>!used.has(c));if(rest.length)gr.push({k:'rest',ic:'🧰',nm:'Weiteres',cs:rest});
  const G=gr.filter(g=>g.cs.length);
  if(ADMV!==null){const g=G.find(x=>x.k===ADMV);if(g)return`<div class="row" style="margin-bottom:8px"><button onclick="admBack()">‹ Admin</button></div>`+g.cs.map(c=>c.outerHTML).join('');ADMV=null}
  return`<div class="atg atg2">${G.map(g=>`<button class="atl" onclick="admOpen('${g.k}')"><span class="ati">${hcI(({liga:"trophy",vereine:"stadium",spieler:"people",markt:"transfer",daten:"file",rest:"settings"})[g.k]||"settings")}</span><span class="atn">${g.nm}</span><span class="ats">${g.cs.length} Bereiche</span></button>`).join('')}</div>`}

/* Kachel-Übersicht für Verein-Seiten (Sponsoren, Stadion, Finanzen): jede Karte wird eine Kachel */
const TV={},tvBack=k=>{TV[k]=null;render()},tvOpen=(k,i)=>{TV[k]=i;render();window.scrollTo(0,0)};
const TIC=[[/vorstand|ziel/i,'trophy'],[/rival/i,'people'],[/neuig/i,'file'],[/trikot|ärmel|bande|ausrüster|sponsor/i,'star'],[/ticket|fan/i,'people'],[/ausbau|stadion/i,'stadium'],[/konto|gehalt|kredit/i,'cash'],[/letzter|auszug/i,'file'],[/prognose/i,'trend']];
function ovHub(h){const d=document.createElement('div');d.innerHTML=h;const k=[...d.children];let n=1;if(k[1]&&!k[1].querySelector('b'))n=2;
  const head=k.slice(0,n).map(e=>e.outerHTML).join('');
  return head+k.slice(n).map((e,i)=>{const b=e.querySelector('b'),t=(b?b.textContent:'Ziele festlegen').replace(/^Vorstand · /,'').replace(/^Ziel: /,'Ziel ').trim();
    return e.classList.contains('card')?acc('ov'+i+t.slice(0,6),t,e.innerHTML.replace(/<b>[^<]*<\/b>/,'')):e.outerHTML}).join('')}
function tileHub(h,key){
  const d=document.createElement('div');d.innerHTML=h;
  const all=[...d.children],cs=all.filter(c=>c.classList.contains('card')),intro=all.filter(c=>!c.classList.contains('card')&&c.classList.contains('mut'));
  if(!cs.length)return h;
  const tx=e=>e?e.textContent.replace(/\s+/g,' ').trim():'';
  const info=c=>{let t='',s='';
    if(c.tagName==='DETAILS'){const sm=c.querySelector('summary'),sp=sm&&sm.querySelector('span');t=sm&&sm.firstChild?sm.firstChild.textContent.trim():'';s=tx(sp)}
    else{const bs=c.querySelectorAll('b');
      if(bs.length){t=tx(bs[0]);const sn=c.querySelector('.spn');s=sn?tx(sn):(bs[1]&&bs[1].parentElement===bs[0].parentElement?tx(bs[1]):tx(c.querySelector('b ~ span.mut')));if(!s)s=tx(c.querySelector('div[style*="font-size:2"]'))}
      else{const k=[...c.children];t=tx(k[0]);s=k[1]&&tx(k[1]).length<=24?tx(k[1]):''}}
    t=(t||'Weiteres').replace('Prognose pro Spieltag','Prognose');s=s.replace(/ · \d+ Angebote?/,'').replace('noch frei','frei').replace(/ pro Spiel(tag)?/,'/Spiel');return{t,s}};
  const cur=TV[key];
  if(cur!=null&&cs[cur]){const c=cs[cur];if(c.tagName==='DETAILS')c.open=true;return`<div class="row" style="margin-bottom:8px"><button onclick="tvBack('${key}')">‹ Zurück</button></div>`+c.outerHTML.replace('<details','<details open')}
  TV[key]=null;
  const umf=[];
  const grid=cs.map((c,i)=>{const{t,s}=info(c);if(key==='mgst'&&t==='Umfeld'){umf.push(umfTile(i));return''}const ic=hcI((TIC.find(([r])=>r.test(t))||[0,'file'])[1]);return`<button class="atl" onclick="tvOpen('${key}',${i})"><span class="ati">${ic}</span><span class="atn">${esc(t)}</span><span class="ats">${esc(s)}</span></button>`}).join('');
  return (key==='mgfin'?(window._finTop||''):'')+intro.map(e=>e.outerHTML).join('')+`<div class="atg">${grid}</div>`+(umf.length?`<div class="stg" style="margin-top:9px">${umf.join('')}</div>`:'')}
function umfTile(i){const c=mine(),m=MGD(c),ex=m.st.ex,ks=Object.keys(EXM),tot=ks.reduce((a,k)=>a+EXM[k],0),have=ks.reduce((a,k)=>a+(ex[k]||0),0),bs=ks.filter(k=>m.bd[k]).map(k=>m.bd[k]);
  const seg=[];for(let n=1;n<=tot;n++)seg.push(`<i class="${n<=have?'on':''}"></i>`);
  return`<div class="stt" onclick="tvOpen('mgst',${i})"><div class="sti">${hcI("stadium")}</div><b>Umfeld</b><div class="mut" style="font-size:12.5px">Stufe ${have}/${tot}</div><div class="stp">${seg.join('')}</div>${bs.length?`<div class="stb">🏗 ${bs.length>1?bs.length+' Bauten, '+bdLeft(bs.sort((a,b)=>(a.end||0)-(b.end||0))[0]).replace('noch ','erster in '):bdLeft(bs[0])}</div>`:''}</div>`}
