// Draws a short pretend film of a slalom run (water, gates, a boat) and writes
// it as MJPEG. Chrome can play such a file as its camera, so the screenshots of
// the app show something like a river instead of a test pattern.
// Usage: node e2e/make-clip.mjs <file.mjpeg> [seconds] [boat colour]
import { createRequire } from "node:module";
import { createWriteStream } from "node:fs";

const { chromium } = createRequire(import.meta.url)("playwright");
const file = process.argv[2] ?? "e2e/out/river.mjpeg";
const seconds = Number(process.argv[3] ?? 10);
const hull = process.argv[4] ?? "#e8452c";
const W = 1280;
const H = 720;
const FPS = 30;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.setContent(`<canvas id="c" width="${W}" height="${H}"></canvas>`);
await page.evaluate(
  ({ W, H, hull }) => {
    const ctx = document.getElementById("c").getContext("2d");
    // fixed pseudo-random numbers, so the water looks the same on every run
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const streaks = Array.from({ length: 220 }, () => ({ x: rnd() * W, y: 250 + rnd() * 430, len: 30 + rnd() * 140, v: 120 + rnd() * 260, a: 0.08 + rnd() * 0.3 }));
    const rocks = [
      [300, 560, 70],
      [820, 610, 90],
      [1080, 420, 50],
    ];
    const gates = [
      { x: 230, y: 330, n: 1, c: "#00803c" },
      { x: 520, y: 470, n: 2, c: "#00803c" },
      { x: 790, y: 350, n: 3, c: "#d4001a" },
      { x: 1050, y: 500, n: 4, c: "#00803c" },
    ];
    const pole = (x, top, c) => {
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 === 0 ? c : "#f4f4f4";
        ctx.fillRect(x - 5, top + i * 26, 10, 26);
      }
    };
    window.draw = (t, T) => {
      // far bank, then the water
      const bank = ctx.createLinearGradient(0, 0, 0, 240);
      bank.addColorStop(0, "#2e4a2b");
      bank.addColorStop(1, "#1d3320");
      ctx.fillStyle = bank;
      ctx.fillRect(0, 0, W, 240);
      const water = ctx.createLinearGradient(0, 230, 0, H);
      water.addColorStop(0, "#5f8f88");
      water.addColorStop(1, "#2c5f5b");
      ctx.fillStyle = water;
      ctx.fillRect(0, 230, W, H - 230);
      ctx.fillStyle = "#8a8f86";
      ctx.fillRect(0, 226, W, 10);
      for (const s of streaks) {
        const x = (((s.x - s.v * t) % (W + 200)) + W + 200) % (W + 200) - 100;
        ctx.strokeStyle = `rgba(255,255,255,${s.a})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, s.y);
        ctx.quadraticCurveTo(x + s.len / 2, s.y - 6 + 12 * Math.sin(t * 3 + s.y), x + s.len, s.y);
        ctx.stroke();
      }
      for (const [x, y, r] of rocks) {
        ctx.fillStyle = "#4a4f4c";
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.75)";
        ctx.beginPath();
        ctx.ellipse(x - r * 0.9, y + 8, r * 0.5, 9 + 3 * Math.sin(t * 9 + x), 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // gates: a wire, a board with the number, two poles hanging down to the water
      ctx.strokeStyle = "rgba(20,20,20,.7)";
      ctx.lineWidth = 2;
      for (const g of gates) {
        const top = g.y - 150;
        ctx.beginPath();
        ctx.moveTo(g.x - 90, top - 18);
        ctx.lineTo(g.x + 90, top - 18);
        ctx.stroke();
        pole(g.x - 42, top, g.c);
        pole(g.x + 42, top, g.c);
        ctx.fillStyle = "#ffd400";
        ctx.fillRect(g.x - 18, top - 44, 36, 34);
        ctx.fillStyle = "#111";
        ctx.font = "bold 28px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(String(g.n), g.x, top - 18);
      }
      // the boat follows the gates from left to right, once per loop
      const p = (t % T) / T;
      const bx = -120 + p * (W + 240);
      let by = 420;
      const xs = [-200, ...gates.map((g) => g.x), W + 200];
      const ys = [400, ...gates.map((g) => g.y + 18), 430];
      for (let i = 0; i < xs.length - 1; i++) {
        if (bx >= xs[i] && bx <= xs[i + 1]) {
          const k = (bx - xs[i]) / (xs[i + 1] - xs[i]);
          const e = k * k * (3 - 2 * k);
          by = ys[i] + (ys[i + 1] - ys[i]) * e;
        }
      }
      const bob = 4 * Math.sin(t * 7);
      ctx.save();
      ctx.translate(bx, by + bob);
      ctx.rotate(0.06 * Math.sin(t * 5));
      ctx.fillStyle = "rgba(255,255,255,.8)";
      ctx.beginPath();
      ctx.ellipse(-70, 14, 44, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hull;
      ctx.beginPath();
      ctx.ellipse(0, 6, 84, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#16324f";
      ctx.fillRect(-12, -34, 24, 38);
      ctx.fillStyle = "#f2d32b";
      ctx.beginPath();
      ctx.arc(0, -46, 13, 0, Math.PI * 2);
      ctx.fill();
      const swing = Math.sin(t * 8);
      ctx.strokeStyle = "#111";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-46 * swing, -30 - 34 * Math.abs(swing) + 30);
      ctx.lineTo(46 * swing, -30 + 34 * Math.abs(swing) - 6);
      ctx.stroke();
      ctx.restore();
    };
  },
  { W, H, hull },
);

const out = createWriteStream(file);
const frames = Math.round(seconds * FPS);
for (let i = 0; i < frames; i++) {
  const b64 = await page.evaluate(
    ({ t, T }) => {
      window.draw(t, T);
      return document.getElementById("c").toDataURL("image/jpeg", 0.82).split(",")[1];
    },
    { t: i / FPS, T: seconds },
  );
  out.write(Buffer.from(b64, "base64"));
}
await new Promise((r) => out.end(r));
await browser.close();
console.log(`wrote ${file} (${frames} frames)`);
