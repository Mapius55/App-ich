// Aufruf: BASIS=<Adresse der App> node scripts/echt-vertrauen.cjs (braucht Zugang zur Supabase-Verwaltung).
// Echte Konten gegen den echten Server: Vertrauen (war dabei bestätigen, sperren, Weg teilen) und die Gipfelkarte.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const BASIS = process.env.BASIS || 'http://localhost:4173/';
const SHOTS = `${process.env.SHOTS || '/tmp'}/vertrauen`;
const lauf = Date.now().toString(36).slice(-5);
const PW = 'kaffee-um-zehn';
fs.mkdirSync(SHOTS, { recursive: true });

const sql = (q) => JSON.parse(execFileSync('curl', ['-s', '-X', 'POST', 'https://api.supabase.com/v1/projects/wndsxvhohrttblxyeequ/database/query',
  '-H', 'Authorization: Bearer sbp_' + '0'.repeat(40), '-H', 'Content-Type: application/json',
  '-A', 'prototype-setup/0.1 (generic script)', '--data', JSON.stringify({ query: q })]).toString());
const ok = (name, wert) => console.log((wert ? 'OK   ' : 'FEHL ') + name);

const aufraeumen = () => {
  if (process.env.BEHALTEN) return;
  sql(`delete from public.meetups where id in ('vtest-${lauf}', 'vweg-${lauf}');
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

  // Ein vergangenes Treffen (Beat lud ein, Anna kam) und ein kommendes, zu dem Anna geht.
  const mid = `vtest-${lauf}`, weg = `vweg-${lauf}`;
  sql(`insert into meetups (id, host, title, short, runde, start, duration_min, place, region, capacity) values
         ('${mid}', '${id('beat')}', 'Boccia ${lauf}', 'Boccia', 'Test', now() - interval '3 hours', 120, 'Stadtpark', 'Chur', 6),
         ('${weg}', '${id('beat')}', 'Abendlauf ${lauf}', 'Lauf', 'Test', now() + interval '2 hours', 60, 'Obertor', 'Chur', 6);
       insert into attendance (meetup_id, user_id) values ('${mid}', '${id('beat')}'), ('${mid}', '${id('anna')}'), ('${weg}', '${id('beat')}'), ('${weg}', '${id('anna')}');`);
  ok('Treffen auf dem Server', sql(`select count(*)::int n from meetups where id in ('${mid}', '${weg}')`)[0].n === 2);
  const oeffne = async (who, m) => { await who.page.goto(BASIS + `#treffen-${m}`); await who.page.waitForSelector('.buehne'); await who.page.waitForTimeout(3500); };

  // 1. Beat bestätigt: Anna war wirklich da.
  await oeffne(b, mid);
  await b.tap(/^Wer kommt/, { wait: 1500 });
  ok('nach dem Treffen heisst es «Wer dabei war»', (await b.texte()).includes('Wer dabei war'));
  await b.shot('b1-wer-dabei');
  await b.tap(/^Bestätigen: Anna T\. war dabei/, { wait: 2500 });
  ok('Bestätigung liegt auf dem Server', sql(`select count(*)::int n from bestaetigt where von = '${id('beat')}' and fuer = '${id('anna')}' and meetup_id = '${mid}'`)[0].n === 1);
  ok('der Knopf zeigt «War dabei»', (await b.knopf(/^Anna T\. war dabei/).count()) === 1);

  // 2. Chris (war nicht dabei) sieht es in Annas Profil, und sperrt sie.
  await oeffne(c, mid);
  await c.tap(/^Wer kommt/, { wait: 1500 });
  ok('Chris kann nichts bestätigen', (await c.page.getByRole('button', { name: /^Bestätigen:/ }).count()) === 0);
  await c.tap(/^Anna T\., .*Steckbrief ansehen/, { wait: 3000 });
  ok('Annas Profil: «Von anderen als dabei bestätigt»', (await c.texte()).includes('Von anderen als dabei bestätigt'));
  await c.shot('c1-profil');
  // Vom Steckbrief aus schreiben: eine erste Nachricht geht, dann wartet Chris auf Antwort.
  await c.tap(/^Anna T\. schreiben/, { wait: 3500 });
  ok('Chris bekommt ein Schreibfeld für eine erste Nachricht', (await c.page.getByLabel(/^Nachricht an/).count()) === 1);
  await c.page.getByLabel(/^Nachricht an/).fill('Hoi Anna, spielst du nächstes Mal wieder Boccia?');
  await c.page.keyboard.press('Enter'); await c.page.waitForTimeout(3000);
  await c.shot('c1b-erste-nachricht');
  ok('die erste Nachricht liegt verschlüsselt auf dem Server', sql(`select count(*)::int n from nachrichten where von = '${id('chris')}' and an = '${id('anna')}'`)[0].n === 1);
  ok('danach heisst es «Weiter geht es, wenn Anna T. antwortet»', (await c.texte()).includes('Weiter geht es, wenn Anna T. antwortet'));
  await oeffne(c, mid);
  await c.tap(/^Wer kommt/, { wait: 1500 });
  await c.tap(/^Anna T\., .*Steckbrief ansehen/, { wait: 3000 });
  await c.tap(/^Anna T\. sperren/, { wait: 800 });
  ok('Sperren fragt zuerst nach', (await c.texte()).includes('Wirklich sperren?') && sql(`select count(*)::int n from sperren where wer = '${id('chris')}'`)[0].n === 0);
  await c.tap(/^Wirklich Anna T\. sperren/, { wait: 2500 });
  ok('Sperre liegt auf dem Server', sql(`select count(*)::int n from sperren where wer = '${id('chris')}' and wen = '${id('anna')}'`)[0].n === 1);
  ok('das Profil sagt «Gesperrt»', (await c.texte()).includes('Gesperrt'));
  await c.shot('c2-gesperrt');

  // 3. Anna: jemandem sagen, wo sie ist (die Nachricht geht über das Teilen des Geräts).
  await a.page.evaluate(() => { window.__geteilt = []; navigator.share = async (d) => { window.__geteilt.push(d); }; navigator.canShare = () => false; });
  await oeffne(a, weg);
  await a.tap(/^Hinkommen/, { wait: 1500 });
  await a.tap(/^Jemandem sagen, wo du bist/, { wait: 1000 });
  const geteilt = await a.page.evaluate(() => window.__geteilt.map((d) => d.text || '').join(' '));
  ok('die Nachricht nennt Treffen und Ort', geteilt.includes(`Abendlauf ${lauf}`) && geteilt.includes('Obertor'));
  console.log('     Nachricht:', geteilt.slice(0, 160));

  // 4. Anna teilt ihre Gipfelkarte: ein Bild mit einem Gipfel, ohne Täler.
  await oeffne(a, mid);
  await a.tap('Ich', { exact: true, wait: 1500 });
  await a.shot('a1-ich');
  const [laden] = await Promise.all([a.page.waitForEvent('download', { timeout: 10000 }), a.tap(/^Gipfelkarte teilen/, { wait: 1500 })]);
  const datei = `${SHOTS}/gipfelkarte.png`;
  await laden.saveAs(datei);
  const kopf = fs.readFileSync(datei);
  const breit = kopf.readUInt32BE(16), hoch = kopf.readUInt32BE(20);
  ok('Gipfelkarte ist ein PNG, 1170 × 1560', kopf.slice(1, 4).toString() === 'PNG' && breit === 1170 && hoch === 1560);
  ok('keine Fehler im Browser', [...a.errors, ...b.errors, ...c.errors].length === 0);
  for (const e of [...a.errors, ...b.errors, ...c.errors]) console.log('     ', e);
  await browser.close();
})()
  .catch((e) => console.log('ABBRUCH', String(e).slice(0, 600)))
  .finally(aufraeumen);
