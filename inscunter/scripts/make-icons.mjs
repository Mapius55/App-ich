// Zeichnet die App-Icons aus dem Zeichen (src/ui/brand.ts): weisses Zeichen mit rotem Punkt auf Nachtblau.
// Aufruf: node scripts/make-icons.mjs  →  public/icon-*.png

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const brand = readFileSync(join(root, "src/ui/brand.ts"), "utf8");
const teil = (name) => {
  const m = brand.match(new RegExp(`${name}: "([^"]+)"`));
  if (!m) throw new Error(`brand.ts: ${name} fehlt`);
  return m[1];
};
const B = { w: 176, h: 110, grat: teil("grat"), begleiter: teil("begleiter"), punkt: teil("punkt") };
const NIGHT = "#0B1826", WHITE = "#FFFFFF", RED = "#E2553F";

/** @param anteil wie breit das Zeichen im Quadrat steht. Für «maskable» bleibt es in der sicheren Mitte. */
const svg = (px, anteil) => {
  const w = px * anteil, s = w / B.w, x = (px - w) / 2, y = (px - B.h * s) / 2 - px * 0.01;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${px} ${px}"><rect width="${px}" height="${px}" fill="${NIGHT}"/><g transform="translate(${x} ${y}) scale(${s})"><path d="${B.grat}" fill="${WHITE}"/><path d="${B.begleiter}" fill="${WHITE}"/><path d="${B.punkt}" fill="${RED}"/></g></svg>`;
};

const SORTEN = [
  ["icon-192.png", 192, 0.6],
  ["icon-512.png", 512, 0.6],
  ["icon-maske-512.png", 512, 0.46],
  ["icon-180.png", 180, 0.6],
];

const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch();
for (const [name, px, anteil] of SORTEN) {
  const page = await browser.newPage({ viewport: { width: px, height: px }, deviceScaleFactor: 1 });
  await page.setContent(`<style>html,body{margin:0}svg{display:block}</style>${svg(px, anteil)}`);
  await page.screenshot({ path: join(root, "public", name), clip: { x: 0, y: 0, width: px, height: px } });
  await page.close();
  console.log(name);
}
await browser.close();
