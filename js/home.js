/* Start-Seite und Navigation in 5 Bereichen */
const GR=[
  ['home','Start',[['home','Übersicht']]],
  ['team','Team',[['squad','Aufstellung'],['kader','Kader'],['tmore','Mehr']]],
  ['games','Spiele',[['matches','Spieltag'],['live','Live'],['table','Tabelle'],['cup','Pokal'],['fr','Freundschaft']]],
  ['market','Markt',[['market','Transfers'],['auction','Auktion'],['offers','Angebote'],['search','Suche'],['wl','Beobachtet']]],
  ['club','Verein',[['mgr:ov','Übersicht'],['mgr:fin','Finanzen'],['cbuild','Ausbau'],['cmore','Mehr']]]
];
const GIC={home:'claim',team:'squad',games:'table',market:'market',club:'mgr'};
const LASTSUB={};
const subKey0=()=>tab==='mgr'?'mgr:'+mgT:tab;
const subKey=()=>{const k=subKey0();return typeof CH!=='undefined'&&CH[k]?CH[k]:k};
const goG=g=>{const G=GR.find(x=>x[0]===g);go(LASTSUB[g]||G[2][0][0])};
const OSEEN=()=>{try{return JSON.parse(localStorage.getItem('ws_oseen')||'null')}catch(e){return null}};
const onew=()=>{const c=mine(),s=OSEEN();if(!c||!s)return 0;return offers.filter(o=>o.from===c.id&&['accepted','rejected','failed','counter'].includes(o.st)&&s[o.id]!==o.st).length};
const oMark=()=>{const s={};offers.forEach(o=>{s[o.id]=o.st});try{localStorage.setItem('ws_oseen',JSON.stringify(s))}catch(e){}};
function groupNav(c,inc){const on=onew();
  const sk=subKey();let ag=GR.find(g=>g[2].some(s=>s[0]===sk))||GR[0];LASTSUB[ag[0]]=sk;
  setH('#nav',GR.map(([id,l])=>`<button class="${id===ag[0]?'on':''}" onclick="goG('${id}')"><span class="ic">${IC[GIC[id]]||''}</span><span>${l}</span>${id==='market'&&(inc||on)?'<i class="bdg"></i>':''}</button>`).join(''));
  const subs=ag[2].filter(s=>s[0]!=='admin'||isAdm()||!ADM);
  {const cu=subs.find(s=>s[0]===sk),hm=sk==='home',rk=subKey0(),ttl=TN[rk]||(cu?cu[1]:ag[1]);setH('#pgt',`<h1>${hm?'Spieltag '+S.md:esc(ttl)}</h1><div class="s">Saison ${S.season} · ${LGN[lgOf(c.id)]}</div>`)}
  setH('#sub',subs.length>1?subs.map(([k,l])=>`<button class="${k===sk?'on':''}" onclick="go('${k}')">${l+(k==='offers'&&inc?' ('+inc+')':'')}${k==='offers'&&on&&sk!=='offers'?' <i class="bdg2"></i>':''}${k==='squad'&&sk!=='squad'&&lineWarn(c)?' <i class="bdg2"></i>':''}</button>`).join(''):'');
}
/* Querverweise: am Ende jeder Seite Links zu passenden anderen Bereichen */
const XL={squad:['mgr:tr','mgr:ct','stats','market'],'mgr:tr':['squad','stats','mgr:ac'],'mgr:ct':['squad','market','offers','mgr:fin'],'mgr:fin':['mgr:sp','mgr:st','mgr:ct','market'],'mgr:st':['mgr:fin','mgr:sp'],'mgr:sp':['mgr:fin','mgr:st'],'mgr:ac':['mgr:tr','squad'],'mgr:ov':['mgr:fin','squad','table','hist'],matches:['table','live','squad','cup'],live:['table','matches'],table:['matches','cup','squad','stats'],cup:['table','matches','fr'],fr:['squad','matches'],market:['auction','offers','wl','mgr:ct','mgr:fin'],auction:['market','offers','mgr:fin'],offers:['market','squad','mgr:fin'],wl:['market','auction'],stats:['squad','table'],news:['matches','table','chat'],hist:['table','cup'],home:[]};
const lineWarn=c=>{try{return effLineup(c).some(x=>!x.p)}catch(e){return false}};
const XLN=k=>{if(typeof TN!=='undefined'&&TN[k])return TN[k];for(const g of GR){const s=g[2].find(x=>x[0]===k);if(s)return s[1]==='Übersicht'&&k.startsWith('mgr')?'Verein':s[1]}return k};
function xlinks(){const sk=subKey(),L=(XL[sk]||[]).filter(k=>k!==sk);const mn=document.getElementById('main');if(!mn)return;const old=document.getElementById('xl');if(old)old.remove();if(!L.length||tab==='home')return;
  const d=document.createElement('div');d.id='xl';d.className='card';d.innerHTML='<b>Weiter zu</b><div class="row" style="gap:6px;margin-top:8px">'+L.map(k=>"<button onclick=\"go('"+k+"')\">"+XLN(k)+' ›</button>').join('')+'</div>';mn.appendChild(d)}
