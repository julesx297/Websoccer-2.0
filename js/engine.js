/* Spielengine: Ballbesitz-Simulation. Das Spiel läuft Aktion für Aktion (Pass, Dribbling, Zweikampf, Schuss, Foul, Ecke).
   Die Teamstärke (rate) setzt den Rahmen, die Attribute der Spieler entscheiden, wer was macht. */
const EY={GK:4,IV:22,LV:30,RV:30,DM:38,ZM:50,OM:62,LM:54,RM:54,LA:70,RA:70,MS:78,HS:69},EL={LV:0,LM:0,LA:0,RV:2,RM:2,RA:2};
const ENG={q:.82,kP:.9,kS:.70,kG:2,cH:1.54,cA:1.4,base:1.47};
const PSF_=['pa','pc','sh','so','g','kp','tk','tw','ic','dr','dw','sv','fl','xg'];
const egv=(o,i)=>{const v=o.a[i];return v===undefined?60:v};
// Ratings measure actions in the actual position played, not the player's listed primary position.
// Volume baselines per 90 min are calibrated against the engine; substitute bonuses use real minutes.
function matchNote(p,ev,diff,ga,g,a,red,yellow){
  const row=ev.performance?.[p.id],pos=row?.pos||p.p,m=cl((ev.mins?.[p.id]??90)/90,0,1);
  const result=(diff>0?.20:diff<0?-.17:.03)*m;
  const noise=(Math.random()+Math.random()-1)*.45*(pos==='GK'?1:cl(1-(A1(p,6)-65)*.008,.5,1.3));
  let n=6.9+result+noise-(yellow?.12:0)-red*1.9;
  if(row){
    const [pa,pc,,,goals,ass,,tw,ic,dr,dw,sv,fl,xg]=row.stats;
    const pass=cl(.09*(pc-pa*({GK:.81,DEF:.88,MID:.88,FWD:.90}[pos]||.88)),-.65,.65);
    const scoring=1.2*(goals-xg/100)+.60*ass+.70*row.cx-({GK:0,DEF:.02,MID:.21,FWD:.32}[pos]||0)*m;
    let actions=0,team=0;
    if(pos==='GK'){
      // Goals prevented against on-target save difficulty; a busy keeper can excel even in a defeat.
      actions=cl(.95*(row.xs-row.gc),-2.7,3.8)+cl(.045*(sv-4.7*m),-.25,.35);
      if(row.gc===0)team=.20*m;
    }else{
      const [wb,ib,db,w1,w2,w3]=({DEF:[2.6,5.8,.65,.17,.105,.07],MID:[2.4,5.4,3.2,.12,.075,.09],FWD:[.7,1.9,4.9,.08,.045,.10]}[pos]||[2.4,5.4,3.2,.12,.075,.09]);
      actions=cl(w1*(tw-wb*m)+w2*(ic-ib*m),-1,1.8)+cl(w3*(dw-db*m)+.10*(dw-.5*dr),-.65,.85);
      if(pos==='DEF')team=cl(.15*(1.45*m-row.gc),-.65,.5)+(row.gc===0?.15*m:0);
      else if(pos==='MID'&&row.gc===0)team=.07*m;
    }
    // Defensive and midfield actions have a narrower raw distribution than goals; scale their impact.
    n+=({DEF:1.55,MID:1.22}[pos]||1)*(pass+scoring+team+actions)-.035*fl;
  }else{
    // Legacy/fallback simulation does not provide action data. Never invent saves or tackles.
    n+=g*1.2+a*.60-({GK:0,DEF:.02,MID:.20,FWD:.55}[pos]||0)*m;
    if(ga===0)n+=({GK:.2,DEF:.15,MID:.07,FWD:0}[pos]||0)*m;
  }
  return Math.round(cl(n,3.8,red?Math.min(10,5.4+g*1.4+a*.8):10)*10)/10;
}

