/* Verhandlungen mit Gegenangebot, Spielerberater */
/* Computerverein: jeder Verein hat pro Spieler eine eigene Schmerzgrenze (108 bis 122 % des Marktwerts) */
const cpuT=(p,club)=>Math.ceil(p.v*(1.08+(_h(club.id+'|'+p.id)%15)/100)/1000)*1000;
const poolT=p=>Math.ceil((p.v||vOf(p))*(1+(_h('pool|'+p.id)%11)/100)/1000)*1000;
const cpDue=()=>Date.now()+Math.round((1+Math.random()*5)*36e5);
const cpReady=o=>(o.st==='open'||o.inst&&o.st==='inst_open')&&o.cp&&(o.due||0)<=Date.now();
const cnReady=o=>o.st==='counter'&&o.fc&&o.cdue&&o.cdue<=Date.now();
async function resolveCounters(){
  const L=(await db.collection('offers').get()).docs.map(d=>Object.assign({id:d.id},cp(d.data()))).filter(cnReady);
  for(const o of L){const ref=db.doc('offers/'+o.id);
    const bd=(await db.doc('clubs/'+o.from).get()).data(),sd=(await db.doc('clubs/'+o.to).get()).data(),p=sd&&sd.players.find(x=>x.id===o.pid);
    if(!p||!bd||p.ln){await ref.update({st:'failed',note:'Spieler nicht mehr da'});continue}
    p.v=p.v||vOf(p);
    if(o.cn<=p.v*1.45&&bd.budget>=o.cn){const o2=Object.assign({},o,{amt:o.cn}),e=await transfer(o2);if(e)await ref.update({st:'failed',note:e});else{await ref.update({st:'accepted',amt:o.cn});feed(tfTxt(o2),'t')}}
    else await ref.update({st:'rejected',note:'Der Preis war zu hoch.'})}}
