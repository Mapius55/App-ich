// Takes the screenshots of the app in use: two runs are filmed from pretend
// camera clips (see make-clip.mjs), with the taps set when the boat really
// passes the gates, then looked at, compared and shared in a group.
// Needs the development server with "?demo" (a cloud that lives in the tab).
// Usage: node e2e/screens.mjs <clip A> <clip B> [url] [output folder]
import { createRequire } from "node:module";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const [clipA, clipB] = process.argv.slice(2);
const url = process.argv[4] ?? "http://localhost:5199/";
const out = process.argv[5] ?? "e2e/out";
mkdirSync(out, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), "rm-profile-"));

const PORTRAIT = { width: 390, height: 844 };
const LANDSCAPE = { width: 844, height: 390 };
const problems = [];

async function open(clip, viewport) {
  const ctx = await chromium.launchPersistentContext(profile, {
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      `--use-file-for-fake-video-capture=${clip}`,
      "--autoplay-policy=no-user-gesture-required",
    ],
    viewport,
    deviceScaleFactor: 2,
    hasTouch: true,
    permissions: ["camera", "microphone"],
  });
  const page = ctx.pages()[0] ?? (await ctx.newPage());
  page.setDefaultTimeout(15000);
  page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text()}`));
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  return { ctx, page };
}

const shot = (page, name) => page.screenshot({ path: `${out}/${name}.png` });

/** Where the boat is in the camera picture, 0 (left) to 1 (right); null when it is out of sight. */
const boatX = (page, [r, g, b]) =>
  page.evaluate(
    ([r, g, b]) => {
      const v = document.querySelector(".rec-video");
      if (!v || !v.videoWidth) return null;
      const c = (window.__c ??= Object.assign(document.createElement("canvas"), { width: 160, height: 90 }));
      const ctx = c.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(v, 0, 0, 160, 90);
      const d = ctx.getImageData(0, 0, 160, 90).data;
      let sum = 0;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (Math.abs(d[i] - r) + Math.abs(d[i + 1] - g) + Math.abs(d[i + 2] - b) < 90) {
          sum += (i / 4) % 160;
          n++;
        }
      }
      return n > 12 ? sum / n / 160 : null;
    },
    [r, g, b],
  );

async function until(page, colour, test) {
  for (let i = 0; i < 800; i++) {
    const x = await boatX(page, colour);
    if (test(x)) return x;
    await page.waitForTimeout(25);
  }
  throw new Error("the boat never got there");
}

const tap = (page, name) => page.getByRole("button", { name }).first().dispatchEvent("pointerdown");

async function film(page, { who, colour, touchAt, shots = {} }) {
  await page.getByRole("button", { name: "Filmen", exact: true }).click();
  await page.waitForFunction(() => document.querySelector(".rec-video")?.videoWidth > 0);
  await page.getByRole("button", { name: /Wer fährt/ }).click();
  await page.getByLabel("Name").fill(who);
  await page.getByRole("button", { name: "OK" }).click();
  // wait for the boat to leave, then for it to come back in from the left
  await until(page, colour, (x) => x == null || x > 0.9);
  await until(page, colour, (x) => x != null && x < 0.1);
  await page.getByRole("button", { name: /Aufnahme/ }).click();
  await page.getByRole("button", { name: "Start" }).waitFor();
  if (shots.ready) await shot(page, shots.ready);
  await until(page, colour, (x) => x != null && x >= 0.18); // gate 1
  await tap(page, "Start");
  await until(page, colour, (x) => x != null && x >= 0.41); // gate 2
  await tap(page, "Zwischenzeit");
  if (touchAt) {
    await until(page, colour, (x) => x != null && x >= touchAt); // gate 3, touched
    await tap(page, /\+2/);
    await page.waitForTimeout(1300);
    if (shots.running) await shot(page, shots.running);
  } else if (shots.running) {
    await page.waitForTimeout(700);
    await shot(page, shots.running);
  }
  await until(page, colour, (x) => x != null && x >= 0.82); // gate 4
  await tap(page, "Ziel");
  await page.waitForTimeout(1300);
  if (shots.finished) await shot(page, shots.finished);
  await page.getByRole("button", { name: "Speichern" }).click();
  await page.getByText("Gespeichert").waitFor();
  await page.waitForTimeout(1200);
  if (shots.saved) await shot(page, shots.saved);
  await page.getByRole("button", { name: "Schliessen" }).click();
}

// ---- run A, filmed in landscape: red boat, touches gate 3
{
  const { ctx, page } = await open(clipA, LANDSCAPE);
  await page.goto(`${url}?demo`);
  await page.getByRole("heading", { name: "Noch kein Lauf" }).waitFor();
  await film(page, {
    who: "Marius",
    colour: [232, 69, 44],
    touchAt: 0.6,
    shots: { ready: "02-filmen-vor-start", running: "03-filmen-lauf", finished: "04-filmen-ziel", saved: "05-filmen-gespeichert" },
  });
  await ctx.close();
}

// ---- run B, filmed in portrait: blue boat, clean
{
  const { ctx, page } = await open(clipB, PORTRAIT);
  await page.goto(`${url}?demo`);
  await page.locator(".run").first().waitFor();
  await film(page, { who: "Lena", colour: [47, 111, 224], shots: { running: "06-filmen-hochformat" } });

  await page.locator(".run").nth(1).waitFor();
  await shot(page, "07-liste");

  // one run
  await page.locator(".run", { hasText: "Marius" }).click();
  await page.waitForFunction(() => document.querySelector(".film video")?.readyState >= 2);
  await page.getByRole("button", { name: /^3\.|^2\.|^1\./ }).first().click().catch(() => undefined);
  await page.locator(".moment-go").nth(2).click();
  await page.waitForTimeout(500);
  await shot(page, "08-lauf");
  await page.getByRole("button", { name: "Zurück", exact: true }).click();

  // two runs
  await page.getByRole("button", { name: /Vergleichen/ }).click();
  await page.locator(".run", { hasText: "Marius" }).click();
  await page.locator(".run", { hasText: "Lena" }).click();
  await shot(page, "09-vergleich-waehlen");
  await page.getByRole("button", { name: /Vergleich öffnen/ }).click();
  await page.waitForFunction(() => [...document.querySelectorAll(".cmp-film video")].length === 2 && [...document.querySelectorAll(".cmp-film video")].every((v) => v.readyState >= 2));
  await page.getByRole("button", { name: "Abspielen" }).click();
  await page.waitForTimeout(2600);
  await page.getByRole("button", { name: "Pause" }).click();
  await page.waitForTimeout(500);
  await shot(page, "10-vergleich-uebereinander");
  const drift = await page.evaluate(() => {
    const [a, b] = [...document.querySelectorAll(".cmp-film video")].map((v) => v.currentTime);
    return { a, b };
  });
  console.log("film positions when paused:", drift);
  await page.getByRole("button", { name: /Anordnung/ }).click();
  await page.getByRole("button", { name: /Anordnung/ }).click();
  await page.waitForTimeout(300);
  await shot(page, "11-vergleich-ueberlagert");
  await page.setViewportSize(LANDSCAPE);
  await page.getByRole("button", { name: /Anordnung/ }).click();
  await page.getByRole("button", { name: /Anordnung/ }).click();
  await page.waitForTimeout(400);
  await shot(page, "12-vergleich-quer");
  await page.setViewportSize(PORTRAIT);
  await page.getByRole("button", { name: "Zurück", exact: true }).click();

  // account and group
  await page.getByRole("button", { name: "Gruppe" }).click();
  await shot(page, "13-anmelden");
  await page.getByRole("tab", { name: "Neues Konto" }).click();
  await page.getByLabel("Dein Name").fill("Marius");
  await page.getByLabel("Benutzername").fill("marius");
  await page.getByLabel("Passwort").fill("wildwasser");
  await page.getByRole("button", { name: "Konto anlegen" }).click();
  await page.getByLabel("Mit Code beitreten").fill("demo26");
  await page.getByRole("button", { name: "Beitreten" }).click();
  await page.getByRole("heading", { name: "Kanu Club Demo" }).waitFor();
  await page.locator(".toast").waitFor();
  await page.locator(".toast").waitFor({ state: "detached" });
  await shot(page, "14-gruppe");
  await page.getByRole("button", { name: "Läufe" }).click();
  await page.locator(".run").nth(4).waitFor();
  await page.waitForTimeout(1500);
  await shot(page, "15-liste-mit-gruppe");
  await page.locator(".run", { hasText: "Marius" }).click();
  await page.waitForFunction(() => document.querySelector(".film video")?.readyState >= 2);
  await page.locator(".review-body").evaluate((el) => el.scrollTo(0, el.scrollHeight));
  await page.waitForTimeout(400);
  await shot(page, "16-lauf-cloud");
  await ctx.close();
}

if (problems.length) {
  console.log("Problems:\n" + problems.join("\n"));
  process.exit(1);
}
console.log("screenshots written to", out);
