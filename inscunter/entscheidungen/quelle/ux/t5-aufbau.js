// Teil 5 · Skizzen zu Aufbau und Wegen.
// Alles Skizzen: Sie zeigen die Richtung, nicht das fertige Design.
(() => {
  const G = '#E3E9EF', G2 = '#C9D4DE', PALE = '#A9B6C3';
  const box = (x, y, w, h, r = 14, f = G) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
  const bar = (x, y, w, f = G2, h = 9) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${f}"/>`;
  /** Kreis mit dem Pinsel: ein Knopf, der noch nicht getippt ist. */
  const kreis = (x, y, r, c = INK, w = 2.6) => stroke(`M${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y - 0.4}`, { w, profile: 'gleich', fill: c, wobble: 0.5, step: 1.5, smooth: 2, taperLen: 6 });
  const plus = (x, y, s, c = INK) => stroke(`M${x - s} ${y}H${x + s}`, { w: 3, profile: 'gleich', fill: c, wobble: 0.3, step: 1.5, smooth: 1, taperLen: 4 }) + stroke(`M${x} ${y - s}V${y + s}`, { w: 3, profile: 'gleich', fill: c, wobble: 0.3, step: 1.5, smooth: 1, taperLen: 4 });
  const lupe = (x, y, c = INK) => kreis(x, y, 7, c, 2.2) + stroke(`M${x + 5.5} ${y + 5.5}L${x + 12} ${y + 12}`, { w: 2.6, profile: 'gleich', fill: c, wobble: 0.2, step: 1, smooth: 1, taperLen: 3 });
  const nr = (x, y, k) => `<circle cx="${x}" cy="${y}" r="10" fill="#fff" stroke="${INK}" stroke-width="1"/>` + txt(x, y + 3.8, k, { size: 10.5, weight: 650, anchor: 'middle' });
  /** Die Standard-Leiste: fünf Zeichen unten, als graues Schema. */
  const leisteStd = () => `<rect x="0" y="760" width="390" height="84" fill="#fff"/>` + hair(0, 760, 390)
    + [0, 1, 2, 3, 4].map((i) => `<circle cx="${39 + i * 78}" cy="792" r="11" fill="${i === 1 ? INK3 : G2}"/>` + bar(24 + i * 78, 812, 30, i === 1 ? INK3 : G)).join('');

  /** Weg C: Die Linie ist die Leiste. Links hinter dir, der Punkt ist jetzt, rechts vor dir. */
  function leiste(y, o = {}) {
    const c = o.c ?? INK, dc = o.dot ?? RED;
    const d = ridge([{ x: 20, y, k: 't' }, { x: 50, y: y - 12, k: 'g' }, { x: 70, y, k: 't' }, { x: 102, y: y - 22, k: 'g' }, { x: 126, y, k: 't' }, { x: 150, y: y - 9, k: 'g' }, { x: 166, y, k: 't' }, { x: 226, y: y - 2, k: 't' }, { x: 276, y: y - 28, k: 'g' }, { x: 300, y, k: 't' }, { x: 334, y: y - 13, k: 'g' }, { x: 352, y, k: 't' }, { x: 372, y, k: 't' }]);
    const on = o.on ?? 1; const w = (i) => (i === on ? 750 : 550); const f = (i) => (i === on ? c : (o.c2 ?? INK3));
    return stroke(d, { w: 3.6, profile: 'gleich', wobble: 0.3, fill: c, step: 1.5, smooth: 1 }) + dot(196, y - 11, 9, dc, 'ls' + y)
      + txt(24, y + 32, 'hinter dir', { size: 15, weight: w(0), fill: f(0) }) + txt(196, y + 32, 'jetzt', { size: 15, weight: w(1), anchor: 'middle', fill: f(1) }) + txt(366, y + 32, 'vor dir', { size: 15, weight: w(2), anchor: 'end', fill: f(2) });
  }

  /** Der Start, etwas gestaucht, damit unten Platz für die Navigation bleibt. */
  function inhalt() {
    const d = ridge([{ x: -30, y: 430, k: 't' }, { x: 44, y: 426, k: 't' }, { x: 232, y: 176, k: 'g' }, { x: 330, y: 428, k: 't' }, { x: 440, y: 428, k: 't' }]);
    const m = ridge([{ x: 44, y: 426, k: 't' }, { x: 232, y: 176, k: 'g' }, { x: 330, y: 428, k: 't' }]);
    return wordmark(24, 60, 24, INK, RED) + caps(366, 78, 'DO 3. DEZ', { anchor: 'end', fill: INK3 })
      + clipTo(m, 430, img('r02', 30, 130, 320, 310))
      + stroke(d, { w: 12, profile: byHeight(430, 176), taper: [false, false], fill: INK })
      + caps(232, 140, 'SA 5. DEZ · 06:42', { anchor: 'middle' }) + `<path d="M232 148V164" stroke="${INK}" stroke-width="1"/>`
      + crowd(d, [[96, 'LD'], [126, 'NC'], [154, 'LB'], [180, 'AC']], 12, INK, WHITE)
      + dot(30, 398, 14, RED, 'du5') + caps(30, 458, 'JETZT', { anchor: 'middle', fill: INK3 })
      + txt(24, 510, 'Skitour\nDreibündenstein', { size: 34, weight: 750, ls: -1.1, lh: 36 })
      + txt(24, 576, '4 gehen schon. 2 Plätze sind frei.', { size: 15, fill: INK2 })
      + cta(50, 640, 'Ich komm mit', { r: 26, size: 20 });
  }

  // ====================== Navigation ======================

  SCREENS.T5_navB = () => phone(inhalt() + hair(0, 730, 390)
    + txt(70, 790, 'Linie', { size: 19, weight: 750, anchor: 'middle' }) + stroke('M44 802C58 800 82 801 97 800', { w: 3.4, profile: 'gleich', wobble: 0.3, step: 1.5, smooth: 1, taperLen: 6 })
    + txt(195, 790, 'Reels', { size: 19, weight: 550, anchor: 'middle', fill: INK3 }) + txt(320, 790, 'Ich', { size: 19, weight: 550, anchor: 'middle', fill: INK3 }));

  SCREENS.T5_navC = () => phone(inhalt() + leiste(770));

  SCREENS.T5_navD = () => phone(inhalt() + dot(195, 784, 21, INK, 'navd'));

  /** Die Leiste von Weg C, vergrössert. */
  SCREENS.T5_navDetail = () => {
    const y = 120;
    const d = ridge([{ x: 40, y, k: 't' }, { x: 110, y: y - 26, k: 'g' }, { x: 150, y, k: 't' }, { x: 226, y: y - 50, k: 'g' }, { x: 282, y, k: 't' }, { x: 340, y: y - 20, k: 'g' }, { x: 376, y, k: 't' }, { x: 560, y: y - 3, k: 't' }, { x: 690, y: y - 66, k: 'g' }, { x: 746, y, k: 't' }, { x: 832, y: y - 30, k: 'g' }, { x: 876, y, k: 't' }, { x: 960, y, k: 't' }]);
    const zone = (x) => `<path d="M${x} 28V214" stroke="${INK3}" stroke-width="1" stroke-dasharray="3 5"/>`;
    return svg(1000, 232,
      zone(353) + zone(647)
      + stroke(d, { w: 8, profile: 'gleich', wobble: 0.5, fill: INK })
      + dot(500, y - 27, 22, RED, 'navdet')
      + txt(40, 168, 'hinter dir', { size: 27, weight: 700, ls: -0.5 }) + txt(500, 168, 'jetzt', { size: 27, weight: 700, ls: -0.5, anchor: 'middle' }) + txt(960, 168, 'vor dir', { size: 27, weight: 700, ls: -0.5, anchor: 'end' })
      + txt(40, 194, 'Profil · 9 Treffen', { size: 14.5, fill: INK2 }) + txt(500, 194, 'Start · dein nächstes Treffen', { size: 14.5, fill: INK2, anchor: 'middle' }) + txt(960, 194, 'Einladungen · 3 Zusagen', { size: 14.5, fill: INK2, anchor: 'end' })
      + nr(226, 42, 1) + nr(500, 42, 2) + nr(690, 28, 3) + nr(330, 206, 4) + nr(378, 60, 5),
    );
  };

  // ====================== Die Orte der App ======================

  SCREENS.T5_orte = () => {
    const b = 236;
    const past = ridge([{ x: 16, y: b, k: 't' }, { x: 92, y: b - 44, k: 'g' }, { x: 128, y: b, k: 't' }, { x: 196, y: b - 72, k: 'g' }, { x: 240, y: b, k: 't' }, { x: 290, y: b - 38, k: 'g' }, { x: 318, y: b, k: 't' }, { x: 380, y: b - 2, k: 't' }]);
    const now = ridge([{ x: 380, y: b - 2, k: 't' }, { x: 468, y: b - 4, k: 't' }, { x: 640, y: 72, k: 'g' }, { x: 716, y: b, k: 't' }]);
    const offer = ridge([{ x: 716, y: b, k: 't' }, { x: 748, y: b - 2, k: 't' }, { x: 824, y: b - 92, k: 'g' }, { x: 868, y: b, k: 't' }, { x: 920, y: b - 54, k: 'g' }, { x: 950, y: b, k: 't' }, { x: 990, y: b, k: 't' }]);
    return svg(1000, 290,
      stroke(past, { w: 7, profile: byHeight(b, 150), taper: [true, false], fill: INK, opacity: 0.38 })
      + stroke(now, { w: 11, profile: byHeight(b, 72), taper: [false, false], fill: INK })
      + stroke(offer, { w: 5.5, profile: 'gleich', taper: [false, true], fill: INK, opacity: 0.38 })
      + dot(196, b - 92, 8, RED, 'o1') + dot(410, b - 28, 15, RED, 'ojetzt')
      + crowd(now, [[516, 'LD'], [546, 'NC'], [576, 'LB']], 11, INK, WHITE)
      + plus(952, 44, 11)
      + caps(196, 268, 'HINTER DIR', { anchor: 'middle', fill: INK3 }) + caps(410, 268, 'JETZT', { anchor: 'middle' }) + caps(826, 268, 'VOR DIR', { anchor: 'middle', fill: INK3 })
      + nr(196, 112, 1) + nr(290, 172, 2) + nr(40, 208, 3)
      + nr(410, 174, 4) + nr(640, 40, 5) + nr(500, 148, 6) + nr(604, 200, 7)
      + nr(824, 114, 8) + nr(920, 152, 9) + nr(916, 44, 10),
    );
  };

  // ====================== Start ======================

  /** Start, wenn nichts ansteht: Die Linie ist flach, die nächste Einladung steht als blasser Berg da. */
  SCREENS.T5_startLeer = () => {
    const flat = 'M-30 436C40 434 120 437 204 435';
    const d = ridge([{ x: 204, y: 435, k: 't' }, { x: 226, y: 434, k: 't' }, { x: 322, y: 296, k: 'g' }, { x: 374, y: 436, k: 't' }, { x: 430, y: 436, k: 't' }]);
    return phone(
      wordmark(24, 60, 24, INK, RED) + caps(366, 78, 'DO 3. DEZ', { anchor: 'end', fill: INK3 })
      + txt(24, 186, 'Nichts\nvor dir.', { size: 56, weight: 800, ls: -2.3, lh: 56 })
      + stroke(d, { w: 6, profile: 'gleich', taper: [true, false], fill: INK, opacity: 0.3 })
      + stroke(flat, { w: 11, profile: 'gleich', taper: [false, true], fill: INK })
      + crowd(d, [[248, 'LD'], [268, 'NC'], [286, 'LB'], [303, 'AC']], 9.5, PALE, WHITE)
      + dot(150, 410, 14, RED, 'dul') + caps(150, 470, 'JETZT', { anchor: 'middle', fill: INK3 })
      + caps(322, 272, 'SA 06:42', { anchor: 'middle', fill: INK3 })
      + caps(24, 528, 'EINE EINLADUNG', { fill: INK3 })
      + txt(24, 566, 'Am Samstag gehen vier\nauf den Dreibündenstein.', { size: 25, weight: 700, ls: -0.6, lh: 30 })
      + txt(24, 632, 'Ladina lädt ein. 2 Plätze sind frei.', { size: 15, fill: INK2 })
      + cta(52, 700, 'Ich komm mit', { r: 27, size: 21, sub: 'Dein Punkt geht mit auf die Linie.' })
      + leiste(786),
    );
  };

  // ====================== Finden ======================

  SCREENS.T5_findA = () => phone(
    box(20, 64, 350, 44, 22) + `<circle cx="46" cy="85" r="8" fill="none" stroke="${INK3}" stroke-width="2.4"/><path d="M52 91L59 98" stroke="${INK3}" stroke-width="2.4" stroke-linecap="round"/>` + bar(70, 81, 120, G2)
    + [0, 1, 2, 3].map((i) => box(20 + i * 88, 124, 80, 32, 16, i === 1 ? INK3 : G)).join('')
    + [0, 1, 2, 3, 4].map((i) => { const y = 176 + i * 114; return box(20, y, 350, 102) + box(32, y + 13, 76, 76, 10, G2) + bar(122, y + 22, 160, INK3) + bar(122, y + 46, 210) + bar(122, y + 68, 90); }).join('')
    + leisteStd(),
  );

  SCREENS.T5_findB = () => {
    const pin = (x, y, f = INK3) => `<path d="M${x} ${y}C${x - 15} ${y - 20} ${x - 13} ${y - 38} ${x} ${y - 38}C${x + 13} ${y - 38} ${x + 15} ${y - 20} ${x} ${y}Z" fill="${f}"/><circle cx="${x}" cy="${y - 25}" r="5" fill="#fff"/>`;
    return phone(
      `<rect width="390" height="844" fill="${G}"/>`
      + `<path d="M-10 250C80 230 140 300 220 280S340 200 400 230" stroke="#fff" stroke-width="16" fill="none"/><path d="M120 -10C130 120 90 260 150 380S260 560 240 700" stroke="#fff" stroke-width="10" fill="none"/><path d="M-10 520C100 500 200 540 400 470" stroke="#fff" stroke-width="10" fill="none"/><path d="M300 -10C290 120 330 300 310 470" stroke="#fff" stroke-width="7" fill="none"/>`
      + `<path d="M-10 400C60 420 140 440 200 500S300 600 400 610" stroke="${G2}" stroke-width="22" fill="none"/>`
      + box(20, 60, 350, 44, 22, '#fff') + bar(70, 78, 120, G2)
      + pin(92, 222) + pin(168, 326) + pin(246, 262) + pin(312, 176) + pin(132, 470) + pin(290, 420) + pin(210, 560, INK) + pin(336, 540) + pin(70, 360) + pin(262, 348)
      + `<rect x="0" y="610" width="390" height="150" rx="22" fill="#fff"/>` + bar(170, 622, 50, G2, 5) + box(20, 644, 76, 76, 10, G2) + bar(110, 656, 170, INK3) + bar(110, 680, 220) + bar(110, 702, 100)
      + leisteStd(),
    );
  };

  /** Weg C: nach Zeit. Einen Tag auf der Linie antippen, darunter die Einladungen für diesen Tag. */
  SCREENS.T5_findC = () => {
    const y = 318; const xs = [40, 92, 144, 196, 248, 300, 352]; const tage = ['DO', 'FR', 'SA', 'SO', 'MO', 'DI', 'MI'];
    const woche = ridge([{ x: -20, y, k: 't' }, { x: 22, y, k: 't' }, { x: 44, y: y - 26, k: 'g' }, { x: 62, y, k: 't' }, { x: 112, y: y - 1, k: 't' }, { x: 146, y: y - 76, k: 'g' }, { x: 172, y, k: 't' }, { x: 198, y: y - 40, k: 'g' }, { x: 218, y, k: 't' }, { x: 284, y: y - 1, k: 't' }, { x: 302, y: y - 22, k: 'g' }, { x: 318, y, k: 't' }, { x: 410, y, k: 't' }]);
    const sa = ridge([{ x: 112, y: y - 1, k: 't' }, { x: 146, y: y - 76, k: 'g' }, { x: 172, y, k: 't' }]);
    const zeile = (yy, t, title, sub) => txt(24, yy, t, { size: 28, weight: 800, ls: -0.9 }) + txt(122, yy - 10, title, { size: 16, weight: 650, ls: -0.2 }) + txt(122, yy + 10, sub, { size: 12.5, fill: INK2 }) + kreis(350, yy - 6, 13) + hair(24, yy + 30, 366);
    return phone(
      caps(24, 78, 'WANN HAST DU ZEIT?', { fill: INK3 }) + lupe(336, 70, INK2)
      + txt(24, 150, 'Samstag', { size: 58, weight: 800, ls: -2.4 })
      + txt(24, 180, '5. Dezember · 3 Einladungen in deiner Gegend', { size: 13.5, fill: INK2 })
      + stroke(woche, { w: 5, profile: 'gleich', taper: [false, false], fill: INK, opacity: 0.3 })
      + stroke(sa, { w: 8, profile: 'gleich', fill: INK, taperLen: 10 })
      + dot(30, y - 22, 9, RED, 'findu')
      + xs.map((x, i) => caps(x, y + 26, tage[i], { anchor: 'middle', fill: i === 2 ? INK : INK3, size: i === 2 ? 12 : 10.5 })).join('')
      + stroke('M130 356C138 355 152 356 160 355', { w: 3, profile: 'gleich', wobble: 0.2, step: 1.5, smooth: 1, taperLen: 5 })
      + zeile(430, '06:42', 'Skitour Dreibündenstein', 'Ladina und 3 andere · 2 frei')
      + zeile(506, '10:00', 'Töpfern, offene Werkstatt', 'Mirjam und 2 andere · 4 frei')
      + zeile(582, '14:00', 'Capuns kochen', 'Gian und 3 andere · 1 frei')
      + txt(24, 660, 'Nichts dabei?', { size: 14, fill: INK2 }) + txt(122, 660, 'Selbst einladen', { size: 14, weight: 650 }) + plus(350, 655, 8)
      + leiste(776, { on: 2 }),
    );
  };

  // ====================== Interessen ======================

  SCREENS.T5_interA = () => {
    const ws = [[96, 120, 84], [130, 76, 110], [84, 104, 124], [118, 92, 98], [72, 136, 100]]; let out = '';
    ws.forEach((row, r) => { let x = 24; row.forEach((w, i) => { out += box(x, 214 + r * 56, w, 40, 20, (r * 3 + i) % 4 === 1 ? INK3 : G); x += w + 12; }); });
    return phone(bar(24, 98, 230, INK3, 16) + bar(24, 130, 300) + bar(24, 150, 190) + out + box(24, 716, 342, 56, 28, INK3) + bar(150, 739, 90, '#fff', 10));
  };

  /** Weg B: antippen, was einen reizt. Alles gleich gross, bunt gemischt. */
  SCREENS.T5_interB = () => {
    const t = [['r02', 'SKITOUR'], ['r12-poster', 'TÖPFERN'], ['r03', 'AUSFAHRT'], ['r07', 'BOULDERN'], ['r08', 'SPIELABEND'], ['r04-2', 'CAPUNS KOCHEN']];
    const an = [1, 2];
    return phone(
      txt(24, 100, 'Was reizt dich?', { size: 36, weight: 800, ls: -1.2 }) + txt(24, 128, 'Tipp drei an. Es gibt kein Richtig.', { size: 14.5, fill: INK2 })
      + t.map(([n, l], i) => {
        const x = (i % 2) * 197, y = 154 + Math.floor(i / 2) * 186;
        return img(n, x, y, 193, 182) + `<rect x="${x}" y="${y + 146}" width="193" height="36" fill="rgba(11,24,38,.62)"/>` + caps(x + 12, y + 169, l, { fill: WHITE, size: 11 })
          + (an.includes(i) ? dot(x + 164, y + 30, 17, RED, 'an' + i) : '');
      }).join('')
      + txt(24, 770, '2 von 3', { size: 30, weight: 800, ls: -1 }) + txt(140, 768, 'Noch eins.', { size: 15, fill: INK2 })
      + txt(366, 768, 'Überspringen', { size: 14, weight: 600, fill: INK2, anchor: 'end' }),
    );
  };

  // ====================== Gruppe ======================

  const SCHNEE = { bg: '#F3F6F8', ink: '#1F2B37', ink2: '#454F59', ink3: '#5E6A75', dot: '#D9530C' };
  SCREENS.T5_gruppe = () => {
    const b = 376;
    const past = ridge([{ x: -20, y: b, k: 't' }, { x: 44, y: b - 44, k: 'g' }, { x: 70, y: b, k: 't' }, { x: 110, y: b - 62, k: 'g' }, { x: 140, y: b, k: 't' }, { x: 176, y: b - 50, k: 'g' }, { x: 200, y: b, k: 't' }]);
    const next = ridge([{ x: 200, y: b, k: 't' }, { x: 214, y: b - 1, k: 't' }, { x: 312, y: 206, k: 'g' }, { x: 366, y: b, k: 't' }, { x: 420, y: b, k: 't' }]);
    const m = ridge([{ x: 214, y: b - 1, k: 't' }, { x: 312, y: 206, k: 'g' }, { x: 366, y: b, k: 't' }]);
    const grund = 'M20 486C110 483 240 488 372 485';
    const leute = ['LD', 'NC', 'LB', 'AC', 'MR', 'FB', 'SC', 'GD', 'MT'];
    return phone(
      caps(24, 78, 'GRUPPE · SCHNEE', { fill: SCHNEE.ink3 }) + txt(24, 132, 'Frühschicht', { size: 50, weight: 800, ls: -2 })
      + txt(24, 160, 'Samstags früh, bevor die Lifte laufen.', { size: 14, fill: SCHNEE.ink2 })
      + clipTo(m, b + 2, img('r02', 200, 190, 180, 200))
      + stroke(past, { w: 7, profile: 'gleich', taper: [false, false], fill: SCHNEE.ink, opacity: 0.36 })
      + stroke(next, { w: 10, profile: byHeight(b, 206), taper: [false, false], fill: SCHNEE.ink })
      + crowd(next, [[236, 'LD'], [256, 'NC'], [275, 'LB'], [293, 'AC']], 9.5, SCHNEE.ink, SCHNEE.bg)
      + caps(312, 186, 'SA 06:42', { anchor: 'middle' }) + caps(24, 404, '14 MAL ZUSAMMEN DRAUSSEN', { fill: SCHNEE.ink3 })
      + stroke(grund, { w: 3.4, profile: 'gleich', fill: SCHNEE.ink, wobble: 0.5 })
      + leute.map((l, i) => person(40 + i * 38.5, 466, 14.5, l, SCHNEE.ink, SCHNEE.bg)).join('')
      + txt(24, 520, 'Neun Menschen. Ladina leitet.', { size: 14, fill: SCHNEE.ink2 })
      + hair(24, 544, 366, '#CBD5DC')
      + txt(24, 580, 'Du warst am 28. November dabei.', { size: 16, weight: 650, ls: -0.2 })
      + kreis(46, 632, 20, SCHNEE.ink) + txt(80, 638, 'Beitreten', { size: 19, weight: 700, ls: -0.3 })
      + hair(24, 676, 366, '#CBD5DC')
      + cta(50, 742, 'Ich komm mit', { r: 26, size: 20, dot: SCHNEE.dot, sub: 'Sa 06:42 · Skitour Dreibündenstein', subFill: SCHNEE.ink3 }),
      { bg: SCHNEE.bg, ink: SCHNEE.ink },
    );
  };

  // ====================== Schreiben ======================

  SCREENS.T5_chatStd = () => phone(
    bar(24, 76, 150, INK3, 16)
    + box(20, 112, 350, 40, 20)
    + [0, 1, 2, 3, 4, 5, 6].map((i) => { const y = 176 + i * 80; return `<circle cx="50" cy="${y + 28}" r="26" fill="${G2}"/>` + bar(92, y + 12, 130, INK3) + bar(92, y + 36, 200) + bar(320, y + 12, 44, G, 7) + (i < 3 ? `<circle cx="352" cy="${y + 40}" r="11" fill="${INK3}"/>` : '') + hair(92, y + 68, 370, G); }).join('')
    + leisteStd(),
  );

  /** Weg B: Das Gespräch hängt am Treffen. Keine Blasen, keine Liste ungelesener Nachrichten. */
  SCREENS.T5_chat = () => {
    const b = 164;
    const d = ridge([{ x: -20, y: b, k: 't' }, { x: 40, y: b - 2, k: 't' }, { x: 264, y: 84, k: 'g' }, { x: 326, y: b, k: 't' }, { x: 420, y: b, k: 't' }]);
    const msg = (y, ini, name, zeit, text, ich) => (ich ? dot(38, y - 5, 13, RED, 'ich' + y) : person(38, y - 5, 13, ini, INK, WHITE))
      + txt(62, y, name, { size: 13.5, weight: 700 }) + txt(62 + name.length * 8.4 + 6, y, zeit, { size: 11.5, fill: INK3 })
      + txt(62, y + 24, text, { size: 15.5, lh: 21 });
    return phone(
      caps(24, 68, 'SA 06:42', {}) + caps(366, 68, 'SCHLIESST AM 12. DEZ', { anchor: 'end', fill: INK3 })
      + stroke(d, { w: 8, profile: byHeight(b, 84), taper: [false, false], fill: INK })
      + crowd(d, [[104, 'LD'], [136, 'NC'], [166, 'LB'], [196, 'AC']], 10.5, INK, WHITE) + dot(226, yAt(d, 226) - 17, 11.5, RED, 'chdu')
      + txt(24, 206, 'Skitour Dreibündenstein', { size: 21, weight: 750, ls: -0.5 })
      + hair(24, 226, 366)
      + msg(270, 'LD', 'Ladina', 'Mi 20:10', 'Schnee trägt. Wir gehen.')
      + msg(354, 'NC', 'Nina', 'Mi 20:31', 'Ich bringe Tee für alle.')
      + msg(438, 'LB', 'Luca', 'Do 07:02', 'Fahre ab Domat/Ems, 06:15 beim\nBahnhof. Zwei Plätze frei.')
      + msg(544, '', 'Du', 'Do 12:14', 'Dann lasse ich den Bus. Bin um\n06:15 beim Bahnhof.', true)
      + hair(24, 742, 366, INK) + txt(24, 786, 'Schreiben …', { size: 17, fill: INK3 }) + kreis(346, 780, 16),
    );
  };

  // ====================== Mitteilungen ======================

  SCREENS.T5_koeder = () => {
    const note = (y, s, n) => box(16, y, 358, 74, 20, 'rgba(255,255,255,.82)') + box(30, y + 16, 40, 40, 10, G2) + bar(84, y + 18, 80, INK3, 7) + txt(84, y + 50, s, { size: 13.5, fill: INK, weight: 550 })
      + `<circle cx="346" cy="${y + 24}" r="12" fill="${INK3}"/>` + txt(346, y + 28.5, n, { size: 12, weight: 700, fill: WHITE, anchor: 'middle' });
    return phone(
      txt(195, 196, '13:07', { size: 84, weight: 300, fill: WHITE, anchor: 'middle', ls: -2 }) + txt(195, 106, 'Donnerstag, 3. Dezember', { size: 16, fill: WHITE, anchor: 'middle' })
      + note(300, 'Du hast 12 neue Reels.', '12')
      + note(384, 'Nina hat dein Foto angeschaut.', '1')
      + note(468, 'Ladina und 4 andere sind aktiv.', '5')
      + note(552, 'Du warst 3 Tage nicht da.', '1')
      + box(165, 700, 60, 60, 15, G2) + `<circle cx="222" cy="704" r="15" fill="${INK3}"/>` + txt(222, 709, '19', { size: 13, weight: 700, fill: WHITE, anchor: 'middle' }),
      { bg: '#8A99A8', ink: WHITE },
    );
  };

  SCREENS.T5_plan = () => phone(
    txt(195, 196, '20:00', { size: 84, weight: 300, fill: WHITE, anchor: 'middle', ls: -2 }) + txt(195, 106, 'Freitag, 4. Dezember', { size: 16, fill: WHITE, anchor: 'middle' })
    + box(16, 300, 358, 118, 22, 'rgba(255,255,255,.13)')
    + mark(30, 318, 36, WHITE, '#FF7A66') + caps(78, 336, 'INSCUNTER', { fill: WHITE, opacity: 0.8 })
    + txt(30, 372, 'Morgen 06:42, Talstation Brambrüesch.', { size: 15.5, weight: 650, fill: WHITE })
    + txt(30, 396, 'Bus 1 ab Bahnhof 06:18.', { size: 15.5, fill: WHITE, opacity: 0.86 })
    + box(165, 700, 60, 60, 15, '#EDF2F6') + mark(175, 716, 40, INK, RED),
    { bg: NIGHT, ink: WHITE },
  );

  // ====================== Der erste Start ======================

  SCREENS.T5_intro = () => phone(
    `<circle cx="96" cy="402" r="6" fill="#FF7A66" opacity=".16"/><circle cx="104" cy="386" r="6.5" fill="#FF7A66" opacity=".28"/><circle cx="113" cy="369" r="7" fill="#FF7A66" opacity=".44"/>`
    + mark(75, 290, 240, WHITE, '#FF7A66')
    + wordmark(124, 500, 30, WHITE, '#FF7A66'),
    { bg: INK, ink: WHITE },
  );

  /** Das Konto kommt erst, wenn man zusagt, und sagt warum. */
  SCREENS.T5_konto = () => {
    const b = 164;
    const d = ridge([{ x: -20, y: b, k: 't' }, { x: 40, y: b - 2, k: 't' }, { x: 264, y: 84, k: 'g' }, { x: 326, y: b, k: 't' }, { x: 420, y: b, k: 't' }]);
    return phone(
      caps(24, 68, 'SA 06:42 · SKITOUR DREIBÜNDENSTEIN', {})
      + stroke(d, { w: 8, profile: byHeight(b, 84), taper: [false, false], fill: INK })
      + crowd(d, [[104, 'LD'], [136, 'NC'], [166, 'LB'], [196, 'AC']], 10.5, INK, WHITE) + kreis(226, yAt(d, 226) - 17, 11, RED, 2.4)
      + txt(24, 262, 'Fast dabei.', { size: 50, weight: 800, ls: -2 })
      + txt(24, 296, 'Ladina sieht, wer kommt. Dafür braucht\nsie deinen Vornamen.', { size: 15, fill: INK2, lh: 21 })
      + txt(24, 386, 'Vorname', { size: 12.5, fill: INK3 }) + txt(24, 420, 'Seraina', { size: 26, weight: 650, ls: -0.5 }) + hair(24, 436, 366, INK)
      + txt(24, 486, 'Telefonnummer', { size: 12.5, fill: INK3 }) + txt(24, 520, '079', { size: 26, weight: 650, ls: -0.5 }) + `<path d="M76 496V524" stroke="${RED}" stroke-width="2"/>` + hair(24, 536, 366, INK)
      + txt(24, 562, 'Die Nummer sieht niemand. Sie zeigt nur,\ndass hinter dem Punkt ein Mensch steht.', { size: 12.5, fill: INK3, lh: 17 })
      + cta(52, 716, 'Ich komm mit', { r: 27, size: 21, sub: 'Dein Punkt geht mit auf die Linie.' }),
    );
  };

  SCREENS.T5_code = () => phone(
    txt(24, 176, 'Vier Ziffern\naus der SMS', { size: 44, weight: 800, ls: -1.7, lh: 46 })
    + txt(24, 258, 'Geschickt an 079 ··· ·· 12.', { size: 15, fill: INK2 })
    + ['4', '7', '1', ''].map((z, i) => txt(64 + i * 87, 400, z, { size: 68, weight: 700, anchor: 'middle', ls: -2 }) + hair(34 + i * 87, 424, 94 + i * 87, INK)).join('')
    + `<path d="M325 346V402" stroke="${RED}" stroke-width="2.4"/>`
    + txt(24, 486, 'Kommt nichts?', { size: 14.5, fill: INK2 }) + txt(128, 486, 'Nochmals senden', { size: 14.5, weight: 650 })
    + txt(24, 780, 'Kein Passwort. Nichts zu merken.', { size: 13, fill: INK3 }),
  );

  // ====================== Wenn nichts da ist ======================

  SCREENS.T5_leerReels = () => {
    const b = 470;
    const d = ridge([{ x: -30, y: b, k: 't' }, { x: 60, y: b - 3, k: 't' }, { x: 250, y: 318, k: 'g' }, { x: 322, y: b, k: 't' }, { x: 430, y: b, k: 't' }]);
    return phone(
      txt(24, 170, '7 von 7.', { size: 66, weight: 800, ls: -2.8 })
      + txt(24, 204, 'Das waren die Einladungen von heute.', { size: 15.5, fill: INK2 })
      + stroke(d, { w: 10, profile: byHeight(b, 318), taper: [false, false], fill: INK })
      + crowd(d, [[118, 'LD'], [146, 'NC'], [172, 'LB'], [196, 'AC']], 11, INK, WHITE)
      + dot(36, b - 24, 13, RED, 'lrdu') + caps(36, b + 30, 'JETZT', { anchor: 'middle', fill: INK3 }) + caps(250, 296, 'SA 06:42', { anchor: 'middle' })
      + txt(24, 566, 'Hell ist es heute\nbis 16:41.', { size: 30, weight: 750, ls: -0.9, lh: 34 })
      + txt(24, 640, 'Morgen kommen neue. Mehr gibt es heute nicht.', { size: 13.5, fill: INK2 })
      + kreis(46, 708, 20) + plus(46, 708, 8) + txt(80, 714, 'Selbst einladen', { size: 19, weight: 700, ls: -0.3 })
      + leiste(790, { on: 2 }),
    );
  };

  SCREENS.T5_leerProfil = () => {
    const b = 440;
    const flat = `M-30 ${b + 1}C10 ${b} 40 ${b + 1} 70 ${b}`;
    const d = ridge([{ x: 70, y: b, k: 't' }, { x: 150, y: b - 2, k: 't' }, { x: 270, y: 330, k: 'g' }, { x: 326, y: b, k: 't' }, { x: 430, y: b, k: 't' }]);
    return phone(
      person(52, 110, 30, 'SC', INK, WHITE) + txt(96, 106, 'Seraina C.', { size: 24, weight: 750, ls: -0.6 }) + txt(96, 128, 'Chur · seit heute dabei', { size: 14, fill: INK2 })
      + txt(24, 238, 'Deine Linie\nbeginnt hier.', { size: 46, weight: 800, ls: -1.8, lh: 48 })
      + stroke(d, { w: 6, profile: 'gleich', taper: [true, false], fill: INK, opacity: 0.3 })
      + stroke(flat, { w: 10, profile: 'gleich', taper: [false, true], fill: INK })
      + crowd(d, [[192, 'AC'], [214, 'LB'], [234, 'MR']], 9.5, PALE, WHITE)
      + dot(52, b - 24, 14, RED, 'lpdu') + caps(52, b + 32, 'JETZT', { anchor: 'middle', fill: INK3 }) + caps(270, 306, 'DO 18:15', { anchor: 'middle', fill: INK3 })
      + caps(24, 536, 'EINE EINLADUNG FÜR HEUTE', { fill: INK3 })
      + txt(24, 572, 'Bouldern nach Feierabend', { size: 24, weight: 700, ls: -0.5 })
      + txt(24, 596, 'Andri und zwei andere. Passt für den Einstieg.', { size: 14.5, fill: INK2 })
      + cta(52, 680, 'Ich komm mit', { r: 27, size: 21, sub: 'Dein Punkt geht mit auf die Linie.' })
      + leiste(786, { on: 0 }),
    );
  };

  // ====================== Kein Netz ======================

  SCREENS.T5_offline = () => {
    const b = 408;
    const d = ridge([{ x: -30, y: b, k: 't' }, { x: 26, y: b - 3, k: 't' }, { x: 240, y: 262, k: 'g' }, { x: 318, y: b, k: 't' }, { x: 430, y: b, k: 't' }]);
    const m = ridge([{ x: 26, y: b - 3, k: 't' }, { x: 240, y: 262, k: 'g' }, { x: 318, y: b, k: 't' }]);
    const tel = (x, n, s) => txt(x, 706, n, { size: 36, weight: 800, ls: -1.2 }) + txt(x, 728, s, { size: 12.5, fill: INK3 });
    return phone(
      caps(24, 78, 'KEIN NETZ · STAND 05:50', { fill: INK3 })
      + txt(24, 156, 'SA 06:42', { size: 62, weight: 800, ls: -2.6 })
      + txt(24, 192, 'Talstation Brambrüesch', { size: 23, weight: 700, ls: -0.5 })
      + txt(24, 216, 'Bus 1 ab Bahnhof 06:18', { size: 14.5, fill: INK2 })
      + clipTo(m, b + 2, img('r02', 10, 236, 330, 180))
      + stroke(d, { w: 10, profile: byHeight(b, 262), taper: [false, false], fill: INK })
      + caps(24, 452, 'WER KOMMT', { fill: INK3 })
      + ['LD', 'NC', 'LB', 'AC'].map((l, i) => person(40 + i * 40, 492, 15, l, INK, WHITE)).join('') + dot(200, 492, 15, RED, 'offdu')
      + txt(24, 536, 'Ladina, Nina, Luca, Andri und du', { size: 14.5, fill: INK2 })
      + hair(24, 562, 366)
      + caps(24, 596, 'NOTFALL', { fill: INK3 })
      + tel(24, '144', 'Sanität') + tel(140, '1414', 'Rega') + tel(280, '112', 'Notruf')
      + hair(24, 754, 366)
      + txt(24, 790, 'Das alles liegt seit deiner Zusage auf dem Telefon.', { size: 12.5, fill: INK3 }),
    );
  };

  // ====================== Mit einer Hand ======================

  SCREENS.T5_daumen = () => phone(
    `<rect width="390" height="844" fill="#D6DFE7"/><circle cx="430" cy="900" r="640" fill="#E9EEF3"/><circle cx="430" cy="900" r="420" fill="#fff"/>`
    + caps(24, 96, 'MÜHSAM', { fill: INK2 }) + txt(24, 124, 'Suchen, Einstellungen,\nPlus zum Einladen', { size: 14.5, fill: INK2, lh: 19 })
    + caps(24, 330, 'GEHT', { fill: INK2 }) + txt(24, 358, 'Lesen: Zeit, Ort,\nwer kommt', { size: 14.5, fill: INK2, lh: 19 })
    + caps(152, 576, 'LEICHT', { fill: INK2 }) + txt(152, 604, 'Alles zum Tippen', { size: 14.5, fill: INK2 })
    + `<rect x="12" y="650" width="366" height="72" rx="36" fill="none" stroke="${INK3}" stroke-width="1.4" stroke-dasharray="4 5"/>`
    + dot(52, 686, 28, RED, 'daumen') + txt(92, 693, 'Ich komm mit', { size: 21, weight: 700, ls: -0.3 })
    + caps(366, 642, 'DIE GANZE ZEILE REAGIERT', { anchor: 'end', fill: INK3, size: 9.5 })
    + leiste(782),
  );

  /** Zwei Ziele in wahrer Grösse (10 Einheiten = 1 mm, bei Ausdruck auf A4). */
  SCREENS.T5_groesse = () => svg(900, 250,
    dot(110, 110, 34.3, INK3, 'g44') + dot(360, 110, 43.6, RED, 'g56')
    + `<path d="M75.7 170H144.3M75.7 164V176M144.3 164V176" stroke="${INK}" stroke-width="2" fill="none"/><path d="M316.4 170H403.6M316.4 164V176M403.6 164V176" stroke="${INK}" stroke-width="2" fill="none"/>`
    + txt(110, 208, '44 Punkt', { size: 27, weight: 700, anchor: 'middle' }) + txt(110, 238, 'etwa 7 mm', { size: 23, fill: INK2, anchor: 'middle' })
    + txt(360, 208, '56 Punkt', { size: 27, weight: 700, anchor: 'middle' }) + txt(360, 238, 'etwa 9 mm', { size: 23, fill: INK2, anchor: 'middle' })
    + txt(520, 96, 'Wahre Grösse, wenn das Heft\nauf A4 gedruckt ist.', { size: 23, fill: INK2, lh: 30 })
    + txt(520, 170, 'Grau: das kleinste Ziel.\nRot: der Punkt.', { size: 23, fill: INK2, lh: 30 }),
  );
})();
