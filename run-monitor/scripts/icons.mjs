// Draws the app icon and renders the PNG sizes the phone needs.
// The icon is a slalom gate: a pole to each side (green and white for a
// downstream gate, red and white for an upstream one) and the yellow number
// board between them, carrying "RM" instead of a gate number.
// Usage: node scripts/icons.mjs   (needs Playwright, installed globally on the build machine)
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";

const INK = "#0c0f0e";
const BOARD = "#ffd400";
const GREEN = "#00803c";
const RED = "#d4001a";

// "R" and "M" of Barlow Condensed Bold (SIL Open Font License), as outlines, 1000 units per em
const R = "M306 10 229 286Q227 290 224 290H190Q185 290 185 285V12Q185 7 181.5 3.5Q178 0 173 0H56Q51 0 47.5 3.5Q44 7 44 12V688Q44 693 47.5 696.5Q51 700 56 700H258Q313 700 356.0 673.5Q399 647 422.5 599.0Q446 551 446 489Q446 430 423.5 385.0Q401 340 361 315Q359 314 358.0 312.5Q357 311 358 309L450 14L451 10Q451 0 440 0H320Q309 0 306 10ZM185 574V403Q185 398 190 398H235Q266 398 285.5 422.5Q305 447 305 488Q305 530 285.5 554.5Q266 579 235 579H190Q185 579 185 574Z";
const M = "M379 700H495Q500 700 503.5 696.5Q507 693 507 688V12Q507 7 503.5 3.5Q500 0 495 0H378Q373 0 369.5 3.5Q366 7 366 12V461Q366 465 364.0 465.0Q362 465 360 462L282 324Q277 316 274 316Q271 316 266 324L188 462Q186 465 184.0 465.0Q182 465 182 461V12Q182 7 178.5 3.5Q175 0 170 0H53Q48 0 44.5 3.5Q41 7 41 12V688Q41 693 44.5 696.5Q48 700 53 700H168Q178 700 183 692L272 533Q275 529 278 533L364 692Q368 700 379 700Z";

function pole(x, colour) {
  // five rings, the lowest one white, as the rules of the sport have it
  const ring = 80;
  const top = 56;
  let out = "";
  for (let i = 0; i < 5; i++) out += `<rect x="${x}" y="${top + i * ring}" width="48" height="${ring}" fill="${i % 2 === 0 ? "#fff" : colour}"/>`;
  return out;
}

function gate() {
  const s = 0.2; // letter scale: cap height 140 px
  const lettersWidth = (471 + 548 - 44 - 41) * s;
  const x0 = 256 - lettersWidth / 2 - 44 * s;
  const base = 256 + 70;
  return `
  ${pole(60, GREEN)}
  ${pole(404, RED)}
  <rect x="142" y="142" width="228" height="228" rx="10" fill="${BOARD}"/>
  <g fill="${INK}">
    <path transform="translate(${x0} ${base}) scale(${s} ${-s})" d="${R}"/>
    <path transform="translate(${x0 + 471 * s} ${base}) scale(${s} ${-s})" d="${M}"/>
  </g>`;
}

const svg = (inner) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><rect width="512" height="512" fill="${INK}"/>${inner}</svg>\n`;

const icon = svg(gate());
// the same gate, smaller, so a round mask never cuts the poles
const maskable = svg(`<g transform="translate(256 256) scale(0.7) translate(-256 -256)">${gate()}</g>`);

writeFileSync("public/icon.svg", icon);

const { chromium } = createRequire(import.meta.url)("playwright");
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [file, source, size] of [
  ["icon-512.png", icon, 512],
  ["icon-192.png", icon, 192],
  ["apple-touch-icon.png", icon, 180],
  ["icon-maskable-512.png", maskable, 512],
]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${source}`);
  await page.screenshot({ path: `public/${file}`, clip: { x: 0, y: 0, width: size, height: size } });
  console.log("wrote", file);
}
await browser.close();
