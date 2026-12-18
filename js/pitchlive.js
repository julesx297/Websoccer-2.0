/* Live-Spielfeld: Spieler als Punkte, Ball im Spielverlauf, Ticker daneben.
   Die Daten (Ballweg, Aufstellung, Ein-/Auswechslungen) legt die Engine in ms.tr/ids/rl/io/cm ab.
   Laufendes Spiel: folgt der echten Zeit (3 Minuten = 90 Spielminuten). Beendetes Spiel: Wiederholung mit Tempo und Zeitleiste. */
const LPV={m:null,x:null,h:'',a:'',iv:0,node:null,gs:0,end:5400,play:false,sp:60,last:0,live:false,tr:null,P:null,ln:[],nl:-1,flash:0,d:[[],[]]};
const lvHas=r=>!!(r&&r[7]&&r[7].tr&&r[7].ids);
const lvNm=(s,i)=>{const id=LPV.m.ids[s][i],c=clubs[s?LPV.a:LPV.h],q=c&&c.players.find(z=>z.id===id);if(q)return q.n;const e=((LPV.r&&LPV.r[4])||[]).find(z=>z[3]===id||z[5]===id);return e?(e[3]===id?e[4]:e[6]):''};
const lvSn=(s,i)=>{const n=lvNm(s,i);return n?n.split(' ').slice(-1)[0]:'?'};
function lvDecode(m){if(m._tr)return m._tr;m._tr=m.tr.split(',').map(t=>{let v=parseInt(t,36);const i=v%32;v=(v-i)/32;const ln=v%4;v=(v-ln)/4;const y=v%128;v=(v-y)/128;const sd=v%2;return[(v-sd)/2,sd,y,ln,i]});return m._tr}
// Grundpositionen (x 0..68 aus Sicht des Teams, hy = Tiefe 0..100) je Spieler-Index
function lvBase(m,r){const P=[[],[]];
  [0,1].forEach(s=>{const rl=m.rl[s],row={};
    for(let i=0;i<Math.min(11,rl.length);i++){const role=rl[i],ln=EL[role]===undefined?1:EL[role],hy=EY[role]||50;P[s][i]={hy,x:ln===0?9:ln===2?59:34,c:ln===1};if(ln===1)(row[hy]=row[hy]||[]).push(i)}
    Object.values(row).forEach(a=>{const n=a.length;a.forEach((i,j)=>{P[s][i].x=n===1?34:18+j*32/(n-1)})});
    for(let i=11;i<rl.length;i++){const id=m.ids[s][i],e=((r&&r[4])||[]).find(z=>z[1]==='s'&&z[5]===id),o=e?m.ids[s].indexOf(e[3]):-1;P[s][i]=o>=0&&P[s][o]?P[s][o]:{hy:EY[rl[i]]||50,x:34,c:true}}});
  return P}
// Bildschirmkoordinaten (Viewbox 68x105): Heim greift nach oben an, Gast nach unten
const lvScr=(s,x,y)=>s?[68-x,105*y/100]:[x,105*(1-y/100)];
const lvBx=(ln,y)=>y>=100?34+(ln-1)*6:8+ln*26;
function lvLines(m,r,h,a){const hn=clubs[h].name,an=clubs[a].name,L=[],ev=r[4]||[],goalSec=[[],[]];
  (m.cm||[]).forEach(c=>{if(c[2]===4)goalSec[c[1]].push(c[0])});const gi=[0,0];
  const cnm=s=>esc(s?an:hn);
  L.push({s:0,h:'Anpfiff'});
  ev.forEach(e=>{const sd=e[2]?1:0;let s=Math.max(0,e[0]*60-30);if(e[1]==='g'){const g=goalSec[sd][gi[sd]++];if(g!==undefined)s=g+3;else s=e[0]*60-1;L.push({s,g:sd,h:evLine(e,hn,an),goal:1})}else L.push({s,h:evLine(e,hn,an)})});
  (m.cm||[]).forEach(c=>{const [sec,sd,k,i]=c,n=esc(lvNm(sd,i)),cls=sd?'ea':'eh';
    const t=k===1?`Schuss von ${n} geht vorbei`:k===2?`${n} schießt, der Torwart hält`:k===3?`Schuss von ${n} wird geblockt`:k===5?`Ecke für ${cnm(sd)}`:k===6?`Foul von ${n}`:'';
    if(t)L.push({s:sec,h:`<span class="${cls}" style="white-space:nowrap">${k===6?'🚫 ':k===5?'🚩 ':'🎯 '}${t}</span>`,w:k===6?0:1})});
  L.push({s:2700,h:'<b>Halbzeit</b>'});L.push({s:LPV.end,h:'<b>Abpfiff</b>'});
  L.sort((p,q)=>p.s-q.s);return L}
