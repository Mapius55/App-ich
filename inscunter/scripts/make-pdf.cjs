// Macht aus den Quellen in entscheidungen/quelle/ ein PDF (A4 quer), so wie das Logo-Handbuch entstanden ist.
//
//   node scripts/make-pdf.cjs ux                      ganzes Heft  -> entscheidungen/ux-handbuch.pdf
//   node scripts/make-pdf.cjs ux --only t2            nur die Seiten aus ux/t2-*.html (zum Prüfen)
//   node scripts/make-pdf.cjs ux --only t2 --png <ordner> [--seiten 3-6]   einzelne Seiten als PNG
//
// Ein Heft ist ein Ordner quelle/<name>/ mit Seiten (*.html, nach Dateiname sortiert) und Skizzen (*.js).
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const quelle = path.join(root, 'entscheidungen/quelle');
const args = process.argv.slice(2);
const name = args[0];
if (!name) { console.error('Welches Heft? z. B. ux'); process.exit(1); }
const flag = (f) => { const i = args.indexOf(f); return i > -1 ? args[i + 1] : null; };
const only = flag('--only'), pngDir = flag('--png'), seiten = flag('--seiten');
const AUSGABE = { ux: 'ux-handbuch', prinzip: 'gestaltungsprinzipien' };

// Zeichen und Schriftzug aus dem App-Code, damit Heft und App dieselben Formen zeigen.
const brandSrc = fs.readFileSync(path.join(root, 'src/ui/brand.ts'), 'utf8')
  .replace(/export const /g, 'out.').replace(/\} as const;/g, '};');
const out = {}; new Function('out', brandSrc)(out);

// Heft zusammensetzen
const dir = path.join(quelle, name);
const files = fs.readdirSync(dir).sort();
const prefixes = only ? only.split(',') : null;
const html = files.filter((f) => f.endsWith('.html') && (!prefixes || prefixes.some((p) => f.startsWith(p))));
// Beim Prüfen eines Teils nur dessen Skizzen laden (und die aus Teil 1, die andere Teile wiederverwenden dürfen).
// Hefte ohne eigene Skizzen je Teil (alles ausser ux) laden immer alle Skizzen.
const js = files.filter((f) => f.endsWith('.js') && (!prefixes || name !== 'ux' || f.startsWith('t1') || f.startsWith('studien') || f.startsWith('credits') || prefixes.some((p) => f.startsWith(p))));
const built = path.join(quelle, `_${name}${only ? '-' + only.replace(/,/g, '-') : ''}.html`);
fs.writeFileSync(built, `<!doctype html>
<html lang="de-CH"><head><meta charset="utf-8"><title>inscunter · ${AUSGABE[name] || name}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..800&family=Nothing+You+Could+Do&display=swap" rel="stylesheet">
<link rel="stylesheet" href="kit.css"></head><body>
${html.map((f) => `<!-- ${f} -->\n` + fs.readFileSync(path.join(dir, f), 'utf8')).join('\n')}
<script src="kit.js"></script>
${js.map((f) => `<script src="${name}/${f}"></script>`).join('\n')}
<script>mount().catch((e) => { console.error('mount: ' + e.message); window.__ready = true; });</script>
</body></html>`);

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1123, height: 794 }, deviceScaleFactor: pngDir ? 1 : 2 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript((b) => { window.BRAND = b; }, out);
  await page.goto('file://' + built);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  const fonts = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.weight).slice(0, 2));
  const info = await page.evaluate(() => window.__info);

  // Prüfen: läuft etwas unten aus der Seite, fehlt eine Skizze, ist ein Bild nicht geladen?
  const probleme = await page.evaluate(() => {
    const res = [];
    document.querySelectorAll('.page').forEach((pg) => {
      const r = pg.getBoundingClientRect(); const limit = r.bottom - 0.035 * r.height; let worst = 0, was = '';
      pg.querySelectorAll('*').forEach((el) => {
        if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') return;
        if (el.classList.contains('num') || el.classList.contains('foot')) return;
        const b = el.getBoundingClientRect(); if (!b.height) return;
        if (b.bottom - limit > worst) { worst = b.bottom - limit; was = el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''); }
        if (b.right > r.right - 20 && b.width > 0 && !el.closest('.teil__bild')) res.push(`Seite ${pg.dataset.seite}: ${el.tagName.toLowerCase()} ragt rechts hinaus`);
      });
      if (worst > 2) res.push(`Seite ${pg.dataset.seite}: läuft unten ${Math.round(worst)} px über (${was})`);
      if (/Skizze fehlt|Zeichnung fehlt/.test(pg.textContent)) res.push(`Seite ${pg.dataset.seite}: Skizze fehlt`);
      if (/\?\?/.test(pg.textContent)) res.push(`Seite ${pg.dataset.seite}: Verweis ohne Ziel (im ganzen Heft prüfen)`);
    });
    document.querySelectorAll('image').forEach((im) => { const b = im.getBBox(); if (!b.width) res.push('Bild ohne Fläche: ' + im.getAttribute('href')); });
    return [...new Set(res)];
  });

  if (pngDir) {
    fs.mkdirSync(pngDir, { recursive: true });
    const pages = await page.locator('.page').all();
    let von = 1, bis = pages.length;
    if (seiten) { const m = seiten.split('-'); von = +m[0]; bis = +(m[1] || m[0]); }
    for (let i = von - 1; i < Math.min(bis, pages.length); i++) await pages[i].screenshot({ path: path.join(pngDir, `${only || name}-${String(i + 1).padStart(3, '0')}.png`) });
    console.log(`${pages.length} Seiten, PNG ${von} bis ${Math.min(bis, pages.length)} in ${pngDir}`);
  } else {
    const file = path.join(root, 'entscheidungen', (AUSGABE[name] || name) + (only ? '-' + only.replace(/,/g, '-') : '') + '.pdf');
    await page.pdf({ path: file, width: '297mm', height: '210mm', printBackground: true, preferCSSPageSize: true });
    console.log(file, Math.round(fs.statSync(file).size / 1024) + ' KB');
  }
  const { ohneStudien = [], studienFehler = [], ohneZiel = [], ohneKurz = [], haengtFehler = [], ...stand } = info || {};
  if (ohneZiel.length) probleme.push('Entscheidung ohne data-ziel (was soll sie bewirken, ein Satz): ' + ohneZiel.join(', '));
  if (ohneKurz.length) probleme.push('Entscheidung ohne data-kurz (ein bis zwei Wörter als Name): ' + ohneKurz.join(', '));
  if (haengtFehler.length) probleme.push('data-haengt zeigt auf unbekannte Entscheidung (im ganzen Heft prüfen): ' + haengtFehler.join(', '));
  console.log('Stand:', JSON.stringify(stand), '· Schrift:', fonts.join(', ') || 'KEINE (Ersatzschrift!)');
  if (studienFehler.length) probleme.push('Studie nicht im Register (ux/studien.js): ' + studienFehler.join(', '));
  if (ohneStudien.length) probleme.push('Entscheidung ohne data-studien (ids aus dem Register oder "keine"): ' + ohneStudien.join(', '));
  if (probleme.length) console.log('Prüfen:\n  ' + probleme.join('\n  '));
  if (errors.length) console.log('Fehler:', errors);
  await browser.close();
})();
