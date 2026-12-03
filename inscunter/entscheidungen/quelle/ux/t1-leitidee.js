// Teil 1 · Skizzen zur Leitidee (Varianten A, B, C).
// Alles Skizzen: Sie zeigen die Richtung, nicht das fertige Design.

// ====================== Variante A · Die Linie ======================

SCREENS.A1 = () => {
  const d = ridge([{ x: -30, y: 472, k: 't' }, { x: 44, y: 468, k: 't' }, { x: 238, y: 198, k: 'g' }, { x: 336, y: 470, k: 't' }, { x: 396, y: 372, k: 'g' }, { x: 456, y: 470, k: 't' }]);
  const m1 = ridge([{ x: 44, y: 468, k: 't' }, { x: 238, y: 198, k: 'g' }, { x: 336, y: 470, k: 't' }]);
  const m2 = ridge([{ x: 336, y: 470, k: 't' }, { x: 396, y: 372, k: 'g' }, { x: 456, y: 470, k: 't' }]);
  return phone(
    wordmark(24, 60, 24, INK, RED) + caps(366, 78, 'DO 3. DEZ', { anchor: 'end', fill: INK3 })
    + clipTo(m1, 472, img('r02', 30, 150, 320, 330))
    + clipTo(m2, 472, img('p03', 320, 340, 160, 140))
    + stroke(d, { w: 12.5, profile: byHeight(472, 198), taper: [false, false], fill: INK })
    + caps(238, 160, 'SA 5. DEZ · 06:42', { anchor: 'middle' }) + `<path d="M238 168V184" stroke="${INK}" stroke-width="1"/>`
    + caps(366, 350, 'SO 10:00', { anchor: 'end', fill: INK3 })
    + crowd(d, [[100, 'LD'], [130, 'NC'], [158, 'LB'], [184, 'AC']], 12, INK, WHITE)
    + dot(30, 440, 14, INK, 'du') + caps(30, 500, 'JETZT', { anchor: 'middle', fill: INK3 })
    + caps(24, 536, 'DEINE EINLADUNG FÜR SAMSTAG', { fill: INK3 })
    + txt(24, 580, 'Skitour\nDreibündenstein', { size: 38, weight: 750, ls: -1.3, lh: 40 })
    + txt(24, 652, 'Talstation Brambrüesch · 4 Std · 780 Hm', { size: 15, fill: INK2 })
    + txt(24, 674, '4 gehen schon. 2 Plätze sind frei.', { size: 15, fill: INK2 })
    + dot(52, 730, 27, RED, 'cta') + txt(92, 727, 'Ich komm mit', { size: 21, weight: 700, ls: -0.3 })
    + txt(92, 748, 'Dein Punkt geht mit auf die Linie.', { size: 12.5, fill: INK3 })
    + txt(366, 734, 'Später', { size: 15, weight: 600, fill: INK2, anchor: 'end' })
    + miniLine(798, INK3, INK3),
  );
};

SCREENS.A4 = () => {
  const d = ridge([{ x: -30, y: 372, k: 't' }, { x: 26, y: 368, k: 't' }, { x: 236, y: 150, k: 'g' }, { x: 330, y: 372, k: 't' }, { x: 430, y: 372, k: 't' }]);
  const m = ridge([{ x: 26, y: 368, k: 't' }, { x: 236, y: 150, k: 'g' }, { x: 330, y: 372, k: 't' }]);
  const tick = (x, y, on) => on ? `<path d="${brush(`M${x - 5} ${y}L${x - 1.5} ${y + 4.5}L${x + 6} ${y - 5}`, { w: 3.2, profile: 'gleich', step: 1, smooth: 1, wobble: 0.2, taperLen: 4 })}" fill="${INK}"/>` : `<circle cx="${x}" cy="${y}" r="5.5" fill="none" stroke="${INK3}" stroke-width="1.3"/>`;
  const item = (x, y, s, on) => tick(x + 6, y - 4, on) + txt(x + 20, y, s, { size: 13.5, fill: on ? INK3 : INK });
  return phone(
    caps(24, 78, 'SCHNEE · FRÜHSCHICHT', { fill: INK3 }) + txt(24, 110, 'Skitour Dreibündenstein', { size: 25, weight: 750, ls: -0.7 })
    + clipTo(m, 374, img('r02', 10, 110, 340, 270))
    + stroke(d, { w: 12, profile: byHeight(372, 150), taper: [false, false], fill: INK })
    + crowd(d, [[84, 'LD'], [114, 'NC'], [142, 'LB'], [168, 'AC']], 12, INK, WHITE) + dot(196, yAt(d, 196) - 19, 13, RED, 'ich')
    + caps(236, 126, 'SA 06:42', { anchor: 'middle' })
    + caps(24, 404, 'DAVOR') + caps(214, 404, 'DABEI', { fill: INK3 }) + caps(306, 404, 'DANACH', { fill: INK3 })
    + `<path d="M24 414H196" stroke="${INK}" stroke-width="2.2"/><path d="M214 414H288" stroke="${HAIR}" stroke-width="2.2"/><path d="M306 414H366" stroke="${HAIR}" stroke-width="2.2"/>`
    + txt(24, 452, 'Treffpunkt', { size: 12.5, fill: INK3 }) + txt(24, 474, 'Talstation Brambrüesch, 06:42', { size: 17, weight: 650, ls: -0.2 })
    + txt(24, 496, 'Bus 1 ab Bahnhof 06:18. Luca fährt ab Domat/Ems.', { size: 13.5, fill: INK2 })
    + `<path d="M24 518H366" stroke="${HAIR}" stroke-width="1"/>`
    + txt(24, 546, 'Mitnehmen', { size: 12.5, fill: INK3 })
    + item(24, 572, 'Felle', true) + item(120, 572, 'LVS, Schaufel, Sonde', true) + item(24, 598, 'Harscheisen', false) + item(160, 598, 'Tee für alle', false)
    + `<path d="M24 620H366" stroke="${HAIR}" stroke-width="1"/>`
    + txt(24, 648, 'Dabei', { size: 12.5, fill: INK3 }) + txt(24, 670, '4 Stunden, 780 Höhenmeter, Tempo zum Reden', { size: 15, weight: 600 })
    + txt(24, 692, 'Am Berg ist die App still: nur Treffpunkt, Leute, Notfall.', { size: 13.5, fill: INK2 })
    + `<path d="M24 714H366" stroke="${HAIR}" stroke-width="1"/>`
    + `<circle cx="48" cy="772" r="21" fill="none" stroke="${INK}" stroke-width="1.6"/>` + tick(48, 772, true) + txt(84, 769, 'Du bist dabei', { size: 20, weight: 700, ls: -0.3 }) + txt(84, 790, 'mit Ladina, Nina, Luca und Andri', { size: 12.5, fill: INK3 })
    + txt(366, 776, 'Absagen', { size: 14, weight: 600, fill: INK2, anchor: 'end' }),
  );
};

