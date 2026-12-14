// Drives the app in a real browser with a pretend camera: film a run, tap
// start, a split, penalties and finish, then check the result in the list and the film view.
// Usage: node e2e/smoke.mjs [url] [output folder]
import { createRequire } from "node:module";
// Playwright is installed globally on the build machine, outside this project
const { chromium } = createRequire(import.meta.url)("playwright");
import { mkdirSync } from "node:fs";

const url = process.argv[2] ?? "http://localhost:5199/";
const out = process.argv[3] ?? "e2e/out";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"],
});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, permissions: ["camera", "microphone"] });
const page = await ctx.newPage();
page.setDefaultTimeout(8000);
const problems = [];
page.on("console", (m) => m.type() === "error" && problems.push(`console: ${m.text()}`));
page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));

const shot = (name) => page.screenshot({ path: `${out}/${name}.png` });
const step = async (name, fn) => {
  try {
    await fn();
    console.log(`ok   ${name}`);
  } catch (e) {
    console.log(`FAIL ${name}: ${e.message.split("\n")[0]}`);
    problems.push(`${name}: ${e.message.split("\n")[0]}`);
    await shot(`fail-${name.replace(/\W+/g, "-")}`);
  }
};

await page.goto(url);
await step("empty list", async () => {
  await page.getByRole("heading", { name: "Noch kein Lauf" }).waitFor({ timeout: 8000 });
  await shot("01-leer");
});

async function film({ name, splitAfter, penalties, finishAfter }) {
  await page.getByRole("button", { name: "Filmen", exact: true }).click();
  await page.getByRole("button", { name: /Aufnahme/ }).waitFor();
  await page.waitForFunction(() => document.querySelector(".rec-video")?.videoWidth > 0);
  if (name) {
    await page.getByRole("button", { name: /Wer fährt/ }).click();
    await page.getByLabel("Name").fill(name);
    await page.getByRole("button", { name: "OK" }).click();
  }
  await page.getByRole("button", { name: /Aufnahme/ }).click();
  await page.getByRole("button", { name: "Start" }).waitFor();
  await page.waitForTimeout(700);
  await page.getByRole("button", { name: "Start" }).dispatchEvent("pointerdown");
  await page.waitForTimeout(splitAfter);
  await page.getByRole("button", { name: "Zwischenzeit" }).dispatchEvent("pointerdown");
  for (const p of penalties) {
    await page.waitForTimeout(250);
    await page.getByRole("button", { name: p === 2 ? /\+2/ : /\+50/ }).first().dispatchEvent("pointerdown");
  }
  await page.waitForTimeout(finishAfter);
  await page.getByRole("button", { name: "Ziel" }).dispatchEvent("pointerdown");
}

await step("film a run with split, +2, +50 and undo", async () => {
  await film({ name: "Marius", splitAfter: 900, penalties: [2, 50], finishAfter: 900 });
  await shot("02-nach-ziel");
  // take the finish and the +50 back, then finish again
  await page.getByRole("button", { name: /zurück/i }).click();
  await page.getByRole("button", { name: /zurück/i }).click();
  await page.waitForTimeout(300);
  await shot("03-laufend");
  await page.getByRole("button", { name: "Ziel" }).dispatchEvent("pointerdown");
  await page.getByRole("button", { name: "Speichern" }).click();
  await page.getByText("Gespeichert").waitFor({ timeout: 8000 });
  await shot("04-gespeichert");
});

await step("second run, clean", async () => {
  await page.getByRole("button", { name: "Schliessen" }).click();
  await film({ name: "Lena", splitAfter: 700, penalties: [], finishAfter: 600 });
  await page.getByRole("button", { name: "Speichern" }).click();
  await page.getByText("Gespeichert").waitFor({ timeout: 8000 });
  await page.getByRole("button", { name: "Schliessen" }).click();
});

await step("list shows both runs with totals", async () => {
  await page.locator(".run").nth(1).waitFor();
  const rows = await page.locator(".run").count();
  if (rows !== 2) throw new Error(`expected 2 rows, got ${rows}`);
  const first = await page.locator(".run").nth(1).innerText();
  if (!/MARIUS/i.test(first) || !/\+2/.test(first)) throw new Error(`row text: ${first}`);
  await shot("05-liste");
});

await step("review: play, seek, add and delete a mark", async () => {
  await page.locator(".run").nth(1).click();
  await page.locator(".film video").waitFor();
  await page.waitForFunction(() => document.querySelector(".film video")?.readyState >= 2, null, { timeout: 8000 });
  const before = await page.locator(".moment").count();
  await page.getByRole("button", { name: "Abspielen" }).click();
  await page.waitForTimeout(1200);
  await page.getByRole("button", { name: "Pause" }).click();
  const t = await page.evaluate(() => document.querySelector(".film video").currentTime);
  if (!(t > 0.5)) throw new Error(`video did not play, t=${t}`);
  await page.getByRole("button", { name: "+50", exact: true }).click();
  const added = await page.locator(".moment").count();
  if (added !== before + 1) throw new Error(`mark not added (${before} -> ${added})`);
  await shot("06-lauf");
  await page.getByRole("button", { name: "Tor ausgelassen löschen" }).click();
  const after = await page.locator(".moment").count();
  if (after !== before) throw new Error(`mark not deleted (${added} -> ${after})`);
  await page.getByRole("button", { name: "Ein Bild vor" }).click();
  await page.getByRole("button", { name: "Zurück", exact: true }).click();
});

await step("compare two runs", async () => {
  await page.getByRole("button", { name: /Vergleichen/ }).click();
  await page.locator(".run").nth(0).click();
  await page.locator(".run").nth(1).click();
  await page.getByRole("button", { name: /Vergleich öffnen/ }).click();
  await page.locator(".cmp-film video").nth(1).waitFor();
  await page.waitForFunction(() => [...document.querySelectorAll(".cmp-film video")].every((v) => v.readyState >= 2), null, { timeout: 8000 });
  await page.getByRole("button", { name: "Abspielen" }).click();
  await page.waitForTimeout(1500);
  const times = await page.evaluate(() => [...document.querySelectorAll(".cmp-film video")].map((v) => v.currentTime));
  await page.getByRole("button", { name: "Pause" }).click();
  if (!times.every((x) => x > 0.3)) throw new Error(`films did not both play: ${times}`);
  await shot("07-vergleich");
  await page.getByRole("button", { name: /Anordnung/ }).click();
  await shot("08-vergleich-nebeneinander");
  await page.getByRole("button", { name: /Anordnung/ }).click();
  await shot("09-vergleich-ueberlagert");
  await page.getByRole("button", { name: "Zurück", exact: true }).click();
});

await step("runs survive a reload", async () => {
  await page.reload();
  await page.locator(".run").nth(1).waitFor({ timeout: 8000 });
});

await step("delete a run", async () => {
  await page.locator(".run").nth(0).click();
  await page.getByRole("button", { name: /Lauf löschen/ }).click();
  await page.getByRole("button", { name: "Löschen", exact: true }).click();
  await page.locator(".run").first().waitFor();
  const rows = await page.locator(".run").count();
  if (rows !== 1) throw new Error(`expected 1 row after delete, got ${rows}`);
});

await browser.close();
if (problems.length) {
  console.log("\nProblems:\n" + problems.join("\n"));
  process.exit(1);
}
console.log("\nAll steps passed.");
