import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import type { Plugin } from "vite";
import react from "@vitejs/plugin-react";

const root = dirname(fileURLToPath(import.meta.url));

/**
 * Eine Quelle für Heft und App: Die App liest die Masse (a-mass.js), die Zeichen
 * und die gezeichneten Bausteine (b-bilder.js) aus demselben Ordner wie das Heft
 * «Gestaltungsprinzipien». Wer dort eine Zahl ändert, ändert Heft und App.
 */
/**
 * Nur in der App, nicht in den Heften: Die Farben folgen dem Gerät (hell oder dunkel) und lassen sich während des Laufs
 * umschalten. Darum werden die festen Farben des Werkzeugs zu Variablen, die `setThema` neu setzt.
 * Hell: der Grund des Systems (Weiss) mit den Tinten des Hefts. Dunkel: ein dunkles Grau (nicht ganz schwarz), helle Tinten,
 * und die Menschen als warme Lichter darin.
 */
function thema(src: string): string {
  const muss = (alt: string, neu: string) => {
    if (!src.includes(alt)) throw new Error(`Werkzeug hat sich geändert, fehlt: ${alt}`);
    src = src.replace(alt, neu);
  };
  muss(
    "const INK = '#1B2A3A', INK2 = '#3D5670', INK3 = '#5D7186', RED = '#E2553F', HAIR = '#D6DFE7', WHITE = '#FFFFFF', NIGHT = '#0B1826';",
    `const THEMEN = {
  hell: { INK: '#121316', INK2: '#3B3E44', INK3: '#4C5058', RED: '#E8452B', HAIR: '#E3E4E8', GRUND: '#FFFFFF', FLAECHE: '#FFFFFF', SOFT: '#F0F1F4', GRAU: '#8A8F98', LICHT: '#F0A01C' },
  dunkel: { INK: '#F4F6F8', INK2: '#CDD5DE', INK3: '#B4BEC9', RED: '#FF5F43', HAIR: '#383B40', GRUND: '#18191B', FLAECHE: '#25272A', SOFT: '#33363A', GRAU: '#767F8A', LICHT: '#FFC44D' },
};
/** Tinte auf Papier (Notizbuch): bleibt in beiden Modi dunkel. */
const TINTE = { INK: '#1B2A3A', INK2: '#3D5670', INK3: '#4E6378' };
const WHITE = '#FFFFFF', NIGHT = '#0B1826';
let INK, INK2, INK3, RED, HAIR, GRUND, FLAECHE, LICHT, SOFT, GRAU, DUNKEL_AN = false;
function setThema(dunkel) {
  const t = THEMEN[dunkel ? 'dunkel' : 'hell'];
  ({ INK, INK2, INK3, RED, HAIR, GRUND, FLAECHE, LICHT, SOFT, GRAU } = t);
  DUNKEL_AN = !!dunkel;
}
const istDunkel = () => DUNKEL_AN;
setThema(typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches);`,
  );
  muss("const M = MASS, GRAU = '#8494A3', SOFT = '#EEF2F5', DUNKEL", "const M = MASS, DUNKEL");
  // Auf einer Tintenfläche steht Grund-Farbe: hell auf dunkel, dunkel auf hell.
  muss("ikon(o.zeichen ?? 'weiter', M.rand + 16.5, y, 18, { c: WHITE, w: 2.4 })", "ikon(o.zeichen ?? 'weiter', M.rand + 16.5, y, 18, { c: GRUND, w: 2.4 })");
  // Ein Mensch als weisser Punkt (meist auf einem Foto): die Buchstaben bleiben dunkel.
  muss("weight: 650, fill: o.ink ?? INK, anchor: 'middle' })", "weight: 800, fill: o.ink ?? TINTE.INK, anchor: 'middle' })");
  // Von Hand geschrieben wird nur auf Papier.
  muss('fill="${o.fill ?? INK}"${o.anchor', 'fill="${o.fill ?? TINTE.INK}"${o.anchor');
  muss('height="${M.H - L.oben}" fill="#fff"/>', 'height="${M.H - L.oben}" fill="${GRUND}"/>');
  // Schrift: kräftiger und grösser, wo sie führt (Titel, Kopf, Zahl). Die kleine Schrift einen Punkt grösser (Befund «kleine graue Schrift»).
  muss(
    "const ART = { rubrik: { weight: 650, ls: 1.3 }, klein: {}, text: {}, titel: { weight: 650, ls: -0.2 }, kopf: { weight: 650, ls: -0.4 }, zahl: { weight: 650, ls: -0.8 } };",
    "const ART = { rubrik: { weight: 800, ls: -0.1 }, klein: {}, text: {}, titel: { weight: 700, ls: -0.3 }, kopf: { weight: 800, ls: -0.7 }, zahl: { weight: 800, ls: -1.1 } };",
  );
  src += "\nMASS.schrift.klein = 15; MASS.zeile.klein = 20; MASS.schrift.titel = 18; MASS.zeile.titel = 23; MASS.schrift.kopf = 26; MASS.zeile.kopf = 31; MASS.schrift.zahl = 32; MASS.zeile.zahl = 37; MASS.gewicht.stark = 700; MASS.schrift.rubrik = 14; MASS.zeile.rubrik = 17;";
  // Junger, heutiger Look (Befund: «wirkt wie von einem 60-Jährigen»): Formen sind klar und geometrisch, nicht von Hand gezittert.
  // Punkte sind runde Kreise, Striche gleich dick, Bildkanten glatt. Die Linie des Tages (das Gelände) behält ihren Zug.
  muss("const rot = r() * Math.PI, ov = 1.05 + r() * 0.04; const k = 22; const pts = [];", "const rot = r() * Math.PI, ov = 1; const k = 40; const pts = [];");
  muss("const nz = smoothNoise(r, 0.045);", "const nz = smoothNoise(r, 0);");
  muss("taper: o.spitz ?? [false, false], taperLen: o.spitzLen ?? 12, wobble: o.wackel ?? M.hand.strich,", "taper: [false, false], taperLen: o.spitzLen ?? 12, wobble: 0,");
  muss("ek = o.ecke ?? M.hand.ecke;", "ek = 0;");
  muss("nz = smoothNoise(rr, o.amp ?? M.hand.schnitt);", "nz = smoothNoise(rr, 0);");
  // Zeichen auf einem Foto stehen in einem kleinen Glas-Kreis (abgedunkelt, feiner Rand), statt mit einem Schatten zu kleben.
  muss(
    "let s = o.rand ? lage(DUNKEL, w + 2 / k, 0.55) : '';",
    "let s = o.rand ? (o.c === WHITE ? '<circle cx=\"12\" cy=\"12\" r=\"17\" fill=\"#0B0C0E\" fill-opacity=\"0.36\"/><circle cx=\"12\" cy=\"12\" r=\"16.6\" fill=\"none\" stroke=\"#FFFFFF\" stroke-opacity=\"0.24\" stroke-width=\"' + (0.9 / k).toFixed(2) + '\"/>' : lage(DUNKEL, w + 2 / k, 0.55)) : '';",
  );
  src += "\nMASS.radius.bild = 16; MASS.radius.blatt = 28;";
  // Im Dunkeln leuchten die Punkte: Rot bist du, das warme Licht sind die anderen. Ein weicher Hof aus drei Kreisen, ohne Filter.
  src += `
const _punkt = dot;
dot = function (cx, cy, r, fill, seed) {
  const hof = DUNKEL_AN && r >= 4 && (fill === RED || fill === LICHT)
    ? [[2.6, 0.07], [1.9, 0.12], [1.4, 0.2]].map(([k, a]) => '<circle class="hof" cx="' + cx + '" cy="' + cy + '" r="' + (r * k).toFixed(1) + '" fill="' + fill + '" opacity="' + a + '"/>').join('')
    : '';
  return hof + _punkt(cx, cy, r, fill, seed);
};`;
  // Das Notizbuch heute statt alt (Befund Runde 7: «braunes Lederbuch wie von meinem Grosi»): ein glatter Einband in deinem Rot,
  // das Zeichen weiss darauf, ein schwarzes Band ohne Messing, innen helles, neutrales Papier ohne Büttenkorn.
  muss(
    "const LEDER = '#8F5B34', LEDER_TIEF = '#3A2110', MESSING = '#C8A866', MESSING_TIEF = '#7E622C', SCHNITT = '#EFE6D4';",
    "const LEDER = '#E8452B', LEDER_TIEF = '#7A1E10', MESSING = '#FFFFFF', MESSING_TIEF = '#C9CED3', SCHNITT = '#FFFFFF';",
  );
  muss("fill=\"${i % 2 ? SCHNITT : '#D6C9B0'}\"", "fill=\"${i % 2 ? SCHNITT : '#E3E4E8'}\"");
  muss(
    "function leder(d, o = {}) {",
    `function leder(d, o = {}) {
    const id = 'ld' + ++u;
    return \`<defs><linearGradient id="\${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".14"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".14"/></linearGradient><clipPath id="\${id}c"><path d="\${d}"/></clipPath></defs>\`
      + \`<path d="\${d}" fill="\${o.farbe ?? LEDER}"/><path d="\${d}" fill="url(#\${id})"/><g clip-path="url(#\${id}c)"><path d="\${d}" fill="none" stroke="#fff" stroke-opacity=".32" stroke-width="2" transform="translate(0 1.5)"/></g>\`;
  }
  function _lederAlt(d, o = {}) {`,
  );
  muss(
    '<g fill="#FFE2BC" opacity=".3" transform="translate(${f1(1.2 / s)} ${f1(1.3 / s)})">${p}</g><g fill="${LEDER_TIEF}" opacity="${o.a ?? 0.6}">${p}</g>',
    '<g fill="#FFFFFF" opacity="${o.a ?? 0.94}">${p}</g>',
  );
  muss("'perle')}\" fill=\"${MESSING}\"/>", "'perle')}\" fill=\"${RED}\"/>");
  muss('+ `<path d="${bd}" fill="${INK}"/>` + strecke(x0 + 5, by - 3.4, x1 - 5, by - 3.4, { w: 1, c: \'#6F87A0\'', '+ `<path d="${bd}" fill="#121316"/>` + strecke(x0 + 5, by - 3.4, x1 - 5, by - 3.4, { w: 1, c: \'#5A5E66\'');
  muss("+ messing(x0 + (x1 - x0) * 0.74, by + 24, 11);", ";");
  muss("PAPIER = '#F1EADD'", "PAPIER = '#F6F7F9'");
  muss(
    "function papier(w, h, o = {}) {",
    `function papier(w, h, o = {}) {
    return \`<rect width="\${w}" height="\${h}" fill="\${PAPIER}"/>\`;
  }
  function _papierAlt(w, h, o = {}) {`,
  );
  muss('fill="#BFB199" opacity="${0.7 - i * 0.25}"', 'fill="#C9CED3" opacity="${0.7 - i * 0.25}"');
  // Grau und Weich sind Teil des Themas: Wer AB.SOFT liest, bekommt die Farbe des jetzigen Modus.
  return src + "\nObject.defineProperty(AB, 'SOFT', { get: () => SOFT, enumerable: true });\nObject.defineProperty(AB, 'GRAU', { get: () => GRAU, enumerable: true });";
}