SCREENS.A2 = () => {
  const d = ridge([{ x: -30, y: 722, k: 't' }, { x: 84, y: 718, k: 't' }, { x: 286, y: 610, k: 'g' }, { x: 342, y: 722, k: 't' }, { x: 430, y: 722, k: 't' }]);
  return phone(
    img('r07', 0, 0, 390, 844) + shade(0, 150, 'rgba(11,24,38,.55)', 'rgba(11,24,38,0)') + shade(360, 844, 'rgba(11,24,38,0)', 'rgba(11,24,38,.93)')
    + txt(24, 80, '3 von 7 · heute', { size: 14, weight: 600, fill: WHITE })
    + person(42, 470, 17, 'AC', WHITE, INK) + txt(68, 476, 'Andri Caduff', { size: 16, weight: 650, fill: WHITE })
    + txt(24, 512, 'Das neue Problem in der Ecke. Am Donnerstag\nversuchen wir es zusammen.', { size: 15, fill: WHITE, lh: 21 })
    + stroke(d, { w: 10, profile: byHeight(722, 610), taper: [false, false], fill: WHITE })
    + caps(286, 588, 'DO 18:15 · KLETTERHALLE', { anchor: 'middle', fill: WHITE })
    + crowd(d, [[176, 'LB'], [204, 'MR'], [232, 'FB']], 11, WHITE, INK)
    + `<circle cx="40" cy="696" r="12" fill="none" stroke="${WHITE}" stroke-width="1.6" stroke-dasharray="3.5 3.5" opacity="0.85"/>` + caps(40, 748, 'DU', { anchor: 'middle', fill: WHITE, opacity: 0.8 })
    + dot(50, 796, 24, RED, 'cta2') + txt(86, 793, 'Ich komm mit', { size: 20, weight: 700, fill: WHITE, ls: -0.3 })
    + txt(86, 813, 'Noch 3 Plätze · zum ersten Mal willkommen', { size: 12.5, fill: WHITE, opacity: 0.8 }),
    { bg: '#0B1826', ink: WHITE },
  );
};