function lvInit(x,r,h,a){
  clearInterval(LPV.iv);LPV.iv=0;LPV.node=null;
  if(!lvHas(r)){LPV.m=null;return}
  const m=r[7],s=mstate(x,r);if(s.st==='pre'){LPV.m=null;return}
  LPV.m=m;LPV.r=r;LPV.x=x;LPV.h=h;LPV.a=a;LPV.tr=lvDecode(m);LPV.end=Math.max(5400,(LPV.tr[LPV.tr.length-1]||[0])[0]+5);
  LPV.P=lvBase(m,r);LPV.ln=lvLines(m,r,h,a);LPV.nl=-1;LPV.flash=0;LPV.live=s.st==='live';LPV.sp=LPV.sp||60;
  LPV.gs=LPV.live?(Date.now()-x.ko)/LIVE*5400:0;LPV.play=!LPV.live;LPV.last=Date.now();
  lvBuild();lvAttach();lvDraw();LPV.iv=setInterval(lvStep,100)}
function lvBuild(){const m=LPV.m,dots=s=>m.ids[s].map((id,i)=>`<g class="lvd" data-s="${s}" data-i="${i}" style="display:none;transform:translate(34px,52px)"><circle r="1.9" style="fill:var(${s?'--ac':'--hc'});stroke:#fff;stroke-width:.35"/></g>`).join('');
  const e=document.createElement('div');e.id='lvp';
  e.innerHTML=`<div class="row" style="justify-content:space-between;align-items:baseline;margin:2px 0"><b id="lvmin" style="font-size:20px">0'</b><span id="lvsc" style="font-size:20px;font-weight:800"></span><span id="lvst" class="mut" style="font-size:12px"></span></div>
<div style="position:relative;max-width:240px;margin:0 auto"><svg viewBox="0 0 68 105" style="width:100%;display:block;border-radius:12px;background:#1f7a46"><g fill="none" stroke="rgba(255,255,255,.55)" stroke-width=".5"><rect x="1" y="1" width="66" height="103"/><line x1="1" y1="52.5" x2="67" y2="52.5"/><circle cx="34" cy="52.5" r="9"/><rect x="14" y="1" width="40" height="16"/><rect x="25" y="1" width="18" height="5.5"/><rect x="14" y="88" width="40" height="16"/><rect x="25" y="98.5" width="18" height="5.5"/></g>
<g id="lvg0">${dots(0)}</g><g id="lvg1">${dots(1)}</g>
<g id="lvbl" style="transform:translate(34px,52px)"><circle r="3.1" fill="none" stroke="#ffc233" stroke-width=".5" opacity=".9"/><circle r="1.15" fill="#fff" stroke="#111" stroke-width=".25"/></g>
<text id="lvlb" font-size="2.7" fill="#fff" text-anchor="middle" style="paint-order:stroke;stroke:#000;stroke-width:.7px;font-weight:600" x="34" y="50"></text></svg>
<div id="lvfl" style="display:none;position:absolute;left:0;right:0;top:42%;text-align:center;font-size:24px;font-weight:800;color:#ffc233;text-shadow:0 2px 8px #000;pointer-events:none"></div></div>
<div class="row" id="lvct" style="gap:6px;margin:8px 0 2px;align-items:center"><button id="lvpb" onclick="lvToggle()" style="min-width:44px">⏸</button><input type="range" id="lvsl" min="0" max="${LPV.end}" step="1" value="0" style="flex:1;min-width:0" oninput="lvSeek(this.value)"><button id="lvsp" onclick="lvSpeed()">60×</button></div>
<div id="lvtk" style="max-height:170px;overflow:auto;margin-top:6px"></div>`;
  LPV.node=e;LPV.d=[[],[]];e.querySelectorAll('.lvd').forEach(g=>{LPV.d[+g.dataset.s][+g.dataset.i]=g});
  LPV.q=id=>e.querySelector('#'+id);
  if(LPV.live){LPV.q('lvpb').style.display='none';LPV.q('lvsp').style.display='none';LPV.q('lvsl').disabled=true}}
function lvAttach(){const h=document.getElementById('lvh');if(h&&LPV.node&&!h.contains(LPV.node)){h.innerHTML='';h.appendChild(LPV.node)}}
function lvToggle(){if(LPV.live)return;if(!LPV.play&&LPV.gs>=LPV.end-1)LPV.gs=0;LPV.play=!LPV.play;LPV.last=Date.now();lvDraw()}
function lvSpeed(){if(LPV.live)return;const L=[30,60,120,300],i=L.indexOf(LPV.sp);LPV.sp=L[(i+1)%L.length];lvDraw()}
function lvSeek(v){if(LPV.live)return;LPV.gs=+v;LPV.last=Date.now();LPV.nl=-1;lvDraw()}
function lvStep(){const m=LPV.m;if(!m||!document.getElementById('dlg')){clearInterval(LPV.iv);LPV.iv=0;return}
  lvAttach();const now=Date.now();
  if(LPV.live){LPV.gs=Math.min(LPV.end,(now-LPV.x.ko)/LIVE*5400);if(now>=LPV.x.ko+LIVE){LPV.live=false;LPV.play=false;LPV.gs=LPV.end;['lvpb','lvsp'].forEach(k=>LPV.q(k).style.display='');LPV.q('lvsl').disabled=false}}
  else if(LPV.play){LPV.gs+=(now-LPV.last)/1000*LPV.sp;if(LPV.gs>=LPV.end){LPV.gs=LPV.end;LPV.play=false}}
  LPV.last=now;lvDraw()}
