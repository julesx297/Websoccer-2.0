/* Liga und Gemeinschaft: Highlights des Spieltags (Spieler, Elf, Tor mit Abstimmung), Duell-Bilanz, Chat-Reaktionen, Punktekurve */
const hlDone=x=>!!x&&(!x.ko||Date.now()>=x.ko+LIVE);
const hlCmp=(a,b)=>b.nt-a.nt||(b.g+b.as)-(a.g+a.as)||String(a.id).localeCompare(String(b.id));

/* Spieler und Tore eines Spieltags (nur die übergebenen Paarungen) */
function hlData(x,pairs){
  const P=[],G=[];
  pairs.forEach(([h,a])=>{
    const r=x.r.find(q=>q[0]===h&&q[1]===a);if(!r)return;
    const ev=r[4]||[],N=r[5]||[[],[]];
    [0,1].forEach(s=>(N[s]||[]).forEach(([id,n,p,nt])=>{
      const g=ev.filter(e=>e[1]==='g'&&e[3]===id).length,as=ev.filter(e=>e[1]==='g'&&e[5]===id).length;
      P.push({id,n,p,nt,g,as,c:s?a:h});
    }));
    let gh=0,ga=0;ev.forEach((e,i)=>{if(e[1]!=='g')return;if(e[2])ga++;else gh++;if(e[7]==='p')return;G.push({k:h+'|'+a+'|'+i,h,a,min:e[0],id:e[3],n:e[4],as:e[6],t:e[7],c:e[2]?a:h,sc:gh+':'+ga,fin:r[2]+':'+r[3]})});
  });
  const pos={};P.forEach(z=>pos[z.id]=z.p);
  G.forEach(g=>{g.sv=(g.t==='f'?3:0)+(g.as?0:1)+({GK:4,DEF:2,MID:1,FWD:0}[pos[g.id]]||0)+(g.min>=85?.5:0)});
  G.sort((a,b)=>b.sv-a.sv||a.k.localeCompare(b.k));
  return{P,G:G.slice(0,5)};
}

/* Stimme für das Tor des Spieltags (erneutes Tippen nimmt sie zurück) */
const hlVote=(key,gk)=>guard(async()=>{
  if(!me)throw new Error('Bitte zuerst anmelden');
  const ref=db.doc('matches/'+key),d=(await ref.get()).data();if(!d)return;
  const vt=Object.assign({},d.vt||{});if(vt[me]===gk)delete vt[me];else vt[me]=gk;
  await ref.update({vt});
});

function hlHTML(key,x,pairs){
  if(!hlDone(x))return'';
  const{P,G}=hlData(x,pairs);if(!P.length)return'';
  if(ACCS.hl===undefined)ACCS.hl=1;
  const top=P.slice().sort(hlCmp).slice(0,3),mc=mine()&&mine().id;
  const best=`<div class="mut" style="margin:2px 0 4px">Beste Spieler</div>`+top.map((z,i)=>`<div class="hlr"><b style="width:18px">${i+1}</b><div class="hlt">${nmId(z.id,z.n)} <span class="mut">${esc((clubs[z.c]||{}).name||'')}${z.g?' · '+z.g+' Tor'+(z.g>1?'e':''):''}${z.as?' · '+z.as+' Vorlage'+(z.as>1?'n':''):''}</span></div><b style="color:${z.c===mc?'var(--acc)':'inherit'}">${z.nt.toFixed(1)}</b></div>`).join('');
  const need=[2,4,4,1],XI=[['FWD',2],['MID',4],['DEF',4],['GK',1]].map(([p,n])=>P.filter(z=>z.p===p).sort(hlCmp).slice(0,n));
  const elf=XI.every((l,i)=>l.length===need[i])?`<div class="mut" style="margin:12px 0 2px">Elf des Spieltags</div>`+XI.map(l=>`<div class="xi">${l.map(z=>`<div>${nmId(z.id,z.n.split(' ').pop())}<b style="color:${z.c===mc?'var(--acc)':'inherit'}">${z.nt.toFixed(1)}</b></div>`).join('')}</div>`).join(''):'';
  const vt=x.vt||{},cnt=k=>Object.values(vt).filter(v=>v===k).length,mx=Math.max(0,...G.map(g=>cnt(g.k)));
  const tor=G.length?`<div class="mut" style="margin:12px 0 2px">Tor des Spieltags · Stimm ab, welches das schönste war</div>`+G.map(g=>{const n=cnt(g.k),mi=me&&vt[me]===g.k;return`<div class="hlr"><div class="hlt">${nmId(g.id,g.n)} <span class="mut">${g.min}' · ${esc((clubs[g.c]||{}).name||'')}</span><div class="mut" style="font-size:12px">${g.t==='f'?'Freistoß':g.t==='c'?'Kopfball nach Ecke':g.as?'Vorlage: '+esc(g.as):'ohne Vorlage'} · Stand danach ${g.sc}</div><a style="font-size:12px;color:var(--acc);cursor:pointer;text-decoration:underline" onclick="showM('${key}','${g.h}','${g.a}')">Spielbericht ansehen</a></div><b${n&&n===mx?' style="color:var(--amb)"':''}>${n?n+(n===mx?' ★':''):''}</b><button class="${mi?'on':''}" onclick="hlVote('${key}','${g.k}')">${mi?'Gewählt':'Wählen'}</button></div>`}).join(''):'';
  return`<div class="hl">${acc('hl','🏅 Highlights des Spieltags','<div>'+best+elf+tor+'</div>','Spieler, Elf, Tor')}</div>`;
}