SCREENS.A3 = () => {
  const keys = [{ x: -24, y: 404, k: 't' }, { x: 52, y: 346, k: 'g' }, { x: 88, y: 402, k: 't' }, { x: 152, y: 306, k: 'g' }, { x: 196, y: 402, k: 't' }, { x: 262, y: 262, k: 'g' }, { x: 308, y: 404, k: 't' }];
  const past = ridge(keys);
  const sel = ridge([{ x: 196, y: 402, k: 't' }, { x: 262, y: 262, k: 'g' }, { x: 308, y: 404, k: 't' }]);
  const next = ridge([{ x: 308, y: 404, k: 't' }, { x: 326, y: 402, k: 't' }, { x: 380, y: 318, k: 'g' }, { x: 430, y: 404, k: 't' }]);
  return phone(
    person(52, 110, 30, 'LD', INK, WHITE) + txt(96, 106, 'Ladina D.', { size: 24, weight: 750, ls: -0.6 })
    + txt(96, 128, 'Chur · leitet die Frühschicht', { size: 14, fill: INK2 })
    + txt(24, 196, '23 Mal draussen', { size: 34, weight: 750, ls: -1 }) + txt(24, 220, 'mit 31 verschiedenen Leuten, seit März', { size: 14, fill: INK2 })
    + clipTo(sel, 404, img('r02', 186, 240, 130, 170))
    + stroke(past, { w: 9, profile: byHeight(404, 262), taper: [false, false], fill: INK })
    + stroke(next, { w: 5, profile: 'gleich', taper: [true, false], fill: INK, opacity: 0.32 })
    + `<circle cx="152" cy="282" r="8" fill="${WHITE}" stroke="${INK}" stroke-width="2.4"/><circle cx="262" cy="238" r="8" fill="${WHITE}" stroke="${INK}" stroke-width="2.4"/>`
    + caps(52, 426, '12. SEP', { anchor: 'middle', fill: INK3 }) + caps(152, 426, '17. OKT', { anchor: 'middle', fill: INK3 }) + caps(262, 426, '28. NOV', { anchor: 'middle' }) + caps(366, 426, 'SA', { anchor: 'end', fill: INK3 })
    + txt(24, 462, 'Ihr wart 2 Mal zusammen draussen.', { size: 14, weight: 600 })
    + `<path d="M24 486H366" stroke="${HAIR}" stroke-width="1"/>`
    + caps(24, 516, 'SA 28. NOV · AUF DER LINIE') + txt(24, 548, 'Skitour Brambrüesch', { size: 24, weight: 700, ls: -0.5 })
    + txt(24, 572, 'mit Nina, Luca, Andri und dir', { size: 15, fill: INK2 })
    + img('r13-3', 24, 592, 104, 78, 'clip-path="inset(0 round 6)"') + img('r02', 136, 592, 104, 78, 'clip-path="inset(0 round 6)"') + txt(254, 636, '2 Reels von\ndiesem Tag', { size: 13, fill: INK2, lh: 17 })
    + `<path d="M24 696H366" stroke="${HAIR}" stroke-width="1"/>`
    + caps(24, 726, 'VOR IHR', { fill: INK3 }) + txt(24, 752, 'Sa 06:42 · Skitour Dreibündenstein', { size: 17, weight: 650, ls: -0.2 })
    + dot(44, 798, 20, RED, 'cta3') + txt(74, 804, 'Ich komm mit', { size: 18, weight: 700, ls: -0.3 }),
  );
};

// ====================== Variante B · Das Fenster ======================

SCREENS.B1 = () => {
  const route = 'M30 596C84 588 150 580 204 556C252 534 286 506 310 468C326 442 338 420 352 398';
  return phone(
    img('r02', 0, 0, 390, 844) + shade(0, 150, 'rgba(11,24,38,.5)', 'rgba(11,24,38,0)') + shade(540, 844, 'rgba(11,24,38,0)', 'rgba(11,24,38,.92)')
    + wordmark(24, 60, 24, WHITE, '#FF7A66')
    + stroke(route, { w: 7, profile: 'gleich', fill: WHITE, wobble: 1.6 }) + `<circle cx="356" cy="384" r="10" fill="${WHITE}"/>`
    + caps(346, 362, 'DREIBÜNDENSTEIN', { anchor: 'end', fill: WHITE }) + caps(30, 624, 'START', { fill: WHITE })
    + `<circle cx="374" cy="392" r="3.4" fill="#fff"/><circle cx="374" cy="406" r="3.4" fill="#fff" opacity=".45"/><circle cx="374" cy="420" r="3.4" fill="#fff" opacity=".45"/>`
    + txt(24, 690, 'SA 06:42', { size: 54, weight: 800, fill: WHITE, ls: -2.4 })
    + txt(24, 724, 'Skitour Dreibündenstein', { size: 24, weight: 700, fill: WHITE, ls: -0.5 })
    + txt(24, 746, 'Ladina hat den Weg eingezeichnet. 4 gehen, 2 frei.', { size: 13.5, fill: WHITE, opacity: 0.86 })
    + dot(50, 798, 24, RED, 'ctab') + txt(88, 805, 'Ich komm mit', { size: 20, weight: 700, fill: WHITE, ls: -0.3 }),
    { bg: '#0B1826', ink: WHITE },
  );
};

SCREENS.B2 = () => {
  const ring = 'M150 468C196 440 262 452 280 504C296 552 252 606 190 606C132 606 96 566 108 518C114 494 130 478 156 466';
  return phone(
    img('r07', 0, 0, 390, 844) + shade(0, 150, 'rgba(11,24,38,.5)', 'rgba(11,24,38,0)') + shade(520, 844, 'rgba(11,24,38,0)', 'rgba(11,24,38,.92)')
    + txt(24, 80, '3 von 7 · heute', { size: 14, weight: 600, fill: WHITE })
    + stroke(ring, { w: 6, profile: 'gleich', fill: WHITE, wobble: 1.8 })
    + caps(196, 428, 'DAS NEUE PROBLEM', { fill: WHITE, anchor: 'middle' })
    + person(42, 646, 17, 'AC', WHITE, INK) + txt(68, 652, 'Andri Caduff', { size: 16, weight: 650, fill: WHITE })
    + txt(24, 710, 'DO 18:15', { size: 34, weight: 800, fill: WHITE, ls: -1.2 }) + txt(186, 710, 'Bouldern', { size: 20, weight: 650, fill: WHITE })
    + txt(24, 734, 'Andri hat eingekreist, worum es geht. Noch 3 Plätze.', { size: 13.5, fill: WHITE, opacity: 0.86 })
    + dot(50, 794, 24, RED, 'ctab2') + txt(86, 801, 'Ich komm mit', { size: 20, weight: 700, fill: WHITE, ls: -0.3 }),
    { bg: '#0B1826', ink: WHITE },
  );
};

