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
        .replace(/window\.BRAND/g, "BRAND")
        // Nur in der App, nicht in den Heften: Die kleine graue Schrift ist einen Punkt grösser und dunkler
        // (Befund aus dem simulierten Test: «kleine graue Schrift»). Kontrast auf Weiss rund 6:1 statt 5:1.
        .replace("INK3 = '#5D7186'", "INK3 = '#4E6378'") + "\nMASS.schrift.klein = 14; MASS.zeile.klein = 19;";
      return `import * as BRAND from ${JSON.stringify(join(root, "src/ui/brand.ts"))};
let bildUrl = (name) => "media/" + name + ".jpg";
export function setBildUrl(f) { bildUrl = f; }
${src}
export { MASS, AB, SCREENS, GELAENDE, INK, INK2, INK3, RED, HAIR, WHITE, NIGHT, rng, hash, f1, sample, smoothNoise, brush, blob, dot, txt, esc, stroke, ridge, formKeys, yAt, shade };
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