let cpSt={t:0,e:''};
async function resolveCpuOffers(force){
  try{await resolveCpu0(force);cpSt={t:Date.now(),e:''}}catch(e){cpSt={t:Date.now(),e:String((e&&e.message)||e).slice(0,120)};console.error(e);if(force)throw e}
}
const cpHint=()=>{const od=(typeof offers!=='undefined'?offers:[]).filter(o=>cpReady(o)&&mine()&&o.from===mine().id);if(!od.length)return'';return`<div class="mut" style="margin:8px 0">${od.length} Antwort${od.length>1?'en sind':' ist'} fällig${cpSt.e?' (Fehler: '+esc(cpSt.e)+')':''}. <button onclick="guard(()=>resolveCpuOffers(true))">Jetzt abholen</button></div>`};
async function resolveCpu0(force){
  if(typeof offers!=='undefined'&&!offers.some(o=>cpReady(o)||cnReady(o)))return;
  const lk=await db.doc('game/olock').acquire({holder:me,ttlMs:25000});if(!lk.acquired){if(force)throw new Error('Gerade prüft ein anderer Spieler, versuch es gleich noch mal');return}
  try{await resolveCounters()}catch(e){console.error(e)}
  const all=(await db.collection('offers').get()).docs.map(d=>Object.assign({id:d.id},cp(d.data()))).filter(cpReady);if(!all.length)return;
  const by={};all.forEach(o=>(by[o.pid]=by[o.pid]||[]).push(o));
  const fin=(o,st,note,x)=>db.doc('offers/'+o.id).update(Object.assign({st,note:note||''},x||{}));
  for(const pid of Object.keys(by)){
    const L=by[pid].sort((a,b)=>(!!(a.ty==='loan'||a.sw)-!!(b.ty==='loan'||b.sw))||b.amt-a.amt||a.ts-b.ts);let p=null,T=0,done=false;
    if(L[0].to==='pool'){p=cp(((await db.doc('market/pool').get()).data()||{}).list||[]).find(x=>x.id===pid);if(p){ensure(p);p.v=vOf(p);T=poolT(p)}}
    else{const cd=(await db.doc('clubs/'+L[0].to).get()).data();p=cd&&cd.players.find(x=>x.id===pid);if(p&&p.ln)p=null;if(p&&L[0].ls&&!p.ls)p=null;if(p){p.v=p.v||vOf(p);T=p.ls?p.ls.ask:cpuT(p,{id:L[0].to})}}
    let top=false;if(p&&L[0].to!=='pool'&&!p.ls){const cd0=(await db.doc('clubs/'+L[0].to).get()).data();top=!!cd0&&cd0.players.filter(x=>x.s>p.s||(x.s===p.s&&x.id<p.id)).length<3}
    for(const o of L){
      if(!p){await fin(o,'rejected','Der Spieler ist nicht mehr verfügbar.');continue}
      if(o.ty==='loan'||o.sw){
        const b0=(await db.doc('clubs/'+o.from).get()).data(),cd1=(await db.doc('clubs/'+o.to).get()).data();
        if(!b0||!cd1){await fin(o,'rejected','Verein nicht mehr da.');continue}
        if(done){await fin(o,'rejected','Der Spieler war schon vergeben.');continue}
        if(top){await fin(o,'rejected','Der Verein gibt ihn nicht ab: Er gehört zu den Leistungsträgern.');continue}
        if(o.ty==='loan'){
          const fee=Math.ceil(p.v*(cd1.players.filter(x=>x.s>p.s).length<11?.22:.08)/1000)*1000;
          if((p.ct??3)<=1){await fin(o,'rejected','Sein Vertrag läuft aus, er wird nicht verliehen.');continue}
          if(b0.budget<o.amt||clubRosterCount(b0)>= 24){await fin(o,'rejected','Du hattest nicht genug Budget oder Platz.');continue}
          if(o.amt>=fee){const e=await transfer(o);if(e){await fin(o,'failed',e);continue}await fin(o,'accepted');feed(tfTxt(o),'t');done=true}
          else if(o.amt>=fee*.5){await fin(o,'counter','Leihe möglich ab '+eur(fee),{cn:fee});}
          else await fin(o,'rejected','Für eine Leihe zu wenig Gebühr (ab '+eur(fee)+').');
          continue}
        const sw=b0.players.find(x=>x.id===o.sw);if(!sw){await fin(o,'rejected','Tauschspieler nicht mehr da.');continue}
        sw.v=sw.v||vOf(sw);const need=T-sw.v,want=Math.ceil(Math.max(0,need)/1000)*1000;
        if(sw.s<p.s-6&&o.amt<want){await fin(o,'rejected','Der Tauschspieler ist dem Verein zu schwach.');continue}
        if(b0.budget<o.amt){await fin(o,'rejected','Du hattest nicht genug Budget.');continue}
        if(o.amt>=want){const e=await transfer(o);if(e){await fin(o,'failed',e);continue}await fin(o,'accepted');feed(tfTxt(o),'t');done=true}
        else if(o.amt>=want*.6){await fin(o,'counter','Tausch möglich mit Zuzahlung',{cn:Math.max(want,o.amt+1000)})}
        else await fin(o,'rejected','Für diesen Tausch müsstest du deutlich mehr zuzahlen.');
        continue}
      if(o.inst){if(done){await fin(o,'rejected','Ein anderes Angebot war höher.');continue}const e=await transfer(o);if(e==='BUSY')continue;if(e)await fin(o,'failed',e);else{feed(tfTxt(o),'t');done=true}continue}
      if(top&&o.amt<p.v*1.6){await fin(o,'rejected','Der Verein gibt ihn nicht ab: Er gehört zu den Leistungsträgern.');continue}
      if(done){await fin(o,'rejected','Ein anderes Angebot war höher.');continue}
      const b=(await db.doc('clubs/'+o.from).get()).data();
      if(!b||b.budget<o.amt){await fin(o,'rejected','Du hattest nicht genug Budget.');continue}
      if(clubRosterCount(b)>= 24){await fin(o,'rejected','Dein Kader war voll.');continue}
      if(o.amt>=T){const e=await transfer(o);if(e){await fin(o,'failed',e);continue}await fin(o,'accepted');feed(tfTxt(o),'t');done=true}
      else if(o.amt>=T*.85){await fin(o,'counter','',{cn:Math.ceil((o.amt+T)/2/1000)*1000});done=true}
      else await fin(o,'rejected',p.ls?'Das Gebot lag unter dem Mindestpreis.':'Das Angebot war zu niedrig.');
    }
  }
}
/* Angebote auf dem Transfermarkt laufen nach 2 Spieltagen ab */
async function expireListings(st){
  for(const id of IDS){const c=clubs[id];if(!c||!c.owner||!(c.players||[]).some(p=>p.ls&&(p.ls.s<st.season||st.md>=p.ls.md+1)))continue;
    const ref=db.doc('clubs/'+id),cur=(await ref.get()).data();if(!cur)continue;let ch=false;cur.players.forEach(p=>{if(p.ls&&(p.ls.s<st.season||st.md>=p.ls.md+1)){delete p.ls;ch=true}});if(ch)await ref.update({players:cur.players})}
}
/* Manager gegen Manager: Gegenangebot auf ein eingehendes Angebot */
const counterDlg=id=>{const o=offers.find(x=>x.id===id);if(!o||o.st!=='open'||o.ty==='loan')return;dlg(`<div class="row" style="justify-content:space-between"><b style="font-size:18px">Gegenangebot</b><button onclick="backD()">✕</button></div><div style="margin:10px 0">${o.sw?`${esc(o.fn)} tauscht ${esc(o.swn||'einen Spieler')} gegen ${esc(o.pn)}${o.amt>0?' und zahlt <b>'+eur(o.amt)+'</b> dazu':' ohne Zuzahlung'}. Wie viel Zuzahlung verlangst du?`:`${esc(o.fn)} bietet <b>${eur(o.amt)}</b> für ${esc(o.pn)}. Nenne deinen Preis:`}</div><div class="mut" style="font-size:12.5px;margin-bottom:8px">Der Verein antwortet in 1 bis 6 Stunden. Stimmt er zu, ist der Spieler sofort verkauft. Du musst nichts mehr bestätigen.</div><div class="row"><input id="cnv" type="number" inputmode="numeric" value="${o.sw?Math.max(500000,Math.round(o.amt*1.3/100000)*100000):Math.round(o.amt*1.15/1000)*1000}" style="flex:1;margin:0"><button class="pri" onclick="sendCounter('${id}')">Senden</button></div>`)};
const sendCounter=id=>guard(async()=>{const o=offers.find(x=>x.id===id),v=Math.round(Number($('#cnv').value));if(!o||o.st!=='open')return;if(!(v>o.amt))throw new Error(o.sw?'Die Zuzahlung muss höher als im Angebot sein':'Das Gegenangebot muss höher als das Angebot sein');await db.doc('offers/'+id).update({st:'counter',cn:v,cdue:cpDue()});closeD();toast('Gegenangebot gesendet. Antwort in 1 bis 6 Stunden.')});
const ansCounter=(id,yes)=>guard(async()=>{const o=offers.find(x=>x.id===id);if(!o||o.st!=='counter')return;const ref=db.doc('offers/'+id);if(!yes){await ref.update({st:'rejected'});return}
  const o2=Object.assign({},o,{amt:o.cn});if(mine().budget<o2.amt)throw new Error('Nicht genug Budget');const e=await transfer(o2);if(e){await ref.update({st:'failed',note:e});throw new Error(e)}await ref.update({st:'accepted',amt:o2.amt});feed(tfTxt(o2),'t')});
