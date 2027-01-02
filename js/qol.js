/* Komfort: Aufstellungen speichern, Beste Elf, Rückgängig, Kaderfilter, Beobachtungsliste, Einstellungen */
const LUK=['formation','lineup','bench','style','rl'];
/* ---- Rückgängig ---- */
const UNDO={0:[],1:[]};
function undoPush(){try{const c=mine();if(!c)return;const f=luGet(c),s={};LUK.forEach(k=>s[k]=JSON.parse(JSON.stringify(f[k]===undefined?(k==='lineup'||k==='rl'?{}:k==='bench'?[]:null):f[k])));const u=UNDO[FM?1:0];u.push(s);if(u.length>10)u.shift()}catch(e){}}
const undoLU=()=>guard(async()=>{const u=UNDO[FM?1:0],s=u.pop();if(!s)return;window._noUndo=1;try{await luUpd(s)}finally{window._noUndo=0}toast('Rückgängig gemacht');render()});
const undoBar=()=>UNDO[FM?1:0].length?`<div style="margin:0 0 10px"><button onclick="undoLU()">↶ Letzte Änderung rückgängig (${UNDO[FM?1:0].length})</button></div>`:'';
/* ---- Beste Elf ---- */
function bestXI(c,all){if(all){let top=null;Object.keys(FORM).forEach(f=>{const c2=Object.assign({},c,{formation:f,rl:f===c.formation?c.rl:{}}),b=bestXI(c2),tot=Object.values(b.lineup).reduce((a,id)=>{const p=c.players.find(q=>q.id===id),x=slotsOf(c2).find(z=>b.lineup[z.key]===id);return a+(p&&x?efs(p,x.role):0)},0);if(!top||tot>top.tot+.001)top={tot,f,b:Object.assign(b,{formation:f,rl:c2.rl||{}})}});return top.b}
  const sl=slotsOf(c),used=new Set(),map={},pr=[];
  c.players.filter(p=>avail(p)).forEach(p=>sl.forEach(x=>pr.push([efs(p,x.role),p,x])));
  pr.sort((a,b)=>b[0]-a[0]);const got=new Set();
  pr.forEach(([v,p,x])=>{if(used.has(p.id)||got.has(x.key))return;used.add(p.id);got.add(x.key);map[x.key]=p.id});
  const rest=c.players.filter(p=>avail(p)&&!used.has(p.id)).sort((a,b)=>b.s-a.s),bench=[];
  const gk=rest.find(p=>p.p==='GK');if(gk)bench.push(gk.id);
  rest.forEach(p=>{if(bench.length<5&&!bench.includes(p.id))bench.push(p.id)});
  return{lineup:map,bench}}
