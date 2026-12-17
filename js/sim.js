function stat(c,n,side,gm){let L=effLineup(c).filter(x=>x.p);if(!L.length){const ow=c.owner;c.owner='';L=effLineup(c).filter(x=>x.p);c.owner=ow}if(!L.length)return Object.assign([],{played:[]});const ev=[],FA=i=>{const a=L.filter(x=>x.p.p!=='GK');return a.length?a.reduce((t,x)=>t+A1(x.p,i),0)/a.length:65};L.forEach(x=>{x.p.gp=(x.p.gp||0)+1;x.p.Gp=(x.p.Gp||0)+1;x.p.mn=(x.p.mn||0)+90;x.p.Mn=(x.p.Mn||0)+90});const roll=a=>{let r=Math.random()*a.reduce((s,w)=>s+w[1],0);for(const w of a){r-=w[1];if(r<=0)return w[0]}return a[0][0]},W={GK:.03,DEF:.7,MID:2.2,FWD:5},V={GK:1,DEF:1,MID:3,FWD:2},push=(m,t,x,y,z)=>ev.push([m,t,side,x.p.id,x.p.n,y?y.p.id:'',y?y.p.n:'',z||'']),FKT=L.find(x=>x.p.id===c.fk)||L.filter(x=>x.p.p!=='GK').sort((a,b)=>A1(b.p,4)-A1(a.p,4))[0],TK=L.find(x=>x.p.id===c.pk)||L.filter(x=>x.p.p!=='GK').sort((a,b)=>A1(b.p,1)-A1(a.p,1))[0];const CKT=L.find(x=>x.p.id===c.ck)||L.filter(x=>x.p.p!=='GK').sort((a,b)=>CKV(b.p)-CKV(a.p))[0],HDa=L.reduce((t,x)=>t+HD(x.p),0)/L.length;for(let i=0;i<n;i++){const isP=!!TK&&Math.random()<.1,isF=!isP&&!!FKT&&Math.random()<.08,isC=!isP&&!isF&&!!CKT&&Math.random()<.1*cl(1+(HDa-60)*.01,.6,1.5),sc=isP?TK:isF?FKT:isC?roll(L.filter(x=>x!==CKT||L.length<2).map(x=>[x,W[x.pos]*(.3+HD(x.p)/100)])):roll(L.map(x=>[x,W[x.pos]*(.4+(A1(x.p,1)+A2(x.p,13))/200)]));sc.p.gl=(sc.p.gl||0)+1;sc.p.Gl=(sc.p.Gl||0)+1;let as=null;if(isC&&CKT&&CKT!==sc){as=CKT;as.p.as=(as.p.as||0)+1;as.p.As=(as.p.As||0)+1}else if(!isP&&!isF&&!isC&&L.length>1&&Math.random()<.65){as=roll(L.filter(x=>x!==sc).map(x=>[x,V[x.pos]*(.4+(A1(x.p,2)+A2(x.p,8))/200)]));as.p.as=(as.p.as||0)+1;as.p.As=(as.p.As||0)+1}push(gm&&gm[i]!=null?gm[i]:rnd(1,90),'g',sc,as,isP?'p':isF?'f':isC?'c':'')}for(let i=pois(2.2*cl(1-(FA(4)-65)*.006,.7,1.3));i>0;i--)push(rnd(1,90),'m',roll(L.map(x=>[x,W[x.pos]*(.4+(A1(x.p,1)+A2(x.p,13))/200)])));
if(L.length){for(let i=pois(1.1);i>0;i--){const x=roll(L.map(z=>[z,z.p.p==='GK'?.3:cl(1+(A1(z.p,3)-65)*.01,.5,1.6)])),q=x.p;push(rnd(3,90),'y',x);q.ys=(q.ys||0)+1;q.Ys=(q.Ys||0)+1;q.yc=(q.yc||0)+1;if(q.yc>=5){q.yc=0;PEND.push({p:q,s:1})}}
if(Math.random()<.04*cl(1-(FA(6)-65)*.01,.6,1.4)){const x=pick(L),q=x.p,lastEv=Math.max(9,...ev.filter(e=>e[3]===q.id||e[5]===q.id).map(e=>e[0]));push(rnd(Math.min(lastEv+1,90),90),'r',x);q.rs=(q.rs||0)+1;q.Rs=(q.Rs||0)+1;PEND.push({p:q,s:rnd(1,3)})}
L.forEach(x=>{if(!ev.some(e=>e[1]==='r'&&e[3]===x.p.id)&&Math.random()<.015*(1+(100-(x.p.ft??100))/100*1.5)*(1-.15*((c.mg&&c.mg.dr)||0))*(1-.1*((c.mg&&c.mg.st&&c.mg.st.ex&&c.mg.st.ex.hz)||0))){const q=x.p,r=Math.random();push(rnd(5,89),'i',x);q.ij=(q.ij||0)+1;q.Ij=(q.Ij||0)+1;PEND.push({p:q,i:r<.5?rnd(1,2):r<.85?rnd(3,5):r<.97?rnd(6,10):rnd(11,16)})}})}
{const used=new Set(L.map(x=>x.p.id));let bn=(c.bench||[]).map(id=>c.players.find(q=>q.id===id)).filter(q=>q&&!used.has(q.id)&&avail(q));if(!c.owner&&!bn.length)bn=c.players.filter(q=>!used.has(q.id)&&avail(q)).sort((a,b)=>ef(b)-ef(a)).slice(0,5);bn=bn.slice(0,5);const mins={},subs=[],done=new Set(),mk=(x,t,force)=>{if(subs.length>=3||done.has(x.p.id)||x.p.p==='GK'||ev.some(e=>e[1]==='r'&&e[3]===x.p.id))return;const o=bn.filter(q=>q.p===x.p.p&&(force||ef(q)>=ef(x.p)-6)).sort((a,b)=>ef(b)-ef(a))[0];if(!o)return;bn=bn.filter(q=>q!==o);done.add(x.p.id);subs.push({x,o,t})};(c.sp||[]).forEach(s=>{const x=L.find(z=>z.p.id===s.o),o=bn.find(q=>q.id===s.i);if(x&&o&&subs.length<3&&!done.has(x.p.id)&&!ev.some(e=>e[1]==='r'&&e[3]===x.p.id)){bn=bn.filter(q=>q!==o);done.add(x.p.id);subs.push({x,o,t:s.m})}});ev.filter(e=>e[1]==='i').forEach(e=>{const x=L.find(z=>z.p.id===e[3]);if(x)mk(x,e[0],1)});L.filter(x=>(x.p.ft??100)<80).sort((a,b)=>(a.p.ft??100)-(b.p.ft??100)).forEach(x=>mk(x,rnd(55,80),0));subs.forEach(({x,o,t})=>{const q=x.p;ev.forEach(e=>{if(e[1]==='i')return;if(e[3]===q.id&&e[0]>t){if(e[1]==='g'){q.gl--;q.Gl--;o.gl=(o.gl||0)+1;o.Gl=(o.Gl||0)+1;e[3]=o.id;e[4]=o.n}else e[0]=rnd(1,Math.max(1,t-1))}if(e[1]==='g'&&e[5]===q.id&&e[0]>t){q.as--;q.As--;o.as=(o.as||0)+1;o.As=(o.As||0)+1;e[5]=o.id;e[6]=o.n}});mins[q.id]=t;mins[o.id]=90-t;q.mn-=90-t;q.Mn-=90-t;o.gp=(o.gp||0)+1;o.Gp=(o.Gp||0)+1;o.mn=(o.mn||0)+90-t;o.Mn=(o.Mn||0)+90-t;ev.push([t,'s',side,q.id,q.n,o.id,o.n])});ev.mins=mins;ev.played=L.map(x=>x.p).concat(subs.map(z=>z.o));return ev}}
async function playDay(st){
  const cs={};(await db.collection('clubs').get()).docs.forEach(d=>{cs[d.id]=cp(d.data())});
  const pl=cp(((await db.doc('market/pool').get()).data()||{}).list||[]),PL0=new Set(pl.map(p=>p.id)),ORIG={};IDS.forEach(k=>{if(cs[k])ORIG[k]=cp(cs[k])});
  PEND=[];INC={};CURS=st.season;CURMD=st.md;const res=[];const POS={};table().forEach((r,i)=>POS[r.id]=i+1);const RES={};
  AUTOF=true;
  for(const[h,a]of ROUNDS[st.md-1]){
    cs[h]._wx=cs[a]._wx=wxOf(st.season,st.md,h);const H=rate(cs[h]),A=rate(cs[a]);H.att*=1+homeAdv(cs[h],st);
    const lh=(X,Y)=>cl(1.54*Math.pow(X.att/Y.def,3)*Y.gx,.2,4.5),la=(X,Y)=>cl(1.4*Math.pow(Y.att/X.def,3)*X.gx,.2,4.5);
    const ss=(c,d)=>{const p=c.owner&&c.hs;return p?((d<0?p.b:d>0?p.a:p.e)||null):null},r2=(c,s)=>{if(!s)return rate(c);const o=c.style;c.style=s;const r=rate(c);c.style=o;return r};
    let hg,ag,e1,e2,ms=null;const sm=simMatch(cs[h],cs[a],[H,A],d=>{const H2=r2(cs[h],ss(cs[h],d)),A2=r2(cs[a],ss(cs[a],-d));H2.att*=1+homeAdv(cs[h],st);return[H2,A2]});
    if(sm){hg=sm.hg;ag=sm.ag;e1=sm.eh;e2=sm.ea;ms=sm.ms}
    else{const hg1=pois(lh(H,A)/2),ag1=pois(la(H,A)/2);
    const H2=r2(cs[h],ss(cs[h],hg1-ag1)),A2=r2(cs[a],ss(cs[a],ag1-hg1)),hg2=pois(lh(H2,A2)/2),ag2=pois(la(H2,A2)/2);hg=hg1+hg2;ag=ag1+ag2;
    const gmk=(n1,n2)=>[...Array(n1)].map(()=>rnd(1,45)).concat([...Array(n2)].map(()=>rnd(46,90)));
    e1=stat(cs[h],hg,0,gmk(hg1,hg2));e2=stat(cs[a],ag,1,gmk(ag1,ag2))}
    const n1=upd(cs[h],e1,hg-ag),n2=upd(cs[a],e2,ag-hg);res.push([h,a,hg,ag,[...e1,...e2].sort((x,y)=>x[0]-y[0]),[n1,n2],cs[h]._wx,ms]);delete cs[h]._wx;delete cs[a]._wx;
    RES[h]=hg>ag?'S':hg<ag?'N':'U';RES[a]=ag>hg?'S':ag<hg?'N':'U';
    [[e1,ag],[e2,hg]].forEach(([e,cg])=>{if(cg===0)(e.played||[]).forEach(q=>{if(q&&q.p==='GK'){q.zn=(q.zn||0)+1;q.Zn=(q.Zn||0)+1}})});
  }
  AUTOF=false;
  IDS.forEach(id=>reha(cs[id]));PEND.forEach(x=>{if(x.i){x.p.inj=Math.max(x.p.inj||0,x.i);x.p.i0=x.p.inj;x.p.it=injName(x.p.inj)}if(x.s)x.p.sus=Math.max(x.p.sus||0,x.s)});PEND=[];
  IDS.forEach(id=>{const c=cs[id];c.id=id;const co0=(c.mg&&c.mg.co)||0;if(!c.owner)runTrain(c,co0);c.players.forEach(p=>train(p,null,co0));const hm=res.some(r=>r[0]===id);c._dv=res.some(r=>(r[0]===id&&r[1]===c.rv)||(r[1]===id&&r[0]===c.rv));econDay(c,hm,RES[id]||'U',POS[id]||6,st.md,st.season)});pl.forEach(p=>train(p,'L'));
  if(Math.random()<.4)pl.push(newP(pick(['GK','DEF','MID','MID','FWD']),54,17,30));
  let season=st.season,m=st.md+1,list=pl;
  if(st.md>=NMD){
    season++;m=1;
    {const FP=finalPos(st.season,res),ROLE=[];
    IDS.forEach(id=>{const c=cs[id],mm=MGD(c),ps=FP[id]||NC;{const pz=([0,8,6,5,4,3,2.5,2,1.5,1.2,1,.8,.6,.4,.2,0,0,0,0][ps]||0)*1e6;c.budget+=pz;if(c.owner&&pz)mm.news.unshift('Preisgeld für Platz '+ps+': '+eur(pz)+'.')}
      if(c.owner){const g=+mm.goal,bn={1:10e6,3:6e6,6:3e6,9:1.5e6,12:.6e6,8:1.5e6,10:.6e6}[g]||0;
        if(ps<=g){c.budget+=bn;mm.trust=cl(mm.trust+10,0,100);mm.fans=cl(mm.fans+4,0,100);mm.news.unshift('Saisonziel (Top '+g+') erreicht, Platz '+ps+'. Prämie '+eur(bn)+'.')}
        else{mm.trust=cl(mm.trust-15,0,100);mm.fans=cl(mm.fans-3,0,100);mm.news.unshift('Saisonziel (Top '+g+') verfehlt, Platz '+ps+'.')}
        {const gs=gSt(id,st.season,res,c,mm);GSLOTS.forEach(sl=>{const gid=gSel(c,mm,sl,st.season),r=gRes(gid,gs),w=r.d.rw;if(r.ok){c.budget+=w.m;mm.trust=cl(mm.trust+w.t,0,100);mm.fans=cl(mm.fans+w.f,0,100);mm.news.unshift('Ziel '+GSN[sl]+' erreicht ('+r.d.l+'): '+eur(w.m)+', Vertrauen +'+w.t+(w.f?', Fans +'+w.f:'')+'.')}else{const ms=r.d.ms;mm.trust=cl(mm.trust-ms.t,0,100);mm.fans=cl(mm.fans-ms.f,0,100);mm.news.unshift('Ziel '+GSN[sl]+' verfehlt ('+r.d.l+'): '+gTxt(r,gs)+', Vertrauen −'+ms.t+(ms.f?', Fans −'+ms.f:'')+'.')}})}
        const rel=c.players.filter(p=>(p.ct??3)-1<=0);
        if(rel.length){rel.forEach(p=>ROLE.push(p));c.players=c.players.filter(p=>(p.ct??3)-1>0);mm.news.unshift(rel.length+' Spieler sind ablösefrei gegangen: '+rel.slice(0,4).map(p=>p.n).join(', ')+(rel.length>4?' …':''))}
        c.players.forEach(p=>{p.ct=(p.ct??3)-1});
        mm.b0=c.budget;mm.sv0=c.players.reduce((s,q)=>s+q.v,0);mm.op=0;mm.g2=mm.g3=mm.g4=mm.g5=null;mm.yt=genYouth(mm.ac);mm.news.unshift('3 Jugendspieler stehen zur Auswahl: Such dir einen aus (Manager-Tab, Jugend & Stab).');
      }else{c.players.forEach(p=>{p.ct=rnd(2,3)});if(c.players.length<24){const y=genYouth(mm.ac).sort((a,b)=>b.pt-a.pt)[0];if(y)c.players.push(y)}}
      mm.news=mm.news.slice(0,8);c.mg=mm});
    {const ch=IDS.find(id=>FP[id]===1);if(ch){try{const cw=((CUPS['s'+st.season]||{}).win)||'',b=cw&&cw!==ch&&cs[cw]?cw:IDS.find(id=>FP[id]===2);if(b){const nk=nextKO(st.nextSim),su=sunKO(st.nextSim),ko=su<nk-2*3600e3?su:nk-3*3600e3;await db.collection('friendlies').add({from:ch,to:b,fn:cs[ch].name,tn:cs[b].name,ko,st:'accepted',sc:1,ts:Date.now()})}}catch(e){}window._hof=(st.hof||[]).concat({season:st.season,id:ch,name:cs[ch].name});IDS.forEach(id=>{const c=cs[id];if(c.owner){c.mg.news.unshift('🏆 Meister der Saison '+st.season+': '+cs[ch].name+(id===ch?' – das bist du!':''));c.mg.news=c.mg.news.slice(0,8);if(id===ch){c.mg.fans=cl(c.mg.fans+5,0,100);c.mg.trust=cl(c.mg.trust+5,0,100)}}})}}
    try{const all=[];IDS.forEach(id=>cs[id].players.forEach(p=>all.push([p,id])));const top=k=>all.filter(([p])=>p[k]>0).sort((a,b)=>b[0][k]-a[0][k]).slice(0,5).map(([p,id])=>({n:p.n,c:cs[id].name,v:p[k]}));const T={};IDS.forEach(id=>T[id]={pts:0,gf:0,ga:0});const ad=r=>r.forEach(([h,a,hg,ag])=>{if(!T[h]||!T[a])return;T[h].gf+=hg;T[h].ga+=ag;T[a].gf+=ag;T[a].ga+=hg;if(hg>ag)T[h].pts+=3;else if(hg<ag)T[a].pts+=3;else{T[h].pts++;T[a].pts++}});Object.values(md).filter(x=>x.season===st.season).forEach(x=>ad(x.r));ad(res);const mvp=all.slice().sort((a,b)=>b[0].v-a[0].v)[0];window._arc={season:st.season,mv:mvp?{n:mvp[0].n,c:cs[mvp[1]].name,v:mvp[0].v}:null,tab:IDS.slice().sort((a,b)=>(FP[a]||99)-(FP[b]||99)).map(id=>({id,n:cs[id].name,pos:FP[id],pts:T[id].pts,gf:T[id].gf,ga:T[id].ga})),gl:top('gl'),as:top('as'),cup:((CUPS['s'+st.season]||{}).win)||''}}catch(e){}
    window._rel=ROLE}
    IDS.forEach(id=>cs[id].players.forEach(p=>{p.a++;p.v=vOf(p);p.gp=p.gl=p.as=p.mn=p.ys=p.rs=p.ij=p.yc=p.zn=0;p.nt=p.nn=0;p.ft=100;p.fm=70}));
    list=pl.filter(p=>p.a<34).concat((window._rel||[]).filter(p=>p.a<33));list.forEach(p=>{p.a++;p.v=vOf(p)});window._rel=[];
    for(let k=0;k<8;k++)list.push(newP(pick(['GK','DEF','MID','FWD']),54,17,20));
  }
  await db.doc('matches/s'+st.season+'_'+st.md).set({season:st.season,md:st.md,r:res,ko:st.nextSim});feedDay(st,res,cs);
  for(const id of IDS){const cur=cp((await db.doc('clubs/'+id).get()).data()),o=ORIG[id],c=cs[id],oids=new Set(o.players.map(p=>p.id)),cids=new Set(cur.players.map(p=>p.id));
    let players=c.players.filter(p=>!(oids.has(p.id)&&!cids.has(p.id)));cur.players.forEach(p=>{if(!oids.has(p.id)&&!players.some(q=>q.id===p.id))players.push(p)});
    players.forEach(p=>{const a=cur.players.find(q=>q.id===p.id),b=o.players.find(q=>q.id===p.id);if(a&&b&&a.ct!==b.ct)p.ct=a.ct});
    const budget=cur.budget+(c.budget-o.budget);let mg=c.mg;if(mg&&cur.mg){mg=cp(mg);const om=o.mg||{};Object.keys(cur.mg).forEach(k=>{if(k==='news'||k==='hist')return;if(JSON.stringify(cur.mg[k])!==JSON.stringify(om[k]))mg[k]=cur.mg[k]})}
    await db.doc('clubs/'+id).update(Object.assign({budget,players,fin:c.fin,mg,fx:c.fx||null},c.owner?{led:ledDay(cur,c,o,st)}:{}))}
  {const cl_=cp(((await db.doc('market/pool').get()).data()||{}).list||[]),ci=new Set(cl_.map(p=>p.id)),rem=new Set([...PL0].filter(i=>!ci.has(i)));list=list.filter(p=>!rem.has(p.id));const have=new Set(list.map(p=>p.id));cl_.forEach(p=>{if(!PL0.has(p.id)&&!have.has(p.id))list.push(p)})}
  await db.doc('market/pool').set({list});
  try{await resolveCpuOffers()}catch(e){console.error(e)}
  try{await expireListings(st)}catch(e){console.error(e)}
  await db.doc('game/state').update(Object.assign({season,md:m,nextSim:nextKO(st.nextSim)},window._hof?{hof:window._hof}:{}));window._hof=null;if(window._arc){try{await db.doc('archive/s'+window._arc.season).set(window._arc)}catch(e){}window._arc=null}if(CUPMD.includes(st.md))try{await cupHook(st)}catch(e){console.error(e)}
  try{await makeAuctions()}catch(e){console.error(e)}
  try{await marketDrop(st)}catch(e){console.error(e)}
}

