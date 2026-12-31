/* Echte Vereine: Name und Stadion je Vereinsplatz (Liga 1 = c17–c32, Liga 2 = c01–c16, Liga 3 = c33–c48), nach Kaderwert */
const RCL={
  c01:["Crystal Palace F.C.", "Selhurst Park"],
  c02:["Borussia Dortmund", "Signal Iduna Park"],
  c03:["Juventus F.C.", "Allianz Stadium (Turin)"],
  c04:["Brentford F.C.", "Gtech Community Stadium"],
  c05:["Como 1907", "Stadio Giuseppe Sinigaglia"],
  c06:["RB Leipzig", "Red Bull Arena"],
  c07:["Olympique de Marseille", "Orange Vélodrome"],
  c08:["Bayer 04 Leverkusen", "BayArena"],
  c09:["A.S. Roma", "Stadio Olimpico"],
  c10:["A.C. Milan", "Stadio Giuseppe Meazza (San Siro)"],
  c11:["Olympique Lyonnais", "Groupama Stadium"],
  c12:["Atalanta B.C.", "Gewiss Stadium"],
  c13:["FC Porto", "Estádio do Dragão"],
  c14:["SL Benfica", "Estádio da Luz"],
  c15:["Real Betis Balompié", "Estadio Benito Villamarín"],
  c16:["Everton F.C.", "Hill Dickinson Stadium"],
  c17:["Manchester City F.C.", "Etihad Stadium"],
  c18:["Real Madrid C.F.", "Estadio Santiago Bernabéu"],
  c19:["Paris Saint-Germain F.C.", "Parc des Princes"],
  c20:["Arsenal F.C.", "Emirates Stadium"],
  c21:["FC Barcelona", "Spotify Camp Nou"],
  c22:["Chelsea F.C.", "Stamford Bridge"],
  c23:["Liverpool F.C.", "Anfield"],
  c24:["FC Bayern München", "Allianz Arena"],
  c25:["Manchester United F.C.", "Old Trafford"],
  c26:["Tottenham Hotspur F.C.", "Tottenham Hotspur Stadium"],
  c27:["FC Internazionale Milano", "Stadio Giuseppe Meazza (San Siro)"],
  c28:["Newcastle United F.C.", "St James' Park"],
  c29:["Brighton & Hove Albion F.C.", "American Express Stadium"],
  c30:["Club Atlético de Madrid", "Estadio Riyadh Air Metropolitano"],
  c31:["Aston Villa F.C.", "Villa Park"],
  c32:["AFC Bournemouth", "Vitality Stadium"],
  c33:["Villarreal C.F.", "Estadio de la Cerámica"],
  c34:["Lille OSC", "Decathlon Arena – Stade Pierre-Mauroy"],
  c35:["AS Monaco FC", "Stade Louis-II"],
  c36:["VfB Stuttgart", "MHPArena"],
  c37:["ACF Fiorentina", "Stadio Artemio Franchi"],
  c38:["Club Brugge KV", "Jan Breydel Stadion"],
  c39:["Real Sociedad de Fútbol", "Reale Arena"],
  c40:["Eintracht Frankfurt", "Deutsche Bank Park"],
  c41:["RC Strasbourg Alsace", "Stade de la Meinau"],
  c42:["S.S.C. Napoli", "Stadio Diego Armando Maradona"],
  c43:["AFC Ajax", "Johan Cruijff ArenA"],
  c44:["Fulham F.C.", "Craven Cottage"],
  c45:["Sporting Clube de Portugal", "Estádio José Alvalade"],
  c46:["Galatasaray SK", "RAMS Park"],
  c47:["S.S. Lazio", "Stadio Olimpico"],
  c48:["PSV Eindhoven", "Philips Stadion"]
};
function rcApply(cs){for(const id in cs){const r=RCL[id];if(r&&cs[id]){cs[id].name=r[0];cs[id].stn=r[1]}}return cs}
const stadOf=c=>c&&c.stn||'';
const stadUrl=id=>Object.prototype.hasOwnProperty.call(RCL,id)?'img/stadien/'+id+'.jpg':'';
const stadPic=(id,h)=>stadUrl(id)?`<img src="${stadUrl(id)}" alt="${esc(RCL[id][1])}" loading="lazy" decoding="async" onerror="this.remove()" style="display:block;width:100%;height:${h||150}px;object-fit:cover;border-radius:10px;margin:8px 0 2px">`:'';
const KITS=new Set(Object.keys(RCL)); // 48 clubs, both original home and away assets verified.
const KIT_2526=new Set(['c03','c07','c11','c13','c14','c19','c34','c35','c37','c38','c41','c43','c45','c48']);
const kitPic=(id,h)=>KITS.has(id)?['home','away'].map(k=>`<img src="img/trikots/${id}_${k}.webp" alt="" onerror="this.remove()" style="height:${h||56}px;width:auto;flex:0 0 auto">`).join(''):'';
