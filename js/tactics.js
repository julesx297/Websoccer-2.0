/* Taktik-Tiefe: Pressing, Aufbau, Abwehrlinie */
const TKO={pr:['Pressing',[['L','Niedrig'],['M','Normal'],['H','Hoch']],{L:'Spart Fitness und verursacht weniger Fouls, lässt dem Gegner aber mehr Raum',M:'Ausgewogen',H:'Frische Feldspieler stören den gegnerischen Aufbau; mehr Fouls und Fitnessverlust'}],
 bu:['Spielaufbau',[['S','Kurzpass'],['B','Ausgewogen'],['L','Lang']],{S:'Profitiert von Pass und Technik im Mittelfeld, leidet bei Regen',B:'Keine Besonderheit',L:'Profitiert von Tempo und Schuss im Sturm, leidet bei Wind'}],
 li:['Abwehrlinie',[['T','Tief'],['M','Normal'],['H','Hoch']],{T:'Sicherer gegen Steilpässe, aber weniger Angriff',M:'Ausgewogen',H:'Mehr Druck und Abseitsfallen; schnelle Verteidiger helfen, Steilpässe hinter die Linie sind gefährlicher'}]};
const tkSet=(k,v)=>guard(async()=>{const c=mine(),tk=Object.assign({},c.tk||{});tk[k]=v;await db.doc('clubs/'+c.id).update({tk})});
function taktikHTML(c){if(FM||!c.owner)return'';const tk=c.tk||{};
  const rows=Object.entries(TKO).map(([k,[l,opts,ds]])=>{const cur=tk[k]||(k==='bu'?'B':'M');return`<div style="padding:6px 0"><div class="mut">${l}</div><div class="row" style="gap:6px;margin:4px 0">${opts.map(([v,t])=>`<button class="${cur===v?'on':''}" onclick="tkSet('${k}','${v}')">${t}</button>`).join('')}</div><div class="mut" style="font-size:12px">${ds[cur]}</div></div>`}).join('');
  return acc('tk','Taktik',rows)}
