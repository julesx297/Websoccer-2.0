/* Server-Takt: öffnet die Spielseite in einem Headless-Browser, meldet sich als Hilfskonto an
   und lässt die normale Spiellogik (Spieltage, Auktionen, Draft) laufen. */
const { chromium } = require('playwright-core');
const URL_ = process.env.GAME_URL || 'https://julesx297.github.io/Websoccer-2.0/';
const USER = process.env.BOT_USER || 'serverbot';
const PASS = process.env.BOT_PASS;
const RUN_MS = +(process.env.RUN_MS || 270000);
if (!PASS) { console.error('BOT_PASS fehlt'); process.exit(1); }
(async () => {
  const b = await chromium.launch({ channel: 'chrome', args: ['--no-sandbox'] });
  const pg = await b.newPage({ viewport: { width: 390, height: 800 } });
  pg.on('pageerror', e => console.log('pageerror:', e.message));
  await pg.goto(URL_, { waitUntil: 'load' });
  // Anmelden (bei Bedarf einmal registrieren)
  const login = async reg => {
    await pg.waitForSelector('#lgn', { timeout: 20000 });
    await pg.fill('#lgn', USER); await pg.fill('#lgp', PASS);
    await pg.click(reg ? '#lgr' : '#lgi');
    await pg.waitForTimeout(3000);
  };
  if (await pg.$('#lgn')) {
    await login(false);
    if (await pg.$('#lgn')) { console.log('Anmeldung fehlgeschlagen, versuche Registrierung'); await login(true); }
  }
  await pg.waitForFunction(() => typeof S !== 'undefined' && S && typeof clubs !== 'undefined' && Object.keys(clubs).length, null, { timeout: 60000 });
  const t0 = Date.now();
  while (Date.now() - t0 < RUN_MS) {
    const r = await pg.evaluate(async () => {
      try { await maybeSim(); maybeDraft(); maybeAuction(); await maybeFriendly(); await maybeCup(); } catch (e) { return 'Fehler: ' + e.message }
      return JSON.stringify({ season: S.season, md: S.md, next: S.nextSim<8e15?new Date(S.nextSim).toISOString():'offen', draft: D && D.status, simming });
    });
    console.log(new Date().toISOString(), r);
    await pg.waitForTimeout(15000);
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
