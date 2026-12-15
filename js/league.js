/* Liga-Extras: Tabellen-Ansichten, Spieltagsvorschau, Tippspiel */
let TBM='all';
const tbSet=v=>{TBM=v;render()};
function tblCalc(mode){
  const t={};IDS.forEach(id=>{if(clubs[id])t[id]={id,mgr:clubs[id].mgr,sp:0,s:0,u:0,n:0,tp:0,tg:0,pts:0,fm:[]}});
  Object.values(md).filter(x=>x.season===S.season&&(!x.ko||Date.now()>=x.ko+LIVE)).sort((a,b)=>a.md-b.md).forEach(x=>x.r.forEach(([h,a,hg,ag])=>{
    const H=t[h],A=t[a];if(!H||!A)return;
    const on=(T,f,g)=>{T.sp++;T.tp+=f;T.tg+=g;if(f>g){T.s++;T.pts+=3;T.fm.push('S')}else if(f===g){T.u++;T.pts++;T.fm.push('U')}else{T.n++;T.fm.push('N')}};
    if(mode!=='away')on(H,hg,ag);if(mode!=='home')on(A,ag,hg)}));
  let L=Object.values(t);
  if(mode==='form')L.forEach(T=>{const f=T.fm.slice(-5);T.s=f.filter(x=>x==='S').length;T.u=f.filter(x=>x==='U').length;T.n=f.filter(x=>x==='N').length;T.pts=T.s*3+T.u;T.sp=f.length;T.tp=T.tg=0});
  return L.sort((x,y)=>y.pts-x.pts||(y.tp-y.tg)-(x.tp-x.tg)||y.tp-x.tp)}
function scorersHTML(){
  const all=[];IDS.forEach(id=>{const c=clubs[id];if(c)c.players.forEach(p=>all.push({p,id}))});
  const top=(k,n)=>all.filter(x=>(x.p[k]||0)>0).sort((a,b)=>(b.p[k]||0)-(a.p[k]||0)||b.p.s-a.p.s).slice(0,n);
  const row=(x,k,i)=>`<div class="match" style="cursor:pointer" onclick="showP('${x.p.id}')"><span><span class="mut">${i+1}.</span> ${esc(x.p.n)} <span class="mut">${cn(x.id)}</span></span><b>${x.p[k]}</b></div>`;
  const g=top('gl',10),a=top('as',10);
  return`<div class="card"><b>Torjäger</b>${g.length?g.map((x,i)=>row(x,'gl',i)).join(''):'<div class="mut" style="margin-top:6px">Noch keine Tore.</div>'}</div><div class="card"><b>Vorlagengeber</b>${a.length?a.map((x,i)=>row(x,'as',i)).join(''):'<div class="mut" style="margin-top:6px">Noch keine Vorlagen.</div>'}</div>`}
function tblPatch(c){
  const m=$('#main');if(!m)return;
  const bar=`<div class="row" style="gap:6px;margin-bottom:10px">${[['all','Gesamt'],['home','Heim'],['away','Auswärts'],['form','Form'],['sc','Torjäger']].map(([k,l])=>`<button class="${TBM===k?'on':''}" onclick="tbSet('${k}')">${l}</button>`).join('')}</div>`;
  if(TBM==='all'){m.insertAdjacentHTML('afterbegin',bar);return}
  if(TBM==='sc'){m.innerHTML=bar+scorersHTML();return}
  const L=tblCalc(TBM),fm=T=>T.fm.slice(-5).map(x=>`<i class="${x}" style="display:inline-block;width:16px;height:16px;line-height:16px;border-radius:4px;font:700 10px/16px Barlow,sans-serif;text-align:center;margin-right:2px;background:${x==='S'?'var(--acc)':x==='N'?'var(--bad)':'var(--chip)'};color:${x==='U'?'var(--mut)':'#04150c'}">${x}</i>`).join('');
  m.innerHTML=bar+`<div class="card tw"><table><tr><th>#</th><th>Verein</th><th>Sp</th><th>S</th><th>U</th><th>N</th>${TBM==='form'?'<th>Serie</th>':'<th>Tore</th>'}<th>Pkt</th></tr>`+L.map((r,i)=>`<tr class="${c&&r.id===c.id?'me':''}"><td>${i+1}</td><td>${cn(r.id)}</td><td>${r.sp}</td><td>${r.s}</td><td>${r.u}</td><td>${r.n}</td><td>${TBM==='form'?fm(r):r.tp+':'+r.tg}</td><td><b>${r.pts}</b></td></tr>`).join('')+`</table></div><p class="mut">${TBM==='form'?'Die letzten 5 Spiele jedes Vereins.':TBM==='home'?'Nur Heimspiele.':'Nur Auswärtsspiele.'}</p>`}
