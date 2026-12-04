// Zeichenwerkzeug für die Entscheidungs-Hefte.
// Derselbe Pinsel wie im Logo-Handbuch (Seite 7): schmal ansetzen, auf der
// gemeinsamen Strecke am kräftigsten, am Gipfel dünner, rund auslaufen.
// window.BRAND (Zeichen und Schriftzug) setzt scripts/make-pdf.cjs ein.

const PHI = (1 + Math.sqrt(5)) / 2;
const NS = 'http://www.w3.org/2000/svg';

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function hash(str) { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function smoothNoise(r, n) {
  const a = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1], p = [r() * 6.28, r() * 6.28, r() * 6.28];
  return (t) => (a[0] * Math.sin(6.28 * t * 1 + p[0]) * 0.6 + a[1] * Math.sin(6.28 * t * 2 + p[1]) * 0.3 + a[2] * Math.sin(6.28 * t * 3.3 + p[2]) * 0.1) * n;
}
const f1 = (v) => (Math.round(v * 10) / 10).toString();

let _probe;
function sample(d, step = 2) {
  if (!_probe) {
    const s = document.createElementNS(NS, 'svg');
    s.setAttribute('width', 0); s.setAttribute('height', 0); s.style.position = 'absolute';
    document.body.appendChild(s);
    _probe = document.createElementNS(NS, 'path'); s.appendChild(_probe);
  }
  _probe.setAttribute('d', d);
  const L = _probe.getTotalLength(); const n = Math.max(4, Math.ceil(L / step));
  const pts = [];
  for (let i = 0; i <= n; i++) { const p = _probe.getPointAtLength((L * i) / n); pts.push([p.x, p.y]); }
  return pts;
}
function smooth(pts, k) {
  if (!k) return pts;
  const n = pts.length; const out = [];
  for (let i = 0; i < n; i++) {
    const kk = Math.min(k, i, n - 1 - i); let x = 0, y = 0;
    for (let j = -kk; j <= kk; j++) { x += pts[i + j][0]; y += pts[i + j][1]; }
    out.push([x / (2 * kk + 1), y / (2 * kk + 1)]);
  }
  return out;
}

// Breitenprofil des Grats (Handbuch Seite 7), Stützstellen als φ-Stufen von w.
const GRAT = [[0, 1 / PHI ** 2], [1 / PHI ** 3, 1], [0.55, 1 / PHI ** 1.5], [0.72, 1 / PHI ** 0.5], [1, 1 / PHI ** 2]];
function gratProfile(t) {
  for (let i = 0; i < GRAT.length - 1; i++) {
    const [t0, w0] = GRAT[i], [t1, w1] = GRAT[i + 1];
    if (t <= t1) { const u = (t - t0) / (t1 - t0); const s = (1 - Math.cos(Math.PI * u)) / 2; return w0 + (w1 - w0) * s; }
  }
  return GRAT[GRAT.length - 1][1];
}

/**
 * Pinselstrich entlang eines Pfads. Liefert die gefüllte Kontur als Pfad-Daten.
 * o.w      volle Breite
 * o.profile 'grat' | 'gleich' | (t, x, y) => 0..1
 * o.taper  [Anfang, Ende]: true = läuft schmal aus, false = läuft aus dem Bild
 */
function brush(d, o = {}) {
  const W = o.w ?? 8; const seed = o.seed ?? hash(d);
  const r = rng(seed);
  let pts = smooth(sample(d, o.step ?? 2), o.smooth ?? 4);
  const n = pts.length;
  const lens = [0]; for (let i = 1; i < n; i++) lens.push(lens[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = lens[n - 1] || 1;
  const wob = smoothNoise(r, o.wobble ?? 0.6), wid = smoothNoise(r, 0.08);
  const taper = o.taper ?? [true, true];
  const tl = Math.min(0.5, (o.taperLen ?? 26) / L);
  const prof = typeof o.profile === 'function' ? o.profile : o.profile === 'gleich' ? () => 0.86 : gratProfile;
  const left = [], right = [], widths = [], mid = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    const nx = -dy, ny = dx; const t = lens[i] / L;
    let w = prof(t, pts[i][0], pts[i][1]) * W * (1 + wid(t));
    if (prof !== gratProfile) {
      const e = 1 / PHI ** 2;
      if (taper[0] && t < tl) w *= e + (1 - e) * (1 - Math.cos(Math.PI * t / tl)) / 2;
      if (taper[1] && t > 1 - tl) w *= e + (1 - e) * (1 - Math.cos(Math.PI * (1 - t) / tl)) / 2;
    }
    const off = wob(t);
    const cx = pts[i][0] + nx * off, cy = pts[i][1] + ny * off;
    widths.push(w); mid.push([cx, cy, dx, dy]);
    left.push([cx + nx * w / 2, cy + ny * w / 2]); right.push([cx - nx * w / 2, cy - ny * w / 2]);
  }
  const cap = (p, sgn, w) => {
    const out = []; const [cx, cy, dx, dy] = p; const steps = 6;
    const ang0 = Math.atan2(sgn * dx, -sgn * dy);
    for (let k = 1; k < steps; k++) { const a = ang0 - (Math.PI * k) / steps; out.push([cx + Math.cos(a) * w / 2, cy + Math.sin(a) * w / 2]); }
    return out;
  };
  const poly = [...left, ...cap(mid[n - 1], 1, widths[n - 1]), ...right.reverse(), ...cap(mid[0], -1, widths[0])];
  return 'M' + poly.map((p) => f1(p[0]) + ' ' + f1(p[1])).join('L') + 'Z';
}

/** Der gesetzte Punkt: leicht oval, wenige Prozent unregelmässig. */
function blob(cx, cy, rad, seed = 1) {
  const r = rng(hash('b' + seed));
  const rot = r() * Math.PI, ov = 1.05 + r() * 0.04; const k = 22; const pts = [];
  const nz = smoothNoise(r, 0.045);
  for (let i = 0; i < k; i++) {
    const a = (i / k) * Math.PI * 2; const rr = rad * (1 + nz(i / k));
    const x = Math.cos(a) * rr * ov, y = Math.sin(a) * rr / ov;
    pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
  }
  // weiche Kurve durch die Punkte
  let d = '';
  for (let i = 0; i < k; i++) {
    const p0 = pts[(i - 1 + k) % k], p1 = pts[i], p2 = pts[(i + 1) % k], p3 = pts[(i + 2) % k];
    if (i === 0) d += `M${f1(p1[0])} ${f1(p1[1])}`;
    d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d + 'Z';
}

/**
 * Eine Linie mit Gipfeln. keys: [{x, y, k: 't' (Tal) | 'g' (Gipfel)}].
 * Linke Flanke lang und sanft, dann steil; rechte Flanke steiler, fast gerade (Handbuch Seite 8).
 */
function ridge(keys) {
  let d = `M${keys[0].x} ${keys[0].y}`;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i]; const dx = b.x - a.x, dy = b.y - a.y;
    if (b.k === 'l') d += `L${b.x} ${b.y}`;
    else if (b.k === 'r') d += `C${a.x + 0.42 * dx} ${a.y} ${a.x + 0.58 * dx} ${b.y} ${b.x} ${b.y}`;
    else if (b.k === 'g') d += `C${a.x + 0.5 * dx} ${a.y + 0.14 * dy} ${a.x + 0.84 * dx} ${a.y + 0.58 * dy} ${b.x} ${b.y}`;
    else if (a.k === 'g') d += `C${a.x + 0.3 * dx} ${a.y + 0.22 * dy} ${a.x + 0.76 * dx} ${a.y + 0.7 * dy} ${b.x} ${b.y}`;
    else d += `C${a.x + 0.4 * dx} ${a.y + 0.1 * dy} ${a.x + 0.6 * dx} ${a.y + 0.9 * dy} ${b.x} ${b.y}`;
  }
  return d;
}
/** Breite für eine lange Linie: unten kräftig, oben dünner. */
function byHeight(yLow, yHigh) {
  return (t, x, y) => { const h = Math.max(0, Math.min(1, (yLow - y) / (yLow - yHigh))); return 1 - (1 - 1 / PHI ** 1.5) * h * h; };
}

