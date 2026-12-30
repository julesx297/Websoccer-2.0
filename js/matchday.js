/* Wetter, Gegner-Analyse, Heimvorteil und Stimmung */
const WXN={sun:['☀️','Sonnig','Keine Besonderheiten'],cloud:['☁️','Bewölkt','Keine Besonderheiten'],rain:['🌧️','Regen','Weniger Torgefahr, Kurzpassspiel leidet, etwas mehr Fitnessverlust'],wind:['💨','Windig','Etwas weniger Torgefahr, lange Bälle leiden'],heat:['🥵','Hitze','Etwas weniger Torgefahr, deutlich mehr Fitnessverlust, Pressing kostet noch mehr Kraft']};
function wxOf(season,md_,hid){const r=(_h(season+'|'+md_+'|'+hid)%1000)/1000;return r<.33?'sun':r<.62?'cloud':r<.80?'rain':r<.92?'wind':'heat'}
const wxTxt=w=>{const x=WXN[w]||WXN.sun;return x[0]+' '+x[1]};
/* Heimvorteil durch Fans */
function homeAdv(c,st){const m=MGD(c);return cl((m.fans-50)/50*.025,-.01,.03)+(m.fs===st.season+'_'+st.md?.015:0)}
const mgAtmo=()=>mgTx((c,m)=>{if(!S||S.md<1)return;const nx=S.season+'_'+S.md;if(m.fs===nx)throw new Error('Die Fan-Aktion läuft schon für den nächsten Spieltag');if(m.fsl&&S.md-m.fsl<3&&m.fsl_s===S.season)throw new Error('Frühestens 3 Spieltage nach der letzten Aktion wieder möglich');if(c.budget<3e5)throw new Error('Nicht genug Budget');c.budget-=3e5;m.fs=nx;m.fsl=S.md;m.fsl_s=S.season;m.fans=cl(m.fans+1,0,100);return'Fan-Aktion bezahlt: Heimvorteil +1,5 % am nächsten Spieltag'});
function atmoCard(c,m){const hv=homeAdv(c,S),on=m.fs===S.season+'_'+S.md;
  return`<div class="card"><b>Stimmung im Stadion</b><div class="mut" style="margin:4px 0 8px">Die Fans geben deinem Team bei Heimspielen Rückenwind. Je besser die Fan-Stimmung (zurzeit ${Math.round(m.fans)} %), desto stärker.</div><div class="row" style="justify-content:space-between"><span class="mut">Heimvorteil</span><b>${hv>=.025?'groß':hv>=.012?'mittel':hv>=.003?'klein':'kaum'}</b></div><div style="margin-top:8px"><button ${on?'disabled':''} onclick="mgAtmo()">${on?'Aktion läuft (nächster Spieltag)':'Fan-Aktion starten · 300 Tsd. €'}</button></div><div class="mut" style="font-size:12px;margin-top:4px">Choreo und Fanaktion: mehr Heimvorteil am nächsten Spieltag und etwas mehr Fans. Nur alle paar Spieltage möglich.</div></div>`}
/* Gegner-Analyse */
function oppReport(c,opp){
  const o=clubs[opp],m=MGD(c),lv=eLv(m,'sc'),L=effLineup(o),by=k=>L.filter(x=>x.pos===k&&x.p),av=(a,i)=>a.length?a.reduce((t,x)=>t+A1(x.p,i),0)/a.length:60,ef_=a=>a.length?a.reduce((t,x)=>t+efs(x.p,x.role),0)/a.length:30;
  const G=by('GK'),D=by('DEF'),M=by('MID'),F=by('FWD'),parts=[['Torwart',ef_(G)],['Abwehr',ef_(D)],['Mittelfeld',ef_(M)],['Sturm',ef_(F)]].sort((a,b)=>b[1]-a[1]);
  const out=[];
  out.push('Formation '+(o.formation||'442').split('').join('-')+', Spielstil '+({O:'offensiv',D:'defensiv'}[o.style]||'ausgewogen'));
  out.push('Stärkster Teil: '+parts[0][0]+' ('+Math.round(parts[0][1])+'), schwächster: '+parts[3][0]+' ('+Math.round(parts[3][1])+')');
  if(lv>=1){const tips=[];
    if(av(D,0)<58)tips.push('Die Abwehr ist langsam. Lange Bälle und eine hohe Abwehrlinie bei dir lohnen sich nicht, aber schnelle Stürmer werden gefährlich.');
    if(av(D,0)>68)tips.push('Die Abwehr ist schnell. Hohe Bälle hinter die Kette sind riskant.');
    if(av(M,2)+av(M,4)>140)tips.push('Das Mittelfeld spielt stark im Kurzpassspiel. Hohes Pressing kann es stören.');
    if(av(M,2)+av(M,4)<118)tips.push('Das Mittelfeld ist schwach im Aufbau. Hohes Pressing zahlt sich aus.');
    if(G.length&&A1(G[0].p,0)<55)tips.push('Der Torwart ist unsicher. Abschlüsse aus der Distanz lohnen sich.');
    const hd=L.filter(x=>x.p).reduce((t,x)=>t+HD(x.p),0)/Math.max(1,L.filter(x=>x.p).length);
    if(hd<52)tips.push('Das Team ist schwach im Kopfballspiel. Ecken sind deine Chance.');
    if(hd>64)tips.push('Das Team ist stark im Kopfballspiel. Gegnerische Ecken sind gefährlich.');
    out.push(tips.length?tips[0]:'Keine auffälligen Schwächen.');if(tips[1]&&lv>=3)out.push(tips[1])}
  if(lv>=2){const k=L.filter(x=>x.p).sort((a,b)=>b.p.s-a.p.s).slice(0,2).map(x=>x.p.n+' ('+x.p.s+')').join(', ');out.push('Schlüsselspieler: '+k);if(lv>=3){const tj=o.players.slice().sort((a,b)=>(b.gl||0)-(a.gl||0))[0];if(tj&&tj.gl)out.push('Bester Torschütze: '+tj.n+' ('+tj.gl+' Tore)')}}
  return{lines:out,lv}}
function oppAnalysis(c,opp){const r=oppReport(c,opp);return acc('opana','Analyse des Gegners','<div class="mut" style="margin-bottom:6px">Scouting-Stufe '+r.lv+' von 3. Mit mehr Scouting (Jugend & Stab) bekommst du genauere Berichte.</div>'+r.lines.map(t=>`<div style="padding:6px 0;border-top:1px solid var(--line)">${esc(t)}</div>`).join(''))}