const bestElf=()=>guard(async()=>{const c=vc(mine());undoPush();const b=bestXI(c,1),fn=b.formation!==c.formation;window._noUndo=1;try{await luUpd(b)}finally{window._noUndo=0}sel='';toast('Beste Elf gesetzt'+(fn?' (Formation '+String(b.formation).split('').join('-')+')':'')+'. Mit „Rückgängig“ kannst du zurück.');render()});
/* ---- Gespeicherte Aufstellungen ---- */
const PRE_MAX=6;
const preSave=()=>guard(async()=>{const c=mine(),n=(prompt('Name der Aufstellung','')||'').trim().slice(0,20);if(!n)return;const f=luGet(c),pre=(c.pre||[]).slice();if(pre.length>=PRE_MAX)throw new Error('Maximal '+PRE_MAX+' Aufstellungen. Lösche zuerst eine.');const s={n};LUK.forEach(k=>s[k]=JSON.parse(JSON.stringify(f[k]===undefined?(k==='lineup'||k==='rl'?{}:k==='bench'?[]:null):f[k])));pre.push(s);await db.doc('clubs/'+c.id).update({pre});toast('Aufstellung gespeichert');render()});
const preLoad=i=>guard(async()=>{const c=mine(),s=(c.pre||[])[i];if(!s)return;undoPush();const p={};LUK.forEach(k=>p[k]=s[k]);const ids=new Set(c.players.map(x=>x.id));p.lineup=Object.fromEntries(Object.entries(p.lineup||{}).filter(([k,v])=>ids.has(v)));p.bench=(p.bench||[]).filter(v=>ids.has(v));window._noUndo=1;try{await luUpd(p)}finally{window._noUndo=0}sel='';toast('„'+s.n+'“ geladen. Gesperrte oder verkaufte Spieler fehlen ggf.');render()});
const preDel=i=>guard(async()=>{const c=mine(),pre=(c.pre||[]).slice();if(!pre[i]||!confirm('„'+pre[i].n+'“ löschen?'))return;pre.splice(i,1);await db.doc('clubs/'+c.id).update({pre});render()});
const copyMode=()=>guard(async()=>{const c=mine(),cur=cp((await db.doc('clubs/'+c.id).get()).data()),src=FM?Object.assign(FDEF(cur),cur.fr||{}):FDEF(cur);if(!confirm(FM?'Aufstellung der Freundschaft in die Liga übernehmen?':'Liga-Aufstellung in die Freundschaft kopieren?'))return;const p={};LUK.forEach(k=>p[k]=JSON.parse(JSON.stringify(src[k]===undefined?null:src[k])));if(FM)await db.doc('clubs/'+c.id).update(p);else{scAssertLineupOpen(c);await db.doc('clubs/'+c.id).update({fr:p})}toast('Aufstellung kopiert');render()});
function presetsHTML(c){const pre=c.pre||[];return acc('pre','Aufstellungen speichern',`<div class="row" style="gap:6px;margin-bottom:8px"><button class="pri" onclick="preSave()">Aktuelle speichern</button><button onclick="copyMode()">${FM?'Freundschaft → Liga':'Liga → Freundschaft'}</button></div>`+(pre.length?pre.map((s,i)=>`<div class="match"><span>${esc(s.n)} <span class="mut">${String(s.formation||'').split('').join('-')}</span></span><span><button onclick="preLoad(${i})">Laden</button> <button class="bad" onclick="preDel(${i})">✕</button></span></div>`).join(''):'<div class="mut">Noch nichts gespeichert, z. B. „Heim“, „Auswärts“ oder „Defensiv“.</div>'),pre.length+'/'+PRE_MAX)}
/* ---- Kaderliste ---- */
let SQF={pos:'ALL',sort:'pos',q:''};
const SQS={pos:['Position',(a,b)=>PO_[a.p]-PO_[b.p]||b.s-a.s],s:['Stärke',(a,b)=>b.s-a.s],a:['Alter',(a,b)=>a.a-b.a],ct:['Vertrag',(a,b)=>ctOf(a)-ctOf(b)],fm:['Form',(a,b)=>fmOf(b)-fmOf(a)],ft:['Fitness',(a,b)=>(a.ft??100)-(b.ft??100)],v:['Wert',(a,b)=>b.v-a.v]};
function sqRows(c,ids){let L=c.players.slice();if(SQF.pos!=='ALL')L=L.filter(p=>p.p===SQF.pos);const q=SQF.q.trim().toLowerCase();if(q)L=L.filter(p=>p.n.toLowerCase().includes(q));L.sort(SQS[SQF.sort][1]);
  if(tab==='kader'&&kaderView()==='grid')return L.length?L.map(p=>{const xi=ids.has(p.id),onBench=(c.bench||[]).includes(p.id);return hcPlayerTile(p,`${fmi(p)}`,xi?'Startelf':onBench?'Bank':'',xi?'hc-tile-starter':onBench?'hc-tile-bench':'')}).join(''):'<div class="mut">Kein Spieler gefunden.</div>';
  return L.length?L.map(p=>prow(p,'',ids.has(p.id)?'<b style="color:var(--acc)">Startelf</b>':((c.bench||[]).includes(p.id)?'<b style="color:var(--amb)">Bank</b>':''),ids.has(p.id)?'inxi':'bench')).join(''):'<div class="mut" style="padding:8px 0">Kein Spieler gefunden.</div>'}