SCREENS.B3 = () => {
  const win = (name, x, y, w, h, label, line) => img(name, x, y, w, h, 'clip-path="inset(0 round 8)"')
    + stroke(line, { w: 4.5, profile: 'gleich', fill: WHITE, wobble: 1.2 })
    + caps(x + 10, y + h - 12, label, { fill: WHITE });
  return phone(
    person(52, 110, 30, 'LD', INK, WHITE) + txt(96, 106, 'Ladina D.', { size: 24, weight: 750, ls: -0.6 })
    + txt(96, 128, 'Chur · 23 Mal draussen', { size: 14, fill: INK2 })
    + win('r02', 24, 170, 166, 280, '28. NOV', 'M40 420C80 380 120 350 172 300')
    + win('r17', 200, 170, 166, 200, '12. SEP', 'M214 340C260 330 300 300 352 250')
    + win('r13-2', 200, 380, 166, 250, '30. AUG', 'M222 606C262 560 300 540 340 470')
    + win('r13-3', 24, 460, 166, 170, '2. AUG', 'M40 600C80 580 110 560 160 520')
    + caps(24, 672, 'ALS NÄCHSTES', { fill: INK3 }) + txt(24, 700, 'Sa 06:42 · Skitour Dreibündenstein', { size: 17, weight: 650, ls: -0.2 })
    + dot(44, 752, 20, RED, 'ctab3') + txt(74, 758, 'Ich komm mit', { size: 18, weight: 700, ls: -0.3 }),
  );
};

// ====================== Variante C · Der Himmel ======================

const SKY = { bg: '#B9C8D6', ink: '#2B3949', ink2: '#44566A', dot: '#B5480F', land: '#A9BACB' };

SCREENS.C1 = () => {
  const hz = ridge([{ x: -30, y: 372, k: 't' }, { x: 40, y: 366, k: 't' }, { x: 150, y: 300, k: 'g' }, { x: 196, y: 330, k: 't' }, { x: 262, y: 286, k: 'g' }, { x: 330, y: 360, k: 't' }, { x: 430, y: 352, k: 't' }]);
  const pts = sample(hz, 3);
  const land = 'M' + pts.map((p) => f1(p[0]) + ' ' + f1(p[1])).join('L') + 'L430 844L-30 844Z';
  const row = (y, t, title, sub) => txt(24, y, t, { size: 26, weight: 800, ls: -0.8 }) + txt(128, y - 9, title, { size: 16.5, weight: 650, ls: -0.2 }) + txt(128, y + 11, sub, { size: 13, fill: SKY.ink2 }) + `<path d="M24 ${y + 30}H366" stroke="${SKY.ink}" stroke-width="1" opacity=".22"/>`;
  return phone(
    wordmark(24, 60, 24, SKY.ink, SKY.dot) + caps(366, 78, 'CHUR · FÖHN, 6°', { anchor: 'end', fill: SKY.ink2 })
    + txt(24, 168, 'Hell bis\n16:41.', { size: 60, weight: 800, ls: -2.6, lh: 58 })
    + `<path d="${land}" fill="${SKY.land}"/>` + stroke(hz, { w: 8, profile: byHeight(372, 286), taper: [false, false], fill: SKY.ink })
    + [[70, 396], [118, 416], [176, 388], [232, 404], [286, 392], [330, 420]].map(([x, y], i) => dot(x, y, 6.5, i === 2 ? SKY.dot : SKY.ink, 'o' + i)).join('')
    + caps(24, 452, 'JETZT DRAUSSEN: 6 LEUTE, 2 TREFFEN', { fill: SKY.ink })
    + row(514, '18:15', 'Bouldern nach Feierabend', 'Kletterhalle Chur · 4 gehen')
    + row(586, '19:00', 'Schrauber-Abend', 'Domat/Ems · 2 Plätze frei')
    + row(658, 'SA', 'Skitour Dreibündenstein', '06:42 · klar ab 07:50, −8°')
    + `<rect x="24" y="760" width="86" height="10" rx="5" fill="${SKY.ink}"/><rect x="114" y="760" width="86" height="10" rx="5" fill="#fff"/><rect x="204" y="760" width="76" height="10" rx="5" fill="#3C444B"/><rect x="284" y="760" width="82" height="10" rx="5" fill="#0B1020"/>`
    + caps(24, 792, 'MORGEN', { fill: SKY.ink }) + caps(114, 792, 'TAG', { fill: SKY.ink2 }) + caps(204, 792, 'DÄMMERUNG', { fill: SKY.ink2 }) + caps(366, 792, 'NACHT', { fill: SKY.ink2, anchor: 'end' }),
    { bg: SKY.bg, ink: SKY.ink },
  );
};

SCREENS.C2 = () => phone(
  img('r02', 0, 0, 390, 640) + shade(0, 150, 'rgba(11,24,38,.5)', 'rgba(11,24,38,0)') + shade(430, 640, 'rgba(11,24,38,0)', 'rgba(11,24,38,.6)')
  + txt(24, 80, '1 von 7 · heute', { size: 14, weight: 600, fill: WHITE })
  + person(42, 566, 17, 'LD', WHITE, INK) + txt(68, 572, 'Ladina D.', { size: 16, weight: 650, fill: WHITE })
  + txt(24, 606, 'Erste Spur heute, der Schnee trägt.', { size: 15, fill: WHITE })
  + `<rect x="0" y="632" width="390" height="212" fill="#F3F6F8"/>`
  + caps(24, 664, 'SAMSTAG WIRD SO', { fill: '#566069' })
  + txt(24, 702, 'Klar ab 07:50, −8°', { size: 28, weight: 800, ls: -0.9, fill: '#1F2B37' })
  + txt(24, 726, 'Skitour Dreibündenstein · 06:42 · 2 Plätze frei', { size: 13.5, fill: '#454F59' })
  + dot(50, 790, 24, '#D9530C', 'ctac2') + txt(86, 797, 'Ich komm mit', { size: 20, weight: 700, fill: '#1F2B37', ls: -0.3 }),
  { bg: '#0B1826', ink: WHITE },
);

