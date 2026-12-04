// Teil 3 · Draussen, erste Hälfte: von der Einladung bis zum Treffpunkt.
// Alles Skizzen. Graue Schemata zeigen den üblichen Weg, damit man den Unterschied sieht.
(() => {
  const G = '#E3E9EF', G2 = '#C9D4DE', GROUND = '#EDF2F6';
  const box = (x, y, w, h, r = 14, f = G) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
  const bar = (x, y, w, f = G2, h = 9) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${f}"/>`;
  const ring = (x, y, r, c = INK, dash = '', f = 'none') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${c}" stroke-width="1.6"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
  const lab = (x, y, s, o = {}) => txt(x, y, s, { size: 12.5, fill: INK3, ...o });
  const tick = (x, y, on) => on
    ? `<path d="${brush(`M${x - 5} ${y}L${x - 1.5} ${y + 4.5}L${x + 6} ${y - 5}`, { w: 3.2, profile: 'gleich', step: 1, smooth: 1, wobble: 0.2, taperLen: 4 })}" fill="${INK}"/>`
    : `<circle cx="${x}" cy="${y}" r="5.5" fill="none" stroke="${INK3}" stroke-width="1.3"/>`;

  /** Kopf eines Treffens: ein Berg, in dem das Foto steckt. Ohne Foto trägt er den Grundton. */
  function berg(o = {}) {
    const base = o.base ?? 372, px = o.px ?? 236, py = o.py ?? 150, right = o.right ?? 94;
    const d = ridge([{ x: -30, y: base, k: 't' }, { x: 26, y: base - 4, k: 't' }, { x: px, y: py, k: 'g' }, { x: px + right, y: base, k: 't' }, { x: 430, y: base, k: 't' }]);
    const m = ridge([{ x: 26, y: base - 4, k: 't' }, { x: px, y: py, k: 'g' }, { x: px + right, y: base, k: 't' }]);
    const inner = o.foto ? img(...o.foto) : `<rect x="0" y="0" width="390" height="${base + 4}" fill="${GROUND}"/>`;
    return { d, svg: clipTo(m, base + 2, inner) + stroke(d, { w: o.w ?? 12, profile: byHeight(base, py), taper: [false, false], fill: INK }) };
  }
  /** Der Knopf unten. Rot nur, wenn er der nächste Schritt ist; sonst ein Ring mit Haken (Ein-Rot-Regel, Teil 6). */
  const knopf = (label, sub, rechts, y = 772, rot = true) => (rot ? dot(48, y, 24, RED, 'k' + label) : ring(48, y, 21, INK) + tick(48, y, true)) + txt(84, y - 3, label, { size: 20, weight: 700, ls: -0.3 })
    + txt(84, y + 18, sub, { size: 12.5, fill: INK3 }) + (rechts ? txt(366, y + 4, rechts, { size: 14, weight: 600, fill: INK2, anchor: 'end' }) : '');

  // ====================== Das Übliche: die Karte ======================

  SCREENS.T3A_karte = () => phone(
    box(0, 0, 390, 290, 0, G2)
    + `<circle cx="40" cy="74" r="16" fill="#fff" opacity=".8"/><circle cx="350" cy="74" r="16" fill="#fff" opacity=".8"/>`
    + box(24, 312, 64, 24, 12) + box(96, 312, 58, 24, 12)
    + txt(24, 378, 'Skitour Dreibündenstein', { size: 23, weight: 700, fill: INK3, ls: -0.4 })
    + [['Sa, 5. Dez · 06:42', 420], ['Talstation Brambrüesch', 458], ['12 Teilnehmende', 496]].map(([s, y]) => box(24, y - 16, 22, 22, 6, G2) + txt(58, y, s, { size: 15, fill: INK3 })).join('')
    + [0, 1, 2].map((i) => `<circle cx="${264 + i * 20}" cy="491" r="11" fill="${G2}" stroke="#fff" stroke-width="2"/>`).join('') + txt(336, 496, '+9', { size: 13, fill: INK3, weight: 600 })
    + hair(24, 526, 366)
    + bar(24, 550, 300) + bar(24, 570, 330) + bar(24, 590, 210)
    + box(24, 626, 342, 70, 14) + bar(40, 648, 120, G2) + bar(40, 668, 200, G2)
    + `<rect x="0" y="738" width="390" height="106" fill="#fff"/>` + hair(0, 738, 390)
    + txt(24, 790, 'Kostenlos', { size: 15, weight: 650, fill: INK3 })
    + box(190, 760, 176, 48, 24, INK3) + txt(278, 790, 'Teilnehmen', { size: 16, weight: 650, fill: WHITE, anchor: 'middle' }),
  );

  // ====================== Sechs Abschnitte ======================

  SCREENS.T3A_sechs = () => {
    const base = 236;
    const inv = `M16 ${base}C70 ${base - 1} 130 ${base + 1} 196 ${base - 2}`;
    const bergD = ridge([{ x: 196, y: base - 2, k: 't' }, { x: 262, y: base - 6, k: 't' }, { x: 640, y: 52, k: 'g' }, { x: 744, y: base, k: 't' }]);
    const prof = ridge([{ x: 744, y: base, k: 't' }, { x: 852, y: base - 1, k: 't' }, { x: 904, y: base - 46, k: 'g' }, { x: 932, y: base, k: 't' }, { x: 992, y: base, k: 't' }]);
    const n = (x, y, k) => `<circle cx="${x}" cy="${y}" r="9.5" fill="#fff" stroke="${INK}" stroke-width="1"/>` + txt(x, y + 3.7, k, { size: 10.5, weight: 650, anchor: 'middle' });
    const unter = (x, a, b, on = true) => caps(x, base + 30, a, { anchor: 'middle', fill: on ? INK : INK3 }) + txt(x, base + 47, b, { size: 11.5, fill: INK3, anchor: 'middle' });
    return svg(1000, 328,
      clipTo(bergD, base, `<rect x="180" y="0" width="600" height="${base}" fill="${GROUND}"/>`)
      + stroke(inv, { w: 5, profile: 'gleich', taper: [true, false], fill: INK, opacity: 0.3 })
      + stroke(bergD, { w: 16, taper: [false, false], fill: INK })
      + stroke(prof, { w: 5, profile: 'gleich', taper: [false, true], fill: INK, opacity: 0.38 })
      + crowd(bergD, [[372, 'LD'], [406, 'NC'], [440, 'LB'], [474, 'AC']], 12, INK, WHITE)
      + dot(509, yAt(bergD, 509) - 19, 13, RED, 'du6')
      + dot(904, base - 46 - 14, 6.5, RED, 'bleibt')
      + n(106, base - 26, 1) + n(228, base - 34, 2) + n(440, 104, 3) + n(640, 24, 4) + n(734, 128, 5) + n(904, base - 88, 6)
      + unter(106, 'EINLADUNG', 'Do 12:10') + unter(228, 'ZUSAGE', 'Do 12:11') + unter(436, 'GEMEINSAME STRECKE', 'Do bis Sa früh')
      + unter(640, 'GIPFEL', 'Sa 06:42 bis 10:40', false) + unter(754, 'RÜCKWEG', 'Sa 11:00', false) + unter(912, 'BLEIBT IM PROFIL', 'ab Sonntag', false)
      + `<path d="M16 302H560" stroke="${INK}" stroke-width="2.2"/><path d="M582 302H698" stroke="${HAIR}" stroke-width="2.2"/><path d="M720 302H992" stroke="${HAIR}" stroke-width="2.2"/>`
      + caps(16, 320, 'DAVOR · DIESE HÄLFTE VON TEIL 3') + caps(582, 320, 'DABEI', { fill: INK3 }) + caps(720, 320, 'DANACH · ZWEITE HÄLFTE', { fill: INK3 }),
    );
  };

  // ====================== Zusagen (Lismi-Runde, ohne Foto) ======================

  function lismi(state) {
    const b = berg({ py: 182 });
    const yr = yAt(b.d, 176) - 19;
    const unten = {
      vor: knopf('Ich komm mit', 'Dein Punkt kommt an den Berg.', 'Später', 758),
      nach: knopf('Du bist dabei', 'mit Maria, Ursina und Elsbeth', 'Absagen', 758, false),
      spaeter: knopf('Ich komm mit', 'Vorgemerkt. Nur du siehst das.', 'Vergessen', 758),
    }[state];
    return phone(
      caps(24, 78, 'LISMI-RUNDE THUSIS', { fill: INK3 }) + txt(24, 110, 'Lismi-Runde', { size: 25, weight: 750, ls: -0.7 })
      + b.svg + crowd(b.d, [[86, 'MT'], [116, 'UC'], [146, 'EB']], 12, INK, WHITE)
      + (state === 'nach' ? dot(176, yr, 13, RED, 'ichl') : '')
      + (state === 'spaeter' ? `<circle cx="176" cy="${yr}" r="12" fill="none" stroke="${INK3}" stroke-width="2.2" stroke-dasharray="4.5 4"/>` : '')
      + caps(236, 158, 'DO 14:00', { anchor: 'middle' })
      + caps(366, 396, state === 'nach' ? '4 GEHEN' : '3 GEHEN', { anchor: 'end', fill: INK3 })
      + lab(24, 432, 'Treffpunkt') + txt(24, 456, 'Café beim Bahnhof, 14:00', { size: 17, weight: 650, ls: -0.2 })
      + txt(24, 478, 'Vier Minuten zu Fuss ab Bahnhof Thusis.', { size: 13.5, fill: INK2 })
      + hair(24, 500, 366)
      + lab(24, 528, 'Mitnehmen') + txt(24, 552, 'Wolle und Nadeln', { size: 17, weight: 650, ls: -0.2 })
      + txt(24, 574, 'Wer keine hat: Maria bringt welche mit.', { size: 13.5, fill: INK2 })
      + hair(24, 596, 366)
      + lab(24, 624, 'Dabei') + txt(24, 648, '2 Stunden, im Sitzen', { size: 17, weight: 650, ls: -0.2 })
      + txt(24, 670, 'Wer noch nie gestrickt hat, ist willkommen.', { size: 13.5, fill: INK2 })
      + hair(24, 692, 366)
      + unten,
    );
  }
  SCREENS.T3A_zusage1 = () => lismi('vor');
  SCREENS.T3A_zusage2 = () => lismi('nach');
  SCREENS.T3A_zusage3 = () => lismi('spaeter');

  // ====================== Plätze und Warteliste ======================

  SCREENS.T3A_plaetze = () => {
    const b = berg({ foto: ['r02', 10, 110, 340, 270] });
    return phone(
      caps(24, 78, 'SCHNEE · FRÜHSCHICHT', { fill: INK3 }) + caps(366, 78, 'FR 08:00', { anchor: 'end', fill: INK3 })
      + txt(24, 110, 'Skitour Dreibündenstein', { size: 25, weight: 750, ls: -0.7 })
      + b.svg + crowd(b.d, [[72, 'LD'], [100, 'NC'], [128, 'LB'], [156, 'AC'], [184, 'MR']], 11.5, INK, WHITE)
      + ring(213, yAt(b.d, 213) - 17, 11.5, INK, '3.5 3.5', 'rgba(255,255,255,.88)')
      + caps(236, 126, 'SA 06:42', { anchor: 'middle' })
      + person(38, 398, 9.5, 'FB', INK3, WHITE) + person(62, 398, 9.5, 'GD', INK3, WHITE) + caps(80, 402, '2 WARTEN', { fill: INK3 })
      + caps(24, 446, 'PLÄTZE')
      + txt(24, 484, '5 gehen.\n1 Platz ist frei\nfür jemand Neues.', { size: 30, weight: 750, ls: -0.9, lh: 33 })
      + txt(24, 582, 'Bis Freitag 06:42 für jemanden, der noch nie\nmit der Frühschicht draussen war.', { size: 13.5, fill: INK2, lh: 18 })
      + hair(24, 622, 366)
      + lab(24, 650, 'Warteliste') + txt(24, 674, 'Flurin und Gian warten. Ohne Rangnummer.', { size: 15, weight: 600 })
      + txt(24, 695, 'Wer als Nächste dran ist, wird gefragt.', { size: 13.5, fill: INK2 })
      + hair(24, 716, 366)
      + knopf('Ich komm mit', 'Noch nie dabei? Der Platz ist deiner.', '', 776),
    );
  };

  // ====================== Absagen (Schrauber-Abend) ======================

  SCREENS.T3A_absage = () => {
    const b = berg({ foto: ['r03', 56, 96, 340, 290] });
    return phone(
      caps(24, 78, 'SCHRAUBER DOMAT/EMS', { fill: INK3 }) + txt(24, 110, 'Schrauber-Abend', { size: 25, weight: 750, ls: -0.7 })
      + b.svg + crowd(b.d, [[84, 'FB'], [114, 'AC'], [144, 'GD'], [174, 'MR']], 12, INK, WHITE)
      + caps(236, 126, 'DO 19:00', { anchor: 'middle' })
      + ring(36, 404, 11, INK3, '3.5 3.5') + caps(56, 408, 'DU', { fill: INK3 })
      + txt(24, 478, 'Abgesagt.', { size: 46, weight: 800, ls: -1.7 })
      + txt(24, 512, 'Flurin weiss es. Mirjam rückt nach.', { size: 17, weight: 650, ls: -0.2 })
      + txt(24, 535, 'Du musst nichts erklären.', { size: 14, fill: INK2 })
      + hair(24, 560, 366)
      + lab(24, 588, 'Doch Zeit?') + txt(24, 611, 'Du kannst wieder zusagen, solange Platz ist.', { size: 14 })
      + hair(24, 634, 366)
      + lab(24, 662, 'Nächstes Mal') + txt(24, 686, 'Do 10. Dez, 19:00 · Schrauber-Abend', { size: 16, weight: 650, ls: -0.2 })
      + txt(24, 707, 'Flurin lädt jeden Donnerstag ein.', { size: 13.5, fill: INK2 })
      + knopf('Am 10. komm ich mit', 'Dein Punkt wartet unten.', '', 776),
    );
  };

  SCREENS.T3A_absage_host = () => {
    const b = berg({ foto: ['r03', 56, 96, 340, 290] });
    return phone(
      caps(24, 78, 'DEIN TREFFEN · HEUTE', { fill: INK3 }) + txt(24, 110, 'Schrauber-Abend', { size: 25, weight: 750, ls: -0.7 })
      + b.svg + dot(84, yAt(b.d, 84) - 19, 13, RED, 'fbh') + crowd(b.d, [[114, 'AC'], [144, 'GD'], [174, 'MR']], 12, INK, WHITE)
      + caps(236, 126, 'DO 19:00', { anchor: 'middle' })
      + caps(24, 420, 'HEUTE 16:20', { fill: INK3 })
      + txt(24, 462, 'Luca kommt nicht.', { size: 34, weight: 750, ls: -1 })
      + txt(24, 492, 'Mirjam rückt nach.\nIhr seid weiter zu viert.', { size: 16, weight: 600, lh: 21 })
      + txt(24, 538, 'Kurzfristige Absagen siehst nur du.', { size: 13.5, fill: INK2 })
      + hair(24, 560, 366)
      + lab(24, 588, 'Dabei') + txt(24, 612, 'Du, Andri, Gian, Mirjam', { size: 17, weight: 650, ls: -0.2 })
      + txt(24, 633, '1 Platz ist noch frei.', { size: 13.5, fill: INK2 })
      + hair(24, 654, 366)
      + lab(24, 682, 'Für alle') + txt(24, 705, 'Andri bringt Getränke. Znüni ist noch offen.', { size: 14 })
      + knopf('Du lädst ein', 'Dorfplatz Domat/Ems, 19:00', '', 776, false),
    );
  };

  // ====================== Treffpunkt ======================

  SCREENS.T3A_tp_a = () => phone(
    bar(24, 74, 130, G2, 12)
    + txt(24, 148, 'Treffpunkt', { size: 13, fill: INK3 })
    + txt(24, 182, 'Dorfplatz', { size: 24, weight: 700, fill: INK3, ls: -0.4 })
    + txt(24, 208, 'Domat/Ems', { size: 16, fill: INK3 })
    + box(24, 236, 342, 50, 25, G) + txt(195, 267, 'In Karten öffnen', { size: 15, weight: 650, fill: INK3, anchor: 'middle' })
    + hair(24, 322, 366) + bar(24, 348, 280) + bar(24, 368, 320) + bar(24, 388, 200)
    + hair(24, 424, 366) + bar(24, 450, 240) + bar(24, 470, 300) + bar(24, 490, 150)
    + hair(24, 526, 366) + bar(24, 552, 290) + bar(24, 572, 210)
    + `<rect x="0" y="738" width="390" height="106" fill="#fff"/>` + hair(0, 738, 390)
    + box(24, 760, 342, 48, 24, INK3) + txt(195, 790, 'Teilnehmen', { size: 16, weight: 650, fill: WHITE, anchor: 'middle' }),
  );

  SCREENS.T3A_tp_b = () => phone(
    `<rect width="390" height="844" fill="${G}"/>`
    + `<g fill="none" stroke="#fff" stroke-linecap="round"><path d="M-20 300C80 280 160 344 262 322S380 262 420 272" stroke-width="18"/><path d="M118 -20C132 120 92 262 142 420S222 640 204 870" stroke-width="13"/><path d="M-20 548C100 528 222 588 420 528" stroke-width="10"/><path d="M262 322C300 420 320 520 300 660" stroke-width="8"/></g>`
    + box(170, 190, 70, 56, 6, G2) + box(254, 210, 54, 40, 6, G2) + box(30, 350, 70, 60, 6, G2) + box(184, 440, 80, 60, 6, G2) + box(40, 590, 90, 50, 6, G2) + box(300, 370, 60, 80, 6, G2)
    + `<path d="M214 318c-22 0-37 16-37 36 0 27 37 62 37 62s37-35 37-62c0-20-15-36-37-36z" fill="${INK3}"/><circle cx="214" cy="354" r="12" fill="#fff"/>`
    + `<rect x="0" y="652" width="390" height="210" rx="24" fill="#fff"/>` + bar(171, 664, 48, G2, 5)
    + txt(24, 712, 'Dorfplatz, Domat/Ems', { size: 20, weight: 700, fill: INK3, ls: -0.3 })
    + txt(24, 737, 'Do 19:00 · 4 Teilnehmende', { size: 14, fill: INK3 })
    + box(24, 764, 342, 48, 24, INK3) + txt(195, 794, 'Route', { size: 16, weight: 650, fill: WHITE, anchor: 'middle' }),
    { bg: G },
  );

  SCREENS.T3A_tp_c = () => {
    const kreis = 'M60 420C100 404 132 440 132 510C132 580 108 628 66 630C26 632 6 590 8 520C10 468 26 432 66 418';
    return phone(
      img('r11', -40, -60, 520, 924) + shade(0, 150, 'rgba(11,24,38,.55)', 'rgba(11,24,38,0)') + shade(590, 844, 'rgba(11,24,38,0)', 'rgba(11,24,38,.95)')
      + `<rect x="0" y="640" width="390" height="204" fill="rgba(11,24,38,.55)"/>`
      + caps(24, 78, 'TREFFPUNKT · SCHRAUBER-ABEND', { fill: WHITE })
      + stroke(kreis, { w: 5.5, profile: 'gleich', fill: WHITE, wobble: 1.8 })
      + person(160, 598, 13.5, 'FB', WHITE, INK)
      + caps(150, 404, 'HIER', { fill: WHITE })
      + txt(24, 700, 'DO 19:00', { size: 54, weight: 800, fill: WHITE, ls: -2.4 })
      + txt(24, 731, 'Dorfplatz Domat/Ems', { size: 22, weight: 700, fill: WHITE, ls: -0.4 })
      + txt(24, 753, 'Flurin wartet beim Christbaum.\nZur Werkstatt sind es zwei Minuten.', { size: 13.5, fill: WHITE, opacity: 0.9, lh: 17.5 })
      + dot(46, 808, 19, RED, 'ctatp') + txt(74, 814, 'Ich komm mit', { size: 18, weight: 700, fill: WHITE, ls: -0.3 })
      + txt(366, 814, 'Weg in Karten', { size: 13.5, weight: 600, fill: WHITE, anchor: 'end', opacity: 0.9 }),
      { bg: '#0B1826', ink: WHITE },
    );
  };

  // ====================== Anreise ======================

  SCREENS.T3A_anreise = () => {
    const d = 'M-12 318C60 316 122 319 184 314C246 309 292 296 330 270C352 255 370 238 404 212';
    const st = (x, t, s) => ring(x, yAt(d, x), 5.5, INK, '', '#fff') + caps(x, 350, t, { anchor: 'middle' }) + txt(x, 365, s, { size: 11.5, fill: INK3, anchor: 'middle' });
    return phone(
      caps(24, 78, 'SA 5. DEZ · SO KOMMST DU HIN', { fill: INK3 })
      + txt(24, 152, '06:18', { size: 64, weight: 800, ls: -2.8 })
      + txt(24, 184, 'Bus 1 ab Chur Bahnhof', { size: 20, weight: 700, ls: -0.3 })
      + txt(24, 207, 'An Talstation 06:31, dann 4 Minuten zu Fuss.', { size: 14, fill: INK2 })
      + stroke(d, { w: 8.5, profile: 'gleich', taper: [false, false], fill: INK })
      + dot(44, yAt(d, 44) - 18, 12.5, RED, 'duan') + caps(44, 350, '06:05', { anchor: 'middle' }) + txt(44, 365, 'zu Hause', { size: 11.5, fill: INK3, anchor: 'middle' })
      + st(150, '06:18', 'Bahnhof') + st(256, '06:31', 'Talstation')
      + crowd(d, [[322, 'LD'], [348, 'NC']], 11, INK, WHITE) + caps(366, 232, '06:42', { anchor: 'end' })
      + hair(24, 392, 366)
      + lab(24, 420, 'Oder mitfahren')
      + person(40, 454, 15, 'LB', INK, WHITE) + txt(66, 451, 'Luca fährt ab Domat/Ems', { size: 16.5, weight: 650, ls: -0.2 })
      + txt(66, 471, '06:10 · über Chur Bahnhof 06:22', { size: 13, fill: INK2 })
      + ring(318, 452, 11, INK) + ring(346, 452, 11, INK) + txt(358, 484, '2 Plätze frei', { size: 12.5, fill: INK3, anchor: 'end' })
      + hair(24, 506, 366)
      + lab(24, 534, 'Ohne Auto') + txt(24, 558, 'Erreichbar mit Bus und zu Fuss.', { size: 16.5, weight: 650, ls: -0.2 })
      + txt(24, 580, 'Zurück: Bus 1 ab Talstation 11:12 und 11:42.', { size: 13.5, fill: INK2 })
      + hair(24, 604, 366)
      + lab(24, 632, 'Dein Plan') + txt(24, 656, '06:05 aus dem Haus. 06:18 Bus. 06:42 da.', { size: 15, weight: 650, ls: -0.2 })
      + hair(24, 680, 366)
      + knopf('Ich nehme den Bus', 'Erinnerung um 06:00, wenn du willst.', '', 762, false),
    );
  };

  // ====================== Mitnehmen ======================

  function packliste(o) {
    const b = berg({ base: 246, px: 250, py: 136, w: 10, foto: o.foto });
    let rows = '';
    o.own.forEach(([s, on], i) => { const y = 322 + i * 29; rows += tick(34, y - 5, on) + txt(54, y, s, { size: 15.5, fill: on ? INK3 : INK, weight: on ? 400 : 600 }); });
    o.shared.forEach(([ini, s, name], i) => { const y = 514 + i * 34; rows += person(36, y - 5, 12, ini, INK, WHITE) + txt(58, y, s, { size: 15.5, weight: 600 }) + txt(366, y, name, { size: 13, fill: INK3, anchor: 'end' }); });
    const yo = 514 + o.shared.length * 34;
    return phone(
      caps(24, 78, o.kopf, { fill: INK3 }) + txt(24, 110, 'Mitnehmen', { size: 25, weight: 750, ls: -0.7 })
      + b.svg + crowd(b.d, o.leute, 11, INK, WHITE) + dot(o.ich, yAt(b.d, o.ich) - 17, 12, RED, 'ichp' + o.kopf)
      + lab(24, 292, 'Für dich')
      + rows
      + hair(24, 458, 366) + lab(24, 484, 'Für alle')
      + ring(36, yo - 5, 12, INK, '3.5 3.5') + txt(58, yo, o.offen, { size: 15.5, weight: 600 })
      + ring(272, yo - 5, 8.5, INK) + txt(288, yo, 'Ich bringe es', { size: 13, weight: 650 })
      + hair(24, yo + 22, 366)
      + txt(24, yo + 50, o.note[0], { size: 14.5, weight: 650 }) + txt(24, yo + 71, o.note[1], { size: 13.5, fill: INK2 })
      + knopf('Du bist dabei', o.sub, '', 772, false),
    );
  }
  SCREENS.T3A_mit_ski = () => packliste({
    kopf: 'SA 06:42 · SKITOUR', foto: ['r02', 30, 70, 340, 200], leute: [[92, 'LD'], [120, 'NC'], [148, 'LB'], [176, 'AC']], ich: 204,
    own: [['Felle', true], ['LVS, Schaufel, Sonde', true], ['Stirnlampe', true], ['Harscheisen', false], ['Warme Jacke für oben', true]],
    shared: [['NC', 'Tee für alle', 'Nina'], ['LB', 'Guetzli', 'Luca']], offen: 'Erste-Hilfe-Set',
    note: ['Harscheisen fehlen dir?', 'Ladina hat ein zweites Paar. Frag im Gespräch.'], sub: 'Sa 06:42 · Bus 1 ab Bahnhof 06:18',
  });
  SCREENS.T3A_mit_schrauber = () => packliste({
    kopf: 'DO 19:00 · SCHRAUBER-ABEND', foto: ['r03', 60, -6, 300, 300], leute: [[92, 'FB'], [120, 'AC'], [148, 'GD']], ich: 176,
    own: [['Alte Kleider', true], ['Arbeitshandschuhe', false], ['Stirnlampe', true], ['Gute Laune, auch ohne Ahnung', true]],
    shared: [['FB', 'Wagenheber, Schlüssel', 'Flurin'], ['AC', 'Getränke', 'Andri']], offen: 'Znüni',
    note: ['Keine Handschuhe?', 'Flurin hat welche in drei Grössen.'], sub: 'Do 19:00 · Dorfplatz Domat/Ems',
  });

  // ====================== Verhältnisse ======================

  SCREENS.T3A_verh_a = () => phone(
    bar(24, 74, 150, G2, 12)
    + txt(24, 138, 'Bedingungen', { size: 22, weight: 700, fill: INK3 })
    + `<circle cx="195" cy="262" r="78" fill="none" stroke="${G}" stroke-width="16"/><path d="M195 184A78 78 0 1 1 127 301" fill="none" stroke="${INK3}" stroke-width="16" stroke-linecap="round"/>`
    + txt(195, 262, 'Gut', { size: 40, weight: 750, fill: INK3, anchor: 'middle' }) + txt(195, 288, '8 von 10', { size: 14, fill: INK3, anchor: 'middle' })
    + [['Wetter', 'klar, −8°'], ['Wind', '15 km/h'], ['Lawinen', 'Stufe 2'], ['Neuschnee', '10 cm']].map(([a, v], i) => { const y = 408 + i * 50; return box(24, y - 17, 24, 24, 12, G2) + txt(60, y, a, { size: 15, fill: INK3 }) + txt(366, y, v, { size: 15, weight: 650, fill: INK3, anchor: 'end' }) + hair(24, y + 20, 366); }).join('')
    + box(24, 620, 342, 76, 14) + txt(44, 652, 'Gute Bedingungen für deine Tour', { size: 15, weight: 650, fill: INK3 }) + txt(44, 674, 'Zuletzt aktualisiert vor 3 Std.', { size: 13, fill: INK3 })
    + `<rect x="0" y="738" width="390" height="106" fill="#fff"/>` + hair(0, 738, 390)
    + box(24, 760, 342, 48, 24, INK3) + txt(195, 790, 'Teilnehmen', { size: 16, weight: 650, fill: WHITE, anchor: 'middle' }),
  );

  SCREENS.T3A_verh_c = () => {
    const b = berg({ base: 246, px: 250, py: 136, w: 10, foto: ['r02', 30, 70, 340, 200] });
    return phone(
      caps(24, 78, 'SA 06:42 · SKITOUR', { fill: INK3 }) + txt(24, 110, 'Geht es?', { size: 25, weight: 750, ls: -0.7 })
      + b.svg + crowd(b.d, [[92, 'LD'], [120, 'NC'], [148, 'LB'], [176, 'AC']], 11, INK, WHITE) + dot(204, yAt(b.d, 204) - 17, 12, RED, 'ichv')
      + person(40, 296, 15, 'LD', INK, WHITE) + caps(64, 300, 'LADINA · FR 17:10', { fill: INK3 })
      + txt(24, 358, '«Schnee trägt.\nWir gehen.»', { size: 40, weight: 750, ls: -1.4, lh: 42 })
      + txt(24, 432, 'Ich war gestern auf 2100 Metern. Oben windig,\nJacke nicht vergessen.', { size: 14, fill: INK2, lh: 19 })
      + hair(24, 474, 366)
      + lab(24, 502, 'Zum Selbernachschauen')
      + txt(24, 530, 'Wetter Sa früh', { size: 15.5, weight: 600 }) + txt(366, 530, 'klar, −8°', { size: 15.5, anchor: 'end' })
      + txt(24, 548, 'MeteoSchweiz · Stand Fr 17:00 · öffnen', { size: 11.5, fill: INK3 })
      + txt(24, 582, 'Lawinenbulletin', { size: 15.5, weight: 600 }) + txt(366, 582, 'Stufe 2, mässig', { size: 15.5, anchor: 'end' })
      + txt(24, 600, 'SLF · Stand Fr 17:00 · öffnen', { size: 11.5, fill: INK3 })
      + hair(24, 624, 366)
      + txt(24, 652, 'Die App urteilt nicht.', { size: 15, weight: 650 })
      + txt(24, 673, 'Ladina entscheidet für die Gruppe, du für dich.', { size: 13.5, fill: INK2 })
      + hair(24, 696, 366)
      + knopf('Du bist dabei', 'Sa 06:42 · Bus 1 ab Bahnhof 06:18', 'Absagen', 768, false),
    );
  };

  // ====================== Für wen es passt ======================

  SCREENS.T3A_niv_a = () => phone(
    box(0, 0, 390, 240, 0, G2)
    + `<circle cx="40" cy="74" r="16" fill="#fff" opacity=".8"/>`
    + txt(24, 288, 'Skitour Dreibündenstein', { size: 23, weight: 700, fill: INK3, ls: -0.4 })
    + txt(24, 334, 'Schwierigkeit', { size: 13, fill: INK3 })
    + [['Einstieg', 24, 96, 0], ['Mittel', 128, 80, 1], ['Schwer', 216, 84, 0]].map(([s, x, w, on]) => box(x, 348, w, 36, 18, on ? INK3 : G) + txt(x + w / 2, 371, s, { size: 14.5, weight: 650, fill: on ? WHITE : INK3, anchor: 'middle' })).join('')
    + hair(24, 412, 366)
    + txt(24, 444, 'Empfohlen ab', { size: 13, fill: INK3 })
    + [0, 1, 2, 3, 4].map((i) => `<circle cx="${36 + i * 30}" cy="474" r="11" fill="${i < 3 ? INK3 : G2}"/>`).join('') + txt(186, 480, 'Level 3', { size: 17, weight: 700, fill: INK3 })
    + hair(24, 510, 366)
    + txt(24, 542, 'Dein Level', { size: 13, fill: INK3 })
    + [0, 1, 2, 3, 4].map((i) => `<circle cx="${36 + i * 30}" cy="572" r="11" fill="${i < 2 ? INK3 : G2}"/>`).join('') + txt(186, 578, 'Level 2', { size: 17, weight: 700, fill: INK3 })
    + box(24, 610, 342, 64, 14) + txt(44, 648, 'Diese Tour ist über deinem Level.', { size: 14.5, weight: 650, fill: INK3 })
    + `<rect x="0" y="738" width="390" height="106" fill="#fff"/>` + hair(0, 738, 390)
    + box(24, 760, 342, 48, 24, G2) + txt(195, 790, 'Teilnehmen', { size: 16, weight: 650, fill: WHITE, anchor: 'middle' }),
  );

  function niveau(o) {
    const b = berg({ base: 246, px: 250, py: o.py, w: 10, foto: o.foto });
    return phone(
      caps(24, 78, o.kopf, { fill: INK3 }) + txt(24, 110, 'Für wen es passt', { size: 25, weight: 750, ls: -0.7 })
      + b.svg + crowd(b.d, o.leute, 11, INK, WHITE)
      + txt(24, 322, o.gross, { size: 35, weight: 800, ls: -1.3 })
      + txt(24, 350, o.tempo, { size: 15.5, weight: 600 })
      + hair(24, 374, 366)
      + person(40, 408, 14, o.ini, INK, WHITE) + txt(64, 405, o.satz, { size: 14.5, lh: 19.5 })
      + hair(24, 456, 366)
      + o.rows.map(([a, v], i) => { const y = 486 + i * 36; return txt(24, y, a, { size: 14.5, fill: INK3 }) + txt(366, y, v, { size: 15.5, weight: 600, anchor: 'end' }) + hair(24, y + 14, 366); }).join('')
      + txt(24, 662, o.frei, { size: 15, weight: 650 }) + txt(24, 683, o.frei2, { size: 13.5, fill: INK2 })
      + knopf('Ich komm mit', 'Dein Punkt kommt an den Berg.', 'Später', 768),
    );
  }
  SCREENS.T3A_niv_ski = () => niveau({
    kopf: 'SA 06:42 · SKITOUR', foto: ['r02', 30, 70, 340, 200], py: 136, leute: [[92, 'LD'], [120, 'NC'], [148, 'LB'], [176, 'AC']],
    gross: '4 Std · 780 Hm', tempo: 'Tempo: so, dass man reden kann.', ini: 'LD',
    satz: '«Wer zum ersten Mal Felle aufzieht:\nIch zeige es dir an der Talstation.»',
    rows: [['Kinder', 'nein'], ['Hund', 'nein'], ['Kosten', 'Bus 3.20'], ['Ohne Auto', 'ja']],
    frei: '2 Plätze sind frei.', frei2: 'Einer davon für jemand Neues.',
  });
  SCREENS.T3A_niv_lismi = () => niveau({
    kopf: 'DO 14:00 · LISMI-RUNDE', py: 168, leute: [[96, 'MT'], [124, 'UC'], [152, 'EB']],
    gross: '2 Std · im Sitzen', tempo: 'Tempo: jede in ihrem.', ini: 'MT',
    satz: '«Wer noch nie gestrickt hat: Ich habe\nNadeln und Wolle dabei.»',
    rows: [['Kinder', 'ja'], ['Hund', 'ja'], ['Kosten', 'ein Kaffee'], ['Ohne Auto', 'ja']],
    frei: '5 Plätze sind frei.', frei2: 'Der Tisch hat acht Stühle.',
  });

  // ====================== Die gemeinsame Strecke ======================

  SCREENS.T3A_strecke = () => {
    const asc = ridge([{ x: -10, y: 252, k: 't' }, { x: 36, y: 248, k: 't' }, { x: 900, y: 62, k: 'g' }]);
    const ab = ridge([{ x: 900, y: 62, k: 'g' }, { x: 986, y: 250, k: 't' }]);
    const y = (x) => yAt(asc, x);
    const punkt = (x) => ring(x, y(x), 6, INK, '', '#fff');
    const unter = (x, t, s) => caps(x, y(x) + 36, t, { anchor: 'middle' }) + txt(x, y(x) + 52, s, { size: 11.5, fill: INK2, anchor: 'middle', lh: 14.5 });
    const ueber = (x, t, s, hoch) => { const n = s.split('\n').length; const y1 = y(x) - hoch - (n - 1) * 14.5; return caps(x, y1 - 16, t, { anchor: 'middle' }) + txt(x, y1, s, { size: 11.5, fill: INK2, anchor: 'middle', lh: 14.5 }); };
    return svg(1000, 300,
      txt(16, 24, 'Schema. Die Steigung steht für die Vorfreude, nicht für eine Messung.', { size: 11, fill: INK3 })
      + stroke(ab, { w: 7, profile: 'gleich', taper: [false, true], fill: INK, opacity: 0.28 })
      + stroke(asc, { w: 17, taper: [false, false], fill: INK })
      + crowd(asc, [[22, 'LD'], [48, 'AC']], 11, INK, WHITE)
      + dot(84, y(84) - 20, 12.5, RED, 'dus') + unter(84, 'DO 12:11', 'Du sagst zu.')
      + crowd(asc, [[214, 'NC']], 11, INK, WHITE) + ueber(214, 'DO 19:40', 'Nina kommt dazu.', 40)
      + crowd(asc, [[344, 'LB']], 11, INK, WHITE) + unter(344, 'FR 08:15', 'Luca bietet zwei\nPlätze im Auto an.')
      + punkt(474) + ueber(474, 'FR 17:10', 'Ladina: «Schnee\nträgt. Wir gehen.»', 24)
      + punkt(604) + unter(604, 'FR 19:00', 'Erinnerung: «Morgen\n06:42. Bus 06:18.»')
      + punkt(764) + ueber(764, 'SA 06:06', '«Bus in 12 Minuten.»', 26)
      + caps(900, 28, 'SA 06:42', { anchor: 'middle' }) + txt(900, 44, 'Treffpunkt', { size: 11.5, fill: INK2, anchor: 'middle' }),
    );
  };

  // ====================== Fahrplan: getestet mit offenen Daten, 3. Dezember 2026 ======================
  // Abfrage transport.opendata.ch: Domat/Ems, Crusch -> Chur, Brambrüeschb./Stadthalle, Sa 5. Dez 2026, an bis 06:35.
  // Antwort: 05:46 zu Fuss bis Domat/Ems, Unterdorf (05:56), Bus 10 05:56 -> 06:07.

  const fpKopf = (sub) => caps(24, 78, 'SA 5. DEZ · HINKOMMEN', { fill: INK3 })
    + txt(24, 128, 'Talstation Brambrüesch', { size: 24, weight: 750, ls: -0.6 }) + txt(24, 154, sub, { size: 14, fill: INK2 });
  const extern = (x, y) => `<path d="M${x} ${y + 8}L${x + 8} ${y}M${x + 2} ${y}H${x + 8}V${y + 6}" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;

  /** A: Nur ein Link in den Fahrplan der SBB. */
  SCREENS.T3A_fpA = () => phone(
    fpKopf('Treffen 06:42 · Haltestelle Brambrüeschb./Stadthalle')
    + hair(24, 190, 366)
    + `<rect x="24" y="218" width="342" height="64" rx="32" fill="none" stroke="${INK}" stroke-width="1.6"/>`
    + txt(52, 257, 'Im Fahrplan der SBB öffnen', { size: 17, weight: 650 }) + extern(330, 244)
    + txt(24, 314, 'Ziel und Ankunft sind eingetragen.', { size: 13.5, fill: INK3 }) + txt(24, 334, 'Den Rest suchst du dort selbst.', { size: 13.5, fill: INK3 })
    + hair(24, 372, 366)
    + lab(24, 404, 'Dein Plan') + txt(24, 432, 'Noch keiner.', { size: 16.5, weight: 650, fill: INK3 })
    + lab(24, 470, 'Am Vorabend') + txt(24, 498, 'Erinnerung ohne Verbindung.', { size: 16.5, weight: 650, fill: INK3 }),
  );

  /** B: Du sagst einmal, wo du einsteigst. Die App rechnet, zeigt den Plan und erinnert daran. */
  SCREENS.T3A_fpB = () => {
    const d = 'M44 236C45 300 43 380 44 470';
    const halt = (y, t, a, b) => ring(44, y, 6.5, INK, '', '#fff') + txt(70, y + 6, t, { size: 18, weight: 750, ls: -0.3 }) + txt(130, y + 6, a, { size: 15, weight: 600 }) + (b ? txt(130, y + 26, b, { size: 13, fill: INK3 }) : '');
    return phone(
      caps(24, 78, 'SA 5. DEZ · SO KOMMST DU HIN', { fill: INK3 })
      + txt(24, 150, '05:46', { size: 64, weight: 800, ls: -2.8 }) + txt(214, 130, 'los', { size: 22, weight: 700 }) + txt(214, 152, 'ab Crusch', { size: 14, fill: INK2 })
      + stroke(d, { w: 6, profile: 'gleich', taper: [false, false], fill: INK })
      + dot(44, 236, 11, RED, 'fpdu') + txt(70, 242, '05:46', { size: 18, weight: 750, ls: -0.3 }) + txt(130, 242, 'zu Fuss, 10 Minuten', { size: 15, weight: 600 })
      + halt(318, '05:56', 'Bus 10', 'ab Domat/Ems, Unterdorf') + halt(394, '06:07', 'an Brambrüeschbahn', 'dann 35 Minuten Zeit')
      + halt(470, '06:42', 'Talstation', 'mit Ladina und Nina') + person(326, 470, 12, 'LD', INK, WHITE) + person(354, 470, 12, 'NC', INK, WHITE)
      + hair(24, 512, 366)
      + lab(24, 542, 'Dein Einstieg') + txt(24, 566, 'Domat/Ems, Crusch', { size: 16.5, weight: 650 }) + txt(366, 566, 'Ändern', { size: 14, weight: 600, fill: INK2, anchor: 'end' })
      + txt(24, 588, 'Nur die App kennt ihn. Niemand sonst sieht ihn.', { size: 13, fill: INK3 })
      + hair(24, 612, 366)
      + lab(24, 642, 'Billett') + txt(24, 666, 'Im Fahrplan der SBB öffnen', { size: 16.5, weight: 650 }) + extern(352, 654)
      + knopf('Plan steht', 'Am Vorabend steht er in der Erinnerung.', '', 762, false),
    );
  };

  /** C: Die App plant laufend vom Standort aus. Der Dialog gehört dem Telefon: graues Schema. */
  SCREENS.T3A_fpC = () => phone(
    fpKopf('Treffen 06:42')
    + box(0, 190, 390, 380, 0, G)
    + `<circle cx="150" cy="380" r="34" fill="${G2}"/><circle cx="150" cy="380" r="10" fill="${INK3}"/>`
    + box(40, 300, 310, 210, 22, '#FFFFFF')
    + txt(195, 346, 'Standort immer', { size: 17, weight: 700, anchor: 'middle' }) + txt(195, 368, 'verwenden, auch im Hintergrund?', { size: 15, anchor: 'middle', fill: INK2 })
    + bar(64, 404, 262, G2, 34) + txt(195, 427, 'Immer erlauben', { size: 15, weight: 600, anchor: 'middle' })
    + bar(64, 450, 262, G, 34) + txt(195, 473, 'Nur beim Verwenden', { size: 15, weight: 600, anchor: 'middle' })
    + txt(24, 616, 'Plant jederzeit neu, wo du gerade bist.', { size: 16.5, weight: 650 })
    + txt(24, 640, 'Dafür weiss die App immer, wo du bist.', { size: 13.5, fill: INK3 }),
  );

  SCREENS.T3A_fpAbend = () => SCREENS.T3A_mitteilung({ zeilen: ['05:46 los. Bus 10 ab Unterdorf 05:56.', 'Ladina: Schnee trägt. Wir gehen.'] });

  /** Sperrbildschirm am Vorabend. Der Kasten gehört dem Telefon, nicht der App. */
  SCREENS.T3A_mitteilung = (o = {}) => {
    const ink = '#C9D4E6'; const z = o.zeilen ?? ['Bus 1 ab Bahnhof 06:18.', 'Ladina: Schnee trägt. Wir gehen.'];
    return phone(
      txt(195, 150, 'Freitag, 4. Dezember', { size: 17, weight: 500, fill: ink, anchor: 'middle' })
      + txt(195, 244, '19:00', { size: 92, weight: 600, fill: ink, anchor: 'middle', ls: -3 })
      + `<rect x="14" y="318" width="362" height="150" rx="26" fill="rgba(201,212,230,.14)"/>`
      + mark(30, 336, 30, '#FFFFFF', '#FF7A66') + caps(70, 352, 'INSCUNTER', { fill: ink }) + txt(358, 352, 'jetzt', { size: 12, fill: ink, anchor: 'end', opacity: 0.7 })
      + txt(30, 386, 'Morgen 06:42, Talstation Brambrüesch', { size: 15, weight: 650, fill: WHITE })
      + txt(30, 410, z[0], { size: 14.5, fill: WHITE, opacity: 0.92 })
      + txt(30, 432, z[1], { size: 14.5, fill: WHITE, opacity: 0.92 })
      + `<rect x="130" y="822" width="130" height="5" rx="2.5" fill="${ink}" opacity=".6"/>`,
      { bg: '#0B1020', ink },
    );
  };
})();