// ---------- kleine Helfer für SVG ----------

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
function txt(x, y, s, o = {}) {
  const size = o.size ?? 14, weight = o.weight ?? 400;
  const ls = o.ls != null ? ` letter-spacing="${o.ls}"` : '';
  const anchor = o.anchor ? ` text-anchor="${o.anchor}"` : '';
  const op = o.opacity != null ? ` opacity="${o.opacity}"` : '';
  const lines = String(s).split('\n'); const lh = o.lh ?? size * 1.16;
  const body = lines.length === 1 ? esc(s) : lines.map((l, i) => `<tspan x="${x}" dy="${i === 0 ? 0 : lh}">${esc(l)}</tspan>`).join('');
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${o.fill ?? 'currentColor'}"${ls}${anchor}${op}>${body}</text>`;
}
function dot(cx, cy, r, fill, seed) { return `<path d="${blob(cx, cy, r, seed ?? cx * 7 + cy)}" fill="${fill}"/>`; }
/** Ein Mensch als Punkt mit Initialen. */
function person(cx, cy, r, initials, fill, ink) {
  return dot(cx, cy, r, fill, initials + cx) + txt(cx, cy + r * 0.34, initials, { size: r * 0.86, weight: 650, fill: ink, anchor: 'middle', ls: 0.2 });
}
function stroke(d, o = {}) { return `<path d="${brush(d, o)}" fill="${o.fill ?? 'currentColor'}"${o.opacity != null ? ` opacity="${o.opacity}"` : ''}/>`; }
function mark(x, y, w, line, dotc) {
  const B = window.BRAND.LOGO; const s = w / B.width;
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="${B.grat}" fill="${line}"/><path d="${B.begleiter}" fill="${line}"/><path d="${B.punkt}" fill="${dotc}"/></g>`;
}
function wordmark(x, y, h, line, dotc) {
  const B = window.BRAND.SCHRIFTZUG; const s = h / B.height;
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="${B.buchstaben}" fill="${line}"/><path d="${B.punkt}" fill="${dotc}"/></g>`;
}
let _uid = 0;
/** Telefon-Rahmen 390 × 844 mit dünnem Rand, wie auf Seite 14 im Logo-Handbuch. */
function phone(inner, o = {}) {
  const id = 'ph' + ++_uid; const bg = o.bg ?? '#ffffff';
  return `<svg viewBox="-9 -9 408 862" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${o.ink ?? '#1B2A3A'}">
<defs><clipPath id="${id}"><rect x="0" y="0" width="390" height="844" rx="50"/></clipPath></defs>
<rect x="-6" y="-6" width="402" height="856" rx="55" fill="#1B2A3A"/>
<g clip-path="url(#${id})"><rect width="390" height="844" fill="${bg}"/>${inner}</g>
<rect x="141" y="12" width="108" height="30" rx="15" fill="#10151c"/>
</svg>`;
}
// ---------- gemeinsame Helfer für Bildschirm-Skizzen ----------

const INK = '#1B2A3A', INK2 = '#3D5670', INK3 = '#5D7186', RED = '#E2553F', HAIR = '#D6DFE7', WHITE = '#FFFFFF', NIGHT = '#0B1826';
/** Foto aus quelle/bilder/, füllt das Feld (beschnitten). extra z. B. 'clip-path="inset(0 round 8)"'. */
const img = (name, x, y, w, h, extra = '') => `<image href="bilder/${name}.jpg" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" ${extra}/>`;
/** Kleine Versalzeile wie die Beschriftungen im Logo-Handbuch. */
const caps = (x, y, s, o = {}) => txt(x, y, s, { size: 10.5, weight: 650, ls: 1.3, ...o });
/** y-Wert einer Linie bei x. */
function yAt(d, x) {
  const pts = sample(d, 2); let best = pts[0];
  for (const p of pts) if (Math.abs(p[0] - x) < Math.abs(best[0] - x)) best = p;
  return best[1];
}
/** Menschen als Punkte, die auf der Linie stehen: list = [[x, 'LD'], ...]. */
function crowd(d, list, r, fill, ink) {
  return list.map(([x, ini]) => person(x, yAt(d, x) - r - 5, r, ini, fill, ink)).join('');
}
let _g = 0;
/** Verlauf über die ganze Breite, z. B. damit Schrift auf einem Foto lesbar bleibt. */
function shade(y0, y1, c0, c1, w = 390) {
  const id = 'sh' + ++_g;
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c0}"/><stop offset="1" stop-color="${c1}"/></linearGradient></defs><rect x="0" y="${y0}" width="${w}" height="${y1 - y0}" fill="url(#${id})"/>`;
}
/** Inhalt (meist ein Foto) auf die Fläche unter einer Linie beschneiden: das Foto steckt im Berg. */
function clipTo(d, yBase, inner) {
  const id = 'cl' + ++_g; const pts = sample(d, 3);
  const poly = 'M' + pts.map((p) => f1(p[0]) + ' ' + f1(p[1])).join('L') + `L${f1(pts[pts.length - 1][0])} ${yBase}L${f1(pts[0][0])} ${yBase}Z`;
  return `<defs><clipPath id="${id}"><path d="${poly}"/></clipPath></defs><g clip-path="url(#${id})">${inner}</g>`;
}
/** Feine gerade Linie (Trenner). */
const hair = (x0, y, x1, c = HAIR) => `<path d="M${x0} ${y}H${x1}" stroke="${c}" stroke-width="1"/>`;
/** Der rote Punkt als Knopf, mit Beschriftung rechts daneben. */
function cta(x, y, label, o = {}) {
  const r = o.r ?? 24;
  return dot(x, y, r, o.dot ?? RED, 'cta' + x + y + label) + txt(x + r + 12, y + (o.sub ? -3 : 7), label, { size: o.size ?? 20, weight: 700, ls: -0.3, fill: o.fill })
    + (o.sub ? txt(x + r + 12, y + 18, o.sub, { size: 12.5, fill: o.subFill ?? INK3 }) : '');
}
/** Die kleine Linie am unteren Rand: die ganze Saison auf einen Blick. */
function miniLine(y, color, dotColor, o = {}) {
  const d = ridge([{ x: 24, y, k: 't' }, { x: 52, y: y - 9, k: 'g' }, { x: 70, y, k: 't' }, { x: 98, y: y - 16, k: 'g' }, { x: 118, y, k: 't' }, { x: 140, y: y - 7, k: 'g' }, { x: 156, y, k: 't' }, { x: 200, y: y - 2, k: 't' }, { x: 246, y: y - 20, k: 'g' }, { x: 268, y, k: 't' }, { x: 300, y: y - 10, k: 'g' }, { x: 318, y, k: 't' }, { x: 366, y, k: 't' }]);
  return stroke(d, { w: 2.6, profile: 'gleich', wobble: 0.25, fill: color, step: 1.5, smooth: 1 }) + dot(178, y - 7, 4.6, dotColor, 'mini')
    + txt(24, y + 20, o.left ?? '9 hinter dir', { size: 11.5, fill: color, weight: 550 }) + txt(366, y + 20, o.right ?? '3 vor dir', { size: 11.5, fill: color, weight: 550, anchor: 'end' });
}
/** Freie Zeichnung im Heft (kein Telefon): svg(w, h, inner). */
function svg(w, h, inner, o = {}) {
  return `<svg viewBox="0 0 ${w} ${h}" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${o.ink ?? INK}">${inner}</svg>`;
}

/** Bild für die Teil-Trenner: sieben Gipfel, der rote Punkt steht auf dem Teil, der beginnt. */
const TEILE = ['Grundlage', 'Der Mensch', 'Draussen', 'Video und Profil', 'Aufbau und Wege', 'Aussehen', 'Haltung'];
function teilBild(n) {
  const base = 190; const xs = [124, 270, 416, 562, 708, 854, 1000]; const hs = [78, 104, 136, 96, 84, 112, 70];
  const keys = [{ x: -20, y: base, k: 't' }, { x: 30, y: base - 2, k: 't' }];
  xs.forEach((x, i) => { keys.push({ x, y: base - hs[i], k: 'g' }); keys.push({ x: x + 54, y: base, k: 't' }); });
  keys.push({ x: 1140, y: base, k: 't' });
  const d = ridge(keys); const cut = xs[n - 1] + 54;
  const id = 'tb' + ++_g; const line = brush(d, { w: 9, profile: byHeight(base, base - 136), taper: [false, false], seed: 11 });
  return `<svg viewBox="0 0 1123 236" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${INK}">
    <defs><clipPath id="${id}a"><rect x="0" y="0" width="${cut}" height="236"/></clipPath><clipPath id="${id}b"><rect x="${cut}" y="0" width="1200" height="236"/></clipPath></defs>
    <g clip-path="url(#${id}a)"><path d="${line}" fill="${INK}"/></g><g clip-path="url(#${id}b)"><path d="${line}" fill="${INK}" opacity=".28"/></g>
    ${dot(xs[n - 1] - 1, base - hs[n - 1] - 22, 12, RED, 'teil' + n)}
    ${xs.map((x, i) => caps(x + 2, base + 28, `${i + 1} ${TEILE[i]}`.toUpperCase(), { anchor: 'middle', fill: i === n - 1 ? INK : INK3, size: 8.4, ls: 0.9 })).join('')}
  </svg>`;
}