SCREENS.C3 = () => {
  const r = rng(77); let marks = '';
  const months = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  const tones = [SKY.ink, SKY.dot, '#FFFFFF', '#0B1020'];
  months.forEach((m, i) => {
    const y = 318 + i * 32;
    marks += caps(24, y + 4, m, { fill: SKY.ink2 });
    const n = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 3][i];
    for (let dday = 0; dday < 31; dday++) {
      const x = 48 + dday * 10.3;
      if (dday >= n) continue;
      const out = i >= 2 && r() < (i >= 5 && i <= 8 ? 0.22 : 0.11);
      if (out) marks += `<path d="${brush(`M${x} ${y + 7}L${x + (r() - 0.5) * 2} ${y - 13}`, { w: 4.6, profile: 'gleich', seed: i * 40 + dday, wobble: 0.3, step: 1.5, smooth: 0, taperLen: 5 })}" fill="${tones[Math.floor(r() * tones.length)]}"/>`;
      else marks += `<circle cx="${x}" cy="${y}" r="1.1" fill="${SKY.ink}" opacity=".35"/>`;
    }
  });
  return phone(
    person(52, 110, 30, 'LD', SKY.ink, SKY.bg) + txt(96, 106, 'Ladina D.', { size: 24, weight: 750, ls: -0.6 })
    + txt(96, 128, 'Chur · leitet die Frühschicht', { size: 14, fill: SKY.ink2 })
    + txt(24, 216, '41 Tage\ndraussen', { size: 46, weight: 800, ls: -1.8, lh: 46 })
    + caps(366, 262, '2026', { anchor: 'end', fill: SKY.ink2 })
    + marks
    + txt(24, 726, 'Ein Strich pro Tag draussen.\nDie Farbe ist der Himmel an dem Tag.', { size: 12.5, fill: SKY.ink2, lh: 17 })
    + dot(44, 792, 20, SKY.dot, 'ctac3') + txt(74, 798, 'Sa mitkommen', { size: 18, weight: 700, ls: -0.3 }),
    { bg: SKY.bg, ink: SKY.ink },
  );
};

// ====================== Zeichnungen fürs Heft ======================

/** Das Prinzip der Linie, mit Nummern wie auf der Anatomie-Seite im Logo-Handbuch. */
SCREENS.Aprinzip = () => {
  const base = 250;
  const past = ridge([{ x: 10, y: base, k: 't' }, { x: 70, y: 214, k: 'g' }, { x: 104, y: base, k: 't' }, { x: 170, y: 176, k: 'g' }, { x: 214, y: base, k: 't' }, { x: 262, y: 222, k: 'g' }, { x: 290, y: base, k: 't' }, { x: 350, y: base - 2, k: 't' }]);
  const now = ridge([{ x: 350, y: base - 2, k: 't' }, { x: 420, y: base - 4, k: 't' }, { x: 610, y: 70, k: 'g' }, { x: 700, y: base, k: 't' }]);
  const offer = ridge([{ x: 700, y: base, k: 't' }, { x: 740, y: base - 2, k: 't' }, { x: 850, y: 150, k: 'g' }, { x: 910, y: base, k: 't' }, { x: 990, y: base, k: 't' }]);
  // Die Linie eines anderen Menschen: Sie kommt von woanders, geht den Anstieg mit und trennt sich wieder.
  const np = sample(now, 3).filter((p) => p[0] > 470 && p[0] < 672);
  const off = np.map((p, i) => { const a = np[Math.max(0, i - 1)], b = np[Math.min(np.length - 1, i + 1)]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] + ((b[1] - a[1]) / l) * 15, p[1] - ((b[0] - a[0]) / l) * 15]; });
  const other = `M300 96C352 104 400 150 ${f1(off[0][0] - 30)} ${f1(off[0][1] - 10)}S${f1(off[0][0] - 8)} ${f1(off[0][1] - 2)} ${f1(off[0][0])} ${f1(off[0][1])}` + off.slice(1).map((p) => `L${f1(p[0])} ${f1(p[1])}`).join('') + `C${f1(off[off.length - 1][0] + 20)} ${f1(off[off.length - 1][1] + 26)} 760 196 800 168`;
  const n = (x, y, k) => `<circle cx="${x}" cy="${y}" r="9" fill="#fff" stroke="${INK}" stroke-width="1"/>` + txt(x, y + 3.6, k, { size: 10, weight: 650, anchor: 'middle' });
  return `<svg viewBox="0 0 1000 300" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${INK}">
    ${stroke(past, { w: 7, profile: byHeight(base, 150), taper: [true, false], fill: INK, opacity: 0.38 })}
    ${stroke(now, { w: 11, profile: byHeight(base, 70), taper: [false, false], fill: INK })}
    ${stroke(offer, { w: 5.5, profile: 'gleich', taper: [false, true], fill: INK, opacity: 0.38 })}
    ${stroke(other, { w: 6.5, profile: 'gleich', fill: '#E9A48B', smooth: 5 })}
    ${dot(170, 156, 8, RED, 'p1')}
    ${dot(372, 222, 15, RED, 'jetzt')}
    ${crowd(now, [[486, 'LD'], [516, 'NC'], [546, 'LB']], 11, INK, WHITE)}
    ${caps(170, 276, 'HINTER DIR', { anchor: 'middle', fill: INK3 })}${caps(372, 276, 'JETZT', { anchor: 'middle' })}${caps(610, 276, 'SAMSTAG', { anchor: 'middle' })}${caps(850, 276, 'EINE EINLADUNG', { anchor: 'middle', fill: INK3 })}
    ${n(372, 190, 1)}${n(610, 30, 2)}${n(500, 150, 3)}${n(704, 150, 4)}${n(170, 126, 5)}${n(850, 120, 6)}${n(318, 70, 7)}
  </svg>`;
};

