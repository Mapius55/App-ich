// Zeichnet die Icons mit dem Pinsel des Logos nach (Logo-Handbuch, Seite 7):
// schmal ansetzen, im Goldenen Schnitt am kräftigsten, am Gipfel dünner,
// noch einmal anschwellen, rund und schmaler auslaufen. Dazu ein leichtes
// Zittern der Hand, das bei jedem Icon anders, aber immer gleich ist.
// Aufruf: node scripts/make-icons.cjs  →  schreibt src/ui/icons.gen.ts
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const root = path.join(__dirname, '..');
const kit = fs.readFileSync(path.join(root, 'src/ui/kit.tsx'), 'utf8');
const block = kit.slice(kit.indexOf('const ICONS = {') + 'const ICONS = {'.length, kit.indexOf('} as const;'));
const entries = {};
let current = null;
for (const line of block.split('\n')) {
  const m = line.match(/^  ([a-z]+): ?(.*)$/);
  if (m) { current = m[1]; entries[current] = m[2] + '\n'; } else if (current) entries[current] += line + '\n';
}
for (const k of Object.keys(entries)) {
  entries[k] = entries[k].replace(/^\(\s*/, '').replace(/\),?\s*$/, '').replace(/,\s*$/, '').replace(/<>|<\/>/g, '').trim();
}

const PHI = (1 + Math.sqrt(5)) / 2;
// Breitenprofil des Grats (Seite 7): Stützstellen als φ-Stufen von w.
const PROFILE = [
  [0, 1 / PHI ** 2],
  [1 / PHI ** 3, 1],
  [0.55, 1 / PHI ** 1.5],
  [0.72, 1 / PHI ** 0.5],
  [1, 1 / PHI ** 2],
];
function profile(t) {
  for (let i = 0; i < PROFILE.length - 1; i++) {
    const [t0, w0] = PROFILE[i], [t1, w1] = PROFILE[i + 1];
    if (t <= t1) { const u = (t - t0) / (t1 - t0); const s = (1 - Math.cos(Math.PI * u)) / 2; return w0 + (w1 - w0) * s; }
  }
  return PROFILE[PROFILE.length - 1][1];
}
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function hash(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function smoothNoise(r, n) { // wenige weiche Wellen
  const a = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1], p = [r() * 6.28, r() * 6.28, r() * 6.28];
  return (t) => (a[0] * Math.sin(6.28 * t * 1 + p[0]) * 0.6 + a[1] * Math.sin(6.28 * t * 2 + p[1]) * 0.3 + a[2] * Math.sin(6.28 * t * 3.3 + p[2]) * 0.1) * n;
}
const W = 2.45; // volle Breite w im 24er-Raster
const f2 = (v) => (Math.round(v * 10) / 10).toString();