const VALIDTAB=['home','squad','kader','tmore','tak','cbuild','cmore','mgr','stats','matches','live','table','cup','fr','market','auction','offers','news','chat','admin','wl','set','hist','search'];
function homeHTML(c){introMaybe();
  const m=MGD(c),tb=table(lgOf(c.id)),pos=Math.max(1,tb.findIndex(x=>x.id===c.id)+1),row=tb[pos-1]||{pts:0,sp:0,tp:0,tg:0},now=Date.now();
  const started=S.nextSim<8e15,pair=started&&fixt(S.md).find(p=>p[0]===c.id||p[1]===c.id),opp=pair?(pair[0]===c.id?pair[1]:pair[0]):null,home=pair&&pair[0]===c.id;
  let hero,cur_;
  if(S.paused)hero=`<div class="next"><div class="k">Pause</div><div class="cd" style="font-size:34px;color:var(--txt);text-shadow:none">Liga pausiert</div><div class="sub">Der Admin hat den Spielbetrieb angehalten.</div></div>`;
  else if(!started)hero=`<div class="next"><div class="k">Saisonstart</div><div class="cd" style="font-size:32px;color:var(--txt);text-shadow:none">Nach dem Draft</div><div class="sub">Sobald alle Kader stehen, geht es los.</div></div>`;
  else if((cur_=Object.values(md).filter(x=>x&&x.ko&&now<x.ko+LIVE&&x.r&&x.r.some(q=>q[0]===c.id||q[1]===c.id)).sort((p,q)=>q.ko-p.ko)[0])){
    const r=cur_.r.find(q=>q[0]===c.id||q[1]===c.id),st_=mstate(cur_,r),ch=r[0]===c.id,op=ch?r[1]:r[0],kt=new Date(cur_.ko).toLocaleString('de-DE',{weekday:'short',hour:'2-digit',minute:'2-digit'});
    const lv_=st_.st==='live',ktt=kt.replace(/[.,]/g,''),stad_=(()=>{try{const hc=clubs[r[0]];return stName(MGD(hc),hc)}catch(e){return 'Stadion'}})();
    hero=`<div class="next hero2" id="hlv"><div class="k"><span>${lv_?'🔴 Live · '+st_.min+'. Minute':'🏆 '+LGN[lgOf(c.id)]}</span></div><div class="vs"><div>${crest(r[0],76)}<span>${esc(clubs[r[0]].name)}</span></div><span class="vsx"${lv_?' style="font-size:38px"':''}>${lv_?st_.hg+' : '+st_.ag:'VS'}</span><div>${crest(r[1],76)}<span>${esc(clubs[r[1]].name)}</span></div></div><div class="inf"><span>${ICO('<path d="M3 10c0-3 4-5 9-5s9 2 9 5-4 5-9 5-9-2-9-5zM3 10v5c0 3 4 5 9 5s9-2 9-5v-5"/>')}${esc(stad_)}</span><span>${ICO('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')}${ktt}</span>${lv_?'':`<span class="acs" data-e="${cur_.ko}">${cds(cur_.ko-now)}</span>`}</div><div class="act"><button class="pri" onclick="go('live')"><span class="bi">${ICO('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16M3 12h18"/>')}</span>${lv_?'Zum Livespiel':'Zum Spiel'}<span class="ar">›</span></button></div><div class="sub" style="margin-top:10px">Danach: Spieltag ${S.md} · ${new Date(S.nextSim).toLocaleString('de-DE',{weekday:'short',hour:'2-digit',minute:'2-digit'})} Uhr</div></div>`}  else{let stad='';try{const hc=clubs[pair[0]];stad=stName(MGD(hc),hc)}catch(e){stad='Stadion'}const wxv=WXN[wxOf(S.season,S.md,pair[0])];
    hero=`<div class="next hero2"><div class="k"><span>🏆 ${LGN[lgOf(c.id)]}</span></div><div class="vs"><div>${crest(c.id,76)}<span>${esc(c.name)}</span></div><span class="vsx">VS</span><div>${crest(opp,76)}<span>${esc((clubs[opp]||{}).name||"Spielfrei")}</span></div></div><div class="inf"><span title="${wxv[2]}">${wxTxt(wxOf(S.season,S.md,pair[0]))}</span><span>${ICO('<path d="M3 10c0-3 4-5 9-5s9 2 9 5-4 5-9 5-9-2-9-5zM3 10v5c0 3 4 5 9 5s9-2 9-5v-5"/>')}${esc(stad)}</span><span>${ICO('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')}${new Date(S.nextSim).toLocaleString('de-DE',{weekday:'short',hour:'2-digit',minute:'2-digit'}).replace(/[.,]/g,'')}</span></div><div class="act"><button class="pri" onclick="go('squad')"><span class="bi">${ICO('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16M3 12h18"/>')}</span>Aufstellung festlegen<span class="ar">›</span></button></div><div class="sub" style="margin-top:10px">${home?'Heimspiel':'Auswärtsspiel'} · Aufstellung bis ${tm(S.nextSim-PRE)}</div></div>`}
  // Hinweise
  const nt=[];
  const e=effLineup(c).filter(x=>!x.p).length;
  if(e)nt.push(['⚠️',`${e} Platz${e>1?'e':''} in der Aufstellung leer`,'squad']);
  if(started&&!(c.bench||[]).length)nt.push(['🪑','Keine Bank gewählt','squad']);
  if(started&&m.tk!==trKey())nt.push(['🏋️','Training noch offen','mgr:tr']);
  const inc=offers.filter(o=>(o.to===c.id&&o.st==='open')||(o.from===c.id&&o.st==='counter')).length+FRS.filter(f=>f.to===c.id&&f.st==='open'&&f.ko>now).length;
  if(inc)nt.push(['💶',`${inc} neue Anfrage${inc>1?'n':''}`,'offers']);
  const ex=c.players.filter(p=>ctOf(p)<=1).length;if(ex)nt.push(['📝',`${ex} Verträge laufen aus`,'mgr:ct']);
  if(m.yt&&m.yt.length)nt.push(['🌱','Jugendspieler zur Auswahl','mgr:ac']);
  if(m.scr&&m.scr.length&&!m.scm)nt.push(['🔭','Scouting-Bericht liegt vor','mgr:ac']);
  if(c.budget<0)nt.push(['🔴','Konto im Minus, Sponsoren gesperrt','mgr:fin']);
  const hint=`<div class="card"><b>Vor dem Spiel</b>${nt.length?nt.map(([i,t,k])=>`<div class="note" onclick="${k.startsWith('fn:')?k.slice(3):"go('"+k+"')"}" style="cursor:pointer"><span>${i}</span><span style="flex:1">${t}</span><span class="mut">›</span></div>`).join(''):`<div class="mut" style="margin-top:4px">✓ Alles bereit.</div>`}</div>`;
  // Form
  const fm=[];Object.values(md).filter(x=>x.season===S.season).sort((a,b)=>b.md-a.md).forEach(x=>{if(fm.length>=5)return;const r=x.r.find(q=>q[0]===c.id||q[1]===c.id);if(!r||mstate(x,r).st!=='fin')return;const g=r[0]===c.id?r[2]-r[3]:r[3]-r[2];fm.push(g>0?'S':g<0?'N':'U')});
  const own=Math.round(effLineup(c).reduce((s_,x)=>s_+(x.p?x.p.s:30),0)/11),gd=row.tp-row.tg;
  const fmH=fm.length?fm.slice().reverse().map(x=>`<i class="${x}">${x}</i>`).join(''):'<span class="mut">noch keine</span>';
  const wins=fm.filter(x=>x==='S').length;
  const qa=started?`<div class="qa">${[['Transfers','market',ICO('<path d="M7 7h13l-3-3M17 17H4l3 3"/>'),0],['Training','mgr:tr',ICO('<path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"/>'),1],['Stadion','mgr:st',ICO('<path d="M3 20V9l9-5 9 5v11M3 20h18M9 20v-6h6v6"/>'),2],['Sponsoren','mgr:sp',ICO('<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>'),3]].map(([t,k,ic])=>`<div onclick="go('${k}')"><span>${ic}</span>${t}</div>`).join('')}</div>`:'';
  const hi=(m.hist||[]).slice(-20),spk=hi.length>1?(()=>{const mn=Math.min(...hi.map(x=>x[2])),mx=Math.max(...hi.map(x=>x[2])),w=300,ht=80,P=hi.map((x,i)=>[i*(w-12)/(hi.length-1)+6,ht-10-(x[2]-mn)/(mx-mn||1)*(ht-24)]);return`<svg viewBox="0 0 ${w} ${ht}" style="width:100%;height:auto;margin-top:10px;display:block"><defs><linearGradient id="kg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#46f0c0" stop-opacity=".35"/><stop offset="1" stop-color="#46f0c0" stop-opacity="0"/></linearGradient></defs><polygon points="${P.map(p=>p.join(',')).join(' ')} ${P[P.length-1][0]},${ht} ${P[0][0]},${ht}" fill="url(#kg)"/><polyline points="${P.map(p=>p.join(',')).join(' ')}" fill="none" stroke="#46f0c0" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>${P.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="3.2" fill="#46f0c0"/>`).join('')}</svg>`})():'';
  const bp=started?c.players.filter(p=>p.nh&&p.nh.length&&p.xg!==undefined).sort((x,y)=>y.nh[y.nh.length-1]-x.nh[x.nh.length-1])[0]:null;
  const POSDE={GK:'Torwart',DEF:'Abwehr',MID:'Mittelfeld',FWD:'Sturm'},fmt=v=>(v>=0?'+':'')+eur(v),lgn=LGN[lgOf(c.id)],TI=p=>`<span class="ti">${ICO(p)}</span>`;
  const potw=bp?`<div class="tl2 wide potw2" onclick="showP('${bp.id}')"><div class="th">${TI('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>')}Spieler der Woche</div><div class="pb"><div class="pf">${face(bp,84)}</div><div class="pi"><div class="pn">${esc(bp.n)}</div><div class="ps">${POSDE[bp.p]||''} | ${esc(c.name)}</div><div class="pr"><span class="star">★</span><b>${bp.nh[bp.nh.length-1].toFixed(1).replace('.',',')}</b></div></div><span class="pbtn">Zum Profil ›</span></div></div>`:'';
  const delta=c.fin&&c.fin[0]!=null?c.fin[0]-c.fin[1]:null,since=hi.length>1?c.budget-hi[0][2]:null,pct=Math.round((1-(pos-1)/Math.max(1,tb.length-1))*100);
  const stat=qa+`<div class="g2"><div class="tl2 tab2" onclick="go('table')"><div class="th">${TI('<path d="M5 20V12M12 20V5M19 20v-9"/>')}Tabelle<span class="tr">${lgn} ›</span></div><div class="tb2"><b class="big">${pos}.</b><i class="dv"></i><div><div class="t1">${row.pts} Punkte</div><div class="t2">${gd>0?'+':''}${gd} Tore</div></div></div><div class="pbar"><i style="width:${pct}%"></i></div></div><div class="tl2 frm2"><div class="th">${TI('<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>')}Form<span class="tr">Letzte 5 ›</span></div><div class="form">${fmH}</div></div>${potw}<div class="tl2 wide kas" onclick="go('mgr:fin')"><div class="th">${TI('<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>')}Kasse${since!=null?`<span class="tr up">${fmt(since)} im Verlauf ›</span>`:''}</div><b class="big2">${eur(c.budget)}</b>${delta!=null?`<div class="dl ${delta>=0?'up':'dn'}">${delta>=0?'▲':'▼'} ${fmt(delta)} (letzter Spieltag)</div>`:''}${spk}</div></div>`;
  const tx='';
  // letztes Spiel
  let last='';const lx=Object.entries(md).filter(([k,x])=>x.season===S.season).sort((a,b)=>b[1].md-a[1].md).find(([k,x])=>{const r=x.r.find(q=>q[0]===c.id||q[1]===c.id);return r&&mstate(x,r).st==='fin'});
  if(lx){const[k,x]=lx,r=x.r.find(q=>q[0]===c.id||q[1]===c.id);last=`<div class="card"><div class="row" style="justify-content:space-between"><b>Letztes Spiel</b><a class="mut" onclick="go('matches')" style="cursor:pointer">Alle Spiele ›</a></div><div class="match" style="cursor:pointer" onclick="showM('${k}','${r[0]}','${r[1]}')"><span>${cn(r[0])}</span><b>${r[2]}:${r[3]}</b><span>${cn(r[1])}</span></div></div>`}
  const news=paperHTML(4,false);
  const lk=started?`<div class="row" style="gap:6px;margin:0 0 10px"><button class="pri" onclick="go('squad')">Aufstellung ›</button><button onclick="go('matches')">Spieltag ›</button><button onclick="go('table')">Tabelle ›</button></div>`:'';
  const oppV=cur_?(r_=>r_[0]===c.id?r_[1]:r_[0])(cur_.r.find(q=>q[0]===c.id||q[1]===c.id)):opp;return noticeHTML()+hero+stat+hint+(started?tx:'')+(started&&oppV?oppCard(c,oppV):'')+last+news}

/* Einklappbare Bereiche, Zustand wird gemerkt */
const ACCS=(()=>{try{return JSON.parse(localStorage.getItem('ws_acc')||'{}')}catch(e){return{}}})();
const accT=(k,el)=>{ACCS[k]=el.open;try{localStorage.setItem('ws_acc',JSON.stringify(ACCS))}catch(e){}};
const acc=(k,t,h,sub)=>`<details class="card" ${ACCS[k]?'open':''} ontoggle="accT('${k}',this)"><summary>${t}${sub?`<span class="mut">${sub}</span>`:''}</summary><div class="accb">${h}</div></details>`;

/* Akzentfarbe nach Wappen */
function clubTheme(c){try{const R=document.documentElement.style,cr=crOf(c);let hs=null;
  for(const k of [cr.a,cr.b]){const col=PAL[(k||0)%PAL.length],n=parseInt(col.slice(1),16),r=(n>>16)/255,g=(n>>8&255)/255,b=(n&255)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn,l=(mx+mn)/2;
    if(d<.12||l>.9||l<.1)continue;const s=d/(1-Math.abs(2*l-1));let h=mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;hs=[h*60,s];break}
  if(!hs){R.removeProperty('--y');R.removeProperty('--ony');return}
  const S=Math.max(hs[1],.62),L=.56,A=S*Math.min(L,1-L),f=n=>{const k=(n+hs[0]/30)%12,v=L-A*Math.max(-1,Math.min(k-3,9-k,1));return Math.round(v*255)},rr=f(0),gg=f(8),bb=f(4),lum=(.2126*rr+.7152*gg+.0722*bb)/255;
  R.setProperty('--y','#'+[rr,gg,bb].map(x=>x.toString(16).padStart(2,'0')).join(''));R.setProperty('--ony',lum>.5?'#0a0f0c':'#fff')}catch(e){}}

/* Zeitung: News als Artikel */
const NPOOL={
 m:[['Schützenfest','Die Abwehr der Gäste hatte an diesem Tag wenig zu melden. '],['Klare Angelegenheit','Von Beginn an dominierte die Heimseite das Geschehen. '],['Kantersieg','Am Ende blieb den Verlierern nur der Gang in die Kabine. ']],
 h:[['Hattrick-Held','Der Stürmer ließ sich nicht aufhalten und traf immer wieder. '],['Torjäger in Topform','Die gegnerische Abwehr fand bis zum Schlusspfiff kein Mittel. ']],
 r:[['Rote Karte','Die Schiedsrichter griffen hart durch, der Spieler muss früh duschen. '],['Platzverweis','Für das Team wurde es danach eng, der Spieler fehlt zudem im nächsten Spiel. ']],
 t:[['Transfer perfekt','Die Verträge sind unterschrieben, der Spieler steht ab sofort bereit. '],['Wechsel fix','Nach kurzen Verhandlungen wurden sich beide Vereine einig. ']],
 c:[['Pokalfieber','Im K.o.-Wettbewerb zählt nur das Weiterkommen. '],['Pokalnacht','Wer verliert, ist raus, die Spannung war greifbar. ']],
 x:[['Kurz gemeldet','']]
};
const cidOf=n=>IDS.find(id=>clubs[id]&&clubs[id].name===n),
 nClub=n=>{const id=cidOf(n);return id?`<span class="nlk" onclick="showC('${id}')">${esc(n)}</span>`:esc(n)},
 nPl=(n,cn)=>{let q=null;const c=cidOf(cn);if(c)q=clubs[c].players.find(p=>p.n===n);if(!q)for(const id of IDS){q=(clubs[id].players||[]).find(p=>p.n===n);if(q)break}return q?`<span class="nlk" onclick="showP('${q.id}')">${esc(n)}</span>`:`<b>${esc(n)}</b>`},
 nMgr=cn=>{const c=clubs[cidOf(cn)];return c&&c.mgr?` Manager: <b>${esc(c.mgr)}</b>.`:''},
 linkAll=t=>{let h=esc(t);const L=IDS.filter(id=>clubs[id]&&clubs[id].name).sort((a,b)=>clubs[b].name.length-clubs[a].name.length);L.forEach(id=>{h=h.split(esc(clubs[id].name)).join('\u0001'+id+'\u0002')});L.forEach(id=>{h=h.split('\u0001'+id+'\u0002').join(`<span class="nlk" onclick="showC('${id}')">${esc(clubs[id].name)}</span>`)});return h};
function artOf(f){const t=f.ty in NPOOL?f.ty:'x',pl=NPOOL[t],q=pl[(f.ts/6e4|0)%pl.length],tx=String(f.t).replace(/^[^\p{L}\d]+/u,'');let m;
  if(m=tx.match(/^(?:Hattrick|\d+ Tore) von (.+?) \((.+?)\) am Spieltag (\d+)/))return{h:'Hattrick für '+m[1]+' ('+m[2]+')',b:`${nPl(m[1],m[2])} (${nClub(m[2])}) trifft am Spieltag ${m[3]} gleich dreimal und ist nicht zu stoppen.${nMgr(m[2])}`,ts:f.ts,t};
  if(m=tx.match(/^Tor des Spieltags am Spieltag (\d+): (.+?) \((.+?)\), (\d+)', (.+?), Stand (\d+:\d+)\./))return{h:'Tor des Spieltags: '+m[2],b:`${nPl(m[2],m[3])} (${nClub(m[3])}) trifft am Spieltag ${m[1]} in der ${m[4]}. Minute ${esc(m[5])}. Der Treffer bringt den Stand auf ${m[6]}. Die Redaktion kürt ihn zum Tor des Spieltags.${nMgr(m[3])}`,ts:f.ts,t};
  if(m=tx.match(/^Platzverweis für (.+?) \((.+?)\) am Spieltag (\d+)/))return{h:'Rot für '+m[1]+' ('+m[2]+')',b:`${nPl(m[1],m[2])} (${nClub(m[2])}) sieht am Spieltag ${m[3]} die Rote Karte und fehlt im nächsten Spiel.${nMgr(m[2])}`,ts:f.ts,t};
  if(m=tx.match(/^Spieltag (\d+): (.+?) schlägt (.+?) mit (\d+:\d+)/))return{h:m[2]+' schlägt '+m[3]+' mit '+m[4],b:`${nClub(m[2])} gewinnt am Spieltag ${m[1]} gegen ${nClub(m[3])} mit ${m[4]}.${nMgr(m[2])}`,ts:f.ts,t};
  if(m=tx.match(/^Derby (.+?) gegen (.+?): (\d+:\d+)/))return{h:'Derby: '+m[1]+' gegen '+m[2],b:`Im Derby zwischen ${nClub(m[1])} und ${nClub(m[2])} endet es ${m[3]}.`,ts:f.ts,t};
  if(m=tx.match(/^(.+?) wechselt von (.+?) zu (.+?) für (.+)\.$/))return{h:m[1]+' wechselt zu '+m[3],b:`${nPl(m[1],m[3])} verlässt ${m[2]==='vereinslos'?'den Status vereinslos':nClub(m[2])} und schließt sich ${nClub(m[3])} an. Ablöse: ${esc(m[4])}.${nMgr(m[3])}`,ts:f.ts,t};
  if(m=tx.match(/^(.+?) \(Stärke (\d+)\) geht für (.+?) an (.+)\.$/))return{h:m[1]+' geht an '+m[4],b:`${nPl(m[1],m[4])} (Stärke ${m[2]}) wechselt per Auktion für ${esc(m[3])} zu ${nClub(m[4])}.${nMgr(m[4])}`,ts:f.ts,t};
  if(m=tx.match(/^Pokal (.+?): (.+?) schlägt (.+?) (\d+:\d+)(.*)$/))return{h:'Pokal: '+m[2]+' kommt weiter',b:`${nClub(m[2])} schlägt ${nClub(m[3])} in der Runde „${esc(m[1])}“ mit ${m[4]}${esc(m[5]||'')}.${nMgr(m[2])}`,ts:f.ts,t};
  if(m=tx.match(/^(.+?) ist Pokalsieger/))return{h:m[1]+' gewinnt den Pokal',b:`${nClub(m[1])} ist Pokalsieger.${nMgr(m[1])}`,ts:f.ts,t};
  return{h:q[0],b:q[1]+linkAll(tx),ts:f.ts,t}}
function paperHTML(n,full){
  const A=FEED.slice(0,n).map(artOf);if(!A.length)return `<div class="paper"><div class="mast"><span>Head Coach</span><small>Das Tagesblatt der Liga</small></div><p class="pb" style="text-align:center">Noch keine Meldungen. Sobald Transfers, Hattricks, hohe Siege, Platzverweise oder Pokalspiele passieren, erscheinen sie hier.</p></div>`;
  const d=x=>new Date(x).toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'});
  const lead=A[0],rest=A.slice(1);
  return `<div class="paper"><div class="mast"><span>Head Coach</span><small>Das Tagesblatt der Liga · ${d(lead.ts)}</small></div>
<article class="lead"><h2>${esc(lead.h)}</h2><p class="pb">${lead.b}</p></article>
${rest.length?`<div class="cols">${rest.map(a=>`<article><h3>${esc(a.h)}</h3><p class="pb">${a.b}</p></article>`).join('')}</div>`:''}
${full?'':`<button class="go" onclick="go('news')"><span>Ältere Meldungen und Archiv</span><span class="mut">›</span></button>`}</div>`}

/* Spieler-Detail: Wischen zum nächsten Spieler, Vergleich */
const PO_={GK:0,DEF:1,MID:2,FWD:3};
const sqOf=club=>club.players.slice().sort((x,y)=>PO_[x.p]-PO_[y.p]||y.s-x.s);
function showP(id){
  showP0(id);
  const f=findP(id);if(!f)return;const sh=document.querySelector('#dlg .sheet');if(!sh)return;
  const {p,club}=f;let nav='';
  if(club){const L=sqOf(club),i=L.findIndex(x=>x.id===id),pv=L[(i-1+L.length)%L.length],nx=L[(i+1)%L.length];
    sh._nav=[pv.id,nx.id];
    nav=`<div class="pnav"><button onclick="showP('${pv.id}')">‹ ${esc(pv.n.split(' ').pop())}</button><span class="mut">${i+1} / ${L.length} · wischen</span><button onclick="showP('${nx.id}')">${esc(nx.n.split(' ').pop())} ›</button></div>`}
  const mc=mine();let ctl='';
  if(club&&mc&&club.id===mc.id)ctl+=`<label class="nrs"><span>Nr.</span><select onchange="noSet('${id}',this.value)">${[...Array(99)].map((_,i)=>i+1).map(n=>`<option value="${n}" ${n===p.no?'selected':''}>${n}</option>`).join('')}${p.no?'':'<option selected>–</option>'}</select></label>`;
  if(mc&&!(club&&club.id===mc.id))ctl+=`<button onclick="wlTog('${id}')">${wlHas(id)?'★ Vorgemerkt':'☆ Vormerken'}</button>`;
  if(mc)ctl+=`<button onclick="cmpPick('${id}')">⚖ Vergleichen</button>`;
  if(ctl)nav+=`<div class="pctl">${ctl}</div>`;
  if(mc){nav+=`<textarea placeholder="Eigene Notiz zu diesem Spieler" maxlength="120" rows="1" class="pnote" onchange="ntSave('${id}',this.value)">${esc((mc.nt||{})[id]||'')}</textarea>`}
  sh.insertAdjacentHTML('afterbegin',nav);
  let x0=0,y0=0;
  sh.ontouchstart=e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY};
  sh.ontouchend=e=>{if(!sh._nav)return;const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;if(Math.abs(dx)>70&&Math.abs(dy)<45)showP(sh._nav[dx<0?1:0])};
}
let cmpM='t',cmpQ='';
function cmpPick(id,m){
  const f=findP(id);if(!f)return;if(m){cmpM=m;cmpQ=''}const p=f.p,mc=mine();
  const L=[...(mc?mc.players:[])].filter(x=>x.id!==id).sort((x,y)=>(y.p===p.p)-(x.p===p.p)||PO_[x.p]-PO_[y.p]||y.s-x.s);
  const tb=`<div class="row" style="gap:6px;margin:8px 0"><button class="${cmpM==='t'?'on':''}" onclick="cmpPick('${id}','t')">Mein Team</button><button class="${cmpM==='s'?'on':''}" onclick="cmpPick('${id}','s')">Beliebiger Spieler</button></div>`;
  const body=cmpM==='t'?`<div class="mut" style="margin:0 0 8px">Spieler deiner Position stehen oben.</div><div class="lst">${L.map(q=>cmpRow(id,q,'')).join('')}</div>`:`<input id="cmq" type="search" placeholder="Spielername suchen" value="${esc(cmpQ)}" oninput="cmpSrch('${id}',this.value)" style="width:100%;margin-bottom:8px"><div class="lst" id="cmr">${cmpRes(id,cmpQ)}</div>`;
  dlg(`<div class="row" style="justify-content:space-between"><b style="font-size:20px">${esc(p.n)} vergleichen mit</b><button onclick="showP('${id}')">✕</button></div>${tb}${body}`);
  if(cmpM==='s'){const e=document.getElementById('cmq');if(e&&!cmpQ)e.focus()}}
const cmpRow=(id,q,club)=>`<div class="match" style="cursor:pointer" onclick="cmpShow('${id}','${q.id}')"><span>${esc(q.n)} <span class="mut">${PL[q.p]}${club?' · '+esc(club):''}</span></span><b>${q.s}</b></div>`;
function cmpRes(id,t){
  t=(t||'').trim().toLowerCase();if(t.length<2)return'<div class="mut" style="padding:8px 0">Mindestens 2 Buchstaben eingeben.</div>';
  const out=[];
  for(const c of Object.values(clubs))for(const q of c.players)if(q.id!==id&&q.n.toLowerCase().includes(t))out.push([q,c.name]);
  for(const q of pool)if(q.id!==id&&q.n.toLowerCase().includes(t))out.push([q,'vereinslos']);
  out.sort((x,y)=>y[0].s-x[0].s);
  return out.length?out.slice(0,40).map(([q,cn])=>cmpRow(id,q,cn)).join('')+(out.length>40?'<div class="mut" style="padding:6px 0">Weitere Treffer: Suche eingrenzen.</div>':''):'<div class="mut" style="padding:8px 0">Kein Spieler gefunden.</div>'}
const cmpSrch=(id,v)=>{cmpQ=v;const e=document.getElementById('cmr');if(e)e.innerHTML=cmpRes(id,v)};
function cmpShow(ia,ib){
  const a=findP(ia),b=findP(ib);if(!a||!b)return;const P=pvw(a.p),Q=pvw(b.p);
  const la=anF(P),lb=anF(Q),aa=A(P).at,ab=A(Q).at,labels=[...new Set([...la,...lb])];
  const win=(x,y,inv)=>x==null||y==null?'':(inv?x<y:x>y)?'w':'';
  const row=(l,x,y,fx,inv)=>{const X=fx?fx(x):x,Y=fx?fx(y):y;return`<div class="cmpr"><b class="${win(x,y,inv)}">${X??'–'}</b><span class="mut">${l}</span><b class="${win(y,x,inv)}">${Y??'–'}</b></div>`};
  const dp=x=>{const g=Math.max(0,x.gp||0);return g};
  const note=p=>p.nn?+(p.nt/p.nn).toFixed(1):null;
  const hd=(p,c)=>`<div onclick="showP('${p.id}')" style="text-align:center;flex:1;min-width:0;cursor:pointer"><div style="width:56px;height:56px;margin:auto;border-radius:50%;box-shadow:0 0 0 3px ${PCOL[p.p]}">${face(p,56)}</div><div style="font-weight:700;margin-top6px;line-height:1.15;margin-top:6px">${esc(p.n)}</div><div class="mut" style="font-size:12px">${PN[p.p]} · ${p.a} J.</div></div>`;
  let h=`<div class="row" style="justify-content:space-between;flex-wrap:nowrap"><button onclick="backD()">‹ Zurück</button><b>Vergleich</b><button onclick="backD()">✕</button></div><div class="row" style="flex-wrap:nowrap;gap:10px;margin:12px 0">${hd(P)}${hd(Q)}</div>`;
  h+=row('Stärke',P.s,Q.s)+row('Aktuell',+ef(P).toFixed(1),+ef(Q).toFixed(1))+row('Potenzial',A(P).pt,A(Q).pt)+row('Marktwert',P.v,Q.v,eur)+row('Gehalt',wage(P),wage(Q),x=>x.toLocaleString('de-DE')+' €',true);
  h+=`<div class="sec" style="margin:14px 0 4px"><b>Attribute</b></div>`+labels.map(l=>{const i=la.indexOf(l),j=lb.indexOf(l);return row(l,i<0?null:aa[i],j<0?null:ab[j])}).join('');
  h+=`<div class="sec" style="margin:14px 0 4px"><b>Saison</b></div>`+row('Spiele',P.gp||0,Q.gp||0)+row('Tore',P.gl||0,Q.gl||0)+row('Vorlagen',P.as||0,Q.as||0)+row('Note',note(P),note(Q),x=>x==null?null:x.toFixed(1),true)+`<div class="mut" style="font-size:12px;margin-top:8px">Grün = besserer Wert. Bei Note ist weniger besser.</div>`;
  dlg(h)}