/* Spielerberater: jeder Spieler hat einen Wunsch (fest aus der Spieler-ID) */
const WISH=[['geld','Geld','will mehr verdienen (Gehalt +8 %)'],['spiel','Spielzeit','will Stammspieler sein (als Reservist fordert er mehr Gehalt und sagt seltener zu)'],['titel','Titel','will um Titel mitspielen (in den Top 4 Gehalt −5 %, sonst +10 %)'],['treue','Vereinstreue','bleibt gern (Gehalt −5 %)']];
const wishOf=p=>WISH[_h('w'+p.id)%4];
function advM(p,c){const w=wishOf(p)[0];if(w==='geld')return 1.08;if(w==='treue')return .95;
  if(w==='spiel'){const st=effLineup(c).some(x=>x.p&&x.p.id===p.id);return st?1:1.1}
  if(w==='titel'){const i=table(lgOf(c.id)).findIndex(x=>x.id===c.id);return i>=0&&i<4?.95:1.1}return 1}
const advNote=(p,c)=>{const w=wishOf(p),m=advM(p,c);return`<div class="card" style="margin:0 0 10px"><b>Berater</b><div class="mut" style="margin-top:4px">${esc(p.n)}: ${w[1]}. Er ${w[2]}.<br>Gehaltsforderung aktuell: <b style="color:${m>1?'var(--bad)':m<1?'var(--acc)':'var(--txt)'}">${m>1?'+':m<1?'−':'±'}${Math.round(Math.abs(m-1)*100)} %</b></div></div>`};