function stroke(pts, closed, r) {
  // pts: Mittellinie. Bei geschlossenen Formen überlappt das Ende den Anfang ein wenig.
  if (closed) {
    const n = pts.length; const extra = Math.max(2, Math.round(n * 0.07));
    pts = pts.concat(pts.slice(1, extra));
  }
  const n = pts.length;
  const lens = [0]; for (let i = 1; i < n; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = lens[n - 1] || 1;
  const wob = smoothNoise(r, 0.16), wid = smoothNoise(r, 0.1);
  const short = L < 3;
  const scale = short ? 0.95 : L < 7 ? 0.92 : 1;
  const left = [], right = [];
  const widths = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    const nx = -dy, ny = dx; const t = lens[i] / L;
    const off = short ? 0 : wob(t);
    // Kurze Striche (Plus, Minus, Pause) würden mit dem vollen Profil zur Spindel: flacher halten.
    const flat = Math.max(0, Math.min(1, (22 - L) / 10));
    const base = short ? 0.62 + 0.38 * Math.sin(Math.PI * t) : profile(t) * (1 - flat) + (0.74 + 0.16 * Math.sin(Math.PI * t)) * flat;
    const w = base * W * scale * (1 + wid(t));
    widths.push(w);
    const cx = pts[i][0] + nx * off, cy = pts[i][1] + ny * off;
    left.push([cx + nx * w / 2, cy + ny * w / 2]); right.push([cx - nx * w / 2, cy - ny * w / 2]);
    pts[i] = [cx, cy, dx, dy];
  }
  const cap = (p, dir, w) => { // runder Abschluss
    const out = []; const [cx, cy, dx, dy] = p; const sgn = dir; const steps = 6;
    const ang0 = Math.atan2(sgn * dx, -sgn * dy);
    for (let k = 1; k < steps; k++) { const a = ang0 - (Math.PI * k) / steps; out.push([cx + Math.cos(a) * w / 2, cy + Math.sin(a) * w / 2]); }
    return out;
  };
  const poly = [...left, ...cap(pts[n - 1], 1, widths[n - 1]), ...right.reverse(), ...cap(pts[0], -1, widths[0])];
  return 'M' + poly.map((p) => f2(p[0]) + ' ' + f2(p[1])).join('L') + 'Z';
}
function blob(cx, cy, rad, r) { // der gesetzte Punkt: leicht oval, wenige Prozent unregelmässig
  const rot = r() * Math.PI, ov = 1 + 0.06 + r() * 0.04; const k = 18; const pts = [];
  const nz = smoothNoise(r, 0.05);
  for (let i = 0; i < k; i++) {
    const a = (i / k) * Math.PI * 2; const rr = rad * (1 + nz(i / k));
    let x = Math.cos(a) * rr * ov, y = Math.sin(a) * rr / ov;
    pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  return 'M' + pts.map((p) => f2(p[0]) + ' ' + f2(p[1])).join('L') + 'Z';
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent('<svg id="s" viewBox="0 0 24 24" width="24" height="24"></svg>');
  const out = {};
  for (const [name, markup] of Object.entries(entries)) {
    const r = rng(hash(name));
    const shapes = await page.evaluate((markup) => {
      const s = document.getElementById('s');
      s.innerHTML = markup;
      const res = [];
      for (const el of s.children) {
        const tag = el.tagName.toLowerCase();
        const filled = el.getAttribute('fill') === 'currentColor';
        if (tag === 'circle' && filled) { res.push({ dot: [+el.getAttribute('cx'), +el.getAttribute('cy'), +el.getAttribute('r')] }); continue; }
        // Unterpfade einzeln abtasten
        const parts = [];
        if (tag === 'path') {
          const d = el.getAttribute('d');
          const subs = d.split(/(?=M)/).filter((x) => x.trim());
          let prefix = '';
          for (const sub of subs) parts.push(sub);
        } else parts.push(null);
        for (const sub of parts) {
          let g = el;
          if (sub !== null) { g = document.createElementNS('http://www.w3.org/2000/svg', 'path'); g.setAttribute('d', sub); s.appendChild(g); }
          const L = g.getTotalLength(); const n = Math.max(6, Math.ceil(L / 0.5));
          const pts = []; for (let i = 0; i <= n; i++) { const p = g.getPointAtLength((L * i) / n); pts.push([p.x, p.y]); }
          const closed = tag !== 'path' || /z\s*$/i.test(sub) || Math.hypot(pts[0][0] - pts[n][0], pts[0][1] - pts[n][1]) < 0.05;
          const area = tag === 'path' ? sub : null;
          res.push({ pts, closed, L, fillD: closed ? (tag === 'path' ? sub : null) : null, tag, attrs: tag !== 'path' ? Object.fromEntries([...el.attributes].map((a) => [a.name, a.value])) : null });
          if (sub !== null) g.remove();
        }
      }
      return res;
    }, markup);
    const strokes = [], fills = [];
    for (const sh of shapes) {
      if (sh.dot) { strokes.push(blob(sh.dot[0], sh.dot[1], sh.dot[2] * 1.12, r)); continue; }
      if (sh.L < 0.9) { const p = sh.pts[0]; strokes.push(blob(p[0], p[1] + 0.2, 1.3, r)); continue; }
      let pts = sh.pts.map((p) => [p[0], p[1]]);
      if (sh.closed) { // Start an eine zufällige Stelle legen, wie beim Ansetzen von Hand
        const k = Math.floor(r() * (pts.length - 1)); pts = pts.slice(k, -1).concat(pts.slice(0, k + 1));
      }
      strokes.push(stroke(pts, sh.closed, r));
      if (sh.closed) fills.push('M' + sh.pts.map((p) => f2(p[0]) + ' ' + f2(p[1])).join('L') + 'Z');
    }
    out[name] = { s: strokes.join(''), f: fills.join('') || undefined };
  }
  await browser.close();
  let ts = '// Erzeugt von scripts/make-icons.cjs. Nicht von Hand ändern.\n// Pinsel-Icons: s = Striche als Flächen, f = Innenfläche für gefüllte Icons.\n\n';
  ts += 'export const BRUSH_ICONS: Record<string, { s: string; f?: string }> = ' + JSON.stringify(out, null, 0).replace(/},"/g, '},\n  "').replace(/^{/, '{\n  ').replace(/}$/, ',\n}') + ';\n';
  fs.writeFileSync(path.join(root, 'src/ui/icons.gen.ts'), ts);
  console.log('icons:', Object.keys(out).length, 'bytes:', ts.length);
})();