function table(){
  const t={};IDS.forEach(id=>{if(clubs[id])t[id]={id,name:clubs[id].name,mgr:clubs[id].mgr,sp:0,s:0,u:0,n:0,tp:0,tg:0,pts:0}});
  Object.values(md).filter(x=>x.season===S.season&&(!x.ko||Date.now()>=x.ko+LIVE)).forEach(x=>x.r.forEach(([h,a,hg,ag])=>{
    const H=t[h],A=t[a];if(!H||!A)return;H.sp++;A.sp++;H.tp+=hg;H.tg+=ag;A.tp+=ag;A.tg+=hg;
    if(hg>ag){H.s++;A.n++;H.pts+=3}else if(hg<ag){A.s++;H.n++;A.pts+=3}else{H.u++;A.u++;H.pts++;A.pts++}}));
  return Object.values(t).sort((x,y)=>y.pts-x.pts||(y.tp-y.tg)-(x.tp-x.tg)||y.tp-x.tp);
}

function render(){
  if(!(ready.s&&ready.c&&ready.p&&ready.m))return;
  try{const mc=mine(),want=mc&&mc.mg&&mc.mg.ev&&EVD[mc.mg.ev.id],o=document.getElementById('evov');if(want){let b=o;if(!b){b=document.createElement('div');b.id='evov';b.style.cssText='position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.72);overflow:auto;padding:16px;display:flex;flex-direction:column;justify-content:center';document.body.appendChild(b)}const h=evCard(mc);if(b.dataset.h!==h){b.innerHTML=h;b.dataset.h=h}}else if(o)o.remove()}catch(e){}
  if(banGate())return;
  OWN={};Object.values(clubs).forEach(c=>(c.players||[]).forEach(p=>{OWN[p.id]=c.name}));
  const m=$('#main');
  if(!S||!IDS.every(id=>clubs[id])){$('#top').textContent='';$('#nav').innerHTML='';m.innerHTML='<div class="card">Das Spiel wird gerade vorbereitet. Bitte später nochmal öffnen.</div>';return}
  const dr=D&&(D.status==='lobby'||D.status==='running'),c=mine(),inc=c?offers.filter(o=>(o.to===c.id&&o.st==='open')||(o.from===c.id&&o.st==='counter')).length+FRS.filter(f=>f.to===c.id&&f.st==='open'&&f.ko>Date.now()).length:0,next=new Date(S.nextSim).toLocaleString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  setH('#ttl',c?crest(c.id,26)+esc(c.name):'⚽ Websoccer');
  setH('#top',(c?`<span class="chip g">💰 ${mio(c.budget)}</span>`:'')+`<span class="chip">${dr?(D.status==='lobby'?'🎯 Draft-Lobby':'🎯 Draft läuft'):`Saison ${S.season} · Spieltag ${S.md}/${NMD}`}</span>`+(dr?'':`<span class="chip">⏱ ${next}</span>`)+(c?pushChip():''));
  const tabs=dr?(c?[['draft','Draft'],['squad','Kader'],['table','Tabelle'],['chat','Chat']]:[['draft','Draft'],['table','Tabelle'],['chat','Chat'],['claim','Verein wählen']]):c?[['table','Tabelle'],['matches','Spiele'],['stats','Statistik'],['live','Live'],['news','News'],['cup','Pokal'],['squad','Kader'],['mgr','Manager'],['market','Transfers'],['auction','Auktion'],['offers','Angebote'+(inc?' ('+inc+')':'')],['chat','Chat']].concat(c&&(isAdm()||!ADM)?[['admin','Admin']]:[]):[['table','Tabelle'],['matches','Spiele'],['stats','Statistik'],['live','Live'],['chat','Chat'],['claim','Verein wählen']];
  if(!window._ini){window._ini=1;if(c&&!dr)tab='home'}tabs.sort((a,b)=>(ORD[a[0]]??9)-(ORD[b[0]]??9));const must=!c&&me!=='u_serverbot'&&IDS.some(id=>!clubs[id].owner)&&!(D&&D.status==='running');if(must){tabs.splice(0,tabs.length,['claim','Verein gründen']);tab='claim';setH('#top','')}const GRP=!!c&&!dr&&!must;if(GRP){if(!VALIDTAB.includes(tab)||(tab==='admin'&&!(isAdm()||!ADM)))tab='home'}else if(!tabs.find(t=>t[0]===tab))tab=dr?'draft':c?'squad':'claim';
  if(must){setH('#nav','');setH('#sub','')}else if(GRP){groupNav(c,inc);clubTheme(c)}else{setH('#sub','');const cap=tabs.length<=5?5:4,mainT=tabs.slice(0,cap),rest=tabs.slice(cap);window._rest=rest;setH('#nav',mainT.concat(rest.length?[['more','Mehr']]:[]).map(([k,l])=>`<button class="${k===tab||(k==='more'&&rest.some(t=>t[0]===tab))?'on':''}" onclick="${k==='more'?'moreSheet()':`go('${k}')`}"><span class="ic">${IC[k]||IC.more}</span><span>${l}</span>${k==='more'&&inc?'<i class="bdg"></i>':''}</button>`).join(''))}
  if(tab==='table'){
    m.innerHTML=`<div class="card tw"><table><tr><th>#</th><th>Verein</th><th>Sp</th><th>S</th><th>U</th><th>N</th><th>Tore</th><th>Pkt</th></tr>`+table().map((r,i)=>`<tr class="${c&&r.id===c.id?'me':''}${i<3?' top':''}"><td>${i+1}</td><td>${cn(r.id)}${r.mgr?` <span class="mut">(${esc(r.mgr)})</span>`:''}</td><td>${r.sp}</td><td>${r.s}</td><td>${r.u}</td><td>${r.n}</td><td>${r.tp}:${r.tg}</td><td><b>${r.pts}</b></td></tr>`).join('')+`</table></div>${(S.hof&&S.hof.length)?`<div class="card"><b>🏆 Meister</b>${S.hof.slice().reverse().map(h=>`<div class="row" style="justify-content:space-between"><span>Saison ${h.season}</span><span>${clubs[h.id]?cn(h.id):esc(h.name)}</span></div>`).join('')}</div>`:''}<p class="mut">Spieltage: jeden Montag 20:00, Mittwoch 20:00 und Samstag 18:00 Uhr (deutsche Zeit). Wird die Seite dann nicht geöffnet, wird der Spieltag beim nächsten Öffnen nachgeholt.</p>`;tblPatch(c);
  }else if(tab==='matches'){
    const d=mdSel||Math.max(1,S.md-1),key='s'+S.season+'_'+d,x=md[key],pl=ROUNDS[d-1];
    m.innerHTML=`<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><button onclick="mdGo(-1)">◀</button><b>Spieltag ${d}</b><button onclick="mdGo(1)">▶</button></div>`+pl.map(([h,a])=>{const r=x&&x.r.find(q=>q[0]===h&&q[1]===a),s=r?mstate(x,r):null;return`<div class="match" ${r?`onclick="showM('${key}','${h}','${a}')" style="cursor:pointer"`:''}><span>${cn(h)}</span><b>${scoreTxt(x,s)}</b><span>${cn(a)}</span></div>`}).join('')+`<div class="mut" style="font-size:12px;margin-top:6px">Tippe auf ein Spiel für Spielbericht und Ticker. Spieltage: Montag 20:00, Mittwoch 20:00 und Samstag 18:00 Uhr. Aufstellung und Transfers sind bis 15 Minuten vor Anpfiff wirksam.</div>`+`</div>`+tipsHTML(d,c);
  }else if(tab==='mgr'&&c){m.innerHTML=mgrHTML(c);
  }else if(tab==='squad'){
    ((c)=>{
    const L=effLineup(c),ids=new Set(L.filter(x=>x.p).map(x=>x.p.id)),O={GK:0,DEF:1,MID:2,FWD:3};
    const ps=c.players.slice().sort((x,y)=>O[x.p]-O[y.p]||y.s-x.s);
    const dot=x=>`<button onclick="pickSlot('${x.key}')" style="background:none;border:0;padding:0;text-align:center;width:72px;color:#fff;position:relative;top:${({DM:16,OM:-16})[x.role]||0}px"><div style="position:relative;width:44px;height:44px;margin:auto;border-radius:50%;background:#555;box-shadow:0 0 0 3px ${sel===x.key?'#ffd54a':'#fff'};display:flex;align-items:center;justify-content:center;font-weight:700">${x.p?face(x.p,44)+`<span style="position:absolute;right:-8px;bottom:-4px;background:${tcol(x.p.s)};border:2px solid #fff;border-radius:9px;padding:0 5px;font-size:11px">${x.p.s}</span>`:'?'}</div><div style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${x.p?esc(x.p.n.split(' ').pop()):'leer'}</div><div style="font-size:10px;color:${x.p&&fit(x.p,x.role)<1?'#ffb4b4':'#fff'}">${PD[x.role]}${x.p&&fit(x.p,x.role)<1?' −'+Math.round((1-fit(x.p,x.role))*100)+'%':''}</div></button>`;
    const pitch=['FWD','MID','DEF','GK'].map(pos=>`<div style="display:flex;justify-content:space-around;align-items:center;flex:1">`+L.filter(x=>x.pos===pos).map(dot).join('')+`</div>`).join('');
    const sl=sel&&L.find(x=>x.key===sel);
    const pk=sl?`<div class="card lst" id="pkp"><b>${DPN[sl.role]}: Spieler wählen</b>${sl.opts&&sl.opts.length>1?`<div class="mut" style="font-size:12px;margin:4px 0 4px">Rolle dieses Platzes</div><div class="row" style="gap:6px;margin-bottom:8px">${sl.opts.map(r=>`<button class="${sl.role===r?'on':''}" onclick="setRole('${sl.key}','${r}')">${PD[r]}</button>`).join('')}</div>`:''}<div class="mut" style="font-size:12px;margin:2px 0 6px">Auf der falschen Position wird ein Spieler schwächer (Abzug in %).</div>${(()=>{const cand=c.players.filter(p=>avail(p)&&!ids.has(p.id)).sort((x,y)=>efs(y,sl.role)-efs(x,sl.role)),show=pkAll?c.players.slice().sort((x,y)=>efs(y,sl.role)-efs(x,sl.role)):[...(sl.p?[sl.p]:[]),...cand.slice(0,4)];return `<div class="mut" style="font-size:12px;margin:2px 0 6px">${pkAll?'Alle Spieler':'Die besten noch nicht aufgestellten Spieler für diesen Platz'}</div>`+show.map(p=>prow(p,!avail(p)?`<span class="mut">${p.inj>0?'🤕':'🟥'}</span>`:sl.p&&sl.p.id===p.id?'<span class="mut">●</span>':`<button class="pri" onclick="event.stopPropagation();setSlot('${sl.key}','${p.id}')">${ids.has(p.id)?'Tauschen':'Einsetzen'}</button>`,fit(p,sl.role)<1?'<span style="color:var(--bad)">−'+Math.round((1-fit(p,sl.role))*100)+' %</span>':'')).join('')+`<button style="width:100%;margin-top:8px" onclick="pkAll=!pkAll;render()">${pkAll?'Nur die besten zeigen':'Alle Spieler anzeigen'}</button>`})()}</div>`:'';
    m.innerHTML=`${frBar(c)}${(()=>{const e=L.filter(x=>!x.p).length;return e?`<div class="card warn"><b>⚠️ ${e} Platz${e>1?'e':''} in der Aufstellung leer</b><div class="mut">Tippe im Feld auf einen Platz, dann kannst du Rolle und Spieler wählen. Leere Plätze zählen als sehr schwache Spieler, es gibt keine Auto-Aufstellung.</div></div>`:''})()}${outCard(c)}<div class="row" style="gap:6px;margin-bottom:10px"><button class="pri" onclick="bestElf()">✨ Beste Elf vorschlagen</button></div>${undoBar()}<div class="card row"><span>Formation</span><select onchange="setForm(this.value)">${Object.keys(FORM).map(k=>`<option value="${k}" ${k===c.formation?'selected':''}>${k.split('').join('-')}</option>`).join('')}</select></div><div style="background:repeating-linear-gradient(0deg,#1f8a4f 0 40px,#1b7f48 40px 80px);border:1px solid rgba(255,255,255,.22);border-radius:22px;box-shadow:inset 0 0 0 7px rgba(255,255,255,.05);height:400px;display:flex;flex-direction:column;padding:8px 0;margin-bottom:10px">${pitch}</div><p class="mut" style="margin-top:-4px">Tippe auf einen Spieler im Feld, um ihn auszutauschen. Die Aufstellung zählt bis 15 Minuten vor Anpfiff.</p>${pk}${benchCard(c,ids)}${taktikHTML(c)}${hsHTML(c)}${presetsHTML(c)}${tacHTML(c)}${levelCard(c)}${squadListHTML(c,ids)}<p class="mut">Tippe auf einen Spieler für Profil und Verkauf. ⚡ Fitness sinkt bei Einsätzen, ▲▼ Form steigt mit Toren und Siegen.</p>`;
    })(vc(c));
  }else if(tab==='market'){
    const now=Date.now(),op=Object.values(auctions).filter(a=>a.st==='open'&&(mp==='ALL'||dpOf(a.p)===mp||a.p.dp2===mp)).sort((x,y)=>x.end-y.end),dn=Object.values(auctions).filter(a=>a.st!=='open').sort((x,y)=>y.end-x.end).slice(0,6);
    m.innerHTML=`<details class="card"><summary>🛒 Transfermarkt</summary><div class="mut">Jeden Spieler kannst du über die Suche oder sein Profil anschreiben, egal ob vereinslos oder bei einem Verein. Computer-Vereine und die Spieler auf dem Markt antworten beim nächsten Spieltag: Bei mehreren Angeboten gewinnt das höchste. Nach jedem 2. Spieltag kommen 6 neue Spieler auf den Markt, die bisherigen verschwinden. Auktionen startet der Admin zwischendurch, sie laufen 4 Stunden mit geheimen Geboten. Der Vertrag läuft 3 Spielzeiten.</div></details>${(()=>{const L=(pool||[]).slice().sort((a,b)=>b.s-a.s);return`<div class="card lst"><b>Auf dem Markt</b><div class="mut" style="font-size:12px;margin:2px 0 6px">Diese Spieler sind bis zum nächsten Wechsel nach 2 Spieltagen verfügbar.</div>${L.length?L.map(p=>prow(p,'','Marktwert '+eur(p.mv||p.v))).join(''):'<div class="mut">Zurzeit sind keine Spieler auf dem Markt.</div>'}</div>`})()}${(()=>{const L=[];IDS.forEach(id=>{const k=clubs[id];if(k&&k.owner)(k.players||[]).forEach(p=>{if(p.ls)L.push(p)})});L.sort((a,b)=>b.s-a.s);return L.length?`<div class="card lst"><b>Von Managern angeboten</b><div class="mut" style="font-size:12px;margin:2px 0 6px">Hier kannst du bieten. Das höchste Gebot ab Mindestpreis gewinnt beim nächsten Spieltag.</div>${L.map(p=>prow(p,'','Ab '+eur(p.ls.ask)+' · Marktwert '+eur(p.v))).join('')}</div>`:''})()}<div class="cats">${['ALL','GK','IV','LV','RV','DM','ZM','OM','LM','LA','RA','MS'].map(p=>`<button class="${p===mp?'on':''}" onclick="mp='${p}';render()">${p==='ALL'?'Alle':PD[p]||p}</button>`).join('')}</div>`+(op.length?op.map(a=>aucCard(a,c,now)).join(''):'<div class="card mut">Zurzeit läuft keine Auktion. Spieler findest du über die Suche, dort kannst du ihnen ein Angebot machen.</div>')+(dn.length?`<div class="card"><b>Zuletzt</b>${dn.map(a=>`<div class="pr" onclick="showP('${a.p.id}')" style="padding:9px 0"><div class="pm"><div class="pn">${esc(a.p.n)}</div><div class="ps">${PX(a.p)} · Stärke ${a.p.s}</div></div><div class="pv ps">${a.st==='sold'?'🔨 '+esc(clubs[a.winner]?clubs[a.winner].name:'?')+' · '+eur(a.price):'kein Gebot'}</div></div>`).join('')}</div>`:'');
  }else if(tab==='draft'){
    m.innerHTML=draftHTML(c);
  }else if(tab==='stats'){
    m.innerHTML=statsHTML();
  }else if(tab==='live'){
    const cur=Object.values(md).sort((p,q)=>(q.season-p.season)||(q.md-p.md))[0];
    if(!cur){m.innerHTML=frLiveHTML()+'<div class="card">Noch kein Spieltag gespielt. Sobald der erste Spieltag ansteht, kannst du ihn hier live verfolgen.</div>';return}
    if(!$('#lv'))m.innerHTML='<div id="lv"><div id="lvfr"></div><div class="card" id="lvh"></div><div class="card" id="lvg"></div><div class="card" id="lvf"></div></div>';
    const key='s'+cur.season+'_'+cur.md,s0=mstate(cur,cur.r[0]),now=Date.now(),feed=[];setH('#lvfr',frLiveHTML());
    setH('#lvh',`<b>Spieltag ${cur.md}</b><div class="mut" style="margin-top:2px">`+(s0.st==='pre'?`Anpfiff um ${tm(cur.ko)} · in ${cd(cur.ko-now)}`:s0.st==='live'?`<span style="color:var(--bad)">●</span> <b>LIVE ${s0.min}'</b>`:'beendet')+'</div>');
    setH('#lvg',cur.r.map(r=>{const s=mstate(cur,r);return`<div class="match" style="cursor:pointer" onclick="showM('${key}','${r[0]}','${r[1]}')"><span>${c&&(r[0]===c.id||r[1]===c.id)?'★ ':''}${esc(clubs[r[0]].name)}</span><b>${scoreTxt(cur,s)}</b><span>${esc(clubs[r[1]].name)}</span></div>`}).join('')+'<div class="mut" style="font-size:12px;margin-top:6px">Tippe auf ein Spiel für den Einzel-Ticker.</div>');
    cur.r.forEach(r=>{const s=mstate(cur,r);if(s.st==='pre')return;let hg=0,ag=0;(r[4]||[]).forEach(e=>{if(e[1]==='g'){e[2]?ag++:hg++}if(s.st==='fin'||e[0]<=s.min)feed.push({e,r,sc:hg+':'+ag})})});
    feed.sort((p,q)=>q.e[0]-p.e[0]);
    setH('#lvf','<b>Liveticker</b>'+(feed.length?feed.slice(0,50).map(f=>`<div style="padding:6px 0;border-bottom:1px solid var(--line)"><span class="mut">${f.e[0]}'</span> ${evLine(f.e,clubs[f.r[0]].name,clubs[f.r[1]].name)}${f.e[1]==='g'?` <b>${f.sc}</b>`:''}<div class="mut" style="font-size:12px">${esc(clubs[f.r[0]].name)} – ${esc(clubs[f.r[1]].name)}</div></div>`).join(''):'<div class="mut" style="margin-top:6px">Noch keine Ereignisse.</div>'));
  }else if(tab==='auction'){
    if(document.activeElement&&String(document.activeElement.id).startsWith('ba_'))return;
    m.innerHTML=auctionHTML(c);
  }else if(tab==='offers'){
    const inn=offers.filter(o=>o.to===c.id&&o.st==='open'),out=offers.filter(o=>o.from===c.id).slice(0,15),stl={open:'offen',accepted:'angenommen',rejected:'abgelehnt',cancelled:'zurückgezogen',failed:'gescheitert',counter:'Gegenangebot'};
    const cl_=o=>o.sw?` onclick="offCmp('${o.id}')"`:'';
    const rowIn=o=>`<div class="match" style="display:block;padding:10px 0"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b>${nmId(o.pid,o.pn)}</b><span class="mut" style="text-align:right">${esc(o.fn)}</span></div><div${cl_(o)} style="margin:6px 0;${o.sw?'cursor:pointer;color:var(--acc)':''}">${offTxt(o)}${o.sw?' ›':''}</div><div class="row" style="gap:6px;flex-wrap:wrap"><button class="pri" onclick="ans('${o.id}',1)">Annehmen</button><button onclick="ans('${o.id}',0)">Ablehnen</button>${o.ty!=='loan'?`<button onclick="counterDlg('${o.id}')">Gegenangebot</button>`:''}</div></div>`;
    const rowOut=o=>`<div class="match" style="display:block;padding:10px 0"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b>${nmId(o.pid,o.pn)}</b><span class="mut" style="text-align:right">${o.st==='counter'?`Gegenangebot ${o.sw?'mit Zuzahlung ':''}<b>${eur(o.cn)}</b>`:(o.st==='open'&&o.cp?'Antwort am nächsten Spieltag':(stl[o.st]||o.st))+(o.note?' ('+esc(o.note)+')':'')}</span></div><div${cl_(o)} style="margin:6px 0;${o.sw?'cursor:pointer;color:var(--acc)':''}">${offTxt(o)}${o.sw?' ›':''}</div>${o.st==='open'?`<button onclick="cancelOffer('${o.id}')">Zurückziehen</button>`:o.st==='counter'?`<div class="row" style="gap:6px;flex-wrap:wrap"><button class="pri" onclick="ansCounter('${o.id}',1)">Annehmen</button><button onclick="ansCounter('${o.id}',0)">Ablehnen</button></div>`:''}</div>`;
    m.innerHTML=`<div class="card"><b>Eingehende Angebote</b>`+(inn.some(o=>o.sw)?`<div class="mut" style="font-size:12px;margin:4px 0">Tippe bei einem Tausch auf das Angebot, um die Spieler zu vergleichen.</div>`:'')+(inn.length?inn.map(rowIn).join(''):`<div class="mut" style="margin-top:6px">Keine offenen Angebote.</div>`)+`</div><div class="card"><b>Meine Angebote</b>`+(out.length?out.map(rowOut).join(''):`<div class="mut" style="margin-top:6px">Noch keine Angebote. Tippe auf einen Spieler eines anderen Vereins, um ein Angebot abzugeben.</div>`)+`</div>`;
  }else if(tab==='news'){
    m.innerHTML=feedHTML();
  }else if(tab==='hist'){
    m.innerHTML=histHTML(c);
  }else if(tab==='search'){
    m.innerHTML=searchHTML();
  }else if(tab==='wl'){
    m.innerHTML=wlHTML(c);
  }else if(tab==='set'){
    m.innerHTML=setHTML();
  }else if(tab==='home'){
    m.innerHTML=homeHTML(c);
  }else if(tab==='fr'){
    m.innerHTML=frHTML(c);
  }else if(tab==='cup'){
    m.innerHTML=cupHTML(c);
  }else if(tab==='admin'){
    if(document.activeElement&&document.activeElement.tagName==='INPUT')return;
    m.innerHTML=admHTML();
  }else if(tab==='chat'){
    if($('#msgs')){drawChat();return}
    m.innerHTML=`<div class="card"><div id="msgs" style="max-height:55vh;overflow-y:auto"></div></div><div class="row"><input id="ci" maxlength="300" placeholder="Nachricht…" style="flex:1;margin:0" onkeydown="if(event.key==='Enter')sendChat()"><button class="pri" onclick="sendChat()">Senden</button></div>`;
    drawChat();$('#msgs').scrollTop=1e9;
  }else if(tab==='claim'){
    const free=IDS.filter(id=>!clubs[id].owner);
    if(document.activeElement&&document.activeElement.tagName==='INPUT')return;
    if(!cf)cf={n:'',t:'',m:(me||'').replace(/^u_/,''),a:5,b:9,c:9,s:0,p:0,e:0,tm:0,t2:'',tx:0,ty:0,ts:100,ex:0,ey:0,es:100};
    const sw=(k)=>PAL.map((c,i)=>`<button onclick="cfSet('${k}',${i})" style="width:34px;height:34px;min-height:0;padding:0;border-radius:50%;background:${c};border:${cf[k]===i?'3px solid var(--acc)':'2px solid var(--line)'}"></button>`).join('');
    const cur=o=>Object.assign({a:cf.a,b:cf.b,c:cf.c,s:cf.s,p:cf.p,e:cf.e,m:cf.tm,t2:cf.t2,tx:cf.tx,ty:cf.ty,ts:cf.ts,ex:cf.ex,ey:cf.ey,es:cf.es,t:cf.t||(cf.n||'??').slice(0,2).toUpperCase()},o);
    const rg=(k,l,mn,mx)=>`<div style="display:flex;align-items:center;gap:10px;margin:2px 0"><span class="mut" style="width:112px;flex:0 0 auto;font-size:13px">${l}</span><input type="range" min="${mn}" max="${mx}" value="${cf[k]}" oninput="cf.${k}=+this.value;cfPrev()" style="flex:1;min-width:0;padding:0;min-height:28px;background:none;border:0"></div>`;
    const th=(k,arr,mk)=>`<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:6px 0 12px">${arr.map((l,i)=>`<button onclick="cfSet('${k}',${i})" style="display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 2px;font-size:11px;font-weight:600;${cf[k]===i?'outline:2px solid var(--acc);':''}">${crestSvg(cur(mk(i)),34)}<span>${l}</span></button>`).join('')}</div>`;
    m.innerHTML=free.length?`<div class="card"><b>Verein gründen</b><div class="mut" style="margin:4px 0 10px">Gib deinem Verein Namen und Wappen. Danach geht es in die Draft-Lobby.</div><div style="display:flex;justify-content:center;margin:6px -16px 12px;padding:8px 0;position:sticky;top:58px;z-index:6;background:color-mix(in srgb,var(--card) 92%,transparent);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)" id="cpv">${crestSvg(cur({}),96)}</div>
    <input id="cfm" maxlength="20" placeholder="Dein Manager-Name" value="${esc(cf.m)}" oninput="cf.m=this.value" style="width:100%;box-sizing:border-box;margin-bottom:8px">
    <input id="cfn" maxlength="22" placeholder="Vereinsname (z. B. FC Mondstadt)" value="${esc(cf.n)}" oninput="cf.n=this.value;cfPrev()" style="width:100%;box-sizing:border-box;margin-bottom:8px">
    <input id="cft" maxlength="8" placeholder="Wappen-Schrift, Zeile 1 (z. B. Jules)" value="${esc(cf.t)}" oninput="cf.t=this.value.replace(/[^A-Za-zÄÖÜäöüß0-9. -]/g,'');cfPrev()" style="width:100%;box-sizing:border-box;margin-bottom:8px">
    <input id="cft2" maxlength="8" placeholder="Zeile 2, optional (z. B. C.F.)" value="${esc(cf.t2)}" oninput="cf.t2=this.value.replace(/[^A-Za-zÄÖÜäöüß0-9. -]/g,'');cfPrev()" style="width:100%;box-sizing:border-box;margin-bottom:12px">
    <div class="sec" style="margin-top:4px">Form</div>${th('s',CSN,i=>({s:i}))}
    <div class="sec" style="margin-top:4px">Muster</div>${th('p',CPN,i=>({p:i}))}
    <div class="sec" style="margin-top:4px">Symbol</div>${th('e',CEN,i=>({e:i,m:1}))}
    <div class="sec" style="margin-top:4px">Beschriftung</div><div class="row" style="margin:6px 0 12px">${['Nur Kürzel','Nur Symbol','Symbol + Kürzel'].map((l,i)=>`<button class="${cf.tm===i?'on':''}" onclick="cfSet('tm',${i})">${l}</button>`).join('')}</div>
    <div class="sec" style="margin-top:4px">Position &amp; Größe</div><div style="margin:4px 0 12px">${rg('ts','Schriftgröße',50,160)}${rg('ty','Schrift Höhe',-16,16)}${rg('tx','Schrift seitlich',-12,12)}${rg('es','Symbolgröße',50,160)}${rg('ey','Symbol Höhe',-16,16)}${rg('ex','Symbol seitlich',-12,12)}<button onclick="cfReset()" style="margin-top:6px">Zurücksetzen</button></div>
    <div class="sec" style="margin-top:4px">Hauptfarbe</div><div class="row" style="margin:6px 0 10px">${sw('a')}</div>
    <div class="sec" style="margin-top:4px">Zweitfarbe (Muster &amp; Rand)</div><div class="row" style="margin:6px 0 10px">${sw('b')}</div>
    <div class="sec" style="margin-top:4px">Symbol- und Schriftfarbe</div><div class="row" style="margin:6px 0 12px">${sw('c')}</div>
    <button class="pri" style="width:100%" onclick="claimClub()">Verein gründen</button></div>`:'<div class="card">Alle '+NC+' Plätze sind vergeben.</div>';
  }
  try{if(c&&c.owner&&c.owner===me&&S&&c.players.length>=11){const k=evToday();if(k&&!(c.mg&&c.mg.ev)&&!(c.mg&&c.mg.evk===k)&&evTried!==k){evTried=k;evGen(k)}}}catch(e){}
  try{if(false&&c&&c.owner&&S&&['squad','mgr','table','market'].includes(tab)){const dt=S.nextSim-Date.now();if(dt>0&&dt<24*3600000){const w=[],e=effLineup(c).filter(x=>!x.p).length;if(e)w.push('Aufstellung unvollständig ('+e+' leer)');if(!(MGD(c).tp||[]).some(x=>x&&x.pid))w.push('kein Training geplant');if(!(c.bench||[]).length)w.push('keine Bank gewählt');if(w.length)m.insertAdjacentHTML('afterbegin',`<div class="card" style="border:2px solid #e09a1a"><b>⏰ Spieltag in ${dt<3600000?Math.max(1,Math.round(dt/60000))+' Min.':Math.round(dt/3600000)+' Std.'}</b><div class="mut" style="margin-top:4px">${w.join(' · ')}</div></div>`)}}}catch(e){}
}