/** Das Prinzip des Fensters: ein Foto, von Hand beschriftet. */
SCREENS.Bprinzip = () => {
  const river = 'M150 410C210 380 250 372 310 352C380 328 430 320 470 286C500 262 520 238 560 214';
  return `<svg viewBox="0 0 720 450" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${INK}">
    <defs><clipPath id="bp"><rect width="720" height="450" rx="10"/></clipPath></defs>
    <g clip-path="url(#bp)"><image href="bilder/p02.jpg" x="0" y="0" width="720" height="450" preserveAspectRatio="xMidYMid slice"/>
    <rect width="720" height="450" fill="rgba(11,24,38,.18)"/></g>
    ${stroke(river, { w: 8, profile: 'gleich', fill: WHITE, wobble: 2 })}
    ${dot(146, 414, 15, RED, 'tp')}
    ${stroke('M520 150C552 132 600 138 612 172C622 204 590 232 552 228C520 224 500 196 508 170', { w: 5, profile: 'gleich', fill: WHITE, wobble: 1.6 })}
    ${caps(176, 420, 'TREFFPUNKT 09:15', { fill: WHITE, size: 12 })}${caps(624, 180, 'AUSSTIEG', { fill: WHITE, size: 12 })}
  </svg>`;
};

/** Das Prinzip des Himmels: Der Grund folgt dem Tag draussen. Farben aus dem Logo-Handbuch. */
SCREENS.Cprinzip = () => {
  const bands = [['Föhnfenster', '#B9C8D6', '#2B3949', '07 Uhr'], ['Bergweg', '#FFFFFF', '#1B2A3A', '11 Uhr'], ['Hochnebel', '#D7DCE0', '#4A545F', '14 Uhr'], ['Lärchen im Oktober', '#D4952A', '#271D12', '16 Uhr'], ['Schiefer nach Regen', '#3C444B', '#CFD6DB', '17 Uhr'], ['Sternennacht', '#0B1020', '#C9D4E6', '22 Uhr']];
  const w = 1000 / bands.length; let out = '';
  const hz = ridge([{ x: -10, y: 190, k: 't' }, { x: 120, y: 184, k: 't' }, { x: 330, y: 96, k: 'g' }, { x: 420, y: 150, k: 't' }, { x: 560, y: 70, k: 'g' }, { x: 700, y: 176, k: 't' }, { x: 820, y: 140, k: 'g' }, { x: 900, y: 186, k: 't' }, { x: 1010, y: 182, k: 't' }]);
  const line = brush(hz, { w: 8, profile: byHeight(190, 70), taper: [false, false] });
  bands.forEach(([name, bg, ink, time], i) => {
    out += `<defs><clipPath id="cb${i}"><rect x="${i * w}" y="0" width="${w}" height="260"/></clipPath></defs>`
      + `<rect x="${i * w}" y="0" width="${w + 0.5}" height="260" fill="${bg}"/>`
      + `<g clip-path="url(#cb${i})"><path d="${line}" fill="${ink}"/></g>`
      + caps(i * w + 12, 24, time.toUpperCase(), { fill: ink })
      + txt(i * w + 12, 244, name, { size: 11.5, weight: 600, fill: ink });
  });
  return `<svg viewBox="0 0 1000 260" xmlns="${NS}" font-family="Inter, sans-serif"><defs><clipPath id="cpr"><rect width="1000" height="260" rx="8"/></clipPath></defs><g clip-path="url(#cpr)">${out}</g><rect x=".5" y=".5" width="999" height="259" rx="8" fill="none" stroke="${HAIR}"/></svg>`;
};

// ====================== Befund und Empfehlung ======================

/** Der Prototyp als Schema: lauter Kästen. */
SCREENS.T1_kaesten = () => {
  const G = '#E3E9EF', G2 = '#C9D4DE';
  const box = (x, y, w, h, r = 14, f = G) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
  const bar = (x, y, w, f = G2) => `<rect x="${x}" y="${y}" width="${w}" height="9" rx="4.5" fill="${f}"/>`;
  const card = (y) => box(20, y, 350, 204) + box(20, y, 350, 112, 14, G2) + bar(36, y + 132, 180, INK3) + bar(36, y + 154, 250) + bar(36, y + 176, 120) + box(282, y + 160, 72, 30, 15, INK3);
  return phone(
    mark(22, 58, 44, INK, RED) + box(300, 62, 30, 30, 15) + box(338, 62, 30, 30, 15)
    + [0, 1, 2, 3].map((i) => box(20 + i * 88, 122, 80, 32, 16, i === 0 ? INK3 : G)).join('')
    + card(176) + card(396) + card(616)
    + `<rect x="0" y="760" width="390" height="84" fill="#fff"/>` + hair(0, 760, 390)
    + [0, 1, 2, 3, 4].map((i) => `<circle cx="${39 + i * 78}" cy="792" r="11" fill="${i === 0 ? INK3 : G2}"/>` + bar(24 + i * 78, 812, 30, i === 0 ? INK3 : G)).join(''),
  );
};

