// Aufruf: BASIS=<Adresse der App> node scripts/echt-chat.cjs (braucht Zugang zur Supabase-Verwaltung).
// Echte Konten gegen den echten Server: Runde, Nachrichten, Verschlüsselung, Backup über das Passwort.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const BASIS = process.env.BASIS || 'http://localhost:4173/';
const lauf = Date.now().toString(36).slice(-5);
const PW = 'kaffee-um-zehn';
fs.mkdirSync(`${process.env.SHOTS || "/tmp"}/chat`, { recursive: true });

const sql = (q) => {
  const out = execFileSync('curl', ['-s', '-X', 'POST', 'https://api.supabase.com/v1/projects/wndsxvhohrttblxyeequ/database/query',
    '-H', 'Authorization: Bearer sbp_' + '0'.repeat(40), '-H', 'Content-Type: application/json',
    '-A', 'prototype-setup/0.1 (generic script)', '--data', JSON.stringify({ query: q })]).toString();
  return JSON.parse(out);
};
const ok = (name, wert) => console.log((wert ? 'OK   ' : 'FEHL ') + name);

(async () => {
  const browser = await chromium.launch();
  const neu = async (name) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(name + ' pageerror: ' + String(e).slice(0, 400)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(name + ' error: ' + m.text().slice(0, 300)); });
    await page.goto(BASIS);
    await page.waitForSelector('.buehne', { timeout: 20000 });
    await page.waitForTimeout(1200);
    const shot = (n) => page.screenshot({ path: `${process.env.SHOTS || "/tmp"}/chat/${n}.png` });
    const tap = async (label, o = {}) => {
      const el = page.getByRole(o.role ?? 'button', { name: label, exact: o.exact ?? false }).and(page.locator(':not([inert] *)')).first();
      await el.click({ timeout: 6000, force: o.force });
      await page.waitForTimeout(o.wait ?? 500);
    };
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
    return { page, errors, shot, tap, texte, konto, ctx };
  };

  const a = await neu('A');
  await a.konto('Anna Testerin', 'anna');
  const b = await neu('B');
  await b.konto('Beat Prüfer', 'beat');
  const c = await neu('C');
  await c.konto('Chris Fremd', 'chris');

  const ids = sql(`select u.email, u.id from auth.users u where u.email like '%.${lauf}@beispiel.ch'`);
  const id = (n) => ids.find((x) => x.email.startsWith(n)).id;
  ok('drei Konten auf dem Server', ids.length === 3);
  ok('alle drei haben einen Chat-Schlüssel mit Backup', sql(`select count(*)::int n from chat_schluessel where user_id in ('${id('anna')}','${id('beat')}','${id('chris')}') and box is not null`)[0].n === 3);

  // Der Server kennt das Passwort selbst nicht: Damit geht die Anmeldung nicht.
  const KEY = process.env.VITE_SUPABASE_KEY || fs.readFileSync(require('path').join(__dirname, '..', '.env.server.local'), 'utf8').match(/VITE_SUPABASE_KEY=(.*)/)[1].trim();
  const roh = JSON.parse(execFileSync('curl', ['-s', '-X', 'POST', 'https://wndsxvhohrttblxyeequ.supabase.co/auth/v1/token?grant_type=password', '-H', `apikey: ${KEY}`, '-H', 'Content-Type: application/json',
    '-A', 'prototype-setup/0.1 (generic script)', '-d', JSON.stringify({ email: `anna.${lauf}@beispiel.ch`, password: PW })]).toString());
  ok('mit dem echten Passwort direkt am Server: abgelehnt', !roh.access_token);

  // Ein Treffen, bei dem Anna einlädt und Beat dabei ist. Chris nicht.
  const mid = `chattest-${lauf}`;
  sql(`insert into meetups (id, host, title, short, runde, start, place, region, capacity) values ('${mid}', '${id('anna')}', 'Chat-Test ${lauf}', 'Test', 'Test', now() + interval '2 days', 'Bahnhof', 'Chur', 6);
       insert into attendance (meetup_id, user_id) values ('${mid}', '${id('anna')}'), ('${mid}', '${id('beat')}');`);

  // Anna schreibt in die Runde
  await a.page.reload(); await a.page.waitForSelector('.buehne'); await a.page.waitForTimeout(2500);
  await a.page.evaluate((m) => { location.hash = ''; }, mid);
  await a.tap('Treffen', { exact: true, wait: 1200 });
  await a.shot('a1-treffen');
  await a.page.getByRole('button', { name: new RegExp(`Chat-Test ${lauf}`) }).first().click({ timeout: 6000 }).catch(() => {});
  await a.page.waitForTimeout(1200);
  await a.shot('a2-treffen-detail');
  await a.tap('Gespräch der Runde', { wait: 2500 });
  await a.page.getByLabel(/^Nachricht an/).fill('Hoi Runde, ich nehme den Zug um 9.');
  await a.tap('Senden', { exact: true, wait: 3000 });
  await a.shot('a3-gesendet');
  ok('Anna sieht ihre Nachricht', (await a.texte()).includes('Hoi Runde, ich nehme den Zug um 9.'));

  const roheZeile = sql(`select inhalt::text t from nachrichten where meetup_id = '${mid}'`);
  ok('auf dem Server liegt die Nachricht', roheZeile.length === 1);
  ok('auf dem Server ist sie unlesbar (kein Klartext)', roheZeile.length === 1 && !roheZeile[0].t.includes('Zug'));
  ok('Umschläge nur für Anna und Beat', roheZeile.length === 1 && JSON.parse(roheZeile[0].t).u.length === 2);

  // Beat bekommt sie (ohne Neuladen, über Echtzeit oder spätestens nach 30 s)
  await b.tap('Start', { exact: true, wait: 800 });
  let beatSieht = false;
  for (let i = 0; i < 12 && !beatSieht; i++) {
    await b.page.waitForTimeout(3000);
    beatSieht = await b.page.getByRole('button', { name: /^Gespräche, \d+ ungelesen/ }).count() > 0;
  }
  ok('Beat sieht den roten Punkt ohne Neuladen', beatSieht);
  await b.shot('b1-punkt');
  await b.tap('Gespräche', { wait: 2500 });
  await b.shot('b2-liste');
  ok('Beat liest in der Liste den Anfang', (await b.texte()).includes('Hoi Runde'));
  await b.tap(new RegExp(`^Chat-Test ${lauf}.*Öffnen$`), { wait: 2500 });
  await b.shot('b3-runde');
  ok('Beat liest die Nachricht', (await b.texte()).includes('ich nehme den Zug um 9.'));

  // Beat schreibt Anna direkt (erlaubt: gemeinsame Runde)
  await b.page.keyboard.press('Escape'); await b.page.waitForTimeout(800);
  await b.page.goto(BASIS); await b.page.waitForSelector('.buehne'); await b.page.waitForTimeout(2000);
  await b.tap('Start', { exact: true, wait: 800 });
  const zuAnna = async (who) => {
    await who.page.keyboard.press('Escape'); await who.page.waitForTimeout(500);
    await who.tap('Leute finden', { wait: 800 });
    await who.page.getByLabel('Name, Ort oder was jemand macht').fill('Anna Testerin');
    await who.page.waitForTimeout(2500);
    await who.page.getByRole('button', { name: /^Anna T\./ }).first().click();
    await who.page.waitForTimeout(2000);
  };
  await zuAnna(b);
  await b.shot('b4-profil');
  await b.tap('Anna T. schreiben', { wait: 2500 });
  await b.page.getByLabel(/^Nachricht an/).fill('Ich bringe Kaffee mit.');
  await b.tap('Senden', { exact: true, wait: 3000 });
  await b.shot('b5-direkt');
  ok('Beat sieht seine Direktnachricht', (await b.texte()).includes('Ich bringe Kaffee mit.'));

  // Chris war nicht in der Runde: Er darf Anna eine erste Nachricht schreiben, sonst nichts. Lesen kann er nichts.
  // Ob Chris Anna vom Steckbrief aus schreiben kann, prüft echt-vertrauen.cjs (dort findet er sie über ein Treffen).
  // Härter: Chris fragt mit seinem echten Anmelde-Token direkt beim Server.
  const token = await c.page.evaluate(() => { const k = Object.keys(localStorage).find((x) => /^sb-.*-auth-token$/.test(x)); return k ? JSON.parse(localStorage.getItem(k)).access_token : null; });
  const alsChris = (pfad, body, methode = 'POST') => execFileSync('curl', ['-s', '-X', methode, `https://wndsxvhohrttblxyeequ.supabase.co/rest/v1/${pfad}`, '-H', `apikey: ${KEY}`, '-H', `Authorization: Bearer ${token}`,
    '-H', 'Content-Type: application/json', '-A', 'prototype-setup/0.1 (generic script)', ...(body ? ['-d', JSON.stringify(body)] : [])]).toString();
  const r1 = alsChris('rpc/nachrichten_holen', { schluessel: `t:${mid}` });
  ok('Chris direkt am Server: Runde verweigert', /weg/.test(r1) && !/"c"/.test(r1));
  const r2 = JSON.parse(alsChris('rpc/nachrichten_holen', { schluessel: `d:${id('anna')}` }));
  ok('Chris direkt am Server: noch kein Gespräch mit Anna, eine erste Nachricht darf er', Array.isArray(r2.nachrichten) && r2.nachrichten.length === 0 && r2.darf === true);
  const r3 = alsChris('nachrichten?select=id', null, 'GET');
  ok('Chris direkt am Server: Tabelle zeigt ihm nichts', r3.trim() === '[]');
  alsChris('nachrichten', { id: 'x' + lauf + 'aaaaaaaaaaaaaaaaaaa', an: id('anna'), von: id('beat'), inhalt: { v: 1, iv: 'a', c: 'b', u: [] } });
  const gespeichert = sql(`select von from nachrichten where id = 'x${lauf}aaaaaaaaaaaaaaaaaaa'`);
  ok('Chris direkt am Server: als Beat ausgeben geht nicht (der Server setzt den Absender)', gespeichert.length === 1 && gespeichert[0].von === id('chris'));
  const r5 = alsChris('nachrichten', { id: 'z' + lauf + 'aaaaaaaaaaaaaaaaaaa', an: id('anna'), inhalt: { v: 1, iv: 'a', c: 'b', u: [] } });
  ok('Chris direkt am Server: nach der ersten wartet er auf Antwort', /42501|row-level|violates|darf|P0001/.test(r5));
  // Chris' Probe-Nachricht ist absichtlich kein echter Umschlag: Sie kommt wieder weg, damit Annas Liste sauber bleibt.
  sql(`delete from nachrichten where von = '${id('chris')}'`);

  // Anna meldet sich ab und wieder an: Das Backup öffnet ihre Nachrichten.
  await a.page.keyboard.press('Escape'); await a.page.waitForTimeout(800);
  await a.page.goto(BASIS); await a.page.waitForSelector('.buehne'); await a.page.waitForTimeout(1500);
  ok('Annas Schlüssel liegt auf dem Gerät', await a.page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('inscunter.chat.'))));
  await a.tap('Ich', { exact: true, wait: 900 });
  await a.tap('Bearbeiten', { wait: 800 });
  await a.tap('Abmelden', { exact: true, wait: 500 });
  await a.tap('Wirklich abmelden', { wait: 2000 });
  ok('nach dem Abmelden ist der Schlüssel weg', !(await a.page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('inscunter.chat.')))));
  // In einem ganz neuen Browser, wie auf einem neuen Handy
  const a2 = await neu('A2');
  await a2.tap('Ich', { exact: true });
  await a2.tap(/Ich habe schon ein Konto|Anmelden/, { wait: 800 }).catch(() => {});
  await a2.shot('a4-anmelden');
  await a2.page.getByLabel(/E-Mail-Adresse/).first().fill(`anna.${lauf}@beispiel.ch`);
  await a2.page.getByLabel('Passwort', { exact: true }).fill(PW);
  await a2.tap(/^Anmelden$/, { wait: 5000 });
  await a2.shot('a5-angemeldet');
  await a2.tap('Start', { exact: true, wait: 1500 }).catch(() => {});
  await a2.tap(/^Gespräche/, { wait: 3000 });
  await a2.shot('a6-liste-neues-geraet');
  const t2 = await a2.texte();
  ok('neues Gerät: Anna liest Beats Direktnachricht', t2.includes('Ich bringe Kaffee mit.'));
  ok('neues Gerät: keine unlesbaren Nachrichten', !t2.includes('nicht zu öffnen'));

  const fehler = [...a.errors, ...b.errors, ...c.errors, ...a2.errors].filter((e) => !/favicon|ERR_ABORTED/.test(e));
  console.log('Fehler im Browser:', fehler.length ? fehler.join('\n') : 'keine');
  console.log('LAUF', lauf);
  await browser.close();
  // Aufräumen: Die Testkonten und alles, was an ihnen hängt.
  if (!process.env.BEHALTEN) {
    sql(`delete from public.profiles where id in (select id from auth.users where email like '%.${lauf}@beispiel.ch');
         delete from auth.users where email like '%.${lauf}@beispiel.ch';`);
    console.log('aufgeräumt:', sql(`select count(*)::int n from auth.users where email like '%.${lauf}@beispiel.ch'`)[0].n === 0 ? 'ja' : 'NEIN');
  }
})().catch((e) => { console.error('ABBRUCH', e.message); process.exit(1); });