const sqUpd=()=>{const c=vc(mine()),ids=new Set(effLineup(c).filter(x=>x.p).map(x=>x.p.id)),e=document.getElementById('sqrows');if(e)e.innerHTML=sqRows(c,ids)};
const sqSet=(k,v)=>{SQF[k]=v;if(k==='pos'||k==='sort')render();else sqUpd()};
function squadListHTML(c,ids){
  const need={GK:2,DEF:4,MID:4,FWD:2},cnt={GK:0,DEF:0,MID:0,FWD:0};c.players.forEach(p=>cnt[p.p]++);
  const ov=acc('posov','Besetzung nach Position',Object.keys(PN).map(k=>{const ok=cnt[k]>=need[k];return`<div class="match"><span>${PN[k]}</span><span style="${ok?'':'color:var(--bad)'}">${cnt[k]} ${ok?'':'· zu wenig'}</span></div>`}).join('')+`<div class="mut" style="font-size:12px;margin-top:6px">Empfohlen mindestens 2 Torhüter, 4 Abwehr, 4 Mittelfeld, 2 Sturm.</div>`);
  const chips=[['ALL','Alle'],['GK','TW'],['DEF','ABW'],['MID','MF'],['FWD','ST']].map(([k,l])=>`<button class="${SQF.pos===k?'on':''}" onclick="sqSet('pos','${k}')">${l}</button>`).join(' ');
  return ov+acc('sqlist','Gesamter Kader ('+c.players.length+')',`<div class="lst"><div class="row" style="gap:6px;margin-bottom:8px">${chips}</div><div class="row" style="gap:8px;flex-wrap:nowrap;margin-bottom:6px"><input type="search" placeholder="Name suchen" value="${esc(SQF.q)}" oninput="sqSet('q',this.value)" style="flex:1;min-width:0;margin:0"><select onchange="sqSet('sort',this.value)">${Object.entries(SQS).map(([k,v])=>`<option value="${k}" ${SQF.sort===k?'selected':''}>${v[0]}</option>`).join('')}</select></div><div id="sqrows">${sqRows(c,ids)}</div></div>`)}
/* ---- Beobachtungsliste ---- */
const wlHas=id=>{const c=mine();return !!(c&&(c.wl||[]).includes(id))};
const wlTog=id=>guard(async()=>{const c=mine(),wl=(c.wl||[]).slice(),i=wl.indexOf(id);if(i>=0)wl.splice(i,1);else{if(wl.length>=30)throw new Error('Maximal 30 Spieler');wl.push(id)}await db.doc('clubs/'+c.id).update({wl});showP(id)});
function wlHTML(c){const L=(c.wl||[]).map(id=>findP(id)).filter(Boolean);
  return`<div class="card lst"><b>Beobachtungsliste</b><div class="mut" style="margin:2px 0 6px">Merke Spieler mit dem Stern in der Spielerkarte vor.</div>${L.length?L.map(f=>prow(f.p,'',f.club?esc(f.club.name):'Markt')).join(''):'<div class="mut" style="padding:8px 0">Noch niemand vorgemerkt.</div>'}</div>`}
/* ---- Gegner-Info (Startseite) ---- */
function oppCard(c,opp){if(!opp||!clubs[opp])return'';const o=clubs[opp],L=effLineup(o),avg=Math.round(L.reduce((s,x)=>s+(x.p?x.p.s:30),0)/11),tb=table(lgOf(opp)),pos=tb.findIndex(x=>x.id===opp)+1,mine_=Math.round(effLineup(c).reduce((s,x)=>s+(x.p?x.p.s:30),0)/11);
  const d=avg-mine_;return`<div class="card"><b>Gegner</b><div class="match" style="cursor:pointer" onclick="showC('${opp}')"><span>${esc(o.name)}</span><span class="mut">Platz ${pos||'–'} · ${(o.formation||'442').split('').join('-')}</span></div><div class="stat3" style="margin-top:8px"><div><b>${avg}</b><span>Ø Startelf</span></div><div><b>${mine_}</b><span>Du</span></div><div><b style="color:${d>0?'var(--bad)':'var(--acc)'}">${d>0?'+':''}${d}</b><span>Gegner</span></div></div><button class="go" onclick="showC('${opp}')"><span>Kader ansehen</span><span class="mut">›</span></button></div>`+oppAnalysis(c,opp)}
