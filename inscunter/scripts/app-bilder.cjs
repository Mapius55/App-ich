// Bilder, wie die App aussehen könnte. Die Bildschirme stehen in entscheidungen/quelle/app-bilder.js.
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
  ['AB_reel', 'Entdecken', 'Wischen: Foto um Foto', 'Rechts Herz, Kommentar, Merken. Unten läuft die Strecke mit, die Punkte zeigen, wo du bist.'],
  ['AB_strecke', 'Entdecken', 'Am Schluss wird die Linie gross', 'Die Strecke kommt aus der Uhr oder der Sport-App. Die Fotos sitzen dort, wo sie entstanden.'],
  ['AB_kommentare', 'Entdecken', 'Kommentare, auch mit GIF', 'Aus einem Kommentar wird ein Treffen.'],
  ['AB_ski', 'Treffen', 'Wer kommt, steht auf der Linie', 'Das Foto bleibt ganz. Die Linie ist das echte Gelände.'],
  ['AB_ton', 'Treffen', 'Für jedes Hobby', 'Drinnen wird die Linie ein Dach.'],
  ['AB_woche', 'Treffen', 'Deine Woche', 'Oben dein Nächstes, darunter, was offen ist.'],
  ['AB_einladen', 'Einladen', 'Ein Satz genügt', 'Die KI füllt vor, du prüfst. Fotos vom Ort, mit Herkunft.'],
  ['AB_hinkommen', 'Hinkommen', 'Wann du auf welchen Bus musst', 'Du sagst einmal, wo du einsteigst.'],
  ['AB_danach', 'Danach', 'Wie war’s?', 'Ein Bild, ein Satz, still «Gern wieder».'],
  ['AB_profil', 'Profil', 'Erst das Bild, dann die Berge', 'Jedes Treffen ein Gipfel, die Lichter sind die Menschen.'],
  ['AB_ich', 'Ich', 'Dein Tal, dein Gespeichertes', 'Das Tal siehst nur du. Gemerktes liegt daneben.'],
];
const file = path.join(quelle, '_zehn.html');
const css = `body{margin:0;background:#E3E9EE;font-family:Inter,sans-serif}
.b{width:1200px;height:1000px;box-sizing:border-box;padding:0 0 0 190px;display:grid;grid-template-columns:432px 1fr;gap:84px;align-items:center;background:#E3E9EE;color:#16202B;position:relative}
.b .ph{width:432px}
.b .k{font-size:11.5px;font-weight:650;letter-spacing:.16em;text-transform:uppercase;color:#C8402C;margin:0 0 14px}
.b h1{font-size:29px;line-height:1.12;letter-spacing:-.02em;font-weight:680;margin:0 0 12px;max-width:330px}
.b p.s{font-size:15.5px;line-height:1.5;color:#4A5967;margin:0;max-width:310px}
.b .n{position:absolute;right:60px;bottom:36px;font-size:11.5px;color:#7B8896;letter-spacing:.04em}`;
fs.writeFileSync(file, `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="kit.css"><style>${css}</style></head><body>
${BILDER.map(([n, k, h, s], i) => `<div class="b" id="b${i}" style="position:relative"><div class="ph"><div data-screen="${n}"></div></div><div class="t"><p class="k">${String(i + 1).padStart(2, '0')} · ${k}</p><h1>${h}</h1><p class="s">${s}</p></div><div class="n">inscunter · Entwurf, keine fertige App</div></div>`).join('')}
<script src="kit.js"></script>${js.map((f) => `<script src="ux/${f}"></script>`).join('')}<script src="app-bilder.js"></script>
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
