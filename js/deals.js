/* Verhandlungen mit Gegenangebot, Spielerberater */
/* Computerverein: jeder Verein hat pro Spieler eine eigene Schmerzgrenze (108 bis 122 % des Marktwerts) */
const cpuT=(p,club)=>Math.ceil(p.v*(1.08+(_h(club.id+'|'+p.id)%15)/100)/1000)*1000;
function cpuRespond(f,amt){const p=f.p,T=cpuT(p,f.club);
  if(amt>=T)return{ok:1};
  if(amt<T*.85)return{no:'Das Angebot ist weit entfernt. Der Verein verhandelt erst ab etwa '+eur(Math.ceil(T*.85/1000)*1000)+'.'};
  return{counter:Math.ceil((amt+T)/2/1000)*1000}}
let _cnt=null;
const cpuCounterDlg=(pid,amt,ct)=>{_cnt={pid,ct};const f=findP(pid);dlg(`<div class="row" style="justify-content:space-between"><b style="font-size:18px">Gegenangebot</b><button onclick="closeD()">✕</button></div><div style="margin:10px 0">${esc(f.club.name)} lehnt ${eur(amt)} für <b>${esc(f.p.n)}</b> ab, würde ihn aber für <b>${eur(ct)}</b> abgeben.</div><div class="mut" style="font-size:12px;margin-bottom:10px">Marktwert ${eur(f.p.v)}. Das Gegenangebot gilt nur jetzt.</div><div class="row" style="gap:8px"><button class="pri" onclick="takeCounter()">Für ${eur(ct)} kaufen</button><button onclick="showP('${pid}')">Neues Angebot</button></div>`)};
const takeCounter=()=>guard(async()=>{const c=mine(),f=_cnt&&findP(_cnt.pid);if(!f||!f.club||f.club.id===c.id)throw new Error('Spieler nicht mehr verfügbar');const amt=_cnt.ct;if(amt>c.budget)throw new Error('Nicht genug Budget');if(c.players.length>=24)throw new Error('Dein Kader ist voll (max. 24)');
  const o={from:c.id,fn:c.name,to:f.club.id,pid:f.p.id,pn:f.p.n,amt,st:'open',ts:Date.now()};const ref=await db.collection('offers').add(o),e=await transfer(o);await ref.update({st:e?'failed':'accepted',note:e});if(e)throw new Error(e);feed(tfTxt(o),'t');closeD();toast('Transfer abgeschlossen!')});
/* Manager gegen Manager: Gegenangebot auf ein eingehendes Angebot */
const counterDlg=id=>{const o=offers.find(x=>x.id===id);if(!o||o.st!=='open'||o.ty==='loan')return;dlg(`<div class="row" style="justify-content:space-between"><b style="font-size:18px">Gegenangebot</b><button onclick="closeD()">✕</button></div><div style="margin:10px 0">${o.sw?`${esc(o.fn)} tauscht ${esc(o.swn||'einen Spieler')} gegen ${esc(o.pn)}${o.amt>0?' und zahlt <b>'+eur(o.amt)+'</b> dazu':' ohne Zuzahlung'}. Wie viel Zuzahlung verlangst du?`:`${esc(o.fn)} bietet <b>${eur(o.amt)}</b> für ${esc(o.pn)}. Nenne deinen Preis:`}</div><div class="row"><input id="cnv" type="number" inputmode="numeric" value="${o.sw?Math.max(500000,Math.round(o.amt*1.3/100000)*100000):Math.round(o.amt*1.15/1000)*1000}" style="flex:1;margin:0"><button class="pri" onclick="sendCounter('${id}')">Senden</button></div>`)};
const sendCounter=id=>guard(async()=>{const o=offers.find(x=>x.id===id),v=Math.round(Number($('#cnv').value));if(!o||o.st!=='open')return;if(!(v>o.amt))throw new Error(o.sw?'Die Zuzahlung muss höher als im Angebot sein':'Das Gegenangebot muss höher als das Angebot sein');await db.doc('offers/'+id).update({st:'counter',cn:v});closeD();toast('Gegenangebot gesendet')});
const ansCounter=(id,yes)=>guard(async()=>{const o=offers.find(x=>x.id===id);if(!o||o.st!=='counter')return;const ref=db.doc('offers/'+id);if(!yes){await ref.update({st:'rejected'});return}
  const o2=Object.assign({},o,{amt:o.cn});if(mine().budget<o2.amt)throw new Error('Nicht genug Budget');const e=await transfer(o2);if(e){await ref.update({st:'failed',note:e});throw new Error(e)}await ref.update({st:'accepted',amt:o2.amt});feed(tfTxt(o2),'t')});
/* Spielerberater: jeder Spieler hat einen Wunsch (fest aus der Spieler-ID) */
const WISH=[['geld','Geld','will mehr verdienen (Gehalt +8 %)'],['spiel','Spielzeit','will Stammspieler sein (als Reservist fordert er mehr Gehalt und sagt seltener zu)'],['titel','Titel','will um Titel mitspielen (in den Top 4 Gehalt −5 %, sonst +10 %)'],['treue','Vereinstreue','bleibt gern (Gehalt −5 %)']];
const wishOf=p=>WISH[_h('w'+p.id)%4];
function advM(p,c){const w=wishOf(p)[0];if(w==='geld')return 1.08;if(w==='treue')return .95;
  if(w==='spiel'){const st=effLineup(c).some(x=>x.p&&x.p.id===p.id);return st?1:1.1}
  if(w==='titel'){const i=table().findIndex(x=>x.id===c.id);return i>=0&&i<4?.95:1.1}return 1}
const advNote=(p,c)=>{const w=wishOf(p),m=advM(p,c);return`<div class="card" style="margin:0 0 10px"><b>Berater</b><div class="mut" style="margin-top:4px">${esc(p.n)}: ${w[1]}. Er ${w[2]}.<br>Gehaltsforderung aktuell: <b style="color:${m>1?'var(--bad)':m<1?'var(--acc)':'var(--txt)'}">${m>1?'+':m<1?'−':'±'}${Math.round(Math.abs(m-1)*100)} %</b></div></div>`};
