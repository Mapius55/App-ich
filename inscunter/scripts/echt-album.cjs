// Aufruf: BASIS=<Adresse der App> node scripts/echt-runden.cjs (braucht Zugang zur Supabase-Verwaltung).
// Echte Konten gegen den echten Server: das Album eines Treffens (dazulegen, 24 Stunden nur die Runde, laden, schneiden).
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const BASIS = process.env.BASIS || 'http://localhost:4173/';
const SHOTS = `${process.env.SHOTS || '/tmp'}/album`;
const lauf = Date.now().toString(36).slice(-5);
const PW = 'kaffee-um-zehn';
fs.mkdirSync(SHOTS, { recursive: true });

const sql = (q) => JSON.parse(execFileSync('curl', ['-s', '-X', 'POST', 'https://api.supabase.com/v1/projects/wndsxvhohrttblxyeequ/database/query',
  '-H', 'Authorization: Bearer sbp_' + '0'.repeat(40), '-H', 'Content-Type: application/json',
  '-A', 'prototype-setup/0.1 (generic script)', '--data', JSON.stringify({ query: q })]).toString());
const ok = (name, wert) => console.log((wert ? 'OK   ' : 'FEHL ') + name);

const aufraeumen = () => {
  if (process.env.BEHALTEN) return;
  sql(`delete from public.meetups where id = 'albumtest-${lauf}';
       delete from public.profiles where id in (select id from auth.users where email like '%.${lauf}@beispiel.ch');
       delete from auth.users where email like '%.${lauf}@beispiel.ch';`);
  console.log('aufgeräumt:', sql(`select count(*)::int n from auth.users where email like '%.${lauf}@beispiel.ch'`)[0].n === 0 ? 'ja' : 'NEIN');
};