// ---------- Gemeinsam für Profil (Teil 4), Aufbau (Teil 5) und Aussehen (Teil 6) ----------

/** Zwei Farben mischen: t = 0 gibt a, t = 1 gibt b. */
function mischen(a, b, t) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

/** Das Licht im Profil: sechs Stufen aus fünf Farbsätzen des Logo-Handbuchs. g Grund, l Strich, p Punkt. Kontrast: Teil 6. */
const LICHT_STUFEN = [
  { name: 'Erstes Licht', bis: 'bis 100', satz: 'Bergweg', g: '#FFFFFF', l: '#1B2A3A', p: '#E2553F', lichter: 0 },
  { name: 'Tag', bis: 'bis 1000', satz: 'Föhnfenster', g: '#B9C8D6', l: '#2B3949', p: '#B5480F', lichter: 0 },
  { name: 'Abend', bis: 'bis 10 000', satz: 'Lärchen im Oktober', g: '#D4952A', l: '#271D12', p: '#7A1E12', lichter: 0 },
  { name: 'Blaue Stunde', bis: 'bis 100 000', satz: 'Rheinschlucht', g: '#2F5C61', l: '#E9F1F0', p: '#F2A65A', lichter: 7 },
  { name: 'Nacht', bis: 'bis 1 Million', satz: 'Sternennacht', g: '#0B1020', l: '#C9D4E6', p: '#FFD36E', lichter: 46 },
  { name: 'Sternennacht', bis: 'über 1 Million', satz: 'Sternennacht', g: '#0B1020', l: '#C9D4E6', p: '#FFD36E', lichter: 46, sterne: true },
];

/** Die Zeichen der drei Orte (Platzhalter, bis die echten gezeichnet sind). */
const ORT_ZEICHEN = [
  (x, y, c) => `<path d="M${x - 6} ${y - 9}L${x + 9} ${y - 1}L${x - 6} ${y + 7}Z" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`,
  (x, y, c) => stroke(ridge([{ x: x - 13, y: y + 5, k: 't' }, { x: x + 3, y: y - 9, k: 'g' }, { x: x + 13, y: y + 5, k: 't' }]), { w: 3, profile: 'gleich', wobble: 0.2, step: 1, smooth: 1, taperLen: 4, fill: c }),
  (x, y, c) => `<circle cx="${x}" cy="${y - 1}" r="7" fill="none" stroke="${c}" stroke-width="2"/>`,
];
/** Die ruhige Leiste: drei Orte, jeder mit Zeichen und Wort. aktiv 0 Entdecken, 1 Treffen, 2 Ich. p = { bg, ink, ink3, hair, zahl } (zahl: «3 von 7» neben dem aktiven Ort). */
function dreiOrte(aktiv = 1, p = {}) {
  const ink = p.ink ?? INK, ink3 = p.ink3 ?? INK3;
  return (p.bg ? `<rect x="0" y="750" width="390" height="94" fill="${p.bg}"/>` : '') + hair(0, 750, 390, p.hair ?? HAIR)
    + ['Entdecken', 'Treffen', 'Ich'].map((w, i) => { const x = 75 + i * 120; const a = i === aktiv; return ORT_ZEICHEN[i](x, 786, a ? ink : ink3) + txt(x, 814, w, { size: 12.5, weight: a ? 700 : 500, fill: a ? ink : ink3, anchor: 'middle' })
      + (a && p.zahl ? txt(x + 18, 790, p.zahl, { size: 11, fill: ink3 }) : ''); }).join('');
}

/**
 * Die Landschaft im Kopf eines Profils. Berge = was draussen war, Licht = Reichweite.
 * o: stufe 0 bis 5 · treffen (Zahl) · seed · freunde ['NC', ...] stehen auf dem Grat ·
 *    du 'gipfel' | 'grat' | 'tal' | null (der eine Punkt) · kommend (Zahl künftiger Treffen, blass) · rx · lw · base.
 * Gibt SVG zurück. landschaft.letzte = { d, base, jetzt, gipfel: [[x, y]], S }.
 */
