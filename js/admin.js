/* Admin-Bereich: Liga pausieren, Verein freigeben, Geld korrigieren */
let ADM=null;
const isAdm=()=>!!ADM&&ADM===me;
const admClaim=()=>guard(async()=>{const r=await db.doc('config/admin').get();if(r.exists&&r.data().uid)throw new Error('Es gibt schon einen Admin');await db.doc('config/admin').set({uid:me,ts:Date.now()});toast('Du bist jetzt Admin')});
const admPause=v=>guard(async()=>{if(!isAdm())return;const ref=db.doc('game/state'),st=(await ref.get()).data();if(v)await ref.update({paused:true});else{const draft=(await db.doc('draft/state').get()).data();if(st.md===1&&!hcPrepPeriod(st)&&draft?.status==='done')await ref.update({paused:false,...hcPrepSchedule(st.season)});else{const earliest=Math.max(Date.now()+PRE,hcPrepEarliest(st));const next=hcPrepPeriod(st)&&st.nextSim>=earliest?st.nextSim:nextKO(earliest-1);await ref.update({paused:false,nextSim:next})}}toast(v?'Liga pausiert':'Liga fortgesetzt');await admAudit(v?'Liga pausiert':'Liga fortgesetzt','Liga')});
const admFree=(id,owner)=>guard(async()=>{if(!isAdm())return;const ref=db.doc('clubs/'+id),c=(await ref.get()).data();if(!c?.owner||(owner&&c.owner!==owner))throw new Error('Der Manager hat gewechselt. Bitte neu auswählen.');if(!confirm('Verein '+c.name+' vom Manager lösen und dem Computer geben?'))return;if((await ref.get()).data()?.owner!==c.owner)throw new Error('Der Manager hat gewechselt. Bitte neu auswählen.');await ref.update({owner:'',mgr:''});toast('Verein freigegeben');await admAudit('Verein freigegeben',c.name,c.mgr||'Manager')});
const admMoney=()=>guard(async()=>{if(!isAdm())return;const id=$('#admC').value,v=Math.round(parseFloat(($('#admM').value||'').replace(',','.'))*1e6);if(!id||!v)throw new Error('Verein und Betrag in Mio. wählen');const cur=(await db.doc('clubs/'+id).get()).data();await db.doc('clubs/'+id).update({budget:(cur.budget||0)+v});toast((v>0?'+':'')+mio(v)+' für '+cur.name);await admAudit('Budget korrigiert',cur.name,(v>0?'+':'−')+eur(Math.abs(v))+' · vorher '+eur(cur.budget||0)+' → '+eur((cur.budget||0)+v))});
/* Full restart: freeze simulation and draft, surrender every selection and publish
   the lobby only when all 48 clubs have been cleared. Existing logins, admin,
   real-player database and uploaded images are not touched. Retry safely if a
   connection is interrupted halfway through; the former manager names survive. */