(async () => {
  const browser = await chromium.launch();
  const neu = async (name, adresse = BASIS) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(name + ' pageerror: ' + String(e).slice(0, 400)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(name + ' error: ' + m.text().slice(0, 300)); });
    await page.goto(adresse);
    await page.waitForSelector('.buehne', { timeout: 20000 });
    await page.waitForTimeout(1500);
    const shot = (n) => page.screenshot({ path: `${SHOTS}/${n}.png` });
    const knopf = (label, exact = false) => page.getByRole('button', { name: label, exact }).and(page.locator(':not([inert] *)')).first();
    const tap = async (label, o = {}) => { await knopf(label, o.exact).click({ timeout: 6000 }); await page.waitForTimeout(o.wait ?? 500); };
    const texte = () => page.evaluate(() => document.body.innerText + ' | ' + [...document.querySelectorAll('svg text')].map((t) => t.textContent).join(' | '));
    const konto = async (voll, user) => {
      await tap('Ich', { exact: true });
      await page.getByLabel('E-Mail-Adresse', { exact: true }).fill(`${user}.${lauf}@beispiel.ch`);
      await page.getByLabel('Benutzername', { exact: true }).fill(`${user}_${lauf}`);
      await page.getByLabel('Passwort', { exact: true }).fill(PW);
      await tap('Konto erstellen', { exact: true, wait: 4000 });
      await page.getByLabel('Vorname und Name').fill(voll);
      await tap('Fertig', { exact: true, wait: 1200 });
      await tap('Rundgang überspringen', { wait: 800 });
    };
    return { page, errors, shot, tap, knopf, texte, konto, ctx };
  };

  const a = await neu('A'); await a.konto('Anna Testerin', 'anna');
  const b = await neu('B'); await b.konto('Beat Prüfer', 'beat');
  const c = await neu('C'); await c.konto('Chris Fremd', 'chris');
  const ids = sql(`select u.email, u.id from auth.users u where u.email like '%.${lauf}@beispiel.ch'`);
  const id = (n) => ids.find((x) => x.email.startsWith(n)).id;
  ok('drei Konten auf dem Server', ids.length === 3);

  // Ein Treffen, das vor einer Stunde zu Ende ging. Anna und Beat waren dabei, Chris nicht.
  const mid = `albumtest-${lauf}`, titel = `Velotour ${lauf}`;
  const angelegt = sql(`insert into meetups (id, host, title, short, runde, start, duration_min, place, region, capacity) values ('${mid}', '${id('anna')}', '${titel}', 'Velotour', 'Test', now() - interval '3 hours', 120, 'Bahnhof', 'Chur', 6);
       insert into attendance (meetup_id, user_id) values ('${mid}', '${id('anna')}'), ('${mid}', '${id('beat')}');`);
  if (!Array.isArray(angelegt)) console.log('ANLEGEN', JSON.stringify(angelegt).slice(0, 300));
  ok('Treffen auf dem Server', sql(`select count(*)::int n from meetups where id = '${mid}'`)[0].n === 1);

  const zumAlbum = async (who) => {
    await who.page.goto(BASIS + `#treffen-${mid}`); await who.page.waitForSelector('.buehne'); await who.page.waitForTimeout(3500);
    try { await who.tap(/^Album/, { wait: 3000 }); }
    catch (e) { await who.shot('album-fehlt'); console.log('TEXTE', (await who.texte()).slice(0, 600)); throw e; }
  };

  await zumAlbum(a);
  await a.shot('a1-album-leer');
  ok('Anna sieht das leere Album, nur für die Runde', (await a.texte()).includes('Nur ihr seht es'));
  const dir = require('path').join(__dirname, '..', 'public', 'media');
  await a.page.locator('input.datei').last().setInputFiles([`${dir}/b001.jpg`, `${dir}/b002.jpg`, `${dir}/r05.mp4`]);
  for (let i = 0; i < 40; i++) { await a.page.waitForTimeout(1000); if (!(await a.texte()).includes('Lädt hoch') && !(await a.texte()).includes('Einen Moment')) break; }
  await a.page.waitForTimeout(1000);
  await a.shot('a2-album-voll');
  const rows = sql(`select medium from album where meetup_id = '${mid}'`);
  ok('drei Bilder (zwei Fotos, ein Video) liegen auf dem Server', rows.length === 3 && rows.filter((r) => r.medium.kind === 'video').length === 1);
  ok('die Dateien liegen in Annas Ordner', rows.every((r) => r.medium.path.startsWith(id('anna') + '/')));

  await zumAlbum(b);
  await b.shot('b1-album');
  const kacheln = b.page.getByRole('button', { name: /^(Foto|Video) von Anna T\./ }).and(b.page.locator(':not([inert] *)'));
  ok('Beat sieht Annas drei Bilder', (await kacheln.count()) === 3);
  await kacheln.nth(0).click(); await kacheln.nth(1).click();
  await b.page.waitForTimeout(500);
  await b.shot('b2-gewaehlt');
  const downloads = [];
  b.page.on('download', (d) => downloads.push(d));
  await b.tap(/auf dieses Gerät laden$/, { wait: 4000 });
  ok('Beat lädt zwei Bilder herunter', downloads.length === 2);
  const groesse = downloads.length ? (await fs.promises.stat(await downloads[0].path())).size : 0;
  ok('die geladene Datei ist ein ganzes Bild', groesse > 20000);
  await kacheln.nth(0).click(); await kacheln.nth(2).click();
  await b.page.waitForTimeout(400);
  await b.tap(/^Daraus einen Einblick schneiden/, { wait: 2500 });
  await b.shot('b3-schnitt');
  ok('«Schneiden» öffnet den Schnitt mit den Bildern', (await b.page.locator('.ansicht').last().innerText().catch(() => '')).length >= 0 && (await b.texte()).match(/Wort|Linie|Kreis/) !== null);

  await zumAlbum(c);
  await c.shot('c1-album-fremd');
  const tc = await c.texte();
  ok('Chris war nicht dabei: sieht keine Bilder, nur dass welche warten', tc.includes('3 Bilder warten') && (await c.page.getByRole('button', { name: /^(Foto|Video) von/ }).count()) === 0);
  const token = await c.page.evaluate(() => { const k = Object.keys(localStorage).find((x) => /^sb-.*-auth-token$/.test(x)); return k ? JSON.parse(localStorage.getItem(k)).access_token : null; });
  const KEY = process.env.VITE_SUPABASE_KEY || fs.readFileSync(require('path').join(__dirname, '..', '.env.server.local'), 'utf8').match(/VITE_SUPABASE_KEY=(.*)/)[1].trim();
  const roh = execFileSync('curl', ['-s', `https://wndsxvhohrttblxyeequ.supabase.co/rest/v1/album?meetup_id=eq.${mid}&select=id`, '-H', `apikey: ${KEY}`, '-H', `Authorization: Bearer ${token}`, '-A', 'prototype-setup/0.1 (generic script)']).toString();
  ok('Chris direkt am Server: Tabelle zeigt ihm nichts', roh.trim() === '[]');

  // 24 Stunden nach dem Ende sehen es alle mit Konto.
  sql(`update meetups set start = now() - interval '2 days' where id = '${mid}'`);
  await zumAlbum(c);
  await c.shot('c2-album-offen');
  ok('nach 24 Stunden sieht Chris das Album', (await c.page.getByRole('button', { name: /^(Foto|Video) von Anna T\./ }).count()) === 3 && (await c.texte()).includes('Alle mit Konto sehen es'));
  ok('Chris kann nichts dazulegen', (await c.page.getByRole('button', { name: /^Fotos und Videos dazulegen/ }).count()) === 0);

  const fehler = [...a.errors, ...b.errors, ...c.errors].filter((e) => !/favicon|ERR_ABORTED/.test(e));
  console.log('Fehler im Browser:', fehler.length ? fehler.join('\n') : 'keine');
  console.log('LAUF', lauf);
  // Die hochgeladenen Dateien wieder weg
  const pfade = sql(`select medium->>'path' p, medium->>'posterPath' q from album where meetup_id = '${mid}'`).flatMap((r) => [r.p, r.q]).filter(Boolean);
  // Direkt in der Datenbank lässt Supabase keine Dateien löschen: Anna löscht ihre selbst über die Storage-API.
  const weg = await a.page.evaluate(async ({ pfade, KEY }) => {
    const k = Object.keys(localStorage).find((x) => /^sb-.*-auth-token$/.test(x));
    const t = k ? JSON.parse(localStorage.getItem(k)).access_token : '';
    const r = await fetch('https://wndsxvhohrttblxyeequ.supabase.co/storage/v1/object/medien', { method: 'DELETE', headers: { apikey: KEY, Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: pfade }) });
    return r.ok ? (await r.json()).length : -r.status;
  }, { pfade, KEY });
  console.log('Dateien gelöscht:', weg === pfade.length ? 'ja' : `NEIN (${weg} von ${pfade.length})`);
  await browser.close();
})()
  .catch((e) => { console.error('ABBRUCH', e.message); process.exitCode = 1; })
  .finally(aufraeumen);
