// Builds Kehrwasser as ONE self-contained HTML file (no service worker), e.g. to share or to publish as an artifact.
//   node scripts/dehnen/single-file.mjs [out.html]     (default: dist-single/kehrwasser.html)
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const out = resolve(process.argv[2] ?? join(root, "dist-single/kehrwasser.html"));
const tmp = join(root, "dist-single/build");
execSync(`npx vite build -c vite.dehnen.config.ts --base ./ --outDir ${tmp} --emptyOutDir`, {
  cwd: root,
  stdio: "inherit",
  env: { ...process.env, VITE_KEHRWASSER_SINGLE: "1", KEHRWASSER_NO_PWA: "1" },
});
let html = readFileSync(join(tmp, "index.html"), "utf8");
// styles and scripts inline
html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_, f) => `<style>${readFileSync(join(tmp, f), "utf8")}</style>`);
html = html.replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g, (_, f) => {
  const js = readFileSync(join(tmp, f), "utf8").replace(/<\/script/g, "<\\/script");
  return `<script type="module">${js}</script>`;
});
html = html.replace(/<link rel="modulepreload"[^>]*>/g, "").replace(/<link rel="manifest"[^>]*>/g, "");
// small pictures (icons) as data URIs
html = html.replace(/(href|src)="\.\/([^"]+\.(png|svg))"/g, (m, attr, f, ext) => {
  try {
    const data = readFileSync(join(tmp, f)).toString("base64");
    return `${attr}="data:image/${ext === "svg" ? "svg+xml" : "png"};base64,${data}"`;
  } catch {
    return m;
  }
});
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);
const left = readdirSync(join(tmp, "assets")).filter((f) => html.includes(f));
console.log(`${out}: ${(html.length / 1024 / 1024).toFixed(2)} MB${left.length ? `; still referenced (not inlined): ${left.join(", ")}` : ""}`);