const admDraftReset=onDone=>guard(async()=>{
  if(!isAdm())return;
  if(!confirm('Neue Runde starten? Alle Vereine werden freigegeben. Kader, EXP, Spielergebnisse, Tabellen, Pokal, Angebote, Archiv und Vereinsfinanzen werden zurückgesetzt. Jeder Manager wählt seinen Verein neu. Logins und Admin bleiben erhalten.'))return;
  await withLobbyLock(async renew=>{
    const refs=[db.doc('game/lock'),db.doc('game/dlock')],holder=me+':reset:'+Date.now(),held=[],ttlMs=120000;
    try{
      for(const ref of refs){if(!(await ref.acquire({holder,ttlMs})).acquired)throw new Error('Eine Spieltag- oder Draft-Auswertung läuft gerade. Bitte kurz warten und erneut versuchen.');held.push(ref)}
      const refresh=async()=>{await renew();for(const ref of held)if(!(await ref.acquire({holder,ttlMs})).acquired)throw new Error('Neustart unterbrochen. Bitte Neustart erneut ausführen.')};
      const prev=(await db.doc('draft/state').get()).data()||{},state=(await db.doc('game/state').get()).data()||{},fresh=await freshLobbyClubs();
      if(!IDS.every(id=>fresh[id]))throw new Error('Nicht alle Vereine geladen. Bitte erneut versuchen.');
      const remembered=new Map((Array.isArray(prev.managerNames)?prev.managerNames:[]).filter(x=>x&&x.owner&&typeof x.mgr==='string').map(x=>[x.owner,x.mgr]));
      for(const id of IDS){const c=fresh[id];if(c.owner&&typeof c.mgr==='string'&&c.mgr.trim().length>=2)remembered.set(c.owner,c.mgr)}
      const managerNames=[...remembered].map(([owner,mgr])=>({owner,mgr}));
      await db.doc('game/state').update({paused:true});
      await db.doc('draft/state').set({status:'resetting',managerNames});
      for(const col of ['dpicks','matches','cup','offers','friendlies','feed','archive','auction','abids']){
        const docs=(await db.collection(col).get()).docs;
        for(let i=0;i<docs.length;i++){if(i%20===0)await refresh();await db.doc(col+'/'+docs[i].id).delete()}
      }
      for(const path of ['dsets/all','draft/error']){const d=await db.doc(path).get();if(d.exists)await db.doc(path).delete()}
      for(let i=0;i<IDS.length;i++){
        if(i%8===0)await refresh();const id=IDS[i],lg=defLg(id);
        await db.doc('clubs/'+id).update({owner:'',mgr:'',name:RCL[id]?.[0]||fresh[id].name,players:[],lineup:{},bench:[],formation:'442',style:'B',tk:{},hs:{},tr:'N',sp:[],cap:'',pk:'',fk:'',ck:'',fr:null,lg,mg:null,fx:null,fin:null,led:[],installments:[],scPaid:[],wl:[],nt:{},rv:null,budget:lg===1?80000000:lg===3?30000000:50000000});
      }
      for(const path of ['market/pool','market/reserve','game/stars'])await db.doc(path).set({list:[]});
      await db.doc('game/state').set({season:1,md:1,nextSim:9e15,paused:true,interval:60,nst:!!state.nst,fan0:state.fan0??80});
      await refresh();
      await db.doc('draft/state').set({status:'lobby',managerNames});
    }finally{for(const ref of held)try{await ref.acquire({holder,ttlMs:1})}catch(e){console.warn('Neustart-Sperre läuft automatisch ab.',e.message)}}
  },120000);
  dSel=null;cf=null;tab='claim';ADMV=ADMA=null;
  toast('Neue Runde: Alle Vereine sind frei zur Auswahl.');await admAudit('Draft zurückgesetzt','Liga','Spielstände zurückgesetzt und alle Vereine freigegeben');if(typeof onDone==='function')onDone();
});
const admNs=()=>guard(async()=>{if(!isAdm())return;const v=!(S&&S.nst);if(!confirm(v?'Neues Stadion-System einschalten? Alle Vereine bekommen 30.000 Plätze (Steh/Sitz/VIP). Empfohlen nur direkt nach einem Reset.':'Neues Stadion-System ausschalten? Es gilt dann wieder das alte Stadion.'))return;await db.doc('game/state').update({nst:v});toast(v?'Neues Stadion-System ist an':'Altes Stadion-System ist wieder an');await admAudit('Stadion-System geändert','Liga',v?'Aktiv':'Inaktiv')});
const admFan=()=>guard(async()=>{if(!isAdm())return;const v=Math.round(+($('#admF').value||'').replace(',','.'));if(!(v>=0&&v<=100))throw new Error('Wert zwischen 0 und 100 eingeben');await db.doc('game/state').update({fan0:v});toast('Start-Fanbeliebtheit: '+v+' %');await admAudit('Start-Fanbeliebtheit geändert','Liga',v+' %')});
const admHTML=()=>{
  if(!ADM)return`<div class="card"><b>🛠 Admin</b><div class="mut" style="margin:6px 0">Es ist noch kein Admin festgelegt. Der Gründer der Liga sollte sich hier eintragen, bevor es jemand anderes tut.</div><button class="pri" onclick="admClaim()">Mich als Admin eintragen</button></div>`;
  if(!isAdm())return`<div class="card"><b>🛠 Admin</b><div class="mut">Nur der Admin kann hier etwas ändern.</div></div>`;
  const hum=IDS.filter(id=>clubs[id].owner),all=IDS.map(id=>`<option value="${id}">${esc(clubs[id].name)}${clubs[id].owner?' · '+esc(clubs[id].mgr||''):''}</option>`).join('');
  return`<div class="card"><b>💾 Datensicherung</b><div class="mut" style="margin:6px 0">Lädt alle Liga-Daten (Vereine, Spielstand, Spiele, Archiv, Pokal) als Datei herunter.</div><button class="pri" onclick="backupAll()">Sicherung herunterladen</button></div><div class="card"><b>🛠 Admin</b><div class="mut" style="margin:6px 0">Liga: <b>${S.paused?'pausiert':'läuft'}</b>. Beim Fortsetzen springt der Spielplan zum nächsten freien Termin, es werden keine Spieltage nachgeholt.</div>${S.paused?`<button class="pri" onclick="admPause(0)">▶ Liga fortsetzen</button>`:`<button onclick="admPause(1)">⏸ Liga pausieren</button>`}</div>`
  +`<div class="card"><b>Stadion-System</b><div class="mut" style="margin:6px 0">Neues Stadion mit Steh-, Sitz- und VIP-Plätzen, Preisen je Kategorie und Zustand. Status: <b>${S&&S.nst?'an':'aus'}</b>. Gilt für alle Vereine, Start 30.000 Plätze. Nur direkt nach einem Reset einschalten.</div>${S&&S.nst?(()=>{const cc=Object.values(clubs).filter(c=>!c.owner&&c.mg);const n=t=>cc.filter(c=>c.mg.cpk===t).length;return`<div class="mut" style="margin-bottom:8px">Computer-Manager: ${n('S')} sparsam, ${n('N')} ausgewogen, ${n('A')} ehrgeizig. Vorstands-Notnetz (Konto unter −10 Mio, dann −5 Mio) bisher ${cc.reduce((a,c)=>a+(c.mg.vn||0),0)}-mal, Aktionen insgesamt ${cc.reduce((a,c)=>a+(c.mg.cpa||0),0)}.</div>`})():''}<button class="${S&&S.nst?'bad':'pri'}" onclick="admNs()">${S&&S.nst?'Ausschalten':'Einschalten'}</button><div class="mut" style="margin:10px 0 6px">Start-Fanbeliebtheit für Manager-Vereine (gilt bei Neustart, Standard 80 %):</div><div class="row" style="gap:8px"><input id="admF" inputmode="numeric" value="${(S&&S.fan0)||80}" style="width:80px"><button onclick="admFan()">Speichern</button></div></div>`
  +(typeof admRq==='function'?admRq():'')
  +adm2HTML()+admSystemCards()+`<div class="card"><b>Geld korrigieren</b><div class="mut" style="margin:6px 0">Betrag in Mio. €, negativ zum Abziehen.</div><select id="admC" style="width:100%;margin-bottom:8px">${all}</select><input id="admM" inputmode="decimal" placeholder="z. B. 2 oder -1,5" style="width:100%;box-sizing:border-box;margin-bottom:8px"><button class="pri" onclick="admMoney()">Buchen</button></div>`};