function engOn(p,role,pos){ensure(p);const f=fit(p,role),adj=ef(p)-p.s,mf=.4+.6*Math.min(1,f);return{p,id:p.id,role,pos,hy:EY[role]||50,ln:EL[role]===undefined?1:EL[role],a:(p.at||[]).map(v=>(v+adj)*mf),hd:HD(p),on:true,in:0,out:90}}
function engTeam(c,side){
  let L=effLineup(c).filter(x=>x.p);if(!L.length){const ow=c.owner;c.owner='';L=effLineup(c).filter(x=>x.p);c.owner=ow}
  const T={c,side,on:L.map(x=>engOn(x.p,x.role,x.pos)),subs:0,ev:[],pst:{},st:{po:0,sh:0,so:0,xg:0,pa:0,pc:0,co:0,fo:0,tk:0,tw:0,off:0,y:0,r:0,sv:0,cr:0,cc:0,dr:0,dw:0},all:[],R:null,pa:1,pd:1,yc:{},tk:c.tk||{}};
  T.all=T.on.slice();T.press=.35+.65*pressIntensity(T.on.filter(o=>o.pos!=='GK').map(o=>o.p));T.sh=[];T.pn={};T.av={};T.hm=new Array(30).fill(0);T.on.forEach(o=>{T.pst[o.id]=new Array(14).fill(0);o.p.gp=(o.p.gp||0)+1;o.p.Gp=(o.p.Gp||0)+1;o.p.mn=(o.p.mn||0)+90;o.p.Mn=(o.p.Mn||0)+90});
  const used=new Set(T.on.map(o=>o.id));let bn=(c.bench||[]).map(id=>c.players.find(q=>q.id===id)).filter(q=>q&&!used.has(q.id)&&avail(q));
  if(!c.owner&&!bn.length)bn=c.players.filter(q=>!used.has(q.id)&&avail(q)).sort((a,b)=>ef(b)-ef(a)).slice(0,5);T.bn=bn.slice(0,5);
  const FA=i=>{const a=T.on.filter(o=>o.p.p!=='GK');return a.length?a.reduce((t,o)=>t+egv(o,i),0)/a.length:65};T.FA=FA;
  T.fk=T.on.find(o=>o.id===c.fk)||T.on.filter(o=>o.p.p!=='GK').sort((a,b)=>egv(b,14)+egv(b,4)-egv(a,14)-egv(a,4))[0]||T.on[0];
  T.pk=T.on.find(o=>o.id===c.pk)||T.on.filter(o=>o.p.p!=='GK').sort((a,b)=>egv(b,1)+egv(b,13)-egv(a,1)-egv(a,13))[0]||T.on[0];
  T.ck=T.on.find(o=>o.id===c.ck)||T.on.filter(o=>o.p.p!=='GK').sort((a,b)=>CKV(b.p)-CKV(a.p))[0]||T.on[0];
  // Auswechslungen und Verletzungen vorplanen
  T.sch=[];(c.sp||[]).forEach(s=>T.sch.push({m:s.m,k:'plan',out:s.o,inn:s.i}));
  T.on.forEach(o=>{if(Math.random()<.015*(1+(100-(o.p.ft??100))/100*1.5)*(o.p.p==='GK'?1:cl(1-(egv(o,19)-65)*.006,.6,1.4))*(1-.15*eLv(c.mg,'dr'))*(1-.1*((c.mg&&c.mg.st&&c.mg.st.ex&&c.mg.st.ex.hz)||0)))T.sch.push({m:rnd(5,89),k:'inj',out:o.id})});
  T.on.filter(o=>(o.p.ft??100)<80).sort((a,b)=>(a.p.ft??100)-(b.p.ft??100)).slice(0,3).forEach(o=>T.sch.push({m:rnd(55,80),k:'fit',out:o.id}));
  T.sch.sort((a,b)=>a.m-b.m);
  return T}
