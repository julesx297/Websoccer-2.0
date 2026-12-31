/* Liga-Extras: Tabellen-Ansichten, Spieltagsvorschau */
let TBM='all';
const tbSet=v=>{TBM=v;render()};
function tblCalc(mode,lg){
  const t={};IDS.forEach(id=>{if(clubs[id]&&lgOf(id)===lg)t[id]={id,mgr:clubs[id].mgr,sp:0,s:0,u:0,n:0,tp:0,tg:0,pts:0,fm:[]}});
  Object.values(md).filter(x=>x.season===S.season&&(!x.ko||Date.now()>=x.ko+LIVE)).sort((a,b)=>a.md-b.md).forEach(x=>x.r.forEach(([h,a,hg,ag])=>{
    const H=t[h],A=t[a];if(!H||!A)return;
    const on=(T,f,g)=>{T.sp++;T.tp+=f;T.tg+=g;if(f>g){T.s++;T.pts+=3;T.fm.push('S')}else if(f===g){T.u++;T.pts++;T.fm.push('U')}else{T.n++;T.fm.push('N')}};
    if(mode!=='away')on(H,hg,ag);if(mode!=='home')on(A,ag,hg)}));
  let L=Object.values(t);
  if(mode==='form')L.forEach(T=>{const f=T.fm.slice(-5);T.s=f.filter(x=>x==='S').length;T.u=f.filter(x=>x==='U').length;T.n=f.filter(x=>x==='N').length;T.pts=T.s*3+T.u;T.sp=f.length;T.tp=T.tg=0});
  return L.sort((x,y)=>y.pts-x.pts||(y.tp-y.tg)-(x.tp-x.tg)||y.tp-x.tp)}
function scorersHTML(lg){
  const all=[];IDS.forEach(id=>{const c=clubs[id];if(c&&lgOf(id)===lg)c.players.forEach(p=>all.push({p,id}))});
  const top=(k,n)=>all.filter(x=>(x.p[k]||0)>0).sort((a,b)=>(b.p[k]||0)-(a.p[k]||0)||b.p.s-a.p.s).slice(0,n);
  const row=(x,k,i)=>`<div class="match" style="cursor:pointer" onclick="showP('${x.p.id}')"><span><span class="mut">${i+1}.</span> ${esc(x.p.n)} <span class="mut">${cn(x.id)}</span></span><b>${x.p[k]}</b></div>`;
  const g=top('gl',10),a=top('as',10);
  return`<div class="card"><b>Torjäger ${LGN[lg]}</b>${g.length?g.map((x,i)=>row(x,'gl',i)).join(''):'<div class="mut" style="margin-top:6px">Noch keine Tore.</div>'}</div><div class="card"><b>Vorlagengeber ${LGN[lg]}</b>${a.length?a.map((x,i)=>row(x,'as',i)).join(''):'<div class="mut" style="margin-top:6px">Noch keine Vorlagen.</div>'}</div>`}
let TFULL=(()=>{try{const saved=localStorage.getItem('ws_table_full');if(saved!==null)return saved==='1'}catch(_){}return typeof matchMedia==='function'&&matchMedia('(min-width: 960px)').matches})();function tfTog(b){TFULL=!TFULL;try{localStorage.setItem('ws_table_full',TFULL?'1':'0')}catch(_){}b.classList.toggle('on',TFULL);b.textContent=TFULL?'Kompakt':'Alle Spalten';document.querySelectorAll('table.lt').forEach(t=>t.classList.toggle('full',TFULL))}
function tblPatch(c){
  const m=$('#main');if(!m)return;
  const bar=`<div class="row" style="gap:6px;margin-bottom:10px">${[['all','Gesamt'],['home','Heim'],['away','Auswärts'],['form','Form'],['sc','Torjäger']].map(([k,l])=>`<button class="${TBM===k?'on':''}" onclick="tbSet('${k}')">${l}</button>`).join('')}<button class="${TFULL?'on':''}" onclick="tfTog(this)" style="margin-left:auto">${TFULL?'Kompakt':'Alle Spalten'}</button></div>`;
  if(TBM==='all'){m.insertAdjacentHTML('afterbegin',bar);return}
  if(TBM==='sc'){m.innerHTML=bar+lgBar()+scorersHTML(mdLg());return}
  const L=tblCalc(TBM,mdLg()),fm=T=>T.fm.slice(-5).map(x=>`<i class="${x}" style="display:inline-block;width:16px;height:16px;line-height:16px;border-radius:4px;font:700 10px/16px Barlow,sans-serif;text-align:center;margin-right:2px;background:${x==='S'?'var(--acc)':x==='N'?'var(--bad)':'var(--chip)'};color:${x==='U'?'var(--mut)':'#04150c'}">${x}</i>`).join('');
  m.innerHTML=bar+lgBar()+`<div class="card tw"><table class="lt${TFULL?' full':''}${TBM==='form'?' hud-form-table':''}"><tr><th>#</th><th>Verein</th><th>Sp</th><th>S</th><th>U</th><th>N</th>${TBM==='form'?'<th>Serie</th>':'<th>Tore</th>'}<th class="df">Diff</th><th>Pkt</th></tr>`+L.map((r,i)=>`<tr class="${c&&r.id===c.id?'me':''}"><td>${i+1}</td><td>${cn(r.id)}</td><td>${r.sp}</td><td>${r.s}</td><td>${r.u}</td><td>${r.n}</td><td>${TBM==='form'?fm(r):r.tp+':'+r.tg}</td><td class="df">${r.tp-r.tg>0?'+':''}${r.tp-r.tg}</td><td><b>${r.pts}</b></td></tr>`).join('')+`</table></div><p class="mut">${TBM==='form'?'Die letzten 5 Spiele jedes Vereins.':TBM==='home'?'Nur Heimspiele.':'Nur Auswärtsspiele.'}</p>`}
/* ---- Spieltagsvorschau ---- */