/* Admin HUD: categories, compact action list, then a single focused form. */
let ADMV=null,ADMA=null;
const admScroll=()=>window.scrollTo(0,0);
const admBack=()=>{ADMV=null;ADMA=null;render();admScroll()},admOpen=k=>{ADMV=k;ADMA=null;render();admScroll()},admTool=t=>{ADMA=t;render();admScroll();if(t==='Admin-Protokoll')admAuditRefresh();if(t==='Systemstatus')admSystemRefresh()};
const ADG=[
  ['liga','trophy','Liga & Spielbetrieb','Spieltage, Status und Nachrichten',['Admin','Spieltag','Ankündigung an alle']],
  ['vereine','people','Vereine & Manager','Namen, Moderation und Freigaben',['Vereine','Manager verwalten']],
  ['spieler','pitch','Spieler','Spielerdaten und Potenziale',['Spieler eintragen','Spieler bearbeiten oder löschen','Potenziale und Marktwerte']],
  ['markt','transfer','Transfermarkt & Auktionen','Marktregeln und Auktionen',['Mindestgebot','Auktion starten']],
  ['finanzen','stadium','Stadion & Finanzen','Budget und Stadionverwaltung',['Geld korrigieren','Stadion-System','Rückbau-Anträge']],
  ['daten','file','Daten & Neustart','Sicherung, Wiederherstellung und Reset',['Datensicherung','Spielstand wiederherstellen','Neue Runde starten']],
  ['system','settings','System & Protokolle','Spielbetrieb, Diagnosen und Änderungen',['Systemstatus','Admin-Protokoll','Wechsel-Protokoll']]
];
const ADINFO={
  'Admin':['Ligastatus','Liga pausieren oder fortsetzen','live'],
  'Spieltag':['Spieltag','Anpfiff verschieben oder vorziehen','calendar'],
  'Ankündigung an alle':['Ankündigungen','Nachricht für alle Manager','bell'],
  'Vereine':['Verein umbenennen','Vereinsnamen bearbeiten','stadium'],
  'Manager verwalten':['Manager verwalten','Namen, Freigaben, Verwarnungen und Sperren','people'],
  'Spieler eintragen':['Spieler eintragen','Neue Spieler erfassen','pitch'],
  'Spieler bearbeiten oder löschen':['Spieler bearbeiten oder löschen','Spielerdaten korrigieren','search'],
  'Potenziale und Marktwerte':['Potenziale & Marktwerte','Werte neu berechnen','trend',' caution'],
  'Mindestgebot':['Mindestgebot','Gebotsschritte festlegen','cash'],
  'Auktion starten':['Auktion starten','Spieler versteigern','star'],
  'Geld korrigieren':['Geld korrigieren','Vereinsbudget buchen','cash'],
  'Stadion-System':['Stadion-System','Stadionmodell und Fanbeliebtheit','stadium'],
  'Rückbau-Anträge':['Rückbau-Anträge','Anträge bearbeiten','file'],
  'Datensicherung':['Datensicherung','Spielstand herunterladen','file'],
  'Spielstand wiederherstellen':['Spielstand wiederherstellen','Aktuellen Stand überschreiben','file',' caution'],
  'Neue Runde starten':['Neue Runde starten','Geführter Neustart','calendar',' caution'],
  'Systemstatus':['Systemstatus','Spieltermine und Datenprüfung','live'],
  'Admin-Protokoll':['Admin-Protokoll','Ausgeführte Admin-Änderungen','file'],
  'Wechsel-Protokoll':['Wechsel-Protokoll','Spielerwechsel nachvollziehen','transfer']
};
function admTiles(){
  const h=admHTML();if(!ADM||!isAdm()){ADMV=null;ADMA=null;return h}
  const d=document.createElement('div');d.innerHTML=h;
  const cs=[...d.children],EM=/^(\p{Extended_Pictographic}\uFE0F?|\p{Emoji_Presentation})\s*/u,tt=c=>{const b=c.querySelector('b');return(b?b.textContent.trim():'Weiteres').replace(EM,'')};
  const gr=ADG.map(([k,ic,nm,desc,ts])=>({k,ic,nm,desc,cs:ts.flatMap(t=>cs.filter(c=>tt(c)===t))}));
  const used=new Set(gr.flatMap(g=>g.cs)),rest=cs.filter(c=>!used.has(c));if(rest.length)gr.push({k:'rest',ic:'settings',nm:'Weitere Funktionen',desc:'Sonstige Einstellungen',cs:rest});
  const G=gr.filter(g=>g.cs.length),g=G.find(x=>x.k===ADMV);
  const wrap=h=>`<div class="admin-hud">${h}</div>`;
  const back=(label,action)=>`<button type="button" class="admin-back" onclick="${action}">${hcI('back')} ${esc(label)}</button>`;
  if(g){
    const c=g.cs.find(x=>tt(x)===ADMA);
    if(c){const t=tt(c),[name,desc,ico,caution]=ADINFO[t]||[t,'','settings'];
      return wrap(`<div class="admin-breadcrumb">${back('Admin','admBack()')}${back(g.nm,`admOpen('${g.k}')`)}</div><div class="admin-section-head"><span class="admin-symbol${caution||''}">${hcI(ico)}</span><div><h2>${esc(name)}</h2><p>${esc(desc)}</p></div></div><div class="admin-form${caution||''}">${c.outerHTML}</div>`)}
    ADMA=null;
    return wrap(`<div class="admin-breadcrumb">${back('Admin','admBack()')}</div><div class="admin-section-head"><span class="admin-symbol">${hcI(g.ic)}</span><div><h2>${esc(g.nm)}</h2><p>${esc(g.desc)}</p></div></div><div class="admin-actions">${g.cs.map(c=>{const t=tt(c),[name,desc,ico,caution]=ADINFO[t]||[t,'','settings'];return`<button type="button" class="admin-action${caution||''}" data-action="${esc(t)}" onclick="admTool(this.dataset.action)"><span class="admin-symbol">${hcI(ico)}</span><span class="admin-copy"><strong>${esc(name)}</strong><small>${esc(desc)}</small></span>${hcI('arrow')}</button>`}).join('')}</div>`)}
  ADMV=null;ADMA=null;
  const phase=D&&D.status==='lobby'?'Draft-Lobby':D&&D.status==='running'?'Draft läuft':S&&S.paused?'Liga pausiert':S&&S.nextSim<8e15?'Liga läuft':'Nicht gestartet';
  const humans=Object.values(clubs).filter(c=>c.owner).length;
  const requests=Object.values(clubs).reduce((n,c)=>n+(c.mg?.rq?.length||0),0);
  return wrap(`<div class="admin-overview"><div class="admin-eyebrow">${hcI('settings')} LIGAVERWALTUNG</div><div class="admin-metrics"><div><small>Status</small><strong class="admin-status">${esc(phase)}</strong></div><div><small>Manager</small><strong>${humans}</strong></div><div><small>Rückbau-Anträge</small><strong>${requests}</strong></div></div></div><div class="admin-grid">${G.map(g=>`<button type="button" class="admin-tile${g.k==='daten'?' caution':''}" onclick="admOpen('${g.k}')"><span class="admin-tile-top"><span class="admin-symbol">${hcI(g.ic)}</span><small>${g.cs.length} Funktionen</small></span><strong>${esc(g.nm)}</strong><span class="admin-tile-desc">${esc(g.desc)}</span>${hcI('arrow')}</button>`).join('')}</div>`)}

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
  if(cur!=null&&cs[cur]){const c=cs[cur];if(c.tagName==='DETAILS')c.open=true;return`<div class="row hc-detail-back"><button class="clean-back" onclick="tvBack('${key}')">${hcI('back')} ${key==='mgfin'?'Finanzen':'Übersicht'}</button></div>`+c.outerHTML.replace('<details','<details open')}
  TV[key]=null;
  const umf=[];
  const grid=cs.map((c,i)=>{const{t,s}=info(c);if(key==='mgst'&&t==='Umfeld'){umf.push(umfTile(i));return''}const ic=hcI((TIC.find(([r])=>r.test(t))||[0,'file'])[1]);return`<button class="atl" onclick="tvOpen('${key}',${i})"><span class="ati">${ic}</span><span class="atn">${esc(t)}</span><span class="ats">${esc(s)}</span></button>`}).join('');
  return (key==='mgfin'?(window._finTop||''):'')+intro.map(e=>e.outerHTML).join('')+`<div class="atg">${grid}</div>`+(umf.length?`<div class="stg" style="margin-top:9px">${umf.join('')}</div>`:'')}