function simMatch(ch,ca,rt,rt2){
  const Q=[engTeam(ch,0),engTeam(ca,1)];if(!Q[0].on.length||!Q[1].on.length)return null;
  Q[0].R=rt[0];Q[1].R=rt[1];Q[0].cg=ENG.cH/ENG.base;Q[1].cg=ENG.cA/ENG.base;
  const rl=a=>{let r=Math.random()*a.reduce((s,w)=>s+w[1],0);for(const w of a){r-=w[1];if(r<=0)return w[0]}return a[a.length-1][0]};
  const G=[0,0];let clock=0,t=Math.random()<.5?0:1,Y=45,LN=1,hold=null,htDone=false,lastP=null,lastPc=-9,cnt=0;
  const mn=()=>Math.min(90,Math.floor(clock/60)+1);
  const ratio=T=>{const O=Q[1-T.side];return cl((T.R.att*T.pa)/(O.R.def*O.pd),.55,1.8)};
  const st=(T,o,k,n)=>{T.pst[o.id][PSF_.indexOf(k)]+=n===undefined?1:n};
  const touch=(T,o,y,ln,heat)=>{const v=T.av[o.id]||(T.av[o.id]=[0,0,0]);v[0]+=ln;v[1]+=y;v[2]++;if(heat)T.hm[cl(ln,0,2)*10+Math.min(9,Math.floor(cl(y,0,99.9)/10))]++};
  const ev=(T,m,ty,o,o2,ex)=>T.ev.push([m,ty,T.side,o.id,o.p.n,o2?o2.id:'',o2?o2.p.n:'',ex||'']);
  const kick=T=>{const m=T.on.filter(o=>o.role!=='GK'&&(o.pos==='MID'));return m.length?rl(m.map(o=>[o,1])):T.on[0]};
  const turn=(nt,ny,nl)=>{t=nt;Y=cl(ny,1,99);LN=nl===undefined?1:nl};
  const pressOf=O=>{const d=O.on.filter(o=>o.role!=='GK'),n=d.length||1;return d.reduce((s,o)=>s+(egv(o,3)+egv(o,10)+egv(o,17))/3,0)/n};
  const defPick=(O,yo,k)=>rl(O.on.filter(o=>o.role!=='GK'||yo<12).map(o=>{const py=cl(o.hy+(yo-50)*.45,2,98),d=py-yo;return[o,Math.exp(-d*d/(2*16*16))*(.5+(egv(o,k)+egv(o,10)+egv(o,17))/300)+1e-4]}));
  function setHold(T,o){hold=o}
  function card(T,o){ // Foul: Gelb/Rot
    T.st.fo++;st(T,o,'fl');const q=o.p,mf=1.0+(egv(o,3)-65)*.01;
    const pr=.04*cl(1-(T.FA(6)-65)*.01,.6,1.4)/.04*.0016*cl(mf,.6,1.6);
    if(Math.random()<pr){card2(T,o,'r');return}
    if(Math.random()<(T.yc[o.id]?.05:.13)*cl(mf,.6,1.6)){T.yc[o.id]=(T.yc[o.id]||0)+1;if(T.yc[o.id]>=2){card2(T,o,'r2');return}ev(T,mn(),'y',o);T.st.y++;q.ys=(q.ys||0)+1;q.Ys=(q.Ys||0)+1;q.yc=(q.yc||0)+1;if(q.yc>=5){q.yc=0;PEND.push({p:q,s:1})}}}
  function card2(T,o,kind){const q=o.p;ev(T,mn(),'r',o,null,kind==='r2'?'GR':'');T.st.r++;q.rs=(q.rs||0)+1;q.Rs=(q.Rs||0)+1;PEND.push({p:q,s:kind==='r2'?1:rnd(1,3)});off(T,o,false);T.pa*=.9;T.pd*=.93}
  function off(T,o,sub){o.on=false;o.out=Math.min(90,mn());o.p.mn-=90-o.out;o.p.Mn-=90-o.out;T.on=T.on.filter(z=>z!==o);if(hold===o)hold=null;if(lastP===o)lastP=null}
  function sched(m){
    Q.forEach(T=>{while(T.sch.length&&T.sch[0].m<=m){const s=T.sch.shift(),x=T.on.find(z=>z.id===s.out);if(!x)continue;
      if(s.k==='inj'){ev(T,s.m,'i',x);x.p.ij=(x.p.ij||0)+1;x.p.Ij=(x.p.Ij||0)+1;const r=Math.random();PEND.push({p:x.p,i:r<.5?rnd(1,2):r<.85?rnd(3,5):r<.97?rnd(6,10):rnd(11,16)})}
      if(T.subs>=3||x.p.p==='GK'&&s.k!=='plan')continue;
      let o;if(s.k==='plan')o=T.bn.find(q=>q.id===s.inn);else o=T.bn.filter(q=>q.p===x.p.p&&(s.k==='inj'||ef(q)>=ef(x.p)-6)).sort((a,b)=>ef(b)-ef(a))[0];
      if(!o){if(s.k==='inj'){off(T,x,false);T.pa*=.95;T.pd*=.96}continue}
      T.bn=T.bn.filter(q=>q!==o);T.subs++;const q=x.p;x.on=false;x.out=s.m;T.on=T.on.filter(z=>z!==x);if(hold===x)hold=null;if(lastP===x)lastP=null;
      const n=engOn(o,x.role,x.pos);n.in=s.m;T.on.push(n);T.all.push(n);T.pst[n.id]=new Array(14).fill(0);o.gp=(o.gp||0)+1;o.Gp=(o.Gp||0)+1;o.mn=(o.mn||0)+90-s.m;o.Mn=(o.Mn||0)+90-s.m;q.mn-=90-s.m;q.Mn-=90-s.m;T.ev.push([s.m,'s',T.side,q.id,q.n,o.id,o.n,''])}})}
  const recvPick=(T,from,ty,ln)=>{const L=T.on.filter(o=>o!==from);if(!L.length)return from;return rl(L.map(o=>{const py=cl(o.hy+(Y-50)*.45+(T.tk.li==='H'&&o.hy<45?6:0),2,98),dy=py-ty,dl=o.ln===ln?0:(o.ln===1||ln===1)?1:2;let w=Math.exp(-dy*dy/(2*13*13))*(dl===0?1:dl===1?.55:.2)*(.6+egv(o,4)/150)*(.7+egv(o,18)/200);if(o.role==='GK')w*=Y<30?.35:.01;return[o,w+1e-4]}))};
  function shoot(T,o,type,base){const y0=T._ck?96:Y,l0=T._ck?1:LN,res=shoot0(T,o,type,base);T.sh.push([mn(),Math.round(y0),l0,Math.round(res.xg*100),res.k==='goal'?3:res.k==='sv'?2:res.k==='blk'?1:0,o.id]);return res}
  function shoot0(T,o,type,base){ // type: open, head, fk
    const O=Q[1-T.side],r=ratio(T),gk=O.on.find(z=>z.role==='GK');st(T,o,'sh');T.st.sh++;
    const sq=type==='head'?(o.hd*.5+egv(o,7)*.15+egv(o,13)*.2+egv(o,12)*.15):(egv(o,1)*.45+egv(o,13)*.45+egv(o,4)*.1),pf=Math.pow(65/Math.max(40,pressOf(O)),.5);
    let xg=cl(base*Math.pow(sq/65,.55)*(o.pos==='DEF'?2.4:o.pos==='MID'?1.25:o.pos==='FWD'?.8:1)*pf*Math.pow(r,ENG.kG)*O.R.gx*T.cg*(type==='pen'?1:ENG.q)*(gk?(type==='head'?cl(1-(egv(gk,7)-65)*.004,.8,1.2):(type==='open'&&Y>=88)?cl(1-(egv(gk,5)-65)*.004,.8,1.2):1):1),.008,.62);
    T.st.xg+=xg;T.pst[o.id][13]+=xg*100;
    const blk=cl(.17*pf,.06,.3),offp=cl(.53-(sq-65)*.002,.3,.66);const u=Math.random();
    const asst=(lastP&&T.all.includes(lastP)&&lastP!==o&&cnt-lastPc<=1&&type!=='fk')?lastP:null;
    if(asst)asst.cx=(asst.cx||0)+xg;
    if(u<blk){const d=defPick(O,100-Y,3);st(O,d,'tw');return{k:'blk',xg}}
    if(u<blk+(1-blk)*offp)return{k:'off',xg};
    const pot=1-blk-(1-blk)*offp,pg=cl(xg/pot,.02,.92);T.st.so++;st(T,o,'so');if(gk)gk.xs=(gk.xs||0)+pg;
    if(Math.random()<pg){goal(T,o,asst,type==='fk'?'f':type==='pen'?'p':T._ck?'c':'');return{k:'goal',xg}}
    if(gk){O.st.sv++;st(O,gk,'sv')}return{k:'sv',xg}}
  function goal(T,o,a,ex){Q[1-T.side].on.forEach(d=>{d.gc=(d.gc||0)+1});G[T.side]++;const m=mn();st(T,o,'g');o.p.gl=(o.p.gl||0)+1;o.p.Gl=(o.p.Gl||0)+1;if(a){st(T,a,'kp');a.p.as=(a.p.as||0)+1;a.p.As=(a.p.As||0)+1}ev(T,m,'g',o,a,ex)}
  const bigMiss=(T,o,res)=>{if(res.xg>=.17&&res.k!=='goal')ev(T,mn(),'m',o)};
  function corner(T){const O=Q[1-T.side],ck=T.ck.on?T.ck:T.on.find(o=>o.role!=='GK')||T.on[0];T.st.co++;
    if(Math.random()<.33+(CKV(ck.p)-60)*.003){const rc=T.on.filter(o=>o!==ck&&o.role!=='GK').map(o=>[o,(o.pos==='DEF'?1.5:o.pos==='MID'?.8:1.3)*(.3+o.hd/100)]);const h=rl(rc);T._ck=1;lastP=ck;lastPc=cnt;const res=shoot(T,h,'head',.11);T._ck=0;bigMiss(T,h,res);return res}
    return{k:'x'}}
  function freeKick(T,fy,direct){const o=T.fk.on?T.fk:(T.on.find(z=>z.role!=='GK')||T.on[0]);if(direct&&Math.random()<.25){const res=shoot(T,o,'fk',.03+.04*Math.max(0,(fy-70)/30));bigMiss(T,o,res);return res}hold=recvPick(T,o,fy,LN);return{k:''}}
  function penalty(T){const O=Q[1-T.side],o=T.pk.on?T.pk:(T.on.filter(z=>z.role!=='GK').sort((x,y)=>egv(y,1)+egv(y,13)-egv(x,1)-egv(x,13))[0]||T.on[0]),gk=O.on.find(z=>z.role==='GK'),p=cl(.76+(egv(o,1)+egv(o,13)-130)*.0012+(egv(o,6)-65)*.002-(gk?(egv(gk,0)-65)*.001:0),.55,.92);st(T,o,'sh');T.st.sh++;T.st.xg+=.76;T.pst[o.id][13]+=76;const u=Math.random();T.sh.push([mn(),89,1,76,0,o.id]);const sr=T.sh[T.sh.length-1];
    if(gk&&u<p+.12)gk.xs=(gk.xs||0)+p/(p+.12);if(u<p){sr[4]=3;T.st.so++;st(T,o,'so');goal(T,o,null,'p')}else if(u<p+.12){sr[4]=2;ev(T,mn(),'m',o);T.st.so++;st(T,o,'so');if(gk){O.st.sv++;st(O,gk,'sv')}}else ev(T,mn(),'m',o)}
  function afterShot(T,O,res,sec){
    if(res.k==='goal'){clock+=35;const m=kick(O);t=O.side;Y=45;LN=1;hold=m;return}
    if(res.k==='x'){t=O.side;Y=100-Y;hold=null;return}
    const cr=(res.k==='blk'||res.k==='sv')&&Math.random()<.22;
    if(cr){const r=corner(T);if(r.k==='goal'){clock+=35;const m=kick(O);t=O.side;Y=45;LN=1;hold=m;return}clock+=14}
    t=O.side;Y=6;LN=1;hold=O.on.find(z=>z.role==='GK')||kick(O)}
  const R2=()=>{if(!rt2)return;const d=G[0]-G[1],x=rt2(d);if(x){Q[0].R=x[0];Q[1].R=x[1]}};
  function tick(){
    const T=Q[t],O=Q[1-t];if(!hold||!hold.on){hold=T.on.find(o=>o.role==='GK')&&Y<12?T.on.find(o=>o.role==='GK'):kick(T)}
    const h=hold,r=ratio(T),tkn=T.tk,aw=h.pos==='GK'?0:1;cnt++;
    let dt=2.5+Math.random()*3.5;T.st.po+=dt;clock+=dt;
    // Foul an Ballführendem
    if(Math.random()<.016*(O.tk.pr==='H'?1+.3*O.press:O.tk.pr==='L'?.85:1)*(Y>=45?1.2:1)){const d=defPick(O,100-Y,3);st(O,d,'tk');O.st.tk++;card(O,d);clock+=16;
      if(Y>=92&&LN===1&&Math.random()<.06){penalty(T);t=O.side;Y=45;LN=1;hold=kick(O);clock+=30;return}
      if(Y>=72&&Math.random()<.18){const res=freeKick(T,Y,true);if(res.k)afterShot(T,O,res);return}
      hold=recvPick(T,h,Y,LN);return}
    // Aktionswahl
    const W={GK:.03,DEF:.3,MID:1,FWD:1.6},sh=(Y>=64&&h.role!=='GK')?Math.exp(-Math.pow((Y-85)/12,2))*W[h.pos]*.08*ENG.kS*Math.pow(r,.9)*(.55+(egv(h,1)+egv(h,13))/260):0;
    const cr=(h.ln!==1&&Y>=60&&h.role!=='GK')?.28*(.4+egv(h,8)/110)*(tkn.bu==='L'?1.15:1):0;
    const dr=(h.role==='GK'||Y<22)?.02:(.07+(Y>45?.07:0))*(.4+egv(h,9)/110);
    const ps=1;let u=Math.random()*(sh+cr+dr+ps);
    if(u<sh){const res=shoot(T,h,'open',.02+.3*Math.pow(Math.max(0,(Y-65)/35),3));bigMiss(T,h,res);clock+=3;afterShot(T,O,res);return}
    u-=sh;
    if(u<cr){ // Flanke
      st(T,h,'pa');T.st.pa++;T.st.cr++;const gkc=O.on.find(z=>z.role==='GK'),p=cl(.32+(egv(h,8)-65)*.003-(gkc?(egv(gkc,7)-65)*.0015:0)-(pressOf(O)-65)*.0015+(r-1)*.2*ENG.kP,.12,.6);
      if(Math.random()<p){st(T,h,'pc');T.st.pc++;T.st.cc++;const hd=rl(T.on.filter(o=>o!==h&&o.role!=='GK').map(o=>{const py=cl(o.hy+(Y-50)*.45,2,98);return[o,(o.pos==='FWD'?2:o.pos==='MID'?.8:.35)*(.3+o.hd/100)*Math.exp(-Math.pow((py-92)/22,2)/2)+1e-3]}));lastP=h;lastPc=cnt;const res=shoot(T,hd,'head',.09);bigMiss(T,hd,res);clock+=2;afterShot(T,O,res);return}
      const d=defPick(O,100-Y,3);st(O,d,'ic');if(Math.random()<.15){clock+=5;const res=corner(T);if(res.k==='goal'){clock+=35;const m=kick(O);t=O.side;Y=45;LN=1;hold=m;return}}turn(O.side,100-Math.min(Y,90)+8,2-LN);hold=d;return}
    u-=cr;
    if(u<dr){ // Dribbling
      const d=defPick(O,100-Y,3),att=egv(h,9)*.4+egv(h,15)*.2+egv(h,0)*.25+egv(h,12)*.15,def=egv(d,3)*.4+egv(d,10)*.15+egv(d,15)*.1+egv(d,0)*.15+egv(d,12)*.2,p=cl(.5+(att-def)*.009+(r-1)*.15*ENG.kP,.15,.85);st(T,h,'dr');T.st.dr++;dt=3;
      if(Math.random()<p){st(T,h,'dw');T.st.dw++;Y=cl(Y+rnd(4,11),1,99);return}
      st(O,d,'tk');O.st.tk++;
      if(Math.random()<.2){ // Foul des Verteidigers
        card(O,d);const fy=Y;clock+=18;if(fy>=91&&LN===1&&Math.random()<.12){penalty(T);t=O.side;Y=45;LN=1;hold=kick(O);clock+=30;return}if(fy>=70){const res=freeKick(T,fy,true);if(res.k)afterShot(T,O,res)}else{hold=recvPick(T,h,Y,LN)}return}
      st(O,d,'tw');O.st.tw++;turn(O.side,100-Y,2-LN);hold=d;return}
    // Pass
    let wS=.46,wF=.36,wB=.1,wL=.08;if(tkn.bu==='S'){wS*=1.3;wL*=.4}else if(tkn.bu==='L'){wL*=2.6;wS*=.75}if(h.role==='GK'||Y<22){wL*=1.8;wS*=.9}if(Y>72){wL*=.15;wF*=1.2}if(Y>85)wB*=1.4;if(h.role==='GK'||Y<8)wB=0;
    const kt=rl([['s',wS],['f',wF],['b',wB],['l',wL]]);
    let ty=kt==='s'?Y+rnd(-2,8):kt==='f'?Y+rnd(8,28):kt==='b'?Y-rnd(6,18):Y+rnd(26,50);ty=cl(ty,2,kt==='f'?97:94);
    const nln=kt==='l'?rnd(0,2):(Math.random()<.35?rnd(0,2):LN),rc=recvPick(T,h,ty,nln);
    const bp=kt==='s'?.935:kt==='f'?(ty>70?.74:.82):kt==='b'?.965:.58;
    // Defending team's pressing affects the passer, not the passer's own pressing.
    // Forward/long passes behind a high line are more likely to connect when attackers outrun defenders.
    const pace=(team,pos)=>{const a=team.on.filter(o=>o.pos===pos);return a.length?a.reduce((s,o)=>s+egv(o,0),0)/a.length:65};
    const behind=O.tk.li==='H'&&ty>=75&&(kt==='f'||kt==='l')?cl(.035+(pace(T,'FWD')-pace(O,'DEF'))*.0015,.018,.065):0;
    const pr=cl(bp+(egv(h,2)-65)*.0028+(egv(h,4)-65)*.0016+aw*(egv(h,11)-65)*.0014+aw*(egv(h,16)-65)*.002+(egv(rc,4)-65)*.001-(pressOf(O)-65)*.0022*(O.tk.pr==='H'?1+.2*O.press:O.tk.pr==='L'?.9:1)-(O.tk.pr==='H'?.02*O.press:O.tk.pr==='L'?-.008:0)+(kt==='f'||kt==='l'?(r-1)*.35*ENG.kP:(r-1)*.1*ENG.kP)+behind,.12,.985);
    st(T,h,'pa');T.st.pa++;touch(T,h,Y,LN,1);
    if(Math.random()<pr){st(T,h,'pc');T.st.pc++;lastP=h;lastPc=cnt;hold=rc;Y=cl(ty+rnd(-3,3),1,99);LN=rc.ln===1?(Math.random()<.3?rnd(0,2):1):rc.ln;touch(T,rc,Y,LN,0);const kk=h.id+'>'+rc.id;T.pn[kk]=(T.pn[kk]||0)+1;if(kt==='l')dt+=3;return}
    // Ballverlust
    if(ty>=84&&kt!=='b'&&Math.random()<(O.tk.li==='H'?.22:.12)){T.st.off++;clock+=12;turn(O.side,Math.min(55,100-Y),1);hold=kick(O);return}
    const d=defPick(O,100-ty,3);st(O,d,'ic');if(Math.random()<.1){clock+=8;turn(O.side,100-ty,1);hold=d;return}
    turn(O.side,100-ty,2-nln);hold=d}
  // Anstoß
  hold=kick(Q[t]);
  while(clock<5400){
    if(!htDone&&clock>=2700){htDone=true;R2();t=1-t;Y=45;hold=kick(Q[t])}
    sched(mn());
    tick()
  }
  sched(90);
  // Ergebnis zusammenstellen
  const out={hg:G[0],ag:G[1],eh:Q[0].ev,ea:Q[1].ev};
  Q.forEach(T=>{const e=T.ev,mins={},pl=[];T.all.forEach(o=>{mins[o.id]=o.out-o.in;pl.push(o.p)});e.mins=mins;e.played=pl;e.performance=Object.fromEntries(T.all.map(o=>[o.id,{role:o.role,pos:o.pos,stats:T.pst[o.id],gc:o.gc||0,xs:o.xs||0,cx:o.cx||0}]))});
  const tp=Q[0].st.po+Q[1].st.po||1;
  out.ms={h:Object.assign({},Q[0].st,{po:Math.round(Q[0].st.po/tp*100),xg:Math.round(Q[0].st.xg*100)/100}),a:Object.assign({},Q[1].st,{po:100-Math.round(Q[0].st.po/tp*100),xg:Math.round(Q[1].st.xg*100)/100}),p:{}};
  out.ms.sh=[Q[0].sh,Q[1].sh];out.ms.hm=[Q[0].hm,Q[1].hm];out.ms.pn=Q.map(T=>Object.entries(T.pn).filter(e=>e[1]>=2).map(e=>{const k=e[0].split('>');return[k[0],k[1],e[1]]}));out.ms.av=Q.map(T=>{const o={};Object.entries(T.av).forEach(([id,v])=>{if(v[2]>=4)o[id]=[Math.round(v[0]/v[2]*100)/100,Math.round(v[1]/v[2]),v[2]]});return o});
  Q.forEach(T=>{Object.keys(T.pst).forEach(id=>{const a=T.pst[id].map((v,i)=>i===13?Math.round(v):v);if(a.some(v=>v))out.ms.p[id]=a})});
  return out}