/* ---- Einstellungen ---- */
const lsG=(k,d)=>{try{return localStorage.getItem(k)||d}catch(e){return d}},lsS=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const ZOOM_MODES=['0.9','1','1.1','1.2'];
const prefZoom=()=>ZOOM_MODES.includes(lsG('ws_zoom','1'))?lsG('ws_zoom','1'):'1';
function applyPrefs(){document.documentElement.dataset.theme='dark';const z=prefZoom();document.body&&(document.body.style.zoom=z==='1'?'':z)}
const setTheme=v=>{lsS('ws_theme',v);applyPrefs();render()};
const setZoom=v=>{if(!ZOOM_MODES.includes(v))return;lsS('ws_zoom',v);applyPrefs();render()};
const PFK=[['md','Aufstellungsfrist vor Ligaspielen'],['camp','Trainingslager-Buchungsfrist'],['ct','Auslaufende Spielerverträge'],['off','Transferangebote'],['auc','Auktionen'],['fr','Freundschaftseinladungen'],['dr','Draft: du bist dran']];
const pfGet=()=>{try{return JSON.parse(lsG('ws_pf','{}'))}catch(e){return{}}};
const pfSet=(k,on)=>guard(async()=>{const pf=pfGet();pf[k]=!!on;lsS('ws_pf',JSON.stringify(pf));try{if((await db.doc('push/'+me).get()).exists)await db.doc('push/'+me).update({pf})}catch(e){}render()});
function setHTML(){const th=lsG('ws_theme','auto'),z=prefZoom(),pf=pfGet();
  const seg=(cur,arr,fn)=>arr.map(([k,l])=>`<button class="${cur===k?'on':''}" onclick="${fn}('${k}')">${l}</button>`).join(' ');
  const mc=mine();return`${mc?`<div class="card hc-settings-profile">${crest(mc.id,46)}<div><small>MANAGER-PROFIL</small><div class="settings-manager-name">${esc(mc.mgr||'—')}</div><span class="mut">${esc(mc.name)} · ${esc(LGN[lgOf(mc.id)])}</span><div class="mut">Der Name kann nur vom Admin geändert werden.</div></div></div>`:''}<div class="card"><b class="hc-section-label">${hcI('settings')} Darstellung</b><div class="mut" style="margin:6px 0 4px">Schriftgröße</div><div class="settings-font-options">${seg(z,[['0.9','Klein'],['1','Normal'],['1.1','Größer'],['1.2','Groß']],'setZoom')}</div></div>
<div class="card"><b class="hc-section-label">${hcI('file')} Hilfe</b><div class="row" style="margin-top:8px"><button onclick="introShow(0)">Einführung ansehen</button></div></div>
<div class="card"><b class="hc-section-label">${hcI('bell')} Mitteilungen</b>${pushOn()?`<div class="mut" style="margin:4px 0 6px">Wähle, worüber du benachrichtigt wirst.</div>${PFK.map(([k,l])=>`<label class="match" style="cursor:pointer"><span>${l}</span><input type="checkbox" ${pf[k]===false?'':'checked'} onchange="pfSet('${k}',this.checked)" style="width:22px;height:22px;margin:0"></label>`).join('')}`:`<div class="mut" style="margin:6px 0">Mitteilungen sind aus.</div><button class="pri" onclick="pushSetup()">Mitteilungen einschalten</button>`}</div>${mc&&(isAdm()||!ADM)?`<div class="card settings-admin"><b class="hc-section-label">${hcI('settings')} Administration</b><div class="clean-list">${cleanRow('admin','Admin','Liga, Spielbetrieb und Spielstände verwalten','settings')}</div></div>`:''}`}
/* ---- Offline-Hinweis ---- */
function netBanner(){let e=document.getElementById('offl');if(!e){e=document.createElement('div');e.id='offl';e.style.cssText='position:fixed;left:0;right:0;top:0;z-index:200;background:var(--bad);color:#fff;text-align:center;padding:calc(6px + env(safe-area-inset-top,0px)) 10px 6px;font-weight:600;font-size:14px';e.textContent='Keine Verbindung. Änderungen werden erst nach dem Neuverbinden gespeichert.';document.body.appendChild(e)}e.style.display=navigator.onLine?'none':'block'}
addEventListener('offline',netBanner);addEventListener('online',()=>{netBanner();try{toast('Wieder online')}catch(e){}});
document.addEventListener('DOMContentLoaded',()=>{applyPrefs();netBanner()});

/* zeitversetzte Meldungen (Spielergebnisse erst nach dem Spiel) */
setInterval(()=>{try{const n=FEEDALL.filter(x=>x.ts<=Date.now());if(n.length!==FEED.length){FEED=n;if(tab==='home'||tab==='news')render()}drawChat()}catch(e){}},20000);