function landschaft(x, y, w, h, o = {}) {
  const S = LICHT_STUFEN[o.stufe ?? 0]; const n = Math.max(0, o.treffen ?? 1); const r = rng(hash('ls' + (o.seed ?? 1)));
  const ketten = n <= 6 ? 1 : n <= 30 ? 2 : n <= 120 ? 3 : 4;
  const base = y + h * (o.base ?? 0.78), hoch = base - y, lw = o.lw ?? Math.max(2, w / 64);
  const id = 'ls' + ++_g;
  const himmel = o.himmel !== false;
  let s = `<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx ?? 0}"/></clipPath></defs><g clip-path="url(#${id})">` + (himmel ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${S.g}"/>` : '');
  if (S.sterne && himmel) { const k = Math.round((w * hoch) / 330); for (let i = 0; i < k; i++) s += `<circle cx="${f1(x + r() * w)}" cy="${f1(y + r() * hoch * 0.96)}" r="${f1((0.35 + r() * r() * 1.5) * Math.max(0.8, w / 300))}" fill="${S.l}" opacity="${f1(0.45 + r() * 0.55)}"/>`; }
  // hintere Ketten: je mehr draussen war, desto mehr Ketten stehen hintereinander
  for (let k = ketten - 1; k >= 1; k--) {
    const hk = hoch * (0.4 + 0.17 * k); const m = 3 + k; const span = (w * 1.16) / m;
    const keys = [{ x: x - w * 0.1, y: base - hk * 0.1, k: 't' }]; let px = x - w * 0.08 + r() * w * 0.05;
    for (let j = 0; j < m; j++) { keys.push({ x: px + span * (0.42 + r() * 0.2), y: base - hk * (0.58 + r() * 0.42), k: 'g' }); px += span; keys.push({ x: px, y: base - hk * (0.1 + r() * 0.22), k: 't' }); }
    s += `<path d="${ridge(keys)}L${f1(px)} ${y + h}L${x - w * 0.1} ${y + h}Z" fill="${mischen(S.g, S.l, 0.08 + 0.07 * (ketten - k))}"/>`;
  }
  // vordere Kette: die letzten sechs Treffen, jedes ein Gipfel, das jüngste steht rechts bei «jetzt»
  const m = Math.min(n, 6); const jetzt = x + w * (o.kommend ? 0.68 : 0.8); const x0 = x + w * 0.06;
  const span = (jetzt - x0) / Math.max(m, 5); let px = jetzt - span * m; const gipfel = [];
  const keys = [{ x: x - 14, y: base, k: 't' }, { x: Math.min(x0, px), y: base - 0.6, k: 't' }];
  if (px > x0 + 4) keys.push({ x: px, y: base, k: 't' });
  for (let j = 0; j < m; j++) {
    const hh = hoch * (0.14 + r() * 0.22); const gx = px + span * (0.52 + r() * 0.12); const tal = (o.taeler || []).includes(j), voll = (o.gefuellt || []).includes(j);
    // Ein Tal: zugesagt, nicht gekommen, nicht abgesagt. Gefüllt: wieder dabei gewesen, die Linie liegt flach.
    if (tal || voll) { keys.push({ x: gx, y: voll ? base : base + hoch * (o.talTiefe ?? 0.13), k: voll ? 't' : 'g' }); px += span; keys.push({ x: px, y: base, k: 't' }); continue; }
    const form = (o.formen || [])[j];
    if (form && form !== 'g') { const fk = formKeys(form, px + span * 0.08, px + span * 0.96, base, hh * 1.1); keys.push({ x: px + span * 0.08, y: base, k: 't' }, ...fk.keys); gipfel.push(fk.top); px += span; keys.push({ x: px, y: base, k: 't' }); continue; }
    gipfel.push([gx, base - hh]);
    keys.push({ x: gx, y: base - hh, k: 'g' }); px += span; keys.push({ x: px, y: base - (j === m - 1 ? 0 : hh * (0.12 + r() * 0.3)), k: 't' });
  }
  keys.push({ x: x + w + 14, y: base, k: 't' });
  const d = ridge(keys);
  s += `<path d="${d}L${x + w + 14} ${y + h}L${x - 14} ${y + h}Z" fill="${S.g}"/>`;
  // Lichter im Tal: die Menschen, die folgen
  const nl = Math.round(((S.lichter || 0) * w * (o.lichterMal ?? 1)) / 150); const ty = Math.max(base + lw + 4, o.lichterVon ?? 0), th = y + h - ty - 5;
  const lx0 = x + 5 + w * (o.lichterAb ?? 0); for (let i = 0; i < nl; i++) s += `<circle cx="${f1(lx0 + r() * (x + w - 5 - lx0))}" cy="${f1(ty + r() * th)}" r="${f1((0.9 + r() * 0.7) * Math.max(1, w / 280))}" fill="${S.l}"/>`;
  // Ohne Himmel (Profil mit Bild) liegt die Sternennacht als feines Band am unteren Rand.
  if (S.sterne && !himmel) { const k = Math.round(w / 1.7); for (let i = 0; i < k; i++) s += `<circle cx="${f1(x + 4 + r() * (w - 8))}" cy="${f1(y + h - 16 + r() * r() * 13)}" r="${f1(0.5 + r() * r() * 1.5)}" fill="${S.l}" opacity="${f1(0.4 + r() * 0.6)}"/>`; }
  // künftige Treffen: blasse Umrisse rechts von «jetzt»
  if (o.kommend) { const sp = (x + w * 0.97 - jetzt) / o.kommend; for (let j = 0; j < o.kommend; j++) { const a = jetzt + sp * j + 3, hh = hoch * (0.2 + r() * 0.14); s += stroke(ridge([{ x: a, y: base, k: 't' }, { x: a + sp * 0.55, y: base - hh, k: 'g' }, { x: a + sp - 3, y: base, k: 't' }]), { w: lw * 0.42, profile: 'gleich', wobble: 0.15, fill: S.l, opacity: 0.55, taper: [false, false], seed: 40 + j }); } }
  s += stroke(d, { w: lw, profile: 'gleich', wobble: 0.3, fill: S.l, seed: (o.seed ?? 1) + 3, taper: [false, false] });
  // Freunde stehen auf den Gipfeln davor, der eine Punkt auf dem jüngsten
  const rf = o.rf ?? w / 34, rd = o.rd ?? w / 30; const oben = o.du === 'gipfel' || o.du === 'grat';
  if (o.freunde) o.freunde.forEach((ini, i) => { const g = gipfel[gipfel.length - 1 - i - (oben ? 1 : 0)]; if (g) s += person(g[0], g[1] - rf - lw * 0.9 - 1, rf, ini, S.l, S.g); });
  if (oben && gipfel.length) { const [gx, gy] = gipfel[gipfel.length - 1]; s += dot(gx, gy - rd - lw * 0.9 - 1, rd, S.p, 'lsdu' + id); }
  else if (oben) s += dot(jetzt, base - rd - lw, rd, S.p, 'lsdu' + id);
  else if (o.du === 'tal') s += dot(x + w * 0.6, ty + th * 0.52, Math.max(3.2, rd * 0.42), S.p, 'lsdu' + id);
  landschaft.letzte = { d, base, jetzt, gipfel, S };
  return s + '</g>';
}

/**
 * Echtes Gelände aus dem Höhenmodell von swisstopo (api3.geo.admin.ch, profile.json), abgefragt am 3. Dezember 2026.
 * Je [Meter entlang der Linie, Meter über Meer], gerade Linien, nicht der Wanderweg.
 */
const GELAENDE = {
  // Talstation Brambrüesch in Chur, über den Dreibündenstein, dann 3,5 km nach Westen
  dreibuendenstein: [[0,593],[171,595],[400,701],[571,811],[800,992],[971,1077],[1143,1157],[1371,1289],[1542,1348],[1714,1420],[1942,1520],[2114,1565],[2342,1648],[2514,1669],[2685,1703],[2914,1724],[3085,1738],[3313,1743],[3485,1779],[3656,1814],[3885,1861],[4056,1884],[4227,1908],[4456,1961],[4627,1990],[4856,2042],[5027,2089],[5199,2106],[5427,2139],[5598,2160],[5771,2148],[6000,2117],[6172,2076],[6402,2022],[6574,1976],[6746,1938],[6975,1902],[7148,1980],[7377,1928],[7549,1920],[7721,1955],[7951,1927],[8123,1923],[8295,1941],[8525,1923],[8697,1895],[8926,1840],[9098,1766]],
  // Heidsee, Lenzerheide, 1,3 km quer über den See
  heidsee: [[0,1484],[45,1484],[90,1484],[135,1484],[180,1484],[225,1484],[270,1484],[315,1484],[360,1484],[405,1483],[450,1483],[495,1483],[540,1483],[585,1483],[629,1483],[694,1483],[738,1483],[781,1479],[825,1475],[869,1475],[913,1474],[956,1473],[1000,1478],[1044,1478],[1087,1476],[1131,1481],[1175,1484],[1218,1489],[1262,1493],[1306,1495]],
};

/**
 * Eine Form je Art (Entscheidung «Immer ein Berg?»): alle gleich hoch, alle mit demselben Pinsel.
 * f: 'g' Berg · 'w' Welle · 'd' Dach · 'h' Hügel · oder Gelände [[m, m ü. M.], …].
 * Gelände wird auf die Höhe hh gebracht, ausser o.mProHh ist gesetzt (dann echte Massstäbe: so viele Meter sind hh).
 * Gibt die Schlüsselpunkte nach (x0, base) bis x1 zurück, und top: den höchsten Punkt, auf dem jemand stehen kann.
 */
function formKeys(f, x0, x1, base, hh, o = {}) {
  const w = x1 - x0, X = (a) => x0 + w * a;
  if (Array.isArray(f)) {
    const d0 = f[0][0], d1 = f[f.length - 1][0], lo = Math.min(...f.map((p) => p[1])), hi = Math.max(...f.map((p) => p[1]));
    const sc = o.mProHh ? hh / o.mProHh : hh / Math.max(1, hi - lo);
    const keys = f.map(([m, z]) => ({ x: x0 + ((m - d0) / (d1 - d0)) * w, y: base - (z - lo) * sc, k: 'l' }));
    const top = keys.reduce((a, b) => (b.y < a.y ? b : a));
    return { keys, top: [top.x, top.y] };
  }
  if (f === 'w' && x1 - x0 < 90) return { keys: [{ x: X(0.34), y: base - hh, k: 'r' }, { x: X(0.6), y: base - hh * 0.36, k: 'r' }, { x: X(0.8), y: base - hh * 0.66, k: 'r' }, { x: x1, y: base, k: 'r' }], top: [X(0.34), base - hh] };
  if (f === 'w') return { keys: [{ x: X(0.3), y: base - hh, k: 'r' }, { x: X(0.47), y: base - hh * 0.3, k: 'r' }, { x: X(0.63), y: base - hh * 0.62, k: 'r' }, { x: X(0.77), y: base - hh * 0.18, k: 'r' }, { x: X(0.89), y: base - hh * 0.34, k: 'r' }, { x: x1, y: base, k: 'r' }], top: [X(0.3), base - hh] };
  if (f === 'd') return { keys: [{ x: X(0.2), y: base, k: 'l' }, { x: X(0.2), y: base - hh * 0.46, k: 'l' }, { x: X(0.5), y: base - hh, k: 'l' }, { x: X(0.8), y: base - hh * 0.46, k: 'l' }, { x: X(0.8), y: base, k: 'l' }, { x: x1, y: base, k: 'l' }], top: [X(0.5), base - hh] };
  if (f === 'h') return { keys: [{ x: X(0.5), y: base - hh, k: 'r' }, { x: x1, y: base, k: 'r' }], top: [X(0.5), base - hh] };
  return { keys: [{ x: X(0.55), y: base - hh, k: 'g' }, { x: x1, y: base, k: 't' }], top: [X(0.55), base - hh] };
}

/** Die drei nächsten Abenteuer, die in den Skizzen von Teil 4 und 5 vorkommen. */
const PROFIL_AB = [['Sa 5. Dez', 'Skitour Dreibündenstein', '2 frei'], ['Do 10. Dez', 'Bouldern nach Feierabend', 'offen'], ['So 20. Dez', 'Schlitteln Brambrüesch', '4 frei']];

/**
 * Ein Profil (Teil 4), gezeichnet für einen Bildschirm 390 × 844. sicht: 'alle' (auch wer folgt) · 'folgt' · 'freund' · 'ich'.
 * Der eine Punkt: Gibt es ein offenes Treffen, sitzt er im Knopf «Ich komm mit» (dein nächster Schritt).
 * Sonst steht er dort, wo du in der Landschaft vorkommst: bei Freunden auf den gemeinsamen Gipfeln, im eigenen Profil auf dem jüngsten.
 * Wer nur folgt, kommt in der Landschaft nicht vor.
 */
function profilSeiteAlt(o = {}) {
  const sicht = o.sicht ?? 'alle', BAND = 292;
  const kommend = o.kommend ?? (sicht === 'freund' || sicht === 'ich' ? 3 : 0);
  const liste = o.abenteuer !== false && (kommend || o.abenteuer);
  const knopf = !liste && o.naechstes !== null;
  const du = knopf ? null : o.du !== undefined ? o.du : { freund: 'grat', ich: 'gipfel' }[sicht] ?? null;
  const freunde = o.freunde ?? (sicht === 'freund' ? ['NC', 'LB', 'AC'] : sicht === 'ich' ? ['NC', 'LB', 'AC', 'MS'] : null);
  let s = landschaft(0, 0, 390, BAND, { stufe: o.stufe ?? 1, treffen: o.treffen ?? 23, seed: o.seed ?? 7, du, freunde, kommend });
  s += person(46, 340, 22, o.ini ?? 'LD', INK, WHITE) + txt(80, 338, o.name ?? 'Ladina D.', { size: 27, weight: 780, ls: -0.9 })
    + txt(80, 360, o.unter ?? 'Chur · leitet die Frühschicht', { size: 14, fill: INK2 });
  const zeile = o.zeile ?? { alle: 'rund 800 folgen', folgt: 'rund 800 folgen', freund: 'Ihr wart viermal zusammen draussen', ich: 'rund 800 folgen dir · 14 Freunde' }[sicht];
  const rel = { alle: ['Folgen', INK], folgt: ['Du folgst', INK3], freund: ['Schreiben', INK], ich: ['Bearbeiten', INK] }[sicht];
  s += txt(24, 398, zeile, { size: 13.5, fill: INK3 }) + txt(366, 398, o.rel ?? rel[0], { size: 15, weight: 680, fill: rel[1], anchor: 'end' }) + hair(24, 418, 366);
  if (liste) {
    s += caps(24, 446, o.abTitel ?? (sicht === 'ich' ? 'DEINE ABENTEUER · SEHEN FREUNDE' : 'NÄCHSTE ABENTEUER · FÜR FREUNDE'), { fill: INK3 });
    (o.abenteuer || PROFIL_AB).forEach(([tag, was, rest], i) => { const yy = 478 + i * 31; s += txt(24, yy, tag, { size: 15, weight: 700 }) + txt(112, yy, was, { size: 15 }) + txt(366, yy, rest, { size: 12.5, fill: INK3, anchor: 'end' }); });
  } else if (knopf) {
    const N = o.naechstes ?? ['Sa 5. Dez · 06:42', 'Skitour Dreibündenstein', 'Raum Chur · 2 von 6 frei'];
    s += caps(24, 446, 'NÄCHSTES OFFENES TREFFEN', { fill: INK3 }) + txt(24, 480, N[0], { size: 24, weight: 780, ls: -0.7 }) + txt(24, 503, N[1], { size: 15 }) + txt(24, 523, N[2], { size: 12.5, fill: INK3 })
      + dot(42, 562, 17, RED, 'knopf' + (o.seed ?? 7)) + txt(70, 568, o.knopf ?? 'Ich komm mit', { size: 18, weight: 700, ls: -0.2 });
  } else {
    s += caps(24, 446, 'NÄCHSTES OFFENES TREFFEN', { fill: INK3 }) + txt(24, 480, 'Noch nichts geplant', { size: 20, weight: 700, ls: -0.4, fill: INK2 });
  }
  s += hair(24, 592, 366) + (o.foto === null
    ? txt(24, 640, o.leer ?? 'Noch keine Bilder.', { size: 15, weight: 650, fill: INK2 }) + txt(24, 662, o.leer2 ?? 'Nach dem ersten Treffen steht hier, wie es war.', { size: 13, fill: INK3 })
    : img(o.foto ?? 'r02', 24, 608, 342, 180, 'clip-path="inset(0 round 10)"'));
  return s + dreiOrte(o.ort ?? (sicht === 'ich' ? 2 : 0), { bg: WHITE });
}

/** Bilder zu den drei nächsten Abenteuern (Beispielfotos von Wikimedia Commons, Nachweis im Heft). */
const PROFIL_AB_BILD = ['r10', 'r07', 'p03'];

/**
 * Das Profil, Bild zuerst (Teil 4): oben ein grosses Bild der Person draussen, darüber laufen ihre Berge,
 * darunter liegt der Boden im Licht ihrer Stufe mit Name, Ort und einer Zeile. Darunter Bilder statt Zeilen.
 * o wie profilSeiteAlt, dazu bild (Bild der Person, null = noch keines) und bilder (zwei Bilder von früher).
 */
function profilSeite(o = {}) {
  if (o.alt) return profilSeiteAlt(o);
  const sicht = o.sicht ?? 'alle'; const S = LICHT_STUFEN[o.stufe ?? 1];
  const kommend = o.kommend ?? (sicht === 'freund' || sicht === 'ich' ? 3 : 0);
  const liste = o.abenteuer !== false && (kommend || o.abenteuer);
  const knopf = !liste && o.naechstes !== null;
  const du = knopf ? null : o.du !== undefined ? o.du : { freund: 'grat', ich: 'gipfel' }[sicht] ?? null;
  const freunde = o.freunde ?? (sicht === 'freund' ? ['NC', 'LB', 'AC'] : sicht === 'ich' ? ['NC', 'LB', 'AC', 'MS'] : null);
  const bild = o.bild !== undefined ? o.bild : o.foto !== undefined ? o.foto : 'r02';
  const L = S.l, L2 = mischen(S.g, S.l, 0.84); // L2 hält auf allen sechs Stufen mindestens 4.8 zu 1
  let s = bild ? img(bild, 0, 0, 390, 440) + shade(0, 90, 'rgba(11,24,38,0.32)', 'rgba(11,24,38,0)')
    : `<rect width="390" height="440" fill="${mischen(S.g, S.l, 0.1)}"/>` + person(195, 170, 46, o.ini ?? 'LD', S.l, S.g) + txt(195, 250, 'Noch kein Bild', { size: 13.5, fill: L2, anchor: 'middle' });
  s += landschaft(0, 280, 390, 240, { himmel: false, base: 0.5, lichterAb: 0.56, lichterVon: 482, lichterMal: 0.45, talTiefe: o.talTiefe ?? 0.3, stufe: o.stufe ?? 1, treffen: o.treffen ?? 23, seed: o.seed ?? 7, du, freunde, kommend, taeler: o.taeler, formen: o.formen, lw: 5.2, rf: 10.5, rd: 12 });
  const zeile = o.zeile ?? { alle: 'rund 800 folgen', folgt: 'rund 800 folgen', freund: 'Ihr wart viermal zusammen draussen', ich: 'rund 800 folgen dir · 14 Freunde' }[sicht];
  const rel = { alle: 'Folgen', folgt: 'Du folgst', freund: 'Schreiben', ich: 'Bearbeiten' }[sicht];
  s += txt(24, 449, o.name ?? 'Ladina D.', { size: 28, weight: 780, ls: -0.9, fill: L }) + txt(24, 472, o.unter ?? 'Chur · leitet die Frühschicht', { size: 14, fill: L2 })
    + (zeile ? txt(24, 497, zeile, { size: 13, fill: L2 }) : '') + txt(366, 449, o.rel ?? rel, { size: 15, weight: 680, fill: sicht === 'folgt' ? L2 : L, anchor: 'end' });
  const karte = (x, y, w, h, b, a, c, gross) => img(b, x, y, w, h, 'clip-path="inset(0 round 10)"')
    + `<defs><linearGradient id="kv${x}${y}" x1="0" y1="0" x2="0" y2="1"><stop offset="0.35" stop-color="#0B1826" stop-opacity="0"/><stop offset="1" stop-color="#0B1826" stop-opacity="0.72"/></linearGradient></defs><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="url(#kv${x}${y})"/>`
    + txt(x + 12, y + h - (gross ? 32 : 28), a, { size: gross ? 21 : 14.5, weight: 760, ls: gross ? -0.6 : -0.2, fill: WHITE }) + txt(x + 12, y + h - (gross ? 12 : 11), c, { size: gross ? 13.5 : 11.5, fill: '#E6EDF3' });
  if (liste) {
    const ab = o.abenteuer || PROFIL_AB;
    s += caps(24, 547, o.abTitel ?? (sicht === 'ich' ? 'DEINE ABENTEUER · SEHEN FREUNDE' : 'NÄCHSTE ABENTEUER · FÜR FREUNDE'), { fill: INK3 });
    if (ab.length === 1) s += karte(24, 560, 342, 120, (o.abBilder || PROFIL_AB_BILD)[0], ab[0][0], ab[0][1] + ' · ' + ab[0][2], true);
    else ab.slice(0, 3).forEach(([tag, was, rest], i) => { s += karte(24 + i * 117, 560, 108, 120, (o.abBilder || PROFIL_AB_BILD)[i], tag, was.split(' ')[0] + ' · ' + rest); });
    const fr = o.bilder !== undefined ? o.bilder : ['r13-3', 'r17'];
    if (fr) s += img(fr[0], 24, 690, 167, 52, 'clip-path="inset(0 round 8)"') + img(fr[1], 199, 690, 167, 52, 'clip-path="inset(0 round 8)"');
  } else if (knopf) {
    const N = o.naechstes ?? ['Sa 5. Dez · 06:42', 'Skitour Dreibündenstein', 'Raum Chur · 2 von 6 frei'];
    s += caps(24, 547, 'NÄCHSTES OFFENES TREFFEN', { fill: INK3 }) + karte(24, 560, 342, 118, o.naechstesBild ?? 'r10', N[0], N[1], true)
      + dot(42, 712, 17, RED, 'knopf' + (o.seed ?? 7)) + txt(70, 718, o.knopf ?? 'Ich komm mit', { size: 18, weight: 700, ls: -0.2 }) + txt(366, 717, N[2].split(' · ').pop(), { size: 12.5, fill: INK3, anchor: 'end' });
  } else if (o.bilder !== null && bild) {
    const fr = o.bilder ?? ['r13-3', 'r17'];
    s += caps(24, 547, 'ZULETZT DRAUSSEN', { fill: INK3 }) + img(fr[0], 24, 560, 167, 178, 'clip-path="inset(0 round 10)"') + img(fr[1], 199, 560, 167, 178, 'clip-path="inset(0 round 10)"');
  } else {
    s += txt(24, 572, o.leer ?? 'Noch keine Bilder.', { size: 15, weight: 650, fill: INK2 }) + txt(24, 594, o.leer2 ?? 'Nach dem ersten Treffen steht hier, wie es war.', { size: 13, fill: INK3 });
  }
  return s + dreiOrte(o.ort ?? (sicht === 'ich' ? 2 : 0), { bg: WHITE });
}

const SCREENS = {};
const two = (n) => String(n).padStart(2, '0');

// ---------- Studien ----------
// Kurzform für den Lauftext: «Lindgaard u. a. 2006», «Willis und Todorov 2006», «Zajonc 1968».
const studieKurz = (s) => {
  const wer = String(s.wer || '').replace(/\s*\(.*?\)/g, '').trim();
  const ua = /u\.\s*a\./.test(wer);
  const n = wer.replace(/\s*u\.\s*a\.?\s*$/, '').split(/,\s*/).filter(Boolean);
  const name = n.length === 1 ? (ua ? `${n[0]} u. a.` : n[0]) : n.length === 2 && !ua ? `${n[0]} und ${n[1]}` : `${n[0]} u. a.`;
  return `${name} ${s.jahr}`.trim();
};
const idListe = (v) => (v || '').split(',').map((x) => x.trim()).filter(Boolean);

async function mount() {
  try { await Promise.race([Promise.all(['400', '650', '800'].map((w) => document.fonts.load(`${w} 10pt Inter`, 'Aäöü«»1'))), new Promise((r) => setTimeout(r, 8000))]); } catch (e) { /* Ersatzschrift */ }
  document.querySelectorAll('[data-screen]').forEach((el) => { const f = SCREENS[el.dataset.screen]; if (f) el.insertAdjacentHTML('afterbegin', f()); else el.insertAdjacentHTML('afterbegin', `<p style="color:red">Skizze fehlt: ${el.dataset.screen}</p>`); });
  document.querySelectorAll('[data-draw]').forEach((el) => { const f = SCREENS[el.dataset.draw]; if (f) el.insertAdjacentHTML('afterbegin', f()); else el.insertAdjacentHTML('afterbegin', `<p style="color:red">Zeichnung fehlt: ${el.dataset.draw}</p>`); });
  document.querySelectorAll('[data-teilbild]').forEach((el) => { el.innerHTML = teilBild(+el.dataset.teilbild); });
  document.querySelectorAll('[data-mark]').forEach((el) => {
    const w = +(el.dataset.mark || 120); const neg = el.dataset.neg != null;
    const B = window.BRAND.LOGO;
    el.innerHTML = `<svg viewBox="0 0 ${B.width} ${B.height}" width="${w}">${mark(0, 0, B.width, neg ? '#fff' : '#1B2A3A', neg ? '#FF7A66' : '#E2553F')}</svg>`;
  });
  document.querySelectorAll('[data-wordmark]').forEach((el) => {
    const h = +(el.dataset.wordmark || 40); const neg = el.dataset.neg != null;
    const B = window.BRAND.SCHRIFTZUG;
    el.innerHTML = `<svg viewBox="0 0 ${B.width} ${B.height}" height="${h}">${wordmark(0, 0, B.height, neg ? '#fff' : '#1B2A3A', neg ? '#FF7A66' : '#E2553F')}</svg>`;
  });

  // Studien: Nummern bekommen nur die, auf die das Heft wirklich verweist, in der Reihenfolge des Registers.
  const REG = window.STUDIEN || []; const regMap = new Map(REG.map((x) => [x.id, x]));
  const studienFehler = new Set(); const zitiert = new Set();
  const merke = (id) => { if (regMap.has(id)) zitiert.add(id); else studienFehler.add(id); };
  document.querySelectorAll('[data-studie]').forEach((el) => idListe(el.dataset.studie).forEach(merke));
  document.querySelectorAll('.entscheid[data-studien]').forEach((el) => { if (el.dataset.studien.trim() !== 'keine') idListe(el.dataset.studien).forEach(merke); });
  let stNr = 0; REG.forEach((x) => { x.nr = zitiert.has(x.id) ? ++stNr : 0; });
  const nachNr = (ids) => [...ids].sort((a, b) => ((regMap.get(a) || {}).nr || 999) - ((regMap.get(b) || {}).nr || 999));
  const stZahl = (ids) => nachNr(ids).map((id) => (regMap.has(id) ? regMap.get(id).nr : `<span class="st--fehlt">?${id}</span>`)).join(', ');
  // <span data-studie="id"></span> wird eine hochgestellte Nummer, mit data-name steht der Name davor.
  document.querySelectorAll('[data-studie]').forEach((el) => {
    const ids = idListe(el.dataset.studie);
    const name = el.dataset.name != null && regMap.has(ids[0]) ? studieKurz(regMap.get(ids[0])) : '';
    el.innerHTML = `${name}<sup class="st">${stZahl(ids)}</sup>`;
  });

  // Entscheidungen der Reihe nach nummerieren und ausformulieren.
  // Jede sagt: was sie bewirken soll (data-ziel), welche Wege es gibt, was empfohlen wird und warum,
  // worauf sich das stützt (data-studien) und womit sie zusammenhängt (data-haengt, ids anderer Entscheidungen).
  const entscheide = []; const ohneStudien = []; const ohneZiel = []; const ohneKurz = [];
  document.querySelectorAll('.entscheid').forEach((el, i) => {
    const nr = i + 1; const warum = el.innerHTML.trim(); const d = el.dataset;
    const e = { nr, id: d.id || '', kurz: d.kurz || '', frage: d.frage || '', wege: d.wege || '', empf: d.empf || '', ziel: d.ziel || '', haengt: idListe(d.haengt), el };
    const roh = d.studien == null ? null : d.studien.trim();
    e.studien = roh && roh !== 'keine' ? nachNr(idListe(roh)) : [];
    if (roh == null) ohneStudien.push(e.id || `Nr. ${nr}`);
    if (!e.ziel) ohneZiel.push(e.id || `Nr. ${nr}`);
    if (!e.kurz) ohneKurz.push(e.id || `Nr. ${nr}`);
    entscheide.push(e);
    const gestuetzt = roh == null ? '' : `<p class="entscheid__st"><b>Gestützt auf</b>${e.studien.length
      ? e.studien.map((id) => (regMap.has(id) ? `<span><i>${regMap.get(id).art}</i>${studieKurz(regMap.get(id))}<sup class="st">${regMap.get(id).nr}</sup></span>` : `<span class="st--fehlt">?${id}</span>`)).join('')
      : '<span>Keine passende Studie gefunden. Eigene Überlegung, mit echten Leuten zu prüfen.</span>'}</p>`;
    el.innerHTML = `<p class="entscheid__nr">Entscheidung ${nr} · offen</p>`
      + `<div class="entscheid__l"><p class="entscheid__frage">${e.frage}</p>${e.ziel ? `<p class="entscheid__ziel"><b>Soll bewirken</b>${e.ziel}</p>` : ''}</div>`
      + `<div class="entscheid__r">`
      + (e.wege ? `<p class="entscheid__wege">${e.wege.split(' · ').map((w) => `<span><span class="mk"></span>${w}</span>`).join('')}</p>` : '')
      + `<p class="entscheid__empf"><span class="tag tag--red">Empfehlung</span><b>${e.empf}</b>${warum ? ' ' + warum : ''}</p>${gestuetzt}`
      + (e.haengt.length ? `<p class="entscheid__st entscheid__zs"><b>Hängt zusammen mit</b></p>` : '') + `</div>`;
  });
  const haengtFehler = [];

  // Quellenliste: Seiten werden ausgemessen und gefüllt, bis nichts mehr passt.
  const sl = document.querySelector('[data-studien-liste]');
  if (sl) {
    const G = window.STUDIEN_GRUPPEN || {}; const liste = REG.filter((x) => x.nr);
    const kopfTab = '<table class="sl"><thead><tr><th>Nr.</th><th>Studie</th><th>Was sie zeigt</th><th>Was wir daraus machen</th><th>Wie sicher</th><th>Seiten</th></tr></thead><tbody></tbody></table>';
    const zeilen = []; let g = null;
    liste.forEach((x) => {
      if (x.g !== g) { g = x.g; zeilen.push(`<tr class="sl__g"><td colspan="6">${G[g] || g}</td></tr>`); }
      zeilen.push(`<tr><td>${x.nr}</td><td><b>${x.wer} (${x.jahr})</b><span class="sl__t">${x.titel}</span><span class="sl__wo">${x.wo}<i>${x.art}</i></span></td><td>${x.sagt}</td><td>${x.lehre || ''}</td><td>${x.sicher}</td><td class="sl__s" data-sid="${x.id}"></td></tr>`);
    });
    const mm = sl.getBoundingClientRect().height / 210;
    let sec = sl; sec.insertAdjacentHTML('beforeend', kopfTab); let tb = sec.querySelector('tbody');
    const voll = () => sec.querySelector('table').getBoundingClientRect().bottom > sec.getBoundingClientRect().bottom - 14 * mm;
    const tmp = document.createElement('tbody');
    zeilen.forEach((z) => {
      tmp.innerHTML = z; const tr = tmp.firstElementChild; tb.appendChild(tr);
      if (!voll()) return;
      const mit = [tr]; tr.remove();
      if (tb.lastElementChild && tb.lastElementChild.classList.contains('sl__g')) { mit.unshift(tb.lastElementChild); tb.lastElementChild.remove(); }
      const neu = sl.cloneNode(false); neu.removeAttribute('data-studien-liste'); neu.removeAttribute('id'); neu.dataset.k = sl.dataset.k || 'Quellen';
      neu.innerHTML = `<p class="eyebrow"></p><h2 class="sl__weiter">Quellen, Fortsetzung</h2>${kopfTab}`;
      sec.after(neu); sec = neu; tb = sec.querySelector('tbody'); mit.forEach((m) => tb.appendChild(m));
    });
  }

  // Übersicht aller Entscheidungen: so viele Seiten, wie es braucht.
  const ueb = document.querySelector('[data-uebersicht]');
  const rowsPerPage = +(ueb && ueb.dataset.zeilen) || 14; const uebPages = [];   // ein Heft kann mit data-zeilen mehr Zeilen je Seite verlangen
  if (ueb) {
    const n = Math.max(1, Math.ceil(entscheide.length / rowsPerPage));
    for (let i = 0; i < n; i++) {
      const sec = i === 0 ? ueb : ueb.cloneNode(false);
      if (i > 0) { sec.removeAttribute('data-uebersicht'); uebPages[i - 1].after(sec); }
      sec.dataset.k = ueb.dataset.k || 'Alle Entscheidungen';
      uebPages.push(sec);
    }
  }

  // Seiten, Kapitel und Teile nummerieren.
  const pages = [...document.querySelectorAll('.page')];
  let kap = 0, lastK = null; const kapitel = [];
  pages.forEach((pg, i) => {
    pg.dataset.seite = i + 1;
    if (!pg.classList.contains('page--nonum')) pg.insertAdjacentHTML('beforeend', `<span class="num">${i + 1}</span>`);
    if (pg.dataset.teil) kapitel.push({ teil: pg.dataset.teil, seite: i + 1 });
    const k = pg.dataset.k;
    if (k) {
      if (k !== lastK) { kap++; lastK = k; kapitel.push({ nr: kap, name: k, seite: i + 1 }); }
      let eb = pg.querySelector('.eyebrow');
      if (!eb) { eb = document.createElement('p'); eb.className = 'eyebrow'; pg.prepend(eb); }
      if (!eb.textContent.trim()) eb.textContent = `${two(kap)} · ${k}`;
    }
  });
  entscheide.forEach((e) => { const pg = e.el.closest('.page'); e.seite = pg ? +pg.dataset.seite : 0; });

  // Zusammenhänge: «Hängt zusammen mit 12 Herz, Seite 48».
  entscheide.forEach((e) => {
    const p = e.el.querySelector('.entscheid__zs'); if (!p) return;
    p.insertAdjacentHTML('beforeend', e.haengt.map((id) => {
      const x = entscheide.find((y) => y.id === id);
      if (!x) { haengtFehler.push(`${e.id} → ${id}`); return `<span class="st--fehlt">?${id}</span>`; }
      return `<span><i>${x.nr}</i>${x.kurz || x.id}, S. ${x.seite}</span>`;
    }).join(''));
  });
  window.__entscheide = entscheide.map((e) => ({ nr: e.nr, id: e.id, kurz: e.kurz, seite: e.seite, haengt: e.haengt, teil: (e.el.closest('.page') || {}).dataset ? e.el.closest('.page').dataset.k : '' }));

  // Zusammenhang aller Entscheidungen als Bogenbild: jede Entscheidung ein Punkt auf einer Linie, jeder Bogen ein «hängt zusammen mit».
  const teilVon = new Map(); { let t = ''; pages.forEach((pg) => { if (pg.dataset.teil) t = pg.dataset.teil; teilVon.set(pg, t); }); }
  entscheide.forEach((e) => { e.teil = teilVon.get(e.el.closest('.page')) || ''; });
  const kanten = []; const grad = new Map(entscheide.map((e) => [e.id, 0]));
  entscheide.forEach((e) => e.haengt.forEach((id) => {
    const x = entscheide.find((y) => y.id === id); if (!x || x === e) return;
    const [a, b] = e.nr < x.nr ? [e, x] : [x, e];
    if (kanten.some((k) => k[0] === a && k[1] === b)) return;
    kanten.push([a, b]); grad.set(a.id, grad.get(a.id) + 1); grad.set(b.id, grad.get(b.id) + 1);
  }));
  entscheide.forEach((e) => { e.grad = grad.get(e.id) || 0; });
  const zb = document.querySelector('[data-zusammenhang]');
  if (zb && entscheide.length) {
    const W = 1000, base = 250, x0 = 26, x1 = 974; const teile = [...new Set(entscheide.map((e) => e.teil))];
    const luecke = 16; const schritt = (x1 - x0 - luecke * (teile.length - 1)) / Math.max(1, entscheide.length - 1);
    let x = x0, vor = entscheide[0].teil; const gruppen = [];
    entscheide.forEach((e, i) => { if (i) x += schritt + (e.teil !== vor ? luecke : 0); if (!gruppen.length || e.teil !== vor || !i) gruppen.push({ teil: e.teil, a: x, b: x }); gruppen[gruppen.length - 1].b = x; vor = e.teil; e.x = x; });
    const maxGrad = Math.max(1, ...entscheide.map((e) => e.grad));
    const boegen = kanten.map(([a, b]) => { const w = b.x - a.x; const h = Math.min(228, 26 + Math.sqrt(w) * 9.2); return `<path d="M${f1(a.x)} ${base}C${f1(a.x + w * 0.18)} ${f1(base - h * 1.3)} ${f1(b.x - w * 0.18)} ${f1(base - h * 1.3)} ${f1(b.x)} ${base}" fill="none" stroke="${INK}" stroke-width="0.9" opacity="0.34"/>`; }).join('');
    const punkte = entscheide.map((e) => { const r = 2.6 + 4.6 * (e.grad / maxGrad); return `<circle cx="${f1(e.x)}" cy="${base}" r="${f1(r)}" fill="${e.grad >= maxGrad * 0.6 ? INK : '#fff'}" stroke="${INK}" stroke-width="1"/>`
      + `<text transform="translate(${f1(e.x - 2)} ${base + 13}) rotate(72)" font-size="7.6" fill="${INK}" font-weight="${e.grad >= maxGrad * 0.6 ? 650 : 400}"><tspan fill="${INK3}" font-weight="650">${e.nr}</tspan> ${esc(e.kurz || e.id)}</text>`; }).join('');
    let rechts = -1e9; const kopf = gruppen.map((g) => { const name = (g.teil.split(' · ')[1] || g.teil).toUpperCase(); const m = (g.a + g.b) / 2; const w = name.length * 6.6; const tief = m - w / 2 < rechts + 8; if (!tief) rechts = m + w / 2; return `<path d="M${f1(g.a - 4)} 366H${f1(g.b + 4)}" stroke="${INK}" stroke-width="1"/>` + caps(m, tief ? 396 : 382, name, { anchor: 'middle', fill: INK3, size: 8.4, ls: 0.9 }); }).join('');
    zb.innerHTML = svg(W, 404, `<path d="M${x0 - 14} ${base}H${x1 + 14}" stroke="${HAIR}" stroke-width="1"/>` + boegen + punkte + kopf);
  }
  // Was zuerst entschieden werden muss: die Entscheidungen, an denen am meisten hängt.
  const zu = document.querySelector('[data-zuerst]');
  if (zu) {
    const n = +(zu.dataset.zuerst || 10); const top = [...entscheide].filter((e) => e.grad > 0).sort((a, b) => b.grad - a.grad || a.nr - b.nr).slice(0, n);
    zu.innerHTML = `<table><thead><tr><th>Nr.</th><th>Entscheidung</th><th>Frage</th><th>Daran hängen</th><th>Seite</th></tr></thead><tbody>${top.map((e) => `<tr><td>${e.nr}</td><td><b>${e.kurz || e.id}</b></td><td>${e.frage}</td><td>${e.grad} andere</td><td>${e.seite}</td></tr>`).join('')}</tbody></table>`;
  }

  // Verweise: <span data-nr="leitidee"></span> wird «Entscheidung 1», <span data-seite-von="bildnachweis"></span> wird die Seitenzahl.
  document.querySelectorAll('[data-nr]').forEach((el) => { const e = entscheide.find((x) => x.id === el.dataset.nr); el.textContent = e ? `Entscheidung ${e.nr}` : '??'; });
  document.querySelectorAll('[data-seite-von]').forEach((el) => {
    const e = entscheide.find((x) => x.id === el.dataset.seiteVon); const t = document.getElementById(el.dataset.seiteVon); const pg = t && t.closest('.page');
    el.textContent = e ? e.seite : pg ? pg.dataset.seite : '??';
  });

  // Quellen: auf welchen Seiten wird eine Studie gebraucht, und eine Fusszeile, die sie auf der Seite beim Namen nennt.
  const stSeiten = new Map(); const proSeite = new Map();
  const notiere = (id, el, genannt) => {
    const pg = el.closest('.page'); if (!pg || !regMap.has(id)) return; const n = +pg.dataset.seite;
    if (!stSeiten.has(id)) stSeiten.set(id, new Set()); stSeiten.get(id).add(n);
    if (!proSeite.has(pg)) proSeite.set(pg, new Map()); const m = proSeite.get(pg); m.set(id, m.get(id) || genannt);
  };
  document.querySelectorAll('[data-studie]').forEach((el) => idListe(el.dataset.studie).forEach((id, i) => notiere(id, el, el.dataset.name != null && i === 0)));
  entscheide.forEach((e) => e.studien.forEach((id) => notiere(id, e.el, true)));
  document.querySelectorAll('.sl__s').forEach((td) => { td.textContent = [...(stSeiten.get(td.dataset.sid) || [])].sort((a, b) => a - b).join(', '); });
  const quellenSeite = document.getElementById('quellen') && document.getElementById('quellen').closest('.page');
  proSeite.forEach((m, pg) => {
    if (pg.querySelector('.foot') || pg.querySelector('table.sl')) return;
    const offen = [...m].filter(([, genannt]) => !genannt).map(([id]) => regMap.get(id)).sort((a, b) => a.nr - b.nr);
    if (!offen.length) return;
    const zeig = offen.slice(0, 7).map((x) => `<b>${x.nr}</b> ${studieKurz(x)}`).join(' · ');
    const rest = offen.length > 7 ? ` · und ${offen.length - 7} weitere` : '';
    pg.insertAdjacentHTML('beforeend', `<p class="foot foot--st">${zeig}${rest}${quellenSeite ? ` · alle Quellen ab Seite ${quellenSeite.dataset.seite}` : ''}</p>`);
  });

  // Bildnachweis: nur Bilder, die im Heft wirklich vorkommen.
  const bn = document.querySelector('[data-bildnachweis]');
  if (bn && window.CREDITS) {
    const used = new Set();
    document.querySelectorAll('image, img').forEach((im) => { const h = im.getAttribute('href') || im.getAttribute('src') || ''; const m = h.match(/bilder\/([a-z0-9-]+)\.jpg/); if (m) used.add(m[1]); });
    const rows = window.CREDITS.filter((c) => used.has(c.datei));
    bn.innerHTML = `<table class="bn"><thead><tr><th>Bild</th><th>Titel bei Wikimedia Commons</th><th>Von</th><th>Lizenz</th><th>Im Heft steht es für</th></tr></thead><tbody>${rows.map((c) => `<tr><td>${c.datei}</td><td>${c.titel}</td><td>${c.von}</td><td>${c.lizenz}</td><td>${c.fuer}</td></tr>`).join('')}</tbody></table>`;
  }

  // Inhaltsverzeichnis
  const toc = document.querySelector('[data-toc]');
  if (toc) toc.innerHTML = kapitel.map((k) => k.teil ? `<p class="toc__teil">${k.teil}</p>` : `<p class="toc__k"><span>${two(k.nr)}</span><span>${k.name}</span><span>${k.seite}</span></p>`).join('');

  // Übersichtstabellen füllen
  uebPages.forEach((sec, i) => {
    const part = entscheide.slice(i * rowsPerPage, (i + 1) * rowsPerPage);
    const kopf = sec.querySelector('.eyebrow') ? sec.querySelector('.eyebrow').outerHTML : '';
    const num = sec.querySelector('.num') ? sec.querySelector('.num').outerHTML : '';
    sec.innerHTML = `${kopf}<h1>${i === 0 ? 'Alle Entscheidungen auf einen Blick' : 'Alle Entscheidungen, Fortsetzung'}</h1>
      <table class="ueb"><thead><tr><th>Nr.</th><th>Frage</th><th>Wege</th><th>Empfehlung</th><th>Studien</th><th>Seite</th><th>Deine Wahl</th></tr></thead><tbody>
      ${part.map((e) => `<tr><td>${e.nr}</td><td>${e.frage}</td><td>${e.wege}</td><td>${e.empf}</td><td>${e.studien.length ? stZahl(e.studien) : '–'}</td><td>${e.seite}</td><td class="ueb__wahl"></td></tr>`).join('')}
      </tbody></table>${num}`;
  });
  window.__info = { seiten: pages.length, kapitel: kapitel.filter((k) => k.nr).length, entscheide: entscheide.length, studien: stNr, ohneStudien, ohneZiel, ohneKurz, haengtFehler, studienFehler: [...studienFehler] };
  window.__ready = true;
}
