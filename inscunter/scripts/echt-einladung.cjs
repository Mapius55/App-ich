// Einladung mit eigenem Foto: Kacheln, Auswahl, Hochladen, Titelbild im Treffen. Gegen den Server-Build.
// Aufruf: npm run build:server && npx vite preview --port 4173, dann node scripts/echt-einladung.cjs
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const BASIS = process.env.BASIS || 'http://localhost:4173/';
const D = require('os').tmpdir() + '/inscunter-echt-einladung';
require('fs').mkdirSync(D, { recursive: true });
const lauf = Date.now().toString(36).slice(-5);
const sql = (q) => JSON.parse(execFileSync('curl', ['-s', '-X', 'POST', 'https://api.supabase.com/v1/projects/wndsxvhohrttblxyeequ/database/query', '-H', 'Authorization: Bearer sbp_' + '0'.repeat(40), '-H', 'Content-Type: application/json', '-A', 'prototype-setup/0.1 (generic script)', '--data', JSON.stringify({ query: q })]).toString());
const ok = (t, b) => console.log((b ? 'OK   ' : 'FEHL ') + t);
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  const tap = async (label, o = {}) => { await page.getByRole('button', { name: label, exact: !!o.exact }).and(page.locator(':not([inert] *)')).first().click({ timeout: 6000 }); await page.waitForTimeout(o.wait ?? 700); };
  const shot = (n) => page.screenshot({ path: `${D}/${n}.png` });
  // Ein eigenes Testbild, selbst gemacht
  const bp = await browser.newPage({ viewport: { width: 600, height: 400 } });
  await bp.setContent('<div style="width:600px;height:400px;background:linear-gradient(135deg,#2a7,#fc3)"></div>');
  await bp.screenshot({ path: `${D}/eigen.jpg`, type: 'jpeg' }); await bp.close();
  let mid = '';
  try {
    await page.goto(BASIS); await page.waitForSelector('.buehne', { timeout: 20000 }); await page.waitForTimeout(1500);
    await tap('Ich', { exact: true, wait: 900 });
    await page.getByLabel('E-Mail-Adresse', { exact: true }).fill(`bild.${lauf}@beispiel.ch`);
    await page.getByLabel('Benutzername', { exact: true }).fill(`bild_${lauf}`);
    await page.getByLabel('Passwort', { exact: true }).fill('kaffee-um-zehn');
    await tap('Konto erstellen', { exact: true, wait: 4000 });
    await page.getByLabel('Vorname und Name').fill('Bea Bild');
    await tap('Fertig', { exact: true, wait: 1500 });
    await tap('Rundgang überspringen', { wait: 1000 });
    await tap('Treffen', { exact: true, wait: 1200 });
    await tap(/^Selbst einladen/, { wait: 1200 });
    await page.getByLabel('Dein Satz: was, wann und wo').fill('Morgen 18 Uhr Pingpong beim Schulhaus Quader');
    await page.waitForTimeout(800);
    await page.getByLabel(/^Wie viele können mit/).fill('4');
    await page.waitForTimeout(500);
    await page.locator('.rolle').first().evaluate((e) => (e.scrollTop = 400));
    await page.waitForTimeout(500);
    await shot('1-kacheln');
    const labels = await page.evaluate(() => [...document.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label')).filter((l) => /Foto|Landschaft/.test(l)));
    console.log('Kacheln:', labels.join(' | '));
    ok('erste Kachel: eigenes Foto wählen', labels.includes('Eigenes Foto wählen'));
    ok('keine fremden Privatfotos, wenn nichts passt', !labels.some((l) => /^Bild dazu/.test(l)));
    ok('freie Landschaft ist vorgewählt', (await page.getByRole('button', { name: /^Freie Landschaft/ }).first().getAttribute('aria-pressed')) === 'true');
    const chooser = page.waitForEvent('filechooser', { timeout: 6000 });
    await tap('Eigenes Foto wählen', { wait: 200 });
    const fc = await chooser; await fc.setFiles(`${D}/eigen.jpg`);
    await page.waitForTimeout(2500);
    await shot('2-eigenes');
    ok('eigenes Foto ist gewählt', (await page.getByRole('button', { name: /^Dein Foto/ }).first().getAttribute('aria-pressed')) === 'true');
    await tap('Einladen', { exact: true, wait: 6000 });
    await shot('3-treffen');
    const r = sql(`select m.id, m.cover from meetups m join auth.users u on u.id = m.host where u.email = 'bild.${lauf}@beispiel.ch'`);
    mid = r[0]?.id ?? '';
    console.log('cover:', JSON.stringify(r[0]?.cover));
    ok('Titelbild liegt auf dem Server', !!r[0]?.cover?.path);
  } catch (e) { console.log('ABBRUCH', String(e).slice(0, 300)); await shot('x-abbruch'); }
  console.log('Fehler im Browser:', errors.length ? errors.join('\n') : 'keine');
  // Die Datenbank lässt Dateien nicht direkt löschen: Bea löscht ihr Bild selbst über die Storage-API.
  const pfade = mid ? sql(`select cover->>'path' p from meetups where id = '${mid}'`).map((x) => x.p).filter(Boolean) : [];
  const KEY = process.env.VITE_SUPABASE_KEY || require('fs').readFileSync(require('path').join(__dirname, '..', '.env.server.local'), 'utf8').match(/VITE_SUPABASE_KEY=(.*)/)[1].trim();
  for (const p of pfade) {
    const st = await page.evaluate(async ({ p, KEY }) => {
      const k = Object.keys(localStorage).find((x) => /^sb-.*-auth-token$/.test(x));
      const t = k ? JSON.parse(localStorage.getItem(k)).access_token : '';
      return (await fetch(`https://wndsxvhohrttblxyeequ.supabase.co/storage/v1/object/medien/${p}`, { method: 'DELETE', headers: { apikey: KEY, Authorization: `Bearer ${t}` } })).status;
    }, { p, KEY });
    console.log('Bild gelöscht:', st === 200 ? 'ja' : `NEIN (${st})`);
  }
  sql(`delete from public.profiles where id in (select id from auth.users where email like '%.${lauf}@beispiel.ch'); delete from auth.users where email like '%.${lauf}@beispiel.ch';`);
  console.log('rest', JSON.stringify(sql(`select count(*)::int n from auth.users where email like '%.${lauf}@beispiel.ch'`)));
  await browser.close();
})();