function zeichnung(): Plugin {
  const id = "virtual:zeichnung";
  const resolved = "\0" + id;
  const quelle = (f: string) => join(root, "entscheidungen/quelle", f);
  const teile = ["kit.js", "prinzip/a-mass.js", "prinzip/b-bilder.js"];
  return {
    name: "inscunter-zeichnung",
    resolveId: (source) => (source === id ? resolved : null),
    load(source) {
      if (source !== resolved) return null;
      for (const f of teile) this.addWatchFile(quelle(f));
      const kit = readFileSync(quelle("kit.js"), "utf8");
      // Aus dem Werkzeug des Hefts nur, was zeichnet: Pinsel, Punkt, Schrift, Gelände. Nicht der Seitenbau.
      const ende = kit.indexOf("const TEILE =");
      const g0 = kit.indexOf("const GELAENDE =");
      const g1 = kit.indexOf("/** Die drei nächsten Abenteuer");
      if (ende < 0 || g0 < 0 || g1 < 0) throw new Error("kit.js hat sich geändert: Marken für den Ausschnitt fehlen.");
      const bild = 'href="bilder/${name}.jpg"';
      if (!kit.includes(bild)) throw new Error("kit.js hat sich geändert: img() sieht anders aus.");
      const src = [
        kit.slice(0, ende).replace(bild, 'href="${bildUrl(name)}"'),
        kit.slice(g0, g1),
        "const SCREENS = {};",
        readFileSync(quelle("prinzip/a-mass.js"), "utf8"),
        readFileSync(quelle("prinzip/b-bilder.js"), "utf8"),
      ]
        .join("\n")
        .replace(/window\.BRAND/g, "BRAND");
      // Abweichung der App: Das Heft misst jede Linie neu (getPointAtLength). In der App kommen dieselben Linien
      // bei jedem Zeichnen wieder; gemessen wird jede nur einmal. Ein Test aus Erfahrung (Rückmeldung «es laggt»):
      // Beim Wechsel der Orte ging über eine Sekunde allein ins Messen.
      const marke = "function sample(d, step = 2) {";
      if (!src.includes(marke)) throw new Error("kit.js hat sich geändert: sample() sieht anders aus.");
      const gemerkt = src.replace(
        marke,
        `const _gemessen = new Map();
function sample(d, step = 2) {
  const k = step + "|" + d;
  let p = _gemessen.get(k);
  if (!p) {
    if (_gemessen.size > 6000) _gemessen.clear();
    p = _sampleNeu(d, step);
    _gemessen.set(k, p);
  }
  return p.slice();
}
function _sampleNeu(d, step = 2) {`,
      );
      return `import * as BRAND from ${JSON.stringify(join(root, "src/ui/brand.ts"))};
let bildUrl = (name) => "media/" + name + ".jpg";
export function setBildUrl(f) { bildUrl = f; }
${thema(gemerkt)}
export { MASS, AB, SCREENS, GELAENDE, INK, INK2, INK3, RED, HAIR, WHITE, NIGHT, GRUND, FLAECHE, LICHT, TINTE, setThema, istDunkel, rng, hash, f1, sample, smoothNoise, brush, blob, dot, txt, esc, stroke, ridge, formKeys, yAt, shade };
`;

    },
  };
}