function umfTile(i){const c=mine(),m=MGD(c),ex=m.st.ex,ks=Object.keys(EXM),tot=ks.reduce((a,k)=>a+EXM[k],0),have=ks.reduce((a,k)=>a+(ex[k]||0),0),bs=ks.filter(k=>m.bd[k]).map(k=>m.bd[k]);
  const seg=[];for(let n=1;n<=tot;n++)seg.push(`<i class="${n<=have?'on':''}"></i>`);
  return`<div class="stt" onclick="tvOpen('mgst',${i})"><div class="sti">${hcI("stadium")}</div><b>Umfeld</b><div class="mut" style="font-size:12.5px">Stufe ${have}/${tot}</div><div class="stp">${seg.join('')}</div>${bs.length?`<div class="stb">🏗 ${bs.length>1?bs.length+' Bauten, '+bdLeft(bs.sort((a,b)=>(a.end||0)-(b.end||0))[0]).replace('noch ','erster in '):bdLeft(bs[0])}</div>`:''}</div>`}

/* Admin-only diagnostics: inspect the current game without mutating it. */
let ALOG={rows:[],loading:false,error:'',loaded:false},ASYS={busy:false,err:'',draft:null,checked:0};
const admDiagRender=title=>{if(isAdm()&&tab==='admin'&&ADMA===title)render()};
const admAudit=async(action,target='',detail='')=>{
  if(!isAdm())return;
  try{await db.adminLogAdd({action:String(action).slice(0,80),target:String(target).slice(0,180),detail:String(detail).slice(0,500)});ALOG.loaded=false;if(tab==='admin'&&ADMA==='Admin-Protokoll')await admAuditRefresh()}
  catch(e){ALOG.error='Eine ausgeführte Änderung konnte nicht protokolliert werden.';console.warn('Admin-Protokoll:',e);toast('Änderung gespeichert, Protokollierung fehlgeschlagen')}
};
async function admAuditRefresh(){if(!isAdm()||ALOG.loading)return;ALOG.loading=true;ALOG.error='';admDiagRender('Admin-Protokoll');try{ALOG.rows=await db.adminLogList();ALOG.loaded=true}catch(e){ALOG.error='Protokoll konnte nicht geladen werden. Bitte erneut versuchen.';ALOG.loaded=false}finally{ALOG.loading=false;admDiagRender('Admin-Protokoll')}}
const admDate=v=>{const d=new Date(v);return Number.isFinite(d.getTime())&&d.getTime()>0&&d.getTime()<8e15?d.toLocaleString('de-DE'):'Noch nicht vorhanden'};
function admDuplicates(){const map=new Map(),add=(p,loc)=>{if(!p||!p.id)return;const x=map.get(p.id)||{id:p.id,name:p.n||p.id,loc:[]};x.loc.push(loc);map.set(p.id,x)};Object.values(clubs).forEach(c=>(c.players||[]).forEach(p=>add(p,c.name)));(pool||[]).forEach(p=>add(p,'Transfermarkt'));(STARQ||[]).forEach(p=>add(p,'Star-Pool'));Object.values(auctions||{}).filter(a=>a&&a.st==='open').forEach(a=>add(a.p,'Laufende Auktion'));return [...map.values()].filter(x=>x.loc.length>1)}
async function admSystemRefresh(){if(!isAdm()||ASYS.busy)return;ASYS.busy=true;ASYS.err='';admDiagRender('Systemstatus');try{const e=await db.doc('draft/error').get();ASYS.draft=e?.data()||null;ASYS.checked=Date.now()}catch(e){ASYS.err='Letzte Draft-Meldung konnte nicht abgefragt werden.'}finally{ASYS.busy=false;admDiagRender('Systemstatus')}}
function admSystemCards(){
  const card=(title,h)=>`<div class="card"><b>${title}</b>${h}</div>`;
  const dup=admDuplicates(),last=Object.values(md||{}).filter(x=>x&&Number.isFinite(x.ko)).sort((a,b)=>b.ko-a.ko)[0],next=S?.nextSim,active=(!D||D.status==='done')&&!S?.paused&&Number.isFinite(next)&&next<8e15,late=active&&Date.now()>next+15*60*1000,missing=IDS.filter(id=>!clubs[id]).length;
  const phase=D?.status==='lobby'?'Draft-Lobby':D?.status==='running'?'Draft läuft':S?.paused?'Liga pausiert':active?'Liga läuft':'Noch nicht gestartet';
  const metric=(label,value,warning=false)=>`<div class="admin-diagnostic${warning?' caution':''}"><small>${esc(label)}</small><strong>${esc(value)}</strong></div>`;
  const system=`<div class="admin-diagnostic-grid">${metric('Spielbetrieb',phase)}${metric('Letzte Simulation',S?.lastSimAt?admDate(S.lastSimAt):last?'Spieltag '+last.md+' · Anpfiff '+admDate(last.ko):'Noch keine Simulation')}${metric('Nächster Anpfiff',Number.isFinite(next)&&next<8e15?admDate(next):'Nicht geplant',late)}${metric('Doppelte Spieler',String(dup.length),dup.length>0)}${metric('Vereine',Object.keys(clubs).length+' / '+IDS.length,missing>0)}${metric('Terminprüfung',late?'Spieltag überfällig':active?'Im Zeitplan':'Noch kein aktiver Spielplan',late)}</div><p class="mut">Momentaufnahme aus den geladenen Daten. Während Draft, Auktionen und Transfers können kurzzeitig Überschneidungen sichtbar sein; im Zweifel erneut prüfen.</p>${dup.length?`<div class="admin-section-divider"><b>Mögliche Mehrfachzuordnungen</b>${dup.slice(0,30).map(x=>`<div class="admin-log-row"><strong>${esc(x.name)}</strong><small>${esc(x.loc.join(' · '))}</small></div>`).join('')}${dup.length>30?`<div class="mut">+ ${dup.length-30} weitere</div>`:''}</div>`:''}${missing?`<div class="warn">${missing} Vereine fehlen in der aktuellen Ansicht.</div>`:''}<div class="admin-section-divider"><b>Letzte gespeicherte Draft-Meldung</b><div class="mut">${ASYS.busy?'Wird geladen…':ASYS.err?esc(ASYS.err):ASYS.draft?.msg?esc(admDate(ASYS.draft.ts)+' · '+ASYS.draft.msg):ASYS.checked?'Keine Meldung vorhanden.':'Noch nicht abgefragt.'}</div><button onclick="admSystemRefresh()" ${ASYS.busy?'disabled':''}>Status aktualisieren</button></div>`;
  const log=`<div class="mut">Die letzten 100 protokollierten Admin-Aktionen ab Einführung dieser Funktion. Frühere Änderungen werden nicht nachträglich erfasst.</div><button onclick="admAuditRefresh()" ${ALOG.loading?'disabled':''}>Aktualisieren</button>${ALOG.error?`<div class="warn">${esc(ALOG.error)}</div>`:''}${ALOG.loading?'<div class="mut">Wird geladen…</div>':ALOG.loaded&&!ALOG.rows.length?'<div class="mut">Noch keine Admin-Aktionen protokolliert.</div>':''}${ALOG.rows.map(e=>`<div class="admin-log-row"><small>${esc(admDate(e.ts))}</small><strong>${esc(e.action)}${e.target?' · '+esc(e.target):''}</strong>${e.detail?`<div class="mut">${esc(e.detail)}</div>`:''}</div>`).join('')}`;
  return card('Systemstatus',system)+card('Admin-Protokoll',log)+xlogHTML();
}
