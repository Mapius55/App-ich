// Aufruf: BASIS=<Adresse der App> node scripts/echt-runden.cjs (braucht Zugang zur Supabase-Verwaltung).
// Echte Konten gegen den echten Server: «Wer will auch?», «Heute noch» und der Einladungslink.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const BASIS = process.env.BASIS || 'http://localhost:4173/';
const SHOTS = `${process.env.SHOTS || '/tmp'}/runden`;
const lauf = Date.now().toString(36).slice(-5);
const PW = 'kaffee-um-zehn';
fs.mkdirSync(SHOTS, { recursive: true });

const sql = (q) => JSON.parse(execFileSync('curl', ['-s', '-X', 'POST', 'https://api.supabase.com/v1/projects/wndsxvhohrttblxyeequ/database/query',
  '-H', 'Authorization: Bearer sbp_' + '0'.repeat(40), '-H', 'Content-Type: application/json',
  '-A', 'prototype-setup/0.1 (generic script)', '--data', JSON.stringify({ query: q })]).toString());
const ok = (name, wert) => console.log((wert ? 'OK   ' : 'FEHL ') + name);

const aufraeumen = () => {
  if (process.env.BEHALTEN) return;
  sql(`delete from public.meetups where id like 'baldtest-${lauf}';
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

  // ---------- Wer will auch? ----------
  const titel = `Pingpong ${lauf}`;
  await a.tap('Treffen', { exact: true, wait: 1000 });
  await a.tap(/^Selbst einladen/, { wait: 1200 });
  await a.page.getByLabel('Dein Satz: was, wann und wo').fill(`Morgen 18 Uhr ${titel} beim Schulhaus Quader`);
  await a.page.waitForTimeout(600);
  await a.page.getByLabel('Was', { exact: true }).fill(titel);
  await a.tap(/^Erst fragen, wer auch will/, { wait: 500 });
  await a.shot('a1-einladen-frage');
  await a.tap(/^Fragen, wer will/, { wait: 4000 });
  const idee = sql(`select id, titel, start, ort from ideen where von = '${id('anna')}'`);
  ok('Annas Idee liegt auf dem Server', idee.length === 1 && idee[0].titel.includes(titel));
  ok('kein Treffen, nur eine Idee', sql(`select count(*)::int n from meetups where host = '${id('anna')}'`)[0].n === 0);
  const iid = idee[0]?.id;

  const zurIdee = async (who) => {
    await who.tap('Treffen', { exact: true, wait: 1500 });
    await who.page.waitForTimeout(1500);
    await who.knopf(/offen$/).count();
    // Der Tag der Idee: morgen, die zweite Kachel
    await who.page.getByRole('button', { name: /: \d+ offen$/ }).and(who.page.locator(':not([inert] *)')).nth(1).click();
    await who.page.waitForTimeout(800);
  };
  await zurIdee(b);
  await b.shot('b1-woche-idee');
  ok('Beat sieht Annas Idee in der Woche', (await b.texte()).includes(titel));
  await b.tap(new RegExp(`^Idee: ${titel}.*Ich auch`), { wait: 2500 });
  await b.shot('b2-ich-auch');
  ok('Beat «ich auch» liegt auf dem Server', sql(`select count(*)::int n from ideen_dabei where idee_id = '${iid}'`)[0].n === 1);
  ok('mit zwei ist es noch kein Treffen', sql(`select count(*)::int n from meetups where id = 'idee-${iid}'`)[0].n === 0);

  await zurIdee(c);
  await c.tap(new RegExp(`^Idee: ${titel}.*Ich auch`), { wait: 5000 });
  await c.shot('c1-treffen-entstanden');
  const t = sql(`select m.id, m.title, (select count(*)::int from attendance x where x.meetup_id = m.id) n from meetups m where m.id = 'idee-${iid}'`);
  ok('beim dritten macht der Server ein Treffen daraus', t.length === 1);
  ok('alle drei sind dabei', t[0]?.n === 3);
  ok('Chris landet gleich beim Treffen', (await c.texte()).includes(titel) && (await c.texte()).includes('Du bist dabei'));
  // Anna, ohne neu zu laden: Das Treffen steht nach dem nächsten Holen in ihrer Woche.
  await a.page.reload(); await a.page.waitForSelector('.buehne'); await a.page.waitForTimeout(3000);
  await a.tap('Treffen', { exact: true, wait: 1500 });
  await a.shot('a2-woche-treffen');
  ok('Anna sieht ihr Treffen oben in der Woche', (await a.texte()).includes(titel));

  // ---------- Heute noch ----------
  const bald = `baldtest-${lauf}`;
  sql(`insert into meetups (id, host, title, short, runde, start, place, region, capacity) values ('${bald}', '${id('anna')}', 'Boccia ${lauf}', 'Boccia', 'Test', now() + interval '50 minutes', 'Fontanapark', 'Chur', 6);
       insert into attendance (meetup_id, user_id) values ('${bald}', '${id('anna')}');`);
  // Der gemeinsame Teil der Welt ist auf dem Server bis zu 20 Sekunden gepuffert.
  await b.page.waitForTimeout(22000);
  await b.page.reload(); await b.page.waitForSelector('.buehne'); await b.page.waitForTimeout(3000);
  await b.tap('Treffen', { exact: true, wait: 1500 });
  const heuteKnopf = await b.knopf(/^Heute noch:/).count();
  ok('Beat sieht «Heute noch»', heuteKnopf === 1);
  if (heuteKnopf) await b.tap(/^Heute noch:/, { wait: 800 });
  await b.shot('b3-heute-noch');
  const tb = await b.texte();
  ok('«Heute noch» zeigt Boccia mit «in … Min»', tb.includes(`Boccia ${lauf}`) && /in \d+ Min/.test(tb));

  // ---------- Einladungslink ----------
  await a.ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  await a.page.evaluate(() => { try { delete Navigator.prototype.share; } catch {} });
  await a.page.goto(BASIS + `#treffen-idee-${iid}`); await a.page.waitForSelector('.buehne'); await a.page.waitForTimeout(3000);
  await a.shot('a3-link-selbst');
  await a.tap('Einladungslink teilen', { wait: 800 });
  const kopiert = await a.page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
  ok('Anna kopiert den Einladungslink', kopiert.includes(`#treffen-idee-${iid}`));
  const link = kopiert.split(' ').pop();

  const g = await neu('Gast', link);
  await g.page.waitForTimeout(2500);
  await g.shot('g1-link-gast');
  const tg = await g.texte();
  ok('ein Gast öffnet den Link und sieht das Treffen', tg.includes(titel));
  ok('der Gast sieht den genauen Ort nicht', !tg.includes('Schulhaus Quader'));
  await g.tap(/^Ich komm mit/, { wait: 1200 });
  await g.shot('g2-anmelden');
  ok('«Ich komm mit» führt den Gast zur Anmeldung', (await g.page.getByLabel('E-Mail-Adresse', { exact: true }).count()) > 0);

  const fehler = [...a.errors, ...b.errors, ...c.errors, ...g.errors].filter((e) => !/favicon|ERR_ABORTED/.test(e));
  console.log('Fehler im Browser:', fehler.length ? fehler.join('\n') : 'keine');
  console.log('LAUF', lauf);
  await browser.close();
})()
  .catch((e) => { console.error('ABBRUCH', e.message); process.exitCode = 1; })
  .finally(aufraeumen);
