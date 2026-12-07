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
        .replace(/window\.BRAND/g, "BRAND");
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

// Ein einziges Skript und ein einziges Stylesheet mit festen Namen:
// so lässt sich derselbe Build als eigenständige Seite und als Artifact ausliefern.
export default defineConfig({
  base: "./",
  plugins: [zeichnung(), vorschau(), react()],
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