/* Sammel-Verlängerung, Notizen, Rivale */
const mgRenewAll=()=>{const c=mine();if(!c)return;const L=c.players.filter(p=>ctOf(p)<=1);if(!L.length)return;if(!confirm(L.length+' Verträge um 1 Saison verlängern? Handgeld insgesamt etwa '+eur(L.reduce((s,p)=>s+renewFee(p,1),0))+'.'))return;
  mgTx((c,m)=>{const stamp=S.season+'_'+S.md;let n=0,tot=0,skip=0;c.players.filter(p=>ctOf(p)<=1).forEach(p=>{if(p.rj===stamp){skip++;return}const f=renewFee(p,1);if(c.budget<f){skip++;return}c.budget-=f;tot+=f;p.ct=ctOf(p)+1;p.wg=Math.max(35000,Math.round(wageB(p)*advM(p,c)/1000)*1000);n++});if(!n)throw new Error('Nicht genug Budget für Verlängerungen');return n+' Verträge verlängert, Handgeld '+eur(tot)+(skip?' ('+skip+' nicht möglich)':'')})};
const ntSave=(id,v)=>guard(async()=>{const c=mine(),nt=Object.assign({},c.nt||{});v=String(v||'').trim().slice(0,120);if(v)nt[id]=v;else delete nt[id];if(Object.keys(nt).length>60)throw new Error('Maximal 60 Notizen');await db.doc('clubs/'+c.id).update({nt});toast(v?'Notiz gespeichert':'Notiz gelöscht')});
const rvSet=id=>guard(async()=>{const c=mine();if(c.rv)throw new Error('Dein Rivale steht fest und kann nicht mehr geändert werden.');if(!id||!clubs[id]||id===c.id)throw new Error('Bitte einen Verein wählen.');if(!confirm('Rivalen endgültig festlegen? Das kannst du später nicht mehr ändern.')){render();return}await db.doc('clubs/'+c.id).update({rv:id});toast('Rivale festgelegt')});
function rivalCard(c){const o=IDS.filter(id=>id!==c.id&&clubs[id]);return`<div class="card"><b>Rivale</b><div class="mut" style="margin:4px 0 8px">Spiele gegen deinen Rivalen sind Derbys: Heimspiele bringen mehr Zuschauer, und die Zeitung berichtet darüber.</div>${c.rv&&clubs[c.rv]?`<div class="match"><span>${esc(clubs[c.rv].name)}</span><span class="mut">🔒 fest</span></div>`:`<select onchange="rvSet(this.value)" style="width:100%"><option value="">– Rivalen wählen –</option>${o.map(id=>`<option value="${id}">${esc(clubs[id].name)}</option>`).join('')}</select><div class="mut" style="font-size:12px;margin-top:6px">Die Wahl ist endgültig.</div>`}</div>`}
function boardCard(m,meter){const t=Math.round(m.trust);return`<div class="card"><b>Vorstand</b><div style="margin:6px 0">${t<20?'🔴 Der Vorstand ist unzufrieden. Sponsoren zahlen weniger, bis das Vertrauen wieder steigt.':t>=80?'🟢 Der Vorstand ist begeistert. Sponsoren zahlen mehr.':'🟡 Der Vorstand wartet ab. Bei sehr niedrigem Vertrauen sinken die Sponsoreneinnahmen, bei sehr hohem steigen sie.'}</div><div class="row" style="justify-content:space-between"><span class="mut">Vertrauen</span><b>${t} %</b></div>${meter?meter(t,t<30?'var(--bad)':'var(--acc)'):''}</div>`}

/* Halbzeit-Taktik: Spielstil für die 2. Halbzeit je nach Spielstand zur Pause */
const setHs=(k,v)=>guard(async()=>{const c=mine(),hs=Object.assign({},c.hs||{});if(v)hs[k]=v;else delete hs[k];await db.doc('clubs/'+c.id).update({hs})});
function hsHTML(c){if(FM)return'';const hs=c.hs||{},O=[['','Wie bisher'],['O','Offensiv'],['B','Ausgewogen'],['D','Defensiv']];
  const sel=(k,l)=>`<div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:8px;padding:6px 0"><span>${l}</span><select onchange="setHs('${k}',this.value)">${O.map(([v,t])=>`<option value="${v}" ${(hs[k]||'')===v?'selected':''}>${t}</option>`).join('')}</select></div>`;
  return acc('hs','Halbzeit-Taktik',`<div class="mut" style="margin:0 0 6px">Dein Spielstil in der 2. Halbzeit hängt vom Stand zur Pause ab. Gilt nur für Ligaspiele.</div>`+sel('b','Bei Rückstand')+sel('e','Bei Unentschieden')+sel('a','Bei Führung'))}

