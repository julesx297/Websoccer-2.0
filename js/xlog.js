/* Wechsel-Protokoll: erkennt jede Änderung der Vereinszugehörigkeit eines Spielers (egal wodurch) und speichert sie in der Sammlung xlog */
let XLOG=[],XLOGSTOP=null;
function xmap(cl){const m={};Object.values(cl||{}).forEach(c=>(c.players||[]).forEach(p=>{(m[p.id]=m[p.id]||[]).push({c:c.id,n:c.name,p})}));return m}
function xwatch(old){
  if(!db||!old||!Object.keys(old).length)return;
  const a=xmap(old),b=xmap(clubs),out=[];
  Object.keys(b).forEach(pid=>{
    const nw=b[pid],od=a[pid];
    if(nw.length>1&&!(od&&od.length>1))out.push({pid,n:nw[0].p.n,k:'doppelt',f:od?od.map(x=>x.n).join('/'):'',t:nw.map(x=>x.n).join(' UND ')});
    if(!od||nw.length>1)return;
    if(od.length===1&&od[0].c!==nw[0].c)out.push({pid,n:nw[0].p.n,k:'wechsel',f:od[0].n,t:nw[0].n,ln:nw[0].p.ln?1:0,fc:od[0].c,tc:nw[0].c})});
  Object.keys(a).forEach(pid=>{if(!b[pid]&&a[pid].length===1)out.push({pid,n:a[pid][0].p.n,k:'weg',f:a[pid][0].n,t:'(kein Verein)'})});
  if(!out.length||out.length>40)return;
  const now=Date.now(),lastMd=Object.values(typeof md==='object'&&md?md:{}).sort((x,y)=>(y.season-x.season)||(y.md-x.md))[0];
  out.forEach(e=>{
    const of=(typeof offers!=='undefined'?offers:[]).filter(o=>o.pid===e.pid&&['accepted','counter','open'].includes(o.st)).map(o=>o.st+' '+(o.fn||'')+'→'+(o.to||'')+' '+(o.amt||0)+(o.ty==='loan'?' Leihe':'')).join('; ');
    const ctx={by:String(me||'').slice(0,8),ts:now,s:S?S.season:0,md:S?S.md:0,sim:typeof simming!=='undefined'&&simming?1:0,
      lastKo:lastMd?lastMd.ko:0,lastMd:lastMd?lastMd.season+'/'+lastMd.md:'',offers:of};
    const key=e.pid+'_'+(e.fc||'x')+'_'+(e.tc||'x')+'_'+Math.floor(now/36e5);
    db.doc('xlog/'+key).set(Object.assign({},e,ctx)).catch(()=>{})})}
function xlogStart(){if(!isAdm()||XLOGSTOP)return;try{XLOGSTOP=db.collection('xlog').orderBy('ts','desc').limit(80).onSnapshot(q=>{XLOG=q.docs.map(d=>d.data());if(tab==='admin'&&ADMA==='Wechsel-Protokoll')render()},()=>{})}catch(e){}}
function xlogStop(){if(typeof XLOGSTOP==='function')XLOGSTOP();XLOGSTOP=null;XLOG=[]}
function xlogTxt(){return XLOG.map(e=>{const d=new Date(e.ts).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  return d+' | '+e.n+' | '+(e.k==='doppelt'?'DOPPELT bei '+e.t:e.f+' → '+e.t+(e.ln?' (Leihe)':''))+' | Saison '+e.s+' Spieltag '+e.md+(e.sim?' | Spieltag lief':'')+' | letzter Spieltag '+(e.lastMd||'-')+(e.lastKo?' ('+new Date(e.lastKo).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+')':'')+' | Angebote: '+(e.offers||'keine')+' | erkannt von '+e.by}).join('\n')}
const xlogCopy=()=>{const t=xlogTxt();try{navigator.clipboard.writeText(t).then(()=>toast('Protokoll kopiert'),()=>toast('Kopieren nicht möglich'))}catch(e){toast('Kopieren nicht möglich')}};
function xlogHTML(){
  const rows=XLOG.slice(0,30).map(e=>{const d=new Date(e.ts).toLocaleString('de-DE',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
    return`<div style="border-top:1px solid var(--line);padding:7px 0;font-size:13px"><b>${esc(e.n)}</b> ${e.k==='doppelt'?'steht bei zwei Vereinen: '+esc(e.t):esc(e.f)+' → '+esc(e.t)+(e.ln?' (Leihe)':'')}<div class="mut" style="font-size:12px">${d} · Spieltag ${e.s}/${e.md}${e.sim?' · während der Spieltag-Berechnung':''}${e.offers?' · Angebot: '+esc(e.offers):' · kein Angebot dazu'}</div></div>`}).join('');
  return `<div class="card"><b>Wechsel-Protokoll</b><div class="mut" style="margin-bottom:6px">Hier steht jeder Spieler, der den Verein gewechselt hat, mit Zeitpunkt und Angebot dazu. Gilt ab jetzt. Bei Problemen: Protokoll kopieren und an Claude schicken.</div>${XLOG.length?`<button onclick="xlogCopy()">Protokoll kopieren</button>${rows}`:'<div class="mut">Noch keine Wechsel erkannt.</div>'}</div>`}