/* ---- Vorschau und Tippspiel ---- */
let TIPS=[],_tl=0;
function tipsInit(){if(_tl||typeof db==='undefined')return;_tl=1;try{db.collection('tips').onSnapshot(q=>{TIPS=q.docs.map(d=>Object.assign({id:d.id},d.data()));if(tab==='matches')render()},()=>{})}catch(e){}}
const teamAvg=id=>{const c=clubs[id];if(!c)return 50;const L=effLineup(c);return L.reduce((s,x)=>s+(x.p?x.p.s:30),0)/11};
function probs(h,a){const d=teamAvg(h)+3-teamAvg(a),pu=Math.max(.14,.28-Math.abs(d)*.012),L=1/(1+Math.exp(-d/7));return{H:(1-pu)*L,U:pu,A:(1-pu)*(1-L)}}
const tipKey=(h,a)=>h+'-'+a;
const tipSet=(d,h,a,v)=>guard(async()=>{if(!S||d!==S.md||S.nextSim-PRE<=Date.now())throw new Error('Tipps sind nur bis 15 Minuten vor Anpfiff möglich');const c=mine();if(!c)return;const id='s'+S.season+'_'+d+'_'+me,cur=TIPS.find(x=>x.id===id)||{t:{}},t=Object.assign({},cur.t||{});t[tipKey(h,a)]=t[tipKey(h,a)]===v?null:v;Object.keys(t).forEach(k=>{if(!t[k])delete t[k]});await db.doc('tips/'+id).set({season:S.season,md:d,uid:me,name:c.mgr||'Gast',t});});
function tipPoints(){const pts={};TIPS.filter(x=>x.season===S.season).forEach(x=>{const key='s'+x.season+'_'+x.md,mx=md[key];if(!mx)return;const P=pts[x.uid]||(pts[x.uid]={name:x.name,p:0,n:0});Object.entries(x.t||{}).forEach(([k,v])=>{const [h,a]=k.split('-'),r=mx.r.find(q=>q[0]===h&&q[1]===a);if(!r||mstate(mx,r).st!=='fin')return;P.n++;const o=r[2]>r[3]?'H':r[2]<r[3]?'A':'U';if(o===v)P.p++})});return Object.values(pts).sort((a,b)=>b.p-a.p||a.n-b.n)}
function tipsHTML(d,c){
  tipsInit();if(!S||!c)return'';
  const pl=ROUNDS[d-1];if(!pl)return'';const key='s'+S.season+'_'+d,x=md[key],mine_=TIPS.find(t=>t.id===key+'_'+me),mt=(mine_&&mine_.t)||{},open=d===S.md&&S.nextSim-PRE>Date.now();
  const rows=pl.map(([h,a])=>{const p=probs(h,a),v=mt[tipKey(h,a)],r=x&&x.r.find(q=>q[0]===h&&q[1]===a),fin=r&&mstate(x,r).st==='fin',o=fin?(r[2]>r[3]?'H':r[2]<r[3]?'A':'U'):'';
    const btn=(k,l)=>`<button class="${v===k?'on':''}" ${open?'':'disabled'} onclick="tipSet(${d},'${h}','${a}','${k}')">${l}</button>`;
    return`<div style="padding:8px 0;border-top:1px solid var(--line)"><div class="match" style="padding:0"><span>${cn(h)}</span><span class="mut" style="font-size:12px">${Math.round(p.H*100)} · ${Math.round(p.U*100)} · ${Math.round(p.A*100)} %</span><span>${cn(a)}</span></div>${d>=S.md?`<div class="row" style="justify-content:center;gap:6px;margin-top:6px">${btn('H','1')}${btn('U','X')}${btn('A','2')}</div>`:(v?`<div class="mut" style="text-align:center;margin-top:4px">Dein Tipp: ${v==='H'?'1':v==='A'?'2':'X'} ${fin?(o===v?'✅':'❌'):''}</div>`:'')}</div>`}).join('');
  const lb=tipPoints(),pre=d>=S.md;
  return acc('tipp',pre?'Vorschau und Tippspiel':'Deine Tipps','<div class="mut" style="margin-bottom:6px">'+(pre?(open?'Tippe 1 (Heimsieg), X (Remis) oder 2 (Auswärtssieg). Ein richtiger Tipp gibt 1 Punkt. Bis 15 Minuten vor Anpfiff änderbar. Die Zahlen zeigen die Gewinnchance (Heim · Remis · Auswärts).':'Tipps sind geschlossen.'):'')+'</div>'+rows+`<div style="margin-top:12px"><b>Tipp-Rangliste</b>${lb.length?lb.slice(0,10).map((r,i)=>`<div class="match"><span>${i+1}. ${esc(r.name)}</span><span><b>${r.p}</b> <span class="mut">von ${r.n}</span></span></div>`).join(''):'<div class="mut" style="margin-top:4px">Noch keine ausgewerteten Tipps.</div>'}</div>`)}
