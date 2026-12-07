// Baut aus `dist/` die Seite für ein claude.ai-Artifact: ein HTML-Fragment
// mit eingebettetem CSS, daneben `app.js` und die Medien als eigene Dateien.
// Aufruf: npm run artifact

import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const out = join(root, "artifact");

if (!existsSync(join(dist, "app.js"))) {
  console.error("dist/app.js fehlt. Zuerst `npm run build` ausführen.");
  process.exit(1);
}

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "media"), { recursive: true });

const css = readdirSync(dist)
  .filter((f) => f.endsWith(".css"))
  .map((f) => readFileSync(join(dist, f), "utf8"))
  .join("\n");

// Nur Medien mitnehmen, die die App wirklich zeigt.
const credits = JSON.parse(readFileSync(join(root, "src/data/media-credits.json"), "utf8"));
const wanted = new Set();
for (const c of credits) {
  wanted.add(c.file);
  if (c.poster) wanted.add(c.poster);
}
// Die freien Alltagsbilder beim Einladen (frei("b098", …)) kommen aus den Beispielbildern.
for (const m of readFileSync(join(root, "src/ui/screens/Einladen.tsx"), "utf8").matchAll(/frei\("(b\d{3})"/g)) wanted.add(`${m[1]}.jpg`);

const files = { "app.js": "app.js" };
let bytes = 0;
for (const name of [...wanted].sort()) {
  const from = join(dist, "media", name);
  if (!existsSync(from)) {
    console.warn(`Fehlt: media/${name}`);
    continue;
  }
  copyFileSync(from, join(out, "media", name));
  files[`media/${name}`] = `media/${name}`;
  bytes += statSync(from).size;
}
// Die Lieder gehören zur App.
mkdirSync(join(out, "lied"), { recursive: true });
for (const name of readdirSync(join(dist, "lied")).filter((f) => f.endsWith(".mp3")).sort()) {
  copyFileSync(join(dist, "lied", name), join(out, "lied", name));
  files[`lied/${name}`] = `lied/${name}`;
  bytes += statSync(join(dist, "lied", name)).size;
}
copyFileSync(join(dist, "app.js"), join(out, "app.js"));
bytes += statSync(join(dist, "app.js")).size;

const page = `<title>inscunter</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..800&family=Nothing+You+Could+Do&display=swap">
<style>
${css}
</style>
<div id="root"></div>
<script src="app.js"></script>
`;

writeFileSync(join(out, "inscunter.html"), page);
writeFileSync(join(out, "files.json"), JSON.stringify(files, null, 2));
console.log(`artifact/inscunter.html (${(page.length / 1024).toFixed(0)} KB), ${Object.keys(files).length} Dateien, ${(bytes / 1048576).toFixed(1)} MB`);
