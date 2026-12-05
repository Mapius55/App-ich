// Die Masse der App und ihre Bausteine.
// Eine Quelle für alles: Das Heft «Gestaltungsprinzipien» und die App-Bilder lesen dieselben Zahlen.
// Wer hier eine Zahl ändert, ändert jede Zeichnung. Keine Zeichnung darf eine eigene Zahl erfinden.
const MASS = {
  B: 390, H: 844,                       // Bezugstelefon in Punkt
  oben: 59, unten: 34,                  // gehört dem System: Insel oben, Heim-Strich unten
  rand: 24,                             // Seitenrand links und rechts
  reihe: [4, 8, 12, 16, 24, 32, 48],    // jede Lücke ist eine dieser Zahlen
  tipp: 56,                             // kleinste Tippfläche: erste Rasterzahl über 9,2 mm
  zeichen: { gross: 28, mittel: 24, klein: 18 },
  strich: { haar: 1.1, klein: 1.9, zeichen: 2.4, leise: 2.0, laut: 3.2, linie: 3.6 },
  // Sechs Grössen, jede eine Textgrösse von Apple: Caption 2, Footnote, Subhead, Headline, Title 2, Title 1
  schrift: { rubrik: 11, klein: 13, text: 15, titel: 17, kopf: 22, zahl: 28 },
  zeile: { rubrik: 13, klein: 18, text: 20, titel: 22, kopf: 28, zahl: 34 },
  gewicht: { normal: 400, stark: 650 },
  radius: { bild: 12, blatt: 24 },
  rubrikY: 72,                          // die Rubrik steht auf jedem Bildschirm auf derselben Höhe
  leiste: { y: 790, feld: 24 },         // drei Zeichen in 24er-Feldern, vier gleiche Lücken, 8 über dem Heim-Bereich
  spalte: { y0: 422, schritt: 64 },     // Herz, Kommentar, Merken: ab halber Höhe abwärts
  hauptY: 728, hauptOhneY: 772,         // Mitte des Hauptschritts: mit Leiste, ohne Leiste
  autorY: 728,                          // Mitte der Zeile «wer und was als Nächstes»: der Hauptschritt des Reels
  satzY: 692,                           // Grundlinie des Satzes zum Bild
  schleier: 0.6,                        // so dunkel ist das Foto unter weisser Schrift mindestens
  hand: { haar: 0.9, strich: 0.5, zeichen: 0.18, schnitt: 0.8, ecke: 1.1 }, // Ausschlag der Hand in Punkt
  bewegung: { zeichen: 0.1, blatt: 0.3, buch: 0.6, ruhig: 0.2 },           // Sekunden. Was man oft tut, ist kurz. Nur das Buch nimmt sich Zeit.
                                                                           // Gesetztes (Wort, Zeichen) steht in 0,1 da, Gezogenes (Linie, Kreis) zieht sich in 0,3.
  vorlage: { strich: 3.6, rand: 1, wort: 'kopf', zeichen: 24, jeBild: 3, schleier: 0.45 }, // Wort, Linie, Kreis auf einem Video: Strich wie die Linie eines Tages
  buch: { b: 110, h: 210 },                                                // Verhältnis eines Reise-Notizbuchs in Millimetern: fast das des Telefons
};
MASS.sicherUnten = MASS.H - MASS.unten;                                         // 810
MASS.leiste.luecke = (MASS.B - 3 * MASS.leiste.feld) / 4;                       // 79,5
MASS.leiste.xs = [0, 1, 2].map((i) => MASS.leiste.luecke + MASS.leiste.feld / 2 + i * (MASS.leiste.feld + MASS.leiste.luecke));
MASS.leiste.oben = MASS.leiste.y - MASS.tipp / 2;                               // 762
// Die App hat vier Orte (Start, Entdecken, Treffen, Ich): dieselben Felder, fünf gleiche Lücken.
MASS.leiste.vier = { luecke: (MASS.B - 4 * MASS.leiste.feld) / 5 };             // 58,8
MASS.leiste.vier.xs = [0, 1, 2, 3].map((i) => MASS.leiste.vier.luecke + MASS.leiste.feld / 2 + i * (MASS.leiste.feld + MASS.leiste.vier.luecke));
MASS.spalte.x = MASS.B - MASS.rand - MASS.zeichen.gross / 2;                    // 352: rechte Kante auf dem Rand
MASS.spalte.ys = [0, 1, 2].map((i) => MASS.spalte.y0 + i * MASS.spalte.schritt);
MASS.mmJePunkt = 25.4 * 6.1 * 9 / Math.hypot(19.5, 9) / 390;                     // gerechnet: 6,1 Zoll, 19,5 zu 9, 390 Punkt breit