/**
 * Vorschau für geteilte Links (WhatsApp, Signal, Mail). Diese Dienste brauchen eine volle Adresse fürs Bild,
 * darum nur, wenn VITE_SITE_URL gesetzt ist (Pages-Build). Lokal bleibt die Seite ohne.
 */
function vorschau(): Plugin {
  return {
    name: "inscunter-vorschau",
    transformIndexHtml(html) {
      const basis = process.env.VITE_SITE_URL?.trim();
      if (!basis || !/^https:\/\/[^\s"<>]+\/$/.test(basis)) return html;
      const tags = [
        ["og:type", "website"],
        ["og:site_name", "inscunter"],
        ["og:title", "inscunter"],
        ["og:description", "Zeigen, was du machst, und Leute für das Nächste finden."],
        ["og:url", basis],
        ["og:image", `${basis}vorschau.png`],
        ["og:image:width", "1200"],
        ["og:image:height", "630"],
        ["og:image:alt", "Das Zeichen von inscunter: ein Mensch lehnt sich an einen Berg."],
      ].map(([k, v]) => `<meta property="${k}" content="${v}" />`);
      tags.push(`<meta name="twitter:card" content="summary_large_image" />`);
      return html.replace("</title>", `</title>\n    ${tags.join("\n    ")}`);
    },
  };
}

/**
 * Startbild: Solange Schriften, Speicher und beim ersten Mal der Server laden, malt sich das Zeichen selbst.
 * Der Grat zieht sich in 0,6 s (wie das Buch: selten), der Begleiter folgt, dann steht der Punkt da und atmet.
 * Ohne Skript, damit es schon beim ersten Bild steht. main.tsx nimmt es weg, sobald die App steht.
 * Läuft eine Bewegung nicht, zeigt das Zeichen sich ganz: Der Ruhezustand jedes Teils ist «fertig».
 */
function startbild(): Plugin {
  return {
    name: "inscunter-startbild",
    transformIndexHtml(html) {
      const brand = readFileSync(join(root, "src/ui/brand.ts"), "utf8");
      const logo = brand.slice(0, brand.indexOf("export const SCHRIFTZUG"));
      const teil = (name: string) => {
        const m = logo.match(new RegExp(`${name}: "([^"]+)"`));
        if (!m) throw new Error(`brand.ts: ${name} fehlt`);
        return m[1];
      };
      // Mittellinie des Grats (aus seiner Kontur gerechnet) und des Begleiters: An ihr entlang deckt der Pinsel auf.
      const mitte = "M5.2 107.4L21.4 96L35.8 87.2L47.7 78.5L57.6 69.4L66.2 60L73.8 50L81.9 38.4L88.9 27.7L97.4 15.1L107.5 5L119.2 15.4L130.2 30L140.6 45.1L150.1 60.8L158.6 76.9L166.4 93.5L171.6 105.6";
      const svg =
        `<svg viewBox="0 0 176 110" aria-hidden="true"><defs>` +
        `<mask id="s-mg" maskUnits="userSpaceOnUse" x="-20" y="-20" width="216" height="150"><path class="s-zug" d="${mitte}" pathLength="1"/></mask>` +
        `<mask id="s-mb" maskUnits="userSpaceOnUse" x="-20" y="-20" width="216" height="150"><path class="s-zug s-zug2" d="M115.7 26L127.9 85" pathLength="1"/></mask>` +
        `</defs><path d="${teil("grat")}" fill="#fff" mask="url(#s-mg)"/><path d="${teil("begleiter")}" fill="#fff" mask="url(#s-mb)"/>` +
        `<path class="s-punkt" d="${teil("punkt")}" fill="#E2553F"/></svg>`;
      const css =
        `#start{position:fixed;inset:0;z-index:100;background:#0B1826;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:30px;transition:opacity .2s linear;font:400 15px/1.4 Inter,system-ui,sans-serif;color:rgba(255,255,255,.74)}` +
        `#start.weg{opacity:0;pointer-events:none}#start svg{width:132px;height:auto;overflow:visible;margin-top:-40px}#start p{margin:0;text-align:center}` +
        `.s-zug{fill:none;stroke:#fff;stroke-width:20;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:0;animation:s-zieh .6s cubic-bezier(.45,0,.2,1) both}` +
        `.s-zug2{stroke-width:14;animation-duration:.3s;animation-delay:.45s}` +
        `.s-punkt{transform-box:fill-box;transform-origin:center;animation:s-da .1s linear .6s both,s-atem 1.8s ease-in-out .9s infinite alternate}` +
        `.s-wort{animation:s-da .2s linear 1.4s both}.s-lang{min-height:44px;animation:s-da .2s linear 8s both}` +
        `.s-lang button{font:inherit;color:#fff;background:none;border:0;padding:12px 8px;text-decoration:underline;text-underline-offset:3px}` +
        `@keyframes s-zieh{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}@keyframes s-da{from{opacity:0}to{opacity:1}}@keyframes s-atem{to{transform:translate(1.2px,-2.4px)}}` +
        `@media (prefers-reduced-motion:reduce){.s-zug{animation:none}.s-punkt{animation:s-da .2s linear both}}`;
      const teile =
        `<style>${css}</style>\n    <div id="start" role="status" aria-label="inscunter lädt">${svg}` +
        `<p class="s-wort">Einen Moment …</p><p class="s-lang">Dauert länger als sonst. <button type="button" onclick="location.reload()">Neu laden</button></p></div>`;
      return html.replace("<body>", `<body>\n    ${teile}`);
    },
  };
}

// Ein einziges Skript und ein einziges Stylesheet mit festen Namen:
// so lässt sich derselbe Build als eigenständige Seite und als Artifact ausliefern.
export default defineConfig({
  base: "./",
  plugins: [zeichnung(), vorschau(), startbild(), react()],
  build: {
    outDir: "dist",
    assetsInlineLimit: 0,
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        entryFileNames: "app.js",
        assetFileNames: "[name][extname]",
        format: "iife", codeSplitting: false,
      },
    },
  },
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});
