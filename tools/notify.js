/* Sendet Web-Push-Mitteilungen. Läuft im Takt nach dem Bot (siehe tick.yml). */
const crypto = require('crypto');
const webpush = require('web-push');
const SB = 'https://xewbfpaufqenztvclxyq.supabase.co';
const KEY = 'sb_publishable_KdNox1K2q3G9bejDl_Iv8A_8xxYny6K';
const USER = process.env.BOT_USER || 'serverbot', PASS = process.env.BOT_PASS;
if (!PASS) { console.error('BOT_PASS fehlt'); process.exit(1); }

// VAPID-Schlüssel werden aus dem Bot-Passwort abgeleitet; der öffentliche Teil steht in der Datenbank
const d = crypto.createHash('sha256').update('websoccer-vapid:' + PASS).digest();
const ecdh = crypto.createECDH('prime256v1'); ecdh.setPrivateKey(d);
const VPUB = ecdh.getPublicKey().toString('base64url'), VPRIV = d.toString('base64url');
webpush.setVapidDetails('mailto:noreply@websoccer.app', VPUB, VPRIV);

const eur = n => (n / 1e6).toFixed(1).replace('.', ',') + ' Mio. €';
const hm = t => new Date(t).toLocaleTimeString('de-DE', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit' });
const curClub = st => { const n = st.ring.length, r = Math.floor(st.pick / n); return st.ord && st.ord[r] ? st.ord[r][st.pick % n] : st.ring[((st.pick % n) + r) % n]; };

(async () => {
  let r = await fetch(SB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: USER + '@websoccer.app', password: PASS }) });
  const tok = (await r.json()).access_token;
  if (!tok) { console.log('Bot-Login nicht möglich, überspringe'); return; }
  const H = { apikey: KEY, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' };
  const list = async col => { const x = await fetch(`${SB}/rest/v1/docs?col=eq.${col}&select=id,data`, { headers: H }); if (!x.ok) throw new Error(col + ' ' + x.status); return x.json(); };
  const put = async (col, id, data) => { const x = await fetch(`${SB}/rest/v1/docs?on_conflict=path`, { method: 'POST', headers: { ...H, Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ path: col + '/' + id, col, id, data }) }); if (!x.ok) throw new Error('put ' + col + ' ' + x.status + ' ' + await x.text()); };
  const del = async (col, id) => fetch(`${SB}/rest/v1/docs?path=eq.${col}/${id}`, { method: 'DELETE', headers: H });

  await put('config', 'vapid', { pub: VPUB });
  const [subsL, clubsL, offersL, aucL, bidsL, gameL, draftL, stL, frL] = await Promise.all(['push', 'clubs', 'offers', 'auction', 'abids', 'game', 'draft', 'pushstate', 'friendlies'].map(list));
  const subs = {}; subsL.forEach(x => { subs[x.id] = x.data; });
  const clubs = {}; clubsL.forEach(x => { clubs[x.id] = x.data; });
  const S = (gameL.find(x => x.id === 'state') || {}).data, D = (draftL.find(x => x.id === 'state') || {}).data;
  const first = !stL.length;
  const st = (stL.find(x => x.id === 'main') || {}).data || { rem: '', dr: -1, top: {}, sold: {}, off: {} };
  st.top = st.top || {}; st.sold = st.sold || {}; st.off = st.off || {};
  const out = [];
  const to = (clubId, title, body, tag) => { const c = clubs[clubId]; if (c && c.owner && subs[c.owner]) out.push({ uid: c.owner, title, body, tag }); };
  const all = (title, body, tag) => Object.keys(subs).forEach(uid => out.push({ uid, title, body, tag }));

  // 1. Spieltag-Erinnerung
  if (S && S.nextSim < 8e15) {
    const mins = (S.nextSim - Date.now()) / 60000, key = S.season + '_' + S.md;
    if (mins > 0 && mins <= 45 && st.rem !== key) { all('⚽ Spieltag ' + S.md, 'Anpfiff um ' + hm(S.nextSim) + ' Uhr. Aufstellung, Bank und Training prüfen!', 'md'); st.rem = key; }
  }
  // 2. Draft
  if (D && D.status === 'running' && D.pick !== undefined && st.dr !== D.pick) { to(curClub(D), '🎯 Du bist im Draft dran', 'Wähle jetzt deinen nächsten Spieler.', 'draft'); st.dr = D.pick; }
  // 3. Auktionen
  const bids = bidsL.map(x => x.data);
  for (const a of aucL) {
    const A = a.data;
    if (A.st === 'open') {
      const top = bids.filter(b => b.a === a.id).sort((x, y) => y.amt - x.amt || x.ts - y.ts)[0], prev = st.top[a.id];
      st.top[a.id] = top ? top.club : null;
      st.nw = st.nw || {}; st.en = st.en || {};
      if (!st.nw[a.id]) { st.nw[a.id] = 1; if (!first && A.end > Date.now() + 3600e3) all('🌟 Neue Auktion', (A.p && A.p.n) + ' steht zur Versteigerung. Mindestgebot ' + eur(A.min) + ', Laufzeit 4 Stunden.', 'aucn' + a.id); }
      const left = A.end - Date.now();
      if (left > 0 && left <= 3600e3 && !st.en[a.id]) {
        st.en[a.id] = 1;
        const bidders = new Set(bids.filter(b => b.a === a.id).map(b => b.club));
        bidders.forEach(cid => to(cid, '⏰ Auktion endet bald', 'Noch unter einer Stunde: ' + (A.p && A.p.n) + '. Gebote sind noch bis zum Ende möglich.', 'auce' + a.id));
      }
    } else if (A.st === 'sold' && !st.sold[a.id]) {
      st.sold[a.id] = 1; if (!first && A.winner) to(A.winner, '🔨 Zuschlag!', (A.p && A.p.n) + ' wechselt für ' + eur(A.price) + ' zu dir.', 'won' + a.id);
    }
  }
  // 4. Neue Angebote
  for (const o of offersL) {
    const O = o.data;
    if (O.st === 'open' && !st.off[o.id]) { st.off[o.id] = 1; if (!first) to(O.to, '💶 Neues Angebot', (O.fn || 'Ein Verein') + (O.ty === 'loan' ? ' fragt eine Leihe von ' + O.pn + ' an (' + eur(O.amt) + ').' : O.sw ? ' bietet einen Tausch für ' + O.pn + ' an.' : ' bietet ' + eur(O.amt) + ' für ' + O.pn + '.'), 'off' + o.id); }
  }
  st.cn = st.cn || {};
  for (const o of offersL) { const O = o.data; if (O.st === 'counter' && !st.cn[o.id]) { st.cn[o.id] = 1; if (!first) to(O.from, '💬 Gegenangebot', (clubs[O.to] ? clubs[O.to].name : 'Ein Verein') + (O.sw ? ' verlangt ' + eur(O.cn) + ' Zuzahlung für den Tausch um ' : ' will ' + eur(O.cn) + ' für ') + O.pn + '.', 'off' + o.id + 'c'); } }
  st.cr = st.cr || {};
  for (const o of offersL) { const O = o.data; if (O.cp && (O.st === 'accepted' || O.st === 'rejected' || O.st === 'failed') && !st.cr[o.id]) { st.cr[o.id] = 1; if (!first) to(O.from, O.st === 'accepted' ? '✅ Angebot angenommen' : '❌ Angebot abgelehnt', O.st === 'accepted' ? O.pn + ' wechselt zu dir.' : O.pn + ': ' + (O.note || 'abgelehnt'), 'off' + o.id); } }
  { const oi = new Set(offersL.map(x => x.id)); for (const k of Object.keys(st.cn)) if (!oi.has(k)) delete st.cn[k]; }
  // 5. Freundschaftsspiel-Einladungen
  st.fr = st.fr || {};
  for (const f of frL) {
    const F = f.data;
    if (F.st === 'open' && F.ko > Date.now() && !st.fr[f.id]) { st.fr[f.id] = 1; if (!first) to(F.to, '🤝 Einladung zum Freundschaftsspiel', (F.fn || 'Ein Verein') + ' lädt dich ein: ' + new Date(F.ko).toLocaleString('de-DE', { timeZone: 'Europe/Berlin', weekday: 'short', hour: '2-digit', minute: '2-digit' }) + ' Uhr.', 'fr' + f.id); }
  }
  { const fids = new Set(frL.map(x => x.id)); for (const k of Object.keys(st.fr)) if (!fids.has(k)) delete st.fr[k]; }
  // aufräumen
  const ids = new Set(aucL.map(x => x.id)); for (const k of Object.keys(st.top)) if (!ids.has(k)) delete st.top[k]; for (const k of Object.keys(st.sold)) if (!ids.has(k)) delete st.sold[k]; for (const m of ['nw', 'en']) for (const k of Object.keys(st[m] || {})) if (!ids.has(k)) delete st[m][k];
  const oids = new Set(offersL.map(x => x.id)); for (const k of Object.keys(st.off)) if (!oids.has(k)) delete st.off[k]; for (const k of Object.keys(st.cr || {})) if (!oids.has(k)) delete st.cr[k];

  let sent = 0;
  for (const m of out) {
    const s = subs[m.uid]; if (!s || !s.sub) continue;
    const kind = /^auc|^won/.test(m.tag) ? 'auc' : /^off/.test(m.tag) ? 'off' : /^fr/.test(m.tag) ? 'fr' : m.tag === 'draft' ? 'dr' : m.tag === 'md' ? 'md' : '';
    if (kind && s.pf && s.pf[kind] === false) continue;
    try { await webpush.sendNotification(s.sub, JSON.stringify({ title: m.title, body: m.body, tag: m.tag }), { TTL: 3600 }); sent++; }
    catch (e) { console.log('Push-Fehler', m.uid, e.statusCode); if (e.statusCode === 404 || e.statusCode === 410) await del('push', m.uid); }
  }
  await put('pushstate', 'main', st);
  console.log('Mitteilungen gesendet:', sent, 'von', out.length, first ? '(Erstlauf)' : '');
})().catch(e => { console.error(e); process.exit(1); });