const AB = (() => {
  const M = MASS, GRAU = '#8494A3', SOFT = '#EEF2F5', DUNKEL = '#08101A', PAPIER = '#F1EADD', KRAFT = '#C9A878';
  const HANDSCHRIFT = "'Nothing You Could Do', cursive";
  let n = 0;
  const hz = (s) => hash(String(s));

  // ---------- Kontrast nach WCAG 2, gerechnet statt geschätzt ----------
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const hell = (h) => { const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const kontrast = (a, b) => { const x = hell(a), y = hell(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  /** Farbe `oben` mit Deckkraft a über `unten`. */
  const misch = (oben, a, unten) => '#' + rgb(oben).map((v, i) => Math.round(v * a + rgb(unten)[i] * (1 - a)).toString(16).padStart(2, '0')).join('');

  // ---------- Schrift: sechs Grössen, zwei Gewichte ----------
  const ART = { rubrik: { weight: 650, ls: 1.3 }, klein: {}, text: {}, titel: { weight: 650, ls: -0.2 }, kopf: { weight: 650, ls: -0.4 }, zahl: { weight: 650, ls: -0.8 } };
  const t = (x, y, s, art = 'text', o = {}) => txt(x, y, s, { size: M.schrift[art], lh: M.zeile[art], ...ART[art], ...(o.stark ? { weight: M.gewicht.stark } : {}), ...o });
  const rubrik = (s, o = {}) => t(M.rand, M.rubrikY, s, 'rubrik', o);
  /** Von Hand geschrieben: nur im Notizbuch, wo der Text dir gehört. */
  const hand = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-family="${HANDSCHRIFT}" font-size="${o.size ?? 22}" fill="${o.fill ?? INK}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.rot ? ` transform="rotate(${o.rot} ${x} ${y})"` : ''}${o.opacity != null ? ` opacity="${o.opacity}"` : ''}>${esc(s)}</text>`;

  // ---------- Die Hand: nichts ist gerade, aber die Hand ist ruhig ----------
  /** Ein Strich von Hand entlang d. Breite schwankt leicht, die Mitte treibt um `wackel` Punkt. */
  const gezogen = new Map(); // derselbe Strich wird nur einmal gerechnet
  function zieh(d, o = {}) {
    const w = o.w ?? M.strich.zeichen, key = [d, w, o.spitz, o.spitzLen, o.wackel, o.schritt, o.glatt, o.seed, M.hand.strich].join('|');
    if (!gezogen.has(key)) gezogen.set(key, brush(d, { w: w / 0.86, profile: 'gleich', taper: o.spitz ?? [false, false], taperLen: o.spitzLen ?? 12, wobble: o.wackel ?? M.hand.strich, step: o.schritt ?? 2, smooth: o.glatt ?? 2, seed: o.seed }));
    const p = gezogen.get(key);
    return `<path d="${p}" fill="${o.c ?? INK}"${o.opacity != null ? ` opacity="${o.opacity}"` : ''}/>`;
  }
  /** Gerade gemeint, von Hand gezogen: Die Enden sitzen nie genau auf einer Höhe, der Strich läuft dünn aus. */
  function strecke(x0, y0, x1, y1, o = {}) {
    const L = Math.hypot(x1 - x0, y1 - y0) || 1, r = rng(hz(`g${x0},${y0},${x1},${y1}`)), k = Math.min(1, L / 240);
    const nx = -(y1 - y0) / L, ny = (x1 - x0) / L, a = (r() - 0.5) * 1.6 * k, b = (r() - 0.5) * 1.6 * k;
    return zieh(`M${f1(x0 + nx * a)} ${f1(y0 + ny * a)}L${f1(x1 + nx * b)} ${f1(y1 + ny * b)}`, { wackel: Math.min(M.hand.haar, 0.2 + L / 420), schritt: 4, glatt: 2, spitz: [false, L > 40], spitzLen: 14, ...o });
  }
  const haar = (x0, y, x1, c = HAIR) => strecke(x0, y + 0.5, x1, y + 0.5, { w: M.strich.haar, c });
  /** Weiche Kurve durch Punkte. */
  function kurve(P, zu = true) {
    const k = P.length, at = (i) => (zu ? P[(i + k) % k] : P[Math.max(0, Math.min(k - 1, i))]);
    let d = `M${f1(P[0][0])} ${f1(P[0][1])}`;
    for (let i = 0; i < (zu ? k : k - 1); i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
    }
    return d + (zu ? 'Z' : '');
  }
  /** Eine Fläche wie mit der Schere geschnitten: keine Ecke sitzt genau, keine Kante ist gerade. Gibt den Pfad zurück. */
  function schnitt(x, y, w, h, o = {}) {
    const rr = rng(hz(o.seed ?? `s${x},${y},${w},${h}`)), r = Math.min(o.r ?? M.radius.bild, w / 2, h / 2), ek = o.ecke ?? M.hand.ecke;
    const j = () => (rr() - 0.5) * 2 * ek;
    const A = [x + j(), y + j()], B = [x + w + j(), y + j()], C = [x + w + j(), y + h + j()], D = [x + j(), y + h + j()];
    const d = `M${A[0] + r} ${A[1]}L${B[0] - r} ${B[1]}Q${B[0]} ${B[1]} ${B[0]} ${B[1] + r}L${C[0]} ${C[1] - r}Q${C[0]} ${C[1]} ${C[0] - r} ${C[1]}L${D[0] + r} ${D[1]}Q${D[0]} ${D[1]} ${D[0]} ${D[1] - r}L${A[0]} ${A[1] + r}Q${A[0]} ${A[1]} ${A[0] + r} ${A[1]}Z`;
    const pts = sample(d, o.schritt ?? (r < 8 ? 3 : 5)); pts.pop();
    const k = pts.length, nz = smoothNoise(rr, o.amp ?? M.hand.schnitt);
    return kurve(pts.map((p, i) => { const a = pts[(i - 1 + k) % k], b = pts[(i + 1) % k], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, off = nz(i / k); return [p[0] - dy / l * off, p[1] + dx / l * off]; }), true);
  }
  const flaeche = (x, y, w, h, fill, o = {}) => `<path d="${schnitt(x, y, w, h, o)}" fill="${fill}"${o.opacity != null ? ` opacity="${o.opacity}"` : ''}/>`;
  /** Umriss einer geschnittenen Fläche, von Hand nachgezogen. */
  const rahmen = (x, y, w, h, o = {}) => zieh(schnitt(x, y, w, h, o), { w: o.w ?? M.strich.klein, c: o.c ?? INK, wackel: 0.15, schritt: 2, glatt: 1 });
  /** Ein Foto, von Hand ausgeschnitten. `ueber` liegt mit im Ausschnitt (Schleier, Schrift). */
  function bild(name, x, y, w, h, o = {}) {
    const id = 'bk' + ++n;
    return `<defs><clipPath id="${id}"><path d="${schnitt(x, y, w, h, o)}"/></clipPath></defs><g clip-path="url(#${id})">${img(name, x - 3, y - 3, w + 6, h + 6)}${o.ueber ?? ''}</g>`;
  }
  /** Das Foto oben am Bildschirm: Die untere Kante ist von Hand geschnitten. */
  function kopfbild(name, h, ueber = '', o = {}) {
    const id = 'kb' + ++n, rr = rng(hz('kb' + name + h)), nz = smoothNoise(rr, o.amp ?? 1.5), schief = (rr() - 0.5) * 3.2, P = [];
    for (let x = 396; x >= -6; x -= 8) P.push([x, h + nz((x + 6) / 402) + schief * (x / 390 - 0.5)]);
    return `<defs><clipPath id="${id}"><path d="M-6 -6H396${P.map((p) => `L${f1(p[0])} ${f1(p[1])}`).join('')}Z"/></clipPath></defs><g clip-path="url(#${id})">${img(name, 0, 0, 390, h + 6)}${ueber}</g>`;
  }
  /** Ein Ring von Hand. */
  const ring = (cx, cy, r, o = {}) => (o.fill ? dot(cx, cy, r, o.fill, o.seed ?? `r${cx},${cy}`) : '') + zieh(blob(cx, cy, r, o.seed ?? `r${cx},${cy}`), { w: o.w ?? M.strich.zeichen, c: o.c ?? INK, wackel: 0, schritt: Math.max(0.6, r / 6), glatt: 1 });

  // ---------- Telefon ----------
  function tel(inner, o = {}) {
    const id = 'ab' + ++n;
    return `<svg viewBox="-5 -5 400 854" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${INK}">
<defs><clipPath id="${id}"><rect width="390" height="844" rx="48"/></clipPath></defs>
<rect x="-3" y="-3" width="396" height="850" rx="51" fill="#1B2A3A"/>
<g clip-path="url(#${id})"><rect width="390" height="844" fill="${o.bg ?? '#fff'}"/>${inner}</g>
<rect x="150" y="12" width="90" height="26" rx="13" fill="#0d1117"/></svg>`;
  }
  const heim = (c = INK) => `<rect x="135" y="830" width="120" height="4" rx="2" fill="${c}" opacity=".8"/>`;

  // ---------- Zeichen: im 24er-Feld, jeder Zug einzeln von Hand. Einmal gezeichnet, überall gleich. ----------
  const ZEICHEN = {
    haus: ['M2.8 11.8L12 3.6L21.2 11.8', 'M5.8 9.8V20.2H18.2V9.8'],
    spiel: ['M6.6 3.6L19.8 12L6.6 20.4Z'],
    berg: ['M1.6 20L9 4.4L13.8 11.6L16.2 8.2L22.4 20'],
    kreis: [blob(12, 12, 8.8, 'ich')],
    herz: ['M12 20.4C12 20.4 3.6 15.2 3.6 9.3C3.6 6.4 5.8 4.3 8.4 4.3C9.9 4.3 11.2 5.1 12 6.3C12.8 5.1 14.1 4.3 15.6 4.3C18.2 4.3 20.4 6.4 20.4 9.3C20.4 15.2 12 20.4 12 20.4Z'],
    blase: ['M4 6.6C4 5.2 5.2 4 6.6 4H17.4C18.8 4 20 5.2 20 6.6V14.2C20 15.6 18.8 16.8 17.4 16.8H10.6L6.4 20.4V16.7C5 16.5 4 15.4 4 14.2Z'],
    merken: ['M6.5 3.8H17.5V20.4L12 16.4L6.5 20.4Z'],
    lupe: [blob(10.5, 10.5, 6.4, 'lupe'), 'M15.4 15.4L20.5 20.5'],
    plus: ['M12 5V19', 'M5 12H19'],
    weiter: ['M9 5.5L15.5 12L9 18.5'],
    hoch: ['M12 19.5V5', 'M5.5 11.5L12 5L18.5 11.5'],
    haken: ['M5 12.5L10 17.5L19.5 7'],
    hinaus: ['M7.5 16.5L17 7', 'M9.5 7H17V14.5'],
    mikro: ['M9 6.5C9 2.6 15 2.6 15 6.5V11.5C15 15.4 9 15.4 9 11.5Z', 'M5.5 11.5C5.5 20.2 18.5 20.2 18.5 11.5', 'M12 18V21'],
    foto: ['M4 5.5H20V18.5H4Z', 'M4.6 16L9.6 11L13 14.4L15.4 12.6L19.4 16'],
    wort: ['M5.5 6.5V5H18.5V6.5', 'M12 5V19.5', 'M9.5 19.5H14.5'],
    stift: ['M5 19L6.2 14.6L15.8 5L19 8.2L9.4 17.8Z', 'M13.6 7.2L16.8 10.4'],
    zu: ['M6 6L18 18', 'M18 6L6 18'],
    linie: ['M4.4 18.8C8.2 15.4 11.6 13.6 14.2 10.6C16 8.6 17.6 7 19.6 5.2'],
    ring: ['M6.6 8.6C9.4 3.8 17.4 4 19.8 9.6C22 15 17.6 20.4 12 20.2C6.2 20 2.8 14.6 4.8 9.6C6.2 6 9.8 3.6 14.4 3.2'],
    // Nur in der App: Ton an, Ton aus, Lied, Farbstimmung.
    ton: ['M3.6 9.6H7.4L12.4 5.2V18.8L7.4 14.4H3.6Z', 'M15.6 9.2C17 10.8 17 13.2 15.6 14.8', 'M18.2 6.6C20.9 9.6 20.9 14.4 18.2 17.4'],
    stumm: ['M3.6 9.6H7.4L12.4 5.2V18.8L7.4 14.4H3.6Z', 'M16 9.4L21 14.6', 'M21 9.4L16 14.6'],
    note: [blob(7, 17.4, 2.7, 'note1'), blob(16.6, 15.6, 2.7, 'note2'), 'M9.6 17.2V6L19.2 4V15.4'],
    filter: [blob(9.2, 9.4, 5.4, 'f1'), blob(14.8, 9.4, 5.4, 'f2'), blob(12, 14.6, 5.4, 'f3')],
  };
  /** o.c Farbe · o.voll gefüllt · o.punkte drei Punkte in der Blase · o.w Strich in Punkt · o.rand dunkler Rand für helle Fotos */
  function ikon(name, cx, cy, gr = M.zeichen.mittel, o = {}) {
    const k = gr / 24, c = o.c ?? INK, w = (o.w ?? (gr >= 24 ? M.strich.zeichen : M.strich.klein)) / k;
    const zug = (d, col, ww, op) => zieh(d, { w: ww, c: col, wackel: M.hand.zeichen, schritt: 0.6, glatt: 2, opacity: op, seed: hz('z' + name + d.length) });
    const lage = (col, ww, op) => ZEICHEN[name].map((d) => zug(d, col, ww, op)).join('');
    let s = o.rand ? lage(DUNKEL, w + 2 / k, 0.55) : '';
    const fuell = name === 'herz' ? RED : c;
    if (o.voll) s += `<path d="${ZEICHEN[name][0]}" fill="${fuell}"/>` + lage(fuell, w);
    else s += lage(c, w);
    if (o.punkte) s += [8.4, 12, 15.6].map((x, i) => dot(x, 10.4, 1.2, c, 'bp' + i)).join('');
    if (name === 'foto') s += dot(15.4, 9, 1.3, c, 'sonne');
    return `<g transform="translate(${f1(cx - gr / 2)} ${f1(cy - gr / 2)}) scale(${k.toFixed(4)})">${s}</g>`;
  }

  // ---------- Leiste unten: drei Zeichen, vier gleiche Lücken. Wo du bist, ist der Strich dicker. Kein Punkt, kein Wort. ----------
  function leiste(aktiv, dunkel) {
    const L = M.leiste, on = dunkel ? WHITE : INK, off = dunkel ? '#C9CED3' : GRAU;
    return (dunkel ? '' : `<rect x="0" y="${L.oben}" width="${M.B}" height="${M.H - L.oben}" fill="#fff"/>` + haar(0, L.oben, M.B))
      + ['spiel', 'berg', 'kreis'].map((nm, i) => ikon(nm, L.xs[i], L.y, L.feld, { c: i === aktiv ? on : off, w: i === aktiv ? M.strich.laut : M.strich.leise })).join('') + heim(on);
  }

  // ---------- Auf dem Foto: Schrift steht nur dort, wo der Schleier mindestens so dunkel ist, wie das Mass verlangt ----------
  const stufen = (id, S) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${S.map(([p, a]) => `<stop offset="${(p * 100).toFixed(1)}%" stop-color="${DUNKEL}" stop-opacity="${a}"/>`).join('')}</linearGradient></defs>`;
  /** Schleier unten: bei y1 ist er so dunkel, wie das Mass verlangt, darunter dunkler. */
  function schleier(y0, y1, a1 = M.schleier, a2 = 0.82, bis = M.H) {
    const id = 'sl' + ++n;
    return stufen(id, [[0, 0], [(y1 - y0) / (bis - y0), a1], [1, a2]]) + `<rect x="0" y="${y0}" width="${M.B}" height="${bis - y0}" fill="url(#${id})"/>`;
  }
  /** Schleier oben: bis unter die Rubrik voll, dann läuft er aus. */
  function dach(o = {}) {
    const voll = o.voll ?? 84, aus = o.aus ?? 176, a = o.a ?? M.schleier, id = 'dc' + ++n;
    return stufen(id, [[0, a + 0.08], [voll / aus, a], [1, 0]]) + `<rect x="0" y="0" width="${M.B}" height="${aus}" fill="url(#${id})"/>`;
  }
  /** Leichter Schleier ohne Schrift darin, nur damit eine Kante oder die Uhr des Systems nicht ausfrisst. */
  const hauch = (y0, y1, a0, a1) => shade(y0, y1, `rgba(8,16,26,${a0})`, `rgba(8,16,26,${a1})`);
  const decke = (x, y, w, h, a = M.schleier + 0.02) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${DUNKEL}" opacity="${a}"/>`;

  const mensch = (x, y, ini, o = {}) => dot(x, y, o.r ?? 10, o.fill ?? WHITE, 'm' + ini) + txt(x, y + (o.r ?? 10) * 0.36, ini, { size: (o.r ?? 10) * 0.84, weight: 650, fill: o.ink ?? INK, anchor: 'middle' });
  /** Runder Knopf mit Wort daneben: der Hauptschritt eines weissen Bildschirms. */
  const knopf = (y, label, sub, o = {}) => dot(M.rand + 16, y, 16, o.fill ?? INK, 'k' + label) + ikon(o.zeichen ?? 'weiter', M.rand + 16.5, y, 18, { c: WHITE, w: 2.4 })
    + t(M.rand + 48, y + (sub ? -3 : 6), label, 'titel') + (sub ? t(M.rand + 48, y + 15, sub, 'klein', { fill: o.subFill ?? INK3 }) : '');

  /** Die Linie liegt fein über dem Foto, das Foto bleibt ganz. */
  function linie(form, x0, x1, base, hh) {
    const fk = formKeys(form, x0, x1, base, hh);
    return ridge([{ x: -30, y: base, k: 't' }, { x: x0, y: base, k: 't' }, ...fk.keys, { x: 430, y: base, k: 't' }]);
  }
  const zug = (d, c = WHITE, w = M.strich.linie) => stroke(d, { w, profile: 'gleich', taper: [false, false], fill: c, wobble: 0.25 });

  // ---------- Reel: Antworten rechts, wer und wo unten ----------
  // Die Spur ist ein Entwurf, keine echte Aufzeichnung. Hin über Kehren, zurück auf dem anderen Weg.
  const SPUR = [[.10, .94], [.15, .87], [.19, .80], [.27, .76], [.32, .68], [.38, .62], [.45, .58], [.55, .54], [.43, .49], [.56, .44], [.44, .39], [.58, .34],
    [.47, .29], [.60, .24], [.66, .18], [.74, .13], [.82, .08], [.88, .17], [.90, .29], [.85, .40], [.78, .50], [.70, .59], [.61, .66], [.49, .72], [.37, .80], [.24, .87], [.13, .93]];
  const FOTOS = [['r13-1', 4], ['r13-2', 10], ['r13-3', 16]]; // Foto und Stelle auf der Spur
  function spur(x, y, w, h, o = {}) {
    const r = rng(o.seed ?? 21), amp = o.amp ?? 1, P = (o.punkte ?? SPUR).map(([a, b]) => [x + a * w, y + b * h]);
    const bis = o.bis ?? P.length - 1, pts = [];
    for (let i = 0; i < bis; i++) {
      const [a, b] = P[i], [c, d] = P[i + 1], k = Math.max(2, Math.round(Math.hypot(c - a, d - b) / (o.schritt ?? 5)));
      for (let j = 0; j < k; j++) { const u = j / k; pts.push([a + (c - a) * u + (r() - 0.5) * amp, b + (d - b) * u + (r() - 0.5) * amp]); }
    }
    pts.push(P[bis]);
    return { d: 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'), P };
  }
  /** Herz, Kommentar, Merken. Leer heisst aus, gefüllt heisst an. Keine Zahl. Auf dem Foto mit dunklem Rand. */
  function spalte(o = {}) {
    const x = o.x ?? M.spalte.x, ys = o.ys ?? M.spalte.ys, gr = M.zeichen.gross, c = o.c ?? WHITE, rand = o.rand ?? true;
    return ikon('herz', x, ys[0], gr, { c, rand, voll: o.herz ?? true }) + ikon('blase', x, ys[1], gr, { c, rand, punkte: o.geschrieben ?? true }) + ikon('merken', x, ys[2], gr, { c, rand, voll: o.gemerkt ?? false });
  }
  /** Wer es war und was als Nächstes kommt: eine Zeile, eine Tippfläche. */
  function autor(o = {}) {
    const y = o.y ?? M.autorY, x = M.rand;
    if (o.weiter === '') return mensch(x + 20, y, o.ini ?? 'AC', { r: 20 }) + t(x + 52, y + 6, o.name ?? 'Andri C.', 'titel', { fill: WHITE });
    return mensch(x + 20, y, o.ini ?? 'AC', { r: 20 }) + t(x + 52, y - 4, o.name ?? 'Andri C.', 'titel', { fill: WHITE })
      + t(x + 52, y + 15, o.weiter ?? 'Nächstes: Sa 5. Dez, Skitour', 'klein', { fill: WHITE }) + ikon('weiter', o.pfeilX ?? 258, y + 10.5, 12, { c: WHITE, w: 1.8 });
  }
  /** Wo bin ich: ein Punkt je Bild, der letzte ist die Strecke. Gefüllt heisst gesehen, leer und dunkler heisst kommt noch. */
  function weg(punkte, akt, o = {}) {
    const y = o.y ?? M.autorY, schritt = 14, rechts = o.rechts ?? M.B - M.rand, x0 = o.mitte != null ? o.mitte - (punkte - 1) * schritt / 2 : rechts - 3.6 - (punkte - 1) * schritt;
    let s = '';
    for (let i = 0; i < punkte; i++) { const x = x0 + i * schritt;
      s += i <= akt ? dot(x, y, 3.7, WHITE, 'wg' + i) : dot(x, y, 3.5, 'rgba(8,16,26,.5)', 'wg' + i) + ring(x, y, 3.1, { w: 1.3, c: WHITE, seed: 'wg' + i }); }
    return s;
  }

  return { M, GRAU, SOFT, DUNKEL, PAPIER, KRAFT, HANDSCHRIFT, kontrast, misch, t, rubrik, hand, zieh, strecke, haar, kurve, schnitt, flaeche, rahmen, bild, kopfbild, ring, tel, heim, ZEICHEN, ikon, leiste,
    schleier, dach, hauch, decke, mensch, knopf, linie, zug, SPUR, FOTOS, spur, spalte, autor, weg };
})();