/** Die Empfehlung in einem Bild: Linie als Form, Zeichnen im Foto, Grund nach dem Himmel. */
SCREENS.T1_kombi = () => {
  const d = ridge([{ x: -30, y: 472, k: 't' }, { x: 44, y: 468, k: 't' }, { x: 238, y: 198, k: 'g' }, { x: 336, y: 470, k: 't' }, { x: 396, y: 372, k: 'g' }, { x: 456, y: 470, k: 't' }]);
  const m1 = ridge([{ x: 44, y: 468, k: 't' }, { x: 238, y: 198, k: 'g' }, { x: 336, y: 470, k: 't' }]);
  const route = 'M96 452C132 440 150 410 172 386C196 360 196 330 214 300C224 282 230 262 236 240';
  return phone(
    wordmark(24, 60, 24, SKY.ink, SKY.dot) + caps(366, 78, 'DO 3. DEZ · FÖHN, 6°', { anchor: 'end', fill: SKY.ink2 })
    + clipTo(m1, 472, img('r02', 30, 150, 320, 330))
    + stroke(route, { w: 4.6, profile: 'gleich', fill: WHITE, wobble: 1.3 })
    + stroke(d, { w: 12.5, profile: byHeight(472, 198), taper: [false, false], fill: SKY.ink })
    + caps(238, 160, 'SA 5. DEZ · 06:42', { anchor: 'middle' }) + `<path d="M238 168V184" stroke="${SKY.ink}" stroke-width="1"/>`
    + crowd(d, [[100, 'LD'], [130, 'NC'], [158, 'LB'], [184, 'AC']], 12, SKY.ink, SKY.bg)
    + dot(30, 440, 14, SKY.dot, 'duk') + caps(30, 500, 'JETZT', { anchor: 'middle', fill: SKY.ink2 })
    + caps(24, 536, 'DEINE EINLADUNG FÜR SAMSTAG', { fill: SKY.ink2 })
    + txt(24, 580, 'Skitour\nDreibündenstein', { size: 38, weight: 750, ls: -1.3, lh: 40 })
    + txt(24, 652, 'Ladina hat den Aufstieg eingezeichnet.', { size: 15, fill: SKY.ink2 })
    + txt(24, 674, '4 gehen schon. 2 Plätze sind frei.', { size: 15, fill: SKY.ink2 })
    + dot(52, 730, 27, SKY.dot, 'ctak') + txt(92, 727, 'Ich komm mit', { size: 21, weight: 700, ls: -0.3 })
    + txt(92, 748, 'Dein Punkt geht mit auf die Linie.', { size: 12.5, fill: SKY.ink2 })
    + miniLine(798, SKY.ink2, SKY.dot),
    { bg: SKY.bg, ink: SKY.ink },
  );
};