/* Datensicherung (Admin) */
const backupAll=onDone=>guard(async()=>{const cols=['clubs','game','matches','market','archive','cup','feed','tips','friendlies','offers','auction','abids','draft','config'],out={ts:Date.now(),app:'websoccer'};
  for(const k of cols){try{out[k]={};(await db.collection(k).get()).docs.forEach(d=>{out[k][d.id]=d.data()})}catch(e){out[k]='Fehler: '+e.message}}
  const txt=JSON.stringify(out),name='websoccer-sicherung-'+new Date().toISOString().slice(0,10)+'.json',blob=new Blob([txt],{type:'application/json'});
  try{if(navigator.canShare&&navigator.canShare({files:[new File([blob],name,{type:'application/json'})]})){await navigator.share({files:[new File([blob],name,{type:'application/json'})]});if(typeof onDone==='function'&&cols.every(k=>typeof out[k]==='object'))onDone();return}}catch(e){if(e&&e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();toast('Sicherung erstellt ('+Math.round(txt.length/1024)+' KB)');if(typeof onDone==='function'&&cols.every(k=>typeof out[k]==='object'))onDone()});
/* Hall of Fame */
function hofHTML(){if(!ARC.length)return'';const t={};
  ARC.forEach(a=>(a.tab||[]).forEach(x=>{const T=t[x.id]||(t[x.id]={id:x.id,n:x.n,ti:0,cup:0,sum:0,n_:0});T.n=x.n;T.sum+=x.pos||12;T.n_++;if(x.pos===1)T.ti++}));
  ARC.forEach(a=>{if(a.cup&&t[a.cup])t[a.cup].cup++});
  const L=Object.values(t).sort((a,b)=>b.ti-a.ti||b.cup-a.cup||a.sum/a.n_-b.sum/b.n_);
  const rec=ARC.flatMap(a=>(a.gl||[]).slice(0,1).map(g=>({...g,s:a.season}))).sort((a,b)=>b.v-a.v)[0];
  return`<div class="card tw"><b>🏛 Hall of Fame</b><table style="margin-top:6px"><tr><th>#</th><th>Verein</th><th>Titel</th><th>Pokal</th><th>Ø Platz</th></tr>${L.slice(0,12).map((r,i)=>`<tr><td>${i+1}</td><td>${esc(r.n)}</td><td><b>${r.ti}</b></td><td>${r.cup}</td><td>${(r.sum/r.n_).toFixed(1)}</td></tr>`).join('')}</table>${rec?`<div class="mut" style="margin-top:8px">Torrekord: ${esc(rec.n)} (${esc(rec.c)}), ${rec.v} Tore in Saison ${rec.s}</div>`:''}</div>`}
/* 90:01 - Einführung: einmal pro Gerät nach dem Redesign, jederzeit in Einstellungen abrufbar. */
const HC_INTRO_KEY='ws_intro_9001';
const INTRO=[
 {k:'Anpfiff',title:'Das Spiel geht weiter.',lead:'Willkommen bei 90:01. Dein Verein, deine Entscheidungen, deine Geschichte.',img:'img/neon-stadium.webp',alt:'Flutlicht im Stadion',rows:[['people','Dein Verein','Übernimm einen echten Verein und tritt gegen die anderen Manager an.'],['pitch','Deine Entscheidungen','Vom ersten Draft bis zur nächsten Meisterschaft bestimmst du den Kurs.'],['trophy','Deine Geschichte','30 Ligaspieltage pro Saison. Baue etwas auf, das bleibt.']],note:'Ein kurzer Rundgang durch deinen neuen Manager-Alltag.'},
 {k:'Dein Start',title:'Alles beginnt mit deinem Kader.',lead:'Wähle einen freien Verein. Alle menschlichen Manager starten gemeinsam in Liga 2.',img:'img/facilities/campus.webp',alt:'Stadion und Trainingsgelände',rows:[['people','Draft','Stelle deine Mannschaft zusammen, bevor die Saison beginnt.'],['training','7 Tage Vorbereitung','Nach dem Draft und jedem Saisonwechsel folgt eine echte Vorbereitungswoche.'],['calendar','Trainingslager & Testspiele','Buche dein Lager in den ersten 24 Stunden; plane danach deine Vorbereitung.']],note:'Pfad: Team → Saisonvorbereitung'},
 {k:'Matchday',title:'Du entscheidest vor dem Anpfiff.',lead:'Spiele werden automatisch ausgetragen. Deine Aufstellung und Taktik entscheiden, wenn es zählt.',img:'img/club-overview/fans.webp',alt:'Fans im voll besetzten Stadion',rows:[['calendar','Feste Spieltage','Montag und Mittwoch 20 Uhr, Samstag 18 Uhr (deutsche Zeit).'],['clock','10 Minuten vorher','Bei 20 Uhr Anpfiff muss die Aufstellung spätestens um 19:50 Uhr stehen.'],['pitch','Matchplan & Entwicklung','Wähle Formation, Rollen, Taktik und Wechsel; trainiere in Gruppen und beobachte die Entwicklung.']],note:'Pfad: Team → Aufstellung / Taktik / Training'},
 {k:'Kaderaufbau',title:'Finde den nächsten Unterschiedsspieler.',lead:'Stärke ist sichtbar. Das Potenzial fremder Spieler musst du erst entdecken.',img:'img/transfers/scouting.webp',alt:'Scout beobachtet Talente am Spielfeldrand',rows:[['transfer','Transfers & Auktionen','Verhandle Angebote und biete bei freigegebenen Auktionen.'],['search','48 echte Stunden','Gezielte Spielerbeobachtung liefert je nach Scoutstufe eine genauere Potenzialeinschätzung.'],['training','Talente fördern','Jugendakademie und Förderleihen schaffen Perspektiven; Spieler entwickeln sich durch Training und Spielpraxis.']],note:'Pfad: Team → Transfers / Spielerbeobachtung'},
 {k:'Vereinsführung',title:'Ein Verein ist mehr als seine Elf.',lead:'Investiere sinnvoll. Dein Führungsstil prägt die Identität des Vereins im Laufe der Zeit.',img:'img/club-overview/finance.webp',alt:'Finanzplanung im Vereinsbüro',rows:[['cash','Finanzen & Sponsoren','Achte auf Einnahmen, Gehälter, Prämien und laufende Kosten.'],['stadium','Stadion & Umfeld','Baue Kapazitäten und Gebäude aus, kümmere dich um Fans und Mitarbeiter.'],['trophy','Vereinsidentität','Nachwuchs, Leistung und Wirtschaft entwickeln die Ausrichtung automatisch.']],note:'Pfad: Verein & Liga → Vereinsübersicht / Stadion / Sponsoren'},
 {k:'Dein Vermächtnis',title:'Jede Saison schreibt Geschichte.',lead:'Kämpfe um Aufstieg, Meisterschaft und Pokale. Dein Trophäenraum wächst mit deinen Erfolgen.',img:'img/history/cup.webp',alt:'Pokal im Trophäenraum',rows:[['trophy','Wettbewerbe','Liga, Pokal und Supercup bieten unterschiedliche Wege zum Titel.'],['bell','Nichts verpassen','Aktiviere Mitteilungen für Aufstellungsfristen, Transfers und Trainingslager.'],['file','Rundgang wiederholen','Diese Einführung findest du jederzeit unter Einstellungen → Hilfe.']],note:'Bereit? Viel Erfolg, Coach!'}
];
let _is=0,_introTimer=0;
function introShow(i=0){
  i=Math.max(0,Math.min(INTRO.length-1,Number(i)||0));const a=INTRO[i],last=i===INTRO.length-1;
  clearTimeout(_introTimer);_introTimer=0;_is=1;DK='intro';DKID='9001';DKRESUME=null;
  dlg(`<article class="hc-intro" data-intro-page="${i+1}">
    <div class="hc-intro-top"><img src="icons/wordmark-9001.svg" alt="90:01" width="420" height="116"><span class="hc-intro-count">${String(i+1).padStart(2,'0')} / ${String(INTRO.length).padStart(2,'0')}</span><button type="button" class="hc-intro-skip" onclick="introFinish()">Überspringen</button></div>
    <div class="hc-intro-progress" role="progressbar" aria-label="Rundgang" aria-valuenow="${i+1}" aria-valuemin="1" aria-valuemax="${INTRO.length}">${INTRO.map((_,j)=>`<i class="${j<=i?'active':''}"></i>`).join('')}</div>
    <div class="hc-intro-art"><img src="${a.img}" alt="${a.alt}" loading="eager"><span>90:01 / ${String(i+1).padStart(2,'0')} <b>${esc(a.k.toUpperCase())}</b></span></div>
    <div class="hc-intro-copy"><h2 id="hc-intro-heading">${a.title}</h2><p>${a.lead}</p><div class="hc-intro-list">${a.rows.map(([ic,k,v])=>`<div class="hc-intro-row"><span class="hc-intro-icon">${hcI(ic)}</span><div><b>${k}</b><small>${v}</small></div></div>`).join('')}</div><div class="hc-intro-note">${a.note}</div></div>
    <div class="hc-intro-footer">${i?`<button type="button" class="hc-intro-back" onclick="introShow(${i-1})">${hcI('back')} Zurück</button>`:'<span></span>'}<button type="button" class="hc-intro-next" onclick="${last?'introFinish()':'introShow('+(i+1)+')'}">${last?'Los geht’s':'Weiter'} ${hcI('arrow')}</button></div>
  </article>`);
  const el=document.getElementById('dlg');if(el){el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-labelledby','hc-intro-heading')}
  lsS(HC_INTRO_KEY,'1');lsS('ws_intro','1');
}
function introFinish(){_is=1;lsS(HC_INTRO_KEY,'1');clearTimeout(_introTimer);_introTimer=0;closeD()}
const hcIntroEligible=()=>!!me&&me!=='u_serverbot'&&D?.status!=='running'&&(tab==='home'&&!!mine()||tab==='claim'||tab==='draft'&&D?.status==='lobby');
function introMaybe(){
 if(_is||_introTimer||lsG(HC_INTRO_KEY,'')||!hcIntroEligible()||document.getElementById('dlg'))return;
 _introTimer=setTimeout(()=>{_introTimer=0;if(!_is&&!lsG(HC_INTRO_KEY,'')&&hcIntroEligible()&&!document.getElementById('dlg')&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))introShow(0)},400);
}

// Tab-Leisten: aktiven Tab ins Bild holen, Rand-Verlauf zeigt weitere Tabs
(()=>{let q=0;const fix=()=>{q=0;document.querySelectorAll('.cats').forEach(c=>{if(!c._fx){c._fx=1;c.addEventListener('scroll',()=>mk(c),{passive:true})}const on=c.querySelector('.on');if(on&&c._on!==on){c._on=on;const l=on.offsetLeft,r=l+on.offsetWidth;if(l<c.scrollLeft+20||r>c.scrollLeft+c.clientWidth-20)c.scrollLeft=l-(c.clientWidth-on.offsetWidth)/2}mk(c)})},mk=c=>{c.classList.toggle('ml',c.scrollLeft>6);c.classList.toggle('mr',c.scrollLeft+c.clientWidth<c.scrollWidth-6)};
new MutationObserver(()=>{if(!q)q=requestAnimationFrame(fix)}).observe(document.body,{childList:true,subtree:true});window.addEventListener('resize',fix)})();


/* Wischen: nach links = nächste Unterseite, nach rechts = zurück (aus Detailansicht oder zur vorherigen Unterseite) */
(()=>{let sx=0,sy=0,st=0,ok=false;
  const blocked=e=>{for(let n=e;n&&n!==document.body;n=n.parentElement){if(/^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName)||n.isContentEditable)return true;if(n.id==='nav')return true;if(n.scrollWidth>n.clientWidth+4){const o=getComputedStyle(n).overflowX;if(o==='auto'||o==='scroll')return true}}return false};
  document.addEventListener('touchstart',e=>{const t=e.touches[0];ok=e.touches.length===1&&!document.getElementById('dlg')&&!blocked(e.target);sx=t.clientX;sy=t.clientY;st=Date.now()},{passive:true});
  document.addEventListener('touchend',e=>{if(!ok)return;ok=false;if(window.__drag)return;const t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;if(Math.abs(dx)<70||Math.abs(dy)>Math.abs(dx)*.5||Date.now()-st>700)return;
    if(window.getSelection&&String(getSelection()).length)return;
    // Detailansichten (Admin-Gruppe, Kachel-Seiten) zuerst schließen
    if(dx>0&&hcBack())return;
    const sk=subKey(),ag=GR.find(g=>g[2].some(s=>s[0]===sk));if(!ag)return;
    const subs=ag[2].filter(s=>s[0]!=='admin'||isAdm()||!ADM),i=subs.findIndex(s=>s[0]===sk),n=i+(dx<0?1:-1);
    if(n>=0&&n<subs.length)go(subs[n][0])},{passive:true})})();