function lvDraw(){const m=LPV.m,N=LPV.node;if(!m||!N)return;const T=LPV.tr,gs=LPV.gs;
  let lo=0,hi=T.length-1;while(lo<hi){const mid=(lo+hi+1)>>1;if(T[mid][0]<=gs)lo=mid;else hi=mid-1}
  const A=T[lo],B=T[Math.min(lo+1,T.length-1)],pa=lvScr(A[1],lvBx(A[3],A[2]),A[2]),pb=lvScr(B[1],lvBx(B[3],B[2]),B[2]);
  const dt=Math.max(.5,B[0]-A[0]),shot=A[2]>=100,win=shot?0:Math.min(3,dt);
  let w=0;if(B!==A&&!shot){w=cl((gs-(B[0]-win))/win,0,1);w=w*w*(3-2*w)}
  const bx=pa[0]+(pb[0]-pa[0])*w,by=pa[1]+(pb[1]-pa[1])*w;
  // Ball
  LPV.q('lvbl').style.transform=`translate(${bx.toFixed(2)}px,${by.toFixed(2)}px)`;
  const lb=LPV.q('lvlb'),hn=lvSn(A[1],A[4]);lb.textContent=hn;lb.setAttribute('x',cl(bx,10,58).toFixed(1));lb.setAttribute('y',(by>94?by-4.6:by+6).toFixed(1));
  const min=Math.min(90,Math.floor(gs/60)+1);
  // Spieler
  [0,1].forEach(s=>{const io=m.io[s],P=LPV.P[s],yb=s?100*by/105:100*(1-by/105),xb=s?68-bx:bx;
    LPV.d[s].forEach((g,i)=>{const on=gs>=io[i][0]*60&&(io[i][1]>=90||gs<io[i][1]*60);
      if(!on||!P[i]){g.style.display='none';return}g.style.display='';
      const gk=m.rl[s][i]==='GK',py=cl(P[i].hy+(yb-50)*(gk?.14:.45),2,98),wg=Math.sin(gs*.35+i*1.7+s)*(gk?.4:1.1),wy=Math.cos(gs*.29+i*2.3)*(gk?.3:.9);
      let X=P[i].x+(xb-34)*(gk?.05:.14)+wg+(gk?0:s?3:-3),Y=py+wy,[sx,sy]=lvScr(s,X,Y);
      // Ballführer: an der Ballposition, beim Pass löst er sich und der Empfänger kommt hin
      const wA=A[1]===s&&A[4]===i?1-w:0,wB=!shot&&B!==A&&B[1]===s&&B[4]===i?w:0;
      if(wA>0){sx+=(pa[0]-sx)*wA;sy+=(pa[1]-sy)*wA}
      if(wB>0){sx+=(pb[0]-sx)*wB;sy+=(pb[1]-sy)*wB}
      g.style.transform=`translate(${sx.toFixed(2)}px,${sy.toFixed(2)}px)`})});
  // Zeit, Stand, Ticker
  const vis=[];for(const l of LPV.ln){if(l.s<=gs)vis.push(l);else break}
  let hg=0,ag=0;vis.forEach(l=>{if(l.goal){l.g?ag++:hg++}});
  LPV.q('lvmin').textContent=min+"'";LPV.q('lvsc').innerHTML=`<span class="eh">${hg}</span> : <span class="ea">${ag}</span>`;
  LPV.q('lvst').innerHTML=LPV.live?'<span style="color:var(--bad)">●</span> live':LPV.play?'Wiederholung':(gs>=LPV.end?'Abpfiff':'Pause');
  if(!LPV.live){LPV.q('lvpb').textContent=LPV.play?'⏸':'▶';LPV.q('lvsp').textContent=LPV.sp+'×'}
  {const sl=LPV.q('lvsl');if(document.activeElement!==sl)sl.value=Math.round(gs)}
  if(vis.length!==LPV.nl){const grew=LPV.nl>=0&&vis.length>LPV.nl;LPV.nl=vis.length;
    let sc0=0,sc1=0;const rows=vis.map(l=>{if(l.goal){l.g?sc1++:sc0++}return`<div style="padding:5px 0;border-top:1px solid var(--line)"><span class="mut">${Math.min(90,Math.floor(l.s/60)+1)}'</span> ${l.h}${l.goal?` <b>${sc0}:${sc1}</b>`:''}</div>`}).reverse();
    LPV.q('lvtk').innerHTML=rows.join('')||'<div class="mut">Gleich geht es los …</div>';
    const last=vis[vis.length-1];if(grew&&last&&last.goal&&gs-last.s<30){const f=LPV.q('lvfl');f.textContent='⚽ TOR!';f.style.display='';clearTimeout(LPV.flash);LPV.flash=setTimeout(()=>{f.style.display='none'},2200)}}}