/* Bisherige Ligaduelle zweier Vereine (ohne das Spiel exKey) */
function h2h(a,b,exKey){
  const o={s:0,u:0,n:0,gf:0,ga:0,m:0};
  Object.entries(md||{}).forEach(([k,x])=>{if(k===exKey||!hlDone(x))return;(x.r||[]).forEach(r=>{
    if(!((r[0]===a&&r[1]===b)||(r[0]===b&&r[1]===a)))return;
    const f=r[0]===a?r[2]:r[3],g=r[0]===a?r[3]:r[2];o.m++;o.gf+=f;o.ga+=g;if(f>g)o.s++;else if(f===g)o.u++;else o.n++;
  })});
  return o;
}
const h2hTxt=(a,b,exKey)=>{const o=h2h(a,b,exKey);return o.m?`${o.m} Duell${o.m>1?'e':''}: ${o.s} S · ${o.u} U · ${o.n} N, Tore ${o.gf}:${o.ga}`:''};

/* Reaktionen im Chat: pro Person eine Reaktion pro Nachricht */
let rxOpen=null;
const RXE=['👍','❤️','😂','⚽'];
const rxHTML=x=>{
  if(!x.id)return'';const rx=x.rx||{},used=RXE.filter(e=>Object.values(rx).includes(e));
  const chip=e=>{const n=Object.values(rx).filter(v=>v===e).length;return`<button class="rxb${me&&rx[me]===e?' on':''}" onclick="rxSet('${x.id}','${e}')">${e}${n?' '+n:''}</button>`};
  const open=rxOpen===x.id;
  return`<div class="rxr">${(open?RXE:used).map(chip).join('')}<button class="rxb" onclick="rxOpen=${open?'null':`'${x.id}'`};drawChat()">${open?'×':'+'}</button></div>`;
};
const rxSet=(id,e)=>guard(async()=>{
  if(!me)throw new Error('Bitte zuerst anmelden');
  const ref=db.doc('chat/'+id),d=(await ref.get()).data();if(!d)return;
  const rx=Object.assign({},d.rx||{});if(rx[me]===e)delete rx[me];else rx[me]=e;
  rxOpen=null;await ref.update({rx});
});

/* Punkte über die Saison: du gegen den Schnitt deiner Liga */
function ptsHTML(){
  const c=mine();if(!c||!S)return'';const lg=lgOf(c.id);
  const rows=Object.values(md||{}).filter(x=>x.season===S.season&&typeof x.md==='number'&&hlDone(x)).sort((a,b)=>a.md-b.md);
  if(rows.length<2)return'';
  let me_=0,av=0;const A=[],B=[];
  rows.forEach(x=>{let tot=0,n=0;(x.r||[]).forEach(r=>{if(lgOf(r[0])!==lg)return;const hp=r[2]>r[3]?3:r[2]===r[3]?1:0,ap=r[3]>r[2]?3:r[2]===r[3]?1:0;tot+=hp+ap;n+=2;if(r[0]===c.id)me_+=hp;if(r[1]===c.id)me_+=ap});if(n)av+=tot/n;A.push(me_);B.push(av)});
  const W=300,H=110,L=26,Tp=8,Bt=18,mx=Math.max(1,...A,...B),X=i=>L+(W-L-6)*(A.length>1?i/(A.length-1):0),Y=v=>Tp+(H-Tp-Bt)*(1-v/mx),path=a=>a.map((v,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1)).join('');
  return`<div class="card"><b>Meine Saison: Punkte</b><svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;margin-top:6px" role="img" aria-label="Punkte nach Spieltag im Vergleich zum Ligaschnitt"><line x1="${L}" y1="${Y(0)}" x2="${W-6}" y2="${Y(0)}" stroke="var(--line)"/><text x="${L-4}" y="${Y(mx)+4}" text-anchor="end" font-size="10" fill="var(--mut)">${Math.round(mx)}</text><text x="${L-4}" y="${Y(0)+4}" text-anchor="end" font-size="10" fill="var(--mut)">0</text><path d="${path(B)}" fill="none" stroke="var(--mut)" stroke-width="2" stroke-dasharray="4 3"/><path d="${path(A)}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round"/><text x="${L}" y="${H-3}" font-size="10" fill="var(--mut)">Spieltag ${rows[0].md}</text><text x="${W-6}" y="${H-3}" text-anchor="end" font-size="10" fill="var(--mut)">${rows[rows.length-1].md}</text></svg><div class="mut" style="font-size:12px;margin-top:4px"><b style="color:var(--acc)">Du ${A[A.length-1]} Pkt</b> · gestrichelt: Schnitt der ${LGN[lg]} ${B[B.length-1].toFixed(1).replace('.',',')} Pkt</div></div>`;
}