// ---------- Das Mass der Linie: vier Orte, sonst nirgends (Schaubild) ----------
(() => {
  const W = 150, H = 236; let n = 0;
  const bar = (x, y, w, h = 5, c = HAIR, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(2, h / 2)}" fill="${c}" ${o}/>`;
  const rahmen = (x, inner, bg = '#fff') => { const id = 'vo' + ++n; return `<g transform="translate(${x} 0)"><defs><clipPath id="${id}"><rect width="${W}" height="${H}" rx="18"/></clipPath></defs><g clip-path="url(#${id})"><rect width="${W}" height="${H}" fill="${bg}"/>${inner}</g><rect width="${W}" height="${H}" rx="18" fill="none" stroke="${INK}" stroke-width="1.3"/></g>`; };
  const unter = (x, t1, t2) => txt(x, 258, t1, { size: 12.5, weight: 700 }) + txt(x, 274, t2, { size: 10.5, fill: INK3 });
  SCREENS.T1_vierorte = () => {
    // 1 Treffen: ein Gipfel, darunter gesetzt
    const d1 = ridge([{ x: -6, y: 106, k: 't' }, { x: 26, y: 104, k: 't' }, { x: 92, y: 42, k: 'g' }, { x: 120, y: 106, k: 't' }, { x: 156, y: 106, k: 't' }]);
    const p1 = (x) => `<circle cx="${x}" cy="${f1(yAt(d1, x) - 7)}" r="4.2" fill="${INK}"/>`;
    const f1a = bar(14, 22, 34, 3, INK3)
      + stroke(d1, { w: 3.6, profile: 'gleich', wobble: 0.3, seed: 11, smooth: 2, taper: [false, false] })
      + p1(58) + p1(70) + p1(81) + dot(38, yAt(d1, 38) - 9, 5.4, RED, 'vo1')
      + bar(14, 126, 88, 8, INK) + bar(14, 141, 60, 4, INK3)
      + `<circle cx="21" cy="165" r="6.5" fill="none" stroke="${INK}" stroke-width="1.2"/>` + bar(34, 162, 46, 5, INK)
      + hair(14, 184, 136) + bar(14, 196, 22, 4, INK3) + bar(46, 195, 72, 5, INK2) + hair(14, 210, 136) + bar(14, 221, 22, 4, INK3) + bar(46, 220, 54, 5, INK2);
    // 2 Reel: ganze Fläche Bild, unten der kleine Weg
    const d2 = ridge([{ x: 112, y: 212, k: 't' }, { x: 126, y: 197, k: 'g' }, { x: 137, y: 212, k: 't' }]);
    const f2 = `<path d="M-4 150L34 96L58 126L98 62L154 132V240H-4Z" fill="#41576D"/><path d="M-4 176L40 142L74 164L118 128L154 150V240H-4Z" fill="#33475B"/>`
      + bar(14, 168, 78, 7, '#fff') + bar(14, 182, 50, 4, '#fff', 'opacity="0.65"')
      + `<circle cx="20" cy="212" r="6.5" fill="none" stroke="#fff" stroke-width="1.2"/><path d="M31 212H112" stroke="#fff" stroke-width="1"/>`
      + [44, 62, 80, 98].map((x) => `<path d="M${x} 208.5v7" stroke="#fff" stroke-width="1"/>`).join('')
      + stroke(d2, { w: 1.8, profile: 'gleich', wobble: 0.15, fill: '#fff', seed: 4, smooth: 1, taper: [false, false] })
      + dot(62, 212, 4.8, '#FF7A66', 'vo2');
    // 3 Profil: die Landschaft
    const d3 = ridge([{ x: -6, y: 100, k: 't' }, { x: 12, y: 98, k: 't' }, { x: 34, y: 72, k: 'g' }, { x: 48, y: 96, k: 't' }, { x: 76, y: 44, k: 'g' }, { x: 94, y: 94, k: 't' }, { x: 110, y: 64, k: 'g' }, { x: 122, y: 96, k: 't' }, { x: 137, y: 82, k: 'g' }, { x: 156, y: 100, k: 't' }]);
    const p3 = (x) => `<circle cx="${x}" cy="${f1(yAt(d3, x) - 6)}" r="3.4" fill="${INK}"/>`;
    const lichter = [18, 31, 47, 58, 71, 88, 99, 117, 131].map((x, i) => `<circle cx="${x}" cy="${107 + (i % 3) * 3}" r="1.3" fill="${INK3}"/>`).join('');
    const f3 = `<rect width="${W}" height="112" fill="#E9EEF3"/><path d="${d3}L156 118L-6 118Z" fill="#fff"/>`
      + stroke(d3, { w: 3, profile: 'gleich', wobble: 0.3, seed: 23, smooth: 2, taper: [false, false] })
      + p3(28) + p3(84) + p3(114) + dot(64, yAt(d3, 64) - 8, 4.8, RED, 'vo3') + lichter
      + bar(14, 134, 70, 8, INK) + bar(14, 149, 98, 4, INK3)
      + hair(14, 168, 136) + bar(14, 180, 60, 5, INK2) + bar(14, 191, 92, 4, HAIR) + hair(14, 206, 136) + bar(14, 218, 48, 5, INK2);
    // 4 Zeichen und Knopf: zwei Dinge, kein Bildschirm
    const B = window.BRAND.LOGO; const mw = 64, mh = mw * B.height / B.width;
    const f4 = `<rect x="27" y="18" width="96" height="96" rx="22" fill="#fff" stroke="${INK}" stroke-width="1.3"/>` + mark(27 + (96 - mw) / 2, 18 + (96 - mh) / 2, mw, INK, RED)
      + dot(40, 180, 15, RED, 'vo4') + bar(64, 175, 66, 9, INK);
    // Überall sonst: gesetzt
    const zeile = (y) => bar(14, y, 24, 4, INK3) + bar(48, y - 1, 74, 5, INK2) + bar(48, y + 10, 48, 4, HAIR);
    const f5 = bar(14, 24, 30, 3, INK3) + bar(14, 42, 96, 10, INK) + bar(14, 60, 62, 5, INK3)
      + hair(14, 84, 136) + zeile(98) + hair(14, 122, 136) + zeile(136) + hair(14, 160, 136) + zeile(174) + hair(14, 198, 136) + zeile(212);
    const x = (i) => 10 + i * 190;
    return svg(1000, 284,
      rahmen(x(0), f1a) + rahmen(x(1), f2, '#2A3B4D') + rahmen(x(2), f3) + `<g transform="translate(${x(3)} 0)">${f4}</g>`
      + `<path d="M${x(4) - 22} 6V276" stroke="${HAIR}" stroke-width="1"/>` + rahmen(x(4) + 20, f5)
      + unter(x(0), '1 · Treffen', 'Das nächste Treffen als ein Gipfel')
      + unter(x(1), '2 · Reel', 'Der kleine Weg am unteren Rand')
      + unter(x(2), '3 · Profil', 'Die Landschaft aus dem, was war')
      + unter(x(3), '4 · Zeichen und Knopf', 'Das Logo und der rote Punkt')
      + unter(x(4) + 20, 'Überall sonst', 'Gesetzte Schrift, viel Raum, keine Linie'));
  };
})();
