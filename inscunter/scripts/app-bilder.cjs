// Zehn Bilder, wie die App aussehen könnte: je ein empfohlener Bildschirm aus dem UX-Handbuch.
// Aufruf: node scripts/app-bilder.cjs [Zielordner]
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const root = '/home/user/App-ich/inscunter';
const quelle = path.join(root, 'entscheidungen/quelle');
const out = process.argv[2] || path.join(root, 'entscheidungen/app-bilder');
const brandSrc = fs.readFileSync(path.join(root, 'src/ui/brand.ts'), 'utf8').replace(/export const /g, 'out.').replace(/\} as const;/g, '};');
const brand = {}; new Function('out', brandSrc)(brand);
const js = fs.readdirSync(path.join(quelle, 'ux')).filter((f) => f.endsWith('.js')).sort();
const BILDER = [
  ['T4A_s2', 'Entdecken', 'Reels aus deiner Gegend', 'Du wischst von Bild zu Bild. Unten läuft die Linie zum nächsten Treffen.'],
  ['T4A_schluss', 'Entdecken', 'Am Ende: das Treffen', 'Kein endloser Feed. Nach dem Reel steht, wann es wieder losgeht.'],
  ['T3B_trSki', 'Treffen', 'Wer kommt, steht auf der Linie', 'Am Berg ist die Linie das echte Gelände, aus dem Höhenmodell der swisstopo.'],
  ['T3B_trTon', 'Treffen', 'Für jedes Hobby', 'Drinnen wird die Linie ein Dach. Gleicher Aufbau, gleicher Knopf.'],
  ['T5_treffen', 'Treffen', 'Deine Woche', 'Oben dein Nächstes, darunter, was in deiner Gegend offen ist.'],
  ['T3B_beschC', 'Einladen', 'Ein Satz genügt', 'Die KI füllt vor, du prüfst. Die Fotos sind echt, mit Herkunft.'],
  ['T3A_fpB', 'Hinkommen', 'Wann du auf welchen Bus musst', 'Du sagst einmal, wo du einsteigst. Die App rechnet den Weg.'],
  ['T3B_danach', 'Danach', 'Wie war’s?', 'Ein Bild, ein Satz, still «Gern wieder». Keine Sterne.'],
  ['PR_bildB', 'Profil', 'Erst das Bild, dann die Berge', 'Jedes Treffen ein Gipfel. Die Lichter unten sind die Menschen, die folgen.'],
  ['PR_talC', 'Ich', 'Ein Tal, das nur du siehst', 'Zugesagt und nicht gekommen: Das nächste Treffen füllt es wieder.'],
];
const file = path.join(quelle, '_zehn.html');
const css = `body{margin:0;background:#E8EDF1;font-family:Inter,sans-serif}
.b{width:1200px;height:1000px;box-sizing:border-box;padding:0 96px;display:grid;grid-template-columns:410px 1fr;gap:96px;align-items:center;background:#E8EDF1;color:#16202B;position:relative}
.b .ph{width:410px}
.b .t{padding-bottom:40px}
.b .k{font-size:16px;font-weight:650;letter-spacing:.14em;text-transform:uppercase;color:#C8402C;margin:0 0 22px}
.b h1{font-size:54px;line-height:1.04;letter-spacing:-.028em;font-weight:780;margin:0 0 26px}
.b p.s{font-size:23px;line-height:1.45;color:#3E4C59;margin:0;max-width:470px}
.b .n{position:absolute;right:96px;bottom:44px;font-size:14px;color:#6B7886;letter-spacing:.04em}`;
fs.writeFileSync(file, `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="kit.css"><style>${css}</style></head><body>
${BILDER.map(([n, k, h, s], i) => `<div class="b" id="b${i}" style="position:relative"><div class="ph"><div data-screen="${n}"></div></div><div class="t"><p class="k">${String(i + 1).padStart(2, '0')} · ${k}</p><h1>${h}</h1><p class="s">${s}</p></div><div class="n">inscunter · Entwurf aus dem UX-Handbuch, keine fertige App</div></div>`).join('')}
<script src="kit.js"></script>${js.map((f) => `<script src="ux/${f}"></script>`).join('')}
<script>mount().catch((e)=>{console.error(e.message);window.__ready=true;});</script></body></html>`);
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 1000 }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  p.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text()); });
  await p.addInitScript((x) => { window.BRAND = x; }, brand);
  await p.goto('file://' + file);
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 60000 }).catch(() => console.log('nicht bereit'));
  await p.waitForTimeout(800);
  fs.mkdirSync(out, { recursive: true });
  for (let i = 0; i < BILDER.length; i++) {
    const name = `${String(i + 1).padStart(2, '0')}-${BILDER[i][1].toLowerCase()}-${BILDER[i][0]}.png`.replace(/ä/g, 'ae');
    await p.locator('#b' + i).screenshot({ path: path.join(out, name) });
  }
  await b.close();
  fs.unlinkSync(file);
})();
